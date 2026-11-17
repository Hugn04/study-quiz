import type { Metadata } from "next";

import AdminApprovals from "./_components/AdminApprovals";

export const metadata: Metadata = { title: "Duyệt đề" };

export default function Page() {
  return <AdminApprovals />;
}
