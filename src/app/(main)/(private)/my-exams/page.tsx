import type { Metadata } from "next";

import ExamList from "@/components/ExamList";

export const metadata: Metadata = {
  title: "Đề thi của tôi",
};

export default function Page() {
  return <ExamList url="users/me/examples" title="Đề thi của tôi" />;
}
