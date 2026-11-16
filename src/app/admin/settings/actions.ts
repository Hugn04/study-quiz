"use server";

import { updateTag } from "next/cache";

/**
 * Sau khi administrator lưu cấu hình giao diện (API Laravel) → xóa cache "settings" để mọi
 * trang render lại với màu / logo / ảnh mặc định mới ngay lần tải tiếp theo.
 * Chỉ làm mới cache (không đổi dữ liệu) nên không cần kiểm tra quyền ở đây.
 */
export async function refreshSiteSettings() {
  updateTag("settings");
}
