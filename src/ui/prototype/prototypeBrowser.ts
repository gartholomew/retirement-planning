// PROTOTYPE for issue 330, never to be merged. A pretend browser: its storage lives in memory, can be made full or
// blocked, and outlives the pretend page, which can be closed and opened again.
import { derivePassphraseKey } from "@/planLink";
import {
  exampleStoredPlan,
  StoredPlanStore,
  type StoredPlan,
} from "@/storedPlan";

export type StorageMode = "works" | "full" | "blocked";
export type FirstScreen = "usual" | "setupReview" | "example";

export interface PretendBrowser {
  storageMode: StorageMode;
  /** What the browser keeps, or null. It's still there while storage is blocked, but nothing can read it. */
  keptText: string | null;
  /** Goes up each time the pretend page is opened. */
  pageNumber: number;
  firstScreen: FirstScreen;
  store: StoredPlanStore;
  tryout: Tryout;
}

export interface Tryout {
  name: string;
  steps: string[];
  storageMode: StorageMode;
  firstScreen: FirstScreen;
  storedPlan: "none" | "neverShared" | "sharedToday";
}

export const tryouts: [Tryout, ...Tryout[]] = [
  {
    name: "Change a shared plan",
    steps: [
      "Move a slider or type in a field. The change stays, and the red banner shows.",
      "Press “Share”, then “Copy link”. The banner gets shorter, because the link has the latest plan.",
      "Set storage to “Works”. The banner stays until the next change is saved. Change something.",
    ],
    storageMode: "full",
    firstScreen: "usual",
    storedPlan: "sharedToday",
  },
  {
    name: "Change a plan never shared",
    steps: [
      "The amber share reminder shows, as it does today.",
      "Rename or add a scenario. The red banner takes the reminder's place.",
      "Press “Share” and set a passphrase of 12 characters. Then copy the link.",
    ],
    storageMode: "full",
    firstScreen: "usual",
    storedPlan: "neverShared",
  },
  {
    name: "Finish setup",
    steps: [
      "This is the last setup step. The browser has no plan yet.",
      "Press “Open the workspace”. It opens, with the red banner.",
      "Press “Close and reopen the page” to see what is lost.",
    ],
    storageMode: "full",
    firstScreen: "setupReview",
    storedPlan: "none",
  },
  {
    name: "Storage blocked",
    steps: [
      "Today this page is blank. Here the start screen opens, with a warning.",
      "Press “Explore the example household”. It works.",
      "Reopen the page and set up a household. The workspace opens with the red banner.",
    ],
    storageMode: "blocked",
    firstScreen: "usual",
    storedPlan: "none",
  },
  {
    name: "Example household",
    steps: [
      "Change anything. The red banner never shows, because the example is never saved.",
    ],
    storageMode: "full",
    firstScreen: "example",
    storedPlan: "none",
  },
];

const storage = {
  getItem: () => {
    if (browser.storageMode === "blocked")
      throw new DOMException("Storage is blocked", "SecurityError");
    return browser.keptText;
  },
  setItem: (_key: string, text: string) => {
    if (browser.storageMode === "blocked")
      throw new DOMException("Storage is blocked", "SecurityError");
    if (browser.storageMode === "full")
      throw new DOMException("Storage is full", "QuotaExceededError");
    update({ keptText: text });
  },
};

const subscribers = new Set<() => void>();
let browser: PretendBrowser = {
  storageMode: "works",
  keptText: null,
  pageNumber: 0,
  firstScreen: "usual",
  // Replaced at once by the first tryout below. Storage can't be read until `browser` exists.
  store: new StoredPlanStore({ getItem: () => null, setItem: () => undefined }),
  tryout: tryouts[0],
};

function update(changes: Partial<PretendBrowser>) {
  browser = { ...browser, ...changes };
  for (const onChange of subscribers) onChange();
}

export const subscribeToBrowser = (onChange: () => void) => {
  subscribers.add(onChange);
  return () => {
    subscribers.delete(onChange);
  };
};

export const currentBrowser = () => browser;

/** Opens the page again: everything that was only on screen is gone. */
export function reopenPage(firstScreen: FirstScreen = "usual") {
  update({
    store: new StoredPlanStore(storage),
    pageNumber: browser.pageNumber + 1,
    firstScreen,
  });
}

export function setStorageMode(storageMode: StorageMode) {
  const reopens =
    storageMode === "blocked" || browser.storageMode === "blocked";
  update({ storageMode });
  // A browser applies this setting when it opens a page.
  if (reopens) reopenPage();
}

let latestStart = 0;

export async function startTryout(tryout: Tryout) {
  const thisStart = ++latestStart;
  const storedPlan = await storedPlanFor(tryout.storedPlan);
  // Another tryout was picked while the passphrase key was being made.
  if (thisStart !== latestStart) return;
  update({
    tryout,
    storageMode: tryout.storageMode,
    keptText: storedPlan && JSON.stringify(storedPlan),
  });
  reopenPage(tryout.firstScreen);
}

async function storedPlanFor(
  kind: Tryout["storedPlan"],
): Promise<StoredPlan | null> {
  if (kind === "none") return null;
  if (kind === "neverShared") return exampleStoredPlan;
  return {
    ...exampleStoredPlan,
    lastShare: { at: Date.now(), plan: exampleStoredPlan.plan },
    passphraseKey: await passphraseKey,
  };
}

const passphraseKey = derivePassphraseKey("an invented passphrase");

void startTryout(tryouts[0]);
