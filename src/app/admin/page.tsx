import type { Metadata } from "next";

import AdminOverview from "./_components/AdminOverview";

// Cùng segment với layout nên không ăn template của layout → ghi đầy đủ.
export const metadata: Metadata = {
  title: { absolute: "Tổng quan · Quản trị" },
};

export default function Page() {
  return <AdminOverview />;
}
