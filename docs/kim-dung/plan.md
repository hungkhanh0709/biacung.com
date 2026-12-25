# Kiếm hiệp Kim Dung: một trang kể bằng cuộn

Trạng thái: **bản 2, đang làm**. Cập nhật ngày 25/12/2026 trên nhánh `claude/project-thread-aplo60`, chưa commit.

Yêu cầu gốc: dùng hai skill impeccable và ui-ux-pro-max, kể truyện bằng cuộn trang, thêm hình minh hoạ, tối ưu nhất có thể. Một địa chỉ `/kim-dung/`, nhiều màn toàn màn hình. Thanh trường kiếm chỉ năm trên trục thời gian.

Góp ý cho bản 1 (25/12/2026), bản 2 phải sửa:

1. **Lời còn máy móc.** Lời dẫn nói về giao diện ("thanh kiếm lướt qua cả nghìn năm"). Thanh kiếm chỉ là đồ hoạ trên trục, lời dẫn không bao giờ nhắc tới nó.
2. **Nội dung sơ sài.** Bộ truyện hơn hai nghìn trang mà tóm bằng ba câu kiểu "A là con B. C là bang chủ D." Người chưa đọc không thấy gì hấp dẫn.
3. **Thiếu nhân vật.** Mỗi nhân vật chính một màn riêng, có chân dung thuỷ mạc.

Tài liệu liên quan: [PRODUCT.md](../../PRODUCT.md); `.impeccable/surfaces/kim-dung-index-html.md`; skill `ink-wash-art` (repo `../paint.biacung.com`); [design-review.md](design-review.md).

## 1. Mục tiêu (không đổi)

- Nội dung để chia sẻ; viết cho người chưa đọc; không lộ kết cục; nhẹ trên điện thoại; không giới thiệu hay dẫn tới bán sách.
- Đọc xong, người chưa đọc phải **muốn cầm một bộ lên đọc**, và biết bộ nào hợp với mình.

## 2. Ba loại màn

| Loại | Sân khấu | Chữ | Cao |
|---|---|---|---|
| **Cảnh** (mở một bộ) | Tranh cảnh 3 lớp của bộ đó | Tiêu đề là một phát hiện + 2 đoạn kể bối cảnh, kết bằng một móc câu | 185svh |
| **Nhân vật** | Giấy trơn; chân dung đứng ở nửa phải (máy tính) hoặc nửa dưới (điện thoại); tên chữ Hán viết dọc, mực rất nhạt, phía sau chân dung | Tên (h2) + một dòng đặc điểm + 2 đoạn: một cảnh cụ thể đầu truyện, một móc câu | 160svh |
| **Mối nối** | Giấy trơn hoặc giữ tranh trước; trục thời gian là nhân vật chính | Tiêu đề phát hiện + 1–2 đoạn | 185svh |

Thanh kiếm, trục, mối nối giữ như bản 1. Màn nhân vật giữ năm của bộ đang kể.

## 3. Khung chương (chốt)

| # | id | Loại | Bộ, năm | Ghi chú |
|---|---|---|---|---|
| 0 | `mo-dau` | cảnh Hoa Sơn | kiếm trong vỏ | Giữ h1, câu phụ đề đã duyệt |
| 1 | `thu-tu` | mối nối | năm viết → năm truyện | |
| 2 | `viet-nu` | cảnh | Việt nữ, 480 TCN | |
| 3 | `a-thanh` | nhân vật | | 阿青 |
| 4 | `khoang-trong` | mối nối | 480 TCN → 1092 | Không nhắc thanh kiếm |
| 5 | `thien-long` | cảnh | Thiên long, 1092 | |
| 6 | `kieu-phong` | nhân vật | | 喬峯 |
| 7 | `doan-du` | nhân vật | | 段譽 |
| 8 | `hu-truc` | nhân vật | | 虛竹 |
| 9 | `hoa-son` | cảnh Hoa Sơn, tên năm đỉnh | 1190 | |
| 10 | `xa-dieu` | cảnh | Xạ điêu, 1199 | |
| 11 | `quach-tinh` | nhân vật | | 郭靖 |
| 12 | `hoang-dung` | nhân vật | | 黃蓉 |
| 13 | `noi-nguoc` | mối nối | 1199 | nối Việt nữ, họ Đoàn |
| 14 | `than-dieu` | cảnh | Thần điêu, 1236 | |
| 15 | `duong-qua` | nhân vật | | 楊過 |
| 16 | `tieu-long-nu` | nhân vật | | 小龍女 |
| 17 | `y-thien` | cảnh | Ỷ thiên, 1336 | |
| 18 | `truong-vo-ky` | nhân vật | | 張無忌 |
| 19 | `cai-bang` | mối nối, gậy trúc | 1336 | |
| 20 | `hiep-khach` | cảnh | Hiệp khách, đời Minh | |
| 21 | `thach-pha-thien` | nhân vật | | 石破天 |
| 22 | `tieu-ngao` | cảnh | Tiếu ngạo, đời Minh | |
| 23 | `lenh-ho-xung` | nhân vật | | 令狐沖, nối Độc Cô Cầu Bại |
| 24 | `bich-huyet` | cảnh | Bích huyết, 1628 | |
| 25 | `vien-thua-chi` | nhân vật | | 袁承志 |
| 26 | `loc-dinh` | cảnh | Lộc đỉnh, 1668 | |
| 27 | `vi-tieu-bao` | nhân vật | | 韋小寶 |
| 28 | `khang-hy` | nhân vật | | 康熙, nối Bích huyết |
| 29 | `ba-bo-ngan` | cảnh Bạch mã | đời Thanh | kể cả Uyên ương đao |
| 30 | `dich-van` | nhân vật | Liên thành | 狄雲 |
| 31 | `ly-van-tu` | nhân vật | Bạch mã | 李文秀 |
| 32 | `thu-kiem` | cảnh, tranh mới | Thư kiếm, 1757 | |
| 33 | `tran-gia-lac` | nhân vật | | 陳家洛 |
| 34 | `ho-phi` | nhân vật, tranh Tuyết sơn phía sau | Phi hồ, Tuyết sơn, 1765 → 1780 | 胡斐 |
| 35 | `ban-do` | mối nối | cả trục | |

Sau đó: **Nhập môn từ bộ nào** (ba lối vào), **Câu đối**, nguồn.

## 4. Giọng văn

Viết như người kể chuyện giỏi ngồi giới thiệu một bộ truyện mình mê cho bạn chưa đọc. Không viết như wiki, không viết như mục lục.

- **Kể bằng cảnh, không bằng định nghĩa.** Không viết "A là con trai B". Viết điều A làm, trong một khoảnh khắc cụ thể: ai, ở đâu, làm gì, một chi tiết lạ.
- **Mỗi màn kết bằng một móc câu.** Câu cuối mở ra một câu hỏi người đọc muốn biết lời đáp, nhưng không trả lời.
- **Một chi tiết đắt hơn ba tính từ.** "Uống nghìn chén không say" hơn "hào sảng, trọng nghĩa".
- **Câu có nhịp.** Xen câu dài với câu ngắn. Không mở hai câu liền nhau bằng cùng một chủ ngữ. Không chuỗi "A. B. C." toàn câu khẳng định ngắn.
- **Từ Việt tự nhiên.** Tên người, tên võ công, địa danh theo bản dịch phổ biến (Kiều Phong, Hàng Long thập bát chưởng, Đào Hoa đảo). Tránh từ Hán Việt khó khi có từ thuần Việt.
- **Không nói về trang.** Không "cuộn xuống", "thanh kiếm", "dưới đáy màn hình", "ở đây", "trang này" trong lời kể. Ngoại lệ duy nhất: màn `thu-tu` nói "mười lăm chữ" (các chữ Hán trên trục), và câu chú thích nhỏ đầu trang.
- **Không sáo.** Cấm: "huyền thoại", "kinh điển", "không thể bỏ qua", "hành trình", "đầy cảm xúc", "đỉnh cao", "bí ẩn" (trừ khi là tên), "một thế giới", "và hơn thế nữa", "Hãy cùng".
- **Độ dài.** Màn cảnh: tiêu đề ≤ 12 chữ, 2 đoạn, tổng 70–110 chữ. Màn nhân vật: dòng đặc điểm ≤ 12 chữ, 2 đoạn, tổng 70–110 chữ. Đọc trên điện thoại không quá 9 dòng mỗi đoạn.

Ví dụ trước và sau:

> Trước: *Hư Trúc là một tiểu hoà thượng hiền lành ở chùa Thiếu Lâm.*
>
> Sau: *Mũi hếch, tai vểnh, môi dày, ăn nói vụng về. Hai mươi bốn năm ở Thiếu Lâm, Hư Trúc giữ trọn mọi giới luật. Lần đầu xuống núi, chú gặp một thế cờ mà ba mươi năm chưa ai giải. Chú nhắm mắt đặt bừa một quân, tự lấp chết một mảng cờ của mình, và từ nước cờ ngớ ngẩn ấy, đời chú rẽ sang một hướng không ai ngờ.*

## 5. Giới hạn lộ truyện

Chỉ kể tới khoảng một phần tư đầu mỗi bộ, hoặc điều mà bìa sách, lời giới thiệu thường nói. Cấm nói:

- ai chết (trừ người chết trước khi truyện mở hoặc ngay chương đầu), ai giết ai;
- thân thế bị giấu (Kiều Phong là người Khiết Đan; cha mẹ thật của Hư Trúc; Nhạc Bất Quần là ai; Doanh Doanh là ai; Thạch Phá Thiên là con ai);
- ai thành đôi với ai ở cuối, ai làm bang chủ, giáo chủ, vua về sau;
- Dương Quá mất tay; Hoàng Dung làm bang chủ Cái Bang (vì vậy chân dung Hoàng Dung không cầm gậy trúc);
- kết của Tương Dương; ai cầm Đồ Long đao cuối cùng; bí mật trong đao kiếm.

Mỗi dữ kiện phải đối chiếu thẻ tri thức `../knowledge.biacung.com/kim-dung/people/<id>.md` (và `novels/`). Không bịa chi tiết; chỗ nào thẻ không có thì không viết.

## 6. Chân dung

Theo skill `ink-wash-art` (repo `../paint.biacung.com`), mục 4 "Chân dung nhân vật" của `references/prompts.md`: vẽ 768×1024, xuất `assets/img/kim-dung/portrait-<id>.webp` 600×800, nền trong suốt. Mỗi người 3 seed, tự xem, chọn một. Không chạy hai tiến trình mflux cùng lúc.

- Đã chốt (25/12/2026): mỗi nhân vật vẽ theo **diện mạo phổ biến** mà người đọc đã quen, kể cả khi diện mạo ấy tới giữa truyện mới có. Ví dụ: Dương Quá một tay cầm Huyền thiết trọng kiếm, Trương Vô Kỵ là chàng trai trẻ, Khang Hy mặc long bào. Lời kể vẫn giữ giới hạn lộ truyện ở mục 5; chỉ tranh và dòng tuyệt kỹ, binh khí theo diện mạo phổ biến.

| id | Dáng vẽ (bản đầu, theo giai đoạn đầu truyện; xem dòng đã chốt ở trên) | Điểm màu |
|---|---|---|
| `a-thanh` | cô bé chăn dê, áo vải thô, cầm một cành trúc mảnh | trúc xanh nhạt |
| `kieu-phong` | dùng thử nghiệm s5 nếu đạt | |
| `doan-du` | thư sinh trẻ mặt trắng tuấn tú, áo xanh, dáng không giống người giang hồ | áo chàm nhạt |
| `hu-truc` | tiểu hoà thượng, mày rậm mắt to, mũi hếch, tai vểnh, môi dày, áo tăng xám, tràng hạt, vẻ hiền | |
| `quach-tinh` | trai trẻ 18 tuổi vạm vỡ, mày rậm mắt to, mặt thật thà, áo vải thô, cầm cung | |
| `hoang-dung` | thiếu nữ 16 tuổi áo trắng, dải buộc tóc vàng, nét lanh lợi, **không cầm gậy** | dải vàng |
| `duong-qua` | thiếu niên 14 tuổi tuấn tú, ánh mắt ranh mãnh, **đủ hai tay**, áo tối, không đeo kiếm | |
| `tieu-long-nu` | dùng thử nghiệm s5 nếu đạt | |
| `truong-vo-ky` | thiếu niên gầy, da tái vì hàn độc, mắt hiền, áo đơn sơ | |
| `thach-pha-thien` | bé ăn mày 13 tuổi rách rưới, mặt chất phác, cầm chiếc bánh nướng tròn | |
| `lenh-ho-xung` | thanh niên 25 tuổi phóng khoáng, cười, bầu rượu bên hông, kiếm thẳng hai lưỡi của Trung Hoa | |
| `vien-thua-chi` | thanh niên ngay thẳng, cầm kiếm lưỡi uốn như rắn màu vàng | kiếm vàng |
| `vi-tieu-bao` | thằng bé 13 tuổi láu cá, áo tiểu thái giám nhà Thanh, cười nhe răng, tay cầm xúc xắc | |
| `khang-hy` | thiếu niên 14 tuổi, đầu tóc kiểu Mãn, áo thường, ánh mắt sắc, dáng đô vật | vàng nhạt |
| `dich-van` | chàng trai nhà quê chất phác, áo vải, giày cỏ | |
| `ly-van-tu` | thiếu nữ người Hán mặc áo người du mục thảo nguyên, mũ viền lông, tóc tết | |
| `tran-gia-lac` | công tử thư sinh tuấn nhã, áo dài sáng màu, cầm quạt | |
| `ho-phi` | đại hán râu quai nón rậm, thô hào, cầm đại đao Trung Hoa | |

Thêm một tranh cảnh mới `thu-kiem` (l và p, bg + fg): sóng triều sông Tiền Đường ở Hải Ninh dâng như bức tường nước, đê đá và một đình nhỏ, một thư sinh áo sáng đứng xem.

## 7. Chia việc

- **Tôi (agent chính):** khung trang (HTML, CSS, JS cho màn nhân vật), ráp lời, chỉnh lời lần cuối, chụp màn hình, kiểm.
- **Sub-agent vẽ:** thêm chân dung vào `ink/` và `projects/kim-dung/scenes.json` của repo `../paint.biacung.com` (`generate.py`, `compose.py`, `scenes.json`; trước đây ở `script/kim-dung-art/ink/`), vẽ, tự xem, chọn seed, xuất webp, vẽ tranh `thu-kiem`. Chỉ đụng các file đó và `assets/img/kim-dung/portrait-*`, `thu-kiem-*`.
- **Hai sub-agent viết:** mỗi agent một nửa khung chương, ghi vào `docs/kim-dung/script/<phần>.md` theo mẫu ở mục 8. Không sửa file khác.

### Độ dài đã kiểm (25/12/2026)

- Lời màn nhân vật 110–135 chữ, màn cảnh và mối nối 110–135 chữ (đoạn 1 + đoạn 2). Trên 390×844 màn dài nhất kết thúc ở 675px, HUD bắt đầu ở 732px.
- Điện thoại: chữ thân bài 16px, dòng 1,55; mỗi dòng có quầng giấy để đọc được trên tranh.
- Máy màn thấp (375×667): khối chữ dài hơn chỗ trống thì cuộn thêm một đoạn rồi mới dừng (`fitCopy()` trong `kim-dung.js`), dòng cuối luôn nằm trên HUD; thanh tiêu đề có nền giấy để chữ trôi lên không đè chữ "Mục lục".
- Viết thêm lời thì giữ dưới 135 chữ cho một màn; dài hơn vẫn không vỡ nhưng người đọc màn thấp phải cuộn mới thấy tên nhân vật.

## 8. Mẫu file lời

```markdown
## <id>
- loại: cảnh | nhân vật | mối nối
- tiêu đề: <câu phát hiện, hoặc tên nhân vật>
- đặc điểm: <chỉ màn nhân vật, ≤ 12 chữ>
- đoạn 1: <...>
- đoạn 2: <...>
- nguồn: <thẻ đã đối chiếu, ví dụ people/hu-truc.md "Cuộc đời" ý 2>
- ranh giới: <điều cố tình không nói>
```

Tên truyện trong đoạn viết bằng `*nghiêng*` (sẽ thành `<cite>`).

## 9. Bàn giao, làm tiếp lần sau (25/12/2026)

Chưa commit. Nhánh `claude/project-thread-aplo60`. Xem trang: `npm start`, mở `http://127.0.0.1:3000/kim-dung/` (server local gửi `no-store` nên preload ảnh bị tải hai lần; bản phát hành không bị).

### Đã xong trong phiên này

- Lời 36 màn đã ráp (phần A, phần B ở `docs/kim-dung/script/`). Tiêu đề, mục lục, nút đã đổi theo giọng giang hồ ("Xuất chiêu", "Nhập môn từ bộ nào"...).
- Binh khí: không còn "tay không"; ghi món thật sự mang theo.
- 18 chân dung `portrait-<id>.webp`. Màn nhân vật hai nhịp: nhịp một chân dung rõ + tên, nhịp hai lời kể; lớp giấy sau chữ (`--wash`) chỉ hiện ở nhịp hai. Màn nhân vật cao 180svh.
- Vừa màn hình: chữ thân bài 16px trên điện thoại; `fitCopy()` cho màn thấp; quầng giấy quanh chữ; thanh tiêu đề có nền giấy.
- Hoa Sơn: bỏ nhãn trôi trên tranh, thay bằng la bàn năm phương `.five` (chỉ desktop ≥ 900px).
- Font chữ Hán Yuji Boku cắt lại đủ 69 chữ (36,8 KB), URL có `?v=2`.
- Bỏ nút chia sẻ. Footer chuẩn biacung.com (`@BIACUNG.COM <năm>`, Literata chỉ tải đúng các ký tự). Nút "Lên đầu trang" hiện khi đã hết truyện, tự nhích lên khỏi footer.
- Hiệu năng (điện thoại giả lập, CPU chậm 4 lần): lướt hết trang 4.757 khung, p99 11 ms, khung chậm nhất 21 ms, 0 tác vụ dài, CLS 0,014. Tải lần đầu 442 KB (Fast 4G, LCP 684 ms); lướt hết trang ~4,4 MB, không ảnh nào về trễ. Tranh màn thứ hai phía trước chỉ tải sau lần cuộn đầu.

### Đang dở (agent chạy nền; nếu phiên đã đóng thì làm lại theo danh sách)

Tranh, theo skill `ink-wash-art` (repo `../paint.biacung.com`), mỗi tấm 3 seed, không chạy hai mflux cùng lúc:
1. Vẽ lại theo diện mạo phổ biến: `dich-van` (cầm Huyết đao đỏ; ba seed đầu ra chắn tay katana và dép tông, đang vẽ lại với áo nông dân, giày vải, chắn tay thẳng). Đã xong: `tieu-long-nu` (dải lụa có chuông vàng), `duong-qua` (một tay, kiếm sắt đen; còn lỗi mũi kiếm nhọn và vạt áo bị lật ngược), `truong-vo-ky` (chàng trai ~20), `khang-hy` (long bào; vẽ tỉ mỉ, nhiều màu hơn cả bộ), `ho-phi` (đao cong).
2. ~~Cảnh mới `khoang-trong`~~: đã có và đã gắn vào trang (seed 181).
3. Cảnh `thu-kiem` (sóng triều Tiền Đường): đã ba lượt ra thác nước, chưa có file trên trang (đang 404).
4. 8 chân dung cho bàn nhân vật Thiên long: `vuong-ngu-yen`, `a-chau` (đỏ), `a-tu` (tím), `mo-dung-phuc`, `cuu-ma-tri`, `doan-dien-khanh` (hai gậy sắt), `dinh-xuan-thu`, `thien-son-dong-lao`.

Lời: **đã xong** ở `docs/kim-dung/script/roster-thien-long.md`. Tiêu đề "Kẻ chắn đường, người dẫn lối"; 8 thẻ, câu móc 26–28 chữ. Còn chờ quyết trước khi ráp:
- Thiên Sơn Đồng Lão chưa ghi Sinh tử phù, vì Hư Trúc đang mang món này; ghi cho cả hai thì người đọc đoán ra bà truyền võ cho chàng. Hoặc đổi binh khí của Hư Trúc, hoặc giữ như hiện tại.
- Đoàn Diên Khánh: bỏ Nhất Dương chỉ để khỏi gợi tới họ Đoàn ở Đại Lý.
- Câu móc của Cưu Ma Trí ngầm nhắc Đoàn Dự bị bắt, chuyện xảy ra sớm trong truyện; nên đọc lại.

### Việc tiếp theo, theo thứ tự

1. Duyệt tranh mới trên trang thật (390×844, 1440×900). Sửa dòng kit cho khớp hình: `duong-qua` tuyệt kỹ "Ngọc nữ tâm kinh · Huyền thiết kiếm pháp · Ảm nhiên tiêu hồn chưởng", binh khí "Huyền thiết trọng kiếm"; `truong-vo-ky` tuyệt kỹ "Cửu Dương thần công · Càn khôn đại na di · Thái cực quyền". Sửa ở `part-a.md` rồi build lại.
2. ~~Gắn tranh `khoang-trong`~~: đã xong. Trên desktop có thể chỉnh `FOCUS["khoang-trong"]` trong `kim-dung.js` nếu thuyền bị chữ che.
3. Dựng màn bàn nhân vật (đã chốt cách này, ưu tiên làm thử với Thiên long rồi mới nhân ra các bộ khác):
   - Màn mới `giang-ho-thien-long` ngay sau `hu-truc`; loại mới `roster` trong builder; `data-scene="thien-long"`, `data-dim="0.35"`, năm 1092; mục lục là dòng con.
   - Trong `.copy`: `h2` + lời dẫn + danh sách thẻ `ul.roster` cuộn ngang bằng `overflow-x: auto` và `scroll-snap`; trên điện thoại mỗi thẻ ~76vw, trên desktop thấy 3–4 thẻ; nút trước/sau cho desktop và bàn phím; chấm vị trí.
   - Mỗi thẻ: ảnh `portrait-<id>.webp` (`loading="lazy"`, 600×800), tên Hán (Yuji), tên, câu móc, `dl.kit`.
   - Không có JS hoặc giảm chuyển động: vẫn là một danh sách cuộn ngang đọc được.
   - Kiểm vừa màn hình ở 375×667 và 390×844, kiểm vuốt ngang không làm kẹt cuộn dọc.
4. Thêm chữ Hán mới vào font: gom mọi chữ Hán trong `kim-dung/index.html` và `kim-dung.js`, tải bản cắt từ `https://fonts.googleapis.com/css2?family=Yuji+Boku&text=<chữ>`, thay `assets/font/kim-dung/yuji-boku-kd.woff2`, tăng `?v=` trong CSS.
5. Chụp lại mọi màn ở hai cỡ, xem console, đo lại hiệu năng như mục trên. Rồi: đánh giá hoàn thiện theo impeccable, viết `DESIGN.md`, `npm test`. Chỉ commit khi người dùng yêu cầu.

### Công cụ

- Builder: `python3 script/kim-dung-art/build_page.py` (dựng lại `<main>` từ `FRAME` + `docs/kim-dung/script/*.md`; không đụng phần "Nhập môn", câu đối, footer). Sau mỗi lần sửa CSS/JS tăng `?v=20261225-N` trong `kim-dung/index.html`.
- Xem một màn ở tiến độ f trong DevTools: `__at = async (id, f) => { const s = document.getElementById(id); scrollTo(0, s.offsetTop + Math.max(1, s.offsetHeight - innerHeight) * f); }` (f 0,3 = nhịp một, 0,85 = nhịp hai).
- Ảnh chụp kiểm lưu ở `.cache/kim-dung-shots/` (bị gitignore).

### 9.x Kiểm toàn trang trước khi báo người dùng (25/12/2026)

Người dùng không muốn phải nhắc từng lỗi nhỏ. Sau mỗi đợt sửa tranh hoặc chữ, chạy đủ ba bước rồi mới báo:

1. `npm start`, rồi `node script/kim-dung-art/qa_page.mjs`: chụp mọi màn ở 390×844 và 1440×900 (nhân vật chụp cả hai nhịp), đo chữ tràn ở 375×667, báo màn thiếu dòng tên bộ, ảnh hỏng, chân dung không hiện, lỗi console. Kết quả ở `.cache/kim-dung-qa/`.
2. `python3 script/kim-dung-art/qa_sheet.py`: ghép tờ ảnh chụp từng khổ và tờ chân dung có ghi binh khí bên dưới. Rà bằng mắt: chân dung có cầm đúng thứ ghi ở dòng binh khí và đúng diện mạo phổ biến không; chữ có đè tranh hay bản đồ không; màn nào cũng biết đang nói bộ nào.
3. Đọc như người lần đầu: có câu nào nhắc tên, sự việc chưa được giới thiệu không.

### 9.y Trạng thái cuối ngày 25/12/2026

- Xong: dòng tên bộ ở mọi màn (`BOOK`, `CTX` trong builder); 77 chỗ sửa chữ (`copy-review.md`); 26 chân dung đạt theo `portrait-looks.md`; màn bàn chọn nhân vật `roster-thien-long` (vuốt ngang, nút trước/sau, đếm 1/8, chạy được khi không có JS); bản đồ mối nối không còn đè chữ; footer theo nền giấy; chữ Hán trong đoạn văn dùng font Yuji.
- Kiểm toàn trang (`qa_page.mjs`): không ảnh hỏng, không lỗi console, mọi màn có dòng tên bộ; ở 390×844 và 375×667 không màn nào tràn quá 25px. `npm test` 123/123.
- Người dùng đã chốt: giữ hai chi tiết ở mục Lộc đỉnh ký phần Nhập môn; câu đối có thêm dòng nghĩa tiếng Việt (đại ý).
- Chưa commit.

### 9.z Phát hành và đóng gói quy trình (25/12/2026)

- Đã merge vào `main` (PR #125), GitHub Pages đã build, trang thật chạy bản `?v=20261225-34`.
- Quy trình, luật lời, luật chân dung, cách kiểm và nhật ký feedback đã gom thành skill `.claude/skills/story-scroll-page/`, dùng cho Tam Quốc diễn nghĩa, Tây Du ký.

## 10. Độ mượt trên điện thoại và bàn nhân vật (25/12/2026)

Nhánh `feature/home-on-truyen`. Bản trên mạng vẫn là `?v=20261225-34`; bản trong máy là `?v=20261225-35`.

### Góp ý

- Người duyệt xem trên điện thoại: "cuộn nhanh xuống nó tràn qua nhanh quá", "đi giật cục", "nó kì kì sao á". Người dùng yêu cầu "confirm kỹ, fix triệt để", giữ triết lý của hai skill ui-ux-pro-max và impeccable.
- Người dùng chê bàn nhân vật Thiên Long (thẻ trắng có viền): "nhìn lạc quẻ chưa đẹp".

### Đã làm

- **Đổi mô hình chuyển động** (chi tiết, lý do, thời lượng: skill `story-scroll-page`, `references/motion.md`): chữ trôi theo ngón tay, không ghim; cuộn chỉ chọn chương; đổi tranh, chân dung, trục năm chạy theo thời gian; vuốt nhanh thì sân khấu chờ 90ms rồi hoà một lần; chỉ máy quay bám cuộn (τ = 140ms, chỉ `transform`); kích thước đo bằng `100svh`, `100lvh`; ảnh `decode()` trước khi hiện.
- **Lỗi bố cục tự rà ra sau khi đổi mô hình, đã sửa:** chữ đè dòng năm của HUD; chữ đè chân dung đậm (giờ chân dung lùi còn 0,26 khi chữ tới); dải giấy cắt đôi cây gậy Cái Bang; chương Hồ Phỉ mất dải giấy; chương thứ tự xếp lại trục quá sớm (vạch riêng 50%); chương bản đồ: HUD biến mất, cung đè chữ (đuôi 55svh, `--rise`).
- **Quay từng lần đổi cảnh bằng impeccable `motion-capture`:** hình tắt `visibility` bằng hẹn giờ JS biến mất giữa lúc mờ; vào 0,7s ra 0,4s làm sân khấu chớp nhạt (tổng độ mờ 0,79). Sửa: hoà chéo cùng 0,75s, `visibility` tắt bằng transition trễ của CSS.
- **Bàn nhân vật làm lại thành cuộn tranh ngang** (mẫu ở `workflow.md` của skill, mục Bàn nhân vật phụ): bỏ thẻ, hình lớn đứng trên giấy, tên Hán dọc màu son, hàng chạy tới mép màn và mờ hai đầu, dừng theo từng khung trọn, mũi tên SVG, vạch đỏ son chỉ phần đang xem, câu cho trình đọc màn hình, trao focus khi một nút hết người. Mẫu HTML ở `build_page.py` (`roster_html`, `ARROW`).
- Dọn mã: bỏ `ramp`, bỏ lớp `.tall` trên `<html>` (không CSS nào dùng); ẩn hàng nút bàn nhân vật khi không có JS.
- Bộ kiểm: `qa_page.mjs` chụp ở các chỗ người đọc thật sự dừng, 4 khổ; `qa_motion.mjs` (mới) đo vuốt, vị trí dừng, kéo chậm, có `--reduced`; `qa_sheet.py --motion` ghép dải khung hình.
- Tài liệu: skill `story-scroll-page` (luật 9 "không hộp", `motion.md`, `workflow.md`, `qa.md`, `feedback-log.md`); `page-kit.md` của skill `ink-wash-art` ở repo `../paint.biacung.com` (chưa commit ở repo đó).
- Đường dẫn đã đổi theo hai lần chuyển của người dùng: thẻ tri thức ở `../knowledge.biacung.com/kim-dung/`, script vẽ ở `../paint.biacung.com`.

### Số đo (390×844, CPU chậm 4 lần)

- Vuốt nhanh, vuốt chậm, vuốt ngược (6 lượt): không khung nào quá 20ms (lớn nhất 16,8ms), 0 khung dài, 1,6–3,4 lần ghi DOM mỗi khung.
- Dừng ở 60 vị trí: 0 chỗ còn hình hiện dở.
- Kéo chậm: chữ bị ghim 0%, đi theo tay 93%, không có chữ 7%; trang dài 55,8 màn.
- Bản giảm chuyển động: 0 ghi DOM khi cuộn, 0/60 trạng thái dở, đi theo tay 97%.
- Tờ ảnh 4 khổ (375×667, 390×844, 1366×650, 1440×900) và tờ chân dung đã rà hết; `npm test` 123/123.

### Còn lại

- Ảnh xem trước `assets/img/kim-dung/og.jpg` còn chữ "VŨ TRỤ KIM DUNG" cũ (xem mục báo cáo cuối phiên).
- Bài đăng group Facebook: nháp và ảnh ở `.cache/kim-dung-fb/` (gitignore).

## 11. Chân dung chớp khi vuốt vào phòng nhân vật (25/12/2026)

### Góp ý

Người duyệt gửi video quay màn hình điện thoại (`bug-ux.mp4`, 20 giây): "cái đoạn trước khi vào Kiều Phong, Bùm 1 cái bro đâu xuất hiện xong chưa kịp coi gì hết cái velocity trước đó đẩy mấy tiêu bro lun, Thành ra em bị 2 lần appear và biến mất"; "trên pc hình xuất hiện cùng với text- ok".

### Xác nhận

- Đếm khung hình trong video (15 khung/giây): lần một chân dung Kiều Phong rõ trọn khoảng 0,33s rồi mờ; lần hai khoảng 0,2s. Khi cuộn ngược lên, chân dung bật rõ lại rồi tắt ngay (giây 14,5). A Thanh ở đầu video cũng vậy.
- Tái hiện trên điện thoại giả lập (390×844, vuốt chạm có đà): vuốt nhanh thì chân dung chỉ rõ tới 0,39, không lúc nào rõ trọn; vuốt vừa rõ trọn 34ms; vuốt ngược lên bật rõ 0,97 trong 150ms.
- Nguyên nhân: trên điện thoại có hai vạch cuộn cho cùng một hình. Chương mới qua 55% màn thì chân dung hiện; chữ đầu tiên qua 78% thì chân dung lùi còn 0,26. Hai vạch cách nhau 0,47 màn, vuốt có đà đi hết trong 0,3s, nên hai lần đổi chạy liền thành một cái chớp. Máy tính không bị vì chân dung đứng cạnh chữ, không lùi.

### Đã sửa

- `kim-dung.js`, `stepBack()`: hình chỉ lùi khi đã hiện 1,2s (rõ trọn khoảng 1s); cuộn ngược chỉ rõ lại khi người đọc dừng tay 450ms; hình tới khi chữ đã ở trên màn thì tới thẳng ở dạng bóng mờ. Áp dụng cho cả chân dung và binh khí (Cái Bang).
- `kim-dung.css`: lớp mờ `.fig.back` không gắn với `.on`, hình mờ rút đi không sáng lên trước.
- Phiên bản tài nguyên `?v=20261225-36`.

### Số đo sau khi sửa (A Thanh, Kiều Phong, Đoàn Dự, Lệnh Hồ Xung, Cái Bang)

- Vuốt nhanh, vuốt vừa, kéo chậm vào phòng: hình rõ trọn 0,98–1,0s rồi mới lùi; kéo chậm vẫn lùi đúng chỗ chữ tới.
- Vuốt ngược lên từ chữ về chương trước: độ rõ cao nhất 0,26 (trước 0,97), không bật sáng.
- `qa_motion.mjs` chạy lại đủ (390×844, CPU chậm 4 lần): 6 cú vuốt không khung nào quá 20ms, 0 khung dài; dừng 60 vị trí 0 chỗ dở; kéo chậm đi theo tay 93%, không chữ 7%, 55,8 màn; mục mới "phòng nhân vật" (A Thanh, Kiều Phong, Cái Bang, Trần Gia Lạc): rõ trọn 967–983ms, vuốt ngược độ rõ cao nhất 0,26. Bản giảm chuyển động như cũ. `npm test` 123/123.
- Phép đo đưa vào `qa_motion.mjs` (mục 4, `report.figures`); phim kiểm tạm ở `.cache/kim-dung-qa/figure_film.mjs` (gitignore).

### Sửa lần hai: chiều cuộn lên (25/12/2026)

- Người dùng: "lúc cuộn xuống thì cũng ổn đi, nhưng lúc cuộn lên lại, hình nhân vật vẫn mờ, tính năng sao? lạ vậy ta".
- Nguyên nhân (do bản sửa đầu): cuộn ngược lên, hình chỉ rõ lại khi người đọc dừng tay 450ms, nên cuộn chậm thấy hình đứng một mình mà mờ suốt 1,17s rồi tắt; hình tới từ chương dưới thì tới thẳng ở dạng mờ (rõ nhất 0,27).
- Sửa: mỗi lần hình hiện rõ (từ trên, từ dưới, hay rõ lại) đều giữ rõ 1,2s rồi mới lùi; chữ rời vạch thì hình rõ lại ngay nếu theo tốc độ cuộn người đọc sẽ còn ở khoảng trống từ 0,9s, hoặc khi cuộn dừng; lướt nhanh lên vẫn giữ mờ cho khỏi chớp. Phiên bản `?v=20261225-37`.
- Đo (Kiều Phong): cuộn chậm lên rõ trọn 1,08s (trước: không lúc nào rõ, mờ một mình 1,17s); cuộn lên rồi dừng rõ ngay (trước chờ 1,1s); từ chương dưới lên rõ 1s rồi lùi (trước 0,27); lướt nhanh lên vẫn 0,26.
- `qa_motion.mjs` thêm `upPeak`, `belowMs`, phần dừng chờ 2s: 4 phòng đều đạt (rõ 967–1000ms, vuốt nhanh lên 0,26, cuộn chậm lên 1, từ dưới lên 1000ms); 6 cú vuốt không khung nào quá 20ms; 0/60 chỗ dở; kéo chậm 93%.

