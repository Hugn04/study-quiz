import type { Metadata } from "next";

import CreateExample from "./_components/CreateExample";

export const metadata: Metadata = { title: "Tạo đề thi" };

export default function Page() {
  return <CreateExample />;
}
