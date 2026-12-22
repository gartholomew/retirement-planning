import type { Theme } from "@mui/material/styles";
import useMediaQuery from "@mui/material/useMediaQuery";

/** Whether the window is below MUI's md breakpoint, 900px wide, where the workspace has its phone layout. */
export const useIsPhone = () =>
  useMediaQuery((theme: Theme) => theme.breakpoints.down("md"));
