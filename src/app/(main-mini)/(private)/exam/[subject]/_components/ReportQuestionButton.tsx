"use client";

import { faFlag } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { isAxiosError } from "axios";
import { useState } from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";

const REASONS = [
  { value: "wrong_answer", label: "Đáp án sai" },
  { value: "typo", label: "Lỗi chính tả" },
  { value: "unclear", label: "Câu hỏi khó hiểu" },
  { value: "image", label: "Ảnh lỗi / thiếu" },
  { value: "other", label: "Khác" },
];

/** Nút "Báo lỗi" của câu đang làm → quản trị xem ở /admin/reports. */
export default function ReportQuestionButton({
  slug,
  questionId,
  questionNumber,
}: {
  slug?: string;
  questionId?: number;
  questionNumber: number;
}) {
  const { showToast } = useGlobalContext();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("wrong_answer");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  if (!slug || !questionId) return null;

  const submit = async () => {
    setSending(true);
    try {
      const { data } = await request.post<{ message: string }>(
        `examples/${slug}/reports`,
        { question_id: questionId, reason, message: message.trim() || null },
      );
      showToast(data.message, { type: "success" });
      setOpen(false);
      setMessage("");
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const msg = isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message
        : undefined;
      showToast(
        status === 429
          ? "Bạn gửi báo lỗi quá nhanh, thử lại sau ít phút"
          : (msg ?? "Không gửi được báo lỗi"),
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-xs text-text/50 transition-colors hover:bg-rose-500/10 hover:text-rose-500"
        title="Báo lỗi câu hỏi này"
      >
        <FontAwesomeIcon icon={faFlag} className="text-[0.6875rem]" />
        <span className="text-xs">Báo lỗi</span>
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-[28rem] max-w-[calc(100%-1.5rem)] gap-4 rounded-2xl border-disable bg-surface p-6 text-text xsm:p-5">
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <FontAwesomeIcon icon={faFlag} className="text-rose-500" />
            Báo lỗi câu {questionNumber}
          </DialogTitle>
          <DialogDescription className="text-sm text-text/60">
            Quản trị viên sẽ kiểm tra và sửa câu hỏi. Cảm ơn bạn đã góp ý!
          </DialogDescription>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={reason === r.value}
                onClick={() => setReason(r.value)}
                className={cn(
                  "h-9 cursor-pointer rounded-full border border-solid px-3.5 text-sm transition-colors",
                  reason === r.value
                    ? "border-primary bg-primary text-white"
                    : "border-disable bg-surface text-text/75 hover:border-primary/50",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">
              Mô tả thêm (không bắt buộc)
            </span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={1000}
              rows={3}
              placeholder="Vd: Đáp án đúng phải là B vì..."
              className="resize-none rounded-xl border border-solid border-disable bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-10 cursor-pointer rounded-xl bg-theme text-sm font-semibold hover:brightness-95"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={sending}
              onClick={submit}
              className="h-10 cursor-pointer rounded-xl bg-primary text-sm font-semibold text-white hover:brightness-95 disabled:opacity-60"
            >
              {sending ? "Đang gửi..." : "Gửi báo lỗi"}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
