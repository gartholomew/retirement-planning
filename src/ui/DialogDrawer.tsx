import Drawer from "@mui/material/Drawer";
import type { ReactNode } from "react";

/**
 * A side panel at the right of the window, or a bottom sheet. MUI's Drawer has no role or name, so this one tells a
 * screen reader it's a dialog, and which.
 */
export function DialogDrawer({
  label,
  anchor,
  open,
  onClose,
  children,
}: {
  label: string;
  anchor: "bottom" | "right";
  open: boolean;
  /** Called for Escape and for a press outside the drawer. Without it, both leave the drawer open. */
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-modal": true,
          "aria-label": label,
          sx: anchor === "bottom" ? { maxHeight: "75vh" } : { width: 420 },
        },
      }}
    >
      {children}
    </Drawer>
  );
}
