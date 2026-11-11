"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

import Button from "@/components/Button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import IMAGES from "@/configs/images";
import ROUTES from "@/configs/routes";
import { cn } from "@/lib/utils";
import { useAppSelector } from "@/redux/hooks";
import type { PartQuestion } from "@/types/exam";

import ResultReview from "./ResultReview";

type PopupFinallyProps = {
  partQuestions: PartQuestion[];
  /** Điểm thang 10 (`scoreOf`). */
  score: number;
  /** Có câu sai để "Làm lại câu sai". */
  canRetryWrong?: boolean;
  onOpen?: () => void;
  exampleResult: {
    id: number;
    name: string;
  };
  /** Lấy thời gian làm bài (đọc 1 lần lúc popup mở). */
  getTime: () => string;
  handleRetry?: () => void;
  handleRetryExample?: () => void;
};

const RATE_CLASS = {
  perfect: "bg-[gold]",
  good: "bg-[green]",
  average: "bg-[blue]",
  poor: "bg-[orange]",
  bad: "bg-[red]",
} as const;

const mobileAction = "xsm:ml-0! xsm:h-11 xsm:justify-center xsm:px-2";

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

export default function PopupFinally({
  partQuestions,
  score,
  canRetryWrong = true,
  onOpen = () => {},
  exampleResult,
  getTime,
  handleRetry = () => {},
  handleRetryExample = () => {},
}: PopupFinallyProps) {
  const numQuestion = useAppSelector((state) => state.contest.numQuestion);
  const result = useAppSelector((state) => state.contest.result);
  const totalPoints = useAppSelector((state) => state.contest.totalPoints);
  const rate = getRate(score);
  const [time] = useState(getTime);

  // Tương đương `onOpen` của reactjs-popup: gọi 1 lần khi popup mở (mount).
  useEffect(() => {
    onOpen();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy lúc mở popup như bản cũ
  }, []);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) handleRetry();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="block h-[90%] w-[90%] max-w-[90%] gap-0 overflow-y-auto overscroll-contain rounded-[0.3125rem] border-[#d7d7d7] bg-surface p-4 text-text shadow-none sm:max-w-[90%] sm:rounded-[0.3125rem] xsm:h-auto xsm:max-h-[calc(100dvh-2rem)] xsm:w-[calc(100%-1.5rem)] xsm:max-w-[calc(100%-1.5rem)] xsm:rounded-xl xsm:p-3 xsm:pb-[calc(0.75rem+env(safe-area-inset-bottom))] [&>button:last-child]:hidden"
      >
        <div className="bg-surface text-text">
          <DialogTitle asChild>
            <div className="text-center leading-normal font-normal tracking-normal">
              <h1 className="text-[1.625rem] font-medium xsm:text-xl">
                KẾT QUẢ LÀM BÀI THI
              </h1>
              <h1 className="text-[1.625rem] font-medium wrap-break-word xsm:text-lg">
                {exampleResult.name}
              </h1>
            </div>
          </DialogTitle>
          <div className="mt-4 flex xsm:flex-col">
            <div className="flex-4 border-r border-solid border-black xsm:border-none">
              <div className="w-full text-center">
                <div className="text-center text-[1.625rem] font-semibold xsm:text-xl">
                  Chúc mừng
                </div>
                <Image
                  src={IMAGES.finallyGif}
                  alt="Chúc mừng"
                  width={600}
                  height={600}
                  unoptimized
                  className="mx-auto h-auto w-[60%] xsm:w-[40%]"
                />
                <div>Bạn đã hoàn thành phần thi</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="mt-2 text-[1.75rem] font-bold">
                  {score} điểm
                </div>

                <div className="mt-2 flex items-center">
                  Xếp loại:
                  <div
                    className={cn(
                      "ml-2 block h-[1.875rem] rounded-lg px-2 text-center leading-[1.875rem] text-white",
                      RATE_CLASS[rate.type],
                    )}
                  >
                    {rate.title}
                  </div>
                </div>
                <div className="p-2 text-center">{rate.advice}</div>
                <div className="mt-2 flex w-full flex-wrap justify-around gap-2">
                  <div>
                    Số câu đúng: {result.correct}/{numQuestion}
                  </div>
                  {totalPoints !== numQuestion && (
                    <div>
                      Điểm đạt: {result.earned}/{totalPoints}
                    </div>
                  )}
                  <div>Thời gian làm bài: {time}</div>
                </div>
              </div>
            </div>
            <ResultReview
              partQuestions={partQuestions}
              className="ml-2 h-[31.25rem] flex-7 xsm:mt-4 xsm:ml-0 xsm:h-auto"
            />
          </div>
          {/* Mobile: lưới 2 cột, nút cao ≥ 44px; "Thoát" chiếm cả hàng */}
          <div className="mt-4 flex flex-wrap justify-end gap-y-2 xsm:grid xsm:grid-cols-2 xsm:gap-2">
            <Button
              variant="primary"
              onClick={handleRetryExample}
              disable={!canRetryWrong}
              disabled={!canRetryWrong}
              title={canRetryWrong ? undefined : "Không có câu sai để làm lại"}
              className={mobileAction}
            >
              Làm lại câu sai
            </Button>
            <Button
              variant="primary"
              onClick={handleRetry}
              className={mobileAction}
            >
              Làm lại bài thi
            </Button>
            <Button
              variant="primary"
              to={ROUTES.exam}
              className={cn(
                mobileAction,
                "bg-[red] hover:bg-[red] xsm:col-span-2",
              )}
            >
              Thoát
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
