/**
 * Dữ liệu có cấu trúc (schema.org JSON-LD) cho Google: render 1 thẻ <script> trong HTML SSR.
 * Escape `<` để nội dung (tên đề, câu hỏi...) không thể đóng thẻ script.
 */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\u003c"),
      }}
    />
  );
}
