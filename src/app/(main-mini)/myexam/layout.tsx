import DesktopOnly from "./_components/DesktopOnly";

/** Tạo / sửa đề: chỉ hỗ trợ màn hình >= 640px. */
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DesktopOnly>{children}</DesktopOnly>;
}
