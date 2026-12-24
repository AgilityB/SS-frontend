"use client";

/**
 * Invoice detail page (issue #376)
 *
 * The canonical view of a single invoice: issuer, financials, funding
 * progress, documents and the invest CTA. The invest CTA is only offered to
 * KYC-approved wallets, and an unknown invoice ID renders a not-found state
 * instead of an error.
 */

import { Card, CardContent } from "@/components/ui/card";
import { DefaultResolutionView } from "@/components/invoices/DefaultResolutionView";
import { InvoiceFinancials } from "@/components/invoices/InvoiceFinancials";
import { CollateralHealthCard } from "@/components/invoices/CollateralHealthCard";
import { InsuranceCoveragePanel } from "@/components/invoices/InsuranceCoveragePanel";
import { InvoiceTermsPanel } from "@/components/invoices/InvoiceTermsPanel";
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
import { InvoiceBenchmarkCard } from "@/components/invoices/InvoiceBenchmarkCard";
import { InvoiceMaturitySection } from "@/components/invoices/InvoiceMaturitySection";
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
    address && invoice.investors?.some((inv) => inv.address === address)
  );
  const investorClaim = address
    ? (invoice.investors ?? [])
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
          lateInterestAccrued={lateInterest.accrued}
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
        lateInterestAccrued={lateInterest.accrued}
        isFetching={isFetching}
        walletAddress={address}
      />
    </div>
  );
}
