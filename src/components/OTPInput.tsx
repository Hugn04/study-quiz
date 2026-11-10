"use client";

import {
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type Ref,
} from "react";

export interface OTPInputRef {
  getValue: () => string;
  validate: () => boolean;
}

interface OTPInputProps {
  length?: number;
  ref?: Ref<OTPInputRef>;
}

export default function OTPInput({ length = 6, ref }: OTPInputProps) {
  const [otp, setOtp] = useState<string[]>(() => new Array(length).fill(""));
  const [error, setError] = useState<string>("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useImperativeHandle(ref, () => ({
    getValue() {
      return otp.join("");
    },
    validate() {
      if (otp.includes("")) {
        setError("Vui lòng nhập đầy đủ mã OTP.");
        return false;
      }
      setError("");
      return true;
    },
  }));

  const handleChange = (e: ChangeEvent<HTMLInputElement>, index: number) => {
    const value = e.target.value;
    if (isNaN(Number(value))) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    if (value && inputRefs.current[index + 1]) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      const newOtp = [...otp];
      newOtp[index] = "";
      setOtp(newOtp);
      setTimeout(() => inputRefs.current[index - 1]?.focus(), 1);
    }
  };

  return (
    <>
      <div className="flex items-center justify-center gap-2.5">
        {otp.map((data, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            className="h-10 w-10 rounded border border-solid border-[#ccc] text-center text-xl"
            type="text"
            name={`otp-${index}`}
            maxLength={1}
            value={data}
            onChange={(e) => handleChange(e, index)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            onFocus={(e) => e.target.select()}
          />
        ))}
      </div>
      {error && (
        <p className="mb-2.5 h-[1.8125rem] p-2 text-xs text-[red]">{error}</p>
      )}
    </>
  );
}
