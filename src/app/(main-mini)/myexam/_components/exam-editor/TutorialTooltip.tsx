"use client";

import { faQuestion } from "@fortawesome/free-solid-svg-icons";

import Button from "@/components/Button";
import {
  TooltipContent,
  TooltipRoot,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import copyTextToClipboard from "@/utils/copyTextToClipboard";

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
              nhau bởi 2 đấu xuống dòng
            </li>
            <li>
              <strong className="font-bold">Câu trả lời:</strong> Câu trả lời là
              những dòng liên tiếp dưới câu hỏi
            </li>
            <li>
              <strong className="font-bold">Câu trả lời đúng:</strong> Là một
              câu trả lời có dấu <strong className="font-bold">(*)</strong> ở
              đằng trước
            </li>
          </ul>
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
