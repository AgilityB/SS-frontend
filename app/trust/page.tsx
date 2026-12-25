import { TrustPage } from "@/components/trust/TrustPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Trust and Security — StellarState",
};

/** Public trust and security page, reachable without signing in (issue #655). */
export default function TrustRoute() {
  return (
    <main className="container mx-auto px-4 py-8 pb-24 space-y-6">
      <header>
        <h1 className="text-2xl font-bold">Trust and Security</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          How StellarState protects funds, who audits the contracts, and the exact deployments you can verify.
        </p>
      </header>
      <TrustPage />
    </main>
  );
}
