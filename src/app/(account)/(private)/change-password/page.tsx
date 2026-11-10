import type { Metadata } from "next";

import ChangePasswordForm from "./_components/ChangePasswordForm";

export const metadata: Metadata = { title: "Đổi mật khẩu" };

export default function Page() {
  return <ChangePasswordForm />;
}
