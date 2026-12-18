import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: { unoptimized: true },
  async headers() { return [
    { source: "/owner-sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    { source: "/owner/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }, { key: "Referrer-Policy", value: "same-origin" }] },
  ]; },
};

initOpenNextCloudflareForDev();

export default nextConfig;
