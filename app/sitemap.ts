import type { MetadataRoute } from "next";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { SITE_URL } from "@/lib/site";
import { DAILY_ROTATION } from "@/lib/daily";
import { readModules } from "@/lib/assessment";

// No lastModified: nothing here tracks real edit dates, and a made-up one is
// worse than none. /share, /account and /api are left out on purpose.
const STATIC_PATHS = [
  "/",
  "/comp",
  "/poker",
  "/consulting",
  "/assessment",
  "/assessment/games",
  "/daily",
  "/firm",
  "/market-making",
  "/search",
  "/friends",
  "/legal/privacy",
  "/legal/terms",
];

export default function sitemap(): MetadataRoute.Sitemap {
  // Lessons are found by reading the directory, so a new one is listed the
  // day it is added rather than the day somebody remembers this file.
  const learn = readdirSync(join(process.cwd(), "app", "learn"), { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => `/learn/${e.name}`)
    .sort();

  const paths = [
    ...STATIC_PATHS,
    ...DAILY_ROTATION.map((g) => g.path),
    ...readModules().map((m) => `/assessment/${m.slug}`),
    ...learn,
  ];

  return [...new Set(paths)].map((path) => ({
    url: path === "/" ? SITE_URL : `${SITE_URL}${path}`,
  }));
}
