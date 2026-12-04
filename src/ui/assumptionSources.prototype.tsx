// PROTOTYPE, throw away. Four ways to reach a default assumption's source in the levers panel, switchable with
// ?variant=A|B|C|D on the app's one route (open the example household). Source data is inline here; titles of the TD,
// FCAC and Statistics Canada pages aren't checked yet.
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import IconButton from "@mui/material/IconButton";
import Link from "@mui/material/Link";
import Paper from "@mui/material/Paper";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import {
  createContext,
  useContext,
  useEffect,
  useId,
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
const order: Assumption[] = [
  "investmentReturn",
  "inflation",
  "wageGrowth",
  "survivorSpending",
  "nonRegisteredInterestShare",
  "mortgageRenewalRate",
  "mortgagePrepaymentPrivilege",
];

// --- The variant, kept in ?variant= -------------------------------------------------------------------------------

const variants = ["A", "B", "C", "D"] as const;
type Variant = (typeof variants)[number];
const variantNames: Record<Variant, string> = {
  A: "Pop-up box under the field",
  B: "Opens in place under the field",
  C: "Sources side panel",
  D: "Footnotes, sources at the foot",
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

// --- What each variant shares ---------------------------------------------------------------------------------------

function citationText({ publisher, title, year }: Citation) {
  return `${publisher}, ${title}, ${String(year)}`;
}

/** A source: its reasoning, then each citation as a link opening in a new tab. */
function SourceText({ assumption }: { assumption: Assumption }) {
  const { reasoning, citations } = sources[assumption];
  return (
    <Stack spacing={1}>
      <Typography variant="body2">{reasoning}</Typography>
      {citations.map((citation) => (
        <Typography key={citation.url} variant="body2">
          <Link href={citation.url} target="_blank" rel="noreferrer">
            {citationText(citation)}
          </Link>
        </Typography>
      ))}
    </Stack>
  );
}

interface SourcesContextValue {
  idPrefix: string;
  openSheet: (assumption: Assumption) => void;
}
const SourcesContext = createContext<SourcesContextValue>({
  idPrefix: "",
  openSheet: () => undefined,
});

/** Wraps the Assumptions group: the side panel (C) and the footnotes (D) belong to the group, not a field. */
export function SourcesProvider({
  labels,
  children,
}: {
  labels: Partial<Record<Assumption, string>>;
  children: ReactNode;
}) {
  const variant = useVariant();
  const idPrefix = useId();
  const [sheetFor, setSheetFor] = useState<Assumption | null>(null);
  useEffect(() => {
    if (sheetFor === null) return;
    // Wait for the drawer to open, then bring the clicked default's source into view.
    const timer = setTimeout(() => {
      document
        .getElementById(`${idPrefix}-sheet-${sheetFor}`)
        ?.scrollIntoView({ block: "center" });
    }, 50);
    return () => {
      clearTimeout(timer);
    };
  }, [sheetFor, idPrefix]);
  return (
    <SourcesContext.Provider value={{ idPrefix, openSheet: setSheetFor }}>
      {children}
      {variant === "D" && <Footnotes labels={labels} />}
      {variant === "C" && (
        <Drawer
          anchor="right"
          open={sheetFor !== null}
          onClose={() => {
            setSheetFor(null);
          }}
          slotProps={{
            paper: {
              sx: { width: { xs: "100%", sm: 420 } },
              "aria-labelledby": `${idPrefix}-sheet-title`,
            },
          }}
        >
          <Stack spacing={2} sx={{ p: 2 }}>
            <Stack direction="row" sx={{ alignItems: "center" }}>
              <Typography
                id={`${idPrefix}-sheet-title`}
                variant="h6"
                component="h2"
                sx={{ flex: 1 }}
              >
                Where the defaults come from
              </Typography>
              <IconButton
                aria-label="Close"
                onClick={() => {
                  setSheetFor(null);
                }}
              >
                <CloseIcon />
              </IconButton>
            </Stack>
            {order
              .filter((assumption) => labels[assumption])
              .map((assumption) => (
                <Paper
                  key={assumption}
                  id={`${idPrefix}-sheet-${assumption}`}
                  variant="outlined"
                  sx={{
                    p: 2,
                    bgcolor:
                      assumption === sheetFor ? "action.selected" : undefined,
                  }}
                >
                  <Typography variant="subtitle2" component="h3" gutterBottom>
                    {labels[assumption]}
                  </Typography>
                  <SourceText assumption={assumption} />
                </Paper>
              ))}
          </Stack>
        </Drawer>
      )}
    </SourcesContext.Provider>
  );
}

/** D: the numbered sources at the foot of the Assumptions group. */
function Footnotes({
  labels,
}: {
  labels: Partial<Record<Assumption, string>>;
}) {
  const { idPrefix } = useContext(SourcesContext);
  const shown = order.filter((assumption) => labels[assumption]);
  return (
    <Box component="section" aria-labelledby={`${idPrefix}-notes-title`}>
      <Typography
        id={`${idPrefix}-notes-title`}
        variant="subtitle2"
        component="h3"
        gutterBottom
      >
        Sources
      </Typography>
      <Box component="ol" sx={{ pl: 3, m: 0 }}>
        {shown.map((assumption) => (
          <Box
            component="li"
            key={assumption}
            id={`${idPrefix}-note-${assumption}`}
            tabIndex={-1}
            sx={{
              mb: 1.5,
              "&:target, &:focus": { bgcolor: "action.selected" },
              outline: "none",
            }}
          >
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {labels[assumption]}
            </Typography>
            <SourceText assumption={assumption} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}

/**
 * One assumption's field with a way to its source. `field` draws the slider field, given what goes after "Default: 4.8%"
 * in its help text.
 */
export function SourcedField({
  assumption,
  label,
  labels,
  field,
}: {
  assumption: Assumption;
  label: string;
  labels: Partial<Record<Assumption, string>>;
  field: (source: ReactNode) => ReactNode;
}) {
  const variant = useVariant();
  const { idPrefix, openSheet } = useContext(SourcesContext);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  const heard = `Source of the ${label.toLowerCase()} default`;
  const boxId = `${idPrefix}-${assumption}-source`;

  if (variant === "A")
    return (
      <>
        {field(
          <>
            {" "}
            (
            <Link
              component="button"
              type="button"
              variant="inherit"
              aria-label={heard}
              aria-haspopup="dialog"
              onClick={(event) => {
                setAnchor(event.currentTarget);
              }}
              sx={{ verticalAlign: "baseline" }}
            >
              Source
            </Link>
            )
          </>,
        )}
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
        </Popover>
      </>
    );

  if (variant === "B")
    return (
      <Stack spacing={1}>
        {field(
          <>
            {" "}
            (
            <Link
              component="button"
              type="button"
              variant="inherit"
              aria-label={heard}
              aria-expanded={open}
              aria-controls={boxId}
              onClick={() => {
                setOpen(!open);
              }}
              sx={{ verticalAlign: "baseline" }}
            >
              {open ? "Hide source" : "Source"}
            </Link>
            )
          </>,
        )}
        <Box
          id={boxId}
          hidden={!open}
          sx={{ borderLeft: 3, borderColor: "divider", pl: 1.5 }}
        >
          <SourceText assumption={assumption} />
        </Box>
      </Stack>
    );

  if (variant === "C")
    return field(
      <>
        {" "}
        (
        <Link
          component="button"
          type="button"
          variant="inherit"
          aria-label={heard}
          aria-haspopup="dialog"
          onClick={() => {
            openSheet(assumption);
          }}
          sx={{ verticalAlign: "baseline" }}
        >
          Source
        </Link>
        )
      </>,
    );

  // D: a footnote number, linked to its source at the foot of the group.
  const number = order.filter((a) => labels[a]).indexOf(assumption) + 1;
  return field(
    <sup>
      <Link
        href={`#${idPrefix}-note-${assumption}`}
        aria-label={heard}
        onClick={(event) => {
          event.preventDefault();
          const note = document.getElementById(
            `${idPrefix}-note-${assumption}`,
          );
          note?.scrollIntoView({ block: "center", behavior: "smooth" });
          note?.focus({ preventScroll: true });
        }}
      >
        [{number}]
      </Link>
    </sup>,
  );
}
