
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  /* config options here */
  // The env block for NEXT_PUBLIC_ variables is removed.
  // Next.js automatically makes environment variables prefixed with NEXT_PUBLIC_
  // available to the browser if they are defined in .env.local or other
  // appropriate .env files.
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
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
        hostname: 'firebasestorage.googleapis.com', // Added for Firebase Storage images
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'elargentinodiario.com.ar', // Added for elargentinodiario.com.ar images
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com', // Added for Cloudinary images
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'placehold.co', // Added for placeholder images
        port: '',
        pathname: '/**',
      }
    ],
  },
  allowedDevOrigins: ['https://9002-firebase-studio-1747185941297.cluster-qhrn7lb3szcfcud6uanedbkjnm.cloudworkstations.dev', 'https://3001-firebase-studio-1747185941297.cluster-qhrn7lb3szcfcud6uanedbkjnm.cloudworkstations.dev', 'https://3000-firebase-studio-1747185941297.cluster-qhrn7lb3szcfcud6uanedbkjnm.cloudworkstations.dev'],
};

export default nextConfig;
