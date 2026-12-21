import { describe, expect, test } from "vitest";
import {
  derivePassphraseKey,
  makePlanLink,
  openPlanLink,
} from "@/planLink/planLink";
import { LINK_VERSION } from "@/planLink/planLinkSchema";
import { exampleStoredPlan } from "@/storedPlan";
import { savedScenarioWith } from "@/storedPlan/exampleStoredPlan.helpers.test";

const passphrase = "a fictional passphrase";
// Set once, as the plan passphrase is set the first time the plan is shared.
const passphraseKey = await derivePassphraseKey(passphrase);
const sharedAt = Date.UTC(2026, 11, 1);
const exampleLink = await makePlanLink(
  exampleStoredPlan.plan,
  passphraseKey,
  sharedAt,
);

// One fictional plan link for each link version, with the passphrase that opens it. Version 1's passphrase types "é"
// as "e" and a combining acute accent, and one space as a no-break space, so it opens only while passphrases are
// prepared as version 1 links need. Its contents were encrypted with every part before them as AES-GCM's additional
// data, so it opens only while a link's header is checked that way.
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
        await openPlanLink(fixture.link, null, fixture.passphrase),
      ).toMatchObject({ status: "opened" });
    },
  );
});

describe("a passphrase key", () => {
  test.each([
    // "é" as one character, then as "e" and a combining acute accent.
    ["accented letters", "caf\u00e9 au lait", "cafe\u0301 au lait"],
    // A plain space, then a no-break space, which a Mac types with Option-Space.
    ["spaces", "caf\u00e9 au lait", "caf\u00e9\u00a0au lait"],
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
              first: { plannedRetirementYear: 2045 },
              second: { plannedRetirementYear: 2047 },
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
    const link = await makePlanLink(plan, passphraseKey, sharedAt);
    expect(await openPlanLink(link, passphraseKey)).toHaveProperty(
      "storedPlan.plan",
      plan,
    );
  });

  test("records when it was made, as when the plan was last shared", async () => {
    expect(await openPlanLink(exampleLink, passphraseKey)).toHaveProperty(
      "storedPlan.lastShare.at",
      sharedAt,
    );
  });

  test("gets a new IV each time, so two links of the same plan differ", async () => {
    expect(
      await makePlanLink(exampleStoredPlan.plan, passphraseKey, sharedAt),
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
    // "key" and "salt" in base64url.
    const keyFromAnotherPassphrase = { key: "a2V5", salt: "c2FsdA" };
    expect(await openPlanLink(exampleLink, keyFromAnotherPassphrase)).toEqual({
      status: "passphraseNeeded",
    });
  });

  // AES-GCM can't tell a wrong key from a cut-off ciphertext.
  test.each([
    ["a wrong passphrase", exampleLink, "another passphrase"],
    // Eight characters, so what's left still reads as base64url.
    ["a link cut short", exampleLink.slice(0, -8), passphrase],
  ])(
    "is refused as a wrong passphrase or incomplete link: %s",
    async (_case, link, passphraseTyped) => {
      expect(await openPlanLink(link, null, passphraseTyped)).toEqual({
        status: "wrongPassphrase",
      });
    },
  );

  test("is refused as a wrong passphrase or incomplete link when the typed passphrase decrypts contents that can't be read", async () => {
    // A share time before 1970, which no link holds.
    const link = await makePlanLink(exampleStoredPlan.plan, passphraseKey, -1);
    expect(await openPlanLink(link, null, passphrase)).toEqual({
      status: "wrongPassphrase",
    });
  });

  test.each([
    [
      "cut short before its contents",
      exampleLink.split(".").slice(0, -1).join("."),
      null,
    ],
    ["with a character no link holds", `${exampleLink}*`, null],
    [
      "with its salt cut short",
      exampleLink
        .split(".")
        .map((part, i) => (i === 2 ? part.slice(4) : part))
        .join("."),
      null,
    ],
    // A salt's last character carries four spare bits, which decoding ignores, so the next character spells the same
    // salt.
    [
      "with its salt spelled another way",
      exampleLink
        .split(".")
        .map((part, i) =>
          i === 2
            ? part.slice(0, -1) +
              String.fromCharCode(part.charCodeAt(part.length - 1) + 1)
            : part,
        )
        .join("."),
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
  ])("is refused as damaged: %s", async (_case, link, storedPassphraseKey) => {
    expect(await openPlanLink(link, storedPassphraseKey, passphrase)).toEqual({
      status: "damaged",
    });
  });

  test("is refused as newer, before asking for its passphrase, when its link version is newer", async () => {
    const newerLink = exampleLink.replace(
      /^\d+\./,
      `${String(LINK_VERSION + 1)}.`,
    );
    expect(await openPlanLink(newerLink, null)).toEqual({ status: "newer" });
  });

  test("is refused as damaged when the planner refuses its plan", async () => {
    const noSavedScenarios = { ...exampleStoredPlan.plan, scenarios: [] };
    const link = await makePlanLink(noSavedScenarios, passphraseKey, sharedAt);
    expect(await openPlanLink(link, passphraseKey)).toEqual({
      status: "damaged",
    });
  });
});
