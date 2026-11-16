import type { Metadata } from "next";

import AdminSite from "./_components/AdminSite";

export const metadata: Metadata = { title: "Thông tin site" };

export default function Page() {
  return <AdminSite />;
}
