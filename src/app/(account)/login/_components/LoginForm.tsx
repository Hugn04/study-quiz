"use client";

import { faEnvelope } from "@fortawesome/free-regular-svg-icons";
import { faLock } from "@fortawesome/free-solid-svg-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { setNavState } from "@/hooks/useNavState";

import {
  AuthHeader,
  AuthSwitch,
  Field,
  getApiErrorMessage,
  PasswordField,
  SubmitButton,
} from "../../_components/AuthForm";
import { emailSchema, loginSchema, type LoginValues } from "../../_lib/schemas";
import LoginWithGoogle from "./LoginWithGoogle";

export default function LoginForm() {
  const { login } = useAuth();
  const { toastPromise } = useGlobalContext();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    resetField,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    // Chỉ báo lỗi sau lần bấm "Đăng nhập" đầu tiên, sau đó kiểm tra lại khi gõ.
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const [loading, setLoading] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const busy = loading || sendingReset;

  const onSubmit = async (values: LoginValues) => {
    if (busy) return;
    setLoading(true);
    const ok = await login(values);
    // Thành công thì trang tự chuyển đi — giữ loading để tránh bấm lại.
    if (!ok) {
      setLoading(false);
      resetField("password");
    }
  };

  const handleForgotPassword = async () => {
    if (busy) return;
    // Quên mật khẩu chỉ cần email → validate riêng ô email.
    const parsed = emailSchema.safeParse(getValues("email"));
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Email không hợp lệ";
      setError(
        "email",
        {
          message:
            message === "Vui lòng nhập email"
              ? "Nhập email để lấy lại mật khẩu"
              : message,
        },
        { shouldFocus: true },
      );
      return;
    }

    const email = parsed.data;
    setSendingReset(true);
    const toastReset = toastPromise("Đang gửi mã xác thực...");
    try {
      await request.post("auth/password/reset/otp", { email });
      toastReset.success("Đã gửi mã xác thực. Mời bạn kiểm tra email!");
      setNavState(ROUTES.verifyEmail, { email, sentAt: Date.now() });
      router.push(ROUTES.verifyEmail);
    } catch (error) {
      toastReset.error(
        getApiErrorMessage(error, "Đã xảy ra lỗi khi gửi email!"),
      );
      setSendingReset(false);
    }
  };

  return (
    <form
      // POST: lỡ bấm trước khi JS tải xong, form gửi theo cách gốc cũng không đưa
      // mật khẩu lên URL (GET mặc định → lộ trong lịch sử trình duyệt / log server).
      method="post"
      className="flex flex-col px-6 pt-4"
      onSubmit={handleSubmit(onSubmit)}
      noValidate
    >
      <AuthHeader
        title="Đăng nhập"
        description="Chào mừng bạn quay lại, đăng nhập để tiếp tục ôn thi."
      />

      <div className="flex flex-col gap-4">
        <Field
          id="email"
          label="Email"
          icon={faEnvelope}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="ban@example.com"
          error={errors.email?.message}
          disabled={loading}
          {...register("email")}
        />
        <PasswordField
          id="password"
          label="Mật khẩu"
          icon={faLock}
          autoComplete="current-password"
          placeholder="Nhập mật khẩu"
          error={errors.password?.message}
          disabled={loading}
          {...register("password")}
          action={
            <button
              type="button"
              onClick={handleForgotPassword}
              disabled={busy}
              className="cursor-pointer border-none bg-transparent p-0 text-xs font-medium text-primary hover:underline disabled:cursor-default disabled:opacity-60 xsm:-my-1.5 xsm:py-1.5 xsm:text-sm"
            >
              {sendingReset ? "Đang gửi..." : "Quên mật khẩu?"}
            </button>
          }
        />
      </div>

      <SubmitButton
        loading={loading}
        disabled={busy}
        loadingText="Đang đăng nhập..."
      >
        Đăng nhập
      </SubmitButton>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-disable" />
        <span className="text-xs text-text/50">hoặc</span>
        <span className="h-px flex-1 bg-disable" />
      </div>

      <LoginWithGoogle loading={busy} setLoading={setLoading} />

      <AuthSwitch
        question="Chưa có tài khoản?"
        href={ROUTES.register}
        label="Đăng ký ngay"
      />
    </form>
  );
}
