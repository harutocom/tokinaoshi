import os from "node:os";
import type { NextConfig } from "next";

function getLocalIpv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const ips: string[] = [];
  for (const addrs of Object.values(interfaces)) {
    for (const addr of addrs ?? []) {
      if (addr.family === "IPv4" && !addr.internal) {
        ips.push(addr.address);
      }
    }
  }
  return ips;
}

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    ...getLocalIpv4Addresses(),
    "*.local",
    "*.trycloudflare.com",
  ],
};

export default nextConfig;
