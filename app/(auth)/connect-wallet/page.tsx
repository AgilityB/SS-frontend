"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { useAuth } from "@/context/AuthContext";

export default function ConnectWalletPage() {
  const router = useRouter();
  const { jwt, isConnecting, isInitializing, loginWithWallet } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (jwt) router.replace("/marketplace");
  }, [jwt, router]);

  return (
    <main className="container mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-4 py-8">
      <Card className="w-full">
        <CardHeader className="text-center">
          <h1 className="text-xl font-bold">Connect Your Wallet</h1>
          <p className="text-sm text-muted-foreground">
            Connect a Stellar wallet to access your dashboard.
          </p>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3">
          <Button data-testid="connect-wallet-page-button" onClick={() => { setError(null); void loginWithWallet().catch((e: unknown) => setError(e instanceof Error ? e.message : "Connection cancelled")); }} disabled={isConnecting || Boolean(isInitializing) || Boolean(jwt)}>
            <Wallet className="mr-2 h-4 w-4" />
            {isInitializing ? "Restoring session..." : jwt ? "Wallet connected" : isConnecting ? "Verify wallet..." : "Connect Wallet"}
          </Button>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}
