/**
 * Trường văn bản do người dùng nhập: GIỮ NGUYÊN chuỗi dù trông giống số
 * (vd đáp án "2", tên đề "2024", vế ghép cặp "10"). Đổi sang number sẽ làm
 * `.trim()` / so khớp chuỗi lỗi và hiển thị sai ("01" → 1).
 */
const TEXT_KEYS = new Set([
  "name",
  "option",
  "match",
  "explanation",
  "content",
  "slug",
  "email",
  "label",
  "message",
]);

/**
 * Đệ quy đổi chuỗi số trong response API sang number (hành vi bản cũ — API Laravel
 * từng trả số dạng chuỗi), trừ các trường văn bản ở TEXT_KEYS.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function convertStringToNumber(data: any): any {
  if (typeof data === "object" && data !== null) {
    Object.keys(data).forEach((key) => {
      const value = data[key];
      if (TEXT_KEYS.has(key) && typeof value === "string") return;
      if (typeof value === "string" && value !== "" && !isNaN(Number(value))) {
        data[key] = Number(value);
      } else if (typeof value === "object" && value !== null) {
        data[key] = convertStringToNumber(value);
      }
    });
  }
  return data;
}
