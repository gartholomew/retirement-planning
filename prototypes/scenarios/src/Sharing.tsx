// PROTOTYPE, throw away. The decided sharing design: a status chip in the tab bar (from C) opens a side panel
// (a bottom sheet on a phone) with the coloured status box, the passphrase the first time, the QR code on request, the
// link, and removing at its foot. A banner prompts for a backup, as balances do. A link arriving where a plan exists
// opens a dialog with the two plans in a table (from A).
import { useEffect, useState } from 'react';
import {
  Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Drawer, IconButton, LinearProgress, Stack, Table,
  TableBody, TableCell, TableHead, TableRow, Typography, useMediaQuery,
} from '@mui/material';
import {
  compare, LinkPanel, PassphraseEntry, PassphraseSetup, promptText, refusal, RemoveDialog, statusLines, type Ctx,
} from './sharingParts';
import { backupText, isPrompt } from './sharing';

export function Sharing({ ctx }: { ctx: Ctx }) {
  const [open, setOpen] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const phone = useMediaQuery('(max-width:700px)');
  const prompt = !ctx.example && isPrompt(ctx.backup, ctx.nowMs);
  // A fresh link each time the panel opens, once a passphrase is set.
  useEffect(() => { setLink(null); if (open && ctx.deviceKey) ctx.makeLink().then(setLink); }, [open, ctx.deviceKey]);

  const topRight = (
    <>
      <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1 }} />
      <Button size="small" variant="outlined" onClick={() => ctx.openEntry('edit')}>Edit household</Button>
      {!ctx.example && (
        <Chip size="small" sx={{ ml: 1 }} onClick={() => setOpen(true)} label={backupText(ctx.backup, ctx.changes.length, ctx.nowMs)}
          color={prompt ? 'warning' : 'default'} variant={prompt ? 'filled' : 'outlined'} />
      )}
      {ctx.balancesChip}
    </>
  );
  const banner = prompt && (
    <Alert severity="warning" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => setOpen(true)}>Share</Button>}>{promptText(ctx.backup)}</Alert>
  );

  return (
    <>
      {ctx.workspace(topRight, banner)}
      <Drawer anchor={phone ? 'bottom' : 'right'} open={open} onClose={() => setOpen(false)} slotProps={{ paper: { sx: { width: phone ? 'auto' : 420, maxHeight: phone ? '85vh' : undefined } } }}>
        <Stack spacing={2} sx={{ p: 2, pb: 12 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Share the plan</Typography>
            <IconButton aria-label="Close" onClick={() => setOpen(false)}>✕</IconButton>
          </Stack>
          <Alert severity={prompt ? 'warning' : 'info'} icon={false}>
            {statusLines(ctx.backup, ctx.changes, ctx.nowMs).map((l) => <Box key={l}>{l}</Box>)}
          </Alert>
          {!ctx.deviceKey ? <PassphraseSetup onKey={ctx.setDeviceKey} onCancel={() => setOpen(false)} />
            : !link ? <LinearProgress /> : <LinkPanel key={link} link={link} onShared={() => ctx.markShared(link)} />}
          <Divider />
          <Box><Button color="error" onClick={() => setRemoving(true)}>Remove the plan from this browser</Button></Box>
        </Stack>
      </Drawer>
      <RemoveDialog open={removing} onClose={() => setRemoving(false)} onRemove={() => { setRemoving(false); ctx.remove(); }} backup={ctx.backup} scenarioCount={ctx.scenarios.length} />
      <IncomingDialog ctx={ctx} phone={phone} />
    </>
  );
}

function IncomingDialog({ ctx, phone }: { ctx: Ctx; phone: boolean }) {
  const r = ctx.incoming?.result;
  if (!r) return null;
  let title = 'Open this plan?', body, actions;
  if (r.kind === 'damaged' || r.kind === 'newer') {
    title = "This link can't be opened";
    body = <Alert severity="error">{refusal(r.kind)}</Alert>;
    actions = <>{r.kind === 'newer' && <Button onClick={() => location.reload()}>Reload</Button>}<Button variant="contained" onClick={ctx.keep}>Close</Button></>;
  } else if (r.kind !== 'ok') {
    body = (
      <>
        <Typography variant="body2" sx={{ mb: 2 }}>This link is locked with a passphrase this browser doesn't hold. Enter it to see the plan before choosing.</Typography>
        <PassphraseEntry wrong={r.kind === 'wrong-passphrase'} busy={ctx.busy} onSubmit={ctx.passphraseForIncoming}><Button onClick={ctx.keep}>Keep this browser's</Button></PassphraseEntry>
      </>
    );
  } else {
    const c = compare(r.payload, ctx);
    const rows: [string, keyof typeof c.link][] = [['When', 'changed'], ['Who', 'names'], ['Scenarios', 'scenarios'], ['Balances', 'balances'], ['', 'note']];
    body = (
      <>
        <Typography variant="body2" sx={{ mb: 1 }}>This browser keeps one plan. Which one?</Typography>
        <Box sx={{ overflowX: 'auto' }}>
          <Table size="small">
            <TableHead><TableRow><TableCell /><TableCell>{c.link.label}</TableCell><TableCell>{c.here.label}</TableCell></TableRow></TableHead>
            <TableBody>
              {rows.map(([h, k]) => (
                <TableRow key={k}>
                  <TableCell sx={{ color: 'text.secondary' }}>{h}</TableCell>
                  <TableCell sx={{ fontWeight: k === 'note' && c.older ? 600 : undefined }}>{c.link[k]}</TableCell>
                  <TableCell sx={{ fontWeight: k === 'note' && ctx.changes.length ? 600 : undefined }}>{c.here[k]}</TableCell>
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
