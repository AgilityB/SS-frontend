"use client";

import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

/** Copies the exact value shown beside it. */
export function CopyButton({ value, label }: { value: string; label: string }) {
  const { copy, copied } = useCopyToClipboard() as unknown as {
    copy: (value: string) => Promise<boolean>;
    copied: boolean;
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => void copy(value)}
      aria-label={`Copy ${label}`}
      data-testid={`copy-${label}`}
    >
      {copied ? "Copied" : "Copy"}
    </Button>
  );
}
