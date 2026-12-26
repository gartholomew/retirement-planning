import GitHubIcon from "@mui/icons-material/GitHub";
import Button from "@mui/material/Button";
import ButtonGroup from "@mui/material/ButtonGroup";
import Tooltip from "@mui/material/Tooltip";
import { ColorSchemeMenu } from "@/ui/ColorSchemeMenu";

/** The buttons at the top right of every screen: a link to the source code on GitHub, and the colour scheme menu. */
export function GitHubAndColorSchemeButtons() {
  return (
    <ButtonGroup
      color="inherit"
      sx={{ color: "text.secondary", "& .MuiButton-root": { px: 0.75 } }}
    >
      <Tooltip title="Source code on GitHub">
        <Button
          href="https://github.com/gartholomew/retirement-planning"
          target="_blank"
          // Keeps the planner's address from GitHub.
          rel="noreferrer"
        >
          <GitHubIcon />
        </Button>
      </Tooltip>
      <ColorSchemeMenu />
    </ButtonGroup>
  );
}
