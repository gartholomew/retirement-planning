import Stack from "@mui/material/Stack";
import type { ReactNode } from "react";
import { GitHubAndColorSchemeButtons } from "@/ui/GitHubAndColorSchemeButtons";

/** A page with one narrow column, under the GitHub and colour scheme buttons. */
export function NarrowPage({ children }: { children: ReactNode }) {
  return (
    <>
      <Stack
        component="header"
        direction="row"
        sx={{ justifyContent: "flex-end", p: 1 }}
      >
        <GitHubAndColorSchemeButtons />
      </Stack>
      <Stack
        component="main"
        spacing={3}
        sx={{ maxWidth: 560, mx: "auto", px: 2, py: 8 }}
      >
        {children}
      </Stack>
    </>
  );
}
