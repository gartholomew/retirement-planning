// PROTOTYPE, throw away. Pieces every sharing variant reuses: what main hands each variant (Ctx): the passphrase fields, the QR code and link,
// the passphrase asked when a link arrives, refusals, the comparison behind replace-or-keep, and removing.
import { useEffect, useState, type ReactNode } from 'react';
import {
  Alert, Box, Button, Checkbox, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, LinearProgress, Paper, Stack, TextField, Typography,
} from '@mui/material';
import qrcode from 'qrcode-generator';
import { ago, day, deriveKey, QR_LIMIT, when, type Backup, type Key, type Opened, type Payload } from './sharing';
import { who, ymText, type Profile, type YM } from './profileModel';
import type { Scenario } from './toyEngine';

const nf = new Intl.NumberFormat('en-CA');

export type Incoming = { link: string; result: Opened };
/** Everything main hands a sharing variant. */
export type Ctx = {
  profile: Profile; scenarios: Scenario[]; backup: Backup; nowMs: number; now: YM; example: boolean;
  deviceKey: Key | null; setDeviceKey: (k: Key) => void;
  makeLink: () => Promise<string>; markShared: (link: string) => void;
  incoming: Incoming | null; busy: boolean; passphraseForIncoming: (p: string) => void; replace: () => void; keep: () => void;
  askRemove: () => void; shareRequest: number; openEntry: (m: 'edit' | 'balances') => void; balancesChip: ReactNode;
  justSetUp: boolean; doneSetUp: () => void;
  workspace: (topRight: ReactNode, banners?: ReactNode) => ReactNode;
};

/** A fresh link for the household while `open`, once a key exists. */
export function useHouseholdLink(ctx: Ctx, open: boolean) {
  const [link, setLink] = useState<string | null>(null);
  useEffect(() => { setLink(null); if (open && ctx.deviceKey) ctx.makeLink().then(setLink); }, [open, ctx.deviceKey]);
  return link;
}
/** Open the share surface when main asks (from the remove dialog's "Share first"). */
export function useShareRequest(ctx: Ctx, open: () => void) {
  useEffect(() => { if (ctx.shareRequest) open(); }, [ctx.shareRequest]);
}

export const promptText = (b: Backup) =>
  b.sharedAt == null
    ? 'This household is only in this browser. Share it to make a link: the latest link is the backup.'
    : `Changes since ${day(b.unsharedSince!)} aren't in any link yet. The latest link is the only backup.`;
export const statusLine = (b: Backup, now: number) =>
  b.sharedAt == null
    ? 'Not shared yet. Until it is, the household is only in this browser.'
    : `Last shared ${ago(now - b.sharedAt)} (${day(b.sharedAt)}). ${b.unsharedSince != null ? `Changed since, first on ${day(b.unsharedSince)}.` : 'Nothing has changed since.'}`;

export function QrCode({ link, size = 240 }: { link: string; size?: number }) {
  const qr = qrcode(0, 'L');
  qr.addData(link, 'Byte');
  qr.make();
  return <Box sx={{ width: size, height: size, bgcolor: '#fff', p: 0, '& svg': { display: 'block' } }} dangerouslySetInnerHTML={{ __html: qr.createSvgTag({ cellSize: 1, margin: 4, scalable: true }) }} />;
}

/**
 * The link with Copy and Send, and its QR code: shown at once, or behind a button. Copying, sending or showing the
 * QR code counts as sharing.
 */
export function LinkPanel({ link, qr, meter, onShared, row }: { link: string; qr: 'shown' | 'button'; meter?: boolean; onShared: () => void; row?: boolean }) {
  const [copied, setCopied] = useState(false);
  const [showQr, setShowQr] = useState(qr === 'shown');
  const fits = link.length <= QR_LIMIT;
  useEffect(() => { if (qr === 'shown' && fits) onShared(); }, [link]); // a QR code on screen counts as shared
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); } catch { /* sandboxed frame: the text stays selectable */ }
    setCopied(true); onShared();
  };
  const qrBox = fits ? (showQr ? <QrCode link={link} /> : (
    <Button variant="outlined" onClick={() => { setShowQr(true); onShared(); }}>Show QR code</Button>
  )) : (
    <Alert severity="info" sx={{ maxWidth: 360 }}>
      Too long for a QR code: {nf.format(link.length)} characters, and a QR code holds about {nf.format(QR_LIMIT)}. Copy the link and send it by chat instead.
      Deleting saved scenarios we no longer need makes it shorter.
    </Alert>
  );
  return (
    <Stack direction={row ? { xs: 'column', md: 'row' } : 'column'} spacing={2} sx={{ alignItems: row ? { md: 'flex-start' } : 'stretch' }}>
      <Stack spacing={1} sx={{ alignItems: 'center' }}>
        {qrBox}
        {showQr && fits && <Typography variant="caption" color="text.secondary">Scan with the phone's camera</Typography>}
      </Stack>
      <Stack spacing={1} sx={{ flex: 1, minWidth: 0 }}>
        <TextField
          size="small" label="Household link" value={link} slotProps={{ input: { readOnly: true, sx: { fontFamily: 'monospace', fontSize: 12 } } }}
          onFocus={(e) => e.target.select()} multiline maxRows={3}
        />
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={copy}>{copied ? 'Copied' : 'Copy link'}</Button>
          {'share' in navigator && <Button variant="outlined" onClick={() => navigator.share({ url: link }).then(onShared, () => {})}>Send…</Button>}
        </Stack>
        {meter && (
          <Box>
            <LinearProgress variant="determinate" value={Math.min(100, (link.length / QR_LIMIT) * 100)} color={fits ? 'primary' : 'warning'} />
            <Typography variant="caption" color="text.secondary">{nf.format(link.length)} of about {nf.format(QR_LIMIT)} characters a QR code holds</Typography>
          </Box>
        )}
      </Stack>
    </Stack>
  );
}

/** Setting the household passphrase: typed twice, at least 12 characters. Short is marked as typed; a mismatch once the second entry is left or the button pressed. */
export function PassphraseSetup({ onKey, submit }: { onKey: (k: Key) => void; submit: string }) {
  const [a, setA] = useState(''), [b, setB] = useState('');
  const [show, setShow] = useState(false), [left, setLeft] = useState(false), [tried, setTried] = useState(false), [busy, setBusy] = useState(false);
  const short = a.length > 0 && a.length < 12;
  const mismatch = (left || tried) && b !== a;
  const go = async () => {
    setTried(true);
    if (a.length < 12 || a !== b) return;
    setBusy(true); onKey(await deriveKey(a)); setBusy(false);
  };
  return (
    <Stack spacing={2} sx={{ maxWidth: 420 }}>
      <Typography variant="body2" color="text.secondary">
        Links are locked with a passphrase we choose once. A new device asks for it the first time it opens a link. The planner can't show, recover or change it, so keep it in a password manager.
      </Typography>
      <TextField
        size="small" label="Household passphrase" type={show ? 'text' : 'password'} value={a} onChange={(e) => setA(e.target.value)} autoComplete="new-password"
        error={short || (tried && a.length < 12)} helperText={`At least 12 characters${a ? ` (${a.length} so far)` : ''}`}
      />
      <TextField
        size="small" label="Type it again" type={show ? 'text' : 'password'} value={b} onChange={(e) => setB(e.target.value)} onBlur={() => setLeft(true)} autoComplete="new-password"
        error={mismatch} helperText={mismatch ? "Doesn't match" : ' '}
      />
      <FormControlLabel control={<Checkbox size="small" checked={show} onChange={(e) => setShow(e.target.checked)} />} label="Show passphrase" />
      <Box><Button variant="contained" onClick={go} disabled={busy}>{busy ? 'Locking…' : submit}</Button></Box>
    </Stack>
  );
}

/** The passphrase a link asks for on a browser whose key doesn't open it. */
export function PassphraseEntry({ wrong, onSubmit, busy, children }: { wrong: boolean; onSubmit: (p: string) => void; busy: boolean; children?: ReactNode }) {
  const [p, setP] = useState('');
  return (
    <Stack spacing={2} component="form" onSubmit={(e) => { e.preventDefault(); if (p) onSubmit(p); }} sx={{ maxWidth: 420 }}>
      <TextField
        size="small" label="Household passphrase" type="password" value={p} onChange={(e) => setP(e.target.value)} autoFocus autoComplete="current-password"
        error={wrong} helperText={wrong ? "That passphrase doesn't open this link, or the link is incomplete." : 'The one chosen when the household was first shared'}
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
    ? 'This link comes from a newer version of the planner. Reload the page to update it, and the link opens.'
    : 'This link is incomplete or damaged. Copy it again in full, or ask for a new one.';

/** The full-page screens for a link that arrives where no household exists yet. */
export function NoHouseholdLink({ result, busy, onPassphrase, onCancel }: { result: Opened; busy: boolean; onPassphrase: (p: string) => void; onCancel: () => void }) {
  return (
    <Box sx={{ minHeight: '80vh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper variant="outlined" sx={{ p: 4, maxWidth: 520 }}>
        <Typography variant="h4" gutterBottom>Open the household link</Typography>
        {result.kind === 'damaged' || result.kind === 'newer' ? (
          <>
            <Alert severity="error" sx={{ mb: 2 }}>{refusal(result.kind)}</Alert>
            <Stack direction="row" spacing={1}>
              {result.kind === 'newer' && <Button variant="contained" onClick={() => location.reload()}>Reload</Button>}
              <Button onClick={onCancel}>Back to the start</Button>
            </Stack>
          </>
        ) : (
          <>
            <Typography color="text.secondary" sx={{ mb: 3 }}>This link holds a household, locked with its passphrase. Once it's open, the household stays in this browser.</Typography>
            <PassphraseEntry wrong={result.kind === 'wrong-passphrase'} busy={busy} onSubmit={onPassphrase}><Button onClick={onCancel}>Not now</Button></PassphraseEntry>
          </>
        )}
      </Paper>
    </Box>
  );
}

export type Side = { label: string; changed: string; names: string; scenarios: string; balances: string; note?: string };
/** The two households side by side for replace-or-keep. */
export function compare(link: Payload, profile: Profile, scenarios: Scenario[], backup: Backup, now: number): { link: Side; here: Side; older: boolean } {
  const names = (p: Profile) => `${who(p, 0)} and ${who(p, 1)}`;
  const older = backup.changedAt != null && link.madeAt < backup.changedAt;
  return {
    older,
    link: {
      label: "The link's household", changed: `Link made ${when(link.madeAt)} (${ago(now - link.madeAt)})`, names: names(link.profile),
      scenarios: `${link.scenarios.length} saved scenarios`, balances: `Balances updated ${ymText(link.profile.balanceDate, false)}`,
      note: older ? "Older than this browser's latest change" : undefined,
    },
    here: {
      label: "This browser's household", changed: backup.changedAt ? `Last changed ${when(backup.changedAt)} (${ago(now - backup.changedAt)})` : 'Not changed since it was set up',
      names: names(profile), scenarios: `${scenarios.length} saved scenarios`, balances: `Balances updated ${ymText(profile.balanceDate, false)}`,
      note: backup.unsharedSince != null ? `Has changes not shared yet, since ${when(backup.unsharedSince)}` : 'Everything here is in a link already',
    },
  };
}

export function RemoveDialog({ open, onClose, onRemove, onShareFirst, backup, scenarioCount }: {
  open: boolean; onClose: () => void; onRemove: () => void; onShareFirst: () => void; backup: Backup; scenarioCount: number;
}) {
  const unshared = backup.sharedAt == null || backup.unsharedSince != null;
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs">
      <DialogTitle>Remove the household from this browser?</DialogTitle>
      <DialogContent>
        <Typography variant="body2" sx={{ mb: 2 }}>
          This deletes everything entered in this browser: the household and its {scenarioCount} saved scenarios. Other devices and links already sent aren't affected.
        </Typography>
        {unshared && (
          <Alert severity="warning">
            {backup.sharedAt == null ? "This household has never been shared, so it's lost for good." : `Changes since ${day(backup.unsharedSince!)} aren't in any link, so they're lost for good.`}
          </Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        {unshared && <Button onClick={onShareFirst}>Share first</Button>}
        <Button color="error" variant={unshared ? 'outlined' : 'contained'} onClick={onRemove}>Remove</Button>
      </DialogActions>
    </Dialog>
  );
}
