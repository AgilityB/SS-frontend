import type { ReactNode } from "react";
import { staticMetadata } from "@/lib/public-route-metadata";

export const metadata = staticMetadata("help");

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
