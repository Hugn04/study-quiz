import type { Metadata } from "next";

import ServerProtectedRoute from "@/components/ServerProtectedRoute";
import { NO_INDEX } from "@/configs/seo";

import AdminShell from "./_components/AdminShell";

export const metadata: Metadata = {
  title: { default: "Trang quản trị", template: "%s · Quản trị" },
  robots: NO_INDEX,
};

/** Trang quản trị: cần đăng nhập + role administrator / manager (kiểm tra trong AdminShell). */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <ServerProtectedRoute>
      <AdminShell>{children}</AdminShell>
    </ServerProtectedRoute>
  );
}
