// PROTOTYPE, throw away. Sharing C, "Backup drawer": a backup status chip in the tab bar, always showing how long
// since the household was shared; it turns amber when it's time. It opens a side drawer (a bottom sheet on a phone)
// with the status, the passphrase the first time, the link, the QR code on request, and removing at the foot.
// A link arriving where a household exists waits in a banner above the workspace, which stays usable.
import { useState } from 'react';
import { Alert, Box, Button, Chip, Divider, Drawer, IconButton, LinearProgress, Stack, Typography, useMediaQuery } from '@mui/material';
import { compare, LinkPanel, PassphraseEntry, PassphraseSetup, refusal, statusLine, useHouseholdLink, useShareRequest, type Ctx } from './sharingParts';
import { backupText, isPrompt } from './sharing';

export function SharingC({ ctx }: { ctx: Ctx }) {
  const [open, setOpen] = useState(false);
  const link = useHouseholdLink(ctx, open);
  const phone = useMediaQuery('(max-width:700px)');
  useShareRequest(ctx, () => setOpen(true));
  const prompt = isPrompt(ctx.backup, ctx.nowMs);

  const topRight = (
    <>
      <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1 }} />
      <Button size="small" variant="outlined" onClick={() => ctx.openEntry('edit')}>Household</Button>
      {!ctx.example && (
        <Chip size="small" sx={{ ml: 1 }} onClick={() => setOpen(true)} label={backupText(ctx.backup, ctx.nowMs)}
          color={prompt ? 'warning' : 'default'} variant={prompt ? 'filled' : 'outlined'} />
      )}
      {ctx.balancesChip}
    </>
  );

  return (
    <>
      {ctx.workspace(topRight, <IncomingBanner ctx={ctx} />)}
      <Drawer anchor={phone ? 'bottom' : 'right'} open={open} onClose={() => setOpen(false)} slotProps={{ paper: { sx: { width: phone ? 'auto' : 420, maxHeight: phone ? '85vh' : undefined } } }}>
        <Stack spacing={2} sx={{ p: 2, pb: 12 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="h6">Share and back up</Typography>
            <IconButton aria-label="Close" onClick={() => setOpen(false)}>✕</IconButton>
          </Stack>
          <Alert severity={prompt ? 'warning' : 'info'} icon={false}>{statusLine(ctx.backup, ctx.nowMs)}</Alert>
          {!ctx.deviceKey ? <PassphraseSetup submit="Lock and make the link" onKey={ctx.setDeviceKey} />
            : !link ? <LinearProgress /> : <LinkPanel link={link} qr="button" onShared={() => ctx.markShared(link)} />}
          <Typography variant="caption" color="text.secondary">
            Opening the link in another browser replaces the household there, after asking. Keep the latest link: it's the backup.
          </Typography>
          <Divider />
          <Box><Button color="error" onClick={ctx.askRemove}>Remove this household from this browser</Button></Box>
        </Stack>
      </Drawer>
    </>
  );
}

function IncomingBanner({ ctx }: { ctx: Ctx }) {
  const r = ctx.incoming?.result;
  if (!r) return null;
  if (r.kind === 'damaged' || r.kind === 'newer') {
    return (
      <Alert severity="error" sx={{ borderRadius: 0 }} action={<>{r.kind === 'newer' && <Button size="small" onClick={() => location.reload()}>Reload</Button>}<Button size="small" onClick={ctx.keep}>Dismiss</Button></>}>
        {refusal(r.kind)}
      </Alert>
    );
  }
  if (r.kind !== 'ok') {
    return (
      <Alert severity="info" sx={{ borderRadius: 0 }}>
        <Typography variant="body2" sx={{ mb: 1 }}>A household link arrived, locked with a passphrase this browser doesn't hold. Enter it to see the household before choosing.</Typography>
        <PassphraseEntry wrong={r.kind === 'wrong-passphrase'} busy={ctx.busy} onSubmit={ctx.passphraseForIncoming}><Button onClick={ctx.keep}>Ignore it</Button></PassphraseEntry>
      </Alert>
    );
  }
  const c = compare(r.payload, ctx.profile, ctx.scenarios, ctx.backup, ctx.nowMs);
  return (
    <Alert severity={c.older || ctx.backup.unsharedSince != null ? 'warning' : 'info'} sx={{ borderRadius: 0 }}
      action={<Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}><Button size="small" variant="contained" onClick={ctx.replace}>Replace with the link's</Button><Button size="small" onClick={ctx.keep}>Keep this browser's</Button></Stack>}>
      A household link for {c.link.names} arrived, made {c.link.changed.replace('Link made ', '')}.
      {c.older ? " It's older than this browser's latest change." : ''} This browser's household: {c.here.changed[0].toLowerCase() + c.here.changed.slice(1)}. {c.here.note}.
    </Alert>
  );
}
