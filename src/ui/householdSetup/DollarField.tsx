import type { ReactNode } from "react";
import { dollarFormat } from "@/ui/dollarFormat";
import { NumberField } from "@/ui/NumberField";

/** A whole-dollar amount in the household draft, with its refusal in place of its help text. */
export function DollarField({
  label,
  value,
  onChange,
  refusalText,
  helperText,
}: {
  label: string;
  /** null while blank. */
  value: number | null;
  onChange: (value: number | null) => void;
  refusalText: string | undefined;
  helperText?: ReactNode;
}) {
  return (
    <NumberField
      label={label}
      value={value}
      onValueChange={onChange}
      format={dollarFormat}
      min={0}
      step={1_000}
      error={refusalText !== undefined}
      helperText={refusalText ?? helperText}
    />
  );
}
