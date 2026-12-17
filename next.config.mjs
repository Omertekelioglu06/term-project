/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["pg", "redis"],
  webpack: (config, { isServer, nextRuntime }) => {
    if (isServer && nextRuntime === "nodejs") {
      const externals = Array.isArray(config.externals) ? config.externals : [];
      config.externals = [...externals, "redis"];
    }
    return config;
  },
};

export default nextConfig;
