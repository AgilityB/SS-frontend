"use client";

/**
 * Stellar address validation and explorer links (#421)
 *
 * The wallet-entry points that take a destination — fraction transfer,
 * position transfer, key transfer — all need the same answer, and none of
 * them should re-derive it. Validation is implemented locally (base32 +
 * CRC16-XModem, version byte 0x30) instead of importing stellar-sdk, which
 * added ~200 KB to first load for one check (#879 budgets).
 */

import { StrKey } from "@stellar/stellar-sdk";

import type { Network } from "@/lib/stellar";


const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

/** Equivalent of isValidEd25519PublicKey without the SDK. */
function isValidEd25519PublicKey(address: string): boolean {
  if (address.length !== 56) return false;
  const bytes = new Uint8Array(35);
  let bits = 0;
  let value = 0;
  let index = 0;
  for (const char of address) {
    const digit = BASE32_ALPHABET.indexOf(char);
    if (digit < 0) return false;
    value = (value << 5) | digit;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      if (index >= bytes.length) return false;
      bytes[index++] = (value >>> bits) & 0xff;
    }
  }
  if (index !== 35 || bytes[0] !== 0x30) return false;
  // CRC16-XModem over version byte + 32-byte key, stored little-endian.
  let crc = 0;
  for (let i = 0; i < 33; i++) {
    crc ^= bytes[i] << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return bytes[33] === (crc & 0xff) && bytes[34] === (crc >>> 8);
}

/** Base58 Stellar addresses (ed25519 public keys) start with `G` and are 56 chars. */
export function isValidStellarAddress(address: string | null | undefined): boolean {
  const trimmed = address?.trim();
  if (!trimmed) return false;
  // Rejects contract addresses (C...) and muxed accounts (M...) up front:
  // this is a payment destination, and a contract ID sent to a transfer is a
  // user mistake worth naming rather than a silent no-op on-chain.
  if (!trimmed.startsWith("G")) return false;
  return isValidEd25519PublicKey(trimmed);
}

/**
 * Human-readable reason an address cannot receive funds, or `null` if it can.
 *
 * Returns a string rather than a boolean so the transfer modal can tell the
 * user *which* rule they broke, instead of a single "Invalid address".
 */
export function stellarAddressError(address: string | null | undefined): string | null {
  const trimmed = address?.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("C")) {
    return "That's a contract address — enter the recipient's wallet (G…) instead";
  }
  if (trimmed.startsWith("M")) {
    return "That's a muxed account — enter the recipient's base wallet (G…) instead";
  }
  if (!trimmed.startsWith("G")) {
    return "Stellar addresses start with G";
  }
  if (!isValidEd25519PublicKey(trimmed)) {
    return "Invalid Stellar address";
  }
  return null;
}

const EXPLORER_BASES: Record<Network, string> = {
  testnet: "https://stellar.expert/explorer/testnet",
  mainnet: "https://stellar.expert/explorer/public",
};

/** Explorer link for a transaction, on the network the app is pointed at. */
export function transactionExplorerUrl(
  txHash: string,
  network: Network = "testnet"
): string {
  const segment = network === "mainnet" ? "public" : "testnet";
  return `https://stellar.expert/explorer/${segment}/tx/${txHash}`;
}


export type ExplorerResource = "tx" | "account" | "contract";

const EXPLORER_PATH: Record<ExplorerResource, string> = {
  tx: "tx",
  account: "account",
  contract: "contract",
};

/** Network-aware Stellar Expert explorer URL for any resource type. */
export function explorerUrl(
  resource: ExplorerResource,
  id: string,
  network: Network = "testnet"
): string {
  const base =
    network === "mainnet"
      ? "https://stellar.expert/explorer/public"
      : "https://stellar.expert/explorer/testnet";
  return `${base}/${EXPLORER_PATH[resource]}/${id}`;
}

export function accountExplorerUrl(address: string, network: Network = "testnet"): string {
  return explorerUrl("account", address, network);
}

export function contractExplorerUrl(address: string, network: Network = "testnet"): string {
  return explorerUrl("contract", address, network);
}

// Aliases for compatibility with other call sites / helper names.
export const stellarExplorerUrl = explorerUrl;
export const getExplorerUrl = (
  id: string,
  network: Network = "testnet",
  resource: ExplorerResource = "tx"
): string => explorerUrl(resource, id, network);
export const stellarExplorerTxUrl = (hash: string, network: Network = "testnet"): string =>
  transactionExplorerUrl(hash, network);
export const stellarExplorerAccountUrl = accountExplorerUrl;
export const stellarExplorerContractUrl = contractExplorerUrl;
