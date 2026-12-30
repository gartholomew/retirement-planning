import Chip from "@mui/material/Chip";
import type { SharingStatus } from "@/storedPlan";
import { changeOrChanges } from "@/ui/changeOrChanges";
import { daysAgoInWords } from "@/ui/daysAgoInWords";
import { useIsPhone } from "@/ui/useIsPhone";

/**
 * Says when the plan was last shared and how many changes there are since, and opens the "Share the plan" panel. Once
 * there are unshared changes, the chip on a phone says only how many, so it fits beside the GitHub and colour
 * scheme buttons. Amber when the share reminder is due.
 */
export function SharingStatusChip({
  sharingStatus,
  onClick,
}: {
  sharingStatus: SharingStatus;
  onClick: () => void;
}) {
  const isPhone = useIsPhone();
  const isAmber = sharingStatus.isShareReminderDue;
  return (
    <Chip
      label={sharingStatusInWords(sharingStatus, isPhone)}
      color={isAmber ? "warning" : "default"}
      variant={isAmber ? "filled" : "outlined"}
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );
}

/** Such as "Not shared yet", "Shared today" or "Shared 3 days ago · 2 changes since", or "2 unshared changes" on a phone. */
function sharingStatusInWords(
  { lastShared, unsharedChanges }: SharingStatus,
  isPhone: boolean,
) {
  if (!lastShared) return "Not shared yet";
  const lastSharedInWords = `Shared ${daysAgoInWords(lastShared.daysAgo)}`;
  if (!unsharedChanges) return lastSharedInWords;
  const unsharedChangeCount = unsharedChanges.changes.length;
  const changeWord = changeOrChanges(unsharedChangeCount);
  return isPhone
    ? `${String(unsharedChangeCount)} unshared ${changeWord}`
    : `${lastSharedInWords} · ${String(unsharedChangeCount)} ${changeWord} since`;
}
