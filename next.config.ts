import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ['192.168.29.186'],
  // the app's header/input bars run edge-to-edge on mobile, so every corner
  // position collides with something — just turn it off (dev-only, never
  // shows in a production build anyway)
  devIndicators: false,
};

export default nextConfig;
