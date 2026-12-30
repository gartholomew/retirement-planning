import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import { useEffect, useState, type Ref } from "react";
import { makePlanLink } from "@/planLink";
import type { PassphraseKey, Plan, Share } from "@/storedPlan";
import { useStartOfToday } from "@/ui/useStartOfToday";
import { CopyButton } from "@/ui/workspace/sharing/CopyButton";
import { PlanLinkQrCode } from "@/ui/workspace/sharing/PlanLinkQrCode";

/**
 * The plan link and the ways to share it. The link is made again each time this section appears, the plan changes or a
 * new day starts. Shows nothing until the link is made.
 */
export function PlanLinkSection({
  plan,
  passphraseKey,
  copyLinkButtonRef,
  onShare,
}: {
  plan: Plan;
  passphraseKey: PassphraseKey;
  copyLinkButtonRef: Ref<HTMLButtonElement>;
  /** Called each time the plan link is copied or sent, or its QR code is shown, with the share the link carries. */
  onShare: (share: Share) => void;
}) {
  const startOfToday = useStartOfToday();
  // The link stays on screen with its own share while the link for a changed plan is being made.
  const [planLinkAndShare, setPlanLinkAndShare] = useState<{
    planLink: string;
    share: Share;
  } | null>(null);
  useEffect(() => {
    let isPlanLinkOutdated = false;
    const updatePlanLink = async () => {
      const share = { at: Date.now(), plan };
      const linkFragment = await makePlanLink(share, passphraseKey);
      if (!isPlanLinkOutdated)
        setPlanLinkAndShare({
          planLink: `${location.origin}${location.pathname}#${linkFragment}`,
          share,
        });
    };
    void updatePlanLink();
    return () => {
      isPlanLinkOutdated = true;
    };
    // A share has the time its link was made. The link is made again each day, so a panel left open overnight doesn't
    // record yesterday's date.
  }, [plan, passphraseKey, startOfToday]);
  if (!planLinkAndShare) return null;
  const { planLink, share } = planLinkAndShare;
  const recordShare = () => {
    onShare(share);
  };
  const sendPlanLink = async () => {
    try {
      await navigator.share({ url: planLink });
    } catch {
      // A cancelled or failed send doesn't count as a share.
      return;
    }
    // On Windows a cancelled send counts as a share too, since the browser reports success once its share window opens:
    // https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share
    recordShare();
  };
  return (
    <>
      <PlanLinkQrCode key={planLink} planLink={planLink} onShow={recordShare} />
      <TextField
        label="Plan link"
        size="small"
        value={planLink}
        onFocus={(event) => {
          event.target.select();
        }}
        slotProps={{ htmlInput: { readOnly: true } }}
      />
      <Stack direction="row" spacing={1}>
        <CopyButton
          key={planLink}
          ref={copyLinkButtonRef}
          label="Copy link"
          text={planLink}
          variant="contained"
          onCopied={recordShare}
        />
        {"share" in navigator && (
          <Button
            variant="outlined"
            onClick={() => {
              void sendPlanLink();
            }}
          >
            Send…
          </Button>
        )}
      </Stack>
    </>
  );
}
