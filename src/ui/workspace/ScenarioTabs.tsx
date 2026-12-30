import AddIcon from "@mui/icons-material/Add";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import Backdrop from "@mui/material/Backdrop";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Popper from "@mui/material/Popper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { newScenario, type HouseholdProfile } from "@/engine";
import type { SavedScenario, StoredPlanAction } from "@/storedPlan";

/** A tab for each saved scenario, with a menu to rename, duplicate or delete it, and a button that adds a scenario. */
export function ScenarioTabs({
  householdProfile,
  scenarios,
  selectedScenario,
  isNameFieldOpenAtFirst,
  onSelect,
  onStoredPlanAction,
}: {
  householdProfile: HouseholdProfile;
  scenarios: SavedScenario[];
  selectedScenario: SavedScenario;
  /** Whether the tabs first show with the selected scenario's name field open. */
  isNameFieldOpenAtFirst: boolean;
  onSelect: (scenarioId: string) => void;
  /** Called with each change to the saved scenarios. */
  onStoredPlanAction: (action: StoredPlanAction) => void;
}) {
  const selectedTabRef = useRef<HTMLDivElement>(null);
  // The tab the menu hangs from while it's open, and null while it's closed. It's always the selected tab.
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  // The tab the name field covers while a scenario is being named, and null otherwise. It's always the selected tab.
  const [nameFieldAnchor, setNameFieldAnchor] = useState<HTMLElement | null>(
    null,
  );
  // The name field needs its tab on the page first. A layout effect opens the field before the browser paints the tab
  // without the field.
  useLayoutEffect(() => {
    if (isNameFieldOpenAtFirst) setNameFieldAnchor(selectedTabRef.current);
  }, [isNameFieldOpenAtFirst]);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  // Another browser tab can delete the selected scenario. Whatever was open on the scenario's tab here closes, rather
  // than rename or delete the scenario selected in its place.
  const [previousSelectedId, setPreviousSelectedId] = useState(
    selectedScenario.id,
  );
  if (previousSelectedId !== selectedScenario.id) {
    setPreviousSelectedId(selectedScenario.id);
    if (!scenarios.some(({ id }) => id === previousSelectedId)) {
      setMenuAnchor(null);
      setNameFieldAnchor(null);
      setIsDeleteDialogOpen(false);
    }
  }
  const selectedIndex = scenarios.indexOf(selectedScenario);
  // The next scenario, or the one before when the selected one is last. The only scenario has neither, and can't be
  // deleted.
  const scenarioSelectedAfterDeletion =
    scenarios[selectedIndex + 1] ?? scenarios[selectedIndex - 1];
  // Another browser tab can delete every other scenario. The dialog goes, and doesn't come back with the next scenario.
  if (isDeleteDialogOpen && !scenarioSelectedAfterDeletion)
    setIsDeleteDialogOpen(false);
  const focusSelectedTabAfter = (update: () => void) => {
    // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the tab now selected has to be on the page, and in selectedTabRef, before it can take the focus.
    flushSync(update);
    selectedTabRef.current?.focus();
  };
  const saveAndSelectScenario = (
    action: StoredPlanAction,
    scenarioId: string,
  ) => {
    focusSelectedTabAfter(() => {
      onStoredPlanAction(action);
      onSelect(scenarioId);
    });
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
        sx={{ minWidth: 0 }}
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
              sx={{
                // MUI makes a tab with an icon taller, to fit one above the label.
                minHeight: 48,
                // Room for the name field over it.
                minWidth:
                  isSelected && nameFieldAnchor ? nameFieldMinWidth : undefined,
              }}
            />
          );
        })}
      </Tabs>
      {nameFieldAnchor && (
        <ScenarioNameField
          // Another browser tab can rename the scenario. A new field shows the new name, where the old one would save
          // its own text over it.
          key={selectedScenario.name}
          tab={nameFieldAnchor}
          scenarioName={selectedScenario.name}
          onRename={(name) => {
            setNameFieldAnchor(null);
            onStoredPlanAction({
              type: "scenarioRenamed",
              id: selectedScenario.id,
              name,
            });
          }}
          onCancel={() => {
            focusSelectedTabAfter(() => {
              setNameFieldAnchor(null);
            });
          }}
        />
      )}
      <Tooltip title="New scenario">
        <IconButton
          onClick={() => {
            const newScenarioId = crypto.randomUUID();
            saveAndSelectScenario(
              {
                type: "scenarioAdded",
                id: newScenarioId,
                scenario: newScenario(householdProfile),
              },
              newScenarioId,
            );
            setNameFieldAnchor(selectedTabRef.current);
          }}
          // Keeps the button beside the last tab, and what follows it at the end of the row.
          sx={{ mr: "auto" }}
        >
          <AddIcon />
        </IconButton>
      </Tooltip>
      <ScenarioMenu
        anchor={menuAnchor}
        canDelete={scenarioSelectedAfterDeletion !== undefined}
        onClose={() => {
          setMenuAnchor(null);
        }}
        onRename={() => {
          setNameFieldAnchor(menuAnchor);
        }}
        onDuplicate={() => {
          const copyId = crypto.randomUUID();
          saveAndSelectScenario(
            { type: "scenarioDuplicated", id: selectedScenario.id, copyId },
            copyId,
          );
        }}
        onDelete={() => {
          setIsDeleteDialogOpen(true);
        }}
      />
      {scenarioSelectedAfterDeletion && (
        <DeleteScenarioDialog
          // A deleted scenario's dialog goes with it, rather than fade out with the next scenario's name in it.
          key={selectedScenario.id}
          scenarioName={selectedScenario.name}
          isOpen={isDeleteDialogOpen}
          onCancel={() => {
            setIsDeleteDialogOpen(false);
          }}
          onDelete={() => {
            setIsDeleteDialogOpen(false);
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

/**
 * A text field over a scenario's tab, holding its name, selected for typing. In the markup it comes after the tab list,
 * which can contain only tabs.
 */
function ScenarioNameField({
  tab,
  scenarioName,
  onRename,
  onCancel,
}: {
  tab: HTMLElement;
  scenarioName: string;
  /** Called with the typed name, once the focus moves out of the field to somewhere else on the page. */
  onRename: (name: string) => void;
  /** Called when Escape is pressed. */
  onCancel: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  // `autoFocus` would lose the focus after "Rename", since the closing menu gives it back to the tab once this field is
  // on the page. An effect runs after that.
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);
  return (
    <>
      {/* Catches a click outside the field. Leaving the field can resize the tab, which would move the tabs and the
        button after it out from under the click. A modal's z-index puts it over the phone's "Levers" button too. */}
      <Backdrop open invisible sx={{ zIndex: "modal" }} />
      <Popper
        open
        anchorEl={tab}
        placement="bottom-start"
        modifiers={centreOnTabModifiers}
        disablePortal
        // MUI's default role is a tooltip's.
        role={undefined}
        // The backdrop's z-index, and over it since it comes later in the markup.
        sx={{ zIndex: "modal" }}
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            // The field saves the name as it loses the focus.
            tab.focus();
          }}
        >
          <TextField
            inputRef={inputRef}
            defaultValue={scenarioName}
            size="small"
            onBlur={(event) => {
              // When the whole window loses the focus, the field is still the page's active element, and gets the focus
              // back with the window.
              if (document.activeElement === event.target) return;
              onRename(event.target.value);
            }}
            onKeyDown={(event) => {
              // While a character is being composed, as in Japanese, Escape closes the input method's suggestions.
              if (event.key === "Escape" && !event.nativeEvent.isComposing)
                onCancel();
            }}
            slotProps={{ htmlInput: { "aria-label": "Scenario name" } }}
            // As wide as the tab, which widens to the minimum once this field is on the page.
            sx={{
              bgcolor: "background.default",
              width: Math.max(tab.offsetWidth, nameFieldMinWidth),
            }}
          />
        </form>
      </Popper>
    </>
  );
}

/** The menu under the selected scenario's tab. */
function ScenarioMenu({
  anchor,
  canDelete,
  onClose,
  onRename,
  onDuplicate,
  onDelete,
}: {
  /** The tab the menu hangs from while it's open, and null while it's closed. */
  anchor: HTMLElement | null;
  canDelete: boolean;
  onClose: () => void;
  /** Called when "Rename" is chosen, before a new name is typed. */
  onRename: () => void;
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
    <Menu
      anchorEl={anchor}
      open={anchor !== null}
      onClose={onClose}
      onMouseDown={(event) => {
        // A double-click on "Rename" presses the closed menu as it fades out, which would take the focus from the name
        // field and close it.
        if (!anchor) event.preventDefault();
      }}
    >
      <MenuItem
        onClick={() => {
          choose(onRename);
        }}
      >
        Rename
      </MenuItem>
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
  isOpen,
  onCancel,
  onDelete,
}: {
  scenarioName: string;
  isOpen: boolean;
  onCancel: () => void;
  onDelete: () => void;
}) {
  return (
    <Dialog open={isOpen} onClose={onCancel}>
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

// Fits about 20 characters.
const nameFieldMinWidth = 180;
// Popper puts the field under the tab. This moves it up, to the middle of the tab.
const centreOnTabModifiers = [
  {
    name: "offset",
    options: {
      offset: ({
        reference,
        popper,
      }: Record<"reference" | "popper", { height: number }>) => [
        0,
        -(reference.height + popper.height) / 2,
      ],
    },
  },
];
