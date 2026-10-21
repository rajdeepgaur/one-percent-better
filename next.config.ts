import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Reuse a visited tab's server render for 60s (matches TanStack's staleTime), so
    // switching back is instant. TanStack's client cache still owns freshness — its
    // hydration never overwrites newer client data, and invalidated queries refetch.
    staleTimes: {
      dynamic: 60,
    },
  },
};

export default nextConfig;
