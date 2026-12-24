import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { AdminLayoutShell } from "@/components/admin/AdminLayoutShell";
import { getAdminRoleFromCookies } from "@/lib/adminSession";
import { noIndex } from "@/lib/public-route-metadata";

export const metadata = noIndex;

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const cookieStore = await cookies();
  const initialSessionRole = getAdminRoleFromCookies((name) => cookieStore.get(name));

  return (
    <AdminLayoutShell initialSessionRole={initialSessionRole}>
      {children}
    </AdminLayoutShell>
  );
}
