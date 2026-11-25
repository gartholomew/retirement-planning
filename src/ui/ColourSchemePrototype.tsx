// PROTOTYPE, throw away. Three places for a light and dark switch on the workspace shell, switchable
// with ?variant=A|B|C. ?remember=1 stores the choice in local storage under PROTOTYPE_STORAGE_KEY.
// ?nossr=0 turns off the provider's noSsr, to show the light frames it otherwise prevents.
import ChevronLeft from "@mui/icons-material/ChevronLeft";
import ChevronRight from "@mui/icons-material/ChevronRight";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import SettingsBrightnessOutlined from "@mui/icons-material/SettingsBrightnessOutlined";
import Box from "@mui/material/Box";
import Fab from "@mui/material/Fab";
import IconButton from "@mui/material/IconButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { useColorScheme } from "@mui/material/styles";
import { useEffect, useState } from "react";

export type Variant = "A" | "B" | "C";

export const PROTOTYPE_STORAGE_KEY = "prototype-wipe-me-colour-scheme";

export const remembering =
  new URLSearchParams(location.search).get("remember") === "1";

/** A: an icon button at the end of the tab bar, opening a menu of the three choices. */
export function SchemeMenuButton() {
  const { mode, setMode } = useColorScheme();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const current = choiceOf(mode);
  return (
    <>
      <IconButton
        aria-label={`Colour scheme: ${current.label}`}
        aria-haspopup="menu"
        onClick={(event) => {
          setAnchor(event.currentTarget);
        }}
        sx={{ mx: 1 }}
      >
        {current.icon}
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => {
          setAnchor(null);
        }}
      >
        {choices.map((choice) => (
          <MenuItem
            key={choice.mode}
            selected={choice.mode === current.mode}
            onClick={() => {
              setMode(choice.mode);
              setAnchor(null);
            }}
          >
            <ListItemIcon>{choice.icon}</ListItemIcon>
            <ListItemText>{choice.label}</ListItemText>
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

/** B and C: the three choices side by side. Labels hide on a phone when `labelsFrom` is set. */
export function SchemeToggle({
  labelsFrom,
  fullWidth = false,
}: {
  labelsFrom?: "sm" | "md";
  fullWidth?: boolean;
}) {
  const { mode, setMode } = useColorScheme();
  return (
    <ToggleButtonGroup
      exclusive
      size="small"
      fullWidth={fullWidth}
      aria-label="Colour scheme"
      value={choiceOf(mode).mode}
      onChange={(_, value: Choice["mode"] | null) => {
        if (value) setMode(value);
      }}
    >
      {choices.map((choice) => (
        <ToggleButton
          key={choice.mode}
          value={choice.mode}
          aria-label={choice.label}
          sx={{ gap: 1 }}
        >
          {choice.icon}
          <Box
            component="span"
            sx={{
              display: labelsFrom
                ? { xs: "none", [labelsFrom]: "inline" }
                : "inline",
            }}
          >
            {choice.label}
          </Box>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

/** C on a phone: one small button above Levers that steps System, Light, Dark. */
export function SchemeCycleFab() {
  const { mode, setMode } = useColorScheme();
  const current = choiceOf(mode);
  const next =
    choices[(choices.indexOf(current) + 1) % choices.length] ?? choices[0];
  return (
    <Fab
      size="small"
      aria-label={`Colour scheme: ${current.label}. Switch to ${next.label}`}
      onClick={() => {
        setMode(next.mode);
      }}
      sx={{
        display: { md: "none" },
        position: "fixed",
        right: 16,
        bottom: 84,
      }}
    >
      {current.icon}
    </Fab>
  );
}

/** Dev-only bar to flip between variants and turn remembering on or off. Shows the scheme state. */
export function PrototypeSwitcher({
  variant,
  onVariant,
}: {
  variant: Variant;
  onVariant: (variant: Variant) => void;
}) {
  const { mode, colorScheme } = useColorScheme();
  const step = (by: number) => {
    const index = variants.indexOf(variant);
    onVariant(
      variants[(index + by + variants.length) % variants.length] ?? "A",
    );
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { target } = event;
      if (
        target instanceof Element &&
        target.closest("input, textarea, [contenteditable]")
      )
        return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  });
  return (
    <Box
      sx={{
        position: "fixed",
        bottom: 8,
        left: { xs: 8, md: "50%" },
        // Clear of the Levers button on a phone.
        right: { xs: 136, md: "auto" },
        transform: { md: "translateX(-50%)" },
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1,
        py: 0.5,
        borderRadius: 99,
        bgcolor: "#000",
        color: "#ff0",
        fontFamily: "monospace",
        fontSize: 12,
        boxShadow: 6,
      }}
    >
      <IconButton
        size="small"
        sx={{ color: "inherit" }}
        aria-label="Previous variant"
        onClick={() => {
          step(-1);
        }}
      >
        <ChevronLeft />
      </IconButton>
      <span>
        {variant} {variantNames[variant]}
        <br />
        chosen {mode ?? "?"}, shown {colorScheme ?? "?"}
        <br />
        stored {localStorage.getItem(PROTOTYPE_STORAGE_KEY) ?? "nothing"}
      </span>
      <IconButton
        size="small"
        sx={{ color: "inherit" }}
        aria-label="Next variant"
        onClick={() => {
          step(1);
        }}
      >
        <ChevronRight />
      </IconButton>
      <label>
        <input
          type="checkbox"
          checked={remembering}
          onChange={() => {
            const url = new URL(location.href);
            if (remembering) url.searchParams.delete("remember");
            else url.searchParams.set("remember", "1");
            location.assign(url);
          }}
        />{" "}
        remember
      </label>
    </Box>
  );
}

// eslint-disable-next-line react-refresh/only-export-components -- a prototype, thrown away once decided
export function useVariant() {
  const [variant, setVariant] = useState<Variant>(() => {
    const fromUrl = new URLSearchParams(location.search).get("variant");
    return variants.find((v) => v === fromUrl) ?? "A";
  });
  const choose = (next: Variant) => {
    const url = new URL(location.href);
    url.searchParams.set("variant", next);
    history.replaceState(null, "", url);
    setVariant(next);
  };
  return [variant, choose] as const;
}

type Choice = (typeof choices)[number];

const choices = [
  {
    mode: "system",
    label: "System",
    icon: <SettingsBrightnessOutlined fontSize="small" />,
  },
  {
    mode: "light",
    label: "Light",
    icon: <LightModeOutlined fontSize="small" />,
  },
  { mode: "dark", label: "Dark", icon: <DarkModeOutlined fontSize="small" /> },
] as const;

function choiceOf(mode: string | undefined): Choice {
  return choices.find((choice) => choice.mode === mode) ?? choices[0];
}

const variants: Variant[] = ["A", "B", "C"];

const variantNames: Record<Variant, string> = {
  A: "tab bar menu",
  B: "title row toggle",
  C: "levers toggle, phone button",
};
