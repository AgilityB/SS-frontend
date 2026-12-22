import { HelpCentre } from "@/components/help/HelpCentre";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help Centre — StellarState",
};

export default function HelpCentrePage() {
  return <HelpCentre />;
}
