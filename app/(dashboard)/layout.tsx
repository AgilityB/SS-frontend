import { noIndex } from "@/lib/public-route-metadata";
import { CommandPalette } from "@/components/common/CommandPalette";
import { SandboxBanner } from "@/components/common/SandboxBanner";

export const metadata = noIndex;

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <CommandPalette />
      <SandboxBanner />
      {children}
    </>
  );
}
