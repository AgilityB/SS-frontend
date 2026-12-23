import { test, expect, type Page } from "@playwright/test";

const INVOICE = {
  id: "inv-100",
  title: "Solar Farm Receivable",
  seller: "GISSUER",
  amount: 50000,
  raised: 12500,
  investor_count: 4,
  status: "open",
  due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  description: "Receivable from a solar farm offtake agreement",
  document_url: "ipfs://bafybeidoc",
  yield_percentage: 8.5,
  min_investment: 500,
  investors: [],
  has_more: false,
  next_cursor: null,
};

const INVOICE_DETAIL = {
  ...INVOICE,
  invoice_number: "INV-2026-0100",
  funding_deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
};

function mockApi(page: Page, overrides: Record<string, unknown> = {}) {
  return page.route("**/api/**", async (route) => {
    const url = route.request().url();

    if (url.includes("/kyc/status")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(overrides.kyc ?? { status: "approved", rejection_reason: null }),
      });
    }

    if (/\/invoices\/inv-100(?:\?|$)/.test(url)) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(overrides.invoiceDetail ?? INVOICE_DETAIL),
      });
    }

    if (url.includes("/insurance")) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ status: "not_covered", provider: null, policy_number: null, premium: 0, premium_currency: "USDC", coverage_limit: 0, deductible: 0, claims: [] }),
      });
    }

    if (/\/invoices(?:\?|$)/.test(url)) {
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(overrides.invoices ?? { items: [INVOICE], invoices: [INVOICE] }),
      });
    }

    return route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ items: [], invoices: [], data: {}, status: "operational" }),
    });
  });
}

async function seedWallet(page: Page, address = "GTESTWALLETADDRESS12345678901234567890") {
  await page.addInitScript((addr) => {
    window.localStorage.setItem(
      "stellarsettle.wallet",
      JSON.stringify({ wallet: "freighter", address: addr, network: "testnet" }),
    );
  }, address);
}

test.describe("User journeys (issue #807)", () => {
  test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem("stellarsettle.onboarding-tour-completed", "true")); });
  test("browses the marketplace and opens an invoice", async ({ page }) => {
    await mockApi(page);
    await page.goto("/marketplace", { waitUntil: "domcontentloaded" });

    await expect(page.getByText("Solar Farm Receivable").first()).toBeVisible();

    await page.locator('a[href="/marketplace/inv-100"]').first().click();
    await expect(page).toHaveURL(/\/marketplace\/inv-100/);
    await expect(page.getByTestId("invoice-title")).toHaveText("Solar Farm Receivable");
    await expect(page.getByTestId("invoice-detail-header")).toBeVisible();
  });

  test("shows a KYC gating message when the wallet is connected but not approved", async ({ page }) => {
    await mockApi(page, { kyc: { status: "not_submitted", rejection_reason: null } });
    await seedWallet(page);

    await page.goto("/invoices/inv-100", { waitUntil: "domcontentloaded" });

    await expect(page.getByTestId("invest-hidden-not-approved")).toBeVisible();
    await expect(page.getByText(/investing is available once your kyc is approved/i)).toBeVisible();
    await expect(page.getByTestId("kyc-status")).toBeVisible();
    await expect(page.getByRole("link", { name: /view kyc status/i })).toBeVisible();
  });

  test("runs the invest flow up to the confirmation dialog", async ({ page }) => {
    await mockApi(page);
    await seedWallet(page);

    await page.goto("/invoices/inv-100", { waitUntil: "domcontentloaded" });

    const investButton = page.getByTestId("invest-button");
    await expect(investButton).toBeVisible({ timeout: 15000 });
    await investButton.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await investButton.click({ force: true });

    await expect(page.getByRole("dialog")).toBeVisible();
    for (let i = 0; i < 3; i++) {
      const next = page.getByTestId("accreditation-step-next");
      if (await next.isVisible().catch(() => false)) await next.click({ force: true });
    }
    await expect(page.getByTestId("investment-modal-min-investment")).toBeVisible({ timeout: 15000 });

    const amountField = page.getByRole("dialog").getByLabel(/investment amount/i);
    await amountField.fill("1000");

    await expect(page.getByTestId("investment-submit")).toBeVisible();
  });

  test("validates required fields on the invoice submission form", async ({ page }) => {
    await mockApi(page);
    await seedWallet(page);

    await page.goto("/seller/submit", { waitUntil: "domcontentloaded" });

    await expect(page.getByText(/invoice details/i).first()).toBeVisible();

    await page.getByRole("button", { name: /^next$/i }).click();

    await expect(page.getByText("Invoice title is required")).toBeVisible();
    await expect(page.getByText("Debtor name is required")).toBeVisible();
    await expect(page.getByText("Due date is required")).toBeVisible();
    await expect(page.getByText("Invoice number is required")).toBeVisible();
  });
});
