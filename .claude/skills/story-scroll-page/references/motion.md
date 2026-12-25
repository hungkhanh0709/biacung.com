# Chuyển động: cuộn chọn màn, thời gian diễn chuyển cảnh

Đọc trước khi viết hay sửa CSS, JS của phần truyện. Mô hình này thay cho mô hình cũ (chữ ghim, mọi thứ tính từ vị trí cuộn), sau khi người duyệt xem trang Kim Dung trên điện thoại và nhận xét:

> "cuộn nhanh xuống nó tràn qua nhanh quá", "đi giật cục", "nó kì kì sao á"

## Vì sao mô hình cũ hỏng

Mô hình cũ: chữ `position: sticky` cao 100svh, mỗi màn cao cố định (185svh, nhân vật 180svh), một con số `storyTime` tính từ vị trí cuộn điều khiển mọi độ mờ, vị trí, hoà tranh. Đo trên điện thoại giả lập (390×844, CPU chậm 4 lần):

- 25/60 vị trí dừng (42%) còn trạng thái dở dang: chữ mờ nửa, hai tranh lẫn nhau, chân dung mờ không chữ.
- 39% quãng cuộn chữ đứng yên dưới ngón tay (bị ghim), 31% quãng cuộn không có chữ nào. Người đọc vuốt mà chữ không đi, đó là cảm giác "kì kì".
- Vuốt nhanh thì tranh, chữ chớp qua theo tốc độ ngón tay: "tràn qua nhanh quá".
- Màn dài hơn màn hình thì `fitCopy()` kéo chữ lên bằng `top` âm, chữ bị cắt dưới thanh menu. Bố cục đọc `innerHeight`, thanh địa chỉ ẩn hiện là bố cục nhảy: "giật cục".

## Mô hình mới

1. **Chữ trôi theo ngón tay như trang thường.** Không ghim, không kéo chữ bằng script. Mỗi chương là `padding: var(--room) 0 var(--tail)`: khoảng tranh (`--room`, 70svh điện thoại, 62svh máy tính) cho tranh hiện một mình trước khi chữ tới, rồi đuôi (`--tail`, 20svh, 16svh). Chương cuối có đuôi 55svh, để đọc được chữ cùng sân khấu (bản đồ) trước khi phần sau truyện phủ lên.
2. **Cuộn chỉ chọn màn.** Chương bắt đầu khi đỉnh của nó qua 55% chiều cao màn (khi cuộn ngược thì về 60%, có trễ để khỏi chập chờn). Nhịp hai của chương bật khi chữ của nhịp ấy qua một vạch:
   - chân dung, binh khí trên giấy trơn: chữ đầu tiên qua 78% (ngược 86%), hình lùi lại nhường chữ;
   - chương thứ tự: đoạn hai qua 50% (ngược 56%), trục năm xếp lại khi người đọc tới đoạn đó.
3. **Chuyển cảnh chạy theo thời gian, không theo cuộn.** Script chỉ bật tắt lớp `.on`, `.vis`, `.back`; CSS transition lo hoà tranh, chân dung, binh khí, la bàn. Thanh kiếm, xếp lại thứ tự, cung bản đồ là tween JS chạy một lần tới đích; đích đổi giữa chừng thì chạy tiếp từ chỗ đang đứng.
   - **Thay thế là hoà chéo.** Trên sân khấu, thứ tới luôn thay thứ đi (tranh thay tranh, chân dung thay tranh, binh khí thay chân dung), nên cả hai dùng cùng thời lượng và cùng đường cong: tổng độ mờ hai lớp luôn gần 1, sân khấu không chớp nhạt ở giữa. Lần đầu để vào 0,7s, ra 0,4s: đo được tổng tụt còn 0,79 trong khoảng 70–290ms, mắt thấy như một cái chớp.
   - **`visibility` tắt bằng CSS, không bằng hẹn giờ JS:** `transition: opacity .75s, visibility 0s linear .75s` khi ra, `visibility 0s` khi vào. Hình không bao giờ biến mất giữa lúc đang mờ, kể cả khi trình duyệt chạy chậm hay tab ở nền làm lệch hẹn giờ.
4. **Vuốt nhanh: sân khấu chờ.** Trục thời gian (HUD) đổi ngay theo chương. Sân khấu đợi 90ms sau lần đổi chương cuối rồi mới hoà một lần, vào đúng chương ngón tay dừng. Tranh không chớp qua từng chương.
5. **Thứ duy nhất bám theo cuộn là máy quay**: đẩy vào rất chậm, các lớp tranh lệch nhau vài điểm ảnh, làm mượt theo hàm mũ (τ = 140ms), chỉ trên cảnh đang hiện, chỉ đổi `transform`. Máy quay mang nghĩa: đi sâu vào cùng một bức tranh qua các chương chung tranh.
6. **Kích thước ổn định.** Vị trí đo bằng một phần tử thăm dò cao `100svh`; cỡ tranh phủ theo `100lvh` (màn cao nhất khi thanh địa chỉ ẩn), nên tranh không co giãn khi thanh địa chỉ ẩn hiện. Chỉ dàn lại khi đổi chiều rộng hoặc đổi svh. `ResizeObserver` trên `main` đo lại khi font, ảnh làm đổi chiều cao.
7. **Ảnh giải mã trước.** Nạp tranh của chương trước, chương này và hai chương sau; `img.decode()`; cảnh chờ giải mã tối đa 600ms rồi mới hoà vào, nên không có tranh hiện nửa chừng.
8. **Chữ không bao giờ đè HUD hay thanh menu.** Sau HUD là nền giấy đặc tới mép trên dòng năm, rồi mờ dần 2,5rem; ở màn bản đồ, nền giấy cao thêm đúng bằng phần cung nhô lên (`--rise`). Thanh menu đặc 62% chiều cao. Chữ cuộn tới đó thì tan vào giấy, không chồng lên chữ khác.
9. **Chữ trên tranh và chữ trên giấy trơn** (bố cục điện thoại, `max-width: 899px`, chữ và sân khấu chung một khoảng):
   - Chương có tranh (`data-scene` khác `none`, kể cả chương nhân vật có tranh như Hồ Phỉ): chữ nằm trên dải giấy mờ (`.copy::before`) đi theo chữ.
   - Chương giấy trơn có một hình (chân dung, binh khí): không dùng dải giấy vì nó cắt đôi hình. Hình đứng một mình trong khoảng tranh; chữ tới thì hình lùi thành bóng mờ (`.back`, độ mờ 0,26), chữ có quầng giấy (`text-shadow` ba lớp màu giấy).
   - **Hình lùi theo thời gian, không chỉ theo vạch** (`stepBack()`, `forward()` trong JS). Từ lúc hình hiện tới vạch chữ chỉ có 0,47 màn; vuốt có đà thì quãng đó trôi qua trong 0,3s, hình hiện rồi mờ ngay, người duyệt thấy "bùm" rồi mất. Hai luật, giống nhau cho cả hai chiều cuộn:
     - Mỗi lần hình hiện rõ (tới từ chương trên, tới từ chương dưới, hay rõ lại), nó giữ rõ ít nhất 1,2s rồi mới lùi, kể cả khi chữ đã ở trên màn. Tới từ dưới lên cũng phải được nhìn rõ: bản đầu cho hình tới thẳng ở dạng mờ, người dùng chê "cuộn lên lại, hình nhân vật vẫn mờ".
     - Cuộn ngược lên, chữ rời vạch: hình rõ lại ngay nếu người đọc sẽ còn ở khoảng trống ít nhất 0,9s (tính từ tốc độ cuộn và quãng còn lại tới chỗ chương trên thế chỗ), hoặc khi cuộn dừng. Lướt nhanh lên thì hình giữ mờ qua khoảng trống rồi rút đi, không bật sáng ngay trước khi chương trên thế chỗ. Đừng chờ người đọc dừng hẳn mới cho hình rõ lại: bản đầu làm vậy, cuộn lên chậm thấy hình đứng một mình mà vẫn mờ.
   - Lớp mờ là `.fig.back`, không gắn với `.on`: hình đang mờ mà rút đi thì mờ dần từ 0,26, không sáng lên 0,4 rồi mới tắt.
   - Máy tính: chữ bên trái trên lớp giấy hình elip, sân khấu bên phải, hình không lùi.
10. **Hết truyện.** Khi phần sau truyện chạm mép trên HUD (cuộn ngược thì trễ 40px để khỏi chập chờn), sân khấu mờ đi, HUD vừa trượt xuống vừa mờ (không để cung nào thò lên), nút "Lên đầu trang" hiện.
11. **Giảm chuyển động.** Script đầu trang không bật `.live` khi `prefers-reduced-motion: reduce`: trang thành bài viết thường, mỗi chương một tranh tĩnh. Nếu người dùng bật giảm chuyển động khi trang đang mở: máy quay đứng yên, kiếm và trục nhảy thẳng tới đích, hình chỉ hoà mờ 0,3s, không trồi, không trượt.

## Thời lượng

Một khoảnh khắc chính cho mỗi chương (tranh hoặc chân dung hiện), còn lại nhẹ. Thứ thay thứ khác trên sân khấu thì hoà chéo, cùng thời lượng; "ra nhanh hơn vào" chỉ dùng cho thứ rút đi một mình (HUD khi hết truyện). Đường cong chung `--out: cubic-bezier(.16, 1, .3, 1)`.

| Việc | Vào | Ra |
|---|---|---|
| Hoà tranh cảnh | 0,75s | 0,75s (hoà chéo) |
| Chân dung | 0,75s (trồi 14px trong 0,8s) | 0,75s (hoà chéo) |
| Chân dung lùi khi chữ tới (điện thoại) | độ mờ 0,5s, lùi 18px và thu 0,96 trong 0,8s; chỉ khi hình đã rõ 1,2s | rõ lại ngay khi cuộn lên chậm hoặc dừng; lướt nhanh lên thì giữ mờ |
| Binh khí | 0,75s (nghiêng trong 0,9s) | 0,75s |
| La bàn Hoa Sơn | 0,5s, chờ 150ms rồi so le 110ms mỗi điểm | 0,5s |
| Thanh kiếm tới năm của chương | 900ms; vượt nghìn năm trống 1800ms | — |
| Xếp lại thứ tự (năm viết → năm truyện) | 1400ms | 1400ms |
| Cung bản đồ nâng lên | 900ms | 900ms |
| HUD khi hết truyện | — | trượt 0,6s, mờ 0,4s |
| Máy quay theo cuộn | τ = 140ms | — |
| Giảm chuyển động | độ mờ 0,3s, không trồi, không trượt | 0,3s |

## Không làm

- Không `position: sticky` cho chữ, không chiều cao màn cố định để "giữ" chữ, không `scroll-snap`, không chặn cuộn.
- Không gắn độ mờ hay vị trí của chữ, tranh với vị trí cuộn. Chỉ máy quay được bám cuộn.
- Không đọc `innerHeight` cho bố cục; dùng phần tử thăm dò `100svh`, `100lvh`.
- Không để `will-change` thường trực; chỉ cảnh đang hiện (`.sc.vis`).
- Không ghi DOM mỗi khung khi giá trị không đổi (dòng năm chỉ ghi khi chữ đổi).
- Không dùng chung một vạch cho hai ý khác nhau (hình lùi khi chữ tới khác với trục xếp lại khi đọc tới đoạn hai).
- Không để hai vạch cuộn gần nhau đổi cùng một hình hai lần (hiện rồi lùi). Vuốt có đà sẽ chạy hai lần đổi liền nhau thành một cái chớp; lần đổi sau phải chờ lần trước được nhìn thấy (đo bằng thời gian, không bằng quãng cuộn).
- Không cho thứ đi và thứ tới khác thời lượng khi chúng thay nhau: sân khấu sẽ chớp nhạt ở giữa.
- Không tắt `visibility` bằng `setTimeout`: dùng transition trễ của CSS.
- Không đọc bố cục (`getComputedStyle`, `offsetWidth`) sau khi đã ghi style trong cùng một khung cuộn. Đo một lần khi đổi cỡ (`ResizeObserver`), lúc cuộn chỉ đọc vị trí rồi ghi `transform`. Áp dụng cả cho thanh cuộn ngang của bàn nhân vật.

## Kiểm (`script/<slug>-art/qa_motion.mjs`)

```bash
node script/<slug>-art/qa_motion.mjs http://localhost:3000 <nhãn>            # chuyển động thường
node script/<slug>-art/qa_motion.mjs http://localhost:3000 reduced --reduced # giảm chuyển động
python3 script/<slug>-art/qa_sheet.py --motion <nhãn>                        # dải khung hình
```

Điện thoại giả lập 390×844, CPU chậm 4 lần. Đo:

1. Sáu cú vuốt (ba nhanh, hai chậm, một ngược lên): khoảng cách giữa các khung hình của trang (p50, p95, lớn nhất, số khung trên 20ms, trên 34ms), số lần ghi DOM mỗi khung, số khung dài (long animation frame), thời gian luồng chính theo loại (từ trace). Cú vuốt đầu được quay lại thành khung hình, quay thêm 1,2s sau khi cuộn dừng để thấy trạng thái đã lắng.
2. Trạng thái dừng: dừng ở 60 vị trí, đợi 1,3s, tìm chữ mờ dở (độ mờ không phải 0 hay 1), hai tranh cùng hiện, tranh không ở độ mờ của chương (1 hoặc `data-dim`), chân dung không ở 1 hay 0,26, nhãn trục đè nhau.
3. Kéo chậm từng 24px: tỉ lệ quãng cuộn mà chữ đứng yên (bị ghim), chữ đi theo tay, không có chữ.
4. Phòng nhân vật trên giấy trơn (phòng đầu, phòng kế, phòng binh khí, phòng cuối): vuốt có đà từ chương trên vào phòng, đo thời gian hình rõ trọn trước khi lùi (`wholeMs`, phải từ 800ms); vuốt nhanh ngược từ chữ lên chương trên, đo độ rõ cao nhất (`backPeak`, phải không quá 0,35); cuộn chậm ngược lên qua khoảng trống (`upPeak`, phải từ 0,85); cuộn từ chương dưới lên vào chữ của phòng (`belowMs`, phải từ 800ms). Phần trạng thái dừng chờ 2s mỗi vị trí, vì hình tới cùng chữ giữ rõ 1,2s rồi mới lùi. Ảnh chụp lúc dừng không bắt được lỗi này: phải vuốt có đà (`preventFling: false`) và đo theo thời gian.

Ngưỡng đạt: không vị trí dừng nào dở dang; 0% bị ghim; không khung nào trên 20ms khi vuốt; không khung dài. Xem dải khung hình: lúc vuốt tranh đứng yên, khi dừng chỉ một lần hoà, không có lúc hai lớp chữ chồng nhau hay hình hiện nửa chừng.

### Quay từng lần đổi cảnh (impeccable `motion-capture`)

`qa_motion` đo cả trang; còn từng lần đổi cảnh thì quay bằng lệnh đo của skill impeccable, một lần thường, một lần giảm chuyển động, cùng URL, cùng thao tác:

```bash
IMP=<thư mục skill impeccable>/scripts/impeccable
echo '[{"wait":1800}]' > setup.json                    # để trang lắng trước khung đầu
echo '[{"press":"Space"},{"wait":1700}]' > steps.json  # Space cuộn một màn; PageDown bị từ chối; wait tối đa 2000
$IMP motion-capture 'http://localhost:3000/<slug>/#<chương>' --setup setup.json --steps steps.json --frames 12 --out-dir .cache/<slug>-qa/impeccable/normal
$IMP motion-capture 'http://localhost:3000/<slug>/#<chương>' --setup setup.json --steps steps.json --frames 12 --reduced-motion --out-dir .cache/<slug>-qa/impeccable/reduced
```

Quay ít nhất ba kiểu: chân dung thay chân dung, tranh thay tranh, tranh thay chân dung. Mở `report.json`, các `frame-*.png` và `filmstrip.png`:

- Các "start-jump" do chính cú cuộn Space gây ra (chữ dời 700px) là thao tác của người dùng, không phải lỗi.
- Mỗi cặp lớp thay nhau phải có tổng độ mờ trong khoảng 0,95–1,05 ở mọi khung giữa. Tụt dưới 0,95 là sân khấu chớp nhạt: thời lượng vào và ra lệch nhau.
- Bản giảm chuyển động: không có transform chạy, chỉ hoà mờ.

Rồi rà bằng agent `impeccable-motion-reviewer`. Nếu máy chưa cài agent đó thì tự rà theo `reference/degraded/motion-reviewer.md` của skill impeccable, và ghi rõ là đã rà thay khi báo.

## Mốc đo Kim Dung (25/12/2026, 390×844, CPU chậm 4 lần)

| | Mô hình cũ | Mô hình mới |
|---|---|---|
| Vị trí dừng còn trạng thái dở | 25/60 | 0/60 |
| Quãng cuộn chữ bị ghim | 39% | 0% |
| Quãng cuộn chữ đi theo tay | 30% | 93% |
| Quãng cuộn không có chữ | 31% | 7% |
| Khung trên 20ms khi vuốt nhanh | có, lẻ tẻ 33ms | 0 (lớn nhất 16,8ms) |
| Ghi DOM mỗi khung khi vuốt | 18–22 | 1,6–3,4 |
| Chân dung rõ trọn sau cú vuốt vào phòng | 0–0,33s | 0,97–1s |
| Cuộn chậm lên qua khoảng trống: độ rõ cao nhất | 0,26 (bản sửa đầu) | 1 |
| Tới từ chương dưới: chân dung rõ trọn | 0 (bản sửa đầu) | 1s |
| Khung dài | 0 | 0 |
| Chiều dài trang | 65,8 màn | 55,8 màn |
