import { staticMetadata } from "@/lib/public-route-metadata";
import { WaitlistPage } from "@/components/waitlist/WaitlistPage";

export const metadata = {
  title: "Waitlist Status | StellarState",
  description: "View your waitlist position, referral progress, and share your referral link",
};
export const metadata = staticMetadata("waitlist");

export default function Page() {
  return <WaitlistPage />;
}
