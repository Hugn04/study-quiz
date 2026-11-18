"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faClock, faPenToSquare } from "@fortawesome/free-regular-svg-icons";
import {
  faCircleCheck,
  faCircleQuestion,
  faHeart,
  faSquarePollVertical,
  faThumbsUp,
  faTrashCan,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import FallbackImage from "@/components/FallbackImage";
import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import { Tooltip } from "@/components/ui/tooltip";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { Example } from "@/types/exam";
import { hasAvatarFrame } from "@/utils/roleController";

type CardExampleProps = {
  getExample?: () => void;
  className?: string;
  myExample?: boolean;
  example?: Example;
  /** Vị trí trong danh sách → trễ animation xuất hiện (hiệu ứng lần lượt). */
  index?: number;
};

/**
 * Lưới card dùng chung: PC (≥1025px) cố định 4 cột; tablet tự chia cột theo bề rộng
 * (card tối thiểu ~14rem); mobile 1 cột.
 */
export const EXAM_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4 p-5 lg:grid-cols-4 xsm:grid-cols-1 xsm:gap-2.5 xsm:p-3";

// Khung card dùng chung cho skeleton và card thật. `relative`: link tên đề phủ cả card.
const wrapperClass =
  "group relative flex h-full flex-col overflow-hidden rounded-2xl border border-solid border-disable bg-surface text-text xsm:grid xsm:grid-cols-[8.5rem_minmax(0,1fr)] xsm:gap-x-3 xsm:rounded-xl xsm:p-2.5";

// Mobile: ảnh nhỏ giữ tỉ lệ 16:9 (khớp khung cắt ảnh) ở cột trái.
const thumbClass =
  "relative block aspect-video w-full overflow-hidden bg-theme xsm:self-start xsm:rounded-lg";
const bodyClass =
  "flex flex-1 flex-col gap-1.5 px-3.5 pt-3 pb-3 xsm:min-w-0 xsm:gap-1 xsm:p-0";
// Mobile: footer trải 2 cột, đường kẻ thụt theo padding card.
const footerClass =
  "flex items-center justify-between gap-2 border-t border-solid border-disable px-3.5 py-2 xsm:col-span-2 xsm:mt-2.5 xsm:px-0 xsm:pt-2 xsm:pb-0";

const skeletonBlock = "rounded-md bg-black/8 dark:bg-white/10";

function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(wrapperClass, "animate-pulse", className)}>
      {/* Ảnh + nhãn số câu ở góc dưới trái. */}
      <div className={cn(thumbClass, "bg-black/8 dark:bg-white/10")}>
        <div className="absolute bottom-2 left-2 h-[1.125rem] w-14 rounded-md bg-black/10 dark:bg-white/10 xsm:bottom-1.5 xsm:left-1.5" />
      </div>
      <div className={bodyClass}>
        {/* Tên đề: 2 dòng như card thật. */}
        <div className="flex h-[2.75rem] flex-col justify-around xsm:h-10">
          <div className={cn(skeletonBlock, "h-4 w-11/12")} />
          <div className={cn(skeletonBlock, "h-4 w-3/5")} />
        </div>
        {/* Chip ngành + chip tín chỉ. */}
        <div className="flex gap-1.5">
          <div className={cn(skeletonBlock, "h-5 w-28 rounded-full")} />
          <div className={cn(skeletonBlock, "h-5 w-14 rounded-full")} />
        </div>
        {/* Lượt thi · lượt thích · ngày tạo. */}
        <div className="mt-auto flex items-center gap-3 pt-1 xsm:pt-0.5">
          <div className={cn(skeletonBlock, "h-3.5 w-9")} />
          <div className={cn(skeletonBlock, "h-3.5 w-7")} />
          <div className={cn(skeletonBlock, "ml-auto h-3.5 w-16")} />
        </div>
      </div>
      {/* Tác giả + 2 nút thích / yêu thích. */}
      <div className={footerClass}>
        <div className="flex items-center gap-2">
          <div
            className={cn(
              skeletonBlock,
              "h-6 w-6 rounded-full xsm:h-5 xsm:w-5",
            )}
          />
          <div className={cn(skeletonBlock, "h-3.5 w-20")} />
        </div>
        <div className="flex items-center gap-1">
          <div className={cn(skeletonBlock, "h-8 w-8 rounded-lg")} />
          <div className={cn(skeletonBlock, "h-8 w-8 rounded-lg")} />
        </div>
      </div>
    </div>
  );
}

// Tooltip bọc Button qua <span> để trigger luôn là 1 phần tử DOM đơn giản.
// `relative z-[1]`: nổi trên link phủ cả card để bấm / hover được.
function TipButton({
  content,
  className,
  children,
}: {
  content: string;
  className?: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip content={content} side="bottom">
      <span className={cn("relative z-[1] inline-flex", className)}>
        {children}
      </span>
    </Tooltip>
  );
}

/** 1234 → "1,2k" cho gọn trong card. */
const formatCount = (n: number) =>
  n >= 1000
    ? `${(n / 1000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })}k`
    : String(n);

function Stat({
  label,
  icon,
  value,
}: {
  label: string;
  icon: IconDefinition;
  value: number;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <span className="relative z-[1] inline-flex items-center gap-1 text-xs text-text/55 tabular-nums">
        <FontAwesomeIcon className="text-[0.6875rem]" icon={icon} />
        <span className="text-xs">{formatCount(value)}</span>
      </span>
    </Tooltip>
  );
}

// Nút icon tròn ở footer: hover nền nhạt, bấm thì "nảy".
const iconButtonClass =
  "h-8 w-8 transition-transform duration-150 active:scale-90 [&_svg]:text-sm";

export default function CardExample({
  getExample = () => {},
  className,
  myExample,
  example,
  index = 0,
}: CardExampleProps) {
  const { images: siteImages } = useSiteSettings();
  const router = useRouter();
  const { popupWarning, toastPromise } = useGlobalContext();
  const [isLike, setIsLike] = useState(!!example?.user_action.like);
  const [isHeart, setIsHeart] = useState(!!example?.user_action.favorited);
  const [countLike, setCountLike] = useState(example?.count_like ?? 0);
  const [prevExample, setPrevExample] = useState(example);

  // Đồng bộ lại state khi đổi example (thay useEffect([example]) bản cũ).
  if (prevExample !== example) {
    setPrevExample(example);
    setIsLike(!!example?.user_action.like);
    setIsHeart(!!example?.user_action.favorited);
    setCountLike(example?.count_like ?? 0);
  }

  if (!example) return <CardSkeleton className={className} />;

  const date = new Date(example.created_at);
  const dateText = `${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  // Đề cũ có thể chưa gán ngành (sector = null); 0 tín chỉ → không hiện.
  const sectorName = example.sector?.name;
  const creditsText = example.credits > 0 ? `${example.credits} tín chỉ` : "";
  const meta = [sectorName, creditsText].filter(Boolean).join(" · ");
  // Điểm cao nhất của tôi (null / thiếu = chưa làm hoặc chưa đăng nhập).
  const bestScore = example.user_action.best_score;

  const handleDelete = () => {
    popupWarning({
      message: "Bạn có chắc muốn xóa đề thi này không ?",
      accecpt: () => {
        const toastDelete = toastPromise("Đang xóa đề thi...");
        request
          .delete(`examples/${example.slug}`)
          .then(() => {
            toastDelete.success("Xóa thành công !");
            getExample();
          })
          .catch(() => {
            toastDelete.error("Xóa thất bại !");
          });
      },
    });
  };

  const handleLike = () => {
    request
      .put(`examples/${example.slug}/like`, { like: !isLike })
      .then(({ data }) => {
        setIsLike(data.like);
        setCountLike(data.count_like);
      })
      .catch((err) => {
        console.log(err);
        router.push(ROUTES.login);
      });
  };

  const handleHeart = () => {
    request
      .put(`examples/${example.slug}/favorite`, { favorited: !isHeart })
      .then(({ data }) => {
        setIsHeart(data.favorited);
      })
      .catch((err) => {
        console.log(err);
        router.push(ROUTES.login);
      });
  };

  return (
    <article
      className={cn(
        wrapperClass,
        // Xuất hiện lần lượt (fade + trượt lên ngắn, nhanh → mượt, không phải chờ).
        "animate-in duration-300 ease-out fade-in fill-mode-both slide-in-from-bottom-2",
        // Hover: nhấc card + bóng sâu hơn + viền cam nhạt.
        "transition-[translate,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/50",
        "motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        "xsm:hover:translate-y-0 xsm:hover:border-disable xsm:active:bg-theme/60",
        className,
      )}
      // Lệch nhau 30ms, tối đa ~0.25s → cả trang hiện gần như cùng lúc nhưng vẫn có nhịp.
      style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
    >
      <div className={thumbClass}>
        <FallbackImage
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          alt=""
          width={620}
          height={349}
          src={example.image}
          fallback={siteImages.defaultCard}
        />
        {/* Viền tối nhẹ phía dưới để nhãn số câu luôn đọc được trên mọi ảnh. */}
        <span className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/45 to-transparent" />
        <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white backdrop-blur-sm xsm:bottom-1.5 xsm:left-1.5">
          <FontAwesomeIcon
            className="text-[0.625rem]"
            icon={faCircleQuestion}
          />
          <span className="text-[0.6875rem]">{example.num_question} câu</span>
        </span>
        {/* Đã làm đề này: hiện kèm điểm cao nhất của tôi. */}
        {bestScore != null && (
          <span
            className="absolute top-2 right-2 flex items-center gap-1 rounded-md bg-emerald-600/90 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white backdrop-blur-sm xsm:top-1.5 xsm:right-1.5"
            title="Điểm cao nhất của bạn ở đề này"
          >
            <FontAwesomeIcon className="text-[0.625rem]" icon={faCircleCheck} />
            <span className="text-[0.6875rem] tabular-nums">
              Đã làm ·{" "}
              {bestScore.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}
            </span>
          </span>
        )}
        {/* Chỉ tác giả / quản trị thấy: đề bị ẩn, chờ duyệt, bị từ chối. */}
        {(example.hidden_at ||
          example.status === "pending" ||
          example.status === "rejected") && (
          <span className="absolute top-2 left-2 flex flex-col items-start gap-1 xsm:top-1.5 xsm:left-1.5">
            {example.status === "pending" && (
              <span
                className="rounded-md bg-sky-600 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white"
                title="Đề sẽ hiện công khai sau khi được quản trị viên duyệt"
              >
                Chờ duyệt
              </span>
            )}
            {example.status === "rejected" && (
              <span
                className="rounded-md bg-rose-600 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white"
                title={
                  example.review_note
                    ? `Lý do: ${example.review_note} — sửa đề để gửi duyệt lại`
                    : "Sửa đề để gửi duyệt lại"
                }
              >
                Bị từ chối
              </span>
            )}
            {example.hidden_at && (
              <span
                className="rounded-md bg-amber-500 px-1.5 py-0.5 text-[0.6875rem] font-semibold text-white"
                title={example.hidden_reason ?? "Đề đang bị quản trị ẩn"}
              >
                Đã bị ẩn
              </span>
            )}
          </span>
        )}
      </div>

      <div className={bodyClass}>
        <h3
          className="line-clamp-2 min-h-[2.75rem] text-[0.9375rem] leading-[1.375rem] font-semibold wrap-break-word xsm:min-h-0 xsm:text-sm xsm:leading-5"
          title={example.name}
        >
          {/* Link phủ cả card (after:inset-0) → bấm chỗ nào cũng vào đề. */}
          <Link
            href={ROUTES.examDetail(example.slug)}
            className="text-[0.9375rem] leading-[1.375rem] font-semibold transition-colors group-hover:text-primary after:absolute after:inset-0 after:content-[''] xsm:text-sm xsm:leading-5"
          >
            {example.name}
          </Link>
        </h3>

        {/* Đề bị từ chối: tác giả thấy lý do để sửa rồi gửi lại. */}
        {example.status === "rejected" && (
          <p className="line-clamp-2 rounded-md bg-rose-500/10 px-2 py-1 text-xs text-rose-700 dark:text-rose-400">
            {example.review_note
              ? `Bị từ chối: ${example.review_note}`
              : "Bị từ chối — sửa đề để gửi duyệt lại."}
          </p>
        )}

        {/* Chip ngành (dài thì cắt bớt) + chip tín chỉ (luôn hiện đủ, 0 tín chỉ thì ẩn). */}
        {meta && (
          <div className="flex min-w-0 items-center gap-1.5" title={meta}>
            {sectorName && (
              <span className="min-w-0 truncate rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary xsm:px-2 xsm:text-[0.6875rem]">
                {sectorName}
              </span>
            )}
            {creditsText && (
              <span className="shrink-0 rounded-full bg-theme px-2.5 py-0.5 text-xs font-medium text-text/65 xsm:px-2 xsm:text-[0.6875rem]">
                {creditsText}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto flex items-center gap-3 pt-1 xsm:pt-0.5">
          <Stat
            label="Số lượt thi"
            icon={faSquarePollVertical}
            value={example.count_test}
          />
          <Stat label="Lượt thích" icon={faThumbsUp} value={countLike} />
          <span className="ml-auto flex shrink-0 items-center gap-1 text-xs text-text/45 tabular-nums">
            <FontAwesomeIcon className="text-[0.6875rem]" icon={faClock} />
            <span className="text-xs">{dateText}</span>
          </span>
        </div>
      </div>

      <div className={footerClass}>
        {!myExample ? (
          <Link
            className="relative z-[1] flex min-w-0 items-center gap-2 text-text/75 transition-colors hover:text-primary"
            href={ROUTES.profile(example.user.uuid)}
          >
            <Avatar
              className="xsm:h-5! xsm:w-5!"
              url={example.user.avatar}
              size={24}
              framed={hasAvatarFrame(example.user.role)}
            />
            <span className="truncate text-xs font-medium">
              {example.user.name}
            </span>
          </Link>
        ) : (
          <span className="text-xs text-text/45">Đề của bạn</span>
        )}
        {myExample ? (
          <div className="flex shrink-0 items-center gap-0.5">
            {/* Mobile không hỗ trợ sửa đề → ẩn lối vào. */}
            <TipButton content="Sửa đề thi" className="xsm:hidden">
              <Button
                className={iconButtonClass}
                to={ROUTES.editExam(example.slug)}
                icon={faPenToSquare}
                iconColor="var(--primary)"
              />
            </TipButton>
            <TipButton content="Xóa">
              <Button
                className={iconButtonClass}
                onClick={handleDelete}
                icon={faTrashCan}
                iconColor="#f44c44"
              />
            </TipButton>
          </div>
        ) : (
          <div className="flex shrink-0 items-center gap-0.5">
            <TipButton content={isLike ? "Bỏ thích" : "Thích"}>
              <Button
                className={cn(iconButtonClass, isLike && "bg-[#067eff]/10")}
                icon={faThumbsUp}
                onClick={handleLike}
                iconColor={isLike ? "#067eff" : undefined}
              />
            </TipButton>
            <TipButton content={isHeart ? "Bỏ yêu thích" : "Yêu thích"}>
              <Button
                className={cn(iconButtonClass, isHeart && "bg-[#f93a52]/10")}
                icon={faHeart}
                onClick={handleHeart}
                iconColor={isHeart ? "#f93a52" : undefined}
              />
            </TipButton>
          </div>
        )}
      </div>
    </article>
  );
}
