import type { Metadata } from "next";

import { pageMetadata, SITE } from "@/configs/seo";

import RegisterForm from "./_components/RegisterForm";

export const metadata: Metadata = {
  ...pageMetadata({
    title: "Đăng ký tài khoản",
    description: `Tạo tài khoản ${SITE.name} miễn phí để ôn thi trắc nghiệm theo ngành, theo dõi điểm số và tự tạo đề thi.`,
    path: "/register",
  }),
  robots: { index: false, follow: true },
};

export default function Page() {
  return <RegisterForm />;
}
