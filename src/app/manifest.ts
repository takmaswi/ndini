import type { MetadataRoute } from "next";
import { t } from "@/i18n";

export default function manifest(): MetadataRoute.Manifest {
  const sizes = [48, 72, 96, 128, 144, 152, 192, 256, 384, 512];
  return {
    id: "/",
    name: t("app.name"),
    short_name: t("app.name"),
    description: t("app.tagline"),
    start_url: "/launch",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#f6f2ea",
    theme_color: "#642b38",
    lang: "en",
    categories: ["health", "lifestyle", "medical"],
    icons: [
      ...sizes.map((size) => ({ src: `/icons/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose: "any" as const })),
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      { name: t("home.openCompanion"), url: "/companion", icons: [{ src: "/icons/icon-96.png", sizes: "96x96" }] },
      { name: t("home.title"), url: "/home", icons: [{ src: "/icons/icon-96.png", sizes: "96x96" }] },
    ],
  };
}
