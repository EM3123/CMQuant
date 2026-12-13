import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Only the write endpoints are off limits. `/share` and `/api/og` must
// stay crawlable: the bots that build link previews for chat apps obey this
// file, and a preview they cannot fetch is a bare URL in the group chat.
// Shared scores stay out of search results through the page's own `noindex`.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/runs", "/api/account", "/api/email", "/api/cron"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
