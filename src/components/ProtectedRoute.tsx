"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";
import { useGlobalContext } from "@/hooks/useGlobalContext";

const noopSubscribe = () => () => {};

type ProtectedRouteProps = {
  children: ReactNode;
  /**
   * Server đã thấy cookie đăng nhập → render luôn nội dung (SSR) thay vì chờ hydrate.
   * Không có cookie (hoặc cookie không chia sẻ được sang domain Next) → chờ client
   * đọc user từ localStorage như bản CSR.
   */
  serverVerified?: boolean;
};

/** Chặn trang cần đăng nhập; không có user → toast + về /login. */
export default function ProtectedRoute({
  children,
  serverVerified = false,
}: ProtectedRouteProps) {
  const { user, auth, endedReason } = useAuth();
  const { showToast } = useGlobalContext();
  const router = useRouter();
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );

  useEffect(() => {
    auth(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mounted && !user) {
      // Bị khóa: AuthProvider đã báo lý do + chuyển trang → không báo thêm.
      if (endedReason !== "banned") {
        // toastId cố định → effect chạy lại (StrictMode / đổi deps) cũng chỉ hiện 1 toast.
        showToast("Bạn phải đăng nhập mới vào được trang này !", {
          toastId: "require-login",
        });
      }
      router.replace(ROUTES.login);
    }
  }, [mounted, user, router, showToast, endedReason]);

  // Server + lần hydrate: tin cookie. Sau khi mount: tin user ở client.
  const allowed = mounted ? !!user : serverVerified;
  if (!allowed) return null;
  return children;
}
