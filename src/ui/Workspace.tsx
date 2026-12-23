import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import KeyboardDoubleArrowLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeft";
import KeyboardDoubleArrowRightIcon from "@mui/icons-material/KeyboardDoubleArrowRight";
import Fab from "@mui/material/Fab";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";
import {
  sharingStatusOf,
  type StoredPlan,
  type StoredPlanAction,
} from "@/storedPlan";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";
import { DialogDrawer } from "@/ui/DialogDrawer";
import { LeversPanel } from "@/ui/LeversPanel";
import { ProjectionPanel } from "@/ui/ProjectionPanel";
import { requestPersistentStorage } from "@/ui/requestPersistentStorage";
import { ScenarioTabs } from "@/ui/ScenarioTabs";
import { SharePanel } from "@/ui/SharePanel";
import { SharingBanner } from "@/ui/SharingBanner";
import { SharingStatusChip } from "@/ui/SharingStatusChip";
import { UnsavedPlanBanner } from "@/ui/UnsavedPlanBanner";
import { useStartOfToday } from "@/ui/useStartOfToday";

/** The scenario tabs over the levers panel and the projection panel. On a phone, the levers open in a bottom sheet. */
export function Workspace({
  storedPlan,
  isSaved,
  onStoredPlanAction,
  isExample,
}: {
  storedPlan: StoredPlan;
  isSaved: boolean;
  onStoredPlanAction: (action: StoredPlanAction) => void;
  isExample: boolean;
}) {
  const { householdProfile, scenarios } = storedPlan.plan;
  const sharingStatus = sharingStatusOf(storedPlan, useStartOfToday());
  const [leversSheetOpen, setLeversSheetOpen] = useState(false);
  const [sharePanelOpen, setSharePanelOpen] = useState(false);
  const openSharePanel = () => {
    setSharePanelOpen(true);
  };
  // null at first, which selects the first scenario.
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(
    null,
  );
  const selectedScenario =
    scenarios.find(({ id }) => id === selectedScenarioId) ?? scenarios[0];
  const leversPanel = selectedScenario && (
    <LeversPanel
      householdProfile={householdProfile}
      scenario={selectedScenario}
      onScenarioChange={(scenario) => {
        onStoredPlanAction({ type: "scenarioEdited", scenario });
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
        {isExample ? (
          <Alert severity="info" square>
            This is the fictional example household. Edits aren't saved.
          </Alert>
        ) : isSaved ? (
          <SharingBanner
            sharingStatus={sharingStatus}
            onOpenSharePanel={openSharePanel}
          />
        ) : (
          <UnsavedPlanBanner
            sharingStatus={sharingStatus}
            onOpenSharePanel={openSharePanel}
          />
        )}
        <Box sx={{ display: "flex", alignItems: "center", pr: 1 }}>
          {selectedScenario && (
            <ScenarioTabs
              householdProfile={householdProfile}
              scenarios={scenarios}
              selectedScenario={selectedScenario}
              onSelect={setSelectedScenarioId}
              onStoredPlanAction={onStoredPlanAction}
            />
          )}
          {!isExample && (
            <SharingStatusChip
              sharingStatus={sharingStatus}
              onClick={openSharePanel}
            />
          )}
          <ColorSchemeMenu />
        </Box>
      </Box>
      <Box
        sx={{
          flex: 1,
          display: "grid",
          gridTemplateColumns: { md: "auto 1fr" },
        }}
      >
        <LeversAside>{leversPanel}</LeversAside>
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
              setLeversSheetOpen(true);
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
      <DialogDrawer
        label="Levers"
        anchor="bottom"
        open={leversSheetOpen}
        onClose={() => {
          setLeversSheetOpen(false);
        }}
      >
        {leversPanel}
      </DialogDrawer>
      <SharePanel
        open={sharePanelOpen}
        onClose={() => {
          setSharePanelOpen(false);
        }}
        storedPlan={storedPlan}
        sharingStatus={sharingStatus}
        onPassphraseSet={(passphraseKey) => {
          onStoredPlanAction({ type: "passphraseSet", passphraseKey });
        }}
        onShare={(sharedPlan) => {
          onStoredPlanAction({
            type: "planShared",
            sharedPlan,
          });
          void requestPersistentStorage();
        }}
      />
    </Box>
  );
}

/**
 * The levers beside the results, from MUI's md breakpoint up. "Hide levers" folds them away and "Show levers" brings
 * them back. They move up with the page until their bottom shows, then stay put.
 */
function LeversAside({ children }: { children: ReactNode }) {
  const [folded, setFolded] = useState(false);
  const [stickyTop, setStickyTop] = useState(0);
  // A box taller than the window sticks once its bottom shows, and a shorter one sticks at the window's top.
  const stickyBoxRef = (box: HTMLElement | null) => {
    if (!box) return;
    const update = () => {
      setStickyTop(Math.min(0, window.innerHeight - box.offsetHeight));
    };
    // The observer also calls update once as it starts.
    const observer = new ResizeObserver(update);
    observer.observe(box);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  };
  return (
    <Box
      component="aside"
      aria-label="Levers"
      sx={{
        display: { xs: "none", md: "block" },
        width: folded ? "auto" : 340,
        borderRight: 1,
        borderColor: "divider",
      }}
    >
      <Box ref={stickyBoxRef} sx={{ position: "sticky", top: stickyTop }}>
        <Box sx={{ display: "flex", justifyContent: "flex-end", p: 1, pb: 0 }}>
          <IconButton
            aria-label={folded ? "Show levers" : "Hide levers"}
            onClick={() => {
              setFolded(!folded);
            }}
          >
            {folded ? (
              <KeyboardDoubleArrowRightIcon />
            ) : (
              <KeyboardDoubleArrowLeftIcon />
            )}
          </IconButton>
        </Box>
        {/* Folded levers stay built, so folding them away changes neither their groups nor a refused value. */}
        <Box sx={{ display: folded ? "none" : "block" }}>{children}</Box>
      </Box>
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
