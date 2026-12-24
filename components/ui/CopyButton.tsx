"use client";

import { type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useCopyToClipboard } from "@/hooks/useCopyToClipboard";

export interface CopyButtonProps {
  value: string;
  label?: string;
  children?: ReactNode;
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost" | "link" | "destructive";
  size?: "default" | "sm" | "lg" | "icon";
  onCopy?: (value: string, ok: boolean) => void;
}

export function CopyButton({
  value,
  label = "copy",
  children,
  className,
  variant = "outline",
  size = "sm",
  onCopy,
}: CopyButtonProps) {
  const { copy, copied, error } = useCopyToClipboard() as unknown as {
    copy: (value: string) => Promise<boolean>;
    copied: boolean;
    error: string | null;
  };

  const handleClick = async () => {
    const ok = await copy(value);
    onCopy?.(value, ok);
  };

  return (
    <span className="inline-flex items-center gap-2">
      <Button
        type="button"
        variant={variant}
        size={size}
        className={className}
        onClick={handleClick}
        aria-label={`Copy ${label}`}
        data-testid={`copy-${label}`}
      >
        {children ?? (copied ? "Copied" : "Copy")}
      </Button>
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? "Copied to clipboard" : error ? error : ""}
      </span>
    </span>
  );
}

export default CopyButton;
