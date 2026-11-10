import { z } from "zod";

/* Schema zod cho các form tài khoản (đăng nhập, đăng ký, đổi mật khẩu). */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Độ dài mật khẩu tối thiểu — khớp với backend (AuthController@changePassword). */
export const PASSWORD_MIN = 6;

export const emailSchema = z
  .string()
  .trim()
  .min(1, "Vui lòng nhập email")
  .regex(EMAIL_REGEX, "Email không hợp lệ");

const passwordSchema = z
  .string()
  .min(1, "Vui lòng nhập mật khẩu")
  .min(PASSWORD_MIN, `Mật khẩu tối thiểu ${PASSWORD_MIN} ký tự`);

export const loginSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});
export type LoginValues = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    name: z.string().trim().min(1, "Vui lòng nhập họ và tên").max(255),
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu"),
  })
  .refine((v) => v.confirmPassword === v.password, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });
export type RegisterValues = z.infer<typeof registerSchema>;

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
    newPassword: z
      .string()
      .min(1, "Vui lòng nhập mật khẩu mới")
      .min(PASSWORD_MIN, `Mật khẩu mới tối thiểu ${PASSWORD_MIN} ký tự`),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới"),
  })
  .refine((v) => v.newPassword !== v.oldPassword, {
    path: ["newPassword"],
    message: "Mật khẩu mới phải khác mật khẩu hiện tại",
  })
  .refine((v) => v.confirmPassword === v.newPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại không khớp",
  });
export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
