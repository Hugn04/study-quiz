import { Suspense, type ReactNode } from "react";

import Loading from "@/components/Loading";
import ProtectedRoute from "@/components/ProtectedRoute";
import { hasAuthCookie } from "@/fetches/serverRequest";

async function Gate({ children }: { children: ReactNode }) {
  const serverVerified = await hasAuthCookie();
  return (
    <ProtectedRoute serverVerified={serverVerified}>{children}</ProtectedRoute>
  );
}

/**
 * Dùng trong `layout.tsx` của các route cần đăng nhập. Đọc cookie (runtime data) nên phải
 * nằm trong <Suspense> (Cache Components) — fallback là spinner giữa trang.
 */
export default function ServerProtectedRoute({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex h-full w-full items-center justify-center py-10">
          <Loading />
        </div>
      }
    >
      <Gate>{children}</Gate>
    </Suspense>
  );
}
