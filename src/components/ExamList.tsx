import Link from "next/link";
import { Suspense } from "react";
import {
  ChevronRight,
  FilePen,
  Heart,
  History,
  LibraryBig,
  type LucideIcon,
  Plus,
} from "lucide-react";

import ROUTES from "@/configs/routes";
import PageExample, { ExamListSkeleton } from "@/components/PageExample";
import type { ExamListUrl } from "@/services/exam";

type Crumb = { label: string; href?: string };

/** Tên + mô tả + đường dẫn của từng trang danh sách (khớp tên mục trên header). */
const PAGE_INFO: Record<
  ExamListUrl,
  { title: string; description: string; crumbs: Crumb[] }
> = {
  examples: {
    title: "Tất cả đề thi",
    description: "Đề thi trắc nghiệm theo ngành, lọc theo ngành và số câu.",
    crumbs: [{ label: "Đề thi" }],
  },
  "users/me/done-examples": {
    title: "Đề thi đã làm",
    description: "Các đề bạn đã làm, đề làm gần nhất ở trên cùng.",
    crumbs: [{ label: "Đề thi", href: ROUTES.exams }, { label: "Đã làm" }],
  },
  "users/me/favorites": {
    title: "Đề thi yêu thích",
    description: "Các đề bạn đã lưu để ôn lại sau.",
    crumbs: [{ label: "Đề thi", href: ROUTES.exams }, { label: "Yêu thích" }],
  },
  "users/me/examples": {
    title: "Đề thi của tôi",
    description: "Các đề bạn đã tạo: sửa, ẩn hoặc theo dõi trạng thái duyệt.",
    crumbs: [{ label: "Đề thi của tôi" }],
  },
};

/** Icon trang trí bên phải banner của từng trang. */
const PAGE_ICON: Record<ExamListUrl, LucideIcon> = {
  examples: LibraryBig,
  "users/me/done-examples": History,
  "users/me/favorites": Heart,
  "users/me/examples": FilePen,
};

/** Banner đầu trang: đường dẫn + tên trang → người dùng biết đang ở đâu. */
function PageHeading({ url }: { url: ExamListUrl }) {
  const { title, description, crumbs } = PAGE_INFO[url];
  const Icon = PAGE_ICON[url];
  const trail: Crumb[] = [{ label: "Trang chủ", href: ROUTES.home }, ...crumbs];
  return (
    <div className="px-6 pt-6 xsm:px-3 xsm:pt-3">
      <header className="relative isolate flex items-center gap-6 overflow-hidden rounded-2xl border border-solid border-primary/15 bg-linear-to-br from-primary/12 via-primary/5 to-transparent px-8 py-7 xsm:px-4 xsm:py-5">
        {/* Trang trí: vòng tròn mờ + icon lớn ở góc phải. */}
        <div
          aria-hidden
          className="absolute -top-16 -right-10 -z-10 size-56 rounded-full bg-primary/10 blur-2xl"
        />
        <Icon
          aria-hidden
          strokeWidth={1.25}
          className="absolute right-8 -bottom-6 -z-10 size-36 -rotate-12 text-primary/15 xsm:right-2 xsm:size-24"
        />
        <div className="min-w-0 flex-1">
          <BannerText title={title} description={description} trail={trail} />
        </div>
        {url === "users/me/examples" && (
          <Link
            href={ROUTES.createExam}
            className="hidden h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-opacity hover:opacity-90 lg:flex"
          >
            <Plus className="size-4" />
            Tạo đề mới
          </Link>
        )}
      </header>
    </div>
  );
}

function BannerText({
  title,
  description,
  trail,
}: {
  title: string;
  description: string;
  trail: Crumb[];
}) {
  return (
    <>
      <nav aria-label="Đường dẫn">
        <ol className="flex flex-wrap items-center gap-1 text-sm text-text/50">
          {trail.map((crumb, i) => (
            <li key={crumb.label} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="size-3.5 text-text/30" />}
              {crumb.href ? (
                <Link
                  href={crumb.href}
                  className="transition-colors hover:text-primary"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current="page" className="font-medium text-text/80">
                  {crumb.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <h1 className="mt-2 text-[1.75rem] leading-tight font-bold tracking-tight xsm:text-xl">
        {title}
      </h1>
      <p className="mt-1.5 max-w-[36rem] text-sm text-text/60">{description}</p>
    </>
  );
}

/**
 * Danh sách đề (/exams, /my-exams, /favorites, /done-exams) — render phía CLIENT: trang hiện
 * khung ngay, PageExample tự gọi API theo URL (?search, ?sector, ?page...).
 * Suspense: PageExample đọc useSearchParams (Cache Components yêu cầu ranh giới).
 */
export default function ExamList({ url }: { url: ExamListUrl }) {
  return (
    <>
      <PageHeading url={url} />
      <Suspense fallback={<ExamListSkeleton />}>
        <PageExample url={url} />
      </Suspense>
    </>
  );
}
