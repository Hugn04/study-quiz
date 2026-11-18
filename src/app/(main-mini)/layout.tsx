import DefaultLayout from "@/components/layout/DefaultLayout";
import SiteFooter from "@/components/layout/SiteFooter";

/**
 * Trang làm bài / sửa đề / xem trước đề: sidebar thu gọn.
 * Xem đề (/exams/<slug>) công khai cho khách + SEO; phần cần đăng nhập nằm trong (private).
 */
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DefaultLayout sideBarMini>{children}</DefaultLayout>
      <SiteFooter />
    </>
  );
}
