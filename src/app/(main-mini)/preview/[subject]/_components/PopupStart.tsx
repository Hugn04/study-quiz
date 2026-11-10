"use client";

import { faGear } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";

import Button from "@/components/Button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ROUTES from "@/configs/routes";
import { setNavState } from "@/hooks/useNavState";

type PopupStartProps = {
  /** Nội dung nút mở popup (bản cũ truyền cả element `trigger`). */
  children: ReactNode;
  /** Slug của đề → /exam/<slug> */
  slug: string;
};

export default function PopupStart({ children, slug }: PopupStartProps) {
  const [open, setOpen] = useState(false);
  const isQuestionShuffle = useRef<HTMLInputElement>(null);
  const isAnswerShuffle = useRef<HTMLInputElement>(null);
  const test = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleStart = () => {
    const path = ROUTES.conTest(slug);
    setNavState(path, {
      isQuestionShuffle: isQuestionShuffle.current?.checked,
      isAnswerShuffle: isAnswerShuffle.current?.checked,
      test: test.current?.checked,
    });
    router.push(path);
  };

  return (
    <>
      {/* Không dùng DialogTrigger asChild: Button gọi onClick() không kèm event → Radix lỗi. */}
      <Button variant="primary" onClick={() => setOpen(true)}>
        {children}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          aria-describedby={undefined}
          className="block w-1/2 max-w-[90%] gap-0 rounded-[0.3125rem] border-[#d7d7d7] bg-surface p-4 text-text shadow-none sm:max-w-[90%] sm:rounded-[0.3125rem] [&>button:last-child]:hidden"
        >
          <div className="bg-surface text-text">
            <DialogTitle asChild>
              <h1 className="text-center text-lg leading-normal font-normal tracking-normal">
                CHỌN CHẾ ĐỘ THI
              </h1>
            </DialogTitle>
            <div className="flex p-0">
              <FontAwesomeIcon icon={faGear} />
              <h3 className="ml-2 font-normal">Cài đặt đề thi</h3>
            </div>

            <div className="mb-2 flex xsm:flex-col [&_*]:mr-3 [&_*]:py-2 [&_input]:h-4 [&_input]:w-4 [&_input]:border-none">
              <div>
                <input ref={isQuestionShuffle} type="checkbox" />
                <label>Tự động đảo câu hỏi</label>
              </div>
              <div>
                <input ref={isAnswerShuffle} type="checkbox" />
                <label>Tự động đảo câu trả lời</label>
              </div>
              <div className="hidden">
                <input ref={test} type="checkbox" />
                <label>Thi thử</label>
              </div>
            </div>

            <Button
              onClick={handleStart}
              className="w-full justify-center"
              variant="primary"
            >
              Bắt đầu vào thi
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
