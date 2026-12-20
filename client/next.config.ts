import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
  },
  experimental: {
    proxyClientMaxBodySize: 26214400,
  },
  output: 'standalone',
  // The default corner is where the profile button is.
  devIndicators: { position: 'top-left' },
};

export default nextConfig;
