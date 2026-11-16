"use client";

import { faEnvelope, faUser } from "@fortawesome/free-regular-svg-icons";
import { faLock, faShieldHalved } from "@fortawesome/free-solid-svg-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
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
import { registerSchema, type RegisterValues } from "../../_lib/schemas";

/** Thời điểm gửi mã OTP (chỉ gọi trong handler submit). */
const now = () => Date.now();

export default function RegisterForm() {
  const router = useRouter();
  const { toastPromise } = useGlobalContext();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "", confirmPassword: "" },
    // Chỉ báo lỗi sau lần bấm "Đăng ký" đầu tiên, sau đó kiểm tra lại khi gõ.
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  // `values` đã qua zod (name/email đã trim).
  const onSubmit = async ({ name, email, password }: RegisterValues) => {
    if (loading) return;
    setLoading(true);
    const toastRegister = toastPromise("Đang gửi mã xác thực...");
    try {
      await request.post("auth/register/otp", { email });
      toastRegister.success("Đã gửi mã xác thực. Mời bạn kiểm tra email!");
      setNavState(ROUTES.verifyEmail, {
        name,
        email,
        password,
        sentAt: now(),
      });
      router.push(ROUTES.verifyEmail);
    } catch (error) {
      toastRegister.error(
        getApiErrorMessage(error, "Đã xảy ra lỗi khi gửi email!"),
      );
      setLoading(false);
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
        title="Tạo tài khoản"
        description="Đăng ký miễn phí để lưu đề, tạo đề và theo dõi kết quả."
      />

      <div className="flex flex-col gap-4">
        <Field
          id="name"
          label="Họ và tên"
          icon={faUser}
          autoComplete="name"
          placeholder="Nguyễn Văn A"
          error={errors.name?.message}
          disabled={loading}
          {...register("name")}
        />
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
          autoComplete="new-password"
          placeholder="Tối thiểu 6 ký tự"
          error={errors.password?.message}
          disabled={loading}
          {...register("password", {
            // Đổi mật khẩu → kiểm tra lại ô "nhập lại" nếu đã báo lỗi.
            deps: ["confirmPassword"],
          })}
        />
        <PasswordField
          id="confirm-password"
          label="Nhập lại mật khẩu"
          icon={faShieldHalved}
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu"
          error={errors.confirmPassword?.message}
          disabled={loading}
          {...register("confirmPassword")}
        />
      </div>

      <SubmitButton loading={loading} loadingText="Đang gửi mã...">
        Đăng ký
      </SubmitButton>

      <AuthSwitch
        question="Đã có tài khoản?"
        href={ROUTES.login}
        label="Đăng nhập"
      />
    </form>
  );
}
