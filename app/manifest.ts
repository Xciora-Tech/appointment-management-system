import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Salon booking",
    short_name: "Salon",
    start_url: "/",
    display: "standalone",
    background_color: "#fdf8f6",
    theme_color: "#8b2252",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
