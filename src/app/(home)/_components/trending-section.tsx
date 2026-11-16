import {
  faCircleQuestion,
  faFire,
  faThumbtack,
  faUserPen,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";

import FallbackImage from "@/components/FallbackImage";
import Reveal from "@/components/Reveal";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";
import { getTrending } from "@/services/home";
import { getSiteSettings } from "@/services/settings";
import { resolveSiteImages } from "@/configs/siteImages";
import type { TrendingExample } from "@/types/exam";

import SectionHeader, { HomeSection, LoadError } from "./section-header";

const RANK_CLASS = [
  "bg-linear-to-br from-amber-300 to-amber-500 text-white",
  "bg-linear-to-br from-slate-300 to-slate-500 text-white",
  "bg-linear-to-br from-orange-300 to-orange-600 text-white",
];

const nf = new Intl.NumberFormat("vi-VN");

function TrendingCard({
  example,
  rank,
  featured,
  defaultCard,
}: {
  example: TrendingExample;
  /** Ảnh đề mặc định (cấu hình giao diện). */
  defaultCard: string;
  rank: number;
  featured?: boolean;
}) {
  const hot = example.month_attempts > 0;
  return (
    <Link
      href={ROUTES.previewExample(example.slug)}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-solid border-disable bg-surface text-text shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_1rem_2.5rem_rgba(0,0,0,0.1)] xsm:hover:translate-y-0",
        "h-full",
      )}
    >
      <div
        className={cn(
          "relative aspect-video w-full overflow-hidden",
          featured && "aspect-auto flex-1 xsm:aspect-video xsm:flex-none",
        )}
      >
        <FallbackImage
          alt={example.name}
          fill
          sizes="(max-width: 640px) 80vw, 40vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          src={example.image}
          fallback={defaultCard}
        />
        <div className="absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent" />
        {/* Vệt sáng lướt qua ảnh khi hover */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-linear-to-r from-transparent via-white/35 to-transparent transition-[left] duration-700 ease-out group-hover:left-[150%] motion-reduce:hidden"
        />
        <span
          className={cn(
            "absolute top-3 left-3 flex h-9 min-w-9 items-center justify-center rounded-xl px-2 text-sm font-bold shadow-lg",
            RANK_CLASS[rank - 1] ?? "bg-black/60 text-white backdrop-blur-sm",
          )}
        >
          {rank === 1 && (
            <span
              aria-hidden
              className="absolute inset-0 animate-ping rounded-xl bg-amber-400/50 [animation-duration:2s]"
            />
          )}
          <span className="relative text-sm font-bold">#{rank}</span>
        </span>
        {example.pinned && (
          <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-semibold text-white shadow-lg">
            <FontAwesomeIcon icon={faThumbtack} className="text-[0.625rem]" />
            <span className="text-xs">Đề chọn lọc</span>
          </span>
        )}
        <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
          <FontAwesomeIcon
            icon={hot ? faFire : faUserPen}
            className={hot ? "animate-pulse text-orange-400" : ""}
          />
          {hot
            ? `${nf.format(example.month_attempts)} lượt thi tháng này`
            : `${nf.format(example.count_test)} lượt thi`}
        </span>
      </div>
      <div className="flex flex-col gap-1.5 p-4">
        {example.sector && (
          <span className="w-fit truncate rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            {example.sector.name}
          </span>
        )}
        <h3
          className={cn(
            "line-clamp-2 font-semibold wrap-break-word transition-colors group-hover:text-primary",
            featured ? "text-xl xsm:text-base" : "text-base",
          )}
        >
          {example.name}
        </h3>
        <div className="flex items-center gap-3 text-xs text-text/55">
          <span className="truncate text-xs">{example.user?.name}</span>
          <span className="flex shrink-0 items-center gap-1 text-xs">
            <FontAwesomeIcon icon={faCircleQuestion} />
            {example.num_question} câu
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Đề được thi nhiều nhất từ đầu tháng (thiếu thì bù bằng đề phổ biến nhất). */
export default async function TrendingSection() {
  const [res, settings] = await Promise.all([
    getTrending(5),
    getSiteSettings(),
  ]);
  const { defaultCard } = resolveSiteImages(settings);
  const items = res?.data ?? [];
  if (res && items.length === 0) return null; // chưa có đề nào
  const month = Number(res?.month.split("-")[1]) || undefined;

  return (
    <HomeSection id="noi-bat" className="scroll-mt-4">
      <SectionHeader
        icon={faFire}
        eyebrow="Đang thịnh hành"
        title={`Đề nổi bật${month ? ` tháng ${month}` : " tháng này"}`}
        description="Những đề được các bạn làm nhiều nhất từ đầu tháng — bắt đầu từ đây nếu chưa biết ôn gì."
        href={`${ROUTES.exam}?sort=popular`}
      />
      {!res && <LoadError label="đề nổi bật" />}
      {/* Desktop: đề #1 to bên trái, các đề còn lại xếp lưới; mobile: dải cuộn ngang.
          Mobile: overflow-x-auto kéo theo overflow-y-auto → khoá trục Y và bỏ hiệu ứng trượt
          (translate) của Reveal/hover để không sinh thanh cuộn dọc; scroll-px giữ lề khi snap. */}
      <div className="grid grid-cols-4 gap-5 empty:hidden xsm:-mx-4 xsm:flex xsm:snap-x xsm:snap-mandatory xsm:scroll-px-4 xsm:gap-3 xsm:overflow-x-auto xsm:overflow-y-hidden xsm:overscroll-x-contain xsm:py-1 xsm:pl-4 xsm:after:block xsm:after:w-1 xsm:after:shrink-0 xsm:after:content-['']">
        {items.map((example, i) => (
          <Reveal
            key={example.slug}
            delay={i * 90}
            from={i === 0 ? "left" : "bottom"}
            className={cn(
              i === 0 && "col-span-2 row-span-2 xsm:col-span-1 xsm:row-span-1",
              "xsm:w-[78vw] xsm:shrink-0 xsm:translate-0! xsm:snap-start",
            )}
          >
            <TrendingCard
              example={example}
              rank={i + 1}
              featured={i === 0}
              defaultCard={defaultCard}
            />
          </Reveal>
        ))}
      </div>
    </HomeSection>
  );
}
