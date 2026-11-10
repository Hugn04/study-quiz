import ServerProtectedRoute from "@/components/ServerProtectedRoute";

/** Các route trong group này yêu cầu đăng nhập. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <ServerProtectedRoute>{children}</ServerProtectedRoute>;
}
