import { env } from "@/lib/env";
import * as Sentry from "@sentry/react";
import type { ErrorEvent, EventHint } from "@sentry/react";
import { scrubData, scrubString } from "./scrub";

export { scrubData, scrubString } from "./scrub";

type SentryClient = typeof import("@sentry/react");
let clientPromise: Promise<SentryClient> | null = null;
let initialized = false;

/** Lazily loads @sentry/react so it stays out of the initial bundle (#879). */
export function loadSentry(): Promise<SentryClient> {
  clientPromise ??= import("@sentry/react");
  return clientPromise;
}

function withSentry(fn: (Sentry: SentryClient) => void): void {
  // No DSN configured (CI/local): do not download the Sentry chunk at all.
  if (!getSentryDsn()) return;
  void loadSentry().then(fn).catch(() => {});
}

export async function captureExceptionLazy(error: unknown, hint?: Parameters<SentryClient["captureException"]>[1]): Promise<string | undefined> {
  if (!getSentryDsn()) return undefined;
  try {
    const Sentry = await loadSentry();
    return Sentry.captureException(error, hint);
  } catch {
    return undefined;
  }
}
import { getRawStorageItem, setRawStorageItem } from "@/lib/storage";

export const CONSENT_STORAGE_KEY = "ss-error-reporting-consent";

export const DEFAULT_RELEASE = "stellarstate-app@0.1.0";

export function getSentryRelease(): string {
  return (
    env.NEXT_PUBLIC_SENTRY_RELEASE ||
    env.VITE_SENTRY_RELEASE ||
    env.npm_package_version ||
    DEFAULT_RELEASE
  );
}

export function getSentryDsn(): string {
  return (
    env.NEXT_PUBLIC_SENTRY_DSN ||
    env.VITE_SENTRY_DSN ||
    ""
  );
}

export function hasErrorReportingConsent(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const val = getRawStorageItem(CONSENT_STORAGE_KEY);
    if (val === "false") return false;
    // Also support underscore variant
    const valUnderscore = getRawStorageItem("ss_error_reporting_consent");
    if (valUnderscore === "false") return false;
    return true;
  } catch {
    return true;
  }
}

export function setErrorReportingConsent(consent: boolean): void {
  if (typeof window === "undefined") return;
  try {
    setRawStorageItem(CONSENT_STORAGE_KEY, consent ? "true" : "false");
  } catch {
    // ignore
  }
}

/**
 * Sentry beforeSend hook that verifies consent and scrubs all sensitive data.
 */
export function beforeSendScrubber(event: ErrorEvent, hint?: EventHint): ErrorEvent | null {
  // Check telemetry / error reporting consent
  if (!hasErrorReportingConsent()) {
    return null; // Drop event
  }

  // Scrub error messages, values, exceptions
  if (event.message) {
    event.message = scrubString(event.message);
  }

  if (event.exception?.values) {
    for (const exc of event.exception.values) {
      if (exc.value) {
        exc.value = scrubString(exc.value);
      }
    }
  }

  if (event.breadcrumbs) {
    for (const breadcrumb of event.breadcrumbs) {
      if (breadcrumb.message) {
        breadcrumb.message = scrubString(breadcrumb.message);
      }
      if (breadcrumb.data) {
        breadcrumb.data = scrubData(breadcrumb.data);
      }
    }
  }

  if (event.extra) {
    event.extra = scrubData(event.extra);
  }

  if (event.request) {
    if (event.request.headers) {
      event.request.headers = scrubData(event.request.headers);
    }
    if (event.request.data) {
      event.request.data = scrubData(event.request.data);
    }
  }

  return event;
}

/**
 * Initializes Sentry error monitoring with release tagging and scrubbing.
 */
export function initSentry(): void {
  const dsn = getSentryDsn();
  const release = getSentryRelease();

  // If no DSN provided in local dev/tests, we still initialize if DSN exists
  // but don't throw if omitted.
  Sentry.init({
    dsn: dsn || undefined,
    release,
    environment: env.NODE_ENV || "development",
    enabled: Boolean(dsn) && hasErrorReportingConsent(),
    beforeSend: beforeSendScrubber,
  });
  if (initialized) return;
  initialized = true;
  withSentry((Sentry) =>
    Sentry.init({
      dsn: dsn || undefined,
      release,
      environment: process.env.NODE_ENV || "development",
      enabled: Boolean(dsn) && hasErrorReportingConsent(),
      beforeSend: beforeSendScrubber,
    }),
  );
}

/**
 * Attaches the current route to Sentry tags and context.
 */
export function setRouteContext(route: string): void {
  withSentry((Sentry) => {
    Sentry.setTag("route", route);
    Sentry.setContext("route", { current: route });
  });
}

/**
 * Attaches wallet and network context to Sentry without exposing raw private keys.
 */
export function setWalletNetworkContext(wallet: {
  address?: string | null;
  network?: string | null;
}): void {
  withSentry((Sentry) => {
  if (wallet.network) {
    Sentry.setTag("stellar_network", wallet.network);
    Sentry.setContext("stellar_network", { network: wallet.network });
  }

  if (wallet.address) {
    const masked = `${wallet.address.slice(0, 4)}...${wallet.address.slice(-4)}`;
    Sentry.setTag("wallet_connected", "true");
    Sentry.setUser({ id: masked });
  } else {
    Sentry.setTag("wallet_connected", "false");
    Sentry.setUser(null);
  }
  });
}

export interface UserFeedbackParams {
  eventId: string;
  name: string;
  email: string;
  comments: string;
}

/**
 * Submits user feedback linked to a Sentry error event.
 */
export async function sendUserFeedback({
  eventId,
  name,
  email,
  comments,
}: UserFeedbackParams): Promise<void> {
  const Sentry = await loadSentry().catch(() => null);
  if (Sentry && typeof Sentry.captureFeedback === "function") {
    Sentry.captureFeedback({
      associatedEventId: eventId,
      name,
      email,
      message: comments,
    });
  }
}

