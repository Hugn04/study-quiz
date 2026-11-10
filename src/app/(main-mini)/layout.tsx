import DefaultLayout from "@/components/layout/DefaultLayout";
import ServerProtectedRoute from "@/components/ServerProtectedRoute";

/** Trang làm bài / sửa đề: sidebar thu gọn, cần đăng nhập. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <DefaultLayout sideBarMini>
      <ServerProtectedRoute>{children}</ServerProtectedRoute>
    </DefaultLayout>
  );
}
