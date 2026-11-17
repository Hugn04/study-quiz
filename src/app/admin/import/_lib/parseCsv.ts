/**
 * Đọc file CSV / TSV thành mảng dòng × ô (chuỗi) để đưa vào `parseExamCsv` (xem file mẫu
 * public/templates/mau-nhap-de-thi.csv). Dùng cho dữ liệu cào / xuất từ công cụ khác.
 *
 * - Mã hoá: UTF-8 (có/không BOM), UTF-16 (BOM — Excel "Unicode Text"); không phải UTF-8
 *   hợp lệ thì thử Windows-1258 (CSV tiếng Việt Excel cũ).
 * - Dấu phân cách tự nhận: `,` `;` (Excel locale VN) hoặc tab; dòng `sep=;` đầu file
 *   (Excel) được tôn trọng.
 * - Chuẩn RFC 4180: ô trong ngoặc kép được chứa dấu phân cách, xuống dòng, `""` = `"`.
 */

export type CsvRows = string[][];

const DELIMITERS = [",", ";", "\t"] as const;

/** Bytes → chuỗi theo BOM / thử UTF-8 chặt rồi Windows-1258. */
export function decodeCsv(bytes: Uint8Array): string {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    return new TextDecoder("utf-16le").decode(bytes);
  }
  if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    return new TextDecoder("utf-16be").decode(bytes);
  }
  try {
    // TextDecoder UTF-8 tự bỏ BOM.
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1258").decode(bytes);
  }
}

/** Đếm dấu phân cách nằm ngoài ngoặc kép ở dòng đầu tiên (dòng tiêu đề). */
function detectDelimiter(text: string): string {
  let firstLine = "";
  let quoted = false;
  for (const ch of text) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && (ch === "\n" || ch === "\r")) break;
    firstLine += quoted ? "" : ch;
  }
  let best: string = ",";
  let bestCount = 0;
  for (const d of DELIMITERS) {
    const count = firstLine.split(d).length - 1;
    if (count > bestCount) {
      best = d;
      bestCount = count;
    }
  }
  return best;
}

export function parseCsv(input: string): CsvRows {
  let text = input.replace(/^﻿/, "");

  let delimiter: string | undefined;
  const sep = text.match(/^sep=(.)\r?\n/i);
  if (sep) {
    delimiter = sep[1];
    text = text.slice(sep[0].length);
  }
  delimiter ??= detectDelimiter(text);

  const rows: CsvRows = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let i = 0;

  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    rows.push(row);
    row = [];
  };

  while (i < text.length) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 2;
          continue;
        }
        quoted = false;
      } else {
        cell += ch;
      }
      i++;
      continue;
    }
    if (ch === '"' && cell === "") {
      quoted = true;
    } else if (ch === delimiter) {
      endCell();
    } else if (ch === "\r" || ch === "\n") {
      endRow();
      if (ch === "\r" && text[i + 1] === "\n") i++;
    } else {
      cell += ch;
    }
    i++;
  }
  // Dòng cuối không có xuống dòng.
  if (cell !== "" || row.length > 0) endRow();

  return rows;
}

export async function readCsvFile(file: File): Promise<CsvRows> {
  return parseCsv(decodeCsv(new Uint8Array(await file.arrayBuffer())));
}
