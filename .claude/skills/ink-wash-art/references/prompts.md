# Prompt đã chốt

Prompt luôn viết tiếng Anh. Một prompt = **khối phong cách** của loại tranh + (với tranh nền) **khối bố cục** theo khung + **câu tả** riêng. Khối phong cách và bố cục dưới đây chép đúng từng chữ; muốn đổi thì đổi ở đây và ghi lý do, rồi vẽ lại cả loạt cho đồng bộ.

## 1. Tranh nền cảnh (bg)

Cảnh toàn khung, nằm dưới chữ. Có hai khung: `l` ngang cho máy tính, `p` dọc cho điện thoại.

Khối phong cách:

```
Traditional Chinese ink wash painting (shuimo), Song and Yuan dynasty literati landscape style, painted on warm aged xuan rice paper. Expressive wet and dry brush strokes, layered grey ink washes from deep black to very pale, ink bleeding softly into the paper, generous empty paper space, soft drifting mist. Mostly black ink with only faint pale ochre and indigo tints. No text, no calligraphy, no inscription, no seal stamp, no border, no frame, no scroll mount; the painting fills the whole picture edge to edge.
```

Khối bố cục `l` (vẽ 1344×864, xuất 1800×1160):

```
Wide horizontal handscroll composition. The whole left half and the upper part of the picture are almost empty pale paper with faint mist. The main subject sits in the lower right part of the picture.
```

Khối bố cục `p` (vẽ 704×1488, xuất 900×1900):

```
Tall vertical hanging scroll composition. The upper half of the picture is almost empty pale paper with faint mist. The main subject sits in the lower half of the picture.
```

Câu tả mẫu (Thần điêu): `On a rocky seaside cliff above crashing waves, a solitary one-armed swordsman in a dark robe, the empty sleeve flying in the wind, stands beside a huge ugly condor bird taller than a man…`

## 2. Lớp cận cảnh (fg)

Dải thấp ở hai góc dưới, trôi nhanh hơn nền khi cuộn (parallax). Vẽ trên giấy trắng rồi tách thành lớp trong suốt. Vẽ 1536×512 (`l`) và 1024×512 (`p`).

```
A long low horizontal strip of Chinese ink wash painting on plain pure white paper. Elements appear only at the far left end and the far right end of the strip, hugging the bottom edge; the whole middle and the upper part stay completely blank white paper with no wash, no mist, no texture. Bold black and grey ink brush strokes. No text, no seal stamp, no border.
```

Câu tả chỉ một loại vật nhỏ: `Short young bamboo shoots and tufts of grass growing up from the ground, rooted on the bottom edge.` Không đặt đá lớn hay người ở lớp này.

## 3. Binh khí, vật phẩm (object)

Một vật đứng thẳng giữa giấy trắng, tách nền thành trong suốt. Vẽ 576×1152, xuất 480×960.

Binh khí dài:

```
Traditional Chinese ink wash painting of a single weapon on plain pure white paper, standing perfectly upright and vertical in the center, tip pointing straight up, filling the full height of the picture. Everything else is blank white paper with no wash, no background, no other objects. Confident black and grey ink brush strokes with a light color wash only where described. No text, no seal stamp, no border, no hand holding it.
```

Vật không phải binh khí, hoặc binh khí mà mô hình cứ vẽ nhầm thành giáo (lệnh bài, trọng kiếm mũi tròn, sách, bình thuốc, áo giáp):

```
Traditional Chinese ink wash painting of one object on plain pure white paper, standing upright in the center and filling most of the height of the picture. Everything else is blank white paper with no wash, no background, no other objects. Confident black and grey ink brush strokes with a light color wash only where described. No text, no seal stamp, no border, no hand holding it.
```

Vật thấp, rộng (cầm, đỉnh đồng, hộp) thì vẽ khung vuông 1024×1024 với khối thứ hai, bỏ chữ "upright".

## 4. Chân dung nhân vật (portrait)

Một người đứng cả thân, trên giấy trắng, tách nền thành trong suốt để đặt lên trang, ghép với người khác thành sơ đồ quan hệ. Vẽ 768×1024 (3:4), xuất 600×800.

```
Traditional Chinese ink wash figure painting (xieyi figure painting) in the manner of Liang Kai and Ren Bonian, on plain pure white xuan paper. One single figure, three-quarter length from the knees up, centered. The face and hands are drawn with fine confident ink lines and a very light warm flesh wash; the robe is painted with a few bold wet and dry brush strokes in black and grey ink, the strokes fade out into the paper toward the bottom. Everything else is blank white paper: no background, no ground, no mist, no other figures. No text, no calligraphy, no seal stamp, no border.
```

Thử ngày 24/12/2026 (Kiều Phong, Hoàng Dung, Dương Quá, Tiểu Long Nữ; ảnh ở `.cache/kim-dung-ink/trial-20261224/`, bảng `sheet.jpg`):

- Mô hình vẽ **cả thân, đứng**, dù prompt ghi "from the knees up". Lấy dạng cả thân đứng làm chuẩn, để mọi chân dung cùng tỷ lệ khi xếp cạnh nhau.
- Mặt, tay, áo đạt ngay ở seed đầu với Hoàng Dung, Tiểu Long Nữ, Kiều Phong. Nền là giấy ngà sạch, tách nền được.
- **Không vẽ được người cụt tay:** 5 seed Dương Quá đều đủ hai tay. Sửa sau khi vẽ (mục "Sửa sau khi vẽ" bên dưới): xoá bàn tay trên nền giấy, tay áo sẽ buông rỗng.
- Kiếm đeo lưng hay ra kiểu katana Nhật. Ghi rõ `Chinese jian sword` hoặc bỏ kiếm khỏi chân dung, đặt hình binh khí riêng bên cạnh trên trang.
- Chân dung có áo trắng thì phần áo trùng màu giấy sẽ thành trong suốt khi tách nền. Đã sửa ngày 25/12 (xem dưới); vẫn nên đặt chân dung lên nền giấy, vì mép ngoài của áo trắng còn dính một dải giấy mỏng vài px.

Vẽ bộ 18 chân dung ngày 25/12/2026 (`scenes.json` mục `portraits`, ảnh thô `.cache/kim-dung-ink/portrait-<id>-v-s<seed>.png`, bảng `portrait-sheet.jpg`):

- Lệnh: `generate.py --portraits [id ...] --seeds 11 12 13`, rồi `compose.py --portraits [id ...] --portrait-sheet <file>` (chỉ ráp chân dung, không đụng tranh nền và binh khí). Mỗi tấm 30 giây; 3 seed mỗi người là đủ, phần lớn đạt ngay seed đầu.
- Cả bộ ra cùng một dáng: đứng cả thân, chân chạm gần mép dưới, đầu cách mép trên khoảng 1/10. Trẻ con tự ra nhỏ hơn, đúng ý.
- Vẽ nhân vật theo hình ảnh người đọc đã quen (Dương Quá cụt tay cầm trọng kiếm, Khang Hy mặc long bào), kể cả khi hình ảnh đó ở cuối truyện; không vẽ theo lúc nhân vật mới ra mắt.
- Áo ngắn (`short robe`) ra quần cộc, chân trần, trông như đồ hè Nhật. Ghi rõ `long Chinese robe with a sash over trousers and cloth shoes`.
- Cậu bé gầy, da tái, tóc buộc đơn sơ rất dễ ra con gái (má hồng, tóc hai bím). Ghi `clearly a boy`, `short black hair tied in a small topknot`, `no blush`.
- Kiếm vàng hình rắn: tả "lưỡi uốn như rắn" thì mô hình ra katana vàng cong. Tả từng phần (lưỡi là thân rắn, mũi là đầu rắn, chuôi là đuôi cuộn) và `holding upright in front of him` thì ra kiếm thẳng có rắn vàng quấn thân, chuôi đầu rắn. Vẫn chưa ra lưỡi lượn sóng.
- Đao Trung Hoa: chỉ ghi `Chinese saber (dao)` thì ra kiếm thẳng có chắn tay. Ghi `curved single-edged Chinese broadsaber (dao) with a wide blade that curves back and broadens near the tip ... a red cord ring at the pommel` thì ra đao bản to dần về mũi, có tua đỏ. Giữ nguyên seed thì mặt, áo, dáng gần như không đổi, chỉ đổi binh khí.
- Mô hình hay bỏ "sheathed" (vẫn rút kiếm ra cầm) và "upright" (cầm mũi chúi xuống). Không ảnh hưởng bộ tranh, không cần sửa.
- Một màu nhạt (`pale indigo`, `pale yellow wash`) thường ra màu đậm, phủ kín áo (Đoàn Dự áo xanh, Khang Hy áo vàng). Chấp nhận được; muốn nhạt hơn thì thêm `almost monochrome`.
- Tách nền áo trắng: `compose.py` (`figure_to_alpha`) chỉ làm trong suốt phần giấy nối ra mép tranh. Giấy bị nét mực bao kín (áo trắng, khe giữa cung và dây) vẫn đục và được đổi về đúng màu giấy trang `#f3eee3`, nên đặt lên giấy thì liền, đặt lên nền xám vẫn thấy áo trắng. Nét mực có khe hở dưới 20 px vẫn tính là kín.
- Tuổi: `girl about fifteen` hay ra bé 5–10 tuổi, chân trần. Muốn thiếu nữ thì ghi `young woman about sixteen, tall with adult proportions` và áo dài chấm giày. Ngược lại, muốn trẻ con thật (Thiên Sơn Đồng Lão) thì ghi `tiny girl about six years old in body`.
- Vật phẳng màu đen cầm trên lòng bàn tay ra giống điện thoại. Lệnh bài phải treo trên dây đỏ, dày, mép gỉ, có lỗ.
- Nạng (`crutches`) ra nạng nhôm hiện đại có đầu cao su. Ghi `two long plain black iron rods ... like old walking staffs` và áo dài chấm đất che chân.
- Nhà Thanh: chỉ ghi `Qing dynasty` thì vẫn ra áo giao lĩnh, khăn chít đầu thời Minh. Phải tả từng dấu hiệu: `front half of his head shaved bald`, `long black braided queue`, `small round black melon skullcap with a red knot`, `Manchu jacket with a round collar and cloth knot buttons`. Long bào (`imperial court robe ... dragons`) ra tỉ mỉ, màu đậm hơn cả bộ.
- Chắn tay tròn trên kiếm, đao, cộng dép tông hay áo quấn, là ra dáng samurai. Ghi `small plain crossguard bar`, `red tassel`, `cloth shoes`, `Chinese peasant jacket with cloth frog buttons`.
- Người cụt tay (Dương Quá seed 41): mô hình luôn đặt kiếm vào tay phải. Xoá bàn tay rảnh (`erase`) rồi lật ngang (`mirror`), kiếm sang tay trái, tay áo phải buông trống. Giá phải trả: vạt áo bắt chéo ngược chiều áo Hán.
- Vẽ lại chỉ một chi tiết (đổi binh khí, thêm vật cầm) thì giữ seed cũ và sửa câu tả: mặt, áo, dáng gần như giữ nguyên. Nhớ chép ảnh thô cũ ra file khác trước khi chạy `--force`.
- Đối chiếu `docs/kim-dung/portrait-looks.md` trước khi vẽ. Mỗi tấm phải ra dáng cao thủ: ghi rõ tư thế (`in a calm ready martial stance`, `standing in a firm wide martial stance`, `holding ... diagonally across her body with both hands, ready to strike`) và kết câu bằng `a martial arts master`. Không ghi thì mô hình vẽ người đứng thõng tay.
- Kiếm gỗ (Trương Vô Kỵ): `wooden practice sword ... no metal` vẫn ra kiếm thép; `stick of pale wood carved like a blade` ra mái chèo, gậy chống. Câu đạt (seed 133): `a light brown wooden tai chi practice sword raised diagonally in front of him, the whole sword made of plain wood with wood grain, a long straight narrow wooden blade`. Chắn tay vẫn hơi tròn nhưng nhỏ.
- Kiếm khí, chưởng khí (Đoàn Dự Lục mạch thần kiếm): `index and middle fingers pointing ahead, three or four fine straight lines of ink and pale blue sword energy shooting out from his fingertips` ra đúng ở cả ba seed. Mảnh băng Sinh tử phù: `a few thin pale blue slivers of ice floating just above it`; sau khi tách nền mảnh băng nhạt đi một chút, vẫn đọc được.
- Nhà sư trẻ (Hư Trúc) hay bị vẽ ria mép, nếp nhăn trán, trông ngoài bốn mươi. Thêm `a smooth unlined young face with no wrinkles, clean-shaven with no beard and no mustache`. Dấu giới đao (`ordination burn dots`) mô hình gần như bỏ qua.
- Quân cờ vây kẹp giữa ngón (Trần Gia Lạc): `pinching two or three small round black and white Go stones between his fingers` ra được ở seed 12 và 31.

Câu tả chân dung, theo thứ tự: tuổi, giới, dáng người → nét mặt → tóc → y phục, màu duy nhất → vật cầm hoặc đeo → tư thế, thần thái. Ví dụ:

```
A clever beautiful girl about sixteen, bright lively eyes and a playful smile, long black hair falling over her shoulders tied with a golden ribbon, wearing a flowing white robe, holding a slender pale jade green bamboo staff.
```

Dấu hiệu nhận ra phải lấy đúng từ nguồn và đưa vào câu tả: Dương Quá cụt tay **phải**, tay áo phải trống; Kiều Phong mặt chữ điền, dáng khôi vĩ, có bầu rượu; Tiểu Long Nữ áo trắng; Hoàng Dung áo trắng, dải buộc tóc vàng, gậy trúc xanh (sau khi làm bang chủ Cái Bang).

Một nhân vật có nhiều giai đoạn (Hoàng Dung giả ăn mày, Hoàng Dung làm mẹ ở Thần điêu) thì mỗi giai đoạn một chân dung, id `<người>-<giai đoạn>`.

## 5. Tranh minh hoạ phân đoạn (panel)

Một khoảnh khắc trong truyện, kể bằng hình, đặt giữa trang như một tờ album, mép tranh tan vào giấy. Vẽ 1248×832 (3:2), xuất 1200×800; dùng chung cho máy tính và điện thoại.

```
Traditional Chinese ink wash painting (shuimo) on warm aged xuan rice paper, an album leaf illustration of one dramatic moment. Expressive wet and dry brush strokes, layered grey ink washes, ink bleeding softly into the paper, soft mist. The scene sits in the middle and its edges dissolve gradually into blank paper on all four sides, like a vignette with no hard edge. Mostly black ink with only one faint color accent where described. No text, no calligraphy, no seal stamp, no border, no frame.
```

Câu tả panel: một hành động, tối đa ba người, nhìn từ xa vừa đủ thấy cảnh; nêu hướng ánh nhìn hoặc chuyển động để mắt người xem đi theo.

Thử ngày 24/12/2026 (Xạ điêu: bắn điêu, Đào Hoa đảo): bố cục, nét, không khí đạt ngay. Nhưng:

- Mô hình **không làm mép tan vào giấy**; tranh luôn phủ kín khung. Mép tan làm ở bước ráp: nhân một mặt nạ mờ dần ở bốn cạnh, có nhiễu cho mép rách như giấy (đã thử, trông như tờ album đặt trên trang). Câu "vignette" trong prompt vẫn giữ để mô hình để trống quanh mép.
- Màu đậm hơn tranh nền (ngựa nâu, cỏ xanh). Muốn gần tranh nền hơn thì thêm `almost monochrome, colors very faint`.
- Người trong panel nhỏ, nhận ra bằng dấu hiệu (áo trắng, dải vàng); không dựa vào mặt.

## Lỗi đã gặp và cách sửa

| Lỗi | Cách sửa |
|---|---|
| Thiếu chủ thể (vượn trắng, tuyết, chim) | Đưa chủ thể lên đầu câu tả, tả hình dạng cụ thể ("a white gibbon ape with long arms and a monkey face"), đổi seed |
| Ra kiểu nét mảnh tỉ mỉ, tô màu kín (gongbi) | Thêm đầu câu tả: `Loose expressive ink wash sketch, not fine-line painting.` |
| Tuyết không ra | Tả tuyết là chủ thể: `everything is covered in thick white snow, heavy snowfall` |
| Lớp cận cảnh ra tảng đá to giữa khung | Giữ khối fg, câu tả chỉ cây cỏ thấp; câu "only at the far left end and the far right end" là bắt buộc |
| Binh khí lộn ngược | Ghi `"flip": true` trong `scenes.json`, `compose.py` lật lại |
| Lệnh bài, trọng kiếm ra hình giáo, kiếm nhọn | Dùng khối "one object" thay khối "single weapon"; tả hình bằng so sánh đời thường ("like the end of a wooden paddle") |
| Tranh nền có viền giấy mỏng | `compose.py` đã cắt 1% mỗi cạnh |
| Chữ Hán hoặc ấn đỏ tự mọc ra | Giữ đủ câu "No text… no seal stamp"; còn thì đổi seed |
| Mặt hề, mắt trợn (chân dung nam) | Thêm thần thái: `calm steady gaze, dignified`; đổi seed |
| Người cụt tay vẫn ra đủ hai tay | Không sửa được bằng prompt. `erase` bàn tay, cần thì `mirror` (mục dưới) |
| Kiếm ra katana Nhật | Ghi `Chinese jian sword with a straight double-edged blade`; hoặc bỏ kiếm khỏi chân dung |
| Chim điêu ra đại bàng đầu trắng của Mỹ | Tả `dark brown steppe eagles with dark heads, no white head`; điêu trắng của Quách Tĩnh thì `huge white condors` |
| Panel phủ kín khung, không tan mép | Làm mép tan ở bước ráp, không chờ mô hình |

## Sửa sau khi vẽ

Nền giấy trắng cho phép sửa chắc chắn mà không cần vẽ lại: khai báo ở mục của tranh đó, `compose.py` áp lúc ráp, ảnh thô giữ nguyên. Hiện `compose.py` có `flip` (binh khí), và cho chân dung: `erase`, `mirror`, cách tách nền giữ áo trắng (`figure_to_alpha`), ngày 25/12. Mép tan của panel đã thử bằng script tạm ngày 24/12, sẽ đưa vào `compose.py` ở giai đoạn 0 (docs/kim-dung/plan.md).

- `erase`: danh sách `{"box": [x0, y0, x1, y1], "kind": "skin" | "ink" | "all"}` (toạ độ trên ảnh thô, trước khi lật) ở mục chân dung trong `scenes.json`. `skin` cho tay, mặt; `ink` cho nét mực; `all` xoá hết trong hộp. Ví dụ Dương Quá seed 41: `skin` hộp `[490, 522, 548, 612]` và `all` hộp `[503, 528, 541, 606]`. Điểm thuộc loại đó trong hộp, nở thêm vài px để ăn cả viền nét, được thay bằng màu giấy, mép làm mờ 2 px. Ngưỡng `skin`: đỏ trừ lam > 16, sáng > 95.
- `flip`: lật dọc (binh khí vẽ ngược).
- `mirror`: lật ngang chân dung, làm sau `erase`.
- Sau khi sửa phải mở ảnh xem lại; còn vệt da hay vệt mực thì nới ngưỡng, không vẽ đè bằng tay.
