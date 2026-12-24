import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ address: string }> }) {
  const { address } = await params;
  const segment = encodeURIComponent(address);
  return publicMetadata(`underwriters/${segment}`, `Underwriter profile · ${address.slice(0, 20)}`, "View information about this StellarSettle underwriter.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
