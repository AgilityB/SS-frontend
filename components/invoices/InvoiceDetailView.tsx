"use client";

/**
 * Invoice detail page (issue #376)
 *
 * The canonical view of a single invoice: issuer, financials, funding
 * progress, documents and the invest CTA. The invest CTA is only offered to
 * KYC-approved wallets, and an unknown invoice ID renders a not-found state
 * instead of an error.
 */

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { DefaultResolutionView } from "@/components/invoices/DefaultResolutionView";
import { InvoiceFinancials } from "@/components/invoices/InvoiceFinancials";
import { CollateralHealthCard } from "@/components/invoices/CollateralHealthCard";
import { ExposureMeter } from "@/components/invoices/ExposureMeter";
import { InsuranceCoveragePanel } from "@/components/invoices/InsuranceCoveragePanel";
import { InvoiceTermsPanel } from "@/components/invoices/InvoiceTermsPanel";
import { InvoiceMaturitySection } from "@/components/invoices/InvoiceMaturitySection";
import { InvoiceMetaTags } from "@/components/invoices/InvoiceMetaTags";
import { OverdueBanner } from "@/components/invoices/OverdueBanner";
import { SettlementTimeline } from "@/components/invoices/SettlementTimeline";
import { RepaymentTimeline } from "@/components/invoices/RepaymentTimeline";
import { InstallmentSchedule } from "@/components/invoices/InstallmentSchedule";
import { investorProportion } from "@/lib/installments";
import { useLateInterest } from "@/hooks/useLateInterest";
import { useInvoiceStatusPolling } from "@/hooks/useInvoiceStatusPolling";
import { usePageTitle } from "@/hooks/usePageTitle";
import { useProtocolStatus } from "@/hooks/useProtocolStatus";
import { useWallet } from "@/context/WalletContext";
import { isExpired } from "@/components/marketplace";
import { useIsKycApproved } from "@/hooks/useKycStatus";
import { InvoiceBenchmarkCard } from "@/components/invoices/InvoiceBenchmarkCard";
import { DebtorAckPanel, useDebtorAckBlocked } from "@/components/invoices/DebtorAckPanel";
import { VelocityMeter } from "@/components/investor/VelocityMeter";
import { InvestmentModal } from "@/components/invoices/InvestmentModal";
import { ReturnsCalculator } from "@/components/invoices/ReturnsCalculator";
import { ReturnSimulator } from "@/components/invoices/ReturnSimulator";
import { InvoiceNavPanel } from "@/components/invoices/InvoiceNavPanel";
import { InvoiceClassificationBadges } from "@/components/marketplace/InvoiceClassificationBadges";
import { InvestorDemandMetrics } from "@/components/marketplace/InvestorDemandMetrics";
import { SettlementCountdown } from "@/components/marketplace/SettlementCountdown";
import { InvoiceTagPills } from "@/components/marketplace/InvoiceTagPills";
import { FundingFailedCard } from "@/components/invoices/FundingFailedCard";
import { FundingProgressBar } from "@/components/invoices/FundingProgressBar";
import { FundingThresholdWarningBadge } from "@/components/invoices/FundingThresholdWarningBadge";
import { InvestorSocialProof } from "@/components/invoices/InvestorSocialProof";
import { OrderBookDepthChart } from "@/components/marketplace/OrderBookDepthChart";
import { FundingDepth } from "@/components/marketplace/FundingDepth";
import { DynamicYieldCard } from "@/components/invoices/DynamicYieldCard";
import { RateAuctionPanel } from "@/components/invoices/RateAuctionPanel";
import { WithdrawCommitmentModal } from "@/components/invoices/WithdrawCommitmentModal";
import { UnderwritePanel } from "@/components/underwriting/UnderwritePanel";
import { SyndicatePanel } from "@/components/invoices/SyndicatePanel";
import { AnnouncementFeed } from "@/components/invoices/AnnouncementFeed";
import { AttestationList } from "@/components/attestations/AttestationList";
import { InvoiceDocumentsTab } from "@/components/invoices/InvoiceDocumentsTab";
import { InvoiceNotes } from "@/components/invoices/InvoiceNotes";
import { InvoiceDiscussionThread } from "@/components/invoices/InvoiceDiscussionThread";
import { InvoiceRatingWidget } from "@/components/invoices/InvoiceRatingWidget";
import { DEFAULT_MIN_INVESTMENT } from "@/lib/invoiceDefaults";
import { ImpactReport } from "@/components/invoices/ImpactReport";
import { AssignmentBanner } from "@/components/invoices/AssignmentBanner";
import { RestructureProposalCard } from "@/components/invoices/RestructureProposalCard";
import { SettleNowButton } from "@/components/invoices/SettleNowButton";
import { RecoursePanel } from "@/components/invoices/RecoursePanel";
import { InvoiceRiskAlert } from "@/components/invoices/InvoiceRiskAlert";
import { InvoiceUnderReviewBanner } from "@/components/invoices/InvoiceFraudReport";
import { InvoiceGreylistStatus } from "@/components/invoices/InvoiceGreylistStatus";
import { WatchWarning } from "@/components/debtor/WatchWarning";
import {
  InvoiceDetailSkeleton,
  InvoiceNotFound,
} from "@/components/invoices/InvoiceDetailChrome";
import { InvoiceDetailHeader } from "@/components/invoices/InvoiceDetailHeader";
import { InvoiceDetailPanels } from "@/components/invoices/InvoiceDetailPanels";
import { Button } from "@/components/ui/button";

/**
 * The invest CTA. Hidden outright for wallets that have not passed KYC —
 * showing a button that always fails is worse than not offering it.
 *
 * The NAV panel sits inside this card for every branch (#546): fair value
 * against the market price is public information, so it is shown whether or
 * not this particular wallet is allowed to invest.
 */
function InvestCallToAction({
  invoiceId,
  minInvestment,
  maxInvestment,
  fundingCap,
  yieldPercentage,
  maturityDate,
  fractionPrice,
  trancheStatus,
  guaranteePercentage,
  coverPercentage,
  collateralAmount,
  debtorId,
  termsVersion,
}: {
  invoiceId: string;
  minInvestment: number;
  maxInvestment: number;
  fundingCap: number;
  yieldPercentage?: number | null;
  maturityDate: string;
  fractionPrice?: number;
  trancheStatus?: NonNullable<import("@/lib/api").Invoice["tranche_status"]>;
  guaranteePercentage?: number | null;
  coverPercentage?: number | null;
  collateralAmount?: number | null;
  debtorId?: string | null;
  termsVersion?: string;
}) {
  const [selectedTranche, setSelectedTranche] = useState<1 | 2>(1);
  const { isConnected } = useWallet();
  const { isApproved, isLoading, status } = useIsKycApproved({
    enabled: isConnected,
  });
  const ackBlocked = useDebtorAckBlocked(invoiceId);

  let body: ReactNode;

  if (!isConnected) {
    body = (
      <p className="text-sm text-muted-foreground">
        Connect a wallet to invest in this invoice.
      </p>
    );
  } else if (isLoading) {
    body = <Skeleton className="h-9 w-32" data-testid="invest-cta-loading" />;
  } else if (!isApproved) {
    body = (
      <div>
        <p
          className="flex items-center gap-2 text-sm text-muted-foreground"
          data-testid="invest-hidden-not-approved"
        >
          <ShieldAlert className="h-4 w-4" />
          Investing is available once your KYC is approved.
        </p>
        <p className="mt-1 text-xs text-muted-foreground" data-testid="kyc-status">
          Current KYC status: {status ?? "unknown"}
        </p>
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link href="/kyc/status">View KYC status</Link>
        </Button>
      </div>
    );
  } else {
    body = (
      <>
        <VelocityMeter />
        {ackBlocked ? null : (
          <InvestmentModal
            invoiceId={invoiceId}
            minInvestment={minInvestment}
            maxInvestment={maxInvestment}
            fundingCap={fundingCap}
            invoiceFaceValue={fundingCap}
            trancheType={trancheStatus ? selectedTranche : undefined}
            debtorId={debtorId}
            enforceAgreement={true}
            termsVersion={termsVersion}
          />
        )}
        <ReturnsCalculator
          faceValue={fundingCap}
          yieldPercentage={yieldPercentage}
          maturityDate={maturityDate}
          fractionPrice={fractionPrice}
        />
        <ReturnSimulator
          faceValue={fundingCap}
          yieldPercentage={yieldPercentage}
          maturityDate={maturityDate}
          fractionPrice={fractionPrice}
          guaranteePercentage={guaranteePercentage}
          coverPercentage={coverPercentage}
          collateralAmount={collateralAmount}
        />
      </>
    );
  }

  return (
    <Card data-testid="invest-cta">
      <CardContent className="pt-6 space-y-4">
        <InvoiceNavPanel invoiceId={invoiceId} fractionPrice={fractionPrice} />
        {trancheStatus && <div className="grid grid-cols-2 gap-2" role="group" aria-label="Investment tranche" data-testid="tranche-selector">{([1, 2] as const).map((type) => { const senior = type === 1; const fill = senior ? trancheStatus.senior_filled : trancheStatus.junior_filled; const pct = senior ? trancheStatus.senior_pct : trancheStatus.junior_pct; const cap = fundingCap * pct / 100; const rate = (yieldPercentage ?? 0) + (senior ? 0 : trancheStatus.junior_yield_premium_bps / 100); const progress = cap > 0 ? Math.min(100, fill / cap * 100) : 0; return <Button variant="ghost" key={type} type="button" onClick={() => setSelectedTranche(type)} aria-pressed={selectedTranche === type} className={`rounded-md border p-3 text-left ${selectedTranche === type ? "border-primary bg-primary/5" : ""}`}><span className="font-semibold">{senior ? "Senior" : "Junior"}</span><span className="block text-sm">{rate}% yield · {senior ? "Priority repayment" : "Subordinate"}</span><span className="mt-2 block text-xs">{progress.toFixed(1)}% filled</span><span className="mt-1 block h-1.5 overflow-hidden rounded bg-muted"><span className="block h-full bg-primary" style={{ width: `${progress}%` }} /></span></Button>; })}</div>}
        {body}
      </CardContent>
    </Card>
  );
}
export { InvoiceNotFound };

export interface InvoiceDetailViewProps {
  invoiceId: string;
}

export function InvoiceDetailView({ invoiceId }: InvoiceDetailViewProps) {
  const { data: invoice, isLoading, isError, isFetching } = useInvoiceStatusPolling({
    invoiceId,
  });
  const { data: protocolStatus } = useProtocolStatus();
  const { address } = useWallet();
  const lateInterest = useLateInterest(invoice?.id, invoice?.late_penalty_accrued);

  const minInvestment = invoice?.min_investment ?? protocolStatus?.min_investment ?? DEFAULT_MIN_INVESTMENT;

  usePageTitle(invoice?.title ?? null);

  if (isLoading) return <InvoiceDetailSkeleton />;

  if (isError || !invoice) return <InvoiceNotFound invoiceId={invoiceId} />;

  const expired = isExpired(invoice.due_date);
  const remaining = Math.max(0, invoice.amount - invoice.raised);
  const isGreylisted = Boolean(invoice.greylist && (!invoice.greylist.clears_at || new Date(invoice.greylist.clears_at).getTime() > Date.now()));
  const isOpenForInvestment = invoice.status === "open" && !expired && remaining > 0 && !isGreylisted;
  const isQualifyingInvestor = Boolean(
    address && invoice.investors.some((inv) => inv.address === address)
  );
  const investorClaim = address
    ? invoice.investors
        .filter((inv) => inv.address === address)
        .reduce((sum, inv) => sum + inv.amount, 0)
    : 0;

  return (
    <div className="space-y-6">
      <InvoiceMetaTags
        title={invoice.title}
        status={invoice.status}
        amount={invoice.amount}
        invoiceId={invoice.id}
        investorCount={invoice.investor_count}
      />

      {invoice.status === "defaulted" ? (
        <>
          <InvoiceDetailHeader
            invoice={invoice}
            isQualifyingInvestor={isQualifyingInvestor}
            walletAddress={address}
          />
          <DefaultResolutionView invoiceId={invoice.id} connectedAddress={address} />
        </>
      ) : (
        <InvoiceDetailHeader
          invoice={invoice}
          isQualifyingInvestor={isQualifyingInvestor}
          walletAddress={address}
        />
      )}

      <InvoiceTermsPanel invoiceTerms={invoice.terms} version={invoice.terms_version} />
      <InvoiceRiskAlert invoiceId={invoice.id} />
      <InvoiceUnderReviewBanner invoiceId={invoice.id} />
      <InvoiceGreylistStatus greylist={invoice.greylist} />
      <OverdueBanner invoice={invoice} interest={lateInterest} />
      <AssignmentBanner
        invoiceId={invoice.id}
        issuerAddress={invoice.seller}
        walletAddress={address}
        isDisputed={invoice.is_disputed}
        isSettling={invoice.is_settling}
      />
      <WatchWarning debtorHash={invoice.debtor_hash ?? invoice.debtor_id} />

      <InvoiceFinancials
        faceValue={invoice.amount}
        yieldPercentage={invoice.yield_percentage}
        maturityDate={invoice.due_date}
        minInvestment={minInvestment}
      />

      {(invoice.status === "funded" || invoice.status === "settled") && (
        <CollateralHealthCard invoiceId={invoice.id} />
      )}
      <InsuranceCoveragePanel invoiceId={invoice.id} />

      <RecoursePanel invoiceId={invoice.id} investorPosition={investorClaim} />

      <div className="flex flex-wrap items-center justify-end">
        <SettleNowButton invoiceId={invoice.id} invoiceTitle={invoice.title} />
      </div>
      {invoice.status === "settled" && <ImpactReport report={invoice.impact_report} />}

      {(invoice.status === "funded" || invoice.status === "settled") && (
        <SettlementTimeline
          invoiceId={invoice.id}
          totalDue={invoice.amount}
          isSettled={invoice.status === "settled"}
          lateInterest={lateInterest.accrued}
        />
      )}
      {(invoice.status === "funded" || invoice.status === "settled") && (
        <InstallmentSchedule
          invoiceId={invoice.id}
          investorProportion={investorProportion(investorClaim, invoice.raised || invoice.amount)}
          lateInterestAccrued={lateInterest.accrued ?? 0}
        />
      )}
      {(invoice.status === "funded" || invoice.status === "settled") && (
        <RepaymentTimeline invoiceId={invoice.id} />
      )}

      <InvoiceBenchmarkCard invoiceId={invoice.id} />

      {invoice.status === "funded" && (
        <InvoiceMaturitySection
          invoiceId={invoice.id}
          maturityDate={invoice.maturity_date}
          faceValue={invoice.amount}
          latePenaltyAccrued={invoice.late_penalty_accrued}
        />
      )}

      <RestructureProposalCard
        invoiceId={invoice.id}
        investorClaim={investorClaim}
        walletAddress={address}
      />

      <InvoiceDetailPanels
        invoice={invoice}
        minInvestment={minInvestment}
        remaining={remaining}
        isOpenForInvestment={isOpenForInvestment}
        isQualifyingInvestor={isQualifyingInvestor}
        investorClaim={investorClaim}
        lateInterestAccrued={lateInterest.accrued ?? 0}
        isFetching={isFetching}
        walletAddress={address}
      />
    </div>
  );
}
