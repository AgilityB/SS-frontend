import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { staticMetadata, publicRoutes, siteOrigin } from "@/lib/public-route-metadata";

describe("public route metadata", () => {
  it("adds distinct titles/descriptions, canonical URLs and sharing metadata", () => {
    const routes = Object.keys(publicRoutes) as (keyof typeof publicRoutes)[];
    const data = routes.map(staticMetadata);
    expect(new Set(data.map((entry) => entry.title)).size).toBe(routes.length);
    expect(new Set(data.map((entry) => entry.description)).size).toBe(routes.length);
    for (const entry of data) {
      expect(entry.openGraph?.title).toBe(entry.title);
      expect(entry.twitter?.title).toBe(entry.title);
      expect(entry.alternates?.canonical).toBeDefined();
    }
  });

  it("does not include private paths or dynamic placeholders in the sitemap", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toContain(new URL("/marketplace", siteOrigin()).href);
    expect(urls.some((url) => /\/admin\b|\/kyc\b|\[/.test(url))).toBe(false);
  });

  it("requires an explicit metadata classification for new route trees", () => {
    function walk(relative: string, classified: boolean) {
      const full = path.join(process.cwd(), "app", relative);
      const metadataFiles = ["layout.tsx", "page.tsx"].map((f) => path.join(full, f));
      const explicitlyClassified = relative !== "" && metadataFiles.some((file) =>
        existsSync(file) && /staticMetadata\(|generateMetadata\(|metadata = noIndex/.test(readFileSync(file, "utf8")));
      for (const entry of readdirSync(full, { withFileTypes: true })) {
        if (entry.isDirectory()) walk(path.join(relative, entry.name), classified || explicitlyClassified);
        if (entry.name === "page.tsx" && relative) {
          expect(classified || explicitlyClassified, relative).toBe(true);
        }
      }
    }

    walk("", false);
  });
});
