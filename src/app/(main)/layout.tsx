import DefaultLayout from "@/components/layout/DefaultLayout";
import SiteFooter from "@/components/layout/SiteFooter";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DefaultLayout>{children}</DefaultLayout>
      <SiteFooter />
    </>
  );
}
