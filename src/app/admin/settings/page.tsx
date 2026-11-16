import type { Metadata } from "next";

import AdminSettings from "./_components/AdminSettings";

export const metadata: Metadata = { title: "Giao diện" };

export default function Page() {
  return <AdminSettings />;
}
