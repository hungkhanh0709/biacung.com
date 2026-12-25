---
name: ink-wash-art
description: Vẽ và ráp tranh thuỷ mạc (mực tàu trên giấy dó) bằng mô hình ảnh chạy trên máy (mflux, Z-Image-Turbo), rồi đưa lên trang web theo bộ màu giấy, mực, đỏ son. Dùng khi cần tranh cảnh, chân dung nhân vật, binh khí, vật phẩm hay tranh minh hoạ cho trang Kim Dung hoặc trang khác chọn phong cách thuỷ mạc; cũng dùng khi sửa, vẽ lại hay kiểm tranh đã có.
---

# Tranh thuỷ mạc (ink wash)

Phong cách đã chốt ngày 24/12/2026 trên trang `/kim-dung/`. Mọi tranh mới phải giống bộ tranh đó: mực đen xám trên giấy ngà, nhiều khoảng giấy trống, sương loang, chỉ một điểm màu nhạt (đỏ son, chàm, son nhạt), không chữ, không ấn, không khung.

Prompt gốc, prompt từng loại tranh và các lỗi hay gặp nằm ở [references/prompts.md](references/prompts.md). Bộ màu, font, cách đặt tranh lên trang nằm ở [references/page-kit.md](references/page-kit.md). Đọc cả hai trước khi vẽ.

## Công cụ

- Mô hình: [Z-Image-Turbo 4-bit](https://huggingface.co/filipstrand/Z-Image-Turbo-mflux-4bit), 9 bước, chạy bằng [mflux](https://github.com/filipstrand/mflux).
- mflux clone ở `../mflux` (cùng cấp repo), có `.venv` riêng (Python 3.12). Chưa có thì `git clone https://github.com/filipstrand/mflux ../mflux`, rồi `cd ../mflux && uv venv -p 3.12 && uv pip install -e .`.
- Luôn chạy script bằng `../mflux/.venv/bin/python`, không dùng python hệ thống.
- Một tranh nền 1344×864 mất khoảng 45–55 giây, tranh đơn vật 18–30 giây; RAM đỉnh khoảng 4,3 GB. Chạy nhiều tranh thì chạy nền, xem kết quả khi xong; không chạy hai tiến trình mflux cùng lúc.
- Script hiện có (Kim Dung) ở `script/kim-dung-art/ink/`:
  - `scenes.json`: prompt gốc, bố cục, kích thước, câu tả và seed của từng tranh.
  - `generate.py`: vẽ ảnh thô vào `.cache/kim-dung-ink/<tên>-<lớp>-<khung>-s<seed>.png` (gitignore).
  - `compose.py`: chọn seed, cắt, tách mực khỏi giấy, xuất webp vào `assets/img/kim-dung/`; `--sheet` tạo bảng xem nhanh.

## Quy trình một tranh

1. **Viết câu tả** (tiếng Anh, vì mô hình hiểu tiếng Anh tốt nhất): ai, làm gì, ở đâu, một chi tiết nhận ra được, một điểm màu. Lấy dữ kiện từ thẻ tri thức (ví dụ `../video.biacung.com/knowledge/kim-dung/people/<id>.md`, mục `## Tướng mạo`), không tự bịa ngoại hình trái nguồn.
2. **Ghép prompt** = prompt gốc của loại tranh + bố cục khung (nếu là tranh nền) + câu tả. Không sửa prompt gốc cho riêng một tranh; chỉ ghi đè (`style` riêng) khi loại tranh đó cần, và ghi lý do vào `scenes.json`.
3. **Vẽ thử 2–4 seed**, chạy nền.
4. **Tự xem từng ảnh thô** bằng Read (mở file PNG). Chấm theo bảng kiểm bên dưới. Chọn seed đạt nhất; không đạt thì sửa câu tả hoặc đổi seed, vẽ lại. Không đưa lên trang tranh chưa xem.
5. **Sửa nếu cần** bằng bước sửa sau khi vẽ (xoá, lật; xem prompts.md), không vẽ lại cả tranh chỉ vì một bàn tay thừa.
6. **Ráp**: ghi seed đã chọn vào `scenes.json`, chạy `compose.py`, xem bảng `--sheet`. Tranh phân đoạn được làm tan mép ở bước này; chân dung, binh khí, cận cảnh được tách nền thành trong suốt.
7. **Xem trên trang thật**: mở trang bằng Chrome DevTools ở 1440×900 và 390×844, chụp (lưu ảnh chụp vào `.cache/shots/`, trong workspace), tự xem. Chữ phải đọc được, chủ thể không bị chữ hay nút che.

## Bảng kiểm tranh

- [ ] Đúng chủ thể: có đủ người, vật, cảnh trong câu tả (mô hình hay bỏ sót con vật, tuyết, binh khí).
- [ ] Đúng phong cách: nét bút ướt, khô, mực loang; không ra kiểu nét mảnh tỉ mỉ (gongbi), không ra tranh màu, ảnh chụp, anime, 3D.
- [ ] Khoảng trống: tranh nền chừa giấy trống ở vùng đặt chữ (nửa trái, phía trên với khung ngang; nửa trên với khung dọc).
- [ ] Không chữ, không ấn đỏ, không khung, không viền giấy, không chữ ký.
- [ ] Màu: gần như chỉ mực; điểm màu duy nhất là thứ câu tả cho phép.
- [ ] Vật đứng đúng chiều (mũi kiếm hướng lên); người không dị dạng (thừa ngón, thừa tay, mặt méo).
- [ ] Lớp tách nền (cận cảnh, chân dung, binh khí): nền giấy trắng sạch, không có mảng xám, để khi tách thành trong suốt không còn viền bẩn.
- [ ] Dữ kiện đúng nguồn: Dương Quá cụt tay phải, Hoàng Dung áo trắng buộc dải vàng…
- [ ] Đúng vùng miền, thời đại: kiếm Trung Hoa (không katana), điêu thảo nguyên (không đại bàng đầu trắng), y phục Hán (không kimono).
- [ ] Chân dung, tranh phân đoạn của cùng một người: cùng dấu hiệu nhận ra (màu áo, vật cầm).

## Không làm

- Không chép tranh, nhân vật, bìa sách hay ảnh phim có sẵn; không gợi tên hoạ sĩ còn sống hay hãng phim trong prompt.
- Không thêm chữ Hán vào tranh bằng mô hình (mô hình viết sai chữ). Chữ Hán, ấn son, nhãn đặt bằng HTML/SVG trên trang.
- Không đưa ảnh thô (`.cache/`) vào git; chỉ commit webp đã ráp.
- Không nén webp quá tay để đạt một mức KB tuỳ ý; giữ quality 80 (nền), 82 (lớp trong suốt), rồi xem lại bằng mắt.
