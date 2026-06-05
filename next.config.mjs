/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false, // R3F + StrictMode double-invokes effects; off for smoother sim loops
  transpilePackages: ['three'],
};

export default nextConfig;
