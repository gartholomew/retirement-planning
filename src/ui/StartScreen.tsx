import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";

/** What the planner shows while this browser has no plan open. */
export function StartScreen({
  unopenedBecause,
  onExploreExample,
}: {
  /** Why this browser's plan didn't open, or null when it keeps none. */
  unopenedBecause: "newer" | "refused" | null;
  onExploreExample: () => void;
}) {
  return (
    <>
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
        {unopenedBecause === "newer" && (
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
        {unopenedBecause === "refused" && (
          <Alert severity="error">This browser's plan can't be opened.</Alert>
        )}
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
          {/* Setting up the household isn't built yet. */}
          <Button variant="contained" disabled>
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
