/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Retired pages: send old links somewhere useful.
  async redirects() {
    return [
      { source: "/writing", destination: "/blog", permanent: true },
      { source: "/scribbles", destination: "/guestbook", permanent: true },
      { source: "/scribbles/admin", destination: "/guestbook/admin", permanent: true },
      // old role-specific resumes now point to the single current one
      { source: "/resumes/sneha-hassan-swe.pdf", destination: "/resumes/sneha-hassan-resume.pdf", permanent: false },
      { source: "/resumes/sneha-hassan-devrel.pdf", destination: "/resumes/sneha-hassan-resume.pdf", permanent: false },
      { source: "/resumes/sneha-hassan-product.pdf", destination: "/resumes/sneha-hassan-resume.pdf", permanent: false },
      { source: "/resumes/sneha-hassan-solutions-engineer.pdf", destination: "/resumes/sneha-hassan-resume.pdf", permanent: false },
      { source: "/resumes/sneha-hassan-ai-engineer.pdf", destination: "/resumes/sneha-hassan-resume.pdf", permanent: false },
    ];
  },
};

export default nextConfig;
