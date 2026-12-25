import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const segment = encodeURIComponent(id);
  return publicMetadata(`marketplace/pools/${segment}`, `Invoice pool · ${id.slice(0, 20)}`, "View this collection of StellarSettle invoices.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
