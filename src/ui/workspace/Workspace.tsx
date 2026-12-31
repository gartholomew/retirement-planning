import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import KeyboardDoubleArrowLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeft";
import KeyboardDoubleArrowRightIcon from "@mui/icons-material/KeyboardDoubleArrowRight";
import Fab from "@mui/material/Fab";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useState, type ReactNode } from "react";
import {
  sharingStatusOf,
  type StoredPlanAction,
  type StoredPlanStore,
} from "@/storedPlan";
import { GitHubAndColorSchemeButtons } from "@/ui/GitHubAndColorSchemeButtons";
import { productName } from "@/ui/productName";
import { useStartOfToday } from "@/ui/useStartOfToday";
import { useIsStorageFailing } from "@/ui/useIsStorageFailing";
import { useStoredPlanState } from "@/ui/useStoredPlanState";
import { DialogDrawer } from "@/ui/workspace/DialogDrawer";
import { LeversPanel } from "@/ui/workspace/LeversPanel";
import { ProjectionPanel } from "@/ui/workspace/ProjectionPanel";
import { SaveWarningBanner } from "@/ui/workspace/SaveWarningBanner";
import { ScenarioTabs } from "@/ui/workspace/ScenarioTabs";
import {
  SharePanel,
  SharingBanner,
  SharingStatusChip,
} from "@/ui/workspace/sharing";

/** The scenario tabs over the levers panel and the projection panel. On a phone, the levers open in a bottom sheet. */
export function Workspace({
  store,
  isExample,
  isOpenedBySetup,
}: {
  store: StoredPlanStore;
  isExample: boolean;
  /**
   * Whether "Open the workspace", at the end of household setup, opened the workspace. The workspace then starts with the
   * first scenario's name field open.
   */
  isOpenedBySetup: boolean;
}) {
  const storedPlanState = useStoredPlanState(store);
  const isStorageFailing = useIsStorageFailing(store);
  const startOfToday = useStartOfToday();
  const [isLeversSheetOpen, setIsLeversSheetOpen] = useState(false);
  const [isSharePanelOpen, setIsSharePanelOpen] = useState(false);
  const openSharePanel = () => {
    setIsSharePanelOpen(true);
  };
  // null at first, which selects the first scenario.
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(
    null,
  );
  // App shows the workspace only while its store has a stored plan open, so this never blanks the screen.
  if (storedPlanState.status !== "opened") return null;
  const { storedPlan } = storedPlanState;
  const { householdProfile, scenarios } = storedPlan.plan;
  const sharingStatus = sharingStatusOf(storedPlan, startOfToday);
  const changeStoredPlan = (action: StoredPlanAction) => {
    store.changeStoredPlan(action);
  };
  const selectedScenario =
    scenarios.find(({ id }) => id === selectedScenarioId) ?? scenarios[0];
  const leversPanel = selectedScenario && (
    <LeversPanel
      householdProfile={householdProfile}
      scenario={selectedScenario}
      onScenarioChange={(scenario) => {
        changeStoredPlan({ type: "scenarioEdited", scenario });
      }}
    />
  );
  return (
    <Box sx={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <Box component="header" sx={{ borderBottom: 1, borderColor: "divider" }}>
        {/* Each page needs a level-one heading. The workspace has no title on screen. */}
        <Typography component="h1" sx={visuallyHidden}>
          {productName}
        </Typography>
        {isExample ? (
          <Alert severity="info" square>
            This is the fictional example household. Edits aren't saved.
          </Alert>
        ) : (
          <>
            {isStorageFailing ? (
              <SaveWarningBanner
                sharingStatus={sharingStatus}
                onOpenSharePanel={openSharePanel}
              />
            ) : (
              <SharingBanner
                sharingStatus={sharingStatus}
                onOpenSharePanel={openSharePanel}
              />
            )}
          </>
        )}
        <Box
          sx={{
            display: "flex",
            // On a phone, the sharing status chip and the buttons go above the tabs, since the chip would leave the
            // tabs too little room. The example household has no chip.
            flexDirection: {
              xs: isExample ? "row" : "column-reverse",
              md: "row",
            },
          }}
        >
          <Box
            sx={{ display: "flex", alignItems: "center", flex: 1, minWidth: 0 }}
          >
            {selectedScenario && (
              <ScenarioTabs
                householdProfile={householdProfile}
                scenarios={scenarios}
                selectedScenario={selectedScenario}
                isNameFieldOpenAtFirst={isOpenedBySetup}
                onSelect={setSelectedScenarioId}
                onStoredPlanAction={changeStoredPlan}
              />
            )}
          </Box>
          <Stack
            direction="row"
            spacing={1}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              px: 1,
              py: 0.5,
            }}
          >
            {!isExample && (
              <SharingStatusChip
                sharingStatus={sharingStatus}
                onClick={openSharePanel}
              />
            )}
            <GitHubAndColorSchemeButtons />
          </Stack>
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
              setIsLeversSheetOpen(true);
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
        isOpen={isLeversSheetOpen}
        onClose={() => {
          setIsLeversSheetOpen(false);
        }}
      >
        {leversPanel}
      </DialogDrawer>
      <SharePanel
        isOpen={isSharePanelOpen}
        onClose={() => {
          setIsSharePanelOpen(false);
        }}
        storedPlan={storedPlan}
        sharingStatus={sharingStatus}
        onStoredPlanAction={changeStoredPlan}
        onRemovePlan={() => {
          store.removeStoredPlan();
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
  const [areLeversFolded, setAreLeversFolded] = useState(false);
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
        width: areLeversFolded ? "auto" : 340,
        borderRight: 1,
        borderColor: "divider",
      }}
    >
      <Box ref={stickyBoxRef} sx={{ position: "sticky", top: stickyTop }}>
        <Box sx={{ display: "flex", justifyContent: "flex-end", p: 1, pb: 0 }}>
          <IconButton
            aria-label={areLeversFolded ? "Show levers" : "Hide levers"}
            onClick={() => {
              setAreLeversFolded(!areLeversFolded);
            }}
          >
            {areLeversFolded ? (
              <KeyboardDoubleArrowRightIcon />
            ) : (
              <KeyboardDoubleArrowLeftIcon />
            )}
          </IconButton>
        </Box>
        {/* Folded levers stay built, so folding them away changes neither their groups nor a refused value. */}
        <Box sx={{ display: areLeversFolded ? "none" : "block" }}>
          {children}
        </Box>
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
