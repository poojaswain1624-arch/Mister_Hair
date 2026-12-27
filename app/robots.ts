import type { MetadataRoute } from "next";
import { siteData } from "@/data/site";
import { getGlobalSettings } from "@/lib/engagement-service";

export const revalidate = 60;

export default async function robots(): Promise<MetadataRoute.Robots> {
  const settings = await getGlobalSettings();
  const baseUrl = siteData.brand.domain.replace(/\/$/, "");

  if (!settings.robotsAllowIndex) {
    return {
      rules: [
        {
          userAgent: "*",
          disallow: "/",
        },
      ],
      sitemap: `${baseUrl}/sitemap.xml`,
    };
  }

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/api", "/blog/preview", "/p/preview"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
