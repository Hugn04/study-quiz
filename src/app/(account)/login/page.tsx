import type { Metadata } from "next";

import LoginForm from "./_components/LoginForm";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function Page() {
  return <LoginForm />;
}
