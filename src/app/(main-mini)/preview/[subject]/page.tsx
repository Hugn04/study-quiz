import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import JsonLd from "@/components/JsonLd";
import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";
import {
  absoluteUrl,
  clampDescription,
  pageMetadata,
  shareImageUrl,
  SITE,
  stripHtml,
} from "@/configs/seo";
import { getExamPreview } from "@/services/exam";
import type { ExamPreview } from "@/types/exam";

import PreviewExample from "./_components/PreviewExample";

type Props = { params: Promise<{ subject: string }> };

const nf = new Intl.NumberFormat("vi-VN");

/** Mô tả đề cho Google / thẻ chia sẻ: ngành, số câu, lượt thi, tác giả. */
function describe(exam: ExamPreview) {
  const parts = [
    `Đề thi trắc nghiệm "${exam.name}"`,
    exam.sector?.name ? ` ngành ${exam.sector.name}` : "",
    `: ${nf.format(exam.num_question)} câu hỏi`,
    exam.count_test > 0 ? `, ${nf.format(exam.count_test)} lượt thi` : "",
    exam.user?.name ? `, biên soạn bởi ${exam.user.name}` : "",
    `. Làm thử online miễn phí, chấm điểm và xem giải thích đáp án ngay trên ${SITE.name}.`,
  ];
  return clampDescription(parts.join(""));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { subject } = await params;
  const data = await getExamPreview(subject);
  if (!data)
    return { title: "Không tìm thấy đề thi", robots: { index: false } };

  const { exam } = data;
  return pageMetadata({
    title: exam.name,
    description: describe(exam),
    path: ROUTES.previewExample(exam.slug),
    type: "article",
    // Ảnh bìa của đề (cắt 1200×630); đề chưa có ảnh → ảnh chia sẻ mặc định (admin đặt).
    image: exam.image?.startsWith("http")
      ? {
          url: shareImageUrl(exam.image),
          ...(exam.image.includes("res.cloudinary.com") && {
            width: 1200,
            height: 630,
          }),
          alt: exam.name,
        }
      : { ...SITE.ogImage, alt: exam.name },
  });
}

/** schema.org: đề trắc nghiệm (Quiz, kèm câu hỏi mẫu) + breadcrumb. */
function examJsonLd(exam: ExamPreview) {
  const url = absoluteUrl(ROUTES.previewExample(exam.slug));
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Quiz",
        "@id": `${url}#quiz`,
        url,
        name: exam.name,
        description: describe(exam),
        inLanguage: "vi",
        educationalUse: "assessment",
        learningResourceType: "Quiz",
        isAccessibleForFree: true,
        ...(exam.image && { image: exam.image }),
        ...(exam.sector?.name && {
          about: { "@type": "Thing", name: exam.sector.name },
        }),
        ...(exam.user?.name && {
          author: { "@type": "Person", name: exam.user.name },
        }),
        dateCreated: exam.created_at,
        dateModified: exam.updated_at,
        publisher: { "@id": absoluteUrl("/#organization") },
        interactionStatistic: [
          {
            "@type": "InteractionCounter",
            interactionType: "https://schema.org/LikeAction",
            userInteractionCount: exam.count_like,
          },
        ],
        hasPart: (exam.sample ?? []).map((q) => ({
          "@type": "Question",
          name: clampDescription(stripHtml(q.name), 300),
          eduQuestionType: "Multiple choice",
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Trang chủ",
            item: absoluteUrl("/"),
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Đề thi",
            item: absoluteUrl(ROUTES.exam),
          },
          { "@type": "ListItem", position: 3, name: exam.name, item: url },
        ],
      },
    ],
  };
}

async function PreviewData({ params }: Props) {
  const { subject } = await params;
  const initialData = await getExamPreview(subject);
  if (!initialData) notFound();
  return (
    <>
      <JsonLd data={examJsonLd(initialData.exam)} />
      <PreviewExample initialData={initialData} />
    </>
  );
}

/**
 * Xem trước đề — CÔNG KHAI (khách + Google): SSR thông tin đề, cấu trúc, câu hỏi mẫu, bảng
 * xếp hạng. Làm bài mới cần đăng nhập.
 */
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
