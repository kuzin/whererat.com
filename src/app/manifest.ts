import type { MetadataRoute } from "next";
import { BRAND_CREAM, BRAND_ORANGE } from "@/lib/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "WhereRat",
    short_name: "WhereRat",
    description: "The fun, spoiler-aware catalog of rat cameos in movies and TV.",
    start_url: "/",
    display: "standalone",
    theme_color: BRAND_ORANGE,
    background_color: BRAND_CREAM,
    icons: [
      { src: "/brand/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/brand/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/brand/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
