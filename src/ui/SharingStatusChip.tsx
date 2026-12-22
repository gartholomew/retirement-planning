import Chip from "@mui/material/Chip";
import { unsharedChangesOf, type StoredPlan } from "@/storedPlan";
import { daysAgoInWords } from "@/ui/daysAgo";
import { isShareReminderDue } from "@/ui/isShareReminderDue";
import { useStartOfToday } from "@/ui/startOfDay";
import { useIsPhone } from "@/ui/useIsPhone";

/**
 * Says when the plan was last shared and how many changes there are since, and opens the "Share the plan" panel. Once
 * there are unshared changes, the chip on a phone says only how many, to leave room for the scenario tabs. Amber when
 * the share reminder is due.
 */
export function SharingStatusChip({
  storedPlan,
  onClick,
}: {
  storedPlan: StoredPlan;
  onClick: () => void;
}) {
  const startOfToday = useStartOfToday();
  const isPhone = useIsPhone();
  const isAmber = isShareReminderDue(storedPlan, startOfToday);
  return (
    <Chip
      label={sharingStatusInWords(storedPlan, startOfToday, isPhone)}
      color={isAmber ? "warning" : "default"}
      variant={isAmber ? "filled" : "outlined"}
      aria-haspopup="dialog"
      onClick={onClick}
    />
  );
}

/** Such as "Not shared yet", "Shared today" or "Shared 3 days ago · 2 changes since", or "2 unshared changes" on a phone. */
function sharingStatusInWords(
  storedPlan: StoredPlan,
  startOfToday: number,
  isPhone: boolean,
) {
  if (!storedPlan.lastShare) return "Not shared yet";
  const lastSharedInWords = `Shared ${daysAgoInWords(storedPlan.lastShare.at, startOfToday)}`;
  const unsharedChangeCount = unsharedChangesOf(storedPlan).length;
  if (unsharedChangeCount === 0) return lastSharedInWords;
  const changeOrChanges = unsharedChangeCount === 1 ? "change" : "changes";
  return isPhone
    ? `${String(unsharedChangeCount)} unshared ${changeOrChanges}`
    : `${lastSharedInWords} · ${String(unsharedChangeCount)} ${changeOrChanges} since`;
}
