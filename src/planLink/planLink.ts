import { decodeBase64url, encodeBase64url } from "@/planLink/base64url";
import {
  ITERATIONS,
  IV_BYTES,
  LINK_VERSION,
  planLinkContentsSchema,
  planLinkPartsSchema,
  SALT_BYTES,
} from "@/planLink/planLinkSchema";
import {
  openStoredPlanFromLink,
  SCHEMA_VERSION,
  type PassphraseKey,
  type PlanLinkContents,
  type Share,
  type StoredPlan,
} from "@/storedPlan";

/** Derives a key from the plan passphrase, with the salt given or else a new random one. */
export async function derivePassphraseKey(
  passphrase: string,
  salt = encodeBase64url(crypto.getRandomValues(new Uint8Array(SALT_BYTES))),
): Promise<PassphraseKey> {
  const passphraseBytes = await crypto.subtle.importKey(
    "raw",
    // A device may type an accented letter as one character or as a letter and an accent. A device may type a space as
    // a no-break space. Two steps of RFC 8265's OpaqueString profile give both the same characters: every non-ASCII
    // space becomes a plain space, then NFC. https://www.rfc-editor.org/rfc/rfc8265#section-4.2.2
    new TextEncoder().encode(
      passphrase.replaceAll(/\p{Zs}/gu, " ").normalize("NFC"),
    ),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const key = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: decodeBase64url(salt),
      iterations: ITERATIONS,
    },
    passphraseBytes,
    256,
  );
  return { key: encodeBase64url(new Uint8Array(key)), salt };
}

/**
 * A link to the planner's page that carries the share after its "#". The share is compressed, then encrypted with a new
 * random IV.
 */
export async function makePlanLink(
  share: Share,
  passphraseKey: PassphraseKey,
  pageAddress: string,
): Promise<string> {
  const contents: PlanLinkContents = {
    schemaVersion: SCHEMA_VERSION,
    sharedAt: share.at,
    plan: share.plan,
  };
  const header = [
    LINK_VERSION,
    ITERATIONS,
    passphraseKey.salt,
    encodeBase64url(crypto.getRandomValues(new Uint8Array(IV_BYTES))),
  ].join(".");
  const ciphertext = await crypto.subtle.encrypt(
    aesGcmParams(header),
    await importAesKey(passphraseKey),
    await compress(JSON.stringify(contents)),
  );
  return `${pageAddress}#${header}.${encodeBase64url(new Uint8Array(ciphertext))}`;
}

/**
 * Opens a plan link as the stored plan a browser keeps once it takes the link's plan. A link with the salt of this
 * browser's stored passphrase key opens with that key, and any other link needs its passphrase.
 */
export async function openPlanLink(
  link: string,
  storedPassphraseKey: PassphraseKey | null,
  passphrase?: string,
): Promise<PlanLinkOpenResult> {
  const unreadParts = new URL(link).hash.slice(1).split(".");
  // A newer version of the planner may change every part after the link version.
  if (Number(unreadParts[0]) > LINK_VERSION) return { status: "newer" };
  const parts = planLinkPartsSchema.safeParse(unreadParts);
  if (!parts.success) return { status: "damaged" };
  const [, , salt, , ciphertext] = parts.data;
  const passphraseKey = await passphraseKeyFor(
    salt,
    storedPassphraseKey,
    passphrase,
  );
  if (!passphraseKey) return { status: "passphraseNeeded" };
  // A link the stored passphrase key can't read is damaged, since that key is the key for the link's salt. A typed
  // passphrase gets the same status whether it doesn't decrypt the contents or decrypts contents that can't be read.
  // AES-GCM lets a link be crafted to decrypt under many guessed passphrases at once. A status of its own for contents
  // that can't be read would tell whoever crafted the link that the typed passphrase was one of their guesses.
  const unreadableStatus =
    passphraseKey === storedPassphraseKey ? "damaged" : "wrongPassphrase";
  const header = parts.data.slice(0, -1).join(".");
  const compressedContents = await decrypt(passphraseKey, header, ciphertext);
  if (!compressedContents) return { status: unreadableStatus };
  const contents = planLinkContentsSchema.safeParse(
    await readContents(compressedContents),
  );
  if (!contents.success) return { status: unreadableStatus };
  const storedPlanOpenResult = openStoredPlanFromLink(
    contents.data,
    passphraseKey,
  );
  switch (storedPlanOpenResult.status) {
    case "opened":
      return { ...storedPlanOpenResult, linkMadeAt: contents.data.sharedAt };
    case "newer":
      return storedPlanOpenResult;
    case "refused":
      return { status: "damaged" };
  }
}

/** What opening a plan link finds. */
export type PlanLinkOpenResult =
  | {
      status: "opened";
      storedPlan: StoredPlan;
      /** Milliseconds since 1970. */
      linkMadeAt: number;
    }
  // The link has another salt than this browser's stored passphrase key, and no passphrase was typed for it.
  | { status: "passphraseNeeded" }
  // The typed passphrase doesn't open the link. AES-GCM can't tell a wrong passphrase from a link cut short.
  | { status: "wrongPassphrase" }
  | { status: "damaged" }
  // Made by a newer version of the planner.
  | { status: "newer" };

/**
 * The stored passphrase key when the link has its salt, otherwise the key the typed passphrase derives with the link's
 * salt, or null when no passphrase was typed.
 */
async function passphraseKeyFor(
  salt: string,
  storedPassphraseKey: PassphraseKey | null,
  passphrase: string | undefined,
): Promise<PassphraseKey | null> {
  if (storedPassphraseKey?.salt === salt) return storedPassphraseKey;
  if (passphrase === undefined) return null;
  return derivePassphraseKey(passphrase, salt);
}

/** Decrypts the link's contents, still compressed, or returns null when the key doesn't decrypt them. */
async function decrypt(
  passphraseKey: PassphraseKey,
  header: string,
  ciphertext: string,
): Promise<ArrayBuffer | null> {
  const aesKey = await importAesKey(passphraseKey);
  try {
    return await crypto.subtle.decrypt(
      aesGcmParams(header),
      aesKey,
      decodeBase64url(ciphertext),
    );
  } catch {
    return null;
  }
}

/** Decompresses the link's contents and reads them as JSON, or returns undefined when they can't be read. */
async function readContents(compressedContents: ArrayBuffer): Promise<unknown> {
  try {
    const contents: unknown = JSON.parse(await decompress(compressedContents));
    return contents;
  } catch {
    return undefined;
  }
}

/**
 * AES-GCM's settings for a link with this header. A link's header is every part between its "#" and its contents. The
 * header's last part is the IV. AES-GCM checks the header along with the contents, so a link with either one changed
 * doesn't decrypt.
 */
const aesGcmParams = (header: string): AesGcmParams => ({
  name: "AES-GCM",
  iv: decodeBase64url(header.slice(header.lastIndexOf(".") + 1)),
  additionalData: new TextEncoder().encode(header),
});

const importAesKey = ({ key }: PassphraseKey) =>
  crypto.subtle.importKey("raw", decodeBase64url(key), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);

const compress = (text: string) =>
  new Response(
    new Blob([text]).stream().pipeThrough(new CompressionStream("deflate-raw")),
  ).arrayBuffer();

const decompress = (bytes: ArrayBuffer) =>
  new Response(
    new Blob([bytes])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw")),
  ).text();
