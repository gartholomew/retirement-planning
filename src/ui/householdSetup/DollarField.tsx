import type { ReactNode, Ref } from "react";
import { dollarFormat } from "@/ui/dollarFormat";
import { NumberField } from "@/ui/NumberField";

/** A whole-dollar amount in the household draft, with its refusal in place of its help text. */
export function DollarField({
  label,
  value,
  onChange,
  refusal,
  helperText,
  inputRef,
}: {
  label: string;
  /** null while blank. */
  value: number | null;
  onChange: (value: number | null) => void;
  refusal?: string | undefined;
  helperText?: ReactNode;
  /** Focusing it focuses the field. */
  inputRef?: Ref<HTMLInputElement>;
}) {
  return (
    <NumberField
      label={label}
      value={value}
      onValueChange={onChange}
      format={dollarFormat}
      min={0}
      step={1_000}
      error={refusal !== undefined}
      helperText={refusal ?? helperText}
      inputRef={inputRef}
    />
  );
}
