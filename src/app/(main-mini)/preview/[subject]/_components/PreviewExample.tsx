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
import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";

import Avatar from "@/components/Avatar";
import Loading from "@/components/Loading";
import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import type {
  Contest,
  Example,
  MyScore,
  PartQuestion,
  Score,
} from "@/types/exam";
import copyTextToClipboard from "@/utils/copyTextToClipboard";
import extractExample from "@/utils/extractExample";

import ItemRank from "./ItemRank";
import PopupStart from "./PopupStart";
import QuestionPreview from "./QuestionPreview";

export type PreviewInitialData = {
  scores: Score[];
  myScore: MyScore | null;
  contest: Contest;
} | null;

const card = "rounded-2xl border border-solid border-disable bg-surface";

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
}: {
  icon: IconDefinition;
  color: string;
  value: ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-theme/60 px-3 py-2.5">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
        style={{ backgroundColor: `${color}1f`, color }}
      >
        <FontAwesomeIcon className="text-sm" icon={icon} />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-base leading-tight font-semibold tabular-nums">
          {value}
        </span>
        <span className="truncate text-xs text-text/60">{label}</span>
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
  const { subject } = useParams<{ subject: string }>();
  const { user } = useAuth();

  const [scores, setScores] = useState<Score[]>(initialData?.scores ?? []);
  const [myScore, setMyScore] = useState<MyScore | null>(
    initialData?.myScore ?? null,
  );
  const [example, setExample] = useState<Example | undefined>(
    initialData ? extractExample(initialData.contest) : undefined,
  );
  const [parts, setParts] = useState<PartQuestion[]>(
    initialData ? [...initialData.contest.question] : [],
  );
  // Đề đã có dữ liệu (từ server) → không fetch lại lần đầu.
  const loadedSubject = useRef<string | null>(initialData ? subject : null);

  useEffect(() => {
    if (loadedSubject.current === subject) return;
    loadedSubject.current = subject;
    const fetchData = async () => {
      try {
        const [scoreRes, questionRes] = await Promise.all([
          request.get(`examples/${subject}/scores`),
          request.get<Contest>(`examples/${subject}`),
        ]);
        setScores(scoreRes.data.scores);
        setMyScore(scoreRes.data.user_score);
        setExample(extractExample(questionRes.data));
        setParts([...questionRes.data.question]);
      } catch (err) {
        console.error(err);
        setParts([]);
      }
    };
    fetchData();
  }, [subject]);

  if (!example) {
    return (
      <div className="flex w-full justify-center py-10">
        <Loading />
      </div>
    );
  }

  const isOwner = !!user && user.id === example.user_id;
  const totalQuestions = parts.reduce((t, p) => t + p.questions.length, 0);
  const maxPart = Math.max(1, ...parts.map((p) => p.questions.length));
  const bestScore = scores[0]?.score;

  return (
    <div className="mx-auto flex w-full max-w-[76rem] flex-col gap-5 p-6 text-text xsm:p-4">
      {/* ---------- Đầu trang ---------- */}
      <section className={cn(card, "flex gap-6 p-5 xlg:flex-col")}>
        <div className="relative aspect-video w-[24rem] shrink-0 overflow-hidden rounded-xl xlg:w-full">
          <Image
            src={example.image || IMAGES.defaultCard}
            alt={example.name}
            fill
            sizes="(max-width: 1024px) 100vw, 400px"
            unoptimized={!!example.image}
            className="object-cover"
            priority
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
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

          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight xsm:text-xl">
            {example.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Link
              href={ROUTES.profile(example.user.slug)}
              className="flex items-center gap-2 hover:text-primary"
            >
              <Avatar
                url={example.user.avatar}
                size={28}
                frameUrl={example.user.role === "admin" ? IMAGES.frame : ""}
              />
              <span className="text-sm font-medium">{example.user.name}</span>
            </Link>
            <span className="flex items-center gap-1.5 text-text/50">
              <FontAwesomeIcon className="text-xs" icon={faClock} />
              <span className="text-xs">
                Tạo ngày {formatDate(example.created_at)}
              </span>
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2 xlg:grid-cols-2">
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
            />
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2">
            <PopupStart
              slug={subject}
              examName={example.name}
              numQuestion={example.num_question}
              className="xsm:flex-1"
            >
              Bắt đầu thi
            </PopupStart>
            <button
              type="button"
              onClick={() => copyTextToClipboard(window.location.href)}
              className="flex h-11 cursor-pointer items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-4 text-text transition-colors hover:bg-theme"
            >
              <FontAwesomeIcon className="text-sm" icon={faLink} />
              <span className="text-sm font-medium">Sao chép link</span>
            </button>
            {isOwner && (
              <Link
                href={ROUTES.editExample(subject)}
                className="flex h-11 items-center gap-2 rounded-lg border border-solid border-disable bg-surface px-4 text-text transition-colors hover:bg-theme"
              >
                <FontAwesomeIcon className="text-sm" icon={faPenToSquare} />
                <span className="text-sm font-medium">Sửa đề</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-[1fr_22rem] items-start gap-5 xlg:grid-cols-1">
        {/* ---------- Cột trái ---------- */}
        <div className="flex min-w-0 flex-col gap-5">
          {parts.length > 0 && (
            <section className={cn(card, "p-5")}>
              <CardTitle
                icon={faLayerGroup}
                extra={
                  <span className="text-xs text-text/50">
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
                      <span className="shrink-0 text-xs text-text/60 tabular-nums">
                        {part.questions.length} câu
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-theme">
                      <div
                        className="h-full rounded-full bg-primary/70"
                        style={{
                          width: `${(part.questions.length / maxPart) * 100}%`,
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className={cn(card, "p-5")}>
            <CardTitle icon={faCircleQuestion}>Xem trước câu hỏi</CardTitle>
            <QuestionPreview parts={parts} />
          </section>
        </div>

        {/* ---------- Cột phải ---------- */}
        <div className="flex flex-col gap-5">
          <section className={cn(card, "p-5")}>
            <CardTitle
              icon={faRankingStar}
              extra={
                scores.length > 0 && (
                  <span className="text-xs text-text/50">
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
                frameUrl={
                  (myScore?.user.role ?? user?.role) === "admin"
                    ? IMAGES.frame
                    : ""
                }
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-xs text-text/60">Thứ hạng của bạn</span>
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
              <div className="-mx-2 flex max-h-[26rem] flex-col gap-0.5 overflow-y-auto">
                {scores.map((item, index) => (
                  <ItemRank
                    key={item.id ?? index}
                    point={item.score}
                    userInfo={item.user}
                    rank={index + 1}
                    isMe={!!user && item.user_id === user.id}
                  >
                    <Link
                      href={ROUTES.profile(item.user.slug)}
                      className="hover:text-primary"
                    >
                      {item.user.name}
                    </Link>
                  </ItemRank>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-6 text-center">
                <FontAwesomeIcon
                  className="text-3xl text-[#f8cc3b]"
                  icon={faTrophy}
                />
                <p className="text-sm font-medium">Chưa có ai làm đề này</p>
                <p className="text-xs text-text/50">
                  Hãy là người đầu tiên ghi tên lên bảng xếp hạng!
                </p>
              </div>
            )}
          </section>

          <section className={cn(card, "p-5")}>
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
    </div>
  );
}
