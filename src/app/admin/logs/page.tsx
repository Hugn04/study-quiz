import type { Metadata } from "next";

import AdminLogs from "./_components/AdminLogs";

export const metadata: Metadata = { title: "Nhật ký" };

export default function Page() {
  return <AdminLogs />;
}
