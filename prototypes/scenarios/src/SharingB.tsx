// PROTOTYPE, throw away. Sharing B, "Household menu": the Household button becomes a menu (edit, update balances,
// share, remove). Sharing is a full page with the backup status beside the QR code and a size meter. Setup ends on
// that page, so the passphrase is set during setup. A banner prompts for a backup. A link arriving where a household
// exists takes over the page with the two households as cards, each with its own button.
import { useState } from 'react';
import { Alert, Box, Button, Container, Divider, LinearProgress, Menu, MenuItem, Paper, Stack, Typography } from '@mui/material';
import { compare, LinkPanel, PassphraseEntry, PassphraseSetup, promptText, refusal, statusLine, useHouseholdLink, useShareRequest, type Ctx, type Side } from './sharingParts';
import { isPrompt } from './sharing';

export function SharingB({ ctx }: { ctx: Ctx }) {
  const [page, setPage] = useState(ctx.justSetUp && !ctx.deviceKey);
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  // The status as it stood on opening: showing the QR code counts as sharing, which would change it at once.
  const [status, setStatus] = useState('');
  const show = () => { setStatus(statusLine(ctx.backup, ctx.nowMs)); setPage(true); };
  const link = useHouseholdLink(ctx, page);
  useShareRequest(ctx, () => show());
  const prompt = !ctx.example && isPrompt(ctx.backup, ctx.nowMs);
  const first = ctx.justSetUp;
  const close = () => { setPage(false); ctx.doneSetUp(); };

  if (ctx.incoming) return <IncomingPage ctx={ctx} />;
  if (page) {
    return (
      <Container maxWidth="md" sx={{ py: 3, pb: 14 }}>
        <Typography variant="h4" sx={{ mb: 1 }}>{first ? 'Lock and back up the household' : 'Share the household'}</Typography>
        <Typography color="text.secondary" sx={{ mb: 3 }}>
          {first
            ? 'Last step. The household is only in this browser until it has a link. The link moves it to a phone or a partner\'s browser, and the latest one is the backup.'
            : 'The link moves the household to a phone or a partner\'s browser, replacing what\'s there after asking. The latest link is the backup.'}
        </Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={3} sx={{ alignItems: 'flex-start' }}>
          {!first && (
            <Paper variant="outlined" sx={{ p: 2, width: { md: 260 }, flexShrink: 0 }}>
              <Typography variant="overline">Backup</Typography>
              <Typography variant="body2">{status}</Typography>
            </Paper>
          )}
          <Paper variant="outlined" sx={{ p: 2, flex: 1, minWidth: 0, width: '100%' }}>
            {!ctx.deviceKey ? <PassphraseSetup submit="Lock and make the link" onKey={ctx.setDeviceKey} />
              : !link ? <LinearProgress /> : <LinkPanel link={link} qr="shown" meter onShared={() => ctx.markShared(link)} row />}
          </Paper>
        </Stack>
        <Stack direction="row" sx={{ mt: 3, justifyContent: 'flex-end' }}>
          <Button variant="contained" onClick={close} disabled={first && !ctx.deviceKey}>{first ? 'Open the workspace' : 'Back to the workspace'}</Button>
        </Stack>
      </Container>
    );
  }

  const topRight = (
    <>
      <Divider orientation="vertical" flexItem sx={{ mx: 1, my: 1 }} />
      <Button size="small" variant="outlined" onClick={(e) => setMenu(e.currentTarget)}>Household ▾</Button>
      <Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)} onClick={() => setMenu(null)}>
        <MenuItem onClick={() => ctx.openEntry('edit')}>Edit the household</MenuItem>
        <MenuItem onClick={() => ctx.openEntry('balances')}>Update balances</MenuItem>
        {!ctx.example && <MenuItem onClick={() => show()}>Share the household{prompt ? ' •' : ''}</MenuItem>}
        {!ctx.example && <Divider />}
        {!ctx.example && <MenuItem onClick={ctx.askRemove} sx={{ color: 'error.main' }}>Remove from this browser…</MenuItem>}
      </Menu>
      {ctx.balancesChip}
    </>
  );
  const banner = prompt && (
    <Alert severity="warning" sx={{ borderRadius: 0 }} action={<Button size="small" onClick={() => show()}>Share</Button>}>{promptText(ctx.backup)}</Alert>
  );
  return <>{ctx.workspace(topRight, banner)}</>;
}

function IncomingPage({ ctx }: { ctx: Ctx }) {
  const r = ctx.incoming!.result;
  const card = (s: Side, primary: boolean, act: () => void, label: string, strong?: boolean) => (
    <Paper variant="outlined" sx={{ p: 2, flex: 1, display: 'flex', flexDirection: 'column', borderColor: primary ? 'primary.main' : undefined }}>
      <Typography variant="h6" gutterBottom>{s.label}</Typography>
      <Typography variant="body2">{s.changed}</Typography>
      <Typography variant="body2">{s.names}</Typography>
      <Typography variant="body2">{s.scenarios}</Typography>
      <Typography variant="body2">{s.balances}</Typography>
      {s.note && <Typography variant="body2" sx={{ mt: 1, mb: 2, fontWeight: strong ? 600 : undefined }} color={strong ? 'warning.main' : 'text.secondary'}>{s.note}</Typography>}
      <Button sx={{ mt: 'auto', pt: 1 }} fullWidth variant={primary ? 'contained' : 'outlined'} onClick={act}>{label}</Button>
    </Paper>
  );
  let body;
  if (r.kind === 'damaged' || r.kind === 'newer') {
    body = (
      <>
        <Alert severity="error" sx={{ mb: 2 }}>{refusal(r.kind)}</Alert>
        <Stack direction="row" spacing={1}>{r.kind === 'newer' && <Button variant="contained" onClick={() => location.reload()}>Reload</Button>}<Button onClick={ctx.keep}>Back to the workspace</Button></Stack>
      </>
    );
  } else if (r.kind !== 'ok') {
    body = (
      <>
        <Typography color="text.secondary" sx={{ mb: 2 }}>It's locked with a passphrase this browser doesn't hold. Enter it to see the household before choosing.</Typography>
        <PassphraseEntry wrong={r.kind === 'wrong-passphrase'} busy={ctx.busy} onSubmit={ctx.passphraseForIncoming}><Button onClick={ctx.keep}>Keep this browser's</Button></PassphraseEntry>
      </>
    );
  } else {
    const c = compare(r.payload, ctx.profile, ctx.scenarios, ctx.backup, ctx.nowMs);
    body = (
      <>
        <Typography color="text.secondary" sx={{ mb: 2 }}>This browser keeps one household. Which one?</Typography>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
          {card(c.link, !c.older, ctx.replace, "Use the link's household", c.older)}
          {card(c.here, c.older, ctx.keep, "Keep this browser's", ctx.backup.unsharedSince != null)}
        </Stack>
      </>
    );
  }
  return (
    <Container maxWidth="md" sx={{ py: 3, pb: 14 }}>
      <Typography variant="h4" sx={{ mb: 1 }}>A household link arrived</Typography>
      <Box>{body}</Box>
    </Container>
  );
}
