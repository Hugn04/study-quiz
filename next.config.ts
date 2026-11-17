import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Cache Components (PPR + `use cache`). Xem docs/performance-rules.md.
  cacheComponents: true,
  // React Compiler: tự memoize → KHÔNG cần viết tay useMemo/useCallback/memo.
  reactCompiler: true,
  experimental: {
    // DevTools › "Instant Navs" để soi shell tĩnh / điều hướng tức thì.
    instantNavigationDevToolsToggle: true,
  },
  images: {
    formats: ["image/webp"],
    minimumCacheTTL: 2678400, // 31 days
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  reactStrictMode: true,
  // Dev: cho mở app qua 127.0.0.1 (giả lập frontend khác tên miền với API localhost).
  allowedDevOrigins: ["127.0.0.1"],
  /*
   * Proxy API qua chính tên miền frontend: trình duyệt gọi `/api/...`, Next chuyển tiếp
   * tới Laravel (NEXT_PUBLIC_API_URL). Cookie đăng nhập `token` do Laravel set đi qua proxy
   * nên thuộc tên miền frontend (first-party, SameSite=Lax) → frontend và backend deploy
   * khác tên miền vẫn giữ đăng nhập (không dính chặn cookie bên thứ ba / CORS).
   */
  // Link trang cá nhân cũ có `@` (/profile/@<uuid>, /profile/@this) → dạng mới không `@`.
  // URL cũ (trước khi đổi tên route theo ngữ nghĩa) → URL mới, 301 để giữ link đã chia sẻ
  // và thứ hạng Google.
  async redirects() {
    return [
      { source: "/example", destination: "/exams", permanent: true },
      { source: "/preview/:slug", destination: "/exams/:slug", permanent: true },
      { source: "/exam/:slug", destination: "/exams/:slug/take", permanent: true },
      { source: "/myexam", destination: "/my-exams", permanent: true },
      {
        source: "/myexam/create-example",
        destination: "/my-exams/new",
        permanent: true,
      },
      {
        source: "/myexam/:slug/edit",
        destination: "/my-exams/:slug/edit",
        permanent: true,
      },
      { source: "/my-favorite", destination: "/favorites", permanent: true },
      {
        source: "/profile/@:id",
        destination: "/profile/:id",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    const api = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
    return api ? [{ source: "/api/:path*", destination: `${api}/:path*` }] : [];
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
