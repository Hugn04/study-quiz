"use client";

import {
  faCircleCheck,
  faCircleMinus,
  faCircleXmark,
  faClock,
  faStar,
} from "@fortawesome/free-solid-svg-icons";
import {
  FontAwesomeIcon,
  type FontAwesomeIconProps,
} from "@fortawesome/react-fontawesome";
import Link from "next/link";
import { useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/redux/hooks";
import type { PartQuestion } from "@/types/exam";

import ResultReview from "./ResultReview";

type PopupFinallyProps = {
  partQuestions: PartQuestion[];
  /** Điểm thang 10 (`scoreOf`). */
  score: number;
  /** Kết quả của vòng ôn câu sai (không tính lượt thi). */
  retryRound?: boolean;
  /** Có câu sai / chưa làm để "Làm lại câu sai". */
  canRetryWrong?: boolean;
  examName: string;
  /** Lấy thời gian làm bài (đọc 1 lần lúc popup mở). */
  getTime: () => string;
  /** Đóng bảng kết quả để xem lại từng câu. */
  onClose: () => void;
  handleRetry: () => void;
  handleRetryWrong: () => void;
};

/** Màu theo xếp loại: vòng điểm (text = stroke), nền nhạt cột tổng kết, nhãn. */
const RATE_STYLE = {
  perfect: {
    ring: "text-amber-500",
    tint: "from-amber-400/15",
    badge: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  },
  good: {
    ring: "text-emerald-500",
    tint: "from-emerald-400/15",
    badge: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  },
  average: {
    ring: "text-sky-500",
    tint: "from-sky-400/15",
    badge: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
  },
  poor: {
    ring: "text-orange-500",
    tint: "from-orange-400/15",
    badge: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
  },
  bad: {
    ring: "text-rose-500",
    tint: "from-rose-400/15",
    badge: "bg-rose-500/15 text-rose-600 dark:text-rose-400",
  },
} as const;

const actionBtn =
  "flex h-11 cursor-pointer touch-manipulation items-center justify-center gap-2 rounded-xl border-none px-5 text-sm font-semibold transition-[filter] hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40";

const getRate = (score: number) => {
  if (score === 10) {
    return {
      type: "perfect",
      title: "Xuất sắc",
      advice: "Bạn đã làm rất tốt! Hãy tiếp tục duy trì phong độ này nhé!",
    } as const;
  } else if (score > 8) {
    return {
      type: "good",
      title: "Giỏi",
      advice:
        "Kết quả tuyệt vời! Hãy tiếp tục rèn luyện để vươn tới sự hoàn hảo!",
    } as const;
  } else if (score > 6.5) {
    return {
      type: "average",
      title: "Khá",
      advice:
        "Bạn học khá tốt! Cố gắng tập trung hơn vào những điểm chưa vững nhé!",
    } as const;
  } else if (score > 4) {
    return {
      type: "poor",
      title: "Trung bình",
      advice:
        "Bạn cần cố gắng hơn! Hãy dành thêm thời gian ôn tập và thực hành!",
    } as const;
  }
  return {
    type: "bad",
    title: "Yếu",
    advice:
      "Đừng nản lòng! Hãy tìm ra điểm yếu của mình và học hỏi từ những sai lầm!",
  } as const;
};

/** Vòng tiến độ: phần tô = điểm / 10. Kích thước theo `className` (w/h). */
function ScoreRing({
  score,
  colorClass,
  className,
}: {
  score: number;
  colorClass: string;
  className?: string;
}) {
  const r = 52;
  const length = 2 * Math.PI * r;
  const ratio = Math.min(1, Math.max(0, score / 10));
  return (
    <div className={cn("relative shrink-0", className)}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          className="stroke-disable"
        />
        <circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - ratio)}
          className={cn(
            "transition-[stroke-dashoffset] duration-1000 ease-out",
            colorClass,
          )}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[2.5rem] leading-none font-bold tabular-nums xsm:text-xl">
          {score}
        </span>
        <span className="mt-1 text-xs text-text/60 xsm:mt-0 xsm:text-[0.625rem]">
          / 10 điểm
        </span>
      </div>
    </div>
  );
}

function StatRow({
  icon,
  label,
  value,
  className,
}: {
  icon: FontAwesomeIconProps["icon"];
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-theme text-text/60",
          className,
        )}
      >
        <FontAwesomeIcon icon={icon} className="text-sm" />
      </span>
      <span className="text-sm text-text/70">{label}</span>
      <span className="ml-auto text-sm font-semibold tabular-nums">
        {value}
      </span>
    </li>
  );
}

export default function PopupFinally({
  partQuestions,
  score,
  retryRound = false,
  canRetryWrong = true,
  examName,
  getTime,
  onClose,
  handleRetry,
  handleRetryWrong,
}: PopupFinallyProps) {
  const numQuestion = useAppSelector((state) => state.contest.numQuestion);
  const result = useAppSelector((state) => state.contest.result);
  const totalPoints = useAppSelector((state) => state.contest.totalPoints);
  const rate = getRate(score);
  const style = RATE_STYLE[rate.type];
  const [time] = useState(getTime);
  const unanswered = Math.max(0, numQuestion - result.correct - result.wrong);
  const pct = (n: number) => (numQuestion > 0 ? (n / numQuestion) * 100 : 0);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="flex h-[min(90dvh,48rem)] w-[64rem] max-w-[92%] flex-col gap-0 overflow-hidden rounded-2xl border-disable bg-surface p-0 text-text sm:max-w-[92%] sm:rounded-2xl xsm:h-[calc(100dvh-1.5rem)] xsm:w-[calc(100%-1.5rem)] xsm:max-w-[calc(100%-1.5rem)]"
      >
        {/*
         * Desktop: 2 cột cuộn độc lập — cột điểm bên trái đứng yên, chỉ danh sách câu bên
         * phải cuộn. Mobile: xếp dọc, cả khối cuộn, phần điểm thu gọn và dính trên cùng.
         */}
        <div className="flex min-h-0 flex-1 xsm:flex-col xsm:overflow-y-auto xsm:overscroll-contain">
          <aside
            className={cn(
              "flex w-[21rem] shrink-0 flex-col overflow-y-auto overscroll-contain border-r border-solid border-disable bg-linear-to-b to-transparent to-60% p-6",
              "xsm:sticky xsm:top-0 xsm:z-1 xsm:w-full xsm:overflow-visible xsm:border-r-0 xsm:border-b xsm:bg-surface xsm:p-3 xsm:pr-12",
              style.tint,
            )}
          >
            <DialogTitle className="text-center text-xs font-semibold tracking-wider text-text/50 uppercase xsm:hidden">
              {retryRound ? "Kết quả ôn câu sai" : "Kết quả bài thi"}
            </DialogTitle>
            <p className="mt-1 line-clamp-2 text-center font-semibold wrap-break-word xsm:hidden">
              {examName}
            </p>

            <div className="mt-5 flex flex-col items-center xsm:mt-0 xsm:flex-row xsm:gap-3">
              <ScoreRing
                score={score}
                colorClass={style.ring}
                className="h-36 w-36 xsm:h-16 xsm:w-16"
              />
              <div className="mt-3 flex flex-col items-center xsm:mt-0 xsm:min-w-0 xsm:items-start">
                <span
                  className={cn(
                    "flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold",
                    style.badge,
                  )}
                >
                  <FontAwesomeIcon icon={faStar} className="text-xs" />
                  {rate.title}
                </span>
                <p className="mt-2 text-center text-sm text-text/70 xsm:hidden">
                  {rate.advice}
                </p>
                {/* Mobile: số liệu gọn ngay cạnh vòng điểm. */}
                <p className="mt-1 hidden text-xs text-text/70 xsm:block">
                  <b className="text-xs text-emerald-600 dark:text-emerald-400">
                    {result.correct} đúng
                  </b>
                  {" · "}
                  <b className="text-xs text-rose-600 dark:text-rose-400">
                    {result.wrong} sai
                  </b>
                  {unanswered > 0 && ` · ${unanswered} chưa làm`}
                  {` · ${time}`}
                </p>
              </div>
            </div>

            {/* Tỉ lệ đúng / sai / chưa làm */}
            <div className="mt-6 xsm:mt-2.5">
              <div
                className="flex h-2 overflow-hidden rounded-full bg-disable"
                role="img"
                aria-label={`${result.correct} đúng, ${result.wrong} sai, ${unanswered} chưa làm trên ${numQuestion} câu`}
              >
                <span
                  className="bg-emerald-500"
                  style={{ width: `${pct(result.correct)}%` }}
                />
                <span
                  className="bg-rose-500"
                  style={{ width: `${pct(result.wrong)}%` }}
                />
              </div>
              <p className="mt-1.5 flex justify-between text-xs text-text/60 xsm:hidden">
                <span className="text-xs">
                  Đúng {Math.round(pct(result.correct))}%
                </span>
                <span className="text-xs">{numQuestion} câu</span>
              </p>
            </div>

            <ul className="mt-3 divide-y divide-solid divide-disable xsm:hidden">
              <StatRow
                icon={faCircleCheck}
                label="Câu đúng"
                value={`${result.correct}/${numQuestion}`}
                className="bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              />
              <StatRow
                icon={faCircleXmark}
                label="Câu sai"
                value={result.wrong}
                className="bg-rose-500/12 text-rose-600 dark:text-rose-400"
              />
              {unanswered > 0 && (
                <StatRow
                  icon={faCircleMinus}
                  label="Chưa làm"
                  value={unanswered}
                />
              )}
              {totalPoints !== numQuestion && (
                <StatRow
                  icon={faStar}
                  label="Điểm đạt"
                  value={`${result.earned}/${totalPoints}`}
                  className="bg-amber-500/12 text-amber-600 dark:text-amber-400"
                />
              )}
              <StatRow
                icon={faClock}
                label="Thời gian"
                value={time}
                className="bg-sky-500/12 text-sky-600 dark:text-sky-400"
              />
            </ul>
          </aside>

          {/* Xem lại từng câu — cột này tự cuộn (desktop). */}
          <ResultReview
            partQuestions={partQuestions}
            className="min-w-0 flex-1 overflow-y-auto overscroll-contain p-5 pt-0 xsm:overflow-visible xsm:p-4 xsm:pt-0"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-solid border-disable p-4 xsm:grid xsm:grid-cols-2 xsm:p-3">
          <Link
            href={ROUTES.exams}
            className={cn(
              actionBtn,
              "mr-auto bg-transparent text-text/70 hover:bg-theme xsm:order-last xsm:col-span-2 xsm:mr-0 xsm:h-9",
            )}
          >
            Thoát
          </Link>
          <button
            type="button"
            onClick={onClose}
            className={cn(actionBtn, "bg-theme text-text xsm:col-span-2")}
          >
            Xem lại bài
          </button>
          <button
            type="button"
            onClick={handleRetryWrong}
            disabled={!canRetryWrong}
            title={canRetryWrong ? undefined : "Không có câu sai để làm lại"}
            className={cn(actionBtn, "bg-primary/12 text-primary")}
          >
            Làm lại câu sai
          </button>
          <button
            type="button"
            onClick={handleRetry}
            className={cn(actionBtn, "bg-primary text-white")}
          >
            Làm lại từ đầu
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
