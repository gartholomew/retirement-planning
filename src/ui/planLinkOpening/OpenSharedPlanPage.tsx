import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import type { StoredPlan } from "@/storedPlan";
import { NarrowPage } from "@/ui/NarrowPage";
import { clearPlanLinkFromAddressBar } from "@/ui/planLinkOpening/planLinkInAddressBar";
import { PlanLinkPassphraseForm } from "@/ui/planLinkOpening/PlanLinkPassphraseForm";
import { PlanLinkRefusal } from "@/ui/planLinkOpening/PlanLinkRefusal";
import { useOpenPlanLink } from "@/ui/planLinkOpening/useOpenPlanLink";

/**
 * The page a plan link opens in a browser with no plan to compare it with. Once the passphrase opens the link, this
 * browser takes its plan without asking which to keep.
 */
export function OpenSharedPlanPage({
  planLink,
  willReplaceRefusedPlan,
  onOpened,
  onDismiss,
}: {
  planLink: string;
  /** Whether this browser has a plan the planner refuses, which the link's plan would replace. */
  willReplaceRefusedPlan: boolean;
  /** Called with the stored plan this browser is to keep. */
  onOpened: (storedPlan: StoredPlan) => void;
  onDismiss: () => void;
}) {
  // With no plan open, this browser has no passphrase key either.
  const { result, isOpeningWithPassphrase, openWithPassphrase } =
    useOpenPlanLink(planLink, null, onOpened);
  if (!result) return null;
  return (
    <NarrowPage>
      <Typography variant="h4" component="h1">
        Open a shared plan
      </Typography>
      {result.status === "newer" || result.status === "damaged" ? (
        <>
          <PlanLinkRefusal status={result.status} />
          <Button onClick={onDismiss} sx={{ alignSelf: "flex-start" }}>
            Close
          </Button>
        </>
      ) : (
        <>
          {willReplaceRefusedPlan && (
            <Alert severity="warning">
              This browser's plan can't be opened. Opening the shared plan will
              replace it.
            </Alert>
          )}
          <PlanLinkPassphraseForm
            wasPassphraseWrong={result.status === "wrongPassphrase"}
            isOpening={isOpeningWithPassphrase}
            onSubmit={openWithPassphrase}
            dismissLabel="Not now"
            onDismiss={() => {
              clearPlanLinkFromAddressBar(planLink);
              onDismiss();
            }}
          />
        </>
      )}
    </NarrowPage>
  );
}
