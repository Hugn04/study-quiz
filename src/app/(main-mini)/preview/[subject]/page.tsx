import type { Metadata } from "next";
import { Suspense } from "react";

import Loading from "@/components/Loading";
import { getExamPreview } from "@/services/exam";

import PreviewExample from "./_components/PreviewExample";

type Props = { params: Promise<{ subject: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject } = await params;
  const data = await getExamPreview(subject);
  return { title: data?.contest.name ?? "Xem trước đề thi" };
}

async function PreviewData({ params }: Props) {
  const { subject } = await params;
  const initialData = await getExamPreview(subject);
  return <PreviewExample initialData={initialData} />;
}

export default function Page({ params }: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex w-full justify-center py-10">
          <Loading />
        </div>
      }
    >
      <PreviewData params={params} />
    </Suspense>
  );
}
