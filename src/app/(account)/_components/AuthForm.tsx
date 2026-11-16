"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import { faEye, faEyeSlash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type { AxiosError } from "axios";
import Link from "next/link";
import {
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";

/*
 * Các khối giao diện dùng chung cho form tài khoản. Validate bằng zod (`../_lib/schemas`)
 * qua react-hook-form: `<Field {...register("email")} error={errors.email?.message} />`.
 */

/**
 * Lấy message lỗi từ response API. Laravel trả `{ message }` (đăng nhập) hoặc
 * chuỗi trơn (các API OTP: `"Email này đã được đăng ký rồi !"`).
 */
export const getApiErrorMessage = (error: unknown, fallback: string) => {
  const err = error as AxiosError<{ message?: string } | string>;
  if (!err.response) return "Không thể kết nối tới máy chủ!";
  const data = err.response.data;
  if (typeof data === "string") return data || fallback;
  return data?.message || fallback;
};

export function AuthHeader({
  title,
  description,
}: {
  title: string;
  description: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-1">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="text-sm text-text/60">{description}</p>
    </div>
  );
}

const inputClass =
  "h-full min-w-0 flex-1 border-none bg-transparent text-sm text-text outline-none placeholder:text-sm placeholder:text-text/40 xsm:text-base xsm:placeholder:text-base";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon: IconDefinition;
  error?: string;
  /** Nút / link nhỏ bên phải nhãn (vd "Quên mật khẩu?"). */
  action?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

function FieldFrame({
  id,
  label,
  icon,
  error,
  action,
  children,
}: Pick<FieldProps, "id" | "label" | "icon" | "error" | "action"> & {
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {action}
      </div>
      <div
        className={cn(
          "flex h-11 items-center gap-2.5 rounded-lg border border-solid border-disable bg-surface px-3 transition-[border-color,box-shadow] duration-200 focus-within:border-primary focus-within:ring-3 focus-within:ring-primary/15",
          error &&
            "border-[#e5484d] focus-within:border-[#e5484d] focus-within:ring-[#e5484d]/15",
        )}
      >
        <FontAwesomeIcon className="w-4 text-sm text-text/40" icon={icon} />
        {children}
      </div>
      {/* Chỉ chiếm chỗ khi có lỗi → các ô nằm sát nhau như bình thường. */}
      {error && (
        <p id={`${id}-error`} className="text-xs leading-4 text-[#e5484d]">
          {error}
        </p>
      )}
    </div>
  );
}

export function Field({
  id,
  label,
  icon,
  error,
  action,
  ...props
}: FieldProps) {
  return (
    <FieldFrame id={id} label={label} icon={icon} error={error} action={action}>
      <input
        id={id}
        className={inputClass}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
    </FieldFrame>
  );
}

/** Ô mật khẩu có nút hiện / ẩn. */
export function PasswordField({
  id,
  label,
  icon,
  error,
  action,
  ...props
}: Omit<FieldProps, "type">) {
  const [show, setShow] = useState(false);
  return (
    <FieldFrame id={id} label={label} icon={icon} error={error} action={action}>
      <input
        id={id}
        type={show ? "text" : "password"}
        className={inputClass}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border-none bg-transparent text-text/50 hover:bg-theme hover:text-text xsm:-mr-1.5 xsm:h-9 xsm:w-9"
        aria-label={show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      >
        <FontAwesomeIcon className="text-sm" icon={show ? faEyeSlash : faEye} />
      </button>
    </FieldFrame>
  );
}

export function SubmitButton({
  loading,
  disabled,
  loadingText,
  children,
}: {
  loading: boolean;
  disabled?: boolean;
  loadingText: string;
  children: string;
}) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      className="mt-6 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border-none bg-primary text-white transition-[filter,opacity] duration-200 hover:brightness-95 active:brightness-90 disabled:cursor-default disabled:opacity-70"
    >
      {loading && <Spinner className="size-4" />}
      <span className="text-base font-semibold">
        {loading ? loadingText : children}
      </span>
    </button>
  );
}

/** Dòng cuối form: "Chưa có tài khoản? Đăng ký ngay". */
export function AuthSwitch({
  question,
  href,
  label,
}: {
  question: string;
  href: string;
  label: string;
}) {
  return (
    <p className="mt-6 text-center text-sm text-text/70">
      {question}{" "}
      <Link
        href={href}
        className="text-sm font-semibold text-primary hover:underline xsm:inline-block xsm:py-1.5"
      >
        {label}
      </Link>
    </p>
  );
}
