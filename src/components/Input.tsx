"use client";

import {
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type CSSProperties,
  type Ref,
} from "react";

import useDebounce from "@/hooks/useDebounce";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { cn } from "@/lib/utils";

export interface InputRef {
  getValue: () => string;
  validate: (isClick?: boolean) => string | false;
}

interface ValidateRules {
  require?: string;
  email?: string;
  min?: { value: number; message: string };
  confirm?: { value: { current: InputRef | null }; message: string };
  maxNumber?: { value: number; message: string };
  maxLength?: { value: number; message: string };
  showMessage?: string;
}

interface InputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "defaultValue"
> {
  style?: CSSProperties;
  validates?: ValidateRules;
  debouncedTime?: number;
  title?: string;
  toast?: boolean;
  defaultValue?: string;
  handleDebounce?: (value: string) => void;
  children?: React.ReactNode;
  ref?: Ref<InputRef>;
}

export default function Input({
  style,
  validates,
  debouncedTime = 1000,
  title,
  defaultValue = "",
  handleDebounce,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  toast: _toast,
  className,
  ref,
  ...props
}: InputProps) {
  const { showToast } = useGlobalContext();
  const [inputValue, setInputValue] = useState<string>(defaultValue);
  const inputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const inputId = props.id ?? generatedId;
  const [error, setError] = useState("");
  const debounceValue = useDebounce(inputValue, debouncedTime);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (handleDebounce) handleDebounce(defaultValue);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const Validation = {
    require: (message: string) => (inputValue ? false : message),
    email: (message: string) => {
      const regexEmail = /\w+([-+.']\w+)*@\w+([-.]\w+)*\.\w+([-.]\w+)*/;
      return regexEmail.test(inputValue.toString()) ? false : message;
    },
    min: (value: number, message: string) =>
      inputValue.toString().length >= value ? false : message,
    confirm: (value: { current: InputRef | null }, message: string) => {
      const valueConfirm = value?.current?.getValue();
      return valueConfirm === inputValue ? false : message;
    },
    maxNumber: (value: number, message: string) => {
      const valueNumber = Number.parseInt(inputValue);
      if (Number.isNaN(valueNumber)) return "Đây không phải số";
      return valueNumber <= value ? false : message;
    },
    maxLength: (value: number, message: string) =>
      inputValue.toString().length <= value ? false : message,
    showMessage: (message: string) => message,
  };

  // isClick = true khi được gọi từ Button (validateInput) → hiện toast.
  const validate = (isClick = false): string | false => {
    if (validates) {
      for (const key of Object.keys(validates) as (keyof ValidateRules)[]) {
        const rule = validates[key];
        if (rule === undefined) continue;

        let result: string | false = false;
        switch (key) {
          case "require":
            result = Validation.require(rule as string);
            break;
          case "showMessage":
            result = Validation.showMessage(rule as string);
            break;
          case "email":
            result = Validation.email(rule as string);
            break;
          case "min": {
            const { value, message } = rule as {
              value: number;
              message: string;
            };
            result = Validation.min(value, message);
            break;
          }
          case "confirm": {
            const { value, message } = rule as {
              value: { current: InputRef | null };
              message: string;
            };
            result = Validation.confirm(value, message);
            break;
          }
          case "maxNumber": {
            const { value, message } = rule as {
              value: number;
              message: string;
            };
            result = Validation.maxNumber(value, message);
            break;
          }
          case "maxLength": {
            const { value, message } = rule as {
              value: number;
              message: string;
            };
            result = Validation.maxLength(value, message);
            break;
          }
        }

        if (result) {
          setError(result);
          if (isClick) showToast(result);
          return result;
        }
      }
    }
    setError("");
    return false;
  };

  useImperativeHandle(ref, () => ({
    getValue() {
      return inputValue;
    },
    validate,
  }));

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (handleDebounce) handleDebounce(debounceValue);
    // Validate lại sau khi ngừng gõ (giữ hành vi bản cũ).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (validates && debounceValue !== "") validate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounceValue]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  return (
    // Cùng kiểu với Select: cao 44px, nhãn nằm trên viền, viền cam + vòng sáng khi focus.
    <div className="flex min-w-44 flex-col" style={style}>
      <div className="relative w-full">
        {title && (
          <label
            htmlFor={inputId}
            className="pointer-events-none absolute -top-2 left-3 z-1 bg-surface px-1 text-xs leading-4 font-medium text-text/70"
          >
            {title}
          </label>
        )}
        <input
          id={inputId}
          ref={inputRef}
          placeholder=" "
          value={inputValue}
          onChange={handleInputChange}
          onBlur={validates ? () => validate() : undefined}
          aria-invalid={!!error}
          className={cn(
            "h-11 w-full rounded-lg border border-solid border-disable bg-surface px-3 text-sm text-text outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-sm placeholder:text-text/40 hover:border-text/30 xsm:text-base xsm:placeholder:text-base focus:border-primary focus:ring-3 focus:ring-primary/15",
            error &&
              "border-[#e5484d] hover:border-[#e5484d] focus:border-[#e5484d] focus:ring-[#e5484d]/15",
            className,
          )}
          {...props}
        />
      </div>
      {error && <p className="mt-1 text-xs text-[#e5484d]">{error}</p>}
    </div>
  );
}
