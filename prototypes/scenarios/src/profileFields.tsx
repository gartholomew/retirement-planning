// PROTOTYPE, throw away. Field pieces the three profile-entry variants share. Each variant lays them out its own way.
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Box, Button, InputAdornment, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import dayjs from 'dayjs';
import {
  MSCA, mortgageEcho, money, parseRecord, SAMPLE_STATEMENT, toyCpp65, ymText,
  type Freq, type Mortgage, type Person, type YM,
} from './profileModel';

// Only dollar amounts get thousands separators, so years read 2023, not 2,023.
const fmt = (v: number | null, money: boolean) => (v == null ? '' : v.toLocaleString('en-CA', { maximumFractionDigits: 2, useGrouping: money }));
const parse = (s: string) => {
  const t = s.replace(/[$,%\s]/g, '');
  if (!t) return null;
  return /^\d+(\.\d*)?$/.test(t) ? Number(t) : undefined; // undefined: not a number yet
};

/** A number typed as text: commas allowed, formatted when the field is left, blank is null. */
export function NumField({ label, value, onChange, prefix, suffix, error, helperText, bare, width, autoFocus, stepper }: {
  label: string; value: number | null; onChange: (v: number | null) => void; prefix?: string; suffix?: string;
  error?: string; helperText?: ReactNode; bare?: boolean; width?: number; autoFocus?: boolean;
  stepper?: { step: number; min: number; max: number }; // sharing round: up and down buttons, for the scenario sidebar
}) {
  const [text, setText] = useState(fmt(value, prefix === '$'));
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setText(fmt(value, prefix === '$')); }, [value, focused, prefix]);
  const bad = text.trim() !== '' && parse(text) === undefined;
  const bump = (d: number) => {
    if (!stepper) return;
    const { step, min, max } = stepper, places = (String(step).split('.')[1] ?? '').length;
    const q = Math.round(((value ?? min) / step) * 1e6) / 1e6; // steps from here, rounded against float error
    const v = Math.min(max, Math.max(min, Number(((d > 0 ? Math.floor(q) + 1 : Math.ceil(q) - 1) * step).toFixed(places)))); // to the next whole step
    setText(fmt(v, prefix === '$')); onChange(v);
  };
  const arrows = stepper && (
    <InputAdornment position="end" sx={{ ml: 0.25, mr: -1 }}>
      <Stack>
        {([['▲', 1, 'Increase', value != null && value >= stepper.max], ['▼', -1, 'Decrease', value != null && value <= stepper.min]] as const).map(([glyph, d, verb, off]) => (
          <Box
            key={verb} component="button" type="button" tabIndex={-1} aria-label={`${verb} ${label}`} disabled={off}
            onMouseDown={(e) => e.preventDefault()} onClick={() => bump(d)}
            sx={{ border: 0, bgcolor: 'transparent', color: 'text.secondary', p: '0 2px', lineHeight: 1.1, fontSize: 9, cursor: 'pointer', '&:hover': { color: 'text.primary' }, '&:disabled': { opacity: 0.3, cursor: 'default' } }}
          >{glyph}</Box>
        ))}
      </Stack>
    </InputAdornment>
  );
  return (
    <TextField
      size="small" fullWidth={!width} sx={width ? { width } : undefined} label={bare ? undefined : label} value={text} autoFocus={autoFocus}
      onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
      onChange={(e) => { setText(e.target.value); const v = parse(e.target.value); if (v !== undefined) onChange(v); }}
      onKeyDown={stepper && ((e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); bump(e.key === 'ArrowUp' ? 1 : -1); } })}
      error={bad || !!error} helperText={bad ? `Enter a number${prefix === '$' ? ', like 61,000' : ''}` : (error ?? helperText)}
      slotProps={{
        input: {
          startAdornment: prefix && <InputAdornment position="start">{prefix}</InputAdornment>,
          endAdornment: arrows || (suffix && <InputAdornment position="end">{suffix}</InputAdornment>),
        },
        htmlInput: { inputMode: 'decimal', 'aria-label': label },
      }}
    />
  );
}

/** Month and year, through MUI X's picker on Day.js (the stack decision's one wrapper). */
export function MonthField({ label, value, onChange, minYear, maxYear, error, helperText, openTo = 'year' }: {
  label: string; value: YM | null; onChange: (v: YM | null) => void; minYear: number; maxYear: number;
  error?: string; helperText?: ReactNode; openTo?: 'year' | 'month';
}) {
  return (
    <DatePicker
      views={['year', 'month']} openTo={openTo} label={label} format="MMMM YYYY"
      value={value ? dayjs(new Date(value.year, value.month - 1)) : null}
      onChange={(d) => onChange(d && d.isValid() ? { year: d.year(), month: d.month() + 1 } : null)}
      minDate={dayjs(new Date(minYear, 0))} maxDate={dayjs(new Date(maxYear, 11))}
      slotProps={{ textField: { size: 'small', fullWidth: true, error: !!error, helperText: error ?? helperText } }}
    />
  );
}

/** The paste box and what was read from it. */
export function EarningsRecord({ person, now, onChange, minRows = 4 }: { person: Person; now: YM; onChange: (text: string) => void; minRows?: number }) {
  const r = parseRecord(person.record, now);
  const cpp = toyCpp65(r, person.born, now);
  const ys = [...r.years.keys()].sort((a, b) => a - b);
  return (
    <Stack spacing={1}>
      <TextField
        multiline minRows={minRows} maxRows={10} label="Earnings record" value={person.record} onChange={(e) => onChange(e.target.value)}
        placeholder="Paste the whole table, headings and all"
        slotProps={{ htmlInput: { style: { fontFamily: 'ui-monospace, monospace', fontSize: 12, whiteSpace: 'pre' } } }}
        helperText={<>Copy the table from the <Link href={MSCA} target="_blank" rel="noreferrer">Statement of Contributions</Link> in My Service Canada Account. Or type one "year amount" line per year.</>}
      />
      {!person.record.trim() ? (
        <>
          <Alert severity="info">No record yet: every past year counts as zero, which understates CPP.</Alert>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', p: 1, border: 1, borderStyle: 'dashed', borderColor: 'divider', borderRadius: 1 }}>
            <Button size="small" variant="outlined" onClick={() => onChange(SAMPLE_STATEMENT)}>Try a sample record</Button>
            <Typography variant="caption" color="text.secondary">Prototype only: an invented record with two faults, to show the checks.</Typography>
          </Stack>
        </>
      ) : (
        <Box>
          <Typography variant="body2">
            Read {ys.length} year{ys.length === 1 ? '' : 's'}{ys.length ? `, ${ys[0]} to ${ys[ys.length - 1]}` : ''}.
            {r.gaps.length > 0 && ` Missing ${r.gaps.join(', ')}, counted as zero.`}
            {r.duplicates.length > 0 && ` ${r.duplicates.join(', ')} appear twice; the last line is used.`}
            {' '}Later years up to now count at the pay entered.
          </Typography>
          {r.flagged.length > 0 && (
            <Alert severity="warning" sx={{ mt: 1 }}>
              Not read, so counted as zero. Check these lines against the statement:
              <Box component="ul" sx={{ m: 0, pl: 2 }}>{r.flagged.map((f) => <li key={f}>{f}</li>)}</Box>
            </Alert>
          )}
          {cpp != null && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              <b>CPP at 65 from this record: about {money(Math.round(cpp))} a month</b> (toy figure). It should match the age-65 estimate shown with the <Link href={MSCA} target="_blank" rel="noreferrer">Statement of Contributions</Link>.
            </Typography>
          )}
        </Box>
      )}
    </Stack>
  );
}

const CRA = 'https://www.canada.ca/en/revenue-agency/services/e-services/cra-login-services.html';
const cra = (text: string) => <Link href={CRA} target="_blank" rel="noreferrer">{text}</Link>;
const ROOM_HELP = {
  rrsp: (y: number) => <>The available RRSP contribution room on the {y - 1} {cra('notice of assessment')}, less anything contributed since.</>,
  tfsa: (y: number) => <>TFSA room on January 1, {y} in {cra('CRA My Account')}, less anything contributed this year.</>,
};

/** RRSP or TFSA room left at the balance date, helped three ways: help text, a "work it out" helper, or always two fields. */
export function RoomField({ kind, value, onChange, now, error, how, bare, note }: {
  kind: 'rrsp' | 'tfsa'; value: number | null; onChange: (v: number | null) => void; now: YM; error?: string;
  how: 'text' | 'helper' | 'two'; bare?: boolean; note?: string;
}) {
  const label = kind === 'rrsp' ? 'RRSP room left' : 'TFSA room left';
  const [open, setOpen] = useState(how === 'two');
  const [start, setStart] = useState<number | null>(how === 'two' ? value : null);
  const [since, setSince] = useState<number | null>(how === 'two' ? 0 : null);
  const startLabel = kind === 'rrsp' ? `Available room for ${now.year}` : `Room on January 1, ${now.year}`;
  const sinceLabel = kind === 'rrsp' ? 'Contributed since' : `Contributed in ${now.year}`;
  const worked = start != null ? Math.max(0, start - (since ?? 0)) : null;
  if (how === 'two') {
    const set = (a: number | null, b: number | null) => { setStart(a); setSince(b); onChange(a == null ? null : Math.max(0, a - (b ?? 0))); };
    return (
      <Box>
        <Stack direction="row" spacing={1}>
          <NumField label={startLabel} prefix="$" value={start} onChange={(v) => set(v, since)} error={error} />
          <NumField label={sinceLabel} prefix="$" value={since} onChange={(v) => set(start, v)} />
        </Stack>
        <Typography variant="caption" color="text.secondary">{label}: {value == null ? '—' : money(value)}. {ROOM_HELP[kind](now.year)}</Typography>
      </Box>
    );
  }
  return (
    <Box>
      <NumField label={label} bare={bare} prefix="$" value={value} onChange={onChange} error={error} helperText={note ?? (how === 'text' && !bare ? ROOM_HELP[kind](now.year) : undefined)} />
      {how === 'helper' && (
        <Box sx={{ mt: 0.5 }}>
          <Link component="button" type="button" variant="caption" onClick={() => setOpen(!open)}>{open ? 'Hide' : 'Work it out'}</Link>
          {open && (
            <Stack spacing={1} sx={{ mt: 1, p: 1.5, border: 1, borderColor: 'divider', borderRadius: 1 }}>
              <Typography variant="caption" color="text.secondary">{ROOM_HELP[kind](now.year)}</Typography>
              <Stack direction="row" spacing={1}>
                <NumField label={startLabel} prefix="$" value={start} onChange={setStart} />
                <NumField label={sinceLabel} prefix="$" value={since} onChange={setSince} />
              </Stack>
              <Button size="small" variant="outlined" disabled={worked == null} onClick={() => { onChange(worked); setOpen(false); }}>
                Use {worked == null ? '' : money(worked)}
              </Button>
            </Stack>
          )}
        </Box>
      )}
    </Box>
  );
}

/** The mortgage's six fields and what they imply. */
export function MortgageFields({ m, onChange, now, errors }: { m: Mortgage; onChange: (m: Mortgage) => void; now: YM; errors: Record<string, string> }) {
  const set = (patch: Partial<Mortgage>) => onChange({ ...m, ...patch });
  const e = mortgageEcho(m, now);
  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <NumField label="Balance owed" prefix="$" value={m.balance} onChange={(v) => set({ balance: v })} error={errors['m.balance']} />
        <NumField label="Interest rate" suffix="%" value={m.rate} onChange={(v) => set({ rate: v })} error={errors['m.rate']} helperText="As on the contract, fixed or variable" />
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <NumField label="Regular payment" prefix="$" value={m.payment} onChange={(v) => set({ payment: v })} error={errors['m.payment']} helperText="Principal and interest. If the lender collects property tax with it, leave that part out." />
        <TextField select size="small" fullWidth label="Paid" value={m.freq} onChange={(ev) => set({ freq: ev.target.value as Freq })}>
          <MenuItem value="monthly">Monthly</MenuItem><MenuItem value="semi-monthly">Twice a month</MenuItem>
          <MenuItem value="bi-weekly">Every two weeks</MenuItem><MenuItem value="weekly">Every week</MenuItem>
        </TextField>
      </Stack>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
        <MonthField label="Current term ends" value={m.termEnd} onChange={(v) => set({ termEnd: v })} minYear={now.year} maxYear={now.year + 10} openTo="year" error={errors['m.termEnd']} helperText="After this, the planner uses an assumed renewal rate" />
        <NumField label="Amount first borrowed" prefix="$" value={m.original} onChange={(v) => set({ original: v })} error={errors['m.original']} helperText="Used to work out how much can be prepaid each year" />
      </Stack>
      {e?.payoff && (
        <Typography variant="body2" color="text.secondary">
          At this payment, it's paid off around <b>{ymText(e.payoff)}</b> if the rate stays the same. Check that against the lender's statement.
        </Typography>
      )}
    </Stack>
  );
}
