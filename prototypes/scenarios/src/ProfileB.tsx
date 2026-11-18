// PROTOTYPE, throw away. Profile entry B, "One sheet": every field on one page, as rows with one column per person
// and household rows across both. Edits save as they're made; nothing gates moving around, and a sticky footer lists
// what's still needed before results. On a phone the columns become a person switch. Room left is one field with help text.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, Link, MenuItem, Paper, Stack, TextField,
  ToggleButton, ToggleButtonGroup, Typography, useMediaQuery,
} from '@mui/material';
import { EarningsRecord, MonthField, MortgageFields, NumField, RoomField } from './profileFields';
import type { EntryProps } from './ProfileA';
import {
  blankMortgage, changedPositions, check, keyLabel, money, parseRecord, positionKeys, staleKeys, toyCpp65, toyLeftToSave, who, ymText,
  type Person, type Profile,
} from './profileModel';

const SECTIONS = ['People', 'CPP and OAS', 'Savings', 'Mortgage', 'Spending'];

export function ProfileB({ profile, save, now, mode, onDone }: EntryProps) {
  const phone = useMediaQuery('(max-width:900px)');
  const [shown, setShown] = useState(0); // the person shown on a phone
  const [pasting, setPasting] = useState<number | null>(null);
  const savingsRef = useRef<HTMLDivElement>(null);
  const p = profile;
  const issues = check(p, now);
  const stale = staleKeys(p);
  useEffect(() => { if (mode === 'balances') savingsRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [mode]);

  const update = (next: Profile) => save(next, changedPositions(p, next)); // saves on every edit
  const setPerson = (i: number, patch: Partial<Person>) => {
    const people = [...p.people] as Profile['people'];
    people[i] = { ...people[i], ...patch };
    update({ ...p, people });
  };
  const people = phone ? [shown] : [0, 1];
  const staleNote = (k: string) => (stale.includes(k) ? `From ${ymText(p.saved[k], false)}` : undefined);

  const row = (label: string, help: ReactNode, cell: (i: number) => ReactNode, keys?: (i: number) => string) => (
    <Box sx={{ display: 'grid', gridTemplateColumns: phone ? '1fr' : '230px 1fr 1fr', gap: 2, py: 1.25, borderTop: 1, borderColor: 'divider', alignItems: 'start' }}>
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 600 }}>{label}</Typography>
        {help && <Typography variant="caption" color="text.secondary">{help}</Typography>}
      </Box>
      {people.map((i) => (
        <Box key={i} sx={mode === 'balances' && keys && stale.includes(keys(i)) ? { outline: 2, outlineColor: 'warning.main', outlineOffset: 4, borderRadius: 1 } : undefined}>{cell(i)}</Box>
      ))}
    </Box>
  );
  const section = (n: number, children: ReactNode, actions?: ReactNode, ref?: React.Ref<HTMLDivElement>) => (
    <Paper id={`sec-${n}`} ref={ref} variant="outlined" sx={{ p: 2, scrollMarginTop: 16 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
        <Typography variant="h6">{SECTIONS[n]}</Typography>{actions}
      </Stack>
      {children}
    </Paper>
  );
  const err = (k: string) => issues.errors[k];
  const needed = Object.keys(issues.needed);
  const sectionOf = (k: string): number => (k.startsWith('m.') ? 3 : k.startsWith('h.') ? 4 : /record|yearsAbroad/.test(k) ? 1 : /name|born|pay|retired|shares/.test(k) && !/sharesBought/.test(k) ? 0 : 2);
  const flagged = new Set([...needed, ...Object.keys(issues.errors)].map(sectionOf));

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: phone ? '1fr' : '180px 1fr', gap: 3, p: { xs: 2, md: 3 }, pb: 20, maxWidth: 1240, mx: 'auto' }}>
      {!phone && (
        <Box component="nav" sx={{ position: 'sticky', top: 16, alignSelf: 'start' }}>
          <Typography variant="overline">Household</Typography>
          {SECTIONS.map((s, n) => (
            <Link key={s} href={`#sec-${n}`} underline="hover" onClick={(e) => { e.preventDefault(); document.getElementById(`sec-${n}`)?.scrollIntoView({ behavior: 'smooth' }); }}
              sx={{ display: 'block', py: 0.5, color: flagged.has(n) ? 'error.main' : 'text.primary' }}>
              {flagged.has(n) ? '● ' : '✓ '}{s}
            </Link>
          ))}
        </Box>
      )}
      <Stack spacing={2} sx={{ minWidth: 0 }}>
        <Typography variant="h4">{mode === 'setup' ? 'Your household' : mode === 'balances' ? 'Update balances' : 'Household'}</Typography>
        {phone ? (
          <ToggleButtonGroup exclusive fullWidth size="small" value={shown} onChange={(_, v) => v !== null && setShown(v)} sx={{ position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.default' }}>
            {[0, 1].map((i) => <ToggleButton key={i} value={i}>{who(p, i)}</ToggleButton>)}
          </ToggleButtonGroup>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: '230px 1fr 1fr', gap: 2, px: 2, position: 'sticky', top: 0, zIndex: 2, bgcolor: 'background.default', py: 1 }}>
            <span />{[0, 1].map((i) => <Typography key={i} variant="subtitle1" sx={{ fontWeight: 700 }}>{who(p, i)}</Typography>)}
          </Box>
        )}
        {section(0, <>
          {row('First name or nickname', 'Stays in this browser', (i) => (
            <TextField size="small" fullWidth value={p.people[i].name} onChange={(e) => setPerson(i, { name: e.target.value })} error={!!err(`${i}.name`)} helperText={err(`${i}.name`)} slotProps={{ htmlInput: { 'aria-label': `Name ${i + 1}` } }} />
          ))}
          {row('Born', 'Month and year', (i) => <MonthField label="Born" value={p.people[i].born} onChange={(v) => setPerson(i, { born: v })} minYear={1926} maxYear={now.year - 18} error={err(`${i}.born`)} />)}
          {row('Career job', 'Someone already retired has no retirement date to choose', (i) => (
            <TextField select size="small" fullWidth value={p.people[i].retired ? 'retired' : 'working'} onChange={(e) => setPerson(i, { retired: e.target.value === 'retired' })}>
              <MenuItem value="working">Still working in it</MenuItem><MenuItem value="retired">Retired from it</MenuItem>
            </TextField>
          ))}
          {row('Pay before tax, per year', 'Salary and bonus. For someone retired, any part-time pay; each scenario sets how long it lasts.', (i) => (
            <NumField bare label={`${who(p, i)}'s pay`} prefix="$" value={p.people[i].pay} onChange={(v) => setPerson(i, { pay: v })} error={err(`${i}.pay`)}
              helperText={p.people[i].retired ? 'Part-time; blank if none' : undefined} />
          ))}
          {row('Employer shares', 'Year of the most recent purchase, for the capital gains exemption. The price isn\'t asked.', (i) => (
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Checkbox size="small" checked={p.people[i].shares} onChange={(e) => setPerson(i, { shares: e.target.checked, sharesBought: e.target.checked ? p.people[i].sharesBought : null })} slotProps={{ input: { 'aria-label': 'Holds employer shares' } }} />
              {p.people[i].shares
                ? <NumField label="Last bought in" value={p.people[i].sharesBought} onChange={(v) => setPerson(i, { sharesBought: v })} width={160} error={err(`${i}.sharesBought`)} />
                : <Typography variant="body2" color="text.secondary">None</Typography>}
            </Stack>
          ))}
        </>)}
        {section(1, <>
          {row('Earnings record', 'From the Statement of Contributions in My Service Canada Account', (i) => {
            const x = p.people[i], r = parseRecord(x.record, now), cpp = toyCpp65(r, x.born, now);
            return (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                <Typography variant="body2" color={r.flagged.length ? 'warning.main' : undefined}>
                  {r.years.size ? `${r.years.size} years${cpp ? ` · CPP at 65 ≈ ${money(Math.round(cpp))}/mo` : ''}${r.flagged.length ? ` · ${r.flagged.length} unread, counted as zero` : ''}` : 'Not pasted: past years count as zero'}
                </Typography>
                <Button size="small" onClick={() => setPasting(i)}>{x.record ? 'Change' : 'Paste'}</Button>
              </Stack>
            );
          })}
          {row('Years lived outside Canada since 18', 'For OAS: 40 years in Canada from 18 pay in full', (i) => (
            <NumField bare label="Years outside Canada since 18" value={p.people[i].yearsAbroad} onChange={(v) => setPerson(i, { yearsAbroad: v ?? 0 })} error={err(`${i}.yearsAbroad`)} />
          ))}
        </>)}
        {section(2, <>
          {row('RRSP or RRIF', 'Any spousal RRSP goes under its owner', (i) => <NumField bare label="RRSP or RRIF" prefix="$" value={p.people[i].rrsp} onChange={(v) => setPerson(i, { rrsp: v })} helperText={staleNote(`${i}.rrsp`)} />, (i) => `${i}.rrsp`)}
          {row('RRSP room left', `The ${now.year} deduction limit on the notice of assessment, less unused contributions and anything put in since`, (i) => (
            <RoomField bare kind="rrsp" how="text" now={now} value={p.people[i].rrspRoom} onChange={(v) => setPerson(i, { rrspRoom: v })} error={err(`${i}.rrspRoom`)} note={staleNote(`${i}.rrspRoom`)} />
          ), (i) => `${i}.rrspRoom`)}
          {row('TFSA', '', (i) => <NumField bare label="TFSA" prefix="$" value={p.people[i].tfsa} onChange={(v) => setPerson(i, { tfsa: v })} helperText={staleNote(`${i}.tfsa`)} />, (i) => `${i}.tfsa`)}
          {row('TFSA room left', `Room on January 1, ${now.year} (CRA My Account), less what's gone in this year`, (i) => (
            <RoomField bare kind="tfsa" how="text" now={now} value={p.people[i].tfsaRoom} onChange={(v) => setPerson(i, { tfsaRoom: v })} error={err(`${i}.tfsaRoom`)} note={staleNote(`${i}.tfsaRoom`)} />
          ), (i) => `${i}.tfsaRoom`)}
          {row('Non-registered, cash included', 'US holdings at their Canadian-dollar value', (i) => <NumField bare label="Non-registered" prefix="$" value={p.people[i].nonReg} onChange={(v) => setPerson(i, { nonReg: v })} helperText={staleNote(`${i}.nonReg`)} />, (i) => `${i}.nonReg`)}
          {row('Its cost base', 'Book value. Blank counts it all as gain, which overstates tax.', (i) => <NumField bare label="Cost base" prefix="$" value={p.people[i].costBase} onChange={(v) => setPerson(i, { costBase: v })} helperText={staleNote(`${i}.costBase`)} />, (i) => `${i}.costBase`)}
        </>, (
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="body2" color="text.secondary">As of {ymText(p.balanceDate)}</Typography>
            <Button size="small" variant={mode === 'balances' ? 'contained' : 'outlined'} onClick={() => save(p, positionKeys(p))}>All current</Button>
          </Stack>
        ), savingsRef)}
        {section(3, (
          <Box sx={{ pt: 1 }}>
            <ToggleButtonGroup exclusive size="small" sx={{ mb: 2 }} value={p.mortgage ? 'yes' : 'no'} onChange={(_, v) => v && update({ ...p, mortgage: v === 'yes' ? blankMortgage() : null })}>
              <ToggleButton value="no">No mortgage</ToggleButton><ToggleButton value="yes">A mortgage</ToggleButton>
            </ToggleButtonGroup>
            {p.mortgage && <MortgageFields m={p.mortgage} onChange={(m) => update({ ...p, mortgage: m })} now={now} errors={issues.errors} />}
          </Box>
        ))}
        {section(4, (() => {
          const left = toyLeftToSave(p, now);
          return (
            <Box sx={{ pt: 1, maxWidth: 520 }}>
              <NumField label="Household spending per year, while working" prefix="$" value={p.spending} onChange={(v) => update({ ...p, spending: v })}
                helperText={left == null ? 'Everything but mortgage payments. Retirement spending is set in each scenario.' : left < 0 ? `${money(-left)} a year more than pay after tax and the mortgage: check it` : `Rough check: leaves about ${money(Math.round(left / 100) * 100)} a year to save`} />
            </Box>
          );
        })())}
        {issues.notes.map((n) => <Alert key={n} severity="info">{n}</Alert>)}
      </Stack>

      <Paper square elevation={8} sx={{ position: 'fixed', left: 0, right: 0, bottom: 0, zIndex: 1200, px: 3, py: 1.5, pb: 9 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ maxWidth: 1240, mx: 'auto', alignItems: { sm: 'center' } }}>
          <Typography variant="body2" sx={{ flex: 1 }}>
            Saved in this browser as you type · balances as of {ymText(p.balanceDate)}
            {stale.length > 0 && ` · ${stale.length} from earlier, treated as current`}
            {needed.length > 0 && <><br /><Box component="span" sx={{ color: 'error.main' }}>Still needed before results: {phone ? `${needed.length} fields` : needed.map((k) => keyLabel(p, k)).join(', ')}</Box></>}
          </Typography>
          <Button variant="contained" disabled={needed.length > 0} onClick={onDone}>{mode === 'setup' ? 'See results' : 'Back to the workspace'}</Button>
        </Stack>
      </Paper>

      <Dialog open={pasting !== null} onClose={() => setPasting(null)} maxWidth="md" fullWidth fullScreen={phone}>
        <DialogTitle>{pasting !== null && `${who(p, pasting)}'s earnings record`}</DialogTitle>
        <DialogContent dividers>{pasting !== null && <EarningsRecord person={p.people[pasting]} now={now} minRows={10} onChange={(t) => setPerson(pasting, { record: t })} />}</DialogContent>
        <DialogActions><Button variant="contained" onClick={() => setPasting(null)}>Done</Button></DialogActions>
      </Dialog>
    </Box>
  );
}
