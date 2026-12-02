# Caption và Format

## Cách áp dụng

- Dùng keyword đúng cách viết trong bảng và áp dụng Memo theo nguồn của edition.
- Caption theo ký hiệu ấn bản; đơn vị phát hành trong Memo là gợi ý.
- Không suy mã S từ `print_run`; chỉ dùng mã S khi nguồn hoặc người dùng xác nhận. Sách Tết Đông A 2019–2024 in 100–500 bản vẫn là `Ấn Bản Giới Hạn` (người dùng xác nhận 30/11/2026).
- Ghi mốc kỷ niệm xuất bản trong `detail`.
- Format ưu tiên vật liệu cụ thể. Quy cách phụ ghi trong `detail`.
- Format chưa rõ hoặc cần keyword mới thì hỏi người dùng; keyword đã chốt bổ sung tại đây.
- Không dùng `vocab` để chọn keyword; không thêm whitelist vào form/API.

Thống kê từ `data/book/*.json` ngày 30/11/2026 ghi nhận **343 tựa / 555 phiên bản**, 269 Caption trống và không có Format trống. `Editions` là số phiên bản đang lưu từng nhãn.

## Caption

| Caption | Editions | Memo |
| --- | ---: | --- |
| Bản Chữ A | 33 | Độc bản ký hiệu A của Đông A. |
| Bản Chữ Ô | 2 | Độc bản ký hiệu Ô của Đông A. |
| Bản Tri Ân | 1 | Số đỏ Đông A tặng bạn đọc đổi S100 Thiên hoàng Minh Trị. |
| S100 | 48 | Thường dùng cho Đông A |
| S200 | 0 | Thường dùng cho Đông A |
| S365 | 15 | Thường dùng cho Đông A |
| S500 | 34 | Thường dùng cho Đông A |
| S895 | 6 | Dùng chung cho các bản từng ghi S896; giữ số lượng in thực tế trong `print_run` và `detail`. Thương nhớ mười hai, Bỉ vỏ: 896 bản, gồm 6 bản tặng và 890 bản phát hành. |
| S1200 | 5 | Thường dùng cho Đông A |
| S111 | 2 | — |
| S300 | 1 | — |
| S555 | 1 | — |
| S1000 | 1 | — |
| N333 | 1 | Thường dùng cho Nhã Nam |
| H100 | 0 | Thường dùng cho Đông Tây |
| H200 | 0 | Thường dùng cho Đông Tây |
| H365 | 7 | Thường dùng cho Đông Tây |
| H666 | 4 | Thường dùng cho Đông Tây |
| H999 | 1 | Thường dùng cho Đông Tây |
| Z555 | 0 | `Z` nghĩa là Zalo Group. |
| Ấn Bản Giới Hạn | 108 | Bản giới hạn được nguồn hoặc người dùng xác nhận, có thể không có mã S. Số lượng in chưa rõ: `print_run: null`. |
| Ấn Bản Đặt Trước | 2 | Số lượng ấn bản được chốt theo đăng ký đặt trước của bạn đọc. Giữ số lượng thực tế trong `print_run` và `detail`. |
| Bìa Vẽ Tay Bởi Châu Châu Book | 14 | Chỉ dùng cho Chauchaubook |

## Format

`format` là mảng chuỗi, gồm hình thức bìa và vật liệu. Nhãn vật liệu có tiền tố `Bìa`, thống nhất với nhãn hình thức. Form nhập các nhãn cách nhau bằng `;` và lưu mảng; dữ liệu chuỗi cũ vẫn đọc được. Sửa Format giữ ID edition hiện có.

- Chọn nhãn vật liệu cụ thể nhất theo nguồn; dùng `Bìa da thật` / `Bìa da nhân tạo` khi chưa rõ loại da.
- Edition nhiều vật liệu dùng các nhãn không trùng; vật liệu từng bản, phụ kiện và quy cách phụ ghi trong `detail`.
- Với bộ có sách chính và quyển chú giải kèm theo, Format theo bìa sách chính; bìa quyển chú giải ghi trong `detail`.
- Italy/Italia → `Ý`; Anh quốc/Vương quốc Anh → `Anh`. Chỉ thêm xuất xứ khi nguồn ghi rõ.
- Microfiber/Microfiter → `Bìa da microfiber`; Heritage Library Buckram → `Bìa buckram`.
- Sách có lựa chọn thay bìa khi bảo dưỡng: ghi vật liệu gốc và các vật liệu được xác nhận vào Format; nêu rõ lựa chọn, chi phí và thời gian dự kiến trong `detail`, không coi việc thay bìa là đã hoàn tất.
- Khi bổ sung thông báo bảo dưỡng vào `detail`, đối chiếu và cập nhật `format` của cùng edition theo cả vật liệu gốc lẫn các lựa chọn thay bìa đã có căn cứ.

**Editions** là số phiên bản có nhãn; edition nhiều vật liệu có thể xuất hiện ở nhiều dòng.

| Format | Editions | Memo |
| --- | ---: | --- |
| Bìa cứng | 159 | — |
| Bìa mềm | 154 | — |
| Bìa cứng áo ôm | 33 | Nguồn ghi "Bìa cứng, có áo" / "có bìa áo" cũng dùng nhãn này. |
| Bìa mềm áo ôm | 3 | Nguồn ghi "Bìa mềm, có áo" / "có bìa áo" cũng dùng nhãn này. |
| Boxset | 2 | — |
| Boxset, bìa cứng | 8 | — |
| Boxset, bìa mềm | 2 | — |
| Bìa vải | 22 | Chưa rõ loại vải. |
| Bìa buckram | 26 | Gồm Heritage Library Buckram. |
| Chauchaubook | 14 | — |
| Bìa da thật | 1 | Dùng khi chưa rõ loại da. |
| Bìa da bò | 24 | Chưa rõ xuất xứ hoặc dòng da. |
| Bìa da bò Ý | 25 | — |
| Bìa da bò Mỹ | 1 | — |
| Bìa da bò Vachetta | 1 | — |
| Bìa da dê | 2 | Chưa rõ xuất xứ. |
| Bìa da dê Pháp | 30 | — |
| Bìa da dê Anh | 10 | — |
| Bìa da bê Ý | 1 | — |
| Bìa da nhân tạo | 2 | Dùng khi chưa rõ loại da. |
| Bìa da PU | 20 | Gồm 17 edition Đông A và 3 Nhã Nam |
| Bìa da microfiber | 22 | Gồm 22 edition Đông A |
| Bìa bonded leather | 18 | — |
| Bìa Si BN-Baladek Masanti | 2 | — |
| Bìa giấy mỹ thuật | 1 | — |
| Bìa giấy Kraft | 0 | — |
| Bìa giấy thủy ấn | 2 | Kết hợp với da ở bìa nửa da. |
| Bìa giấy phủ vân da | 7 | Vinyl faux leather paper. |
| Bìa sơn mài | 3 | — |

Ví dụ Grimm S100:

```json
{
  "caption": "S100",
  "format": ["Bìa da bò Ý", "Bìa da microfiber"],
  "detail": "- V20: bìa bọc da bò Ý.\n- S80: bìa bọc da microfiber."
}
```

### Cần bổ sung dữ liệu

- **Ghi chép từ Nhà chết bản da:** cần xác định loại da nhập từ Ý.
- **Đảo Mộng Mơ S100:** cần xác định loại da nhân tạo.
- **Nghìn Lẻ Một Đêm, Người Kép Già, Số Đỏ bản PU:** cần bổ sung hoặc xác định đúng edition.

