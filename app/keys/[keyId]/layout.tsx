import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ keyId: string }> }) {
  const { keyId } = await params;
  const segment = encodeURIComponent(keyId);
  return publicMetadata(`keys/${segment}`, `Creator key · ${keyId.slice(0, 20)}`, "View this creator key and its StellarSettle market.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
