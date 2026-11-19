// PROTOTYPE, throw away. The two scenario lists that need a small form beside the levers: one equity payout and the
// mortgage prepayments. Same in every profile variant. The toy engine uses the payout's amount and year only, and
// ignores prepayments.
import { Box, Button, MenuItem, Paper, Slider, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material';
import { NumField } from './profileFields';
import { money, mortgageEcho, prepaymentLimit, who, type Profile, type YM } from './profileModel';

export type Payout = { who: number; year: number; amount: number };
export type Prepayment = { year: number; amount: number };

const years = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

export function EquityPayoutForm({ profile, now, value, onChange }: { profile: Profile; now: YM; value: Payout | null; onChange: (v: Payout | null) => void }) {
  const holders = [0, 1].filter((i) => profile.people[i].shares);
  const first = now.month === 12 ? now.year + 1 : now.year; // a December balance date leaves no time this year
  if (!holders.length) return null;
  if (!value || !holders.includes(value.who)) {
    return <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={() => onChange({ who: holders[0], year: first + 2, amount: 250_000 })}>+ Equity payout</Button>;
  }
  const bought = profile.people[value.who].sharesBought;
  const exempt = bought != null && value.year - bought >= 2;
  return (
    <Paper variant="outlined" sx={{ p: 1.5 }}>
      <Stack spacing={1.5}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>Equity payout</Typography>
          <Button size="small" onClick={() => onChange(null)}>Remove</Button>
        </Stack>
        {holders.length > 1 && (
          <ToggleButtonGroup size="small" exclusive fullWidth value={value.who} onChange={(_, v) => v !== null && onChange({ ...value, who: v })}>
            {holders.map((i) => <ToggleButton key={i} value={i}>{who(profile, i)}'s shares</ToggleButton>)}
          </ToggleButtonGroup>
        )}
        <Stack direction="row" spacing={1}>
          <TextField select size="small" label="Year" value={value.year} onChange={(e) => onChange({ ...value, year: Number(e.target.value) })} sx={{ width: 130, flexShrink: 0 }}>
            {years(first, first + 30).map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
          </TextField>
          <NumField label="Cash before tax" prefix="$" value={value.amount} stepper={{ step: 1_000, min: 0, max: Infinity }} onChange={(v) => onChange({ ...value, amount: v ?? 0 })} />
        </Stack>
        <Typography variant="caption" color="text.secondary">
          {holders.length === 1 && `${who(profile, value.who)}'s shares. `}All of it counts as a capital gain.{' '}
          {bought == null ? '' : exempt
            ? `Exempt up to the lifetime limit: ${value.year} is two or more years after the last purchase in ${bought}.`
            : `Not exempt: that needs ${bought + 2} or later, two years after the last purchase in ${bought}.`}
        </Typography>
      </Stack>
    </Paper>
  );
}

export function PrepaymentsForm({ profile, now, inflationPct, list, onChange }: { profile: Profile; now: YM; inflationPct: number; list: Prepayment[]; onChange: (l: Prepayment[]) => void }) {
  const m = profile.mortgage;
  if (!m || m.balance == null) return null;
  // shortcut: the limit ignores the balance falling year by year; the engine keeps it below each 1 January balance.
  const limit = Math.round(prepaymentLimit(m));
  const end = mortgageEcho(m, now)?.payoff?.year ?? now.year + 25;
  const used = new Set(list.map((x) => x.year));
  const free = years(now.year + 1, end - 1).filter((y) => !used.has(y)); // this year's 1 January has passed
  const set = (i: number, patch: Partial<Prepayment>) => onChange(list.map((x, j) => (j === i ? { ...x, ...patch } : x)).sort((a, b) => a.year - b.year));
  return (
    <Stack spacing={1}>
      {list.map((x, i) => {
        const today = x.amount / (1 + inflationPct / 100) ** (x.year - now.year);
        const bad = x.amount < 100 ? 'At least $100' : x.amount > limit ? `Up to ${money(limit)} a year` : undefined;
        return (
          <Paper key={x.year} variant="outlined" sx={{ p: 1.5 }}>
            <Stack spacing={1}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>Prepayment</Typography>
                <Button size="small" onClick={() => onChange(list.filter((_, j) => j !== i))}>Remove</Button>
              </Stack>
              <Stack direction="row" spacing={1}>
                <TextField select size="small" label="Year" value={x.year} onChange={(e) => set(i, { year: Number(e.target.value) })} sx={{ width: 130, flexShrink: 0 }}>
                  {[x.year, ...free].sort((a, b) => a - b).map((y) => <MenuItem key={y} value={y}>{y}</MenuItem>)}
                </TextField>
                <NumField label={`Paid to the lender in ${x.year}`} prefix="$" value={x.amount} stepper={{ step: 100, min: 100, max: limit }} onChange={(v) => set(i, { amount: v ?? 0 })} error={bad} />
              </Stack>
              <Box sx={{ px: 1 }}>
                <Slider size="small" min={100} max={limit} step={100} value={Math.min(Math.max(x.amount, 100), limit)} onChange={(_, v) => set(i, { amount: v as number })} aria-label={`Prepayment in ${x.year}`} />
              </Box>
              <Typography variant="caption" color="text.secondary">
                Paid on 1 January. The actual amount, not adjusted to today's dollars. About {money(Math.round(today / 100) * 100)} in today's dollars, up to {money(limit)} allowed.
              </Typography>
            </Stack>
          </Paper>
        );
      })}
      {free.length > 0 && (
        <Button size="small" sx={{ alignSelf: 'flex-start' }} onClick={() => onChange([...list, { year: free[0], amount: Math.min(10_000, limit) }].sort((a, b) => a.year - b.year))}>
          + Prepayment
        </Button>
      )}
    </Stack>
  );
}
