import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useState, type Ref } from "react";
import { CopyButton } from "@/ui/workspace/sharing/CopyButton";

/** Asks for a new plan passphrase, in plain text so a typo shows. */
export function SetPassphraseForm({
  passphraseFieldRef,
  isDerivingKey,
  onSubmit,
  onCancel,
}: {
  passphraseFieldRef: Ref<HTMLInputElement>;
  /** Whether the key is being derived from the submitted passphrase, which can take long enough to notice. */
  isDerivingKey: boolean;
  onSubmit: (passphrase: string) => void;
  onCancel: () => void;
}) {
  const [passphrase, setPassphrase] = useState("");
  const [hasTriedToSubmit, setHasTriedToSubmit] = useState(false);
  // An emoji is one character, though its length in JavaScript is 2.
  const characterCount = Array.from(passphrase).length;
  const isPassphraseTooShort = characterCount < minimumPassphraseLength;
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        setHasTriedToSubmit(true);
        if (!isPassphraseTooShort) onSubmit(passphrase);
      }}
    >
      <Stack spacing={2}>
        <Typography variant="body2" color="textSecondary">
          This passphrase will be needed to open the plan on another device.
          Save it in a password manager.
        </Typography>
        <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
          <TextField
            inputRef={passphraseFieldRef}
            label="Passphrase"
            size="small"
            fullWidth
            value={passphrase}
            onChange={(event) => {
              setPassphrase(event.target.value);
            }}
            error={
              isPassphraseTooShort && (hasTriedToSubmit || passphrase !== "")
            }
            helperText={`At least ${String(minimumPassphraseLength)} characters (${String(characterCount)} so far)`}
            autoComplete="off"
            slotProps={{
              htmlInput: {
                // The passphrase on screen stays the one being set.
                readOnly: isDerivingKey,
                // Some browsers send the text of a spell-checked field to a server.
                spellCheck: false,
                // A phone would otherwise change the passphrase as it's typed.
                autoCapitalize: "none",
                autoCorrect: "off",
              },
            }}
          />
          <CopyButton key={passphrase} label="Copy" text={passphrase} />
        </Stack>
        <Stack direction="row" spacing={1} sx={{ justifyContent: "flex-end" }}>
          <Button disabled={isDerivingKey} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" loading={isDerivingKey}>
            Set passphrase
          </Button>
        </Stack>
      </Stack>
    </form>
  );
}

const minimumPassphraseLength = 12;
