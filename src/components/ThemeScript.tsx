/**
 * Script chạy đồng bộ trước khi paint: bật class `dark` trên <html> nếu user đã chọn
 * nền tối (localStorage "theme-dark") → không nháy theme khi tải trang.
 * Xem node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md
 */
const script = `try{if(JSON.parse(localStorage.getItem("theme-dark")))document.documentElement.classList.add("dark")}catch(e){}`;

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
