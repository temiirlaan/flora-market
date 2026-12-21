import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["sharp", "@imgly/background-removal-node", "onnxruntime-node"],
  experimental: { serverActions: { bodySizeLimit: "12mb" } },
  poweredByHeader: false,
};
export default nextConfig;
