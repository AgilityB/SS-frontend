"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/context/AuthContext";
import type { ReactNode } from "react";

// This role hint only controls presentation and when code downloads. The API
// remains the authorization boundary and must validate every admin operation.
function hasAdminRoleHint(jwt: string | null) {
  if (!jwt) return false;
  try {
    const payload = jwt.split(".")[1]?.replace(/-/g, "+").replace(/_/g, "/");
    if (!payload) return false;
    const parsed = JSON.parse(atob(payload));
    return parsed?.role === "admin" &&
      (typeof parsed.exp !== "number" || parsed.exp * 1000 > Date.now());
  } catch {
    return false;
  }
}

export function AdminPanelFallback() {
  return (
    <div role="status" aria-busy="true" className="container mx-auto max-w-4xl px-4 py-8">
      <span className="sr-only">Loading admin panel</span>
      <Skeleton className="h-72 w-full" aria-hidden="true" />
    </div>
  );
}

export function AdminPanelBoundary({ children }: { children: ReactNode }) {
  const { jwt, isInitializing, isConnecting } = useAuth();
  if (isInitializing || isConnecting) return <AdminPanelFallback />;
  if (!hasAdminRoleHint(jwt)) {
    return (
      <main className="container mx-auto px-4 py-16">
        <Card className="mx-auto max-w-md">
          <CardContent className="pt-6 text-center">
            <h1 className="text-xl font-bold">Access denied</h1>
            <p className="text-sm text-muted-foreground">Admin access required.</p>
          </CardContent>
        </Card>
      </main>
    );
  }
  return children;
}
