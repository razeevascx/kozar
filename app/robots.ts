import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/public-pages";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/mcp/", "/mcp$"],
    },
    sitemap: siteOrigin + "/sitemap.xml",
  };
}
