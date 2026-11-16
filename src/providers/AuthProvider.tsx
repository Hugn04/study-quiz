"use client";

import type { AxiosError } from "axios";
import { useRouter } from "next/navigation";
import { createContext, useEffect, useState, type ReactNode } from "react";
import { useDispatch } from "react-redux";

import ROUTES from "@/configs/routes";
import request, { BANNED_EVENT } from "@/fetches/request";
import { useGlobalContext } from "@/hooks/useGlobalContext";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type {
  AuthContextType,
  GoogleLoginInfo,
  LoginInfo,
  User,
  UserLogin,
} from "@/types/auth";
import safeNext from "@/utils/safeNext";

export const AuthContext = createContext<AuthContextType | undefined>(
  undefined,
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useLocalStorage<User | null>("user", null);
  const router = useRouter();
  const { toastPromise, showToast } = useGlobalContext();
  const [endedReason, setEndedReason] = useState<"banned" | null>(null);
  const dispatch = useDispatch();

  // Bị khóa giữa chừng (API trả code "banned") → đăng xuất ngay, báo lý do, về trang đăng nhập.
  useEffect(() => {
    const onBanned = (event: Event) => {
      const message = (event as CustomEvent<string | undefined>).detail;
      dispatch({ type: "RESET_STORE" });
      setEndedReason("banned");
      setUser(null);
      showToast(message || "Tài khoản của bạn đã bị khóa.", {
        toastId: "account-banned",
        autoClose: 6000,
      });
      router.replace(ROUTES.login);
    };
    window.addEventListener(BANNED_EVENT, onBanned);
    return () => window.removeEventListener(BANNED_EVENT, onBanned);
  }, [dispatch, router, setUser, showToast]);

  // Đang mở web (tab đang hiện) → ping 2 phút / lần để admin thấy là đang online.
  const loggedIn = !!user;
  useEffect(() => {
    if (!loggedIn) return;
    const ping = () => {
      if (document.visibilityState === "visible") {
        request.post("users/me/heartbeat").catch(() => {});
      }
    };
    ping();
    const timer = setInterval(ping, 2 * 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, [loggedIn]);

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

      setEndedReason(null);
      setUser(data?.user ?? null);
      toastLogin.success("Đăng nhập thành công");
      router.push(safeNext() ?? ROUTES.home);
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
      // Chỉ 401 (đã thử refresh mà vẫn bị từ chối) mới là hết phiên. Lỗi mạng / 5xx /
      // timeout chỉ là API tạm lỗi → giữ nguyên đăng nhập, không đá người dùng ra.
      if ((error as AxiosError).response?.status !== 401) {
        console.log(error);
        return !!user;
      }
      dispatch({ type: "RESET_STORE" });
      setUser(null);
      if (redirect) {
        router.replace(ROUTES.login);
      }
      return false;
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, auth, endedReason }}>
      {children}
    </AuthContext.Provider>
  );
}
