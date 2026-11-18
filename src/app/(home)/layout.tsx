import HomeLayout from "@/components/layout/HomeLayout";
import SiteFooter from "@/components/layout/SiteFooter";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <HomeLayout>{children}</HomeLayout>
      <SiteFooter />
    </>
  );
}
