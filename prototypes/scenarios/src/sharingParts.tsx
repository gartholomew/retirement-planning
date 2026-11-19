// PROTOTYPE, throw away. Pieces of the decided sharing design: what main hands it (Ctx), the passphrase field, the QR
// code and link, the passphrase asked when a link arrives, refusals, the comparison behind replace-or-keep, removing.
import { useState, type ReactNode } from 'react';
import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, TextField, Typography,
} from '@mui/material';
import qrcode from 'qrcode-generator';
import { ago, day, deriveKey, QR_LIMIT, when, type Backup, type Key, type Opened, type Payload } from './sharing';
import { who, ymText, type Profile, type YM } from './profileModel';
import type { Scenario } from './toyEngine';

const nf = new Intl.NumberFormat('en-CA');

export type Incoming = { link: string; result: Opened };
/** Everything main hands the sharing design. */
export type Ctx = {
  profile: Profile; scenarios: Scenario[]; backup: Backup; changes: string[]; nowMs: number; now: YM; example: boolean;
  deviceKey: Key | null; setDeviceKey: (k: Key) => void;
  makeLink: () => Promise<string>; markShared: (link: string) => void;
  incoming: Incoming | null; busy: boolean; passphraseForIncoming: (p: string) => void; replace: () => void; keep: () => void;
  remove: () => void; openEntry: (m: 'edit' | 'balances') => void; balancesChip: ReactNode;
  workspace: (topRight: ReactNode, banners?: ReactNode) => ReactNode;
};

const copyText = async (text: string) => { try { await navigator.clipboard.writeText(text); } catch { /* sandboxed frame: the text stays selectable */ } };

export const promptText = (b: Backup) =>
  b.sharedAt == null ? 'The plan is only in this browser. Share it to make a backup.' : `Changes since ${day(b.unsharedSince!)} aren't backed up yet.`;
export const statusLines = (b: Backup, changes: string[], now: number) =>
  b.sharedAt == null ? ['Not shared yet.'] : [
    `Last shared: ${ago(now - b.sharedAt)} (${day(b.sharedAt)}).`,
    b.unsharedSince != null ? `First change since last share: ${ago(now - b.unsharedSince)} (${day(b.unsharedSince)}).` : 'No changes since.',
    ...(changes.length ? [`Changed since: ${changes.join(', ')}.`] : []),
  ];

export function QrCode({ link, size = 300 }: { link: string; size?: number }) {
  const qr = qrcode(0, 'L');
  qr.addData(link, 'Byte');
  qr.make();
  return <Box sx={{ width: size, maxWidth: '100%', aspectRatio: '1', bgcolor: '#fff', '& svg': { display: 'block' } }} dangerouslySetInnerHTML={{ __html: qr.createSvgTag({ cellSize: 1, margin: 4, scalable: true }) }} />;
}

/** The QR code on request, and the link with Copy and Send. Showing the QR code, copying or sending counts as sharing. */
export function LinkPanel({ link, onShared }: { link: string; onShared: () => void }) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(false);
  const fits = link.length <= QR_LIMIT;
  return (
    <Stack spacing={2}>
      <Stack sx={{ alignItems: 'center' }}>
        {!fits ? (
          <Alert severity="info">
            Too long for a QR code: {nf.format(link.length)} characters, and a QR code holds about {nf.format(QR_LIMIT)}. Copy the link and send it by chat instead.
            Deleting saved scenarios we no longer need makes it shorter.
          </Alert>
        ) : showQr ? <QrCode link={link} /> : <Button variant="outlined" onClick={() => { setShowQr(true); onShared(); }}>Show QR code</Button>}
      </Stack>
      <TextField
        size="small" label="Plan link" value={link} multiline maxRows={3} onFocus={(e) => e.target.select()}
        slotProps={{ input: { readOnly: true, sx: { fontFamily: 'monospace', fontSize: 12 } } }}
      />
      <Stack direction="row" spacing={1}>
        <Button variant="contained" onClick={() => { copyText(link); setCopied(true); onShared(); }}>{copied ? 'Copied' : 'Copy link'}</Button>
        {'share' in navigator && <Button variant="outlined" onClick={() => navigator.share({ url: link }).then(onShared, () => {})}>Send…</Button>}
      </Stack>
    </Stack>
  );
}

/** Setting the plan passphrase: one field in plain text, so a typo shows, with Copy for the password manager. At least 12 characters. */
export function PassphraseSetup({ onKey, onCancel }: { onKey: (k: Key) => void; onCancel: () => void }) {
  const [p, setP] = useState(''), [tried, setTried] = useState(false), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false);
  const short = p.length < 12 && (p.length > 0 || tried);
  const go = async () => {
    setTried(true);
    if (p.length < 12) return;
    setBusy(true); onKey(await deriveKey(p)); setBusy(false);
  };
  return (
    <Stack spacing={2}>
      <Typography variant="body2" color="text.secondary">
        Links are locked with a passphrase. New devices ask for it the first time they open a link. Keep it in a password manager.
      </Typography>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'flex-start' }}>
        <TextField
          size="small" fullWidth label="Passphrase" value={p} onChange={(e) => { setP(e.target.value); setCopied(false); }} autoComplete="off" spellCheck={false}
          error={short} helperText={`At least 12 characters${p ? ` (${p.length} so far)` : ''}`}
        />
        <Button onClick={() => { copyText(p); setCopied(true); }} disabled={!p} sx={{ mt: 0.25 }}>{copied ? 'Copied' : 'Copy'}</Button>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="contained" onClick={go} disabled={busy}>{busy ? 'Setting…' : 'Set passphrase'}</Button>
      </Stack>
    </Stack>
  );
}

/** The passphrase a link asks for on a browser whose key doesn't open it. */
export function PassphraseEntry({ wrong, onSubmit, busy, children }: { wrong: boolean; onSubmit: (p: string) => void; busy: boolean; children?: ReactNode }) {
  const [p, setP] = useState('');
  return (
    <Stack spacing={2} component="form" onSubmit={(e) => { e.preventDefault(); if (p) onSubmit(p); }} sx={{ maxWidth: 420 }}>
      <TextField
        size="small" label="Passphrase" type="password" value={p} onChange={(e) => setP(e.target.value)} autoFocus autoComplete="current-password"
        error={wrong} helperText={wrong ? "That passphrase doesn't open this link, or the link is incomplete." : 'The one chosen when the plan was first shared'}
      />
      <Stack direction="row" spacing={1}>
        <Button type="submit" variant="contained" disabled={busy || !p}>{busy ? 'Opening…' : 'Open'}</Button>
        {children}
      </Stack>
    </Stack>
  );
}

export const refusal = (kind: 'damaged' | 'newer') =>
  kind === 'newer'
    ? 'This link was made with a newer version of the planner. Reload this page to get the new version.'
    : 'This link is incomplete or damaged. Copy it again in full, or ask for a new one.';

/** The full-page screens for a link that arrives where no plan exists yet. */
export function NoPlanLink({ result, busy, onPassphrase, onCancel }: { result: Opened; busy: boolean; onPassphrase: (p: string) => void; onCancel: () => void }) {
  const refused = result.kind === 'damaged' || result.kind === 'newer';
  return (
    <Box sx={{ minHeight: '80vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper variant="outlined" sx={{ p: 4, maxWidth: 520 }}>
        <Typography variant="h4" gutterBottom>Open a shared plan</Typography>
        {refused ? (
          <>
            <Alert severity="error" sx={{ mb: 2 }}>{refusal(result.kind as 'damaged' | 'newer')}</Alert>
            <Stack direction="row" spacing={1}>
              {result.kind === 'newer' && <Button variant="contained" onClick={() => location.reload()}>Reload</Button>}
              <Button onClick={onCancel}>Back to the start</Button>
            </Stack>
          </>
        ) : (
          <>
            <Typography color="text.secondary" sx={{ mb: 3 }}>This link holds a plan, locked with its passphrase.</Typography>
            <PassphraseEntry wrong={result.kind === 'wrong-passphrase'} busy={busy} onSubmit={onPassphrase}><Button onClick={onCancel}>Not now</Button></PassphraseEntry>
          </>
        )}
      </Paper>
    </Box>
  );
}

export type Side = { label: string; changed: string; names: string; scenarios: string; balances: string; note?: string };
/** The two plans side by side for replace-or-keep. */
export function compare(link: Payload, ctx: Ctx): { link: Side; here: Side; older: boolean } {
  const { profile, scenarios, backup, changes, nowMs } = ctx;
  const names = (p: Profile) => `${who(p, 0)} and ${who(p, 1)}`;
  const older = backup.changedAt != null && link.madeAt < backup.changedAt;
  const n = changes.length;
  return {
    older,
    link: {
      label: "The link's plan", changed: `Link made ${when(link.madeAt)} (${ago(nowMs - link.madeAt)})`, names: names(link.profile),
      scenarios: `${link.scenarios.length} saved scenarios`, balances: `Balances updated ${ymText(link.profile.balanceDate, false)}`,
      note: older ? "Older than this browser's latest change" : undefined,
    },
    here: {
      label: "This browser's plan", changed: backup.changedAt ? `Last changed ${when(backup.changedAt)} (${ago(nowMs - backup.changedAt)})` : 'Not changed since it was set up',
      names: names(profile), scenarios: `${scenarios.length} saved scenarios`, balances: `Balances updated ${ymText(profile.balanceDate, false)}`,
      note: backup.sharedAt == null ? 'Never shared' : n ? `${n} change${n > 1 ? 's' : ''} not shared yet` : 'Everything here is in a link already',
    },
  };
}

export function RemoveDialog({ open, onClose, onRemove, backup, scenarioCount }: {
  open: boolean; onClose: () => void; onRemove: () => void; backup: Backup; scenarioCount: number;
}) {
  const unshared = backup.sharedAt == null || backup.unsharedSince != null;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs">
      <DialogTitle>Remove the plan from this browser?</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          This deletes the household and its {scenarioCount} saved scenarios from this browser. Other devices, and links already sent, keep theirs.
        </Typography>
        {unshared && (
          <Alert severity="warning">
            {backup.sharedAt == null ? "The plan has never been shared, so it'll be lost." : `Changes since ${day(backup.unsharedSince!)} aren't in any link, so they'll be lost.`}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        {unshared && <Button onClick={onClose}>Share first</Button>}
        <Button color="error" variant={unshared ? 'outlined' : 'contained'} onClick={onRemove}>Remove</Button>
      </DialogActions>
    </Dialog>
  );
}
