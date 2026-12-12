/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Retired pages: send old links somewhere useful.
  async redirects() {
    return [
      { source: "/writing", destination: "/blog", permanent: true },
      { source: "/scribbles", destination: "/guestbook", permanent: true },
      { source: "/scribbles/admin", destination: "/guestbook/admin", permanent: true },
    ];
  },
};

export default nextConfig;
