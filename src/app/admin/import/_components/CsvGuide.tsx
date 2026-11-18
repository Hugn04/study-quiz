/** Cách điền file CSV nhập đề (mọi câu là câu một đáp án). */
const COLUMNS: [string, string][] = [
  ["Câu hỏi", "Bắt buộc. Nội dung câu hỏi."],
  [
    "Đáp án A, B, C…",
    "Mỗi cột một đáp án — cần bao nhiêu thêm bấy nhiêu cột (Đáp án E, F, G…), câu nào ít đáp án thì để trống cột thừa. Tên cột cũng có thể là A, B, C… hoặc Đáp án 1, 2, 3….",
  ],
  [
    "Đáp án đúng",
    "Chữ cái của đáp án đúng: A, b, 2, B.… hoặc ghi nguyên nội dung đáp án đúng.",
  ],
  ["Phần", "Tên phần trong đề; bỏ trống = giống dòng trên."],
  ["Giải thích · Điểm", "Không bắt buộc. Điểm từ 0.25 đến 100 (mặc định 1)."],
  [
    "Đề · Ngành · Tín chỉ",
    "Nhiều đề trong 1 file: ghi tên đề ở dòng đầu mỗi đề; bỏ trống = giống dòng trên.",
  ],
];

export default function CsvGuide() {
  return (
    <details className="group rounded-xl bg-theme px-3 py-2.5">
      <summary className="cursor-pointer text-xs font-semibold text-text/70 select-none">
        Cách điền file CSV
      </summary>
      <div className="mt-2.5 flex flex-col gap-3">
        <p className="text-xs leading-relaxed text-text/65">
          Mỗi dòng là một câu <b className="text-xs text-text">một đáp án</b>{" "}
          (chọn 1 trong các đáp án).
        </p>
        <dl className="flex flex-col gap-1.5">
          {COLUMNS.map(([name, desc]) => (
            <div key={name} className="text-xs leading-relaxed">
              <dt className="inline text-xs font-semibold">{name}: </dt>
              <dd className="inline text-xs text-text/65">{desc}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-relaxed text-text/55">
          Lưu file dạng CSV UTF-8, phân cách bằng dấu phẩy, chấm phẩy hoặc tab.
          Ô có dấu phẩy, xuống dòng hay ngoặc kép phải đặt trong ngoặc kép.
        </p>
      </div>
    </details>
  );
}
