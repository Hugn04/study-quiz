import type { Metadata } from "next";

import ExamList from "@/components/ExamList";

export const metadata: Metadata = {
  title: "Đề thi yêu thích",
};

export default function Page() {
  return <ExamList url="users/me/favorites" title="Đề thi yêu thích" />;
}
