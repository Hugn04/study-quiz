import type { Metadata } from "next";

import { pageMetadata, SITE } from "@/configs/seo";

import LoginForm from "./_components/LoginForm";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Đăng nhập",
    description: `Đăng nhập ${SITE.name} để làm bài, lưu lịch sử điểm, đề yêu thích và tự tạo đề thi trắc nghiệm.`,
    path: "/login",
  }),
  robots: { index: false, follow: true },
};

export default function Page() {
  return <LoginForm />;
}
