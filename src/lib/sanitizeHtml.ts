import { FilterXSS, type IWhiteList } from "xss";

/**
 * Làm sạch HTML do người dùng nhập (câu hỏi, đáp án, giải thích) trước khi render bằng
 * dangerouslySetInnerHTML — chống XSS (chèn <script>, onerror=, javascript:...).
 *
 * - Chỉ giữ thẻ định dạng trong danh sách dưới; thẻ lạ bị ESCAPE thành chữ (vd
 *   "#include <iostream>" vẫn hiện đúng thay vì bị nuốt).
 * - <script>, <style>, <iframe>... bị xoá cả nội dung.
 * - Mọi thuộc tính on*= bị bỏ; href / src chỉ nhận http(s), mailto, đường dẫn tương đối,
 *   data:image (mặc định của thư viện xss) → chặn javascript:.
 * - style chỉ giữ vài thuộc tính định dạng chữ (không position / background-image...).
 *
 * Chạy được cả server (SSR) lẫn trình duyệt.
 */

const TEXT_TAGS = [
  "p",
  "br",
  "b",
  "strong",
  "i",
  "em",
  "u",
  "s",
  "strike",
  "del",
  "ins",
  "mark",
  "sub",
  "sup",
  "small",
  "code",
  "pre",
  "kbd",
  "blockquote",
  "hr",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "caption",
  "colgroup",
  "col",
];

const whiteList: IWhiteList = {
  ...Object.fromEntries(TEXT_TAGS.map((tag) => [tag, ["style"]])),
  span: ["style"],
  div: ["style"],
  font: ["color"],
  ol: ["start", "type", "style"],
  td: ["colspan", "rowspan", "style"],
  th: ["colspan", "rowspan", "style"],
  img: ["src", "alt", "title", "width", "height", "style"],
  a: ["href", "title", "target", "rel"],
};

const filter = new FilterXSS({
  whiteList,
  // Xoá luôn nội dung của các thẻ nguy hiểm (không chỉ thẻ).
  stripIgnoreTagBody: [
    "script",
    "style",
    "iframe",
    "object",
    "embed",
    "noscript",
    "template",
  ],
  // Bỏ comment HTML (có thể chứa conditional comment của IE).
  allowCommentTag: false,
  css: {
    whiteList: {
      color: true,
      "background-color": true,
      "text-align": true,
      "text-decoration": true,
      "font-weight": true,
      "font-style": true,
      "vertical-align": true,
      width: true,
      height: true,
      "max-width": true,
    },
  },
  onTagAttr(tag, name) {
    // Link mở tab mới luôn kèm rel an toàn (chặn tabnabbing).
    if (tag === "a" && name === "target")
      return 'target="_blank" rel="noopener noreferrer nofollow"';
    if (tag === "a" && name === "rel") return "";
    return undefined;
  },
});

export function sanitizeHtml(html: string | null | undefined): string {
  return html ? filter.process(html) : "";
}

/**
 * Nội dung có thẻ khối (p, br, div, li...) → coi là HTML; ngược lại là chữ thường gõ tay
 * → cần `whitespace-pre-line` để giữ xuống dòng.
 */
export const looksLikeHtml = (text: string | null | undefined) =>
  !!text &&
  /<(p|br|div|ul|ol|li|table|h[1-6]|pre|blockquote)[\s/>]/i.test(text);
