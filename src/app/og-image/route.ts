import { connection } from "next/server";

import { SITE, shareImageUrl } from "@/configs/seo";
import { getSiteSettings } from "@/services/settings";

/**
 * GET /og-image — ảnh chia sẻ mạng xã hội mặc định (og:image của mọi trang không có ảnh
 * riêng). Ảnh administrator đặt trong Giao diện → trả thẳng nội dung ảnh (cắt 1200×630);
 * chưa đặt / tải lỗi → chuyển sang ảnh có sẵn.
 */
export async function GET(request: Request) {
  await connection();
  const fallback = new URL(SITE.ogFallback, request.url);
  const { og_image } = await getSiteSettings();
  if (!og_image) return Response.redirect(fallback, 302);

  try {
    const res = await fetch(shareImageUrl(og_image), {
      signal: AbortSignal.timeout(8000),
    });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !type.startsWith("image/"))
      throw new Error(`HTTP ${res.status}`);
    return new Response(res.body, {
      headers: {
        "Content-Type": type,
        // Mạng xã hội tự cache lâu; ở đây 1 giờ để đổi ảnh trong admin sớm có hiệu lực.
        "Cache-Control": "public, max-age=3600, s-maxage=3600",
      },
    });
  } catch {
    return Response.redirect(fallback, 302);
  }
}
