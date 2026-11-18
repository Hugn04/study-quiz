import AccountLayout from "@/components/layout/AccountLayout";
import SiteFooter from "@/components/layout/SiteFooter";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AccountLayout>{children}</AccountLayout>
      <SiteFooter />
    </>
  );
}
