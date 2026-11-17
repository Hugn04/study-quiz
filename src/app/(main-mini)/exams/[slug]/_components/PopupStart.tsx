"use client";

import {
  faCirclePlay,
  faShuffle,
  faTableList,
} from "@fortawesome/free-solid-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";
import { setNavState } from "@/hooks/useNavState";
import { cn } from "@/lib/utils";

type PopupStartProps = {
  /** Nội dung nút mở popup. */
  children: ReactNode;
  /** Slug của đề → /exams/<slug>/take */
  slug: string;
  examName?: string;
  numQuestion?: number;
  className?: string;
};

function OptionToggle({
  icon,
  title,
  description,
  checked,
  onChange,
}: {
  icon: IconDefinition;
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        "flex w-full cursor-pointer items-center gap-3 rounded-xl border border-solid p-3 text-left transition-colors",
        checked
          ? "border-primary/50 bg-primary/5"
          : "border-disable bg-surface hover:bg-theme",
      )}
    >
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
          checked ? "bg-primary/15 text-primary" : "bg-theme text-text/60",
        )}
      >
        <FontAwesomeIcon className="text-sm" icon={icon} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-text/60 xsm:text-sm">{description}</span>
      </span>
      {/* Công tắc */}
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition-colors",
          checked ? "bg-primary" : "bg-text/20",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform",
            checked && "translate-x-4",
          )}
        />
      </span>
    </button>
  );
}

export default function PopupStart({
  children,
  slug,
  examName,
  numQuestion,
  className,
}: PopupStartProps) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [isQuestionShuffle, setQuestionShuffle] = useState(false);
  const [isAnswerShuffle, setAnswerShuffle] = useState(false);
  const router = useRouter();

  const handleStart = () => {
    const path = ROUTES.takeExam(slug);
    setNavState(path, { isQuestionShuffle, isAnswerShuffle });
    router.push(path);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          // Khách: làm bài cần đăng nhập → sang trang đăng nhập, xong quay lại đúng đề này.
          if (!user) {
            router.push(
              `${ROUTES.login}?next=${encodeURIComponent(ROUTES.examDetail(slug))}`,
            );
            return;
          }
          setOpen(true);
        }}
        className={cn(
          "flex h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border-none bg-primary px-6 text-white transition-[filter] hover:brightness-95 active:brightness-90",
          className,
        )}
      >
        <FontAwesomeIcon className="text-sm" icon={faCirclePlay} />
        <span className="text-base font-semibold">{children}</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="flex w-[28rem] max-w-[92%] flex-col gap-5 rounded-2xl border-disable bg-surface p-6 text-text sm:rounded-2xl xsm:max-h-[calc(100dvh-1.5rem)] xsm:w-[calc(100%-1.5rem)] xsm:max-w-none xsm:gap-4 xsm:overflow-y-auto xsm:p-4"
        >
          <div className="flex flex-col gap-1 pr-6">
            <DialogTitle asChild>
              <h2 className="text-lg font-semibold">Sẵn sàng làm bài?</h2>
            </DialogTitle>
            {examName && (
              <p className="text-sm text-text/60 wrap-break-word">
                {examName}
                {numQuestion ? ` · ${numQuestion} câu` : ""}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold tracking-wide text-text/50 uppercase">
              Tuỳ chọn
            </span>
            <OptionToggle
              icon={faTableList}
              title="Đảo thứ tự câu hỏi"
              description="Mỗi lần thi câu hỏi xuất hiện theo thứ tự khác"
              checked={isQuestionShuffle}
              onChange={setQuestionShuffle}
            />
            <OptionToggle
              icon={faShuffle}
              title="Đảo thứ tự đáp án"
              description="Tránh nhớ vị trí A/B/C/D thay vì nhớ nội dung"
              checked={isAnswerShuffle}
              onChange={setAnswerShuffle}
            />
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="flex h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border-none bg-primary text-white transition-[filter] hover:brightness-95 xsm:h-12"
          >
            <FontAwesomeIcon className="text-sm" icon={faCirclePlay} />
            <span className="text-base font-semibold">Bắt đầu vào thi</span>
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
