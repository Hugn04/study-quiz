/**
 * Thế nào là 1 lượt thi — GIỐNG HỆT backend (App\Models\Attempt::countable). Frontend chỉ
 * dùng để khỏi gửi lượt chắc chắn bị từ chối; backend vẫn tự kiểm tra lại.
 *
 *  - finished  : làm hết mọi câu → luôn tính;
 *  - submitted : chủ động bấm "Nộp bài" → tính nếu đã làm ≥ 1 câu;
 *  - left      : bỏ dở (rời trang / tải lại / "Làm lại" khi chưa xong) → chỉ tính khi đã
 *                làm ≥ nửa đề, tối đa 20 câu (đề 5 câu → 3, 37 câu → 19, 500 câu → 20).
 * Vòng "Làm lại câu sai" chỉ để ôn → không bao giờ gửi.
 */
export type AttemptEndReason = "finished" | "submitted" | "left";

const LEAVE_MAX_REQUIRED = 20;

/** Số câu tối thiểu để lượt bỏ dở vẫn được tính. */
export const leaveThreshold = (total: number) =>
  Math.max(1, Math.min(LEAVE_MAX_REQUIRED, Math.ceil(total / 2)));

export function isCountableAttempt(
  reason: AttemptEndReason,
  answered: number,
  total: number,
) {
  if (reason === "left") return answered >= leaveThreshold(total);
  return answered >= 1;
}
