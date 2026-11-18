/**
 * Script chạy đồng bộ trước khi paint → không nháy khi tải trang:
 * - Bật class `dark` trên <html> theo lựa chọn ở trang Cài đặt (localStorage "theme":
 *   "light" | "dark" | "system"). Chuyển khoá cũ "theme-dark" (true / false) sang khoá mới.
 * - Màu chủ đạo riêng (localStorage "accent-color", mã #rrggbb) → `--primary` inline trên
 *   <html>, đè màu administrator đặt. Không có → giữ màu của administrator.
 * Xem node_modules/next/dist/docs/01-app/02-guides/preventing-flash-before-hydration.md
 */
const script = `try{var k="theme",r=localStorage.getItem(k),p="light";if(r===null){var o=localStorage.getItem("theme-dark");if(o!==null){p=JSON.parse(o)?"dark":"light";localStorage.setItem(k,JSON.stringify(p));localStorage.removeItem("theme-dark")}}else{p=JSON.parse(r)}if(p==="dark"||(p==="system"&&matchMedia("(prefers-color-scheme: dark)").matches))document.documentElement.classList.add("dark")}catch(e){}try{var a=JSON.parse(localStorage.getItem("accent-color"));if(typeof a==="string"&&/^#[0-9a-f]{6}$/i.test(a))document.documentElement.style.setProperty("--primary",a)}catch(e){}`;

export default function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
