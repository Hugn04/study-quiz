import type { Metadata } from "next";

import ExamList from "@/components/ExamList";

export const metadata: Metadata = {
  title: "Đề thi yêu thích",
};

export default function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return <ExamList url="users/me/favorites" searchParams={searchParams} />;
}
