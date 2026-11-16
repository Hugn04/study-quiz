import type { Metadata } from "next";

import AdminTools from "./_components/AdminTools";

export const metadata: Metadata = { title: "Công cụ" };

export default function Page() {
  return <AdminTools />;
}
