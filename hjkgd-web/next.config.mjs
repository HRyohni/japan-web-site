/** @type {import('next').NextConfig} */
const nextConfig = {
  // node:sqlite is a core module; keep it out of the bundler's way.
  serverExternalPackages: [],
  experimental: {
    // Admin forms post block trees as JSON; give them room.
    serverActions: { bodySizeLimit: '8mb' },
  },

  // Lets a phone on the same Wi-Fi open the dev server by LAN address.
  // The laptop's address changes with the network, so allow the usual private
  // ranges rather than pinning one IP. Dev-only; no effect on a real build.
  allowedDevOrigins: [
    '192.168.*.*',
    '10.*.*.*',
    '172.16.*.*',
    '*.local',
  ],
};

export default nextConfig;
