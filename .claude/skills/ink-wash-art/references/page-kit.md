# Đặt tranh thuỷ mạc lên trang

Áp dụng cho trang Kim Dung và mọi trang khác dùng phong cách này. Mẫu đang chạy: `kim-dung/index.html`, `assets/css/kim-dung.css`, `assets/js/kim-dung.js`.

## Bộ màu

| Biến CSS | Mã | Dùng cho |
|---|---|---|
| `--paper` | `#f3eee3` | Nền trang (giấy), lớp giấy mờ sau chữ, nền thanh dưới |
| `--paper-deep` | `#e6dcc8` | Khối nền phụ |
| `--ink` | `#1c1b19` | Chữ chính, nét trục, nút |
| `--ink-soft` | `#57524a` | Chữ phụ, nhãn (đạt 4,5:1 trên `--paper`) |
| `--cinnabar` | `#b3332b` | Chỉ hai việc: chấm "đang ở đây" trên trục, và mối nối đang được kể |
| `--cinnabar-text` | `#9e2a22` | Đỏ son khi cần làm chữ (mục lục đang chọn) |

- Tranh nền đã ráp trên đúng màu `--paper`, nên mép tranh hoà vào nền, không cần màu nền riêng cho từng cảnh.
- Không thêm màu ngoài bảng. Muốn nhấn thì dùng đậm nhạt của mực hoặc khoảng giấy trống; đỏ son dùng dè, để nó còn mang nghĩa.
- Nét liền là điều truyện nói thẳng; nét đứt là chỉ có ở một bản, hoặc do người đọc suy ra. Không dùng màu để phân biệt hai loại này.

## Loại tranh và cách đặt

| Loại | File | Kích thước xuất | Đặt lên trang |
|---|---|---|---|
| Tranh cảnh (bg, mid, fg) | `<id>-{bg,mid,fg}-{l,p}.webp` | l 1800×1160, p 900×1900 | Phủ kín sân khấu cố định, neo đáy; khung `p` khi rộng/cao < 0,8. Trên màn rộng dời ngang theo `FOCUS` để chủ thể không bị cắt |
| Binh khí, vật (object) | `arm-<id>.webp`, nền trong suốt | 480×960 | Đứng một mình trên giấy, ở chương kể về vật đó |
| Thanh kiếm chỉ năm | `sword-rail.webp`, nền trong suốt, mũi kiếm ở mép phải | 1000×74 | Nằm dưới trục thời gian, mũi chạm năm đang kể |

## Chữ trên tranh

- Tranh nền chừa giấy trống ở phía trên; chữ đặt ở đó, căn trái, sát trên.
- Sau chữ có lớp giấy mờ (`.live .copy::before`, gradient toả tròn màu giấy), không có khung hay thẻ.
- Chữ Hán đặt bằng HTML, font Yuji KD (`/assets/font/kim-dung/yuji-boku-kd.woff2`), màu mực. Không để mô hình vẽ chữ.
- Chữ Việt: Be Vietnam Pro 400/500/700/800. Tiêu đề chương là một phát hiện (câu có chủ ngữ, vị ngữ), không phải nhãn.

## Ngân sách

- Tranh nền webp quality 80; lớp trong suốt quality 82; `method=6`.
- Một cảnh 3 lớp × 1 khung khoảng 250–350 KB.
- Chỉ nạp sẵn (`preload`) tranh nền của cảnh đầu. Script nạp tranh của chương trước, chương đang xem và hai chương sau; ảnh dự phòng (`picture.still`) để `loading="lazy"`, cùng đường dẫn nên không tải hai lần.
- Lần tải đầu trên điện thoại (bộ nhớ đệm trống) khoảng 630 KB, kể cả font.

## Chuyển động

- Một con số duy nhất điều khiển mọi thứ: thời điểm truyện (`storyTime`), tính từ vị trí cuộn. Số nguyên là chương vừa yên; phần lẻ 0,5 là lúc chữ bắt đầu rời đi.
- Chữ hiện dần khi chương tới, mờ đi khi rời; tranh chuyển bằng hoà mờ lúc rời chương; máy quay đẩy vào rất chậm, các lớp lệch nhau vài điểm ảnh.
- Không tự chạy khi người dùng đứng yên.
- Với `prefers-reduced-motion: reduce` (hoặc không có JavaScript): không bật `.live`, trang đọc như một bài viết thường, mỗi chương có một tranh tĩnh.
