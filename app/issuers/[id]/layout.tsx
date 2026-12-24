import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const segment = encodeURIComponent(id);
  return publicMetadata(`issuers/${segment}`, `Issuer profile · ${id.slice(0, 20)}`, "Explore the issuer profile and relevant marketplace information.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
