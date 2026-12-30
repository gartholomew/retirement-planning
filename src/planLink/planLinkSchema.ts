import { z } from "@/engine";
import { decodeBase64url, encodeBase64url } from "@/planLink/base64url";

/**
 * The plan link's current version. A changed shape needs a new version: a folder in versions/ with the snapshots and a
 * fixture.
 */
export const LINK_VERSION = 1;

// What OWASP's Password Storage Cheat Sheet recommends for PBKDF2-HMAC-SHA-256:
// https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html. Every stored passphrase key was
// derived with it, so a link with another count needs a new link version.
export const ITERATIONS = 600_000;

// 128 bits, the shortest salt NIST SP 800-132 allows for PBKDF2: https://csrc.nist.gov/pubs/sp/800/132/final.
export const SALT_BYTES = 16;

// 96 bits, the IV length NIST SP 800-38D recommends for AES-GCM: https://csrc.nist.gov/pubs/sp/800/38/d/final.
export const IV_BYTES = 12;

/** The parts a plan link has after its "#", separated by dots. */
export const planLinkPartsSchema = z.tuple([
  z.literal(String(LINK_VERSION)),
  // The PBKDF2 iterations that derived the key.
  z.literal(String(ITERATIONS)),
  // The salt, spelled the one way encoding its bytes gives, since a browser compares it as text with its stored
  // passphrase key's salt. Decoding ignores the spare bits in the last character, so other spellings of the same bytes
  // exist.
  z
    // Stops at text that isn't base64url, since decoding such text can throw. Without the abort, the refinement below
    // would run after a failed check too.
    .base64url({ abort: true })
    .length(base64urlLength(SALT_BYTES))
    .refine((salt) => encodeBase64url(decodeBase64url(salt)) === salt),
  // The AES-GCM IV.
  z.base64url().length(base64urlLength(IV_BYTES)),
  // The link's contents, compressed, then encrypted.
  z.base64url(),
]);

/** Checks that a link's contents, once they're decrypted and decompressed, are `PlanLinkContents`. */
export const planLinkContentsSchema = z.strictObject({
  schemaVersion: z.int().min(1),
  sharedAt: z.int().nonnegative(),
  // Checked once it's upgraded to the current schema version.
  plan: z.unknown(),
});

/** The length of these many bytes in base64url without padding. */
function base64urlLength(bytes: number) {
  return Math.ceil((bytes * 4) / 3);
}
