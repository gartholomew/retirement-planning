import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useId, type ReactNode } from "react";

/** A group of fields in an outlined box, with the group's name as the box's heading. */
export function OutlinedGroup({
  name,
  headingLevel,
  children,
}: {
  name: string;
  headingLevel: "h2" | "h3";
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <Paper
      variant="outlined"
      role="group"
      aria-labelledby={headingId}
      sx={{ p: 2 }}
    >
      <Typography
        variant={headingLevel === "h2" ? "h6" : "subtitle1"}
        component={headingLevel}
        id={headingId}
        sx={{ mb: 2 }}
      >
        {name}
      </Typography>
      <Stack spacing={2}>{children}</Stack>
    </Paper>
  );
}
