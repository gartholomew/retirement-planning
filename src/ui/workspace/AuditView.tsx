import CloseIcon from "@mui/icons-material/Close";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import type { Theme } from "@mui/material/styles";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useId, useState } from "react";
import {
  lastPublishedTaxYear,
  partnerKeys,
  type AccountYear,
  type HouseholdProfile,
  type PersonYear,
  type Projection,
  type ProjectionYear,
  type RegisteredAccountYear,
} from "@/engine";
import { dollars } from "@/ui/dollarFormat";
import { inTodaysDollars } from "@/ui/workspace/inTodaysDollars";

/** A projection's audit view, in a pop-up titled "Year by year". Full screen in a window below 600px wide. */
export function AuditView({
  householdProfile,
  projection,
  isOpen,
  onClose,
}: {
  householdProfile: HouseholdProfile;
  projection: Projection;
  isOpen: boolean;
  onClose: () => void;
}) {
  const [dollarsShown, setDollarsShown] = useState<DollarsShown>("future");
  const isFullScreen = useMediaQuery((theme: Theme) =>
    theme.breakpoints.down("sm"),
  );
  const titleId = useId();
  const groups = columnGroupsOf(householdProfile);
  const columns = groups.flatMap(({ key, columns }) =>
    columns.map((column, index) => ({
      ...column,
      key: `${key} ${column.label}`,
      sx: index === columns.length - 1 ? lineAfterGroup : undefined,
    })),
  );
  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      fullScreen={isFullScreen}
      fullWidth
      maxWidth="xl"
      aria-labelledby={titleId}
    >
      <DialogTitle id={titleId}>Year by year</DialogTitle>
      <IconButton
        aria-label="Close"
        onClick={onClose}
        sx={{ position: "absolute", top: 8, right: 8 }}
      >
        <CloseIcon />
      </IconButton>
      <Box sx={{ px: 3, pb: 2 }}>
        <ToggleButtonGroup
          exclusive
          size="small"
          aria-label="Dollars"
          value={dollarsShown}
          onChange={(_, value: DollarsShown | null) => {
            // Pressing the pressed button again gives null. Ignoring it keeps one of the two buttons pressed.
            if (value) setDollarsShown(value);
          }}
        >
          <ToggleButton value="future">Future dollars</ToggleButton>
          <ToggleButton value="today">Today's dollars</ToggleButton>
        </ToggleButtonGroup>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
          Tax brackets and limits are all published up to {lastPublishedTaxYear}
          . After that, some are estimated.
        </Typography>
      </Box>
      {/* The table scrolls inside this box. The box takes focus, so the arrow keys can scroll the table. The box has
          no padding, so no figures show between the box's edge and the headings or years that stay in view. */}
      <DialogContent
        tabIndex={0}
        role="group"
        aria-labelledby={titleId}
        sx={{ p: 0 }}
      >
        <Table
          size="small"
          sx={{
            "& th, & td": { whiteSpace: "nowrap" },
            // Separate borders move with the headings and years that stay in view. Collapsed borders, MUI's default,
            // stay where the table first drew them when cells stick.
            borderCollapse: "separate",
            // The headings stay in view as the table scrolls down, over the rows and the year column that pass under
            // them.
            "& thead": { position: "sticky", top: 0, zIndex: 2 },
            "& thead th": {
              bgcolor: "background.paper",
              // The same colour as the line after each group.
              borderBottomColor: "divider",
            },
          }}
        >
          {/* Column groups for the headings' scope="colgroup": the year's column, then one under each heading in the
              first row. */}
          <colgroup />
          {groups.map(({ key, columns }) => (
            <colgroup key={key} span={columns.length} />
          ))}
          <TableHead>
            <TableRow>
              <TableCell rowSpan={2} sx={yearColumn}>
                Year
              </TableCell>
              {groups.map(({ key, label, columns }) => (
                <TableCell
                  key={key}
                  colSpan={columns.length}
                  scope="colgroup"
                  align="center"
                  sx={lineAfterGroup}
                >
                  {label}
                </TableCell>
              ))}
            </TableRow>
            <TableRow>
              {columns.map(({ key, label, sx }) => (
                <TableCell key={key} align="right" sx={sx}>
                  {label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {projection.years.map((projectionYear) => (
              <TableRow key={projectionYear.year}>
                <TableCell component="th" scope="row" sx={yearColumn}>
                  {projectionYear.year}
                </TableCell>
                {columns.map(({ key, amount, sx }) => (
                  <TableCell key={key} align="right" sx={sx}>
                    {dollars.format(
                      amountIn(
                        dollarsShown,
                        amount(projectionYear),
                        projectionYear,
                      ),
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}

type DollarsShown = "future" | "today";

/** A heading in the table's first row, over one person's columns, one account's or the household's. */
interface ColumnGroup {
  key: string;
  label: string;
  columns: Column<ProjectionYear>[];
}

/** A column of amounts in future dollars, from a projection year or a person's or an account's part of it. */
interface Column<Year> {
  label: string;
  amount: (year: Year) => number;
}

/** Each person's columns and each of their accounts', then the household's. */
function columnGroupsOf({ people }: HouseholdProfile): ColumnGroup[] {
  const personGroups = partnerKeys.flatMap((partnerKey) => {
    const { name } = people[partnerKey];
    const personYearOf = (projectionYear: ProjectionYear) =>
      projectionYear.people[partnerKey];
    const accountGroup = <Kind extends "rrsp" | "tfsa" | "nonRegistered">(
      kind: Kind,
      label: string,
      columns: Column<PersonYear[Kind]>[],
    ): ColumnGroup => ({
      key: `${partnerKey} ${kind}`,
      label: `${name}'s ${label}`,
      columns: projectionYearColumns(
        columns,
        (projectionYear) => personYearOf(projectionYear)[kind],
      ),
    });
    return [
      {
        key: partnerKey,
        label: name,
        columns: projectionYearColumns(personColumns, personYearOf),
      },
      accountGroup("rrsp", "RRSP/RRIF", registeredAccountColumns),
      accountGroup("tfsa", "TFSA", registeredAccountColumns),
      accountGroup("nonRegistered", "non-registered account", accountColumns),
    ];
  });
  return [
    ...personGroups,
    { key: "household", label: "The household", columns: householdColumns },
  ];
}

/** Columns of a part of the projection year, such as a person's year, as columns of the whole projection year. */
const projectionYearColumns = <Year,>(
  columns: Column<Year>[],
  yearOf: (projectionYear: ProjectionYear) => Year,
): Column<ProjectionYear>[] =>
  columns.map(({ label, amount }) => ({
    label,
    amount: (projectionYear) => amount(yearOf(projectionYear)),
  }));

/** An amount from a projection year in the dollars shown. */
const amountIn = (
  dollarsShown: DollarsShown,
  amount: number,
  projectionYear: ProjectionYear,
) =>
  dollarsShown === "today" ? inTodaysDollars(amount, projectionYear) : amount;

const personColumns: Column<PersonYear>[] = [
  { label: "Career pay", amount: ({ pay }) => pay },
  { label: "CPP and EI", amount: ({ payrollDeductions }) => payrollDeductions },
  { label: "RRIF minimum", amount: ({ rrifMinimum }) => rrifMinimum },
  { label: "Taxable income", amount: ({ taxableIncome }) => taxableIncome },
  { label: "Federal tax", amount: ({ federalTax }) => federalTax },
  { label: "BC tax", amount: ({ bcTax }) => bcTax },
  {
    label: "OAS recovery tax",
    amount: ({ oasRecoveryTax }) => oasRecoveryTax,
  },
];

const accountColumns: Column<AccountYear>[] = [
  { label: "Start", amount: (accountYear) => accountYear.start },
  {
    label: "Contributions",
    amount: (accountYear) => accountYear.contributions,
  },
  { label: "Return", amount: (accountYear) => accountYear.return },
  { label: "Withdrawals", amount: (accountYear) => accountYear.withdrawals },
  { label: "End", amount: (accountYear) => accountYear.end },
];

const registeredAccountColumns: Column<RegisteredAccountYear>[] = [
  {
    label: "Contribution room",
    // Below $0 for someone who contributed too much, who can contribute $0.
    amount: (accountYear) => Math.max(accountYear.contributionRoom, 0),
  },
  ...accountColumns,
];

const householdColumns: Column<ProjectionYear>[] = [
  { label: "Spending", amount: ({ spending }) => spending },
  { label: "Shortfall left", amount: ({ shortfallLeft }) => shortfallLeft },
];

// A line after the year's column and after each heading's columns.
const lineAfterGroup = {
  borderRight: 1,
  borderRightColor: "divider",
} as const;

// The year stays in view as the table scrolls sideways, over the figures that pass under it. The year's padding lines
// it up with the title.
const yearColumn = {
  ...lineAfterGroup,
  position: "sticky",
  left: 0,
  zIndex: 1,
  bgcolor: "background.paper",
  pl: 3,
} as const;
