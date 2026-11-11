"use client";

import { faQuestion } from "@fortawesome/free-solid-svg-icons";

import Button from "@/components/Button";
import {
  TooltipContent,
  TooltipRoot,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import copyTextToClipboard from "@/utils/copyTextToClipboard";

import { QUESTION_TYPES } from "./questionUtils";

interface TutorialTooltipProps {
  template: string;
  onUseTemplate: () => void;
}

/** Thay `<Tippy interactive placement="bottom">` cũ: hover để xem hướng dẫn, bấm được nút bên trong. */
export default function TutorialTooltip({
  template,
  onUseTemplate,
}: TutorialTooltipProps) {
  return (
    <TooltipRoot delayDuration={30}>
      {/* Bọc span: Button gọi onClick() không truyền event → không dùng asChild trực tiếp. */}
      <TooltipTrigger asChild>
        <span className="inline-flex">
          <Button
            className="scale-50 bg-[rgb(133,133,133)]"
            icon={faQuestion}
          />
        </span>
      </TooltipTrigger>
      <TooltipContent
        side="bottom"
        align="start"
        sideOffset={8}
        className="max-w-[34.375rem]"
      >
        <div className="w-[33.25rem]">
          <strong className="font-bold">Hướng dẫn:</strong>
          <ul className="list-inside list-disc">
            <li>
              <strong className="font-bold">Chia phần:</strong> Tên của mỗi phần
              bắt đầu bởi dấu <strong className="font-bold">(&apos;)</strong>
            </li>
            <li>
              <strong className="font-bold">Câu hỏi:</strong> Mỗi câu hỏi cách
              nhau bởi 1 dòng trống
            </li>
            <li>
              <strong className="font-bold">Câu trả lời:</strong> Là những dòng
              liên tiếp dưới câu hỏi, thêm dấu{" "}
              <strong className="font-bold">(*)</strong> trước đáp án đúng
            </li>
            <li>
              <strong className="font-bold">Dạng câu:</strong> Ghi thẻ ngay trên
              câu hỏi, không có thẻ là câu một đáp án. Thêm điểm vào thẻ, vd{" "}
              <code className="font-semibold">[multiple, 2 points]</code>
            </li>
          </ul>
          <ul className="my-1 flex flex-col gap-0.5 rounded-md bg-surface/10 px-2 py-1.5">
            {QUESTION_TYPES.filter((t) => t.type !== "single_choice").map(
              (t) => (
                <li key={t.type}>
                  <code className="font-semibold">[{t.tag}]</code> – {t.hint}
                </li>
              ),
            )}
            <li>
              <code className="font-semibold">[fill, case-sensitive]</code> – so
              khớp đúng chữ hoa / thường
            </li>
          </ul>
          <p>
            <strong className="font-bold">Giải thích:</strong> Dòng{" "}
            <code className="font-semibold">Giải thích: ...</code> ở cuối câu
            (tùy chọn)
          </p>
          <div className="m-1 flex">
            <Button
              variant="primary"
              onClick={() => copyTextToClipboard(template)}
            >
              Sao chép mẫu
            </Button>
            <Button variant="primary" onClick={onUseTemplate}>
              Sử dụng mẫu
            </Button>
          </div>
        </div>
      </TooltipContent>
    </TooltipRoot>
  );
}
