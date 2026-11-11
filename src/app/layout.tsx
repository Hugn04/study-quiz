import { config } from "@fortawesome/fontawesome-svg-core";
import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";

import ThemeScript from "@/components/ThemeScript";
import AppProviders from "@/providers/AppProviders";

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

const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? "HugnQuiz";

// viewport-fit=cover → env(safe-area-inset-*) có giá trị (tai thỏ / thanh home trên iOS).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  metadataBase: process.env.NEXT_PUBLIC_DOMAIN
    ? new URL(process.env.NEXT_PUBLIC_DOMAIN)
    : undefined,
  title: {
    default: APP_NAME,
    template: `%s | ${APP_NAME}`,
  },
  description: "Công cụ ôn thi trắc nghiệm hiệu quả, đạt điểm số cao.",
  icons: { icon: "/favicon.ico", apple: "/logo192.png" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${inter.variable} antialiased`}
      suppressHydrationWarning
    >
      <head>
        <ThemeScript />
      </head>
      <body className="flex h-dvh w-full flex-col overflow-hidden">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
