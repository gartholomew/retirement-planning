// PROTOTYPE, throw away. A stand-in household profile form, only for judging type and colour on inputs.
// Its fields are not the v1 profile; that comes from "Entering the household profile".
import {
  Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, FormControlLabel, InputAdornment, MenuItem, Stack,
  Switch, TextField, Typography, useMediaQuery,
} from '@mui/material';

const dollars = { input: { startAdornment: <InputAdornment position="start">$</InputAdornment> } };

function Person({ name, born, salary, rrsp, tfsa, error }: { name: string; born: number; salary: number; rrsp: number; tfsa: number; error?: boolean }) {
  return (
    <Stack spacing={2} sx={{ flex: 1, minWidth: 0 }}>
      <Typography variant="h6">{name}</Typography>
      <TextField label="Name" defaultValue={name} size="small" />
      <TextField label="Year of birth" defaultValue={born} size="small" />
      <TextField label="Salary" defaultValue={salary.toLocaleString('en-CA')} size="small" slotProps={dollars} helperText="Before tax, this year" />
      <TextField label="RRSP balance" defaultValue={rrsp.toLocaleString('en-CA')} size="small" slotProps={dollars} />
      <TextField
        label="TFSA balance" defaultValue={error ? '61,000.5.0' : tfsa.toLocaleString('en-CA')} size="small" slotProps={dollars}
        error={error} helperText={error ? 'Enter an amount in dollars, like 61,000' : undefined}
      />
      <TextField label="Years in Canada since 18" defaultValue={error ? 15 : 22} size="small" />
    </Stack>
  );
}

export function ProfileFormSample({ open, onClose }: { open: boolean; onClose: () => void }) {
  const phone = useMediaQuery('(max-width:600px)');
  return (
    <Dialog open={open} onClose={onClose} fullScreen={phone} maxWidth="md" fullWidth>
      <DialogTitle>Household</DialogTitle>
      <DialogContent dividers>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
          <Person name="Alex" born={1985} salary={98_000} rrsp={145_000} tfsa={68_000} />
          <Person name="Sam" born={1987} salary={84_000} rrsp={98_000} tfsa={61_000} error />
        </Stack>
        <Divider sx={{ my: 3 }} />
        <Stack spacing={2}>
          <Typography variant="h6">Mortgage</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Balance" defaultValue="412,000" size="small" slotProps={dollars} fullWidth />
            <TextField label="Rate" defaultValue="4.19" size="small" fullWidth slotProps={{ input: { endAdornment: <InputAdornment position="end">%</InputAdornment> } }} />
            <TextField label="Payment frequency" defaultValue="biweekly" size="small" select fullWidth>
              <MenuItem value="monthly">Monthly</MenuItem><MenuItem value="biweekly">Biweekly</MenuItem><MenuItem value="weekly">Weekly</MenuItem>
            </TextField>
          </Stack>
          <TextField
            label="Sam's earnings record" multiline minRows={3} size="small"
            defaultValue={'2009  18,450\n2010  31,200\n2011  38,900'} helperText="Paste from the Statement of Contributions in My Service Canada Account"
          />
          <FormControlLabel control={<Switch defaultChecked />} label="Alex holds employer shares" />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="contained" onClick={onClose}>Save household</Button>
      </DialogActions>
    </Dialog>
  );
}
