---
name: story-scroll-page
description: Dựng một trang kể chuyện bằng cuộn (scroll story) giới thiệu một bộ hay một vũ trụ tiểu thuyết cho người chưa đọc, theo quy trình đã chạy thật ở trang /story/kim-dung/ (khung chương, lời Việt tự nhiên không lộ truyện, chân dung thuỷ mạc theo diện mạo phổ biến, kiểm toàn trang trên điện thoại và máy tính rồi mới báo). Dùng khi làm trang mới cùng loại (Tam Quốc diễn nghĩa, Tây Du ký...), hoặc khi sửa, mở rộng, rà soát trang /story/kim-dung/.
---

# Trang kể chuyện bằng cuộn

Mẫu đang chạy: `/story/kim-dung/` (`story/kim-dung/index.html`, `assets/css/kim-dung.css`, `assets/js/kim-dung.js`). Kế hoạch và nhật ký của mẫu ở `docs/kim-dung/plan.md`. Tranh vẽ bằng skill `ink-wash-art` ở repo dùng chung `../paint.biacung.com` (đọc `SKILL.md` ở đó rồi chạy script từ repo đó; webp xuất về `assets/img/<slug>/` của repo này).

Người đọc trang: người Việt **chưa từng đọc** bộ truyện, tới từ link chia sẻ trên Facebook, mở bằng **điện thoại**. Đọc xong họ phải muốn cầm một bộ lên đọc, và biết nên bắt đầu từ bộ, đoạn nào.

## Luật cứng (người dùng đã phải nhắc; không để nhắc lại)

1. **Một lỗi người dùng chỉ ra là một loại lỗi.** Sửa chỗ được chỉ, rồi rà **toàn trang** tìm mọi chỗ cùng loại, sửa hết trong cùng một lượt. Không đợi người dùng nhắc từng chỗ.
2. **Kiểm toàn trang trước khi báo** (xem `references/qa.md`): chụp các trạng thái dừng của mọi màn ở 390×844, 375×667, 1440×900, 1366×650, đo chuyển động (`qa_motion.mjs`), xem console, xem tờ chân dung. Báo "xong" chỉ khi các bước đó sạch, và nói rõ đã kiểm gì.
3. **Màn nào cũng phải cho biết đang nói về truyện nào**: tên Việt + chữ Hán + năm viết, dạng giống nhau ở mọi màn, kể cả màn có nhiều truyện.
4. **Không câu nào dựa vào điều người đọc chưa được biết.** Mọi tên người, tên truyện, khái niệm ("mười lăm chữ Hán ấy") phải được giới thiệu trước hoặc ngay trong câu.
5. **Chân dung theo diện mạo phổ biến nhất**, và tay cầm đúng thứ ghi ở dòng binh khí. Lời kể vẫn giữ giới hạn lộ truyện (xem `references/portraits.md`).
6. **Lời Việt tự nhiên, rõ nghĩa.** Không chơi chữ tối nghĩa ("cầm quyền" thay cho "cầm kiếm"). Không giọng máy, không sáo (xem `references/copy.md`).
7. **Không commit, push, deploy khi chưa được yêu cầu**; khi được bảo commit thì push luôn; deploy là yêu cầu riêng.
8. **Chữ trôi theo ngón tay, không ghim.** Cuộn chỉ chọn màn; đổi tranh, chân dung, trục thời gian chạy theo thời gian. Dừng ở đâu cũng là một trạng thái rõ, không có gì mờ dở. Hình nào hiện cũng phải được nhìn rõ (ít nhất 1,2s) trước khi lùi, ở cả hai chiều cuộn, kể cả khi vuốt có đà; ảnh chụp lúc dừng không bắt được lỗi này, phải đo theo thời gian. Chữ không bao giờ đè HUD hay thanh menu (xem `references/motion.md`).
9. **Không hộp, không đồ chơi giao diện.** Mọi thứ đứng trên giấy: chữ có vệt giấy mờ phía sau, hình đứng trên giấy. Không dùng thẻ có nền, viền, bo góc, bóng đổ, kể cả ở bàn nhân vật (người dùng đã chê thẻ trắng là "lạc quẻ"). Icon vẽ bằng SVG cùng nét, không dùng ký tự ← → hay emoji. Đỏ son chỉ cho chữ Hán, tên truyện, dấu "đang ở đây" và trạng thái hover, focus.

## Quy trình

Làm theo thứ tự. Chi tiết từng bước ở `references/workflow.md`.

1. **Hỏi người dùng trước khi làm**: phạm vi (một bộ hay nhiều bộ), giới hạn lộ truyện cho bộ này, phong cách tranh (mặc định thuỷ mạc), đường dẫn trang, có màn bàn nhân vật phụ không.
2. **Thẻ tri thức**: mọi dữ kiện lấy từ thẻ ở repo `../knowledge.biacung.com/<universe>/`: đọc `README.md` của kho, tra qua script trước (`scripts/jy.mjs` cho Kim Dung), thêm thẻ xong chạy `check` của kho cho hết WARN; repo đó commit riêng. Chưa có thẻ thì làm thẻ trước. Không bịa; thẻ không có thì không viết.
3. **Khung chương** (`FRAME` trong builder): loại màn, truyện, năm, cảnh tranh, mục lục. Chốt khung với người dùng.
4. **Lời** (`docs/<slug>/script/*.md`): theo `references/copy.md`. Gọi agent viết lời song song với agent vẽ.
5. **Diện mạo** (`docs/<slug>/portrait-looks.md`): lập bảng diện mạo phổ biến cho từng nhân vật **trước khi vẽ**. Rồi vẽ theo skill `ink-wash-art` (repo `../paint.biacung.com`), mỗi tấm 3 seed, không chạy hai mflux cùng lúc.
6. **Ráp trang**: `build_page.py` dựng `<main>` từ khung + file lời. Phần ngoài `<main>` (đầu trang, Nhập môn, câu đối, footer) sửa tay. CSS, JS phần truyện theo `references/motion.md`.
7. **Kiểm toàn trang** (`references/qa.md`), sửa theo loại lỗi, kiểm lại.
8. **Ghi bàn giao** vào `docs/<slug>/plan.md` mục cuối: đã xong, đang dở, việc tiếp, người dùng đã chốt gì.
9. Commit, PR, deploy chỉ khi người dùng bảo (`references/workflow.md` mục Phát hành).

## Tài liệu kèm

| File | Đọc khi |
|---|---|
| `references/workflow.md` | Bắt đầu trang mới: cấu trúc file, builder, loại màn, phát hành |
| `references/copy.md` | Viết hoặc rà lời |
| `references/portraits.md` | Lập bảng diện mạo, duyệt chân dung |
| `references/motion.md` | Viết hay sửa CSS, JS phần truyện; khi người xem chê "giật", "không mượt" |
| `references/qa.md` | Trước mỗi lần báo người dùng; khi sửa lỗi bố cục |
| `references/feedback-log.md` | Đầu mỗi phiên: các feedback đã nhận và bài học rút ra |
| `references/next-pages.md` | Làm Tam Quốc diễn nghĩa, Tây Du ký |
