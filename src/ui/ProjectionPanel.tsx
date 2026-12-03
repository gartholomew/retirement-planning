import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import { useState } from "react";
import type { HouseholdProfile, Scenario } from "@/engine";
import { AuditView } from "@/ui/AuditView";
import { HeadlineCard } from "@/ui/HeadlineCard";
import { useProjection } from "@/ui/useProjection";

/**
 * A scenario's projection: its headline card, and "Year by year", which opens its audit view. Shows nothing until the
 * projection arrives.
 */
export function ProjectionPanel({
  householdProfile,
  scenario,
}: {
  householdProfile: HouseholdProfile;
  scenario: Scenario;
}) {
  const projection = useProjection(householdProfile, scenario);
  const [auditViewOpen, setAuditViewOpen] = useState(false);
  if (!projection) return null;
  return (
    <Stack spacing={2}>
      <HeadlineCard
        householdProfile={householdProfile}
        scenario={scenario}
        projection={projection}
      />
      <Button
        variant="outlined"
        onClick={() => {
          setAuditViewOpen(true);
        }}
        sx={{ alignSelf: "flex-start" }}
      >
        Year by year
      </Button>
      <AuditView
        householdProfile={householdProfile}
        projection={projection}
        open={auditViewOpen}
        onClose={() => {
          setAuditViewOpen(false);
        }}
      />
    </Stack>
  );
}
