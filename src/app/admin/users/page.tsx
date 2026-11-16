import type { Metadata } from "next";

import AdminUsers from "./_components/AdminUsers";

export const metadata: Metadata = { title: "Người dùng" };

export default function Page() {
  return <AdminUsers />;
}
