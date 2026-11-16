import type { Metadata } from "next";

import AdminExams from "./_components/AdminExams";

export const metadata: Metadata = { title: "Đề thi" };

export default function Page() {
  return <AdminExams />;
}
