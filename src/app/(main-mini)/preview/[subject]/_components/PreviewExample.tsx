"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faCircleQuestion,
  faClock,
  faPenToSquare,
  faThumbsUp,
} from "@fortawesome/free-regular-svg-icons";
import {
  faBolt,
  faCircleInfo,
  faLayerGroup,
  faLink,
  faRankingStar,
  faShuffle,
  faSquarePollVertical,
  faTrophy,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import Link from "next/link";
import type { AxiosError } from "axios";
import { notFound, useParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useSiteSettings } from "@/hooks/useSiteSettings";
import FallbackImage from "@/components/FallbackImage";
import Avatar from "@/components/Avatar";
import Loading from "@/components/Loading";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type { ExamPreview, MyScore, Score } from "@/types/exam";
import copyTextToClipboard from "@/utils/copyTextToClipboard";
import { hasAvatarFrame } from "@/utils/roleController";

import ItemRank from "./ItemRank";
import PopupStart from "./PopupStart";
import QuestionPreview from "./QuestionPreview";

export type PreviewInitialData = {
  scores: Score[];
  myScore: MyScore | null;
  exam: ExamPreview;
} | null;

// min-w-0: trên mobile các section là ô lưới trực tiếp → không để nội dung dài làm tràn ngang.
const card =
  "min-w-0 rounded-2xl border border-solid border-disable bg-surface";

/** Mobile: bảng xếp hạng hiện từng này người, bấm "Xem tất cả" để mở rộng. */
const MOBILE_RANK_LIMIT = 5;

function CardTitle({
  icon,
  children,
  extra,
}: {
  icon: IconDefinition;
  children: ReactNode;
  extra?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-base font-semibold">
        <FontAwesomeIcon className="text-sm text-primary" icon={icon} />
        <span className="text-base font-semibold">{children}</span>
      </h2>
      {extra}
    </div>
  );
}

function Stat({
  icon,
  color,
  value,
  label,
  shortLabel,
}: {
  icon: IconDefinition;
  color: string;
  value: ReactNode;
  label: string;
  /** Nhãn ngắn cho mobile (4 ô 1 hàng). */
  shortLabel?: string;
}) {
  return (
    // Mobile: ô dọc nhỏ, 4 ô trên 1 hàng.
    <div className="flex items-center gap-3 rounded-xl bg-theme/60 px-3 py-2.5 xsm:flex-col xsm:gap-1 xsm:px-1 xsm:py-2 xsm:text-center">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg xsm:h-7 xsm:w-7"
        style={{ backgroundColor: `${color}1f`, color }}
      >
        <FontAwesomeIcon className="text-sm xsm:text-xs" icon={icon} />
      </span>
      <span className="flex min-w-0 flex-col xsm:items-center">
        <span className="text-base leading-tight font-semibold tabular-nums">
          {value}
        </span>
        <span className="truncate text-xs text-text/60 xsm:hidden">
          {label}
        </span>
        <span className="hidden truncate text-xs text-text/60 xsm:block">
          {shortLabel ?? label}
        </span>
      </span>
    </div>
  );
}

const TIPS = [
  {
    icon: faShuffle,
    text: "Bật đảo câu hỏi / đáp án ở lần thi thứ hai trở đi để chắc chắn bạn nhớ nội dung chứ không nhớ vị trí.",
  },
  {
    icon: faBolt,
    text: "Trong lúc thi có thể chọn tự động chuyển câu sau khi trả lời để làm nhanh hơn.",
  },
  {
    icon: faTrophy,
    text: "Điểm tính trên thang 10. Điểm cao nhất của bạn sẽ được ghi lên bảng xếp hạng.",
  },
];

const formatDate = (value?: string) => {
  if (!value) return "";
  const d = new Date(value);
  return `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;
};

export default function PreviewExample({
  initialData = null,
}: {
  /** Dữ liệu đã fetch ở server (SSR). `null` → client tự fetch. */
  initialData?: PreviewInitialData;
}) {
  const { images: siteImages } = useSiteSettings();
  const { subject } = useParams<{ subject: string }>();
  const { user } = useAuth();

  const [scores, setScores] = useState<Score[]>(initialData?.scores ?? []);
  const [myScore, setMyScore] = useState<MyScore | null>(
    initialData?.myScore ?? null,
  );
  const [example, setExample] = useState<ExamPreview | undefined>(
    initialData?.exam,
  );
  const [notFoundExam, setNotFoundExam] = useState(false);
  const [showAllRank, setShowAllRank] = useState(false);
  // Đề đã có dữ liệu (từ server) → không fetch lại lần đầu.
  const loadedSubject = useRef<string | null>(initialData ? subject : null);

  useEffect(() => {
    if (loadedSubject.current === subject) return;
    loadedSubject.current = subject;
    const fetchData = async () => {
      try {
        const [scoreRes, examRes] = await Promise.all([
          request.get(`examples/${subject}/leaderboard`),
          request.get<ExamPreview>(`examples/${subject}/preview`),
        ]);
        setScores(scoreRes.data.scores);
        setMyScore(scoreRes.data.user_score);
        setExample(examRes.data);
      } catch (err) {
        console.error(err);
        if ((err as AxiosError).response?.status === 404) setNotFoundExam(true);
      }
    };
    fetchData();
  }, [subject]);

  if (notFoundExam) notFound();
  if (!example) {
    return (
      <div className="flex w-full justify-center py-10">
        <Loading />
      </div>
    );
  }

  const isOwner = !!user && user.id === example.user_id;
  const parts = example.parts ?? [];
  const totalQuestions =
    parts.reduce((t, p) => t + p.questions_count, 0) || example.num_question;
  const maxPart = Math.max(1, ...parts.map((p) => p.questions_count));
  const bestScore = scores[0]?.score;

  return (
    <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-5 p-6 text-text xsm:gap-3 xsm:p-3">
      {example.hidden_at && (
        <div className="rounded-xl border border-solid border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm">
          <b className="text-sm">Đề này đang bị quản trị ẩn</b> — chỉ bạn và
          quản trị viên nhìn thấy.
          {example.hidden_reason && (
            <span className="mt-1 block text-sm text-text/70">
              Lý do: {example.hidden_reason}
            </span>
          )}
        </div>
      )}
      {/* ---------- Đầu trang ---------- */}
      {/* Mobile: ảnh tràn sát mép thẻ, nội dung có padding riêng. */}
      <section
        className={cn(
          card,
          "flex gap-6 p-5 xlg:flex-col xsm:gap-3.5 xsm:overflow-hidden xsm:p-0",
        )}
      >
        <div className="relative aspect-video w-[24rem] shrink-0 overflow-hidden rounded-xl xlg:w-full xsm:rounded-none">
          <FallbackImage
            alt={example.name}
            fill
            sizes="(max-width: 1024px) 100vw, 400px"
            className="object-cover"
            priority
            src={example.image}
            fallback={siteImages.defaultCard}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 xsm:gap-3 xsm:px-4 xsm:pb-4">
          <div className="flex flex-wrap gap-2">
            {example.sector?.name && (
              <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                {example.sector.name}
              </span>
            )}
            <span className="rounded-full bg-theme px-2.5 py-1 text-xs font-medium text-text/70">
              {example.credits} tín chỉ
            </span>
            {parts.length > 1 && (
              <span className="rounded-full bg-theme px-2.5 py-1 text-xs font-medium text-text/70">
                {parts.length} phần
              </span>
            )}
          </div>

          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight wrap-break-word xsm:text-xl">
            {example.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              href={ROUTES.profile(example.user.uuid)}
              className="flex min-w-0 items-center gap-2 hover:text-primary"
            >
              <Avatar
                url={example.user.avatar}
                size={28}
                framed={hasAvatarFrame(example.user.role)}
              />
              <span className="truncate text-sm font-medium">
                {example.user.name}
              </span>
            </Link>
            <span className="flex items-center gap-1.5 text-text/50">
              <FontAwesomeIcon className="text-xs" icon={faClock} />
              <span className="text-xs xsm:text-sm">
                Tạo ngày {formatDate(example.created_at)}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 xlg:grid-cols-2 xsm:grid-cols-4 xsm:gap-1.5">
            <Stat
              icon={faCircleQuestion}
              color="#fca218"
              value={example.num_question}
              label="Câu hỏi"
            />
            <Stat
              icon={faSquarePollVertical}
              color="#2cb44c"
              value={example.count_test}
              label="Lượt thi"
            />
            <Stat
              icon={faThumbsUp}
              color="#0a8fdc"
              value={example.count_like}
              label="Lượt thích"
            />
            <Stat
              icon={faTrophy}
              color="#e5a400"
              value={bestScore ?? "–"}
              label="Điểm cao nhất"
              shortLabel="Cao nhất"
            />
          </div>

          {/* Mobile: các nút chuyển xuống thanh dính đáy màn hình. */}
          <div className="mt-auto flex flex-wrap items-center gap-2 xsm:hidden">
            <PopupStart
              slug={subject}
              examName={example.name}
              numQuestion={example.num_question}
            >
              Bắt đầu thi
            </PopupStart>
            <button
              type="button"
              onClick={() => copyTextToClipboard(window.location.href)}
              className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-solid border-disable bg-surface px-4 text-text transition-colors hover:bg-theme"
            >
              <FontAwesomeIcon className="text-sm" icon={faLink} />
              <span className="text-sm font-medium">Sao chép link</span>
            </button>
            {/* Mobile không hỗ trợ sửa đề → ẩn nút. */}
            {isOwner && (
              <Link
                href={ROUTES.editExample(subject)}
                className="flex h-11 items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-4 text-text transition-colors hover:bg-theme xsm:hidden"
              >
                <FontAwesomeIcon className="text-sm" icon={faPenToSquare} />
                <span className="text-sm font-medium">Sửa đề</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Mobile: 2 cột "tan" ra (contents) để xếp lại thứ tự:
          xếp hạng → cấu trúc đề → xem trước câu hỏi → mẹo. */}
      <div className="grid grid-cols-[1fr_22rem] items-start gap-5 xlg:grid-cols-1 xsm:gap-3">
        {/* ---------- Cột trái ---------- */}
        <div className="flex min-w-0 flex-col gap-5 xsm:contents">
          {parts.length > 0 && (
            <section className={cn(card, "p-5 xsm:order-2 xsm:p-4")}>
              <CardTitle
                icon={faLayerGroup}
                extra={
                  <span className="text-xs text-text/50 xsm:text-sm">
                    {totalQuestions} câu
                  </span>
                }
              >
                Cấu trúc đề
              </CardTitle>
              <ul className="flex flex-col gap-3">
                {parts.map((part, index) => (
                  <li key={index} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {part.name || `Phần ${index + 1}`}
                      </span>
                      <span className="shrink-0 text-xs text-text/60 tabular-nums xsm:text-sm">
                        {part.questions_count} câu
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-theme">
                      <div
                        className="h-full rounded-full bg-primary/70"
                        style={{
                          width: `${(part.questions_count / maxPart) * 100}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={cn(card, "min-w-0 p-5 xsm:order-3 xsm:p-4")}>
            <CardTitle icon={faCircleQuestion}>Xem trước câu hỏi</CardTitle>
            <QuestionPreview
              questions={example.sample ?? []}
              total={totalQuestions}
            />
          </section>
        </div>

        {/* ---------- Cột phải ---------- */}
        <div className="flex min-w-0 flex-col gap-5 xsm:contents">
          <section className={cn(card, "p-5 xsm:order-1 xsm:p-4")}>
            <CardTitle
              icon={faRankingStar}
              extra={
                scores.length > 0 && (
                  <span className="text-xs text-text/50 xsm:text-sm">
                    Top {scores.length}
                  </span>
                )
              }
            >
              Bảng xếp hạng
            </CardTitle>

            {/* Thứ hạng của tôi */}
            <div className="mb-3 flex items-center gap-3 rounded-xl bg-gradient-to-r from-primary/15 to-primary/5 p-3">
              <Avatar
                url={myScore?.user.avatar ?? user?.avatar ?? ""}
                size={44}
                framed={hasAvatarFrame(myScore?.user.role ?? user?.role)}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-xs text-text/60 xsm:text-sm">
                  Thứ hạng của bạn
                </span>
                <span className="text-base font-semibold">
                  {myScore?.ranking
                    ? `#${myScore.ranking}`
                    : user
                      ? "Chưa có"
                      : "Đăng nhập để xếp hạng"}
                </span>
              </div>
              {myScore && (
                <span className="text-lg font-bold text-primary tabular-nums">
                  {myScore.score}
                  <span className="text-xs font-normal text-text/50"> đ</span>
                </span>
              )}
            </div>

            {scores.length > 0 ? (
              // Mobile: không cuộn lồng trong trang — rút gọn top 5 + nút mở rộng.
              <div className="-mx-2 flex max-h-[26rem] flex-col gap-0.5 overflow-y-auto overscroll-contain xsm:max-h-none xsm:overflow-visible">
                {scores.map((item, index) => (
                  <ItemRank
                    key={item.id ?? index}
                    className={cn(
                      !showAllRank &&
                        index >= MOBILE_RANK_LIMIT &&
                        "xsm:hidden",
                    )}
                    point={item.score}
                    userInfo={item.user}
                    rank={index + 1}
                    isMe={!!user && item.user_id === user.id}
                  >
                    <Link
                      href={ROUTES.profile(item.user.uuid)}
                      className="hover:text-primary"
                    >
                      {item.user.name}
                    </Link>
                  </ItemRank>
                ))}
                {scores.length > MOBILE_RANK_LIMIT && (
                  <button
                    type="button"
                    onClick={() => setShowAllRank((v) => !v)}
                    className="mx-2 mt-1 hidden h-10 cursor-pointer items-center justify-center rounded-lg bg-theme text-sm font-medium text-text/70 active:bg-disable xsm:flex"
                  >
                    {showAllRank ? "Thu gọn" : `Xem tất cả (${scores.length})`}
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <FontAwesomeIcon
                  className="text-3xl text-[#f8cc3b]"
                  icon={faTrophy}
                />
                <p className="text-sm font-medium">Chưa có ai làm đề này</p>
                <p className="text-xs text-text/50 xsm:text-sm">
                  Hãy là người đầu tiên ghi tên lên bảng xếp hạng!
                </p>
              </div>
            )}
          </section>

          <section className={cn(card, "p-5 xsm:order-4 xsm:p-4")}>
            <CardTitle icon={faCircleInfo}>Mẹo làm bài</CardTitle>
            <ul className="flex flex-col gap-3">
              {TIPS.map((tip) => (
                <li key={tip.text} className="flex gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FontAwesomeIcon className="text-xs" icon={tip.icon} />
                  </span>
                  <span className="text-sm leading-relaxed text-text/80">
                    {tip.text}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      {/* Mobile: nút bắt đầu luôn trong tầm tay (dính đáy vùng cuộn). */}
      <div className="sticky bottom-0 z-20 -mx-3 -mb-3 hidden items-center gap-2 border-t border-solid border-disable bg-surface/95 px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-sm xsm:flex">
        <button
          type="button"
          aria-label="Sao chép link"
          onClick={() => copyTextToClipboard(window.location.href)}
          className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-solid border-disable bg-surface text-text active:bg-theme"
        >
          <FontAwesomeIcon className="text-sm" icon={faLink} />
        </button>
        <PopupStart
          slug={subject}
          examName={example.name}
          numQuestion={example.num_question}
          className="h-11 flex-1 justify-center rounded-xl"
        >
          Bắt đầu thi
        </PopupStart>
      </div>
    </div>
  );
}
