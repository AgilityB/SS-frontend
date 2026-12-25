# Stellar JavaScript SDK migration

The frontend now uses maintained `@stellar/stellar-sdk` 16.4.1 instead of deprecated `stellar-sdk` 11.x. Node 22 is required for the maintained dependency. App development targets the upstream `dev` branch, which already uses Node 22 in Frontend CI.

The focused wallet tests use synthetic data and mock the Horizon API; they do not require a wallet, a funded account, or any network transaction. The trustline example keeps the account sequence, network, base fee and changeTrust asset. A same-input comparison of the previous and new SDKs yielded identical XDR using the same fixed time bounds.

For a package-only bundle comparison, the distributed `dist/stellar-sdk.min.js` was 808,898 bytes with 11.3.0 and 488,780 bytes with 16.4.1 (200,692 and 126,447 bytes using gzip -9, respectively). These are not measured Next.js route bundles. Full application build and managed wallet/testnet verification were not run successfully from this checkout.

The previous configured testnet USDC issuer failed Stellar address validation on both SDK versions. The testnet identifier now follows [Stellar’s documented Circle USDC issuer](https://developers.stellar.org/docs/build/agentic-payments/x402/quickstart-guide). The mainnet issuer is unchanged.
