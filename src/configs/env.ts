/** Bỏ dấu `/` thừa ở cuối URL (env có hay không có `/` đều chạy). */
const trimSlash = (url: string) => url.replace(/\/+$/, "");

const ENV = {
  APP_NAME: process.env.NEXT_PUBLIC_APP_NAME ?? "HugnQuiz",
  DOMAIN: process.env.NEXT_PUBLIC_DOMAIN ?? "",
  /**
   * URL tuyệt đối của API Laravel (KHÔNG có `/` ở cuối) — chỉ dùng ở SERVER
   * (SSR, `use cache`) và làm đích cho proxy `/api/*` trong next.config.ts.
   */
  API_URL: trimSlash(process.env.NEXT_PUBLIC_API_URL ?? ""),
  /**
   * Gốc API phía TRÌNH DUYỆT: proxy cùng tên miền frontend (next.config.ts rewrites
   * `/api/*` → API_URL). Nhờ vậy cookie đăng nhập `token` là cookie first-party của tên
   * miền frontend → không bị chặn khi frontend và backend khác tên miền.
   */
  CLIENT_API_URL: "/api",
  GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "",
};

export default ENV;
