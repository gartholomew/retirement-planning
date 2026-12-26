import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Stack from "@mui/material/Stack";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { StoredPlanCopy } from "@/storedPlan";
import { GitHubAndColorSchemeButtons } from "@/ui/GitHubAndColorSchemeButtons";
import { productName } from "@/ui/productName";
import { ReloadButton } from "@/ui/ReloadButton";
import photo from "@/ui/startScreenPhoto.webp";

/** What the planner shows while this browser has no stored plan open. */
export function StartScreen({
  browserCopy,
  onSetUp,
  onExploreExample,
}: {
  browserCopy: Exclude<StoredPlanCopy, { status: "opened" }>;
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
      <Stack
        component="header"
        direction="row"
        sx={{ justifyContent: "flex-end", p: 1 }}
      >
        <GitHubAndColorSchemeButtons />
      </Stack>
      <Stack
        component="main"
        spacing={3}
        sx={{ maxWidth: 560, mx: "auto", px: 2, py: 8 }}
      >
        <Typography component="h1" sx={{ typography: { xs: "h4", sm: "h3" } }}>
          {productName}
        </Typography>
        <Typography sx={{ fontSize: "1.25rem" }}>
          A retirement planner for couples in British Columbia. Find out when
          each person can stop working, and how much can be spent in retirement.
        </Typography>
        {browserCopy.status === "newer" && (
          <Alert severity="warning" action={<ReloadButton />}>
            This browser's plan was saved by a newer version of the planner.
            Reload this page to get the new version.
          </Alert>
        )}
        {browserCopy.status === "refused" && (
          <Alert severity="error">This browser's plan can't be opened.</Alert>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          <Button
            variant="contained"
            disabled={browserCopy.status !== "none"}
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
      </Stack>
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
// TODO(https://github.com/gartholomew/retirement-planning/issues/66): shortcut: says results leave out tax; take that
// out once the projection pays it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/70): shortcut: says setup doesn't ask for savings;
// take that out once it does.
// TODO(https://github.com/gartholomew/retirement-planning/issues/74): shortcut: says results leave out CPP; take that
// out once the projection pays it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/76): shortcut: says results leave out OAS; take that
// out once the projection pays it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/79): shortcut: says results leave out mortgage
// payments; take that out once the projection makes them.
// TODO(https://github.com/gartholomew/retirement-planning/issues/82): shortcut: says results leave out part-time pay;
// take that out once the projection counts it.
// TODO(https://github.com/gartholomew/retirement-planning/issues/91): shortcut: says plan links can't be opened; take
// that out once they can.
function ResultsNotice() {
  return (
    <Stack spacing={1} sx={{ color: "text.secondary" }}>
      <Typography>The results are estimates, not financial advice.</Typography>
      <Typography>
        The planner is still being built. Results leave out tax, CPP, OAS,
        part-time pay and mortgage payments. Setup doesn't ask for savings, and
        plan links can't be opened.
      </Typography>
    </Stack>
  );
}

const howItWorksSteps = [
  {
    title: "Set up the household",
    text: "Enter each person's age and pay, and the household's spending. Everything entered stays in this browser.",
  },
  {
    title: "Try scenarios",
    text: "Change when each person retires and how much the household spends to see if the money lasts.",
  },
  {
    title: "Share the plan",
    text: "Copy a link, locked with a passphrase, that opens the plan on another device.",
  },
];

// No end keyframe, so the photo fades up to its own opacity in each colour scheme.
const fadeIn = keyframes({ from: { opacity: 0 } });
