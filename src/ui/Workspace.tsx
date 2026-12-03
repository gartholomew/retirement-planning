import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import Fab from "@mui/material/Fab";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { changeStoredPlan, type StoredPlan } from "@/plan";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";
import { LeversPanel } from "@/ui/LeversPanel";
import { ProjectionPanel } from "@/ui/ProjectionPanel";

/** The scenario tabs over the levers panel and the projection panel. On a phone, the levers open in a bottom sheet. */
export function Workspace({
  openedStoredPlan,
  storage,
  isExample,
}: {
  /** The workspace keeps it from then on, and saves each change to storage. */
  openedStoredPlan: StoredPlan;
  storage: Pick<Storage, "setItem">;
  isExample: boolean;
}) {
  const [storedPlan, setStoredPlan] = useState(openedStoredPlan);
  const { householdProfile, scenarios } = storedPlan.plan;
  const [leversOpen, setLeversOpen] = useState(false);
  // TODO(https://github.com/gartholomew/retirement-planning/issues/71): shortcut: the first tab is always selected;
  // keep the selected tab in state.
  const selectedTab = 0;
  const selectedScenario = scenarios[selectedTab];
  const leversPanel = selectedScenario && (
    <LeversPanel
      householdProfile={householdProfile}
      scenario={selectedScenario}
      onScenarioChange={(scenario) => {
        setStoredPlan(
          changeStoredPlan(storage, storedPlan, {
            type: "scenarioEdited",
            scenario,
          }),
        );
      }}
    />
  );
  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: "divider" }}>
        {/* Each page needs a level-one heading. The workspace has no title on screen. */}
        <Typography component="h1" sx={visuallyHidden}>
          Retirement planner
        </Typography>
        {isExample && (
          <Alert severity="info" square>
            This is the fictional example household. Edits aren't saved.
          </Alert>
        )}
        {/* The tabs scroll, so the colour scheme menu keeps its place at the end on a phone. */}
        <Box sx={{ display: "flex", alignItems: "center", pr: 1 }}>
          <Tabs
            value={selectedTab}
            aria-label="Scenarios"
            variant="scrollable"
            sx={{ flex: 1, minWidth: 0 }}
          >
            {scenarios.map(({ id, name }) => (
              <Tab key={id} label={name} />
            ))}
          </Tabs>
          <ColorSchemeMenu />
        </Box>
      </Box>
      <Box
        sx={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: { md: "340px 1fr" },
        }}
      >
        <Box
          component="aside"
          aria-label="Levers"
          sx={{
            display: { xs: "none", md: "block" },
            borderRight: 1,
            borderColor: "divider",
          }}
        >
          {leversPanel}
        </Box>
        <Box component="main" sx={{ p: 2, minWidth: 0 }}>
          {selectedScenario && (
            <ProjectionPanel
              householdProfile={householdProfile}
              scenario={selectedScenario}
            />
          )}
          <Fab
            variant="extended"
            color="primary"
            onClick={() => {
              setLeversOpen(true);
            }}
            sx={{
              display: { md: "none" },
              position: "fixed",
              right: 16,
              bottom: 16,
            }}
          >
            Levers
          </Fab>
        </Box>
      </Box>
      <Drawer
        anchor="bottom"
        open={leversOpen}
        onClose={() => {
          setLeversOpen(false);
        }}
        slotProps={{
          paper: {
            role: "dialog",
            "aria-modal": true,
            "aria-label": "Levers",
            sx: { maxHeight: "75vh" },
          },
        }}
      >
        {leversPanel}
      </Drawer>
    </Box>
  );
}

// MUI's own visuallyHidden, from @mui/utils, which the app doesn't depend on directly.
const visuallyHidden = {
  border: 0,
  clip: "rect(0 0 0 0)",
  height: "1px",
  margin: "-1px",
  overflow: "hidden",
  padding: 0,
  position: "absolute",
  whiteSpace: "nowrap",
  width: "1px",
} as const;
