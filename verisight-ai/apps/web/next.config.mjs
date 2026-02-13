/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {},
  eslint: {
    // Skip ESLint during production Docker builds (we run lint separately in CI/dev)
    ignoreDuringBuilds: true
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https: http:; frame-ancestors 'none';"
          }
        ]
      }
    ];
  }
};

export default nextConfig;

