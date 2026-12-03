import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://triptally.app";
  const now = new Date();

  const routes = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" as const },
    { path: "/explore", priority: 0.9, changeFrequency: "daily" as const },
    { path: "/ai-planner", priority: 0.9, changeFrequency: "weekly" as const },
    { path: "/templates", priority: 0.8, changeFrequency: "weekly" as const },
    { path: "/map", priority: 0.7, changeFrequency: "weekly" as const },
    { path: "/login", priority: 0.4, changeFrequency: "monthly" as const },
    { path: "/register", priority: 0.4, changeFrequency: "monthly" as const },
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
