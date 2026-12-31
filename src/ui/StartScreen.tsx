import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { StoredPlanState } from "@/storedPlan";
import { NarrowPage } from "@/ui/NarrowPage";
import { productName } from "@/ui/productName";
import { ReloadButton } from "@/ui/ReloadButton";
import photo from "@/ui/startScreenPhoto.webp";

/** What the planner shows while this browser has no stored plan open. */
export function StartScreen({
  browserStoredPlanState,
  isStorageFailing,
  onSetUp,
  onExploreExample,
}: {
  browserStoredPlanState: Exclude<StoredPlanState, { status: "opened" }>;
  isStorageFailing: boolean;
  onSetUp: () => void;
  onExploreExample: () => void;
}) {
  return (
    <>
      <Box
        sx={[
          {
            position: "fixed",
            inset: 0,
            zIndex: -1,
            // To axe, a layer over the whole screen that takes clicks looks like an open dialog.
            pointerEvents: "none",
            backgroundImage: `url(${photo})`,
            backgroundSize: "cover",
            // Keeps the face in view when a narrow screen crops the photo's sides.
            backgroundPosition: "70% center",
            opacity: 0.11,
            // Slows at the end too, so the fade doesn't stop dead at full strength.
            animation: `${fadeIn} 6s ease-in-out`,
            "@media (prefers-reduced-motion: reduce)": { animation: "none" },
          },
          // The same opacity shows more against the dark scheme's page, so the photo is fainter there.
          (theme) => theme.applyStyles("dark", { opacity: 0.045 }),
        ]}
      />
      <NarrowPage>
        <Typography component="h1" sx={{ typography: { xs: "h4", sm: "h3" } }}>
          {productName}
        </Typography>
        <Typography sx={{ fontSize: "1.25rem" }}>
          A retirement planner for couples in British Columbia. Find out when
          each person can stop working, and how much can be spent in retirement.
        </Typography>
        {browserStoredPlanState.status === "newer" && (
          <Alert severity="warning" action={<ReloadButton />}>
            This browser's plan was saved by a newer version of the planner.
            Reload this page to get the new version.
          </Alert>
        )}
        {/* A failed save leaves a stored plan open, so on this screen, failing storage means the browser blocks it. */}
        {isStorageFailing && (
          <Alert severity="warning">
            This browser is blocking storage, so it can't open or save a plan.
          </Alert>
        )}
        {browserStoredPlanState.status === "refused" && (
          <Alert severity="error">This browser's plan can't be opened.</Alert>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button
            variant="contained"
            disabled={browserStoredPlanState.status !== "none"}
            onClick={onSetUp}
          >
            Set up the household
          </Button>
          <Button variant="outlined" onClick={onExploreExample}>
            Explore the example household
          </Button>
        </Stack>
        <HowItWorks />
        <Divider />
        <ResultsNotice />
      </NarrowPage>
    </>
  );
}

function HowItWorks() {
  return (
    <>
      <Typography variant="h5" component="h2" sx={{ pt: 2 }}>
        How it works
      </Typography>
      <Stack component="ol" spacing={2} sx={{ listStyle: "none", p: 0 }}>
        {howItWorksSteps.map(({ title, text }, index) => (
          <Stack key={title} component="li" direction="row" spacing={2}>
            <Avatar
              sx={{
                width: 28,
                height: 28,
                bgcolor: "primary.main",
                color: "primary.contrastText",
                fontSize: "1rem",
              }}
            >
              {index + 1}
            </Avatar>
            <div>
              <Typography component="h3" sx={{ fontWeight: 600 }}>
                {title}
              </Typography>
              <Typography>{text}</Typography>
            </div>
          </Stack>
        ))}
      </Stack>
    </>
  );
}

/** What to know before trusting the results: that they're estimates, and what the planner doesn't do yet. */
// TODO(https://github.com/gartholomew/retirement-planning/issues/67): shortcut: says results leave out tax on
// non-registered accounts; take that out once the projection pays it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: says results leave out CPP
// pensions; take that out once the projection pays them.
// TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: says results leave out OAS
// pensions; take that out once the projection pays them.
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: says results leave out mortgage
// payments; take that out once the projection makes them.
// TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: says results leave out part-time pay;
// take that out once the projection counts it.
function ResultsNotice() {
  return (
    <Stack spacing={1} sx={{ color: "text.secondary" }}>
      <Typography>The results are estimates, not financial advice.</Typography>
      <Typography>
        This thing is still being built; results leave out CPP and OAS pensions,
        part-time pay, mortgage payments and tax on non-registered accounts.
      </Typography>
    </Stack>
  );
}

const howItWorksSteps = [
  {
    title: "Set up the household",
    text: "Enter each person's age, pay and savings, and the household's spending. No data leaves this browser.",
  },
  {
    title: "Try scenarios",
    text: "Change when each person retires and how much the household spends to see if the money lasts.",
  },
  {
    title: "Share the plan",
    text: "Copy a link that opens the plan on another device.",
  },
];

// No end keyframe, so the photo fades up to its own opacity in each colour scheme.
const fadeIn = keyframes({ from: { opacity: 0 } });
