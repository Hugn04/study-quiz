/** Cách điền file CSV nhập đề (cột + từng dạng câu). */
const COLUMNS: [string, string][] = [
  ["Câu hỏi", "Bắt buộc. Nội dung câu hỏi."],
  ["Đáp án A, B, C…", "Mỗi cột một đáp án, thêm cột nếu cần (Đáp án E, F…)."],
  [
    "Đáp án đúng",
    "Chữ cái đáp án đúng: A hoặc A, C. Câu Đúng/Sai ghi Đúng / Sai.",
  ],
  ["Dạng câu", "Không bắt buộc — bỏ trống thì tự nhận Một / Nhiều đáp án."],
  ["Phần", "Tên phần trong đề; bỏ trống = giống dòng trên."],
  ["Giải thích · Điểm", "Không bắt buộc. Điểm từ 0.25 đến 100 (mặc định 1)."],
  [
    "Đề · Ngành · Tín chỉ",
    "Nhiều đề trong 1 file: ghi tên đề ở dòng đầu mỗi đề; bỏ trống = giống dòng trên.",
  ],
];

const TYPES: [string, string][] = [
  ["Một đáp án", "≥ 2 đáp án, Đáp án đúng ghi 1 chữ cái."],
  ["Nhiều đáp án", "≥ 2 đáp án, Đáp án đúng ghi nhiều chữ cái: A, C."],
  ["Đúng/Sai", "Không điền cột đáp án; Đáp án đúng ghi Đúng hoặc Sai."],
  ["Điền đáp án", "Mỗi cột đáp án là một cách viết được chấp nhận."],
  ["Sắp xếp", "Điền các mục theo đúng thứ tự; khi làm bài sẽ được xáo."],
  ["Ghép cặp", 'Mỗi ô một cặp dạng "vế trái | vế phải".'],
];

export default function CsvGuide() {
  return (
    <details className="group rounded-xl bg-theme px-3 py-2.5">
      <summary className="cursor-pointer text-xs font-semibold text-text/70 select-none">
        Cách điền file CSV
      </summary>
      <div className="mt-2.5 flex flex-col gap-3">
        <dl className="flex flex-col gap-1.5">
          {COLUMNS.map(([name, desc]) => (
            <div key={name} className="text-xs leading-relaxed">
              <dt className="inline text-xs font-semibold">{name}: </dt>
              <dd className="inline text-xs text-text/65">{desc}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold">Dạng câu (cột Dạng câu)</p>
          {TYPES.map(([name, desc]) => (
            <p key={name} className="text-xs leading-relaxed text-text/65">
              <b className="text-xs text-text">{name}</b> — {desc}
            </p>
          ))}
        </div>
        <p className="text-xs leading-relaxed text-text/55">
          Lưu file dạng CSV UTF-8, phân cách bằng dấu phẩy, chấm phẩy hoặc tab.
          Ô có dấu phẩy, xuống dòng hay ngoặc kép phải đặt trong ngoặc kép.
        </p>
      </div>
    </details>
  );
}
