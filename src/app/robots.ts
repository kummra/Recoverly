import type { MetadataRoute } from "next";

const BASE_URL = "https://recoverly.co.in";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private, per-user areas — no value in indexing, and they require auth anyway.
      disallow: ["/dashboard", "/records", "/settings", "/ai", "/assessment", "/report", "/pocket-card", "/circle", "/api/", "/join/", "/share/"]
    },
    sitemap: `${BASE_URL}/sitemap.xml`
  };
}
