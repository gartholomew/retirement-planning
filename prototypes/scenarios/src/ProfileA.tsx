// PROTOTYPE, throw away. Profile entry A, "Guided steps": a full-page stepper, one topic per step with both people
// side by side. Each step is checked before moving on. Later edits reopen the same steps, any of them clickable;
// "Update balances" walks only the savings and mortgage steps. Room left gets a "Work it out" helper.
import { useState } from 'react';
import {
  Alert, Box, Button, Checkbox, Container, FormControlLabel, Paper, Radio, RadioGroup, Stack, Step, StepButton, StepLabel,
  Stepper, TextField, ToggleButton, ToggleButtonGroup, Typography, useMediaQuery,
} from '@mui/material';
import { EarningsRecord, MonthField, MortgageFields, NumField, RoomField } from './profileFields';
import {
  ageAt, blankMortgage, changedPositions, check, keyLabel, money, mortgageEcho, parseRecord, positionKeys, staleKeys, toyCpp65,
  toyLeftToSave, who, ymText, type Person, type Profile, type YM,
} from './profileModel';

export type EntryProps = {
  profile: Profile; save: (p: Profile, stamp: string[]) => Profile; now: YM; mode: 'setup' | 'edit' | 'balances'; onDone: () => void;
  footer?: React.ReactNode; finishLabel?: string; // sharing round: the remove action (variant A), setup's last button (variant B)
};

const STEPS = ['The two of us', 'CPP and OAS', 'Savings', 'Mortgage', 'Spending', 'Check'];
const stepOf = (key: string) => {
  const [i, f] = key.split('.');
  if (i === 'm') return 3;
  if (i === 'h') return 4;
  return ['name', 'born', 'pay', 'retired'].includes(f) ? 0 : ['record', 'yearsAbroad'].includes(f) ? 1 : 2;
};

export function ProfileA({ profile, save, now, mode, onDone, footer, finishLabel }: EntryProps) {
  const [draft, setDraft] = useState(profile);
  const order = mode === 'balances' ? [2, 3] : [0, 1, 2, 3, 4, 5];
  const [at, setAt] = useState(0);
  const [tried, setTried] = useState(false);
  const phone = useMediaQuery('(max-width:700px)');
  const step = order[at];
  const issues = check(draft, now);
  const err = (k: string) => issues.errors[k] ?? (tried ? issues.needed[k] : undefined);
  const blocking = [...Object.keys(issues.errors), ...Object.keys(issues.needed)].filter((k) => step === 5 || stepOf(k) === step);
  const setPerson = (i: number, patch: Partial<Person>) => {
    const people = [...draft.people] as Profile['people'];
    people[i] = { ...people[i], ...patch };
    setDraft({ ...draft, people });
  };

  const commit = () => {
    // Setup and "Update balances" save every balance on the step, confirming unchanged ones; a later edit saves only what changed.
    const shown = positionKeys(draft).filter((k) => (step === 2 ? !k.startsWith('m.') : step === 3 && k === 'm.balance'));
    const stamp = mode === 'edit' ? changedPositions(profile, draft).filter((k) => shown.includes(k)) : shown;
    setDraft(save(draft, stamp));
  };
  const next = () => {
    if (blocking.length) { setTried(true); return; }
    setTried(false);
    commit();
    if (at === order.length - 1) onDone(); else setAt(at + 1);
  };

  const columns = (render: (i: number) => React.ReactNode) => (
    <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
      {[0, 1].map((i) => (
        <Paper key={i} variant="outlined" sx={{ p: 2, flex: 1, minWidth: 0 }}>
          <Typography variant="h6" sx={{ mb: 2 }}>{who(draft, i)}</Typography>
          <Stack spacing={2}>{render(i)}</Stack>
        </Paper>
      ))}
    </Stack>
  );

  const body = [
    // 0: You two
    () => (
      <>
        <Typography color="text.secondary" sx={{ mb: 2 }}>Names stay in this browser and in shared links.</Typography>
        {columns((i) => {
          const x = draft.people[i];
          return (
            <>
              <TextField size="small" label="First name or nickname" value={x.name} onChange={(e) => setPerson(i, { name: e.target.value })} error={!!err(`${i}.name`)} helperText={err(`${i}.name`)} />
              <MonthField label="Born" value={x.born} onChange={(v) => setPerson(i, { born: v })} minYear={1926} maxYear={now.year - 18} error={err(`${i}.born`)} helperText="Month and year are enough" />
              <RadioGroup value={x.retired ? 'retired' : 'working'} onChange={(e) => setPerson(i, { retired: e.target.value === 'retired' })}>
                <FormControlLabel value="working" control={<Radio size="small" />} label="Still working in their career job" />
                <FormControlLabel value="retired" control={<Radio size="small" />} label="Retired, maybe working part-time" />
              </RadioGroup>
              <NumField
                label={x.retired ? 'Annual gross part-time pay' : 'Annual gross pay'} prefix="$" value={x.pay} onChange={(v) => setPerson(i, { pay: v })}
                error={err(`${i}.pay`)}
                helperText={x.retired ? 'Leave blank if not working. Each scenario sets how many more years it lasts.' : "Like you'd see on a T4. It's assumed to grow with average wages until retirement."}
              />
            </>
          );
        })}
      </>
    ),
    // 1: CPP and OAS
    () => columns((i) => {
      const x = draft.people[i];
      return (
        <>
          <EarningsRecord person={x} now={now} onChange={(t) => setPerson(i, { record: t })} />
          <NumField label="Years lived outside Canada since turning 18" value={x.yearsAbroad} onChange={(v) => setPerson(i, { yearsAbroad: v ?? 0 })} width={260}
            error={err(`${i}.yearsAbroad`)} helperText="OAS pays in full after 40 years in Canada from 18" />
        </>
      );
    }),
    // 2: Savings
    () => (
      <>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          {mode === 'balances'
            ? `Check each amount against our latest statements. Continuing counts all of them as updated in ${ymText(now)}, including any left unchanged.`
            : 'What each account holds today.'}
        </Typography>
        {columns((i) => {
          const x = draft.people[i], stale = staleKeys(draft).filter((k) => k.startsWith(`${i}.`));
          return (
            <>
              {mode === 'balances' && stale.length > 0 && <Alert severity="warning">Last updated {ymText(draft.saved[stale[0]])}.</Alert>}
              <Account title="RRSP or RRIF">
                <NumField label="Balance" prefix="$" value={x.rrsp} onChange={(v) => setPerson(i, { rrsp: v })} helperText="Include any spousal RRSP they own" />
                <RoomField kind="rrsp" how="helper" now={now} value={x.rrspRoom} onChange={(v) => setPerson(i, { rrspRoom: v })} error={err(`${i}.rrspRoom`)} />
              </Account>
              <Account title="TFSA">
                <NumField label="Balance" prefix="$" value={x.tfsa} onChange={(v) => setPerson(i, { tfsa: v })} />
                <RoomField kind="tfsa" how="helper" now={now} value={x.tfsaRoom} onChange={(v) => setPerson(i, { tfsaRoom: v })} error={err(`${i}.tfsaRoom`)} />
              </Account>
              <Account title="Non-registered, cash included">
                <NumField label="Value" prefix="$" value={x.nonReg} onChange={(v) => setPerson(i, { nonReg: v })} helperText="If there are US holdings, include them as their CAD value." />
                <NumField label="Book value" prefix="$" value={x.costBase} onChange={(v) => setPerson(i, { costBase: v })}
                  helperText="What was paid in, as seen on the statement. If unsure, leave it blank: all of it then counts as a gain, which overstates tax." />
              </Account>
              {mode !== 'balances' && (
                <>
                  <FormControlLabel control={<Checkbox size="small" checked={x.shares} onChange={(e) => setPerson(i, { shares: e.target.checked })} />} label="Holds shares in an employer" />
                  {x.shares && (
                    <NumField label="Year of the most recent purchase" value={x.sharesBought} onChange={(v) => setPerson(i, { sharesBought: v })} width={260} error={err(`${i}.sharesBought`)}
                      helperText="For the lifetime capital gains exemption. The whole payout is counted as a capital gain, so its tax may be slightly overstated." />
                  )}
                </>
              )}
            </>
          );
        })}
      </>
    ),
    // 3: Mortgage
    () => (
      <Paper variant="outlined" sx={{ p: 2 }}>
        {mode !== 'balances' && (
          <ToggleButtonGroup exclusive size="small" sx={{ mb: 2 }} value={draft.mortgage ? 'yes' : 'no'}
            onChange={(_, v) => v && setDraft({ ...draft, mortgage: v === 'yes' ? (profile.mortgage ?? blankMortgage()) : null })}>
            <ToggleButton value="no">No mortgage</ToggleButton><ToggleButton value="yes">Yes mortgage</ToggleButton>
          </ToggleButtonGroup>
        )}
        {draft.mortgage
          ? <MortgageFields m={draft.mortgage} onChange={(m) => setDraft({ ...draft, mortgage: m })} now={now} errors={tried ? { ...issues.needed, ...issues.errors } : issues.errors} />
          : null}
      </Paper>
    ),
    // 4: Spending
    () => {
      const left = toyLeftToSave(draft, now);
      return (
        <Paper variant="outlined" sx={{ p: 2, maxWidth: 560 }}>
          <NumField label="Household spending per year, while working" prefix="$" value={draft.spending} onChange={(v) => setDraft({ ...draft, spending: v })} error={err('h.spending')}
            helperText="Everything but mortgage payments: groceries, property tax, insurance, upkeep, travel. Retirement spending is set later, in each scenario." />
          {left != null && (
            <Alert severity={left < 0 ? 'warning' : 'info'} sx={{ mt: 2 }}>
              {left < 0 ? `That's ${money(-left)} a year more than our pay after tax and mortgage payments. Check pay and spending.` : `Rough check: that leaves about ${money(Math.round(left / 100) * 100)} a year to save. Does that look right?`}
            </Alert>
          )}
        </Paper>
      );
    },
    // 5: Check
    () => (
      <Stack spacing={2}>
        {Object.keys(issues.needed).length + Object.keys(issues.errors).length > 0 && (
          <Alert severity="error">
            Before results: {[...Object.keys(issues.needed), ...Object.keys(issues.errors)].map((k) => keyLabel(draft, k)).join(', ')}.
          </Alert>
        )}
        {issues.notes.map((n) => <Alert key={n} severity="info">{n}</Alert>)}
        {[0, 1, 2, 3, 4].map((s) => (
          <Paper key={s} variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{STEPS[s]}</Typography>
              <Button size="small" onClick={() => setAt(s)}>Change</Button>
            </Stack>
            {recap(draft, s, now).map((line) => <Typography key={line} variant="body2" color="text.secondary">{line}</Typography>)}
          </Paper>
        ))}
      </Stack>
    ),
  ][step];

  return (
    <Container maxWidth="lg" sx={{ py: 3, pb: 14 }}>
      <Typography variant="h4" sx={{ mb: 2 }}>{mode === 'setup' ? 'Set up the household' : mode === 'balances' ? 'Update balances' : 'The household'}</Typography>
      {phone ? (
        <Typography variant="overline">Step {at + 1} of {order.length}: {STEPS[step]}</Typography>
      ) : (
        <Stepper nonLinear={mode === 'edit'} activeStep={at} sx={{ mb: 3 }}>
          {order.map((s, j) => (
            <Step key={s} completed={mode !== 'edit' && j < at}>
              {mode === 'edit' ? <StepButton onClick={() => setAt(j)}>{STEPS[s]}</StepButton> : <StepLabel>{STEPS[s]}</StepLabel>}
            </Step>
          ))}
        </Stepper>
      )}
      <Box sx={{ mt: 2 }}>{body()}</Box>
      {tried && blocking.length > 0 && <Alert severity="error" sx={{ mt: 2 }}>Fix the fields marked in red.</Alert>}
      <Stack direction="row" spacing={1} sx={{ mt: 3, justifyContent: 'flex-end', flexWrap: 'wrap', rowGap: 1 }}>
        {footer && <Box sx={{ mr: 'auto' }}>{footer}</Box>}
        {mode !== 'setup' && <Button onClick={onDone}>Cancel</Button>}
        {at > 0 && <Button onClick={() => setAt(at - 1)}>Back</Button>}
        {step === 1 && mode === 'setup' && !draft.people.some((x) => x.record) && <Button onClick={next}>Skip for now</Button>}
        <Button variant="contained" onClick={next}>
          {at === order.length - 1 ? (mode === 'setup' ? (finishLabel ?? 'Open the workspace') : 'Done') : mode === 'edit' ? 'Save and next' : 'Next'}
        </Button>
      </Stack>
    </Container>
  );
}

const Account = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Box component="fieldset" sx={{ m: 0, p: 1.5, pt: 0.5, border: 1, borderColor: 'divider', borderRadius: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Typography component="legend" variant="subtitle2" sx={{ px: 0.5 }}>{title}</Typography>
    {children}
  </Box>
);

function recap(p: Profile, s: number, now: YM): string[] {
  const each = (f: (x: Person, i: number) => string) => p.people.map((x, i) => `${who(p, i)}: ${f(x, i)}`);
  if (s === 0) return each((x) => `${x.born ? `born ${ymText(x.born, false)}, ${ageAt(x.born, now)}` : 'no birth month'}, ${x.retired ? 'retired' : 'working'}${x.pay != null ? `, ${money(x.pay)} a year` : ''}`);
  if (s === 1) return each((x) => {
    const r = parseRecord(x.record, now), cpp = toyCpp65(r, x.born, now);
    return `${r.years.size ? `${r.years.size} years of earnings${cpp ? `, CPP at 65 about ${money(Math.round(cpp))}/mo` : ''}` : 'no record'}, ${x.yearsAbroad || 0} years abroad`;
  });
  if (s === 2) return [...each((x) => `RRSP ${money(x.rrsp ?? 0)}, TFSA ${money(x.tfsa ?? 0)}, non-registered ${money(x.nonReg ?? 0)}`), `Updated ${ymText(p.balanceDate)}`];
  if (s === 3) {
    const e = p.mortgage && mortgageEcho(p.mortgage, now);
    return [p.mortgage ? `${money(p.mortgage.balance ?? 0)} at ${p.mortgage.rate ?? '—'}%${e?.payoff ? `, paid off around ${ymText(e.payoff, false)}` : ''}` : 'No mortgage'];
  }
  return [p.spending != null ? `${money(p.spending)} a year while working` : 'Not entered'];
}
