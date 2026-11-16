import type { Metadata } from "next";

import AdminSectors from "./_components/AdminSectors";

export const metadata: Metadata = { title: "Ngành học" };

export default function Page() {
  return <AdminSectors />;
}
