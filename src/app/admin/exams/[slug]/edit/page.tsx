import type { Metadata } from "next";
import { Suspense } from "react";

import AdminEditExam from "./_components/AdminEditExam";

export const metadata: Metadata = { title: "Sửa đề thi" };

export default function Page() {
  return (
    <Suspense fallback={null}>
      <AdminEditExam />
    </Suspense>
  );
}
