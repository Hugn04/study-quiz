import type { Metadata } from "next";

import AdminReports from "./_components/AdminReports";

export const metadata: Metadata = { title: "Báo lỗi" };

export default function Page() {
  return <AdminReports />;
}
