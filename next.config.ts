import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    const privatePages = ["/", "/search", "/top/:path*", "/torrent/:path*"];
    return [
      { source: "/:path*", headers: [{ key: "Referrer-Policy", value: "no-referrer" }] },
      ...privatePages.map(source => ({
        source,
        headers: [{ key: "Cache-Control", value: "private, no-store" }],
      })),
    ];
  },
};

export default nextConfig;
