import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const source = (path: string) => readFileSync(path, "utf8");

describe("public route server boundaries", () => {
  it.each(["about", "terms", "privacy", "help", "trust", "fees"])(
    "keeps /%s as a server entry point with route metadata",
    (route) => {
      const page = source(`app/${route}/page.tsx`);
      expect(page).not.toMatch(/^\s*['"]use client['"]/);
      expect(page).toMatch(/export const metadata(?:\s*:\s*Metadata)?\s*=/);
    },
  );

  it("keeps static informational content server-side", () => {
    expect(source("components/common/InformationalPage.tsx")).not.toMatch(/^\s*['"]use client['"]/);
  });

  it.each([
    "components/help/HelpCentre.tsx",
    "components/trust/TrustPage.tsx",
    "components/fees/FeeScheduleContent.tsx",
  ])("keeps interactive behavior in %s", (path) => {
    expect(source(path)).toMatch(/^\s*['"]use client['"]/);
  });
});
