import { describe, expect, test } from "vitest";
import {
  derivePassphraseKey,
  makePlanLink,
  openPlanLink,
} from "@/planLink/planLink";
import { LINK_VERSION } from "@/planLink/planLinkSchema";
import { exampleStoredPlan } from "@/storedPlan";
import {
  examplePassphraseKey,
  savedScenarioWith,
} from "@/storedPlan/exampleStoredPlan.helpers.test";

const passphrase = "a fictional passphrase";
const pageAddress = "https://planner.example/";
// Set once, as the plan passphrase is set the first time the plan is shared.
const passphraseKey = await derivePassphraseKey(passphrase);
const sharedAt = Date.UTC(2026, 11, 1);
const exampleShare = { at: sharedAt, plan: exampleStoredPlan.plan };
const exampleLink = await makePlanLink(
  exampleShare,
  passphraseKey,
  pageAddress,
);
// A share time before 1970, which no link holds, so the passphrase decrypts this link's contents but they can't be
// read.
const linkWithUnreadableContents = await makePlanLink(
  { ...exampleShare, at: -1 },
  passphraseKey,
  pageAddress,
);

// One fictional plan link for each link version, with the passphrase that opens it. A fixture's `link` is only the part
// of the plan link after the "#". Version 1's passphrase types "é" as "e" and a combining acute accent, a space as a
// no-break space, and "fi" as the ligature "ﬁ". NFC keeps the ligature, where NFKC would turn it into "f" and "i".
// Version 1's fixture opens only while a passphrase's non-ASCII spaces become plain spaces and NFC applies after.
// Version 1's fixture also opens only while AES-GCM checks a link's header, since its contents were encrypted with
// every part before them as AES-GCM's additional data.
const fixtures = import.meta.glob<{ passphrase: string; link: string }>(
  "/src/planLink/versions/*/fixture.json",
  { eager: true, import: "default" },
);

describe("a committed fixture", () => {
  test("exists for the current link version", () => {
    expect(Object.keys(fixtures)).toContain(
      `/src/planLink/versions/v${String(LINK_VERSION)}/fixture.json`,
    );
  });

  test.each(Object.entries(fixtures))(
    "%s opens with its passphrase",
    async (_path, fixture) => {
      expect(
        await openPlanLink(
          `${pageAddress}#${fixture.link}`,
          null,
          fixture.passphrase,
        ),
      ).toMatchObject({ status: "opened" });
    },
  );
});

describe("a passphrase key", () => {
  test.each([
    // "é" as one character, then as "e" and a combining acute accent.
    ["accented letters", "caf\u00e9 au lait", "cafe\u0301 au lait"],
    // Plain spaces, then a no-break space, which a Mac types with Option-Space, and an ideographic space, which a
    // Japanese keyboard types.
    ["spaces", "caf\u00e9 au lait", "caf\u00e9\u00a0au\u3000lait"],
  ])(
    "is the same whichever way the passphrase's %s were typed",
    async (_case, typedOneWay, typedAnotherWay) => {
      expect(
        await derivePassphraseKey(typedAnotherWay, passphraseKey.salt),
      ).toEqual(await derivePassphraseKey(typedOneWay, passphraseKey.salt));
    },
  );
});

describe("a plan link", () => {
  test("holds the example household with three scenarios, unchanged", async () => {
    const plan = {
      ...exampleStoredPlan.plan,
      scenarios: [
        savedScenarioWith({ id: "a", name: "Retire at 65" }),
        savedScenarioWith({
          id: "b",
          name: "Retire early",
          levers: {
            people: {
              partnerA: { plannedRetirementYear: 2045 },
              partnerB: { plannedRetirementYear: 2047 },
            },
          },
        }),
        savedScenarioWith({
          id: "c",
          name: "Spend more",
          levers: { retirementSpending: 75_000 },
        }),
      ],
    };
    const link = await makePlanLink(
      { at: sharedAt, plan },
      passphraseKey,
      pageAddress,
    );
    expect(await openPlanLink(link, passphraseKey)).toHaveProperty(
      "storedPlan.plan",
      plan,
    );
  });

  test("starts with the address of the planner's page", () => {
    expect(exampleLink.split("#")[0]).toBe(pageAddress);
  });

  test("records when it was made, as when the plan was last shared", async () => {
    expect(await openPlanLink(exampleLink, passphraseKey)).toHaveProperty(
      "storedPlan.lastShare.at",
      sharedAt,
    );
  });

  test("gets a new IV each time, so two links of the same plan differ", async () => {
    expect(
      await makePlanLink(exampleShare, passphraseKey, pageAddress),
    ).not.toBe(exampleLink);
  });

  test("opened with its passphrase, gives the stored plan the key the passphrase was set with", async () => {
    expect(await openPlanLink(exampleLink, null, passphrase)).toHaveProperty(
      "storedPlan.passphraseKey",
      passphraseKey,
    );
  });

  test("opens with this browser's stored passphrase key, without asking, when the link has its salt", async () => {
    expect(await openPlanLink(exampleLink, passphraseKey)).toMatchObject({
      status: "opened",
    });
  });

  test("asks for its passphrase when the link has another salt than this browser's stored passphrase key", async () => {
    const keyWithAnotherSalt = examplePassphraseKey;
    expect(await openPlanLink(exampleLink, keyWithAnotherSalt)).toEqual({
      status: "passphraseNeeded",
    });
  });

  // AES-GCM can't tell a wrong key from a cut-off ciphertext.
  test.each([
    ["a wrong passphrase", exampleLink, "another passphrase"],
    // Eight characters, so what's left still reads as base64url.
    ["a link cut short", exampleLink.slice(0, -8), passphrase],
    // The typed passphrase decrypts these contents, and the status mustn't say so.
    ["contents that can't be read", linkWithUnreadableContents, passphrase],
  ])(
    "is refused as a wrong passphrase or incomplete link: %s",
    async (_case, link, passphraseTyped) => {
      expect(await openPlanLink(link, null, passphraseTyped)).toEqual({
        status: "wrongPassphrase",
      });
    },
  );

  test.each([
    [
      "cut short before its contents",
      exampleLink.split(".").slice(0, -1).join("."),
      null,
    ],
    ["with a character no link holds", `${exampleLink}*`, null],
    [
      "with its salt cut short",
      exampleLinkWithSalt((salt) => salt.slice(4)),
      null,
    ],
    // Decoding ignores the four spare bits in a salt's last character, so the next character spells the same salt.
    [
      "with its salt spelled another way",
      exampleLinkWithSalt(
        (salt) =>
          salt.slice(0, -1) +
          String.fromCharCode(salt.charCodeAt(salt.length - 1) + 1),
      ),
      null,
    ],
    // A link records the iterations its key was derived with, and a version 1 link is always derived with 600,000.
    [
      "recording another number of iterations",
      exampleLink.replace(".600000.", ".600001."),
      null,
    ],
    // The stored passphrase key is the key for the link's salt, so the link itself must be damaged.
    [
      "cut short, opened with this browser's stored passphrase key",
      exampleLink.slice(0, -8),
      passphraseKey,
    ],
    [
      "with contents that can't be read, opened with this browser's stored passphrase key",
      linkWithUnreadableContents,
      passphraseKey,
    ],
  ])("is refused as damaged: %s", async (_case, link, storedPassphraseKey) => {
    expect(await openPlanLink(link, storedPassphraseKey, passphrase)).toEqual({
      status: "damaged",
    });
  });

  test("is refused as newer, before asking for its passphrase, when its link version is newer", async () => {
    const newerLink = exampleLink.replace(
      /#\d+\./,
      `#${String(LINK_VERSION + 1)}.`,
    );
    expect(await openPlanLink(newerLink, null)).toEqual({ status: "newer" });
  });

  test("is refused as damaged when the planner refuses its plan", async () => {
    const noSavedScenarios = { ...exampleStoredPlan.plan, scenarios: [] };
    const link = await makePlanLink(
      { at: sharedAt, plan: noSavedScenarios },
      passphraseKey,
      pageAddress,
    );
    expect(await openPlanLink(link, passphraseKey)).toEqual({
      status: "damaged",
    });
  });
});

/** The example link with its salt replaced by what `changeSalt` makes of it. */
function exampleLinkWithSalt(changeSalt: (salt: string) => string) {
  return exampleLink
    .split(".")
    .map((part, i) => (i === 2 ? changeSalt(part) : part))
    .join(".");
}
