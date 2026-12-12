import type { MetadataRoute } from "next";
import { SITE_TAGLINE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CMQuant",
    short_name: "CMQuant",
    description: SITE_TAGLINE,
    start_url: "/",
    display: "standalone",
    background_color: "#0b0c10",
    theme_color: "#0b0c10",
    // app/icon.svg is served at /icon.svg by the file convention.
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
