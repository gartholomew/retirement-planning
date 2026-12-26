import Button from "@mui/material/Button";
import { useState, type Ref } from "react";

/**
 * Copies the text, and says in its label whether that worked. Give it the text as its `key` too, so new text brings back
 * the original label.
 */
export function CopyButton({
  ref,
  label,
  text,
  variant,
  onCopied,
}: {
  ref?: Ref<HTMLButtonElement>;
  label: string;
  text: string;
  variant?: "contained";
  onCopied?: () => void;
}) {
  const [copyOutcomeLabel, setCopyOutcomeLabel] = useState<string | null>(null);
  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      setCopyOutcomeLabel("Couldn't copy");
      return;
    }
    setCopyOutcomeLabel("Copied");
    onCopied?.();
  };
  return (
    <Button
      ref={ref}
      variant={variant}
      disabled={text === ""}
      onClick={() => {
        void copyText();
      }}
    >
      {copyOutcomeLabel ?? label}
    </Button>
  );
}
