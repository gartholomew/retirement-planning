// PROTOTYPE for issue 330, never to be merged. The dark bar under the planner: what to try, the pretend browser's
// storage, and where the plan is after each change.
import Box from "@mui/material/Box";
import { useState } from "react";
import type { Plan, StoredPlan, StoredPlanCopy } from "@/storedPlan";
import {
  reopenPage,
  setStorageMode,
  startTryout,
  tryouts,
  type PretendBrowser,
  type StorageMode,
} from "@/ui/prototype/prototypeBrowser";

const storageModes: [StorageMode, string][] = [
  ["works", "Works"],
  ["full", "Full"],
  ["blocked", "Blocked"],
];

export function PrototypeBar({
  browser,
  onScreen,
  isExample,
  settingUp,
}: {
  browser: PretendBrowser;
  onScreen: StoredPlanCopy;
  isExample: boolean;
  settingUp: boolean;
}) {
  const [folded, setFolded] = useState(false);
  const rows = whereThePlanIs(browser, onScreen, isExample, settingUp);
  return (
    <>
      {/* Keeps the end of the page clear of the bar. */}
      <Box sx={{ height: folded ? 48 : { xs: 420, md: 220 } }} />
      <Box
        component="section"
        aria-label="Prototype controls"
        sx={{
          position: "fixed",
          insetInline: 0,
          bottom: 0,
          // Over the share panel too, so the bar can be read and used while it's open.
          zIndex: 2000,
          bgcolor: "#1c1b22",
          color: "#f4f2ee",
          borderTop: "3px solid #f2b84b",
          px: 2,
          py: 1,
          fontSize: 14,
          lineHeight: 1.45,
          maxHeight: "50dvh",
          overflow: "auto",
          "& button": {
            font: "inherit",
            color: "inherit",
            bgcolor: "transparent",
            border: "1px solid #77737f",
            borderRadius: 1,
            px: 1,
            py: 0.25,
            cursor: "pointer",
          },
          "& button[aria-pressed=true]": {
            bgcolor: "#f2b84b",
            borderColor: "#f2b84b",
            color: "#1c1b22",
          },
          "& h2": { font: "inherit", fontWeight: 700, m: 0, mb: 0.5 },
        }}
      >
        <Box
          sx={{
            display: "flex",
            gap: 0.75,
            flexWrap: "wrap",
            mb: folded ? 0 : 1,
          }}
        >
          <Box component="strong" sx={{ color: "#f2b84b", mr: 0.5 }}>
            PROTOTYPE
          </Box>
          {tryouts.map((tryout) => (
            <button
              key={tryout.name}
              type="button"
              aria-pressed={tryout === browser.tryout}
              onClick={() => void startTryout(tryout)}
            >
              {tryout.name}
            </button>
          ))}
          <Box sx={{ ml: "auto" }}>
            <button
              type="button"
              onClick={() => {
                setFolded(!folded);
              }}
            >
              {folded ? "Show" : "Hide"}
            </button>
          </Box>
        </Box>
        {!folded && (
          <Box
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: { md: "1.2fr 0.8fr 1.3fr" },
            }}
          >
            <div>
              <h2>Try this</h2>
              <Box component="ol" sx={{ m: 0, pl: 2.5 }}>
                {browser.tryout.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </Box>
            </div>
            <div>
              <h2>The browser&apos;s storage</h2>
              <Box sx={{ display: "flex", gap: 0.75, mb: 1 }}>
                {storageModes.map(([mode, label]) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={mode === browser.storageMode}
                    onClick={() => {
                      setStorageMode(mode);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </Box>
              <button
                type="button"
                onClick={() => {
                  reopenPage();
                }}
              >
                Close and reopen the page
              </button>
            </div>
            <div>
              <h2>Where the plan is</h2>
              <Box
                component="dl"
                sx={{
                  m: 0,
                  display: "grid",
                  gridTemplateColumns: "auto 1fr",
                  columnGap: 1.5,
                  "& dt": { color: "#b9b5c2" },
                  "& dd": { m: 0 },
                }}
              >
                {rows.map(([place, plan]) => (
                  <Box key={place} sx={{ display: "contents" }}>
                    <dt>{place}</dt>
                    <dd>{plan}</dd>
                  </Box>
                ))}
              </Box>
            </div>
          </Box>
        )}
      </Box>
    </>
  );
}

function whereThePlanIs(
  { storageMode, keptText }: PretendBrowser,
  onScreen: StoredPlanCopy,
  isExample: boolean,
  settingUp: boolean,
): [string, string][] {
  const kept =
    keptText === null ? null : (JSON.parse(keptText) as StoredPlan).plan;
  const open = onScreen.status === "opened" ? onScreen.storedPlan : null;
  const inBrowser = (compareWith: Plan | null) =>
    storageMode === "blocked"
      ? "Can't be read or saved"
      : inWords(kept, compareWith);
  if (isExample || !open)
    return [
      ["On screen", isExample ? "The example household" : "No plan yet"],
      ["In the browser", inBrowser(null)],
      [
        "If the page closes now",
        settingUp
          ? "Everything typed so far is lost, as today."
          : "Nothing is lost.",
      ],
    ];
  const { plan, lastShare } = open;
  const linkHasIt = isSame(lastShare?.plan ?? null, plan);
  const browserHasIt = storageMode !== "blocked" && isSame(kept, plan);
  const isSaved = onScreen.status === "opened" && onScreen.isSaved;
  let loss = "The latest changes are lost.";
  if (isSaved) loss = "Nothing is lost.";
  else if (browserHasIt)
    loss = "The plan is safe. The new passphrase or last share is lost.";
  else if (linkHasIt)
    loss = "This browser loses the latest plan, but the plan link has it.";
  else if (!kept || storageMode === "blocked") loss = "The whole plan is lost.";
  return [
    ["On screen", summaryOf(plan)],
    ["In the browser", inBrowser(plan)],
    ["In the plan link", inWords(lastShare?.plan ?? null, plan)],
    ["If the page closes now", loss],
  ];
}

const isSame = (one: Plan | null, other: Plan | null) =>
  sortedJson(one) === sortedJson(other);

// A loaded plan can hold the same fields in another order.
const sortedJson = (plan: Plan | null) =>
  JSON.stringify(plan, (_key, value: unknown) =>
    value !== null && typeof value === "object" && !Array.isArray(value)
      ? Object.fromEntries(
          Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)),
        )
      : value,
  );

function inWords(plan: Plan | null, onScreen: Plan | null) {
  if (!plan) return "None";
  if (!onScreen) return summaryOf(plan);
  return isSame(plan, onScreen)
    ? "Same as on screen"
    : `Older: ${summaryOf(plan)}`;
}

const summaryOf = ({ scenarios }: Plan) =>
  scenarios
    .map(
      ({ name, levers }) =>
        `${name} ($${levers.retirementSpending.toLocaleString("en-CA")} a year)`,
    )
    .join(", ");
