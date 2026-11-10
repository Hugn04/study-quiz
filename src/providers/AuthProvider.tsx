"use client";

import type { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { createContext, type ReactNode } from "react";
import { useDispatch } from "react-redux";

import ROUTES from "@/configs/routes";
import request from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type {
  AuthContextType,
  GoogleLoginInfo,
  LoginInfo,
  User,
  UserLogin,
} from "@/types/auth";

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useLocalStorage<User | null>("user", null);
  const router = useRouter();
  const { toastPromise } = useGlobalContext();
  const dispatch = useDispatch();

  /** Trả về true nếu đăng nhập thành công (để form tắt trạng thái loading / hiện lỗi). */
  const login = async (info: LoginInfo | GoogleLoginInfo) => {
    const toastLogin = toastPromise("Đang đăng nhập...");
    try {
      const { data } =
        "googleAccessToken" in info
          ? await request.post<UserLogin>("auth/google", {
              access_token: info.googleAccessToken,
            })
          : await request.post<UserLogin>("auth/login", info);

      setUser(data?.user ?? null);
      toastLogin.success("Đăng nhập thành công");
      router.push(ROUTES.home);
      return true;
    } catch (error) {
      const err = error as AxiosError<{ message?: string }>;
      toastLogin.error(
        err.response
          ? err.response.data?.message || "Đăng nhập thất bại!"
          : "Không thể kết nối tới máy chủ!",
      );
      return false;
    }
  };

  const logout = async () => {
    const toastLogout = toastPromise("Đang đăng xuất...");
    try {
      await request.post("auth/logout");
      setUser(null);
      toastLogout.success("Đã đăng xuất thành công !");
      router.replace(ROUTES.home);
    } catch (error) {
      console.log(error);
      toastLogout.error("Đăng xuất thất bại !");
    }
  };

  const auth = async (redirect = true) => {
    try {
      const { data } = await request.get<User>("auth/me");
      if (JSON.stringify(user) !== JSON.stringify(data)) {
        setUser(data);
      }
      return true;
    } catch (error) {
      console.log(error);
      dispatch({ type: "RESET_STORE" });
      setUser(null);
      if (redirect) {
        router.replace(ROUTES.login);
      }
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, auth }}>
      {children}
    </AuthContext.Provider>
  );
}
