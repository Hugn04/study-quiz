import type { Metadata } from "next";

import AdminAnalytics from "./_components/AdminAnalytics";

export const metadata: Metadata = { title: "Thống kê" };

export default function Page() {
  return <AdminAnalytics />;
}
