# Dashboard data and loading behavior

- The [investor portfolio query](../../hooks/usePortfolio.ts) uses a one-minute freshness window. [InvestorPortfolio](../../components/dashboard/InvestorPortfolio.tsx) retains cached values while a background refetch is underway and exposes a separate refreshing indicator.
- [SellerDashboard](../../components/dashboard/SellerDashboard.tsx) renders dashboard skeletons while its data is loading. Match the placeholder structure to the populated stats and invoice rows when changing the layout.

The linked code and tests are the current source of truth; this page does not record point-in-time release verification.
