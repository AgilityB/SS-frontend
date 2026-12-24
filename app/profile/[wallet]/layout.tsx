import type { ReactNode } from "react";
import { publicMetadata } from "@/lib/public-route-metadata";

export async function generateMetadata({ params }: { params: Promise<{ wallet: string }> }) {
  const { wallet } = await params;
  const segment = encodeURIComponent(wallet);
  return publicMetadata(`profile/${segment}`, `Investor profile · ${wallet.slice(0, 20)}`, "View the investor's public StellarSettle profile.");
}

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
