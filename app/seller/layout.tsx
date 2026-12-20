import type { ReactNode } from "react";
import { noIndex } from "@/lib/public-route-metadata";

export const metadata = noIndex;

export default function Layout({ children }: { children: ReactNode }) {
  return children;
}
