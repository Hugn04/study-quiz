import type { Metadata } from "next";

import ENV from "@/configs/env";

import Hero from "./_components/hero";
import HomeFooter from "./_components/home-footer";

export const metadata: Metadata = {
  title: { absolute: ENV.APP_NAME },
  description:
    "Ôn luyện hiệu quả với ngân hàng câu hỏi đa dạng, giải thích chi tiết — vững bước cùng HUBT.",
};

export default function HomePage() {
  return (
    <div className="min-h-screen bg-linear-to-b from-surface to-theme">
      <Hero />
      <HomeFooter />
    </div>
  );
}
