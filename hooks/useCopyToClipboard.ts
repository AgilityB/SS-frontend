"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";

export interface CopyToClipboardState {
  copied: boolean;
  error: string | null;
}

export function useCopyToClipboard() {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy = useCallback(async (value: string): Promise<boolean> => {
    setError(null);
    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.clipboard ||
        typeof navigator.clipboard.writeText !== "function"
      ) {
        throw new Error("Clipboard is not available in this context");
      }
      await navigator.clipboard.writeText(value);
      setCopied(true);
      // Reset feedback after a short delay.
      window.setTimeout(() => setCopied(false), 2000);
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to copy to clipboard";
      setCopied(false);
      setError(message);
      try {
        toast.error(message);
      } catch {
        // ignore toast failures in non-DOM contexts
      }
      return false;
    }
  }, []);

  const reset = useCallback(() => {
    setCopied(false);
    setError(null);
  }, []);

  const api = {
    copy,
    copyToClipboard: copy,
    copied,
    isCopied: copied,
    error,
    reset,
  };

  const result = [copy, api] as unknown as typeof copy & typeof api & [typeof copy, typeof api];
  Object.assign(result, api);
  return result;
}

export default useCopyToClipboard;
