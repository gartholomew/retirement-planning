import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import {
  howLongAgo,
  sharingStatusOf,
  type Plan,
  type SharingStatus,
  type StoredPlan,
} from "@/storedPlan";
import { changeOrChanges } from "@/ui/changeOrChanges";
import { daysAgoAndDateInWords } from "@/ui/daysAgoAndDateInWords";
import { useStartOfToday } from "@/ui/useStartOfToday";

/** A plan link's plan beside this browser's, to choose between. */
export function PlanComparisonTable({
  linkPlan,
  linkMadeAt,
  browserStoredPlan,
}: ComparedPlans) {
  const startOfToday = useStartOfToday();
  const { latestChangeAt } = browserStoredPlan;
  const linkIsOlder = latestChangeAt !== null && linkMadeAt < latestChangeAt;
  const rows = comparisonRowsOf(
    { linkPlan, linkMadeAt, browserStoredPlan },
    startOfToday,
  );
  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          {/* Not a heading, since a screen reader would announce an empty one. */}
          <TableCell component="td" />
          <TableCell>The link's plan</TableCell>
          <TableCell>This browser's plan</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map(({ heading, linkPlanCell, browserPlanCell }) => (
          <TableRow key={heading}>
            <TableCell component="th" scope="row">
              {heading}
            </TableCell>
            <TableCell>{linkPlanCell}</TableCell>
            <TableCell>{browserPlanCell}</TableCell>
          </TableRow>
        ))}
        <TableRow sx={{ "& td": { borderBottom: 0, fontWeight: 600 } }}>
          <TableCell />
          <TableCell>
            {linkIsOlder && "Older than this browser's latest change"}
          </TableCell>
          <TableCell>
            {unsharedChangesInWords(
              sharingStatusOf(browserStoredPlan, startOfToday),
            )}
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

interface ComparedPlans {
  linkPlan: Plan;
  /** Milliseconds since 1970. */
  linkMadeAt: number;
  browserStoredPlan: StoredPlan;
}

function comparisonRowsOf(
  {
    linkPlan,
    linkMadeAt,
    browserStoredPlan: { plan: browserPlan, latestChangeAt },
  }: ComparedPlans,
  now: number,
) {
  return [
    {
      heading: "When",
      linkPlanCell: `Link made ${daysAgoAndDateInWords(howLongAgo(linkMadeAt, now))}`,
      browserPlanCell:
        latestChangeAt === null
          ? "Last change unknown"
          : `Last changed ${daysAgoAndDateInWords(howLongAgo(latestChangeAt, now))}`,
    },
    {
      heading: "Who",
      linkPlanCell: namesIn(linkPlan),
      browserPlanCell: namesIn(browserPlan),
    },
    {
      heading: "Scenarios",
      linkPlanCell: linkPlan.scenarios.length,
      browserPlanCell: browserPlan.scenarios.length,
    },
    {
      heading: "Balances",
      linkPlanCell: balancesUpdatedIn(linkPlan),
      browserPlanCell: balancesUpdatedIn(browserPlan),
    },
  ];
}

const namesIn = ({ householdProfile: { people } }: Plan) =>
  `${people.partnerA.name} and ${people.partnerB.name}`;

/** Such as "Updated Dec 2026". */
function balancesUpdatedIn({ householdProfile: { balanceDate } }: Plan) {
  const { year, month } = balanceDate;
  return `Updated ${shortMonthAndYear.format(new Date(year, month - 1))}`;
}

/** What replacing this browser's plan would lose. */
function unsharedChangesInWords({
  lastShared,
  unsharedChanges,
}: SharingStatus) {
  if (!lastShared) return "Never shared";
  if (!unsharedChanges) return "Everything here is already in a link";
  const unsharedChangeCount = unsharedChanges.changes.length;
  return `${String(unsharedChangeCount)} ${changeOrChanges(unsharedChangeCount)} not shared yet`;
}

const shortMonthAndYear = new Intl.DateTimeFormat("en-CA", {
  month: "short",
  year: "numeric",
});
