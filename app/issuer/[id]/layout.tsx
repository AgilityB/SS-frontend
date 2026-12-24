import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const segment = encodeURIComponent(id);
  return publicMetadata(`issuer/${segment}`, `Invoice issuer · ${id.slice(0, 20)}`, "Explore this issuer and its invoice financing activity.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
