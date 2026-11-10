import type { Metadata } from "next";
import { Suspense } from "react";

import Contest from "./_components/Contest";

export const metadata: Metadata = {
  title: "Làm bài thi",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <Contest />
    </Suspense>
  );
}
