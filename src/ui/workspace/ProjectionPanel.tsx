import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useState } from "react";
import type { HouseholdProfile, Scenario } from "@/engine";
import { ReloadButton } from "@/ui/ReloadButton";
import { AuditView } from "@/ui/workspace/AuditView";
import { HeadlineCard } from "@/ui/workspace/HeadlineCard";
import { ProjectionCharts } from "@/ui/workspace/projectionCharts";
import { useProjection } from "@/ui/workspace/useProjection";

/**
 * A scenario's projection: its headline card, its charts, and "Year by year", which opens its audit view. Shows nothing
 * until the first projection arrives or fails. From a failure until the next projection arrives, shows a message with
 * "Reload" instead.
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
      <Alert severity="error" action={<ReloadButton />}>
        The planner couldn't work out the results. Reload this page to try
        again.
      </Alert>
    );
  }
  const { projection } = latestProjection;
  return (
    <Stack spacing={2}>
      <HeadlineCard projection={projection} />
      <ProjectionCharts years={projection.years} />
      <Button
        variant="outlined"
        onClick={() => {
          setIsAuditViewOpen(true);
        }}
        sx={{ alignSelf: "flex-start" }}
      >
        Year by year
      </Button>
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
