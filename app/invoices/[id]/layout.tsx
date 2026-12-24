import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const segment = encodeURIComponent(id);
  return publicMetadata(`invoices/${segment}`, `Invoice details · ${id.slice(0, 20)}`, "View the invoice terms and funding details on StellarSettle.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
