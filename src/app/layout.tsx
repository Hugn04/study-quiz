import { config } from "@fortawesome/fontawesome-svg-core";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";

import AnnouncementBar from "@/components/AnnouncementBar";
import ThemeScript from "@/components/ThemeScript";
import ThemeSync from "@/components/ThemeSync";
import { ALLOW_INDEX, pageMetadata, SITE } from "@/configs/seo";
import AppProviders from "@/providers/AppProviders";
import { SiteSettingsProvider } from "@/providers/SiteSettingsProvider";
import { getSiteSettings } from "@/services/settings";
import { primaryColorCss } from "@/configs/siteImages";

import "@fortawesome/fontawesome-svg-core/styles.css";
// CSS thư viện trước globals.css → style trong globals.css đè được (vd toast).
import "react-toastify/dist/ReactToastify.css";
import "./globals.css";

// Nạp CSS của FontAwesome tĩnh (ở trên) thay vì chèn bằng JS phía client
// → icon có đúng kích thước ngay từ HTML SSR, không bị to rồi nhỏ lại.
config.autoAddCss = false;

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "vietnamese"],
});

// viewport-fit=cover → env(safe-area-inset-*) có giá trị (tai thỏ / thanh home trên iOS).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const baseMetadata: Metadata = {
  metadataBase: SITE.url ? new URL(SITE.url) : undefined,
  // Mặc định cho mọi trang; trang con dùng pageMetadata() (configs/seo.ts).
  ...pageMetadata(),
  title: {
    default: SITE.title,
    template: `%s | ${SITE.name}`,
  },
  applicationName: SITE.name,
  keywords: [...SITE.keywords],
  authors: [{ name: SITE.name, url: SITE.url || undefined }],
  creator: SITE.name,
  category: "education",
  other: { "google-adsense-account": "ca-pub-7830893162068089" },
  formatDetection: { telephone: false, email: false, address: false },
  icons: { icon: "/favicon.ico", apple: "/logo192.png" },
  // Dev / chưa có tên miền thật → chặn index toàn site (xem ALLOW_INDEX).
  ...(!ALLOW_INDEX && { robots: { index: false, follow: false } }),
};

/** Tên / mô tả site do administrator đặt (không có thì dùng mặc định trong configs/seo). */
export async function generateMetadata(): Promise<Metadata> {
  const { site_name, site_description } = await getSiteSettings();
  if (!site_name && !site_description) return baseMetadata;
  const name = site_name || SITE.name;
  return {
    ...baseMetadata,
    ...(site_description && { description: site_description }),
    title: {
      default: site_name ? `${name} – Ôn thi trắc nghiệm` : SITE.title,
      template: `%s | ${name}`,
    },
    applicationName: name,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Cấu hình giao diện do administrator đặt (cache, đổi là updateTag("settings")).
  const settings = await getSiteSettings();
  const primaryCss = primaryColorCss(settings.primary_color);

  return (
    <html
      lang="vi"
      className={`${inter.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
        {primaryCss && <style>{primaryCss}</style>}
      </head>
      <body className="flex min-h-dvh w-full flex-col">
        <ThemeSync />
        <SiteSettingsProvider initial={settings}>
          {/* usePathname() ở route động cần Suspense (Cache Components). */}
          <Suspense fallback={null}>
            <AnnouncementBar />
          </Suspense>
          <AppProviders>{children}</AppProviders>
        </SiteSettingsProvider>
      </body>
    </html>
  );
}
