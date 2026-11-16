"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faClock, faPenToSquare } from "@fortawesome/free-regular-svg-icons";
import {
  faCirclePlay,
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
 * Lưới card dùng chung: tự chia cột theo bề rộng (card tối thiểu ~14rem),
 * khoảng cách đều; mobile 1 cột.
 */
export const EXAM_GRID_CLASS =
  "grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4 p-5 xsm:grid-cols-1 xsm:gap-2.5 xsm:p-3";

// Khung card dùng chung cho skeleton và card thật.
const wrapperClass =
  "group flex h-full flex-col overflow-hidden rounded-[0.75rem] border border-solid border-disable bg-surface text-text shadow-[0_1px_2px_rgba(0,0,0,0.06)] xsm:grid xsm:grid-cols-[9rem_minmax(0,1fr)] xsm:gap-x-3 xsm:rounded-xl xsm:p-3 xsm:pb-2.5";

// Mobile: ảnh nhỏ giữ tỉ lệ 16:9 (khớp khung cắt ảnh) ở cột trái.
const thumbClass =
  "relative block aspect-video w-full overflow-hidden xsm:self-start xsm:rounded-lg";
// Mobile: footer trải 2 cột, đường kẻ thụt theo padding card.
const footerClass =
  "flex items-center justify-between border-t border-solid border-disable px-3 py-2 xsm:col-span-2 xsm:mt-3 xsm:px-0 xsm:pt-2.5 xsm:pb-0";

const skeletonBlock = "rounded-md bg-black/8 dark:bg-white/10";

function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(wrapperClass, "animate-pulse", className)}>
      <div className={cn(thumbClass, "bg-black/8 dark:bg-white/10")} />
      <div className="flex flex-1 flex-col gap-2 p-3 xsm:gap-1 xsm:p-0">
        {/* Tên đề: 2 dòng × 1.25rem như card thật. */}
        <div className="flex h-10 flex-col justify-around">
          <div className={cn(skeletonBlock, "h-4 w-4/5")} />
          <div className={cn(skeletonBlock, "h-4 w-1/2")} />
        </div>
        <div className={cn(skeletonBlock, "hidden h-3.5 w-2/3 xsm:block")} />
        <div className="flex gap-2 xsm:hidden">
          <div className={cn(skeletonBlock, "h-5 w-16 rounded-full")} />
          <div className={cn(skeletonBlock, "h-5 w-24 rounded-full")} />
        </div>
        <div className="mt-auto flex items-center gap-2">
          <div
            className={cn(
              skeletonBlock,
              "h-6 w-6 rounded-full xsm:h-5 xsm:w-5",
            )}
          />
          <div className={cn(skeletonBlock, "h-4 w-24")} />
        </div>
        {/* Dòng chỉ số (mobile nằm ở footer). */}
        <div className={cn(skeletonBlock, "h-4 w-32 xsm:hidden")} />
      </div>
      <div className={footerClass}>
        <div
          className={cn(skeletonBlock, "h-7 w-24 rounded-lg xsm:h-4 xsm:w-20")}
        />
        <div className={cn(skeletonBlock, "h-8 w-[4.25rem] rounded-lg")} />
      </div>
    </div>
  );
}

// Tooltip bọc Button qua <span> để trigger luôn là 1 phần tử DOM đơn giản.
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
      <span className={cn("inline-flex", className)}>{children}</span>
    </Tooltip>
  );
}

function Stat({
  label,
  icon,
  color,
  value,
  className,
}: {
  label: string;
  icon: IconDefinition;
  color: string;
  value: number;
  className?: string;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <span
        className={cn(
          "inline-flex items-center gap-1.5 text-xs text-text/70",
          className,
        )}
      >
        <FontAwesomeIcon className="text-xs" color={color} icon={icon} />
        <span className="text-xs">{value}</span>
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
  const tags = [`${example.credits} tín chỉ`, example.sector?.name]
    // Đề cũ có thể chưa gán ngành (sector = null) → bỏ nhãn ngành.
    .filter((label): label is string => !!label);

  const stats = (
    <>
      {/* Mobile: số câu đã có badge trên ảnh. */}
      <Stat
        className="xsm:hidden"
        label="Số câu hỏi"
        icon={faCircleQuestion}
        color="#fca218"
        value={example.num_question}
      />
      <Stat
        label="Số lượt thi"
        icon={faSquarePollVertical}
        color="#2cb44c"
        value={example.count_test}
      />
      <Stat
        label="Lượt thích"
        icon={faThumbsUp}
        color="rgb(10, 143, 220)"
        value={countLike}
      />
    </>
  );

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
        // Xuất hiện lần lượt (fade + trượt lên).
        "animate-in duration-500 ease-out fade-in fill-mode-both slide-in-from-bottom-4",
        // Hover: nhấc card + bóng sâu hơn + viền cam nhạt.
        "transition-[translate,box-shadow,border-color] hover:-translate-y-1 hover:border-primary/40 hover:shadow-[0_0.75rem_1.75rem_-0.5rem_rgba(0,0,0,0.18)]",
        "motion-reduce:animate-none motion-reduce:transition-none motion-reduce:hover:translate-y-0",
        "xsm:hover:translate-y-0 xsm:hover:border-disable xsm:hover:shadow-[0_1px_2px_rgba(0,0,0,0.06)] xsm:active:bg-theme/60",
        className,
      )}
      // Tối đa ~0.6s để danh sách dài không phải chờ.
      style={{ animationDelay: `${Math.min(index, 10) * 60}ms` }}
    >
      <Link
        href={ROUTES.previewExample(example.slug)}
        className={thumbClass}
        aria-label={example.name}
      >
        <FallbackImage
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          alt={example.name}
          width={620}
          height={349}
          src={example.image}
          fallback={siteImages.defaultCard}
        />
        <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm xsm:top-auto xsm:right-auto xsm:bottom-1.5 xsm:left-1.5 xsm:rounded-md xsm:px-1.5">
          {example.num_question} câu
        </span>
        {/* Chỉ tác giả / quản trị thấy được đề bị ẩn */}
        {example.hidden_at && (
          <span
            className="absolute top-2 left-2 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white shadow"
            title={example.hidden_reason ?? "Đề đang bị quản trị ẩn"}
          >
            Đã bị ẩn
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3 xsm:min-w-0 xsm:gap-1 xsm:p-0">
        <h3
          className="line-clamp-2 min-h-[2.5rem] text-sm leading-[1.25rem] font-semibold wrap-break-word xsm:min-h-0 xsm:text-[0.9375rem] xsm:leading-[1.3rem]"
          title={example.name}
        >
          <Link
            href={ROUTES.previewExample(example.slug)}
            className="text-sm leading-[1.25rem] font-semibold transition-colors hover:text-primary xsm:text-[0.9375rem] xsm:leading-[1.3rem]"
          >
            {example.name}
          </Link>
        </h3>

        {tags.length > 0 && (
          <p className="hidden truncate text-xs text-text/55 xsm:block">
            {tags.join(" · ")}
          </p>
        )}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 xsm:hidden">
            {tags.map((label) => (
              <span
                key={label}
                className="max-w-[10rem] truncate rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
              >
                {label}
              </span>
            ))}
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 xsm:pt-1">
          {!myExample ? (
            <Link
              className="flex min-w-0 items-center gap-2 hover:text-primary xsm:gap-1.5"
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
            <span />
          )}
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-text/60 xsm:hidden">
            <FontAwesomeIcon className="text-xs" icon={faClock} />
            <span className="text-xs">{dateText}</span>
          </span>
        </div>

        <div className="flex items-center gap-3 xsm:hidden">{stats}</div>
      </div>

      <div className={footerClass}>
        {/* Mobile: ảnh + tên đã là link → thay nút "Xem đề thi" bằng các chỉ số. */}
        <div className="hidden items-center gap-3 xsm:flex">
          {stats}
          <span className="flex items-center gap-1.5 text-xs text-text/60">
            <FontAwesomeIcon className="text-xs" icon={faClock} />
            <span className="text-xs">{dateText}</span>
          </span>
        </div>
        <Button
          className="h-7 rounded-lg px-2.5 xsm:hidden [&_*]:text-xs"
          to={ROUTES.previewExample(example.slug)}
          variant="primary"
          leftIcon={faCirclePlay}
        >
          Xem đề thi
        </Button>
        {myExample ? (
          <div className="flex items-center gap-1">
            {/* Mobile không hỗ trợ sửa đề → ẩn lối vào. */}
            <TipButton content="Sửa đề thi" className="xsm:hidden">
              <Button
                className={iconButtonClass}
                to={ROUTES.editExample(example.slug)}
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
          <div className="flex items-center gap-1">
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
