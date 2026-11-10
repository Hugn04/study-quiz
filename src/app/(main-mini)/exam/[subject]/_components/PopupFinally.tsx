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
import convertExampleToText from "@/utils/convertExampleToText";

type PopupFinallyProps = {
  partQuestions: PartQuestion[];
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
  onOpen = () => {},
  exampleResult,
  getTime,
  handleRetry = () => {},
  handleRetryExample = () => {},
}: PopupFinallyProps) {
  const numQuestion = useAppSelector((state) => state.contest.numQuestion);
  const result = useAppSelector((state) => state.contest.result);
  const score = (10 / (numQuestion ?? 0)) * result.correct;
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
        className="block h-[90%] w-[90%] max-w-[90%] gap-0 rounded-[0.3125rem] border-[#d7d7d7] bg-surface p-4 text-text shadow-none sm:max-w-[90%] sm:rounded-[0.3125rem] [&>button:last-child]:hidden"
      >
        <div className="bg-surface text-text">
          <DialogTitle asChild>
            <div className="text-center leading-normal font-normal tracking-normal">
              <h1 className="text-[1.625rem] font-medium">
                KẾT QUẢ LÀM BÀI THI
              </h1>
              <h1 className="text-[1.625rem] font-medium">
                {exampleResult.name}
              </h1>
            </div>
          </DialogTitle>
          <div className="mt-4 flex h-full">
            <div className="flex-4 border-r border-solid border-black xsm:border-none">
              <div className="w-full text-center">
                <div className="text-center text-[1.625rem] font-semibold">
                  Chúc mừng
                </div>
                <Image
                  src={IMAGES.finallyGif}
                  alt="Chúc mừng"
                  width={600}
                  height={600}
                  unoptimized
                  className="mx-auto h-auto w-[60%]"
                />
                <div>Bạn đã hoàn thành phần thi</div>
              </div>
              <div className="flex flex-col items-center">
                <div className="mt-2 text-[1.75rem] font-bold">
                  {Math.round(score * 10) / 10} điểm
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
                <div className="mt-2 flex w-full justify-around">
                  <div>
                    Số câu đúng: {result.correct}/{numQuestion}
                  </div>
                  <div>Thời gian làm bài: {time}</div>
                </div>
              </div>
            </div>
            <div
              className="ml-2 h-[31.25rem] flex-7 overflow-hidden overflow-y-auto rounded-lg border border-solid border-black p-4 xsm:hidden"
              dangerouslySetInnerHTML={{
                __html: convertExampleToText(partQuestions, "<br>"),
              }}
            ></div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button variant="primary" onClick={handleRetryExample}>
              Làm lại câu sai
            </Button>
            <Button variant="primary" onClick={handleRetry}>
              Làm lại bài thi
            </Button>
            <Button
              variant="primary"
              to={ROUTES.exam}
              className="bg-[red] hover:bg-[red]"
            >
              Thoát
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
