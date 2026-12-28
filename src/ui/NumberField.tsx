import { NumberField as BaseNumberField } from "@base-ui/react/number-field";
import KeyboardArrowDownIcon from "@mui/icons-material/KeyboardArrowDown";
import KeyboardArrowUpIcon from "@mui/icons-material/KeyboardArrowUp";
import FormControl from "@mui/material/FormControl";
import FormHelperText from "@mui/material/FormHelperText";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import OutlinedInput from "@mui/material/OutlinedInput";
import { useId, type ReactNode } from "react";

/**
 * MUI's outlined Number Field on Base UI's NumberField, copied in from MUI's docs without its stub for server
 * rendering, which this page never does: https://mui.com/material-ui/react-number-field/#outlined-field
 *
 * It also differs from the docs by keeping the label raised while the field is blank. A blank field's value is null. It
 * formats for en-CA.
 */
export function NumberField({
  label,
  helperText,
  error,
  ...other
}: Omit<BaseNumberField.Root.Props, "locale"> & {
  label: ReactNode;
  helperText?: ReactNode;
  error?: boolean;
}) {
  const id = useId();
  return (
    <BaseNumberField.Root
      {...other}
      // The input's id, which the buttons' aria-controls name too.
      id={id}
      locale="en-CA"
      render={(props, state) => (
        <FormControl
          ref={props.ref}
          disabled={state.disabled}
          required={state.required}
          error={error}
          variant="outlined"
        >
          {props.children}
        </FormControl>
      )}
    >
      {/* Raised even while the field is blank, since a long label in the box is cut off on a phone. */}
      <InputLabel htmlFor={id} shrink>
        {label}
      </InputLabel>
      <BaseNumberField.Input
        render={(props, state) => (
          <OutlinedInput
            aria-describedby={`${id}-helper-text`}
            label={label}
            notched
            inputRef={props.ref}
            value={state.inputValue}
            onBlur={props.onBlur}
            onChange={props.onChange}
            onKeyUp={props.onKeyUp}
            onKeyDown={props.onKeyDown}
            onFocus={props.onFocus}
            slotProps={{ input: props }}
            endAdornment={
              <InputAdornment
                position="end"
                sx={{
                  flexDirection: "column",
                  maxHeight: "unset",
                  alignSelf: "stretch",
                  borderLeft: "1px solid",
                  borderColor: "divider",
                  ml: 0,
                  "& button": { py: 0, flex: 1, borderRadius: 0.5 },
                }}
              >
                <BaseNumberField.Increment
                  render={<IconButton aria-label="Increase" />}
                >
                  <KeyboardArrowUpIcon sx={{ transform: "translateY(2px)" }} />
                </BaseNumberField.Increment>
                <BaseNumberField.Decrement
                  render={<IconButton aria-label="Decrease" />}
                >
                  <KeyboardArrowDownIcon
                    sx={{ transform: "translateY(-2px)" }}
                  />
                </BaseNumberField.Decrement>
              </InputAdornment>
            }
            sx={{ pr: 0 }}
          />
        )}
      />
      <FormHelperText
        id={`${id}-helper-text`}
        sx={{ ml: 0, "&:empty": { mt: 0 } }}
      >
        {helperText}
      </FormHelperText>
    </BaseNumberField.Root>
  );
}
