import type { Metadata } from "next";

import ExamList from "@/components/ExamList";

export const metadata: Metadata = {
  title: "Đề thi đã làm",
};

export default function Page() {
  return <ExamList url="users/me/done-examples" title="Đề thi đã làm" />;
}
