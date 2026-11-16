import type { Metadata } from "next";

import { NO_INDEX } from "@/configs/seo";
import { Suspense } from "react";

import VerifyEmailForm from "./_components/VerifyEmailForm";

export const metadata: Metadata = {
  title: "Xác nhận email",
  robots: NO_INDEX,
};

export default function Page() {
  // Form đọc giờ hiện tại (đếm ngược OTP) + state từ sessionStorage → chỉ render ở client;
  // Suspense cho phép phần còn lại của trang vẫn prerender (Cache Components).
  return (
    <Suspense fallback={null}>
      <VerifyEmailForm />
    </Suspense>
  );
}
