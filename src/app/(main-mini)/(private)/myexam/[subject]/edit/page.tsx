import type { Metadata } from "next";
import { Suspense } from "react";

import EditExample from "./_components/EditExample";

export const metadata: Metadata = { title: "Sửa đề thi" };

export default function Page() {
  // Bản cũ không hiện gì trong lúc tải → fallback null.
  return (
    <Suspense fallback={null}>
      <EditExample />
    </Suspense>
  );
}
