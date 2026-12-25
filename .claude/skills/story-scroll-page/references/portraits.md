# Chân dung: diện mạo phổ biến nhất

Vẽ bằng skill `ink-wash-art` ở repo `../paint.biacung.com` (mục "Chân dung nhân vật" trong `references/prompts.md` của skill đó): vẽ 768×1024, xuất `assets/img/<slug>/portrait-<id>.webp` 600×800, nền trong suốt. Mỗi người 3 seed, tự xem từng tấm, chọn một. Không chạy hai tiến trình mflux cùng lúc.

## Ba điều mỗi tấm phải đạt

1. **Diện mạo phổ biến nhất**: hình ảnh người xem phim, đọc truyện tranh, xem bìa sách đã quen. Đúng tuổi, vóc dáng, trang phục đúng thời (ví dụ nhà Thanh phải cạo trán, để đuôi sam). Diện mạo nổi tiếng có thể là diện mạo giữa truyện (Dương Quá cụt tay cầm trọng kiếm), không phải diện mạo chương đầu.
2. **Cầm đúng thứ ghi ở dòng binh khí.** Binh khí vô hình (kiếm khí, chưởng lực, nội công) thì vẽ thành nét khí hoặc tư thế xuất chiêu. **Không để tay không.**
3. **Nhìn ra cao thủ**: dáng đứng có thần, tay hoặc binh khí ở thế sẵn sàng, ánh mắt vững. Không đứng thõng tay như người thường. Ngoại lệ phải ghi rõ: nhân vật cố ý không biết võ hoặc võ kém, khi đó cầm món đặc trưng (Vi Tiểu Bảo cầm xúc xắc).

Không vẽ theo gương mặt một diễn viên cụ thể: lấy hình tượng chung (trang phục, binh khí, dấu hiệu), không chép khuôn mặt từ phim.

## Lỗi người dùng đã bắt (và cùng loại cần soát)

| Tấm | Lỗi | Loại | Sửa |
|---|---|---|---|
| Thạch Phá Thiên | Trông như đứa trẻ | Sai tuổi | Vẽ lại tuổi 19, đeo Huyền thiết lệnh |
| Trương Vô Kỵ | Đứng tay không | Thiếu binh khí | Kiếm gỗ + Thánh hoả lệnh |
| Đoàn Dự | Thư sinh đẹp nhưng không ra cao thủ | Thiếu thần thái võ | Ngón tay chỉ ra, có tia Lục mạch thần kiếm; tay kia cầm quạt |
| Hư Trúc | Như chú tiểu | Sai tuổi | Nhà sư trẻ, mảnh băng Sinh tử phù trên lòng bàn tay |
| Hoàng Dung, Kiều Phong | Thiếu Đả cẩu bổng | Thiếu binh khí | Vẽ lại có gậy |
| Vi Tiểu Bảo | Không có đuôi sam | Sai trang phục thời | Cạo trán, đuôi sam nhà Thanh |
| Dương Quá | Đủ hai tay | Sai diện mạo phổ biến | Xoá tay bằng `erase` trong `ink/compose.py` (repo `../paint.biacung.com`) |

Khi người dùng chỉ ra một tấm, rà lại **cả bộ** theo ba điều trên, không chỉ sửa tấm đó.

## Quy trình

1. **Lập bảng trước khi vẽ**: `docs/<slug>/portrait-looks.md`, mỗi nhân vật một dòng.

   | Nhân vật | Diện mạo phổ biến | Cầm / dấu hiệu | Tấm hiện tại | Kết luận |
   |---|---|---|---|---|

   Kết luận là "Giữ", "Vẽ lại: <lý do>", hoặc "Đã vẽ lại <ngày>, đạt". Ngoại lệ ghi rõ lý do.
2. **Khớp với dòng binh khí trên trang.** Bảng diện mạo và dòng `binh khí` trong file lời phải nói cùng một thứ. Đổi một bên thì đổi cả bên kia, rồi build lại.
3. **Vẽ**, mỗi tấm 3 seed. Mở từng tấm ra xem; loại tấm có katana Nhật, mặt hề, chữ Hán hay ấn đỏ tự mọc, tay thừa.
4. **Duyệt bằng tờ chân dung**: `qa_sheet.py` ghép mọi chân dung, có dòng binh khí ngay bên dưới. Đối chiếu từng dòng của bảng.
5. **Duyệt trên trang thật** ở 390×844 và 1440×900: chân dung có bị chữ đè không, có bị cắt mất binh khí không.
6. Lỗi nhỏ đã chấp nhận thì ghi vào bảng (ví dụ "chắn kiếm hơi tròn"), để lần sau không phải xem lại từ đầu.

## Lỗi vẽ hay gặp

Xem bảng "Lỗi đã gặp và cách sửa" trong `../paint.biacung.com/.claude/skills/ink-wash-art/references/prompts.md`: katana thay kiếm Trung Hoa, thừa tay, binh khí lộn ngược, chữ và ấn tự mọc, mặt hề, áo trắng bị tách mất khi làm nền trong suốt.
