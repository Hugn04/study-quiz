# Đặc tả file CSV nhập đề thi — HUBTQUIZ

> Tài liệu này dành cho **AI / script** tạo file CSV để nhập đề vào trang quản trị
> HUBTQUIZ (Lấy đề → File CSV). Làm đúng mọi quy tắc dưới đây thì file nhập được
> ngay, không phải sửa tay. File mẫu: `mau-nhap-de-thi.csv` (cùng thư mục).

## 1. Tóm tắt nhanh (đọc phần này trước)

- **Mỗi dòng = 1 câu hỏi trắc nghiệm MỘT đáp án đúng** (chọn 1 trong nhiều lựa chọn).
  Không có dạng câu nào khác.
- Dòng đầu tiên là **dòng tiêu đề**. Bắt buộc có cột `Câu hỏi`, ít nhất 2 cột đáp án
  (`Đáp án A`, `Đáp án B`, …) và cột `Đáp án đúng`.
- Mỗi câu có **2 đến 50 đáp án**. Cần bao nhiêu đáp án thì tạo bấy nhiêu cột; câu ít
  đáp án hơn thì **để trống** các cột thừa.
- `Đáp án đúng` ghi **1 chữ cái** (`A`, `B`, …). Không bao giờ ghi 2 đáp án.
- Nhiều đề trong 1 file: thêm cột `Đề` (tên đề), ghi tên ở dòng đầu mỗi đề.
- Lưu **UTF-8**, phân cách bằng **dấu phẩy**, bọc ô trong **ngoặc kép** khi ô có dấu
  phẩy / ngoặc kép / xuống dòng.

## 2. Định dạng file

| Mục | Quy định |
|---|---|
| Đuôi file | `.csv` (cũng nhận `.tsv`, `.txt`) |
| Mã hoá | **UTF-8** (có hoặc không BOM — khuyên dùng có BOM để Excel mở đúng tiếng Việt). Cũng nhận UTF-16 có BOM, Windows-1258 |
| Dấu phân cách | Tự nhận từ dòng tiêu đề: `,` (khuyên dùng), `;` hoặc tab. Dòng đầu file `sep=;` (kiểu Excel) cũng được tôn trọng |
| Ngoặc kép | Chuẩn RFC 4180: ô chứa dấu phân cách, `"` hoặc xuống dòng phải đặt trong `"…"`; dấu `"` bên trong viết thành `""` |
| Xuống dòng trong ô | Được (nằm trong ngoặc kép) — hiển thị thành xuống dòng |
| Dòng trống | Bị bỏ qua |
| Dung lượng | ≤ 20 MB / file |

## 3. Các cột

Tên cột **không phân biệt hoa thường, có dấu hay không dấu, khoảng trắng**
(`Câu hỏi` = `cau hoi` = `CAUHOI`). Thứ tự cột tuỳ ý. Cột lạ (vd `STT`, `Nguồn`) bị bỏ qua.

| Cột | Bắt buộc | Tên cột được chấp nhận | Nội dung |
|---|---|---|---|
| **Câu hỏi** | ✅ | `Câu hỏi` | Nội dung câu hỏi |
| **Đáp án …** | ✅ (≥ 2) | `Đáp án A`, `Đáp án B`, … · `Đáp án 1`, `Đáp án 2`, … · `Phương án A` · `Lựa chọn A` · chỉ `A`, `B`, … | Mỗi cột một lựa chọn. Chữ cái / số trong tên cột là **nhãn** của đáp án (`Đáp án 2` = nhãn B) |
| **Đáp án đúng** | ✅ | `Đáp án đúng`, `Đúng`, `Đáp án` | Nhãn của đáp án đúng — xem mục 4 |
| Phần | | `Phần`, `Tên phần` | Tên phần trong đề (vd `Phần 1: Lý thuyết`). Trống = giống dòng trên; cả đề không có thì mặc định `Phần 1` |
| Giải thích | | `Giải thích` | Giải thích đáp án |
| Điểm | | `Điểm` | Số từ `0.25` đến `100` (dấu thập phân `.` hoặc `,`). Trống = 1 điểm |
| Đề | | `Đề`, `Tên đề`, `Đề thi`, `Tên đề thi` | Tên đề (≤ 255 ký tự). Có cột này = **chế độ nhiều đề** — xem mục 5 |
| Ngành | | `Ngành`, `Tên ngành` | Tên hoặc slug ngành — xem mục 6 |
| Tín chỉ | | `Tín chỉ`, `Số tín chỉ` | Số nguyên 0–100 |

Dòng tiêu đề phải nằm trong **10 dòng đầu** file (khuyên: dòng 1).

## 4. Cột "Đáp án đúng"

Ghi **một** trong các cách sau (ưu tiên cách đầu tiên):

| Cách ghi | Ví dụ | Hiểu là |
|---|---|---|
| Chữ cái (khuyên dùng) | `B`, `b` | Đáp án B |
| Chữ cái kèm chữ thừa | `B.`, `(B)`, `Đáp án B`, `Câu B` | Đáp án B |
| Số thứ tự | `2` | Đáp án B (1 = A, 2 = B, …) |
| Nguyên nội dung đáp án đúng | `Sao Mộc` | Đáp án có nội dung trùng (không phân biệt hoa thường / dấu) |

Báo lỗi (dòng đó KHÔNG được nhập) khi:
- Trống.
- Ghi nhiều đáp án: `A, C`, `A C`, `AC`.
- Chữ cái không có trong các cột đáp án **đã điền** của dòng đó (vd ghi `E` nhưng ô `Đáp án E` trống).
- Ghi nội dung không khớp đáp án nào, hoặc khớp nhiều đáp án giống hệt nhau.

## 5. Nhiều đề trong 1 file

- Thêm cột `Đề`. **Dòng đầu tiên của mỗi đề phải ghi tên đề**; các dòng sau của cùng đề
  để trống ô `Đề` (= giống dòng trên) hoặc ghi lại đúng tên.
- Các dòng có cùng tên đề (không phân biệt hoa thường / dấu) được **gộp vào một đề**,
  kể cả khi nằm xen kẽ.
- Cột `Phần` tính riêng trong từng đề (đề mới bắt đầu lại từ `Phần 1` nếu không ghi).
- `Ngành`, `Tín chỉ` ghi ở **một** dòng bất kỳ của đề là đủ (thường dòng đầu). Ghi ở
  nhiều dòng thì phải giống nhau, khác nhau → lỗi.
- Một dòng **chỉ có** `Đề` / `Phần` / `Ngành` / `Tín chỉ` (không có câu hỏi, không có
  đáp án) là hợp lệ — dùng để khai báo thông tin đề.
- Đề nào có **bất kỳ dòng lỗi** → cả đề đó bị bỏ qua (các đề khác vẫn tạo được).
- Không có cột `Đề` → cả file là **một** đề, người nhập tự đặt tên trên trang.

## 6. Ngành

Ghi đúng **tên** (không phân biệt hoa thường / dấu) hoặc **slug** của một ngành có sẵn.
Không ghi → dùng "Ngành mặc định" người nhập chọn trên trang. Ghi ngành không tồn tại → đề đó bị bỏ qua.

Danh sách ngành tại thời điểm viết tài liệu (có thể thay đổi — danh sách mới nhất: API `GET /api/sectors`):

| Tên ngành | Slug |
|---|---|
| Đại cương | `dai-cuong` |
| Quản trị kinh doanh | `quan-tri-kinh-doanh` |
| Kinh doanh quốc tế | `kinh-doanh-quoc-te` |
| Ngân hàng | `ngan-hang` |
| Tài chính | `tai-chinh` |
| Kế toán | `ke-toan` |
| Kinh tế | `kinh-te` |
| Luật kinh tế | `luat-kinh-te` |
| Quản lý nhà nước | `quan-ly-nha-nuoc` |
| Quản trị dịch vụ du lịch và lữ hành | `quan-tri-dich-vu-du-lich-va-lu-hanh` |
| Quản lý tài nguyên và môi trường | `quan-ly-tai-nguyen-va-moi-truong` |
| Công nghệ kỹ thuật môi trường | `cong-nghe-ky-thuat-moi-truong` |
| Ngôn ngữ Anh | `ngon-ngu-anh` |
| Ngôn ngữ Nga | `ngon-ngu-nga` |
| Ngôn ngữ Trung Quốc | `ngon-ngu-trung` |
| Công nghệ thông tin | `cong-nghe-thong-tin` |
| Công nghệ kỹ thuật điện, điện tử | `cong-nghe-ky-thuat-dien-dien-tu` |
| Công nghệ kỹ thuật cơ - điện tử | `cong-nghe-ky-thuat-co-dien-tu` |
| Công nghệ kỹ thuật ô tô | `cong-nghe-ky-thuat-o-to` |
| Kiến trúc | `kien-truc` |
| Kỹ thuật xây dựng | `ky-thuat-xay-dung` |
| Quản lý đô thị và công trình | `quan-ly-do-thi-va-cong-trinh` |
| Thiết kế đồ họa | `thiet-ke-do-hoa` |
| Thiết kế nội thất | `thiet-ke-noi-that` |
| Y khoa | `y-khoa` |
| Dược học | `duoc-hoc` |
| Điều dưỡng | `dieu-duong` |
| Răng - Hàm - Mặt | `rang-ham-mat` |

Khuyên dùng **slug** (không lo sai chính tả, dấu câu).

## 7. Nội dung ô

- Ghi **chữ thường** (plain text). HTML **không** được hiểu: `<b>đậm</b>` hiện nguyên
  ký tự `<b>`. Ký tự `<`, `>`, `&` được giữ nguyên an toàn (vd `#include <stdio.h>`, `a < b`).
- Không hỗ trợ ảnh trong câu hỏi / đáp án.
- **Bỏ tiền tố thừa khi cào dữ liệu**: không ghi `Câu 12:` ở đầu câu hỏi, không ghi
  `A.` / `a)` ở đầu đáp án — hệ thống tự đánh số và nhãn.
- Gọt khoảng trắng thừa ở đầu / cuối ô (hệ thống cũng tự gọt).
- Không chứa từ ngữ tục tĩu — server từ chối cả đề.

## 8. Giới hạn

| Giới hạn | Giá trị |
|---|---|
| Đáp án mỗi câu | 2 – 50 |
| Câu hỏi mỗi đề | ≤ 2.000 |
| Đề mỗi file | ≤ 500 |
| Câu hỏi mỗi file | ≤ 50.000 |
| Độ dài câu hỏi / giải thích | ≤ 20.000 ký tự |
| Độ dài mỗi đáp án | ≤ 5.000 ký tự |
| Tên đề, tên phần | ≤ 255 ký tự |
| Điểm | 0.25 – 100 |
| Tín chỉ | số nguyên 0 – 100 |

## 9. Ví dụ hoàn chỉnh

```csv
Đề,Ngành,Tín chỉ,Phần,Câu hỏi,Đáp án A,Đáp án B,Đáp án C,Đáp án D,Đáp án E,Đáp án F,Đáp án đúng,Giải thích,Điểm
Mạng máy tính - Đề 1,cong-nghe-thong-tin,3,Phần 1: Lý thuyết,Giao thức nào hoạt động ở tầng giao vận?,IP,TCP,HTTP,Ethernet,,,B,TCP thuộc tầng Transport của mô hình OSI.,
,,,,Cổng mặc định của HTTPS là?,21,22,80,443,8080,8443,D,,
,,,,"Lệnh nào kiểm tra kết nối, đo độ trễ?",ping,ls,cd,mkdir,,,A,,
,,,Phần 2: Bài tập,"Địa chỉ ""192.168.1.10/24"" thuộc mạng nào?",192.168.0.0,192.168.1.0,192.168.1.10,10.0.0.0,,,B,,2
Kinh tế vi mô - Đề 1,kinh-te,2,,Cầu là gì?,Lượng hàng người mua muốn và có khả năng mua,Lượng hàng người bán muốn bán,Giá thị trường,,,,A,,
,,,,"Khi giá tăng, lượng cầu thường:",Tăng,Giảm,Không đổi,,,,Giảm,Ghi nội dung đáp án thay cho chữ cái cũng được.,
```

Kết quả: 2 đề.
- **Mạng máy tính - Đề 1** (ngành Công nghệ thông tin, 3 tín chỉ) có 2 phần, 4 câu.
  Câu "Cổng mặc định…" có 6 đáp án; câu cuối được 2 điểm.
- **Kinh tế vi mô - Đề 1** (ngành Kinh tế, 2 tín chỉ) có 1 phần ("Phần 1"), 2 câu.

## 10. Lỗi hay gặp — tự kiểm tra trước khi xuất file

- [ ] Dòng tiêu đề có đủ `Câu hỏi`, ít nhất 2 cột `Đáp án …`, `Đáp án đúng`.
- [ ] Mọi dòng câu hỏi đều có ≥ 2 đáp án và đúng 1 đáp án đúng.
- [ ] `Đáp án đúng` trỏ tới cột đáp án **có nội dung** ở chính dòng đó.
- [ ] Ô có dấu phẩy / ngoặc kép / xuống dòng đã được bọc `"…"`, `"` bên trong viết `""`.
- [ ] Số cột của mọi dòng bằng số cột của dòng tiêu đề (ô trống vẫn phải có dấu phẩy).
- [ ] Đã bỏ `Câu 1:`, `A.`… ở đầu ô.
- [ ] Dòng đầu mỗi đề có tên ở cột `Đề`; ngành ghi đúng slug trong bảng mục 6.
- [ ] File lưu UTF-8.
