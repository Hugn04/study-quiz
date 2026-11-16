import type { Metadata } from "next";

import ServerProtectedRoute from "@/components/ServerProtectedRoute";
import { NO_INDEX } from "@/configs/seo";

/** Trang cần đăng nhập: không cho máy tìm kiếm index. */
export const metadata: Metadata = { robots: NO_INDEX };

/** Làm bài / tạo / sửa đề: cần đăng nhập. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <ServerProtectedRoute>{children}</ServerProtectedRoute>;
}
