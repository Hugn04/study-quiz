import type { Metadata } from "next";

import InfiniteScrollTest from "./_components/InfiniteScrollTest";

export const metadata: Metadata = {
  title: "Test",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <>
      <h1 className="sr-only">Test</h1>
      <InfiniteScrollTest />
    </>
  );
}
