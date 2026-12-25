import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const segment = encodeURIComponent(id);
  return publicMetadata(`marketplace/${segment}`, `Marketplace invoice · ${id.slice(0, 20)}`, "See funding and listing information for this market invoice.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
