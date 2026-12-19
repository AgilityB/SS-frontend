import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useAgreement, CURRENT_TERMS_VERSION } from "@/hooks/useAgreement";

const fetchMock = vi.fn();

vi.stubGlobal("fetch", fetchMock);

function jsonResponse(payload: unknown, ok = true, status = 200) {
  return {
    ok,
    status,
    json: async () => payload,
  } as Response;
}

describe("useAgreement Hook (Issue #820)", () => {
  beforeEach(() => {
    fetchMock.mockReset();
  });

  it("loads accepted agreements from the server", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        {
          version: CURRENT_TERMS_VERSION,
          acceptedAt: "2026-12-01T00:00:00.000Z",
          termsTitle: "Terms",
          confirmationId: "AGR-SERVER-1",
        },
      ])
    );

    const { result } = renderHook(() => useAgreement());

    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/agreements/acceptances",
      expect.anything()
    );
    expect(result.current.hasAcceptedCurrentVersion).toBe(true);
    expect(result.current.isInvestingBlocked).toBe(false);
    expect(result.current.acceptedAgreements[0].confirmationId).toBe("AGR-SERVER-1");
  });

  it("blocks investing until the current version is accepted", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        {
          version: "2.0.0",
          acceptedAt: "2026-01-01T00:00:00.000Z",
          termsTitle: "Old Terms",
          confirmationId: "AGR-OLD-1",
        },
      ])
    );

    const { result } = renderHook(() => useAgreement());

    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(result.current.hasAcceptedCurrentVersion).toBe(false);
    expect(result.current.isInvestingBlocked).toBe(true);
    expect(result.current.investingBlockReason).toContain(CURRENT_TERMS_VERSION);
    expect(result.current.latestAcceptedVersion).toBe("2.0.0");
  });

  it("records acceptance using the confirmation id returned by the server", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        version: CURRENT_TERMS_VERSION,
        acceptedAt: "2026-12-19T00:00:00.000Z",
        termsTitle: "Terms",
        confirmationId: "AGR-SERVER-NEW",
      })
    );

    const { result } = renderHook(() => useAgreement());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    let record: any;
    await act(async () => {
      record = await result.current.acceptAgreement();
    });

    expect(record.confirmationId).toBe("AGR-SERVER-NEW");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/agreements/acceptances",
      expect.objectContaining({ method: "POST" })
    );
    expect(result.current.hasAcceptedCurrentVersion).toBe(true);
    expect(result.current.isInvestingBlocked).toBe(false);
  });

  it("re-prompts when the terms version changes and accepts the new version", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([
        {
          version: "2.0.0",
          acceptedAt: "2026-01-01T00:00:00.000Z",
          termsTitle: "Old Terms",
          confirmationId: "AGR-OLD-1",
        },
      ])
    );
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        version: CURRENT_TERMS_VERSION,
        acceptedAt: "2026-12-19T00:00:00.000Z",
        termsTitle: "Terms",
        confirmationId: "AGR-NEW-1",
      })
    );

    const { result } = renderHook(() => useAgreement());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(result.current.isInvestingBlocked).toBe(true);

    await act(async () => {
      await result.current.acceptAgreement(CURRENT_TERMS_VERSION);
    });

    expect(result.current.hasAcceptedCurrentVersion).toBe(true);
    expect(result.current.isInvestingBlocked).toBe(false);
    expect(result.current.acceptedAgreements.length).toBe(2);
    expect(result.current.acceptedAgreements[0].confirmationId).toBe("AGR-NEW-1");
  });

  it("does not mark acceptance when the request fails", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: "server error" }, false, 500)
    );

    const { result } = renderHook(() => useAgreement());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      await expect(result.current.acceptAgreement()).rejects.toThrow();
    });

    expect(result.current.hasAcceptedCurrentVersion).toBe(false);
    expect(result.current.isInvestingBlocked).toBe(true);
    expect(result.current.acceptError).toBeTruthy();
    expect(result.current.acceptedAgreements).toEqual([]);
  });

  it("handles agreement copy download", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse([]));

    const { result } = renderHook(() => useAgreement());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    const createObjectURL = vi.fn().mockReturnValue("blob:mock-url");
    const revokeObjectURL = vi.fn();
    window.URL.createObjectURL = createObjectURL;
    window.URL.revokeObjectURL = revokeObjectURL;

    act(() => {
      result.current.downloadAgreement(CURRENT_TERMS_VERSION);
    });

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });
});
