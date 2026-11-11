"use client";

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

const RATE_CLASS = {
  perfect: "from-amber-400 to-yellow-500",
  good: "from-emerald-400 to-emerald-600",
  average: "from-sky-400 to-blue-600",
  poor: "from-orange-400 to-orange-600",
  bad: "from-rose-400 to-rose-600",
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

function StatBox({
  label,
  value,
  className,
}: {
  label: string;
  value: string | number;
  className?: string;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl bg-theme/70 px-2 py-2.5">
      <span className={cn("text-lg font-bold tabular-nums", className)}>
        {value}
      </span>
      <span className="text-xs text-text/60">{label}</span>
    </div>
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
  const [time] = useState(getTime);
  const unanswered = Math.max(0, numQuestion - result.correct - result.wrong);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90dvh] w-[64rem] max-w-[92%] flex-col gap-0 overflow-hidden rounded-2xl border-disable bg-surface p-0 text-text sm:max-w-[92%] sm:rounded-2xl xsm:max-h-[calc(100dvh-1.5rem)] xsm:w-[calc(100%-1.5rem)] xsm:max-w-[calc(100%-1.5rem)]"
      >
        <div className="flex min-h-0 flex-1 overflow-y-auto overscroll-contain xsm:flex-col">
          {/* Tổng kết */}
          <div className="flex w-[22rem] shrink-0 flex-col items-center border-r border-solid border-disable p-6 text-center xsm:w-full xsm:border-r-0 xsm:border-b xsm:p-5">
            <DialogTitle className="text-xs font-semibold tracking-wider text-text/50 uppercase">
              {retryRound ? "Kết quả ôn câu sai" : "Kết quả bài thi"}
            </DialogTitle>
            <p className="mt-1 line-clamp-2 font-semibold wrap-break-word">
              {examName}
            </p>
            <div
              className={cn(
                "mt-5 flex h-32 w-32 flex-col items-center justify-center rounded-full bg-linear-to-br text-white shadow-lg",
                RATE_CLASS[rate.type],
              )}
            >
              <span className="text-4xl leading-none font-bold tabular-nums">
                {score}
              </span>
              <span className="mt-1 text-xs opacity-90">/ 10 điểm</span>
            </div>
            <span className="mt-3 text-lg font-bold">{rate.title}</span>
            <p className="mt-1 text-sm text-text/70">{rate.advice}</p>
            <div className="mt-5 grid w-full grid-cols-2 gap-2">
              <StatBox
                label="Đúng"
                value={`${result.correct}/${numQuestion}`}
                className="text-emerald-600 dark:text-emerald-400"
              />
              <StatBox
                label="Sai"
                value={result.wrong}
                className="text-rose-600 dark:text-rose-400"
              />
              {unanswered > 0 && (
                <StatBox label="Chưa làm" value={unanswered} />
              )}
              {totalPoints !== numQuestion && (
                <StatBox
                  label="Điểm đạt"
                  value={`${result.earned}/${totalPoints}`}
                />
              )}
              <StatBox label="Thời gian" value={time} />
            </div>
          </div>
          {/* Xem lại từng câu */}
          <ResultReview
            partQuestions={partQuestions}
            className="min-w-0 flex-1 p-5 xsm:p-4"
          />
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-solid border-disable p-4 xsm:grid xsm:grid-cols-2">
          <Link
            href={ROUTES.exam}
            className={cn(
              actionBtn,
              "mr-auto bg-transparent text-text/70 hover:bg-theme xsm:order-last xsm:col-span-2 xsm:mr-0",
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
