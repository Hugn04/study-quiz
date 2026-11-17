import type { Metadata } from "next";

import { RevealNoScript } from "@/components/Reveal";
import JsonLd from "@/components/JsonLd";
import ROUTES from "@/configs/routes";
import { absoluteUrl, pageMetadata, SITE } from "@/configs/seo";

import {
  CtaSection,
  FeaturesSection,
  LatestSection,
  SectorsSection,
} from "./_components/explore-sections";
import Hero from "./_components/hero";
import HomeFooter from "./_components/home-footer";
import TrendingSection from "./_components/trending-section";

export const metadata: Metadata = pageMetadata({
  absoluteTitle: SITE.title,
  description: SITE.description,
  path: "/",
});

/** schema.org: website (kèm ô tìm kiếm đề trên Google) + đơn vị vận hành. */
const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": absoluteUrl("/#website"),
      url: absoluteUrl("/"),
      name: SITE.name,
      description: SITE.description,
      inLanguage: "vi",
      publisher: { "@id": absoluteUrl("/#organization") },
      potentialAction: {
        "@type": "SearchAction",
        target: {
          "@type": "EntryPoint",
          urlTemplate: `${absoluteUrl(ROUTES.exams)}?search={search_term_string}`,
        },
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "Organization",
      "@id": absoluteUrl("/#organization"),
      name: SITE.name,
      url: absoluteUrl("/"),
      logo: absoluteUrl(SITE.logo),
    },
  ],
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
      <JsonLd data={homeJsonLd} />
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
