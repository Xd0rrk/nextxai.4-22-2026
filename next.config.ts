import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  async redirects() {
    return [
      // Redirect all /dashboard/generate/* to /dashboard/presets
      {
        source: '/dashboard/generate',
        destination: '/dashboard/presets',
        permanent: true,
      },
      {
        source: '/dashboard/generate/:path*',
        destination: '/dashboard/presets',
        permanent: true,
      },
    ];
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  // Allow access to remote image placeholder.
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      // Cloudflare R2 — generated output images
      {
        protocol: 'https',
        hostname: 'pub-f85f305701ab442f82f6c6ebc1c4d3e5.r2.dev',
        port: '',
        pathname: '/**',
      },
      // Wildcard for any R2 public bucket (covers r2.dev subdomains)
      {
        protocol: 'https',
        hostname: '*.r2.dev',
        port: '',
        pathname: '/**',
      },
    ],
  },
  output: 'standalone',
  transpilePackages: ['motion'],
  webpack: (config, {dev}) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
