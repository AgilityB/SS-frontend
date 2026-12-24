"use client";

import { lazy, Suspense, type ComponentProps } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const QrCode = lazy(() => import("react-qr-code"));
type Props = ComponentProps<typeof QrCode>;

export function LazyQrCode(props: Props) {
  const size = props.size ?? 256;
  const fallback = (
    <div role="status" aria-busy="true" style={{ width: size, height: size }}>
      <span className="sr-only">Loading QR code</span>
      <Skeleton className="h-full w-full" aria-hidden="true" />
    </div>
  );
  return <Suspense fallback={fallback}><QrCode {...props} /></Suspense>;
}
