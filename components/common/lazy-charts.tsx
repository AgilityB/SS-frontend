"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

function ChartFallback({ height }: { height: string }) {
  return (
    <div role="status" aria-busy="true" className={height}>
      <span className="sr-only">Loading chart</span>
      <Skeleton className="h-full w-full" aria-hidden="true" />
    </div>
  );
}

export const ApiUsagePage = dynamic(
  () => import("@/components/keys/ApiUsagePage").then((module) => module.ApiUsagePage),
  { loading: () => <ChartFallback height="h-[28rem]" /> },
);
export const CreatorRevenueSection = dynamic(
  () => import("@/components/keys/CreatorRevenueSection").then((module) => module.CreatorRevenueSection),
  { loading: () => <ChartFallback height="h-64" /> },
);
export const FundingDepth = dynamic(
  () => import("@/components/marketplace/FundingDepth").then((module) => module.FundingDepth),
  { loading: () => <ChartFallback height="h-48" /> },
);
export const OrderBookDepthChart = dynamic(
  () => import("@/components/marketplace/OrderBookDepthChart").then((module) => module.OrderBookDepthChart),
  { loading: () => <ChartFallback height="h-56 sm:h-72" /> },
);
export const PriceHistoryChart = dynamic(
  () => import("@/components/marketplace/PriceHistoryChart").then((module) => module.PriceHistoryChart),
  { loading: () => <ChartFallback height="h-56" /> },
);
export const InvestorReputation = dynamic(
  () => import("@/components/profile/InvestorReputation").then((module) => module.InvestorReputation),
  { loading: () => <ChartFallback height="h-48" /> },
);
