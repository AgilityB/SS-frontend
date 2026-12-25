import type { MetadataRoute } from "next";
import { publicRoutes, siteOrigin } from "@/lib/public-route-metadata";

export default function sitemap(): MetadataRoute.Sitemap {
  return Object.keys(publicRoutes).map((route) => ({ url: new URL(`/${route}`, siteOrigin()).href }));
}
