"use client";

import Button from "@/components/Button";
import ROUTES from "@/configs/routes";
import { useAuth } from "@/hooks/useAuth";

/** Nút "Đăng nhập" ở hero — chỉ hiện khi chưa đăng nhập. */
export default function LoginButton({ className }: { className?: string }) {
  const { user } = useAuth();

  if (user) return null;

  return (
    <Button to={ROUTES.login} className={className}>
      Đăng nhập
    </Button>
  );
}
