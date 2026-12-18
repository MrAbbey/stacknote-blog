import type { NextConfig } from 'next';

const target = process.env.API_PROXY_TARGET || 'http://localhost:8080';

const nextConfig: NextConfig = {
  // 默认 .next；可通过 NEXT_DIST_DIR 指定独立构建目录（便于在 dev 服务运行时并行做构建验证）
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '8080',
        pathname: '/api/files/**',
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${target}/api/:path*`,
      },
    ];
  },
};

export default nextConfig;
