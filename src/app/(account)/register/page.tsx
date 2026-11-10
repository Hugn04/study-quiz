import type { Metadata } from "next";

import RegisterForm from "./_components/RegisterForm";

export const metadata: Metadata = { title: "Đăng ký" };

export default function Page() {
  return <RegisterForm />;
}
