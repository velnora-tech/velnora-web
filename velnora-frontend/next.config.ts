import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [{ source: "/team", destination: "/#team", permanent: true }];
  },
};

export default nextConfig;
