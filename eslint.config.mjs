import { FlatCompat } from "@eslint/eslintrc";
import path from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: path.dirname(fileURLToPath(import.meta.url)) });

export default [
  { ignores: [".next/**", "coverage/**", "dist/**", "playwright-report/**", "test-results/**", "next-env.d.ts"] },
  ...compat.config({
  "extends": ["next/core-web-vitals", "next/typescript"],
  "overrides": [
    {
      "files": [
        "components/ui/**/*.tsx"
      ],
      "rules": {
        "no-restricted-syntax": "off"
      }
    },
    {
      "files": [
        "**/__tests__/**/*.{ts,tsx}",
        "**/*.test.{ts,tsx}"
      ],
      "rules": {
        "no-restricted-properties": "off",
        "no-restricted-syntax": "off"
      }
    }
  ],
  "rules": {
    "no-restricted-globals": [
      "warn",
      {
        "message": "Use the typed helpers in @/lib/storage (getStorageItem / setStorageItem / removeStorageItem) instead of direct localStorage access.",
        "name": "localStorage"
      }
    ],
    "no-restricted-properties": [
      "warn",
      {
        "message": "Use the typed helpers in @/lib/storage (getStorageItem / setStorageItem / removeStorageItem) instead of direct localStorage access.",
        "object": "window",
        "property": "localStorage"
      },
      {
        "message": "Use the useConfirm hook (@/hooks/useConfirm) instead of window.confirm.",
        "object": "window",
        "property": "confirm"
      },
      {
        "message": "Use the useConfirm hook (@/hooks/useConfirm) or a toast instead of window.alert.",
        "object": "window",
        "property": "alert"
      }
    ],
    "no-restricted-syntax": [
      "error",
      {
        "message": "Use the shared UI controls (Button, Input, NativeSelect/Select, Textarea, Checkbox, Radio, Slider from @/components/ui) instead of raw form elements.",
        "selector": "JSXOpeningElement[name.name=/^(input|select|button|textarea)$/]"
      },
      {
        "message": "Use a stable record ID as the React key instead of the array index. Static placeholder lists may use a descriptive string key.",
        "selector": "JSXAttribute[name.name='key'] > JSXExpressionContainer > Identifier[name=/^(index|idx|i)$/]"
      }
    ],
    "@typescript-eslint/no-explicit-any": "warn",
    "@typescript-eslint/no-unused-vars": "warn",
    "jsx-a11y/alt-text": "error",
    "jsx-a11y/anchor-is-valid": "error",
    "jsx-a11y/aria-props": "error",
    "jsx-a11y/role-has-required-aria-props": "error"
  }
}),
];
