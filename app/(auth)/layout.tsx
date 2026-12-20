import { noIndex } from "@/lib/public-route-metadata";
export const metadata = noIndex;

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
