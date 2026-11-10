import type { Metadata } from "next";

import ExamList from "@/components/ExamList";

export const metadata: Metadata = {
  title: "Đề thi của tôi",
};

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ExamList url="users/me/examples" searchParams={searchParams} />;
}
