import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const storageMessage =
  "Use the typed helpers in @/lib/storage (getStorageItem / setStorageItem / removeStorageItem, or the raw-string helpers for legacy keys) instead of direct localStorage access.";

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
      "**/__tests__/**",
      "**/*.test.ts",
      "**/*.test.tsx",
      "tests/**",
    ],
  },
  ...compat.extends("next/core-web-vitals"),
  {
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "localStorage", message: storageMessage },
      ],
      "no-restricted-properties": [
        "error",
        { object: "window", property: "localStorage", message: storageMessage },
      ],
    },
  },
  {
    // The helper module itself, and tests that seed/assert stored values.
    files: ["lib/storage.ts", "**/__tests__/**", "**/*.test.ts", "**/*.test.tsx"],
    rules: {
      "no-restricted-globals": "off",
      "no-restricted-properties": "off",
    },
  },
];

export default eslintConfig;
