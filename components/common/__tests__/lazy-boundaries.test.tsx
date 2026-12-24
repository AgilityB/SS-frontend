import { lazy, Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LazyQrCode } from "../LazyQrCode";
import { AdminPanelBoundary } from "@/components/admin/AdminPanelBoundary";

const auth = vi.hoisted(() => ({ jwt: null as string | null, isConnecting: false }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth }));

describe("lazy UI boundaries", () => {
  it("renders the wallet SVG at the requested dimensions", async () => {
    render(<LazyQrCode value="test-only" size={112} data-testid="lazy-qr" />);
    expect(await screen.findByTestId("lazy-qr")).toHaveAttribute("width", "112");
    expect(screen.getByTestId("lazy-qr")).toHaveAttribute("height", "112");
  });

  it("does not request the admin panel until the admin view is authorized to render", async () => {
    const load = vi.fn(async () => ({ default: () => <p>Admin panel ready</p> }));
    const Panel = lazy(load);
    const content = (
      <AdminPanelBoundary>
        <Suspense fallback={<p>Loading panel</p>}><Panel /></Suspense>
      </AdminPanelBoundary>
    );
    const { rerender } = render(content);
    expect(screen.getByRole("heading", { name: "Access denied" })).toBeVisible();
    expect(load).not.toHaveBeenCalled();

    auth.jwt = ["header", btoa(JSON.stringify({ role: "admin", exp: Date.now() / 1000 + 60 })), "unused"].join(".");
    rerender(<><div />{content}</>);
    expect(await screen.findByText("Admin panel ready")).toBeVisible();
    expect(load).toHaveBeenCalledTimes(1);
  });
});
