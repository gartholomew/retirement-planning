import Alert from "@mui/material/Alert";
import { ReloadButton } from "@/ui/ReloadButton";

/** Says why a plan link can't be opened, whatever its passphrase. */
export function PlanLinkRefusal({ status }: { status: "newer" | "damaged" }) {
  return status === "newer" ? (
    <Alert severity="warning" action={<ReloadButton />}>
      This link was made with a newer version of the planner. Reload this page
      to get the new version.
    </Alert>
  ) : (
    <Alert severity="error">
      This link is incomplete or damaged. Copy it again in full, or ask for a
      new one.
    </Alert>
  );
}
