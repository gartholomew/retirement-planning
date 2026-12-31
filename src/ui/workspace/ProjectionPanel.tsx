import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { lazy, Suspense, useState, type ReactNode } from "react";
import type { HouseholdProfile, Scenario } from "@/engine";
import { ReloadButton } from "@/ui/ReloadButton";
import { AuditView } from "@/ui/workspace/AuditView";
import { HeadlineCard } from "@/ui/workspace/HeadlineCard";
import { useProjection } from "@/ui/workspace/useProjection";

/**
 * A scenario's projection: its headline card, its charts, and "Year by year", which opens its audit view. Shows nothing
 * until the first projection arrives or fails. The charts and "Year by year" show once the charts have loaded, or a
 * message with "Reload" in the charts' place if they can't be. From a failure until the next projection arrives, shows a
 * message with "Reload" instead.
 */
export function ProjectionPanel({
  householdProfile,
  scenario,
}: {
  householdProfile: HouseholdProfile;
  scenario: Scenario;
}) {
  const latestProjection = useProjection(householdProfile, scenario);
  const [isAuditViewOpen, setIsAuditViewOpen] = useState(false);
  if (latestProjection.status === "none") return null;
  if (latestProjection.status === "failed") {
    // The message replaces an open audit view, which would otherwise open again by itself when a projection arrives.
    if (isAuditViewOpen) setIsAuditViewOpen(false);
    return (
      <ReloadAlert>
        The planner couldn't work out the results. Reload this page to try
        again.
      </ReloadAlert>
    );
  }
  const { projection } = latestProjection;
  return (
    <Stack spacing={2}>
      <HeadlineCard projection={projection} />
      <Suspense>
        <LazyProjectionCharts years={projection.years} />
        {/* The button waits for the charts, which would otherwise push it down as someone clicks it. */}
        <Button
          variant="outlined"
          onClick={() => {
            setIsAuditViewOpen(true);
          }}
          sx={{ alignSelf: "flex-start" }}
        >
          Year by year
        </Button>
      </Suspense>
      <AuditView
        householdProfile={householdProfile}
        projection={projection}
        isOpen={isAuditViewOpen}
        onClose={() => {
          setIsAuditViewOpen(false);
        }}
      />
    </Stack>
  );
}

async function loadProjectionChartsOrAlert() {
  try {
    const { ProjectionCharts } =
      await import("@/ui/workspace/projectionCharts");
    return { default: ProjectionCharts };
  } catch {
    return { default: ChartsLoadFailedAlert };
  }
}

const ChartsLoadFailedAlert = () => (
  <ReloadAlert>
    The planner couldn't load the charts. Reload this page to try again.
  </ReloadAlert>
);

const ReloadAlert = ({ children }: { children: ReactNode }) => (
  <Alert severity="error" action={<ReloadButton />}>
    {children}
  </Alert>
);

// The charts are a large part of the app's code, so they have a file of their own. It starts loading when the page opens,
// and the start screen doesn't wait for it.
const projectionChartsPromise = loadProjectionChartsOrAlert();
const LazyProjectionCharts = lazy(() => projectionChartsPromise);
