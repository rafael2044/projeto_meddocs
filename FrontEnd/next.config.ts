import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/fila_triagem/:path*', destination: '/fila-triagem/:path*', permanent: true },
      { source: '/fila_atendimento/:path*', destination: '/fila-atendimento/:path*', permanent: true },
    ];
  },
  allowedDevOrigins: ['http://192.168.15.27:3000', 'http://localhost:3000'],
  turbopack: {
    root: __dirname,
  },
  experimental: {
    optimizePackageImports: ["@chakra-ui/react"],
  },
};

export default nextConfig;
