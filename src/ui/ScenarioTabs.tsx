import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogTitle from "@mui/material/DialogTitle";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { SavedScenario, StoredPlanAction } from "@/storedPlan";

/** A tab for each saved scenario, with a menu to duplicate or delete it. */
export function ScenarioTabs({
  scenarios,
  selectedScenario,
  onSelect,
  onStoredPlanAction,
}: {
  scenarios: SavedScenario[];
  selectedScenario: SavedScenario;
  onSelect: (scenarioId: string) => void;
  /** Called with each change to the saved scenarios. */
  onStoredPlanAction: (action: StoredPlanAction) => void;
}) {
  const selectedTabRef = useRef<HTMLDivElement>(null);
  // The tab the menu hangs from while it's open, and null while it's closed. It's always the selected tab.
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const selectedIndex = scenarios.indexOf(selectedScenario);
  // The next scenario, or the one before when the selected one is last. The only scenario has neither, and can't be
  // deleted.
  const scenarioSelectedAfterDeletion =
    scenarios[selectedIndex + 1] ?? scenarios[selectedIndex - 1];
  const saveAndSelectScenario = (
    action: StoredPlanAction,
    scenarioId: string,
  ) => {
    // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the tab now selected has to be on the page, and in selectedTabRef, before it can take the focus.
    flushSync(() => {
      onStoredPlanAction(action);
      onSelect(scenarioId);
    });
    selectedTabRef.current?.focus();
  };
  return (
    <>
      <Tabs
        value={selectedScenario.id}
        onChange={(_event, scenarioId: string) => {
          onSelect(scenarioId);
        }}
        aria-label="Scenarios"
        // The tabs scroll when they don't fit, so what comes after them in the row stays on screen on a phone.
        variant="scrollable"
        sx={{ flex: 1, minWidth: 0 }}
      >
        {scenarios.map((scenario) => {
          const isSelected = scenario === selectedScenario;
          return (
            <Tab
              key={scenario.id}
              ref={isSelected ? selectedTabRef : undefined}
              value={scenario.id}
              label={scenario.name}
              icon={<ArrowDropDownIcon />}
              iconPosition="end"
              aria-haspopup={isSelected ? "menu" : undefined}
              aria-expanded={isSelected ? menuAnchor !== null : undefined}
              onClick={(event) => {
                // A tab can't contain a button, so the arrow is only a picture, which the keyboard can't reach. Pressing
                // the selected tab opens its menu too, so the keyboard can open it.
                if (isSelected || event.target instanceof SVGElement)
                  setMenuAnchor(event.currentTarget);
              }}
              // MUI makes a tab with an icon taller, to fit one above the label.
              sx={{ minHeight: 48 }}
            />
          );
        })}
      </Tabs>
      <ScenarioMenu
        anchor={menuAnchor}
        canDelete={scenarioSelectedAfterDeletion !== undefined}
        onClose={() => {
          setMenuAnchor(null);
        }}
        onDuplicate={() => {
          const copyId = crypto.randomUUID();
          saveAndSelectScenario(
            { type: "scenarioDuplicated", id: selectedScenario.id, copyId },
            copyId,
          );
        }}
        onDelete={() => {
          setDeleteDialogOpen(true);
        }}
      />
      {scenarioSelectedAfterDeletion && (
        <DeleteScenarioDialog
          // A deleted scenario's dialog goes with it, rather than fade out with the next scenario's name in it.
          key={selectedScenario.id}
          scenarioName={selectedScenario.name}
          open={deleteDialogOpen}
          onCancel={() => {
            setDeleteDialogOpen(false);
          }}
          onDelete={() => {
            setDeleteDialogOpen(false);
            saveAndSelectScenario(
              { type: "scenarioDeleted", id: selectedScenario.id },
              scenarioSelectedAfterDeletion.id,
            );
          }}
        />
      )}
    </>
  );
}

/** The menu under the selected scenario's tab. */
function ScenarioMenu({
  anchor,
  canDelete,
  onClose,
  onDuplicate,
  onDelete,
}: {
  /** The tab the menu hangs from while it's open, and null while it's closed. */
  anchor: HTMLElement | null;
  canDelete: boolean;
  onClose: () => void;
  onDuplicate: () => void;
  /** Called when "Delete…" is chosen, before anything is deleted. */
  onDelete: () => void;
}) {
  const choose = (action: () => void) => {
    // A closed menu still takes clicks as it fades out, so a double-click on "Duplicate" would make two copies.
    if (!anchor) return;
    onClose();
    action();
  };
  return (
    <Menu anchorEl={anchor} open={anchor !== null} onClose={onClose}>
      <MenuItem
        onClick={() => {
          choose(onDuplicate);
        }}
      >
        Duplicate
      </MenuItem>
      <MenuItem
        disabled={!canDelete}
        onClick={() => {
          choose(onDelete);
        }}
      >
        Delete…
      </MenuItem>
    </Menu>
  );
}

function DeleteScenarioDialog({
  scenarioName,
  open,
  onCancel,
  onDelete,
}: {
  scenarioName: string;
  open: boolean;
  onCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle>Delete "{scenarioName}"?</DialogTitle>
      <DialogActions>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" onClick={onDelete}>
          Delete
        </Button>
      </DialogActions>
    </Dialog>
  );
}
