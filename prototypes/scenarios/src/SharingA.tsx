// PROTOTYPE, throw away. Sharing A, "Share dialog": a Share button in the tab bar opens a dialog with the QR code
// and the link side by side; the passphrase is set there the first time. A banner (and a dot on Share) prompts for a
// backup. A link arriving where a household exists opens a dialog with the two households in a table. Removing
// lives at the foot of the Household screen (main renders it there).
import { useState } from 'react';
import {
  Alert, Badge, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, LinearProgress, Stack, Table, TableBody, TableCell,
  TableHead, TableRow, Typography, useMediaQuery,
} from '@mui/material';
import { compare, LinkPanel, PassphraseEntry, PassphraseSetup, promptText, refusal, statusLine, useHouseholdLink, useShareRequest, type Ctx } from './sharingParts';
import { isPrompt } from './sharing';

export function SharingA({ ctx }: { ctx: Ctx }) {
  const [open, setOpen] = useState(false);
  // The status as it stood on opening: showing the QR code counts as sharing, which would change it at once.
  const [status, setStatus] = useState('');
  const show = () => { setStatus(statusLine(ctx.backup, ctx.nowMs)); setOpen(true); };
  const link = useHouseholdLink(ctx, open);
  const phone = useMediaQuery('(max-width:700px)');
  useShareRequest(ctx, () => show());
  const prompt = !ctx.example && isPrompt(ctx.backup, ctx.nowMs);

  const topRight = (
    <>
      <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1 }} />
      <Button size="small" variant="outlined" onClick={() => ctx.openEntry('edit')}>Household</Button>
      {!ctx.example && (
        <Badge color="warning" variant="dot" invisible={!prompt} sx={{ ml: 1 }}>
          <Button size="small" variant="outlined" onClick={() => show()}>Share</Button>
        </Badge>
      )}
      {ctx.balancesChip}
    </>
  );
  const banner = prompt && (
    <Alert severity="warning" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => show()}>Share</Button>}>{promptText(ctx.backup)}</Alert>
  );

  return (
    <>
      {ctx.workspace(topRight, banner)}
      <Dialog open={open} onClose={() => setOpen(false)} fullScreen={phone} maxWidth="md" fullWidth>
        <DialogTitle>Share the household</DialogTitle>
        <DialogContent>
          {!ctx.deviceKey ? (
            <PassphraseSetup submit="Lock and make the link" onKey={ctx.setDeviceKey} />
          ) : !link ? <LinearProgress /> : (
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">{status}</Typography>
              <LinkPanel link={link} qr="shown" onShared={() => ctx.markShared(link)} row />
              <Typography variant="caption" color="text.secondary">
                Opening the link in another browser replaces the household there, after asking. Keep the latest link: it's the backup.
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions><Button onClick={() => setOpen(false)}>Done</Button></DialogActions>
      </Dialog>
      <IncomingDialog ctx={ctx} phone={phone} />
    </>
  );
}

function IncomingDialog({ ctx, phone }: { ctx: Ctx; phone: boolean }) {
  const r = ctx.incoming?.result;
  if (!r) return null;
  let title = 'Open this household link?', body, actions;
  if (r.kind === 'damaged' || r.kind === 'newer') {
    title = "This link can't be opened";
    body = <Alert severity="error">{refusal(r.kind)}</Alert>;
    actions = <>{r.kind === 'newer' && <Button onClick={() => location.reload()}>Reload</Button>}<Button variant="contained" onClick={ctx.keep}>Close</Button></>;
  } else if (r.kind !== 'ok') {
    body = (
      <>
        <Typography variant="body2" sx={{ mb: 2 }}>This link is locked with a passphrase this browser doesn't hold. Enter it to see the household before choosing.</Typography>
        <PassphraseEntry wrong={r.kind === 'wrong-passphrase'} busy={ctx.busy} onSubmit={ctx.passphraseForIncoming}><Button onClick={ctx.keep}>Keep this browser's</Button></PassphraseEntry>
      </>
    );
  } else {
    const c = compare(r.payload, ctx.profile, ctx.scenarios, ctx.backup, ctx.nowMs);
    const rows: [string, keyof typeof c.link][] = [['When', 'changed'], ['Who', 'names'], ['Scenarios', 'scenarios'], ['Balances', 'balances'], ['', 'note']];
    body = (
      <>
        <Typography variant="body2" sx={{ mb: 1 }}>Choose which household this browser keeps. The other one isn't kept here.</Typography>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead><TableRow><TableCell /><TableCell>{c.link.label}</TableCell><TableCell>{c.here.label}</TableCell></TableRow></TableHead>
            <TableBody>
              {rows.map(([h, k]) => (
                <TableRow key={k}>
                  <TableCell sx={{ color: 'text.secondary' }}>{h}</TableCell>
                  <TableCell sx={{ fontWeight: k === 'note' && c.older ? 600 : undefined }}>{c.link[k]}</TableCell>
                  <TableCell sx={{ fontWeight: k === 'note' && ctx.backup.unsharedSince != null ? 600 : undefined }}>{c.here[k]}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </>
    );
    actions = <><Button onClick={ctx.keep}>Keep this browser's</Button><Button variant="contained" onClick={ctx.replace}>Replace with the link's</Button></>;
  }
  return (
    <Dialog open onClose={ctx.keep} fullScreen={phone} maxWidth="md" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{body}</DialogContent>
      {actions && <DialogActions>{actions}</DialogActions>}
    </Dialog>
  );
}
