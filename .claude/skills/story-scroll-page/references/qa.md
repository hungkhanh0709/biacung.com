# Kiểm toàn trang trước khi báo

Người dùng đã nói thẳng: "tôi phải nhắc từng điểm hay sao", "nhiều feedback quá tôi mệt". Mỗi lần báo "xong" phải kèm kết quả kiểm dưới đây. Không báo xong chỉ vì đã sửa đúng chỗ được chỉ.

## Bốn bước, chạy sau mỗi đợt sửa tranh, chữ hay CSS, JS

1. **Kiểm tự động**: server phải đang chạy (`npm start`, cổng 3000), rồi:

   ```bash
   node script/<slug>-art/qa_page.mjs
   ```

   Script dùng `playwright-core` với Chrome của máy (`channel: "chrome"`), chụp ở bốn khổ: 390×844 và 375×667 (điện thoại), 1440×900 và 1366×650 (máy tính, máy tính thấp). Mỗi chương chụp ở những chỗ người đọc thật sự dừng:
   - `room`: sân khấu một mình, chữ còn dưới HUD (chỉ khi chương đổi tranh, chân dung hay binh khí);
   - `read`: chữ đầu chương ngay dưới thanh menu (chỗ mục lục nhảy tới);
   - `story`: đoạn truyện của nhân vật ở giữa màn;
   - `end`: dòng cuối trên HUD, khi chữ cao hơn màn.

   Script báo: màn thiếu dòng tên truyện, ảnh hỏng, chân dung không hiện (kiểm `#stage .fig.on img.portrait` đúng `portrait-<id>` và `naturalWidth > 0`), trang rộng hơn màn hình, lỗi console, request lỗi. Kết quả ở `.cache/<slug>-qa/report.json`, mục `problems` phải rỗng.
2. **Tờ ảnh** (contact sheet):

   ```bash
   python3 script/<slug>-art/qa_sheet.py
   ```

   Mở `sheet-<khổ>-<n>.jpg` của cả bốn khổ và `sheet-portraits.jpg`, rà bằng mắt:
   - chữ không đè dòng năm, HUD, thanh menu; chữ cuộn tới đó thì tan vào giấy;
   - chữ trên tranh có dải giấy; chữ trên giấy trơn có quầng giấy và hình (chân dung, binh khí) đã lùi thành bóng mờ; không dải giấy nào cắt đôi một hình;
   - ở `room`, hình hay tranh của chương đứng một mình, rõ;
   - màn nào cũng biết đang nói truyện nào;
   - chân dung đúng diện mạo phổ biến, cầm đúng thứ ghi dưới ảnh (`portraits.md`);
   - footer, phần Nhập môn, câu đối cùng phong cách với trang.
3. **Chuyển động** (khi đổi CSS, JS hoặc thêm chương): `qa_motion.mjs` thường và `--reduced`, dải khung hình bằng `qa_sheet.py --motion <nhãn>`. Ngưỡng và cách đọc ở `motion.md` mục Kiểm.
4. **Đọc như người lần đầu**, theo thứ tự cuộn: có câu nào nhắc tên, sự việc chưa được giới thiệu không (`copy.md` mục 1).

Thêm khi đổi JS, CSS: `node --check assets/js/<slug>.js`, `npm test`, và tăng `?v=` trong HTML.

## Ngưỡng đạt

| Khổ | Ngưỡng |
|---|---|
| 390×844 | Ở `read` thấy đủ dòng tên truyện, tiêu đề, đoạn đầu; phần đầu thẻ nhân vật đọc rõ trên bóng chân dung |
| 375×667 | Như trên; cung bản đồ không đè chữ; không gì bị cắt dưới thanh menu |
| 1440×900, 1366×650 | Chữ nằm trên nền giấy, không đè chủ thể tranh; bàn nhân vật thấy 4 người trọn, người thứ năm ló mờ ở mép phải; ở 1366×650 cả hàng (hình, tên, chữ) lọt giữa menu và HUD |
| Mọi khổ | `problems` rỗng; không ảnh hỏng, không lỗi console, không request 4xx; trang không rộng hơn màn |
| Chuyển động | 0 vị trí dừng dở dang; 0% chữ bị ghim; không khung nào trên 20ms khi vuốt; phòng nhân vật `wholeMs` và `belowMs` từ 800ms, `backPeak` không quá 0,35, `upPeak` từ 0,85 (`motion.md`) |

## Lỗi bố cục đã gặp và cách sửa

| Lỗi | Khổ | Nguyên nhân | Sửa |
|---|---|---|---|
| Chữ cuộn xuống đè dòng năm của HUD | Mọi khổ | Nền giấy sau HUD chỉ đặc ở nửa dưới | Giấy đặc tới mép trên dòng năm, mờ 2,5rem phía trên |
| Phần đầu thẻ nhân vật đè lên chân dung đậm | Điện thoại | Chữ trôi qua chân dung đang hiện rõ | Chữ tới (qua 78% màn) thì chân dung lùi còn 0,26; chữ có quầng giấy ba lớp |
| Dải giấy cắt đôi cây gậy (Cái Bang) | Điện thoại | Dải giấy sau chữ trên chương giấy trơn | Chương giấy trơn (`data-scene="none"`) bỏ dải giấy; binh khí lùi như chân dung |
| Chữ nằm thẳng trên tranh (Hồ Phỉ) | Điện thoại | Luật bỏ dải giấy áp cho mọi chương nhân vật | Chỉ bỏ ở chương giấy trơn; nhân vật có tranh nền giữ dải giấy |
| Trục năm xếp lại khi người đọc còn ở đoạn một | Điện thoại | Chương thứ tự dùng chung vạch 78% với chân dung | Vạch riêng: đoạn hai qua 50% màn |
| HUD biến mất, cung bản đồ thò lên ở chương cuối | Mọi khổ | Phần sau truyện tới ngay sau chữ, phủ lên HUD | Đuôi chương cuối 55svh; hết truyện khi phần sau chạm HUD; HUD trượt xuống và mờ |
| Cung bản đồ đè mấy dòng chữ cuối | Điện thoại thấp | Cung nhô lên khỏi nền giấy của HUD | Nền giấy cao thêm đúng phần cung nhô (`--rise`) |
| Chân dung hiện rồi mờ ngay khi vuốt vào phòng ("bùm" rồi mất) | Điện thoại | Vạch hiện hình và vạch lùi chỉ cách 0,47 màn, vuốt có đà qua trong 0,3s | Hình lùi theo thời gian: chỉ lùi khi đã rõ 1,2s (`stepBack()`) |
| Cuộn lên lại, chân dung vẫn mờ | Điện thoại | Bản sửa trên chỉ cho hình rõ lại khi dừng tay; hình tới từ chương dưới đã mờ sẵn | Mọi lần hình hiện đều giữ rõ 1,2s; rõ lại theo tốc độ cuộn (`forward()`), không chờ dừng hẳn |
| Chân dung không lùi khi xoay ngang điện thoại | Điện thoại ngang | Luật lùi gắn với `.tall` (tỉ lệ màn), không phải bố cục | Gắn với bố cục điện thoại (`max-width: 899px`) |
| Bộ kiểm báo nhầm "tranh mờ dở" | — | Bộ kiểm chỉ nhận độ mờ 1 và 0,35 | Nhận cả `data-dim` khai báo trong trang |
| Chữ nằm trên vùng mực tối | Máy tính | Lớp giấy mờ sau chữ (`.copy::before`) quá nhỏ | Lớp giấy hình elip rộng hơn khối chữ, giữ màu giấy tới 58% |
| Bàn nhân vật trông như thẻ ứng dụng, "lạc quẻ" | Mọi khổ | Thẻ trắng có nền, viền, bo góc, trái brief "không có hộp"; chân dung bé như búp bê; chữ bị ép thành cột hẹp | Cuộn tranh ngang không khung: hình lớn trên giấy, tên Hán dọc màu son, chữ dưới đủ bề rộng cột (`workflow.md` mục Bàn nhân vật phụ) |
| Bàn nhân vật cao quá màn | Điện thoại thấp, cửa sổ laptop thấp | Chân dung cao cố định | Chân dung cao theo svh (`--ph`: 32svh, máy tính 33svh, cửa sổ dưới 760px 27svh); kiểm cả cột lọt giữa menu và HUD ở 375×667 và 1366×650 |
| Người thứ tư bị cắt thẳng giữa màn | Máy tính | Hàng dừng ở mép khối chữ (72rem), không tới mép màn | Hàng chạy tới mép phải màn (`margin-right: calc(var(--edge) + 100% - 100vw)`), hai đầu mờ bằng `mask-image` |
| Hàng nút bị HUD che | 1366×650 | Nút ở dòng dưới hàng, cả bàn cao hơn khoảng trống giữa menu và HUD | Máy tính: mũi tên đứng ở hai đầu mờ, ngang tầm hình (`position: absolute`), hàng không thêm dòng |
| Cuối hàng còn mẩu cột thò ra bên trái | Mọi khổ | `scroll-snap` ở cuối hàng dừng theo lề phải | Script nới lề phải (`--end`) để khung cuối dừng sát đầu như mọi khung khác |
| Mũi tên là ký tự ← → | Mọi khổ | Dùng ký tự thay icon | SVG cùng nét với icon khác của trang (`stroke-width` 2.4, đầu tròn) |
| Bàn nhân vật hẹp, thẻ cao | Máy tính | Bàn dùng chung độ rộng chữ của màn thường | Cho màn `roster` rộng `min(72rem, 100vw - 2*edge)` |
| CSS không ăn | Mọi khổ | Selector yếu hơn luật `.live .copy p` | Tăng độ cụ thể (`.live .copy .card .hook`) |
| Chữ Hán rơi về font hệ thống | Mọi khổ | Font cắt thiếu chữ mới | Cắt lại font từ mọi chữ Hán (`workflow.md` mục Font), kiểm canvas 0 chữ thiếu |
| "trắng;cười" dính chữ | Điện thoại | Ẩn `<br>` mà không có dấu cách | Thêm dấu cách trước `<br />` |
| Footer nền trắng lệch phong cách | Cả hai | Kiểu footer chung của site | `background: none`, viền mảnh, chữ `--ink-soft` |
| Xem lại vẫn thấy bản cũ | DevTools | Trình duyệt giữ HTML cũ | Mở kèm `?r=<số>`, tăng `?v=` cho CSS, JS |
| Script QA báo nhầm "thiếu chân dung" | — | Kiểm sai phần tử | Kiểm ảnh trong `#stage`, bỏ qua màn mở đầu khi kiểm dòng tên truyện |

Mô hình ghim chữ cũ còn các lỗi kiểu "dòng tên truyện bị `fitCopy()` đẩy lên khuất": không còn gặp, vì chữ không ghim nữa. Đừng đưa lại `sticky` để chữa lỗi khác.

## Xem một màn ở một chỗ dừng (DevTools)

```js
__at = (id, where = "read") => {
  const s = document.getElementById(id), c = s.querySelector(".copy");
  const vh = innerHeight, bar = document.querySelector(".bar").offsetHeight, hud = document.getElementById("hud").offsetHeight;
  const top = c.getBoundingClientRect().top + scrollY;
  scrollTo(0, where === "room" ? top - (vh - hud + 8) : top - bar - 16);
};
// "room": sân khấu một mình; "read": chữ đầu chương ngay dưới thanh menu
```

Ảnh chụp tạm lưu ở `.cache/<slug>-shots/` hoặc `.cache/<slug>-qa/` (bị gitignore).

## Hiệu năng (khi đổi chuyển động hoặc thêm tranh)

`qa_motion.mjs` đo khung hình, ghi DOM, luồng chính khi vuốt (`motion.md`). Thêm: giả lập điện thoại, mạng Fast 4G, đo dung lượng lần tải đầu, LCP, CLS. So với mốc trong `workflow.md`.

## Mẫu báo kết quả cho người dùng

- Đã sửa gì, theo loại lỗi (không liệt kê từng dòng nếu nhiều; trỏ tới `copy-review.md`, `portrait-looks.md`).
- Đã kiểm gì: khổ nào, bao nhiêu ảnh, `problems` rỗng hay còn gì, số đo chuyển động trước và sau, `npm test`.
- Còn gì chưa đạt hoặc cần người dùng quyết, mỗi mục một dòng.
