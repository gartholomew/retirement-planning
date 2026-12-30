import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState } from "react";

/** Asks for the passphrase that opens a plan link. */
export function PlanLinkPassphraseForm({
  wasPassphraseWrong,
  isOpeningLink,
  onSubmit,
  dismissLabel,
  onDismiss,
}: {
  /** Whether the passphrase submitted last didn't open the link. */
  wasPassphraseWrong: boolean;
  /** Whether the link is being opened with the submitted passphrase, which can take long enough to notice. */
  isOpeningLink: boolean;
  onSubmit: (passphrase: string) => void;
  dismissLabel: string;
  onDismiss: () => void;
}) {
  const [passphrase, setPassphrase] = useState("");
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(passphrase);
      }}
    >
      <Stack spacing={2}>
        <Typography>The plan is locked with a passphrase.</Typography>
        <TextField
          label="Passphrase"
          // Lets a password manager fill it in.
          type="password"
          autoComplete="current-password"
          size="small"
          fullWidth
          value={passphrase}
          onChange={(event) => {
            setPassphrase(event.target.value);
          }}
          error={wasPassphraseWrong}
          helperText={
            wasPassphraseWrong
              ? "That passphrase doesn't open this link, or the link is incomplete."
              : "The one chosen when the plan was first shared"
          }
          slotProps={{ htmlInput: { readOnly: isOpeningLink } }}
        />
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button onClick={onDismiss}>{dismissLabel}</Button>
          <Button
            type="submit"
            variant="contained"
            disabled={passphrase === ""}
            loading={isOpeningLink}
          >
            Open
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}
