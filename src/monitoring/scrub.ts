/** Sensitive-data scrubbing, split from sentry.ts so importing it does not pull @sentry/react into first load (#879 budgets). */

// Regex patterns for sensitive financial and cryptographic tokens
const STELLAR_PUBKEY_REGEX = /\b(G[A-Z2-7]{55})\b/g;
const STELLAR_SECRET_REGEX = /\b(S[A-Z2-7]{55})\b/g;
const STELLAR_MUXED_REGEX = /\b(M[A-Z2-7]{68})\b/g;
const EVM_ADDRESS_REGEX = /\b(0x[a-fA-F0-9]{40})\b/g;
const HEX_PRIVATE_KEY_REGEX = /\b(0x[a-fA-F0-9]{64})\b/g;
const JWT_REGEX = /\b(eyJh[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*)\b/g;
const BEARER_TOKEN_REGEX = /Bearer\s+([A-Za-z0-9-_.~+/=]+)/gi;

const SENSITIVE_KEY_REGEX = /^(password|secret|token|seed|mnemonic|tin|taxid|ssn|privatekey|apikey|authorization|cookie|pin)$/i;

/**
 * Scrubs all crypto addresses, secret seeds, JWTs, and Bearer tokens from a string.
 */
export function scrubString(str: string): string {
  if (!str || typeof str !== "string") return str;

  return str
    .replace(STELLAR_SECRET_REGEX, "[SCRUBBED_STELLAR_SECRET]")
    .replace(STELLAR_PUBKEY_REGEX, "[SCRUBBED_STELLAR_PUBKEY]")
    .replace(STELLAR_MUXED_REGEX, "[SCRUBBED_STELLAR_MUXED]")
    .replace(HEX_PRIVATE_KEY_REGEX, "[SCRUBBED_PRIVATE_KEY]")
    .replace(EVM_ADDRESS_REGEX, "[SCRUBBED_EVM_ADDRESS]")
    .replace(BEARER_TOKEN_REGEX, "Bearer [SCRUBBED_TOKEN]")
    .replace(JWT_REGEX, "[SCRUBBED_JWT]");
}

/**
 * Recursively deep-scrubs objects, maps, arrays and strings.
 * Redacts values whose keys match sensitive names (e.g. password, seed, tin).
 */
export function scrubData<T>(data: T, depth = 0): T {
  if (depth > 8 || data === null || data === undefined) return data;

  if (typeof data === "string") {
    return scrubString(data) as unknown as T;
  }

  if (Array.isArray(data)) {
    return data.map((item) => scrubData(item, depth + 1)) as unknown as T;
  }

  if (typeof data === "object") {
    const cleaned: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data)) {
      if (SENSITIVE_KEY_REGEX.test(key)) {
        cleaned[key] = "[SCRUBBED]";
      } else {
        cleaned[key] = scrubData(value, depth + 1);
      }
    }
    return cleaned as unknown as T;
  }

  return data;
}

