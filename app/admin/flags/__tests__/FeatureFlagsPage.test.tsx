import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FeatureFlagsPage from "../page";
import type { FeatureFlag } from "@/hooks/useFeatureFlags";

const replaceMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

const authState: { jwt: string | null; address: string | null; isInitializing: boolean } = {
  jwt: null,
  address: null,
  isInitializing: false,
};

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => authState,
}));

const VALID_WALLET = "GBV5S74OIWYREQGBNXORIC2D4Y66YMOUQPVIXBHKFPF637GKJKENZBYV";

function makeJwt(role: string): string {
  const header = btoa(JSON.stringify({ alg: "none" }));
  const payload = btoa(JSON.stringify({ role, exp: 4700000000 }));
  return `${header}.${payload}.sig`;
}

const initialFlag: FeatureFlag = {
  key: "instant_settlement",
  name: "Instant Settlement",
  enabled: true,
  environment: "staging",
  percentage: 25,
  allowlist: [VALID_WALLET],
  updatedAt: "2026-12-20T10:00:00Z",
  updatedBy: "GADMIN1",
  history: [
    {
      id: "h1",
      author: "GADMIN1",
      note: "Initial rollout to 25%",
      action: "created",
      timestamp: "2026-12-20T10:00:00Z",
    },
  ],
};

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <FeatureFlagsPage />
    </QueryClientProvider>,
  );
}

describe("FeatureFlagsPage (#769)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authState.jwt = makeJwt("admin");
    authState.address = "GADMIN1";
    authState.isInitializing = false;
  });

  it("redirects non-admin users away", async () => {
    authState.jwt = makeJwt("investor");
    renderPage();

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/");
    });
  });

  it("validates flag names and allowlist addresses inline and updates estimated share", async () => {
    global.fetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify([initialFlag]), { status: 200 }),
    );

    renderPage();

    await screen.findByText("Instant Settlement");
    expect(screen.getByTestId("estimated-affected-share")).toHaveTextContent(
      "25% of staging users + 1 allowlisted wallet",
    );

    const slider = screen.getByLabelText("Rollout percentage");
    fireEvent.change(slider, { target: { value: "60" } });
    expect(screen.getByTestId("estimated-affected-share")).toHaveTextContent(
      "60% of staging users + 1 allowlisted wallet",
    );

    const allowlistInput = screen.getByLabelText("Wallet allowlist");
    fireEvent.change(allowlistInput, { target: { value: "NOT_A_WALLET" } });
    expect(await screen.findByRole("alert")).toHaveTextContent("Stellar addresses start with G");
    expect(screen.getByTestId("save-flag-button")).toBeDisabled();

    fireEvent.click(screen.getByTestId("new-flag-button"));
    const keyInput = screen.getByLabelText("Flag key");
    fireEvent.change(keyInput, { target: { value: "Invalid Key!" } });
    expect(screen.getByText(/Flag key must start with a lowercase letter/)).toBeInTheDocument();
  });

  it("saves rule changes and appends them to the audit history", async () => {
    const updatedFlag: FeatureFlag = {
      ...initialFlag,
      percentage: 50,
      updatedBy: "GADMIN1",
      updatedAt: "2026-12-22T12:00:00Z",
      history: [
        {
          id: "h2",
          author: "GADMIN1",
          note: "Bump rollout to 50%",
          action: "updated",
          timestamp: "2026-12-22T12:00:00Z",
        },
        ...initialFlag.history,
      ],
    };

    global.fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === "PUT" && url.includes("/admin/flags/instant_settlement")) {
        return Promise.resolve(
          new Response(JSON.stringify(updatedFlag), { status: 200 }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify([initialFlag]), { status: 200 }),
      );
    });

    renderPage();
    await screen.findByText("Instant Settlement");

    fireEvent.change(screen.getByLabelText("Rollout percentage"), { target: { value: "50" } });
    fireEvent.change(screen.getByLabelText("Audit note"), {
      target: { value: "Bump rollout to 50%" },
    });
    fireEvent.click(screen.getByTestId("save-flag-button"));

    await waitFor(() => {
      expect(screen.getByTestId("flag-history-list")).toHaveTextContent("Bump rollout to 50%");
    });
  });

  it("disables a flag immediately via the kill switch with confirmation", async () => {
    const killedFlag: FeatureFlag = {
      ...initialFlag,
      enabled: false,
      percentage: 0,
      history: [
        {
          id: "h3",
          author: "GADMIN1",
          note: "Incident #42",
          action: "killed",
          timestamp: "2026-12-22T12:05:00Z",
        },
        ...initialFlag.history,
      ],
    };

    global.fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      if (init?.method === "POST" && url.includes("/admin/flags/instant_settlement/kill")) {
        return Promise.resolve(
          new Response(JSON.stringify(killedFlag), { status: 200 }),
        );
      }
      return Promise.resolve(
        new Response(JSON.stringify([initialFlag]), { status: 200 }),
      );
    });

    renderPage();
    await screen.findByText("Instant Settlement");

    fireEvent.click(screen.getByTestId("kill-switch-button"));
    const reasonInput = screen.getByLabelText("Kill switch reason");
    fireEvent.change(reasonInput, { target: { value: "Incident #42" } });
    fireEvent.click(screen.getByTestId("confirm-kill-switch"));

    await waitFor(() => {
      expect(screen.getByTestId("feature-flags-list")).toHaveTextContent("Disabled");
      expect(screen.getByTestId("flag-history-list")).toHaveTextContent("Incident #42");
    });
  });
});
