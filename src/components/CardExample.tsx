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
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import Avatar from "@/components/Avatar";
import Button from "@/components/Button";
import { Tooltip } from "@/components/ui/tooltip";
import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";
import type { Example } from "@/types/exam";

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
  "grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4 p-5 xsm:grid-cols-1 xsm:gap-3 xsm:p-3";

// Khung card dùng chung cho skeleton và card thật.
const wrapperClass =
  "group flex h-full flex-col overflow-hidden rounded-[0.75rem] border border-solid border-disable bg-surface text-text shadow-[0_1px_2px_rgba(0,0,0,0.06)]";

const skeletonBlock = "rounded-md bg-black/8 dark:bg-white/10";

function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn(wrapperClass, "animate-pulse", className)}>
      <div className="aspect-video w-full bg-black/8 dark:bg-white/10" />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className={cn(skeletonBlock, "h-5 w-4/5")} />
        <div className={cn(skeletonBlock, "h-5 w-1/2")} />
        <div className="flex gap-2">
          <div className={cn(skeletonBlock, "h-5 w-16 rounded-full")} />
          <div className={cn(skeletonBlock, "h-5 w-24 rounded-full")} />
        </div>
        <div className="flex items-center gap-2">
          <div className={cn(skeletonBlock, "h-7 w-7 rounded-full")} />
          <div className={cn(skeletonBlock, "h-4 w-24")} />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-solid border-disable px-3 py-2">
        <div className={cn(skeletonBlock, "h-7 w-24 rounded-lg")} />
        <div className={cn(skeletonBlock, "h-8 w-16 rounded-lg")} />
      </div>
    </div>
  );
}

// Tooltip bọc Button qua <span> để trigger luôn là 1 phần tử DOM đơn giản.
function TipButton({
  content,
  children,
}: {
  content: string;
  children: React.ReactElement;
}) {
  return (
    <Tooltip content={content} side="bottom">
      <span className="inline-flex">{children}</span>
    </Tooltip>
  );
}

function Stat({
  label,
  icon,
  color,
  value,
}: {
  label: string;
  icon: IconDefinition;
  color: string;
  value: number;
}) {
  return (
    <Tooltip content={label} side="bottom">
      <span className="inline-flex items-center gap-1.5 text-xs text-text/70">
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
  const tags = [`${example.credits} tín chỉ`, example.sector?.name]
    // Đề cũ có thể chưa gán ngành (sector = null) → bỏ nhãn ngành.
    .filter((label): label is string => !!label);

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
        className,
      )}
      // Tối đa ~0.6s để danh sách dài không phải chờ.
      style={{ animationDelay: `${Math.min(index, 10) * 60}ms` }}
    >
      <Link
        href={ROUTES.previewExample(example.slug)}
        className="relative block aspect-video w-full overflow-hidden"
        aria-label={example.name}
      >
        <Image
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          alt={example.name}
          src={example.image || IMAGES.defaultCard}
          width={620}
          height={349}
          unoptimized={!!example.image}
        />
        <span className="absolute top-2 right-2 rounded-full bg-black/55 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
          {example.num_question} câu
        </span>
      </Link>

      <div className="flex flex-1 flex-col gap-2 p-3">
        <h3
          className="line-clamp-2 min-h-[2.5rem] text-sm leading-[1.25rem] font-semibold"
          title={example.name}
        >
          {example.name}
        </h3>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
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

        <div className="mt-auto flex items-center justify-between gap-2">
          {!myExample ? (
            <Link
              className="flex min-w-0 items-center gap-2 hover:text-primary"
              href={ROUTES.profile(example.user.slug)}
            >
              <Avatar
                url={example.user.avatar}
                size={24}
                frameUrl={example.user.role === "admin" ? IMAGES.frame : ""}
              />
              <span className="truncate text-xs font-medium">
                {example.user.name}
              </span>
            </Link>
          ) : (
            <span />
          )}
          <span className="flex shrink-0 items-center gap-1.5 text-xs text-text/60">
            <FontAwesomeIcon className="text-xs" icon={faClock} />
            <span className="text-xs">{`${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`}</span>
          </span>
        </div>

        <div className="flex items-center gap-3">
          <Stat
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
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-solid border-disable px-3 py-2">
        <Button
          className="h-7 rounded-lg px-2.5 [&_*]:text-xs"
          to={ROUTES.previewExample(example.slug)}
          variant="primary"
          leftIcon={faCirclePlay}
        >
          Xem đề thi
        </Button>
        {myExample ? (
          <div className="flex items-center gap-1">
            <TipButton content="Sửa đề thi">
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
