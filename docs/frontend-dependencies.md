# Frontend dependency conventions

- Install with npm from a committed, matching package-lock.json and use `npm ci` in CI.
- Do not add OS-specific Next SWC binaries as direct dependencies. Next selects its own version and native build for the platform.
- Use `cn` from `@/lib/utils`, not an additional npm package.
- Import primitives from the `radix-ui` package in `components/ui`. Avoid direct dependencies on individual `@radix-ui/react-*` packages for the same primitives.
- Run `npm run lint` (ESLint flat config), `npm run type-check` and `npm test` before proposing dependency changes. The checked-in lockfile should be updated with the manifest.
- Open the project folder (not individual files) so the ESLint editor extension picks up `eslint.config.mjs`.
