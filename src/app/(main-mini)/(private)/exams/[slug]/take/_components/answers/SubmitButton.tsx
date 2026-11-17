"use client";

import Button from "@/components/Button";

type SubmitButtonProps = {
  disabled: boolean;
  onClick?: () => void;
  /** `submit` khi nằm trong <form> (Enter để nộp). */
  type?: "button" | "submit";
};

export default function SubmitButton({
  disabled,
  onClick,
  type = "button",
}: SubmitButtonProps) {
  return (
    <div className="mt-4 flex justify-end">
      <Button
        type={type}
        variant="primary"
        disable={disabled}
        disabled={disabled}
        onClick={onClick}
        className="h-10 touch-manipulation px-6 font-semibold xsm:h-12 xsm:w-full xsm:justify-center"
      >
        Trả lời
      </Button>
    </div>
  );
}
