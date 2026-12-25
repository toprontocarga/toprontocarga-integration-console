import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server for the Docker image (see Dockerfile)
  output: "standalone",
  poweredByHeader: false,
  // The support bridge's WebSocket client runs in Node as published: once bundled, its `ws`
  // dependency cannot mask the frames it sends, and the gateway never gets the handshake
  serverExternalPackages: ["socket.io-client"],

  // Security headers. The browser only talks to this server: the backend APIs are called
  // server-side, so connect-src stays on 'self'.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Internal tool: keep it out of search engines even if a link leaks
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' blob: data:",
              "font-src 'self'",
              "connect-src 'self'",
              "frame-ancestors 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
