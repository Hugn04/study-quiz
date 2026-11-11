"use client";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type PopupTimeoutProps = {
  open: boolean;
  onClose?: () => void;
};

/**
 * Popup báo hết giờ. Bản cũ đang bị comment trong Contest (không mở được),
 * giữ lại để dùng khi bật chế độ thi thử có đếm ngược.
 */
export default function PopupTimeout({
  open,
  onClose = () => {},
}: PopupTimeoutProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="block h-[90%] w-1/2 max-w-[90%] gap-0 rounded-[0.3125rem] border-[#d7d7d7] bg-surface p-4 text-text shadow-none sm:max-w-[90%] sm:rounded-[0.3125rem] xsm:h-auto xsm:max-h-[calc(100dvh-2rem)] xsm:w-[calc(100%-1.5rem)] xsm:max-w-[calc(100%-1.5rem)] xsm:overflow-y-auto xsm:rounded-xl [&>button:last-child]:hidden"
      >
        <div>
          <DialogTitle asChild>
            <h1 className="text-base font-bold">
              Bạn đã hết thời gian làm bài thi
            </h1>
          </DialogTitle>
        </div>
      </DialogContent>
    </Dialog>
  );
}
