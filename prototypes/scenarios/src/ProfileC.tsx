// PROTOTYPE, throw away. Profile entry C, "Household tab": the profile is a tab in the workspace beside the scenarios,
// shown as summary cards. Each card opens a small dialog for just its fields, checked on Save. "Update balances" is
// one dialog with every balance for both people and the mortgage. Room left is always two fields, worked out.
import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert, Box, Button, Card, CardActions, CardContent, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel,
  Stack, Switch, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography, useMediaQuery,
} from '@mui/material';
import { EarningsRecord, MonthField, MortgageFields, NumField, RoomField } from './profileFields';
import {
  ageAt, balanceAgeMonths, blankMortgage, changedPositions, check, keyLabel, money, mortgageEcho, OLD_AFTER_MONTHS, parseRecord,
  positionKeys, staleKeys, staleSummary, toyCpp65, toyLeftToSave, who, ymText, type Person, type Profile, type YM,
} from './profileModel';

type Editing = { kind: 'person'; i: number } | { kind: 'balances' } | { kind: 'mortgage' } | { kind: 'spending' } | null;

export function ProfileC({ profile, save, now, balancesRequest }: { profile: Profile; save: (p: Profile, stamp: string[]) => Profile; now: YM; balancesRequest: number }) {
  const [editing, setEditing] = useState<Editing>(null);
  const p = profile, issues = check(p, now), stale = staleKeys(p);
  const needed = Object.keys(issues.needed);
  const old = p.balanceDate && balanceAgeMonths(p, now) > OLD_AFTER_MONTHS;
  useEffect(() => { if (balancesRequest) setEditing({ kind: 'balances' }); }, [balancesRequest]);
  const missing = (prefix: string) => needed.filter((k) => k.startsWith(prefix)).map((k) => keyLabel(p, k).replace(/^.*'s /, ''));

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, pb: 12, maxWidth: 1100, mx: 'auto' }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ alignItems: { sm: 'center' }, mb: 2 }}>
        <Typography variant="h4" sx={{ flex: 1 }}>Household</Typography>
        <Typography variant="body2" color="text.secondary">{p.balanceDate ? `Balances as of ${ymText(p.balanceDate)}` : 'No balances yet'}</Typography>
        <Button variant="contained" onClick={() => setEditing({ kind: 'balances' })}>Update balances</Button>
      </Stack>
      {needed.length > 0 && (
        <Alert severity="info" sx={{ mb: 2 }}>
          <b>To see results, add:</b> {needed.map((k) => keyLabel(p, k)).join(', ')}. Everything else can wait; blank balances count as $0.
        </Alert>
      )}
      {(old || stale.length > 0) && (
        <Alert severity="warning" sx={{ mb: 2 }} action={<Button size="small" onClick={() => setEditing({ kind: 'balances' })}>Update</Button>}>
          {old ? `Balances are ${balanceAgeMonths(p, now)} months old. ` : ''}
          {staleSummary(p)}
        </Alert>
      )}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        {[0, 1].map((i) => {
          const x = p.people[i], r = parseRecord(x.record, now), cpp = toyCpp65(r, x.born, now), m = missing(`${i}.`);
          return (
            <InfoCard key={i} title={who(p, i)} warn={m.length > 0} onEdit={() => setEditing({ kind: 'person', i })} edit={x.born ? 'Edit' : 'Add'}>
              {m.length > 0 && <Typography variant="body2" color="error">Needs {m.join(', ')}</Typography>}
              {x.born && <Line>Born {ymText(x.born)} · {ageAt(x.born, now)}</Line>}
              {(x.born || x.pay != null) && <Line>{x.retired ? `Retired from career job${x.pay ? ` · part-time ${money(x.pay)} a year` : ''}` : `Working · ${x.pay != null ? `${money(x.pay)} a year` : 'pay not entered'}`}</Line>}
              <Line>{r.years.size ? `CPP record: ${r.years.size} years${cpp ? ` · about ${money(Math.round(cpp))} a month at 65` : ''}` : 'No CPP record: past years count as zero'}</Line>
              {(x.yearsAbroad ?? 0) > 0 && <Line>{x.yearsAbroad} years outside Canada since 18</Line>}
              {x.shares && <Line>Employer shares, last bought {x.sharesBought ?? '—'}</Line>}
            </InfoCard>
          );
        })}
        <InfoCard title="Savings" onEdit={() => setEditing({ kind: 'balances' })} edit="Update balances">
          <Table size="small" sx={{ '& td, & th': { px: 0.5 } }}>
            <TableHead><TableRow><TableCell /><TableCell align="right">{who(p, 0)}</TableCell><TableCell align="right">{who(p, 1)}</TableCell></TableRow></TableHead>
            <TableBody>
              {([['RRSP or RRIF', 'rrsp', 'rrspRoom'], ['TFSA', 'tfsa', 'tfsaRoom'], ['Non-registered', 'nonReg', 'costBase']] as const).map(([label, k, k2]) => (
                <TableRow key={k}>
                  <TableCell>{label}</TableCell>
                  {[0, 1].map((i) => (
                    <TableCell key={i} align="right" sx={stale.includes(`${i}.${k}`) ? { color: 'warning.main' } : undefined}>
                      {money(p.people[i][k] ?? 0)}
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        {k2 === 'costBase' ? `cost ${p.people[i].costBase == null ? 'blank' : money(p.people[i].costBase!)}` : `room ${p.people[i][k2] == null ? '—' : money(p.people[i][k2]!)}`}
                      </Typography>
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </InfoCard>
        <InfoCard title="Mortgage" onEdit={() => setEditing({ kind: 'mortgage' })} edit={p.mortgage ? 'Edit' : 'Add'} warn={missing('m.').length > 0}>
          {p.mortgage ? (() => {
            const m = p.mortgage, e = mortgageEcho(m, now);
            return <>
              <Line>{money(m.balance ?? 0)} owed at {m.rate ?? '—'}%</Line>
              <Line>{m.payment != null ? `${money(m.payment)} ${m.freq}` : 'payment not entered'} · term ends {ymText(m.termEnd, false)}</Line>
              {e?.payoff && <Line>Paid off around {ymText(e.payoff)}, at today's rate</Line>}
            </>;
          })() : <Line>No mortgage</Line>}
        </InfoCard>
        <InfoCard title="Spending while working" onEdit={() => setEditing({ kind: 'spending' })} edit={p.spending == null ? 'Add' : 'Edit'} warn={p.spending == null}>
          {p.spending == null ? <Typography variant="body2" color="error">Needed before results</Typography> : (() => {
            const left = toyLeftToSave(p, now)!;
            return <><Line>{money(p.spending)} a year, mortgage aside</Line><Line>{left < 0 ? `${money(-left)} a year more than pay after tax: check it` : `Leaves about ${money(Math.round(left / 100) * 100)} a year to save (rough)`}</Line></>;
          })()}
        </InfoCard>
      </Box>
      {issues.notes.length > 0 && <Stack spacing={1} sx={{ mt: 2 }}>{issues.notes.map((n) => <Alert key={n} severity="info" variant="outlined">{n}</Alert>)}</Stack>}
      {editing && <Editor key={JSON.stringify(editing)} editing={editing} profile={p} now={now} close={() => setEditing(null)} save={save} />}
    </Box>
  );
}

const Line = ({ children }: { children: ReactNode }) => <Typography variant="body2">{children}</Typography>;

function InfoCard({ title, children, onEdit, edit, warn }: { title: string; children: ReactNode; onEdit: () => void; edit: string; warn?: boolean }) {
  return (
    <Card variant="outlined" sx={warn ? { borderColor: 'error.main' } : undefined}>
      <CardContent sx={{ pb: 0 }}><Typography variant="h6" sx={{ mb: 1 }}>{title}</Typography><Stack spacing={0.5}>{children}</Stack></CardContent>
      <CardActions><Button size="small" onClick={onEdit}>{edit}</Button></CardActions>
    </Card>
  );
}

/** One dialog per card. Save checks only this dialog's fields. */
function Editor({ editing, profile, now, close, save }: { editing: NonNullable<Editing>; profile: Profile; now: YM; close: () => void; save: (p: Profile, s: string[]) => Profile }) {
  const [d, setD] = useState(profile);
  const [tried, setTried] = useState(false);
  const phone = useMediaQuery('(max-width:700px)');
  const issues = check(d, now);
  const scope = editing.kind === 'person' ? `${editing.i}.` : editing.kind === 'mortgage' ? 'm.' : editing.kind === 'spending' ? 'h.' : '';
  const inScope = (k: string) => (editing.kind === 'balances' ? positionKeys(d).includes(k) : k.startsWith(scope));
  const err = (k: string) => issues.errors[k] ?? (tried ? issues.needed[k] : undefined);
  const blocking = [...Object.keys(issues.errors), ...Object.keys(issues.needed)].filter(inScope);
  const setPerson = (i: number, patch: Partial<Person>) => { const people = [...d.people] as Profile['people']; people[i] = { ...people[i], ...patch }; setD({ ...d, people }); };
  const onSave = () => {
    if (blocking.length) { setTried(true); return; }
    // "Update balances" confirms every balance, changed or not; other dialogs save only what changed.
    save(d, editing.kind === 'balances' ? positionKeys(d) : changedPositions(profile, d));
    close();
  };

  let title = '', body: ReactNode = null;
  if (editing.kind === 'person') {
    const i = editing.i, x = d.people[i];
    title = profile.people[i].name || (i === 0 ? 'First person' : 'Second person');
    body = (
      <Stack spacing={2}>
        <TextField size="small" label="First name or nickname" value={x.name} onChange={(e) => setPerson(i, { name: e.target.value })} error={!!err(`${i}.name`)} helperText={err(`${i}.name`)} autoFocus />
        <MonthField label="Born" value={x.born} onChange={(v) => setPerson(i, { born: v })} minYear={1926} maxYear={now.year - 18} error={err(`${i}.born`)} />
        <FormControlLabel control={<Switch checked={x.retired} onChange={(e) => setPerson(i, { retired: e.target.checked })} />} label="Retired from their career job" />
        <NumField label={x.retired ? 'Part-time pay before tax, per year' : 'Pay before tax, per year'} prefix="$" value={x.pay} onChange={(v) => setPerson(i, { pay: v })} error={err(`${i}.pay`)}
          helperText={x.retired ? 'Blank if not working. Each scenario sets how many more years it lasts.' : 'Salary and bonus, as on a T4'} />
        <NumField label="Years lived outside Canada since turning 18" value={x.yearsAbroad} onChange={(v) => setPerson(i, { yearsAbroad: v ?? 0 })} error={err(`${i}.yearsAbroad`)} helperText="For OAS. Usually 0." />
        <EarningsRecord person={x} now={now} onChange={(t) => setPerson(i, { record: t })} minRows={3} />
        <FormControlLabel control={<Switch checked={x.shares} onChange={(e) => setPerson(i, { shares: e.target.checked })} />} label="Holds shares in their employer" />
        {x.shares && <NumField label="Year of the most recent purchase" value={x.sharesBought} onChange={(v) => setPerson(i, { sharesBought: v })} error={err(`${i}.sharesBought`)} helperText="The price isn't asked: a payout counts in full as gain." />}
      </Stack>
    );
  } else if (editing.kind === 'balances') {
    title = 'Update balances';
    const since = (k: string) => (d.saved[k] ? `Last saved ${ymText(d.saved[k], false)}` : undefined);
    body = (
      <Stack spacing={2}>
        <Typography variant="body2" color="text.secondary">Check each value against your latest statements. Saving marks every balance as of {ymText(now)}, changed or not.</Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3}>
          {[0, 1].map((i) => {
            const x = d.people[i];
            return (
              <Stack key={i} spacing={2} sx={{ flex: 1 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>{who(d, i)}</Typography>
                <NumField label="RRSP or RRIF" prefix="$" value={x.rrsp} onChange={(v) => setPerson(i, { rrsp: v })} helperText={since(`${i}.rrsp`)} />
                <RoomField kind="rrsp" how="two" now={now} value={x.rrspRoom} onChange={(v) => setPerson(i, { rrspRoom: v })} error={err(`${i}.rrspRoom`)} />
                <NumField label="TFSA" prefix="$" value={x.tfsa} onChange={(v) => setPerson(i, { tfsa: v })} helperText={since(`${i}.tfsa`)} />
                <RoomField kind="tfsa" how="two" now={now} value={x.tfsaRoom} onChange={(v) => setPerson(i, { tfsaRoom: v })} error={err(`${i}.tfsaRoom`)} />
                <NumField label="Non-registered, cash included" prefix="$" value={x.nonReg} onChange={(v) => setPerson(i, { nonReg: v })} helperText={since(`${i}.nonReg`)} />
                <NumField label="Its cost base" prefix="$" value={x.costBase} onChange={(v) => setPerson(i, { costBase: v })} helperText="Blank counts it all as gain, which overstates tax" />
              </Stack>
            );
          })}
        </Stack>
        {d.mortgage && <NumField label="Mortgage balance owed" prefix="$" value={d.mortgage.balance} onChange={(v) => setD({ ...d, mortgage: { ...d.mortgage!, balance: v } })} helperText={since('m.balance')} width={280} />}
      </Stack>
    );
  } else if (editing.kind === 'mortgage') {
    title = 'Mortgage';
    body = (
      <Stack spacing={2}>
        <FormControlLabel control={<Switch checked={!!d.mortgage} onChange={(e) => setD({ ...d, mortgage: e.target.checked ? (profile.mortgage ?? blankMortgage()) : null })} />} label="We have a mortgage" />
        {d.mortgage && <MortgageFields m={d.mortgage} onChange={(m) => setD({ ...d, mortgage: m })} now={now} errors={tried ? { ...issues.needed, ...issues.errors } : issues.errors} />}
      </Stack>
    );
  } else {
    title = 'Spending while working';
    const left = toyLeftToSave(d, now);
    body = (
      <NumField label="Household spending per year" prefix="$" value={d.spending} onChange={(v) => setD({ ...d, spending: v })} error={err('h.spending')} autoFocus
        helperText={left == null ? 'Everything but mortgage payments: groceries, property tax, insurance, upkeep, travel.' : `Rough check: leaves about ${money(Math.round(left / 100) * 100)} a year to save`} />
    );
  }
  return (
    <Dialog open onClose={close} fullScreen={phone} maxWidth={editing.kind === 'balances' ? 'md' : 'sm'} fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>{body}</DialogContent>
      <DialogActions>
        {tried && blocking.length > 0 && <Typography variant="body2" color="error" sx={{ mr: 'auto', pl: 2 }}>Fix the fields in red</Typography>}
        <Button onClick={close}>Cancel</Button>
        <Button variant="contained" onClick={onSave}>Save</Button>
      </DialogActions>
    </Dialog>
  );
}
