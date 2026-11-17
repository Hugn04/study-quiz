import type { Metadata } from "next";

import ROUTES from "@/configs/routes";
import { pageMetadata } from "@/configs/seo";

import ExamList from "@/components/ExamList";

export const metadata: Metadata = pageMetadata({
  title: "Đề thi trắc nghiệm theo ngành",
  description:
    "Danh sách đề thi trắc nghiệm của sinh viên HUBT: lọc theo ngành, số câu, độ phổ biến. Làm thử online miễn phí, chấm điểm và giải thích đáp án ngay.",
  path: ROUTES.exams,
});

export default function Page() {
  return <ExamList url="examples" title="Đề thi trắc nghiệm theo ngành" />;
}
