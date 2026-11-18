import type { Metadata } from "next";

import ROUTES from "@/configs/routes";
import { pageMetadata } from "@/configs/seo";

import Settings from "./_components/Settings";

export const metadata: Metadata = pageMetadata({
  title: "Cài đặt",
  description: "Tuỳ chỉnh giao diện sáng / tối và hiệu ứng tuyết rơi.",
  path: ROUTES.settings,
  noIndex: true,
});

export default function Page() {
  return <Settings />;
}
