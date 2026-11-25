import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import Fab from "@mui/material/Fab";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import type { StoredPlan } from "@/plan";
import type { Variant } from "@/ui/ColourSchemePrototype";
import {
  SchemeCycleFab,
  SchemeMenuButton,
  SchemeToggle,
} from "@/ui/ColourSchemePrototype";

/** The scenario tabs over the levers panel and the results. On a phone, the levers open in a bottom sheet. */
export function Workspace({
  storedPlan,
  isExample,
  variant,
}: {
  storedPlan: StoredPlan;
  isExample: boolean;
  variant: Variant;
}) {
  const [leversOpen, setLeversOpen] = useState(false);
  const levers = <Box sx={{ p: 2 }} />;
  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: "divider" }}>
        {/* PROTOTYPE B: a title row above everything, the toggle at its end. */}
        {variant === "B" ? (
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              px: 2,
              py: 1,
            }}
          >
            <Typography component="h1" variant="h6" sx={{ flex: 1 }}>
              Retirement planner
            </Typography>
            <SchemeToggle labelsFrom="sm" />
          </Box>
        ) : (
          // Each page needs a level-one heading. The workspace has no title on screen.
          <Typography component="h1" sx={visuallyHidden}>
            Retirement planner
          </Typography>
        )}
        {isExample && (
          <Alert severity="info" square>
            This is the fictional example household. Edits aren't saved.
          </Alert>
        )}
        {/* PROTOTYPE A: the menu button pinned at the end of the tab bar, the tabs scrolling. */}
        <Box sx={{ display: "flex", alignItems: "center" }}>
          <Tabs
            value={0}
            aria-label="Scenarios"
            variant="scrollable"
            scrollButtons="auto"
            sx={{ flex: 1, minWidth: 0 }}
          >
            {[...storedPlan.plan.scenarios, ...prototypeScenarios].map(
              ({ id, name }) => (
                <Tab key={id} label={name} />
              ),
            )}
          </Tabs>
          {variant === "A" && <SchemeMenuButton />}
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
            display: { xs: "none", md: "flex" },
            flexDirection: "column",
            borderRight: 1,
            borderColor: "divider",
          }}
        >
          <Box sx={{ flex: 1 }}>{levers}</Box>
          {/* PROTOTYPE C: the toggle at the foot of the levers, held in view as the page scrolls. */}
          {variant === "C" && (
            <Box
              sx={{
                position: "sticky",
                bottom: 0,
                p: 2,
                borderTop: 1,
                borderColor: "divider",
                bgcolor: "background.paper",
              }}
            >
              <SchemeToggle fullWidth />
            </Box>
          )}
        </Box>
        <Box component="main" sx={{ p: 2, minWidth: 0 }}>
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
          {variant === "C" && <SchemeCycleFab />}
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
        {levers}
      </Drawer>
    </Box>
  );
}

// PROTOTYPE: more tabs, to see whether the switch crowds the tab bar.
const prototypeScenarios = [
  { id: "p1", name: "Retire at 60" },
  { id: "p2", name: "Part-time from 58" },
  { id: "p3", name: "Sell the house at 70" },
];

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
