/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Retired pages: send old links somewhere useful.
  async redirects() {
    return [
      { source: "/writing", destination: "/blog", permanent: true },
      { source: "/scribbles", destination: "/guestbook", permanent: true },
      { source: "/scribbles/admin", destination: "/guestbook/admin", permanent: true },
      // the resume is no longer on the site
      { source: "/resume", destination: "/experience", permanent: false },
      { source: "/Resume.pdf", destination: "/experience", permanent: false },
      { source: "/resumes/:file*", destination: "/experience", permanent: false },
    ];
  },
};

export default nextConfig;
