import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://triptally.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/explore", "/ai-planner", "/templates", "/map"],
        disallow: ["/api/", "/dashboard", "/profile", "/trips/", "/expenses/", "/join/"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
