import type { Metadata } from "next";

import { RevealNoScript } from "@/components/Reveal";
import ENV from "@/configs/env";

import {
  CtaSection,
  FeaturesSection,
  LatestSection,
  SectorsSection,
} from "./_components/explore-sections";
import Hero from "./_components/hero";
import HomeFooter from "./_components/home-footer";
import TrendingSection from "./_components/trending-section";

export const metadata: Metadata = {
  title: { absolute: ENV.APP_NAME },
  description:
    "Ôn luyện hiệu quả với ngân hàng câu hỏi đa dạng, giải thích chi tiết — vững bước cùng HUBT.",
};

/**
 * Trang chủ: hero + số liệu, đề nổi bật trong tháng, ngành học, đề mới, tính năng, CTA.
 * SSR toàn trang: dữ liệu công khai lấy qua `'use cache'` (services/home) nên nằm sẵn
 * trong HTML, không có skeleton / stream. Trạng thái theo user (đã thích...) do client
 * tự cập nhật sau khi tải (LatestGrid).
 */
export default function HomePage() {
  return (
    <div className="min-h-screen bg-linear-to-b from-surface to-theme">
      <RevealNoScript />
      <Hero />
      <TrendingSection />
      <SectorsSection />
      <LatestSection />
      <FeaturesSection />
      <CtaSection />
      <HomeFooter />
    </div>
  );
}
