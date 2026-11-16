"use client";

import {
  faKey,
  faLock,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";

import {
  AuthHeader,
  getApiErrorMessage,
  PasswordField,
  SubmitButton,
} from "../../../_components/AuthForm";
import {
  changePasswordSchema,
  PASSWORD_MIN,
  type ChangePasswordValues,
} from "../../../_lib/schemas";

export default function ChangePasswordForm() {
  const { user } = useAuth();
  const { toastPromise } = useGlobalContext();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { oldPassword: "", newPassword: "", confirmPassword: "" },
    mode: "onSubmit",
    reValidateMode: "onChange",
  });

  const onSubmit = async ({
    oldPassword,
    newPassword,
  }: ChangePasswordValues) => {
    if (loading) return;
    setLoading(true);
    const toastChange = toastPromise("Đang đổi mật khẩu...");
    try {
      const { data } = await request.put<string>("auth/password", {
        oldPassword,
        newPassword,
      });
      toastChange.success(data || "Đổi mật khẩu thành công!");
      // Backend đã thu hồi mọi phiên đăng nhập; về trang chủ, Header tự đồng bộ
      // trạng thái đăng xuất (giống bản cũ).
      router.push(ROUTES.home);
    } catch (error) {
      const message = getApiErrorMessage(error, "Đổi mật khẩu thất bại!");
      toastChange.error(message);
      // Sai mật khẩu hiện tại → báo ngay dưới ô tương ứng.
      if (/mật khẩu cũ/i.test(message)) {
        setError(
          "oldPassword",
          { message: "Mật khẩu hiện tại không đúng" },
          { shouldFocus: true },
        );
      }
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
        title="Đổi mật khẩu"
        description={
          user ? (
            <>
              Tài khoản{" "}
              <span className="text-sm font-medium wrap-anywhere">
                {user.email}
              </span>
              . Sau khi đổi, bạn cần đăng nhập lại trên mọi thiết bị.
            </>
          ) : (
            "Sau khi đổi, bạn cần đăng nhập lại trên mọi thiết bị."
          )
        }
      />

      <div className="flex flex-col gap-4">
        <PasswordField
          id="old-password"
          label="Mật khẩu hiện tại"
          icon={faKey}
          autoComplete="current-password"
          placeholder="Nhập mật khẩu hiện tại"
          error={errors.oldPassword?.message}
          disabled={loading}
          {...register("oldPassword", { deps: ["newPassword"] })}
        />
        <PasswordField
          id="new-password"
          label="Mật khẩu mới"
          icon={faLock}
          autoComplete="new-password"
          placeholder={`Tối thiểu ${PASSWORD_MIN} ký tự`}
          error={errors.newPassword?.message}
          disabled={loading}
          {...register("newPassword", { deps: ["confirmPassword"] })}
        />
        <PasswordField
          id="confirm-password"
          label="Nhập lại mật khẩu mới"
          icon={faShieldHalved}
          autoComplete="new-password"
          placeholder="Nhập lại mật khẩu mới"
          error={errors.confirmPassword?.message}
          disabled={loading}
          {...register("confirmPassword")}
        />
      </div>

      <SubmitButton loading={loading} loadingText="Đang đổi mật khẩu...">
        Đổi mật khẩu
      </SubmitButton>
    </form>
  );
}
