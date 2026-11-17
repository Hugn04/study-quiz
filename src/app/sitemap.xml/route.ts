import { absoluteUrl } from "@/configs/seo";
import { getSitemapExams } from "@/services/sitemap";

/** Sitemap con, chia theo thư mục route. */
const SITEMAPS = ["/pages/sitemap.xml", "/exams/sitemap.xml"];

/**
 * GET /sitemap.xml — sitemap index (robots.txt trỏ tới đây):
 *  - /pages/sitemap.xml : trang cố định (trang chủ, danh sách đề);
 *  - /exams/sitemap.xml : từng đề thi.
 * Next chưa có metadata route cho sitemap index nên tự dựng XML.
 */
export async function GET() {
  const newest = (await getSitemapExams())[0]?.updated_at;
  const lastmod = newest
    ? `<lastmod>${new Date(newest).toISOString()}</lastmod>`
    : "";
  const entries = SITEMAPS.map(
    (path) => `  <sitemap><loc>${absoluteUrl(path)}</loc>${lastmod}</sitemap>`,
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>
`;
  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
