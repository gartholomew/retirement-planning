import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { keyframes } from "@mui/material/styles";
import Typography from "@mui/material/Typography";
import type { StoredPlanCopy } from "@/storedPlan";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";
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
        <ColorSchemeMenu />
      </Stack>
      <Stack
        component="main"
        spacing={3}
        sx={{ maxWidth: 560, mx: "auto", px: 2, py: 8 }}
      >
        <Typography variant="h4" component="h1">
          When can each of us stop working, and how much can we spend?
        </Typography>
        <Typography>Everything entered stays in this browser.</Typography>
        {browserCopy.status === "newer" && (
          <Alert
            severity="warning"
            action={
              <Button
                color="inherit"
                onClick={() => {
                  location.reload();
                }}
              >
                Reload
              </Button>
            }
          >
            This browser's plan was saved by a newer version of the planner.
            Reload this page to get the new version.
          </Alert>
        )}
        {browserCopy.status === "none" && browserCopy.storageBlocked && (
          <Alert severity="warning">
            This browser is blocking storage, so it can&apos;t open or save a
            plan.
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
      </Stack>
    </>
  );
}

// No end keyframe, so the photo fades up to its own opacity in each colour scheme.
const fadeIn = keyframes({ from: { opacity: 0 } });
