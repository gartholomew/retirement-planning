// PROTOTYPE, throw away. Round 2: the pop-up box (round 1's A), reached from an icon, with a way to reset the value to
// its default. Three variants, switchable with ?variant=A|B|C on the app's one route (open the example household).
// Source data is inline here; titles of the TD, FCAC and Statistics Canada pages aren't checked yet.
import ArticleOutlinedIcon from "@mui/icons-material/ArticleOutlined";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { defaultAssumptions } from "@/engine";

type Assumption = keyof typeof defaultAssumptions;
interface Citation {
  publisher: string;
  title: string;
  year: number;
  url: string;
}
interface Source {
  reasoning: string;
  citations: Citation[];
}

const pag: Citation = {
  publisher:
    "FP Canada Standards Council and Institute of Financial Planning",
  title: "Projection Assumption Guidelines",
  year: 2026,
  url: "https://institutpf.org/assets/Documents/Normes-projection/InstituteFP-PAG2026.pdf",
};
const sources: Record<Assumption, Source> = {
  investmentReturn: {
    reasoning:
      "The illustrative portfolio's return before fees, p.27. The planner subtracts no fees.",
    citations: [pag],
  },
  inflation: { reasoning: "The guidelines' inflation, p.26.", citations: [pag] },
  wageGrowth: { reasoning: "Inflation plus 1 point, p.26.", citations: [pag] },
  survivorSpending: {
    reasoning:
      "A round figure near 71%, one person's share of a couple's spending on Statistics Canada's equivalence scale: the square root of the number of people in the household.",
    citations: [
      {
        publisher: "Statistics Canada",
        title: "Dictionary, Census of Population",
        year: 2021,
        url: "https://www12.statcan.gc.ca/census-recensement/2021/ref/dict/az/definition-eng.cfm?ID=fam021",
      },
    ],
  },
  nonRegisteredInterestShare: {
    reasoning:
      "The illustrative portfolio earns 1.56 points of interest and 3.2 points of equity return, of its 4.76% return, p.27. A third of equity return is taken as dividends, p.19, which the planner taxes as interest. (1.56 + 3.2 ÷ 3) ÷ 4.76 is 55%.",
    citations: [pag],
  },
  mortgageRenewalRate: {
    reasoning: "The guidelines' borrowing rate, p.26.",
    citations: [pag],
  },
  mortgagePrepaymentPrivilege: {
    reasoning:
      "TD's closed mortgages let 15% of the amount first borrowed be prepaid each year. FCAC says prepayment privileges vary from lender to lender. The smallest prepayment TD takes, under the same contract, is $100.",
    citations: [
      {
        publisher: "TD",
        title: "Pay off your mortgage faster",
        year: 2026,
        url: "https://www.td.com/ca/en/personal-banking/products/mortgages/pay-off-mortgage-faster",
      },
      {
        publisher: "Financial Consumer Agency of Canada",
        title: "Reduce prepayment penalties",
        year: 2026,
        url: "https://www.canada.ca/en/financial-consumer-agency/services/mortgages/reduce-prepayment-penalties.html",
      },
      {
        publisher: "TD",
        title: "Mortgage renewal 101",
        year: 2026,
        url: "https://stories.td.com/ca/en/article/mortgage-renewal-101",
      },
    ],
  },
};

// --- The variant, kept in ?variant= -------------------------------------------------------------------------------

const variants = ["A", "B", "C"] as const;
type Variant = (typeof variants)[number];
const variantNames: Record<Variant, string> = {
  A: "Info icon, reset icon beside it",
  B: "Book icon, reset in the box",
  C: "Page icon, \"Use default\" link",
};
const variantEvent = "prototype-variant";
function readVariant(): Variant {
  const v = new URLSearchParams(location.search).get("variant");
  return variants.find((key) => key === v) ?? "A";
}
function useVariant() {
  return useSyncExternalStore((onChange) => {
    window.addEventListener(variantEvent, onChange);
    return () => {
      window.removeEventListener(variantEvent, onChange);
    };
  }, readVariant);
}
function setVariant(variant: Variant) {
  const url = new URL(location.href);
  url.searchParams.set("variant", variant);
  history.replaceState(history.state, "", url);
  window.dispatchEvent(new Event(variantEvent));
}

/** The floating bar that cycles the variants, in development only. */
export function PrototypeSwitcher() {
  const variant = useVariant();
  const step = (by: number) => {
    const i = variants.indexOf(variant);
    setVariant(variants[(i + by + variants.length) % variants.length] ?? "A");
  };
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, [contenteditable], [role=slider]"))
        return;
      if (event.key === "ArrowLeft") step(-1);
      if (event.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  });
  if (!import.meta.env.DEV) return null;
  return (
    <Box
      sx={{
        position: "fixed",
        bottom: 16,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        gap: 1,
        px: 1,
        py: 0.5,
        borderRadius: 999,
        bgcolor: "#111",
        color: "#fff",
        boxShadow: 6,
        fontFamily: "monospace",
        fontSize: 14,
        whiteSpace: "nowrap",
      }}
    >
      <button type="button" onClick={() => step(-1)} style={barButton}>
        ←
      </button>
      <span>
        PROTOTYPE {variant} ({variantNames[variant]})
      </span>
      <button type="button" onClick={() => step(1)} style={barButton}>
        →
      </button>
    </Box>
  );
}
const barButton = {
  background: "none",
  border: "none",
  color: "#fff",
  fontSize: 18,
  cursor: "pointer",
};

// --- The variants ---------------------------------------------------------------------------------------------------

/** A source: its reasoning, then each citation as a link opening in a new tab. */
function SourceText({ assumption }: { assumption: Assumption }) {
  const { reasoning, citations } = sources[assumption];
  return (
    <Stack spacing={1}>
      <Typography variant="body2">{reasoning}</Typography>
      {citations.map(({ publisher, title, year, url }) => (
        <Typography key={url} variant="body2">
          <Link href={url} target="_blank" rel="noreferrer">
            {publisher}, {title}, {year}
          </Link>
        </Typography>
      ))}
    </Stack>
  );
}

// A small icon button that fits the help text's line.
const smallIconButton = { p: 0.25, ml: 0.25, color: "inherit" };
const smallIcon = { fontSize: 16 };

/**
 * One assumption's field, with its source behind an icon and a way back to its default. `field` draws the slider field,
 * given the help text's "Default: …" line.
 */
export function SourcedField({
  assumption,
  label,
  value,
  defaultValue,
  format,
  onReset,
  field,
}: {
  assumption: Assumption;
  label: string;
  value: number;
  defaultValue: number;
  format: (value: number) => string;
  onReset: () => void;
  field: (defaultLine: ReactNode) => ReactNode;
}) {
  const variant = useVariant();
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  // The slider's steps can leave a rounding error.
  const atDefault = Math.abs(value - defaultValue) < 1e-9;
  const heard = `Source of the ${label.toLowerCase()} default`;
  const resetHeard = `Reset ${label.toLowerCase()} to ${format(defaultValue)}`;
  const Icon = {
    A: InfoOutlinedIcon,
    B: MenuBookOutlinedIcon,
    C: ArticleOutlinedIcon,
  }[variant];

  const sourceButton = (
    <Tooltip title="Source">
      <IconButton
        size="small"
        aria-label={heard}
        aria-haspopup="dialog"
        onClick={(event) => {
          setAnchor(event.currentTarget);
        }}
        sx={smallIconButton}
      >
        <Icon sx={smallIcon} />
      </IconButton>
    </Tooltip>
  );
  const popover = (
    <Popover
      open={anchor !== null}
      anchorEl={anchor}
      onClose={() => {
        setAnchor(null);
      }}
      anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
      slotProps={{
        paper: {
          role: "dialog",
          "aria-label": heard,
          sx: { p: 2, maxWidth: 360 },
        },
      }}
    >
      <SourceText assumption={assumption} />
      {/* B: the way back to the default is in the box. */}
      {variant === "B" && (
        <>
          <Divider sx={{ my: 1.5 }} />
          <Button
            size="small"
            variant="outlined"
            startIcon={<RestartAltIcon />}
            disabled={atDefault}
            onClick={() => {
              onReset();
              setAnchor(null);
            }}
          >
            {atDefault ? "Using the default" : `Reset to ${format(defaultValue)}`}
          </Button>
        </>
      )}
    </Popover>
  );

  const defaultLine = (
    <Box component="span" sx={{ display: "inline-flex", alignItems: "center" }}>
      Default: {format(defaultValue)}
      {sourceButton}
      {/* A: a reset icon beside the source's, while the value isn't the default. */}
      {variant === "A" && !atDefault && (
        <Tooltip title={`Reset to ${format(defaultValue)}`}>
          <IconButton
            size="small"
            aria-label={resetHeard}
            onClick={onReset}
            sx={smallIconButton}
          >
            <RestartAltIcon sx={smallIcon} />
          </IconButton>
        </Tooltip>
      )}
      {/* C: a "Use default" link, while the value isn't the default. */}
      {variant === "C" && !atDefault && (
        <>
          <Box component="span" sx={{ mx: 0.5 }}>
            ·
          </Box>
          <Link
            component="button"
            type="button"
            variant="inherit"
            aria-label={resetHeard}
            onClick={onReset}
          >
            Use default
          </Link>
        </>
      )}
    </Box>
  );

  return (
    <>
      {field(defaultLine)}
      {popover}
    </>
  );
}
