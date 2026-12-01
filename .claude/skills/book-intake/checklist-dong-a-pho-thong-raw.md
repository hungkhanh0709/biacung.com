# Checklist sách Đông A (phổ thông) — raw

Danh sách thô từ sachdonga.vn, làm hàng đợi đầu vào cho `/book-queue`. Mỗi tựa nhập xong được chuyển sang [checklist sạch](checklist-dong-a-pho-thong.md) và xóa khỏi file này; STT giữ nguyên để tham chiếu.

## Quy ước

- **Phát hành** lấy `pub_date` theo `DD/MM/YYYY`; nguồn chỉ rõ tháng thì ghi `MM/YYYY`, chỉ rõ năm thì ghi `YYYY`. Ghi `Sắp phát hành` nếu `is_upcoming: true` (web ghi “ĐẶT TRƯỚC”), chưa rõ thì ghi `-`.
- **Giá** tạm lấy giá bìa trên web (`compare_at_price`, không có thì lấy giá bán); khi nhập hồ sơ thì chép nguyên `cover_price`. Chưa có giá thì ghi `-`.
- **Hình** để trống khi có `gellery_imgs`, ghi `-` khi chưa có gallery của đúng ấn bản.
- **Memo** chỉ ghi điểm cần đối chiếu, như ấn bản chưa có trong hồ sơ, ngày/giá cũ hoặc nguồn mâu thuẫn.
- **created_at / updated_at / published_at** lấy từ `products.json` của sachdonga.vn (giờ VN, `DD/MM/YYYY`) ngày 01/12/2026: ngày tạo, sửa gần nhất và đăng sản phẩm trên web. Từ 01/12/2026, workflow `/book-queue` lưu `published_at` (giờ VN) làm `pub_date` theo yêu cầu người dùng; bản đặt trước không lấy ngày. Chia hai bảng theo việc `created_at` và `published_at` có cùng tháng/năm hay không; mỗi bảng xếp theo `published_at` giảm dần.

## Danh sách đối chiếu

### created_at và published_at cùng tháng/năm (122 tựa lúc tách)

| STT | Sách | Phát hành | Giá | Hình | Memo | created_at | updated_at | published_at |
| --- | --- | --- | ---: | :---: | --- | --- | --- | --- |
| 44 | [Kho tàng truyện cổ tích Việt Nam](https://sachdonga.vn/products/kho-tang-truyen-co-tich-viet-nam-2-quyen) | - | 1tr200k | - |  | 09/04/2025 | 13/11/2026 | 09/04/2025 |
| 47 | [BỐ GIÀ - ẤN BẢN KỶ NIỆM 55 NĂM XUẤT BẢN LẦN ĐẦU](https://sachdonga.vn/products/bo-gia-55-nam) | - | 200k | - |  | 01/10/2024 | 27/11/2026 | 07/10/2024 |
| 50 | [BÁCH KHOA TOÀN THƯ BIỂU TƯỢNG VÀ HOA VĂN MẬT TẠNG](https://sachdonga.vn/products/bach-khoa-toan-thu-bieu-tuong-va-hoa-van-mat-tang) | - | 690k | - |  | 04/07/2024 | 29/10/2026 | 04/07/2024 |
| 70 | [Kho tàng truyện cổ tích Việt Nam](https://sachdonga.vn/products/kho-tang-truyen-co-tich-viet-nam) | - | 680k | - |  | 14/07/2023 | 29/10/2026 | 19/07/2023 |
| 76 | [100 Truyện Đặc Sắc Đó Đây](https://sachdonga.vn/products/100-truyen-dac-sac-do-day) | - | 220k | - |  | 09/06/2023 | 30/11/2026 | 09/06/2023 |
| 77 | [Du ký Phan Quang - Tiếc nuối hoa hồng](https://sachdonga.vn/products/du-ky-phan-quang-tiec-nuoi-hoa-hong) | - | 450k | - |  | 09/06/2023 | 18/11/2026 | 09/06/2023 |
| 78 | [Tổng thống K. thứ tư](https://sachdonga.vn/products/tong-thong-k-thu-tu) | - | 200k | - |  | 09/06/2023 | 29/10/2026 | 09/06/2023 |
| 79 | [Đấu trường u ám](https://sachdonga.vn/products/dau-truong-u-am) | - | 150k | - |  | 09/06/2023 | 29/10/2026 | 09/06/2023 |
| 80 | [Đất tiền đất bạc](https://sachdonga.vn/products/dat-tien-dat-bac) | - | 150k | - |  | 09/06/2023 | 29/10/2026 | 09/06/2023 |
| 81 | [Dại thì chết](https://sachdonga.vn/products/dai-thi-chet) | - | 250k | - |  | 09/06/2023 | 29/10/2026 | 09/06/2023 |
| 83 | [The Usbone - Bách khoa lịch sử thế giới (Encyclopedia of world history)](https://sachdonga.vn/products/bach-khoa-lich-su-the-gioi-1) | - | 550k | - |  | 09/06/2023 | 01/12/2026 | 09/06/2023 |
| 84 | [Bá tước Monte-Cristo](https://sachdonga.vn/products/ba-tuoc-monte-cristo-tron-bo-3-tap) | - | 590k | - |  | 09/06/2023 | 29/10/2026 | 09/06/2023 |
| 85 | [Ba người lính ngự lâm](https://sachdonga.vn/products/ba-nguoi-linh-ngu-lam) | - | 250k | - |  | 09/06/2023 | 09/11/2026 | 09/06/2023 |
| 124 | [Quả dưa đỏ](https://sachdonga.vn/products/qua-dua-do) | - | 390k | - |  | 21/12/2022 | 30/11/2026 | 21/12/2022 |
| 125 | [Tây du ký](https://sachdonga.vn/products/tay-du-ky) | - | 650k | - |  | 06/12/2022 | 29/10/2026 | 06/12/2022 |
| 126 | [Hiệp sĩ Thánh chiến](https://sachdonga.vn/products/hiep-si-thanh-chien) | - | 450k | - |  | 22/09/2022 | 28/11/2026 | 22/09/2022 |
| 127 | [Lịch sử Khoa học - Bách khoa thư các khám phá thay đổi thế giới](https://sachdonga.vn/products/lich-su-khoa-hoc-bach-khoa-thu-cac-kham-pha-thay-doi-the-gioi) | - | 620k | - |  | 13/09/2022 | 01/12/2026 | 13/09/2022 |
| 128 | [Đại Việt Sử Ký Toàn Thư](https://sachdonga.vn/products/dai-viet-su-ky-toan-thu) | - | 2tr500k | - |  | 08/08/2022 | 29/10/2026 | 09/08/2022 |
| 130 | [Ông già và biển cả](https://sachdonga.vn/products/ong-gia-va-bien-ca) | - | 200k | - |  | 13/07/2022 | 29/10/2026 | 27/07/2022 |
| 134 | [Con Bim trắng tai đen](https://sachdonga.vn/products/con-bim-trang-tai-den-an-ban-moi) | - | 320k | - |  | 13/07/2022 | 30/11/2026 | 21/07/2022 |
| 135 | [Gatsby vĩ đại](https://sachdonga.vn/products/gatsby-vi-dai) | - | 280k | - |  | 01/07/2022 | 29/10/2026 | 18/07/2022 |
| 140 | [Nhà văn: Cuộc đời và tác phẩm](https://sachdonga.vn/products/nha-van-cuoc-doi-va-tac-pham) | - | 750k | - |  | 11/05/2022 | 09/11/2026 | 20/05/2022 |
| 141 | [Hoàng tử bé (Song ngữ Việt - Pháp)](https://sachdonga.vn/products/hoang-tu-be-song-ngu) | - | 260k | - |  | 13/04/2022 | 29/10/2026 | 22/04/2022 |
| 142 | [Phía Tây không có gì lạ](https://sachdonga.vn/products/phia-tay-khong-co-gi-la-1) | - | 100k | - |  | 18/04/2022 | 26/11/2026 | 18/04/2022 |
| 147 | [Ngụ ngôn La Fontaine](https://sachdonga.vn/products/ngu-ngon-la-fontaine) | - | 1tr100k | - |  | 24/12/2021 | 29/10/2026 | 28/12/2021 |
| 150 | [Bỉ vỏ](https://sachdonga.vn/products/bi-vo-2) | - | 320k | - |  | 10/12/2021 | 29/10/2026 | 07/12/2021 |
| 172 | [Truyện cổ Grimm](https://sachdonga.vn/products/truyen-co-grimm-voi-184-minh-hoa) | - | 990k | - |  | 09/03/2021 | 01/12/2026 | 09/03/2021 |
| 174 | [Những nhà lãnh đạo thay đổi lịch sử](https://sachdonga.vn/products/nhung-nha-lanh-dao-thay-doi-lich-su) | - | 390k | - |  | 15/01/2021 | 30/11/2026 | 15/01/2021 |
| 175 | [Những nhà khoa học thay đổi lịch sử](https://sachdonga.vn/products/nhung-nha-khoa-hoc-thay-doi-lich-su) | - | 390k | - |  | 06/01/2021 | 30/11/2026 | 06/01/2021 |
| 178 | [Những Cậu Con Trai Phố Pál](https://sachdonga.vn/products/nhung-cau-con-trai-pho-pal) | - | 215k | - |  | 31/08/2020 | 29/10/2026 | 31/08/2020 |
| 183 | [Heidi](https://sachdonga.vn/products/heidi) | - | 280k | - |  | 03/06/2020 | 29/10/2026 | 03/06/2020 |
| 186 | [Một chiến dịch ở Bắc Kỳ](https://sachdonga.vn/products/mot-chien-dich-o-bac-ky-an-ban-cao-cap) | - | 600k | - |  | 05/05/2020 | 29/10/2026 | 05/05/2020 |
| 187 | [Quo vadis](https://sachdonga.vn/products/quo-vadis-bia-cung) | - | 350k | - |  | 24/03/2020 | 29/10/2026 | 30/03/2020 |
| 188 | [Những Cuốn Sách Thay Đổi Lịch Sử](https://sachdonga.vn/products/nhung-cuon-sach-thay-doi-lich-su) | - | 390k | - |  | 10/02/2020 | 27/11/2026 | 10/02/2020 |
| 189 | [Khát vọng sống](https://sachdonga.vn/products/khat-vong-song-bia-cung) | - | 268k | - |  | 05/02/2020 | 29/10/2026 | 05/02/2020 |
| 193 | [Những người phụ nữ thay đổi thế giới](https://sachdonga.vn/products/nhung-nguoi-phu-nu-thay-doi-the-gioi) | - | 200k | - |  | 09/01/2020 | 29/10/2026 | 09/01/2020 |
| 194 | [Robinson Crusoe](https://sachdonga.vn/products/robinson-crusoe-sach-bia-cung) | - | 260k | - |  | 07/01/2020 | 29/10/2026 | 07/01/2020 |
| 196 | [Vụ án viên nhộng xanh](https://sachdonga.vn/products/vu-an-vien-nhong-xanh) | - | 100k | - |  | 24/10/2019 | 29/10/2026 | 24/10/2019 |
| 197 | [Chiếc bản lề cong](https://sachdonga.vn/products/chiec-ban-le-cong) | - | 90k | - |  | 24/10/2019 | 29/10/2026 | 24/10/2019 |
| 198 | [Người rỗng](https://sachdonga.vn/products/nguoi-rong) | - | 100k | - |  | 24/10/2019 | 29/10/2026 | 24/10/2019 |
| 199 | [Hoàng tử bé](https://sachdonga.vn/products/hoang-tu-be-bia-mem) | - | 98k | - |  | 22/10/2019 | 01/12/2026 | 22/10/2019 |
| 200 | [Những ngôi sao Eger](https://sachdonga.vn/products/nhung-ngoi-sao-eger-bia-cung) | - | 260k | - |  | 07/06/2019 | 29/10/2026 | 12/06/2019 |
| 201 | [Kiêu hãnh và định kiến](https://sachdonga.vn/products/kieu-hanh-va-dinh-kien-bia-cung) | - | 200k | - |  | 11/06/2019 | 29/10/2026 | 11/06/2019 |
| 202 | [Những ngôi sao Eger](https://sachdonga.vn/products/nhung-ngoi-sao-eger-bia-mem) | - | 200k | - |  | 28/05/2019 | 29/10/2026 | 28/05/2019 |
| 204 | [Thủy Hử](https://sachdonga.vn/products/thuy-hu-tron-bo-2-tap) | - | 320k | - |  | 09/04/2019 | 29/10/2026 | 09/04/2019 |
| 207 | [Không gia đình](https://sachdonga.vn/products/khong-gia-dinh-bia-cung) | - | 200k | - |  | 23/01/2019 | 29/10/2026 | 23/01/2019 |
| 208 | [Tăng cường trí lực](https://sachdonga.vn/products/tang-cuong-tri-luc) | - | 120k | - |  | 24/11/2018 | 29/10/2026 | 24/11/2018 |
| 210 | [Túp lều bác Tom](https://sachdonga.vn/products/dong-a-classic-tup-leu-bac-tom) | - | 86k | - |  | 13/11/2018 | 29/10/2026 | 13/11/2018 |
| 211 | [Sự tích các loài vật](https://sachdonga.vn/products/dong-a-clasic-su-tich-cac-loai-vat) | - | 36k | - |  | 13/11/2018 | 29/10/2026 | 13/11/2018 |
| 214 | [Lịch sử tự nhiên - Bách khoa thư bằng hình về vạn vật trên trái đất](https://sachdonga.vn/products/lich-su-tu-nhien) | - | 690k | - |  | 06/11/2018 | 29/10/2026 | 06/11/2018 |
| 215 | [Lịch sử thế giới: Chân dung nhân loại theo dòng sự kiện](https://sachdonga.vn/products/lich-su-the-gioi-chan-dung-nhan-loai-theo-dong-su-kien) | - | 590k | - |  | 05/11/2018 | 29/10/2026 | 05/11/2018 |
| 216 | [Arsène Lupin – Quý ông kẻ trộm](https://sachdonga.vn/products/arsene-lupin-quy-ong-ke-trom) | - | 95k | - |  | 05/11/2018 | 29/10/2026 | 05/11/2018 |
| 217 | [Arsène Lupin đối đầu Herlock Sholmès](https://sachdonga.vn/products/arsene-lupin-doi-dau-herlock-sholmes) | - | 100k | - |  | 05/11/2018 | 29/10/2026 | 05/11/2018 |
| 218 | [Nhật ký Anne Frank](https://sachdonga.vn/products/nhat-ky-anne-frank) | - | 100k | - |  | 26/10/2018 | 29/10/2026 | 26/10/2018 |
| 220 | [Vòng quanh thế giới trong 80 ngày](https://sachdonga.vn/products/vong-quanh-the-gioi-trong-80-ngay) | - | 80k | - |  | 22/10/2018 | 29/10/2026 | 22/10/2018 |
| 221 | [Trà hoa nữ](https://sachdonga.vn/products/tra-hoa-nu) | - | 100k | - |  | 22/10/2018 | 01/12/2026 | 22/10/2018 |
| 222 | [Tom Sawyer trên khinh khí cầu & Tom Sawyer làm thám tử](https://sachdonga.vn/products/tom-sawyer-tren-khinh-khi-cau-tom-sawyer-lam-tham-tu) | - | 70k | - |  | 22/10/2018 | 29/10/2026 | 22/10/2018 |
| 223 | [Sáu ngày của Thần Ưng](https://sachdonga.vn/products/sau-ngay-cua-than-ung) | - | 60k | - |  | 22/10/2018 | 29/10/2026 | 22/10/2018 |
| 224 | [Hảo hán nơi Trảng cát](https://sachdonga.vn/products/hao-han-noi-trang-cat) | - | 100k | - |  | 22/10/2018 | 29/10/2026 | 22/10/2018 |
| 225 | [Đất dữ](https://sachdonga.vn/products/dat-du) | - | 79k | - |  | 22/10/2018 | 29/10/2026 | 22/10/2018 |
| 226 | [Hai năm trên hoang đảo](https://sachdonga.vn/products/hai-nam-tren-hoang-dao) | - | 108k | - |  | 20/10/2018 | 30/11/2026 | 20/10/2018 |
| 227 | [Bọn làm bạc giả](https://sachdonga.vn/products/bon-lam-bac-gia) | - | 100k | - |  | 20/10/2018 | 29/10/2026 | 20/10/2018 |
| 228 | [Lục Vân Tiên](https://sachdonga.vn/products/luc-van-tien) | - | 235k | - |  | 20/10/2018 | 29/10/2026 | 20/10/2018 |
| 230 | [Luật im lặng](https://sachdonga.vn/products/luat-im-lang) | - | 95k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 231 | [Đất máu Sicily](https://sachdonga.vn/products/dat-mau-sicily) | - | 120k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 232 | [Cha con Giáo hoàng](https://sachdonga.vn/products/cha-con-giao-hoang) | - | 150k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 238 | [Hòn đảo của tiến sĩ Moreau](https://sachdonga.vn/products/hon-dao-cua-tien-si-moreau) | - | 60k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 239 | [Chiến tranh giữa các hành tinh](https://sachdonga.vn/products/chien-tranh-giua-cac-hanh-tinh) | - | 80k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 240 | [Người vô hình](https://sachdonga.vn/products/nguoi-vo-hinh) | - | 80k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 241 | [Cỗ máy thời gian](https://sachdonga.vn/products/co-may-thoi-gian) | - | 60k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 242 | [Bố Già](https://sachdonga.vn/products/bo-gia-mario-puzo) | - | 150k | - |  | 19/10/2018 | 29/10/2026 | 19/10/2018 |
| 244 | [Đông Chu Liệt Quốc](https://sachdonga.vn/products/dong-chu-liet-quoc-bo-6-tap) | - | 600k | - |  | 18/10/2018 | 29/10/2026 | 18/10/2018 |

### created_at và published_at khác tháng/năm (80 tựa lúc tách)

| STT | Sách | Phát hành | Giá | Hình | Memo | created_at | updated_at | published_at |
| --- | --- | --- | ---: | :---: | --- | --- | --- | --- |
| 53 | [Gulliver du kí](https://sachdonga.vn/products/gulliver-du-ki) | - | 100k | - |  | 22/10/2018 | 29/10/2026 | 23/02/2024 |
| 61 | [Lịch sử quân sự - Bách khoa thư các loại vũ khí định hình thế giới](https://sachdonga.vn/products/lich-su-quan-su-bach-khoa-thu-cac-loai-vu-khi-dinh-hinh-the-gioi) | - | 550k | - |  | 30/08/2019 | 12/11/2026 | 05/12/2023 |
| 68 | [Đông Dương Xinh Đẹp Và Kỳ Vĩ (Indo-chine Pittoresque & Monumentale)](https://sachdonga.vn/products/dong-duong-xinh-dep-va-ky-vi-indo-chine-pittoresque-monumentale) | - | 680k | - |  | 05/08/2020 | 29/10/2026 | 25/08/2023 |
| 71 | [Khải hoàn môn](https://sachdonga.vn/products/khai-hoan-mon-1) | - | 120k | - |  | 08/06/2023 | 29/10/2026 | 17/07/2023 |
| 72 | [Công Chúa Nhỏ](https://sachdonga.vn/products/cong-chua-nho-1) | - | 100k | - |  | 18/12/2023 | 01/12/2026 | 29/06/2023 |
| 86 | [Alice ở xứ sở diệu kì và Alice ở xứ sở trong gương](https://sachdonga.vn/products/alice-o-xu-so-dieu-ki) | - | 100k | - |  | 20/02/2024 | 29/10/2026 | 09/06/2023 |
| 87 | [Thống khổ và phiêu linh](https://sachdonga.vn/products/thong-kho-va-phieu-linh) | - | 500k | - |  | 31/05/2023 | 29/10/2026 | 01/06/2023 |
| 89 | [Thái Bình Thiên Quốc diễn nghĩa](https://sachdonga.vn/products/thai-binh-thien-quoc-dien-nghia) | - | 420k | - |  | 22/05/2023 | 28/11/2026 | 01/06/2023 |
| 90 | [Đảo giấu vàng](https://sachdonga.vn/products/dong-a-classic-dao-giau-vang) | - | 60k | - |  | 13/11/2018 | 29/10/2026 | 30/05/2023 |
| 91 | [Ivanhoe](https://sachdonga.vn/products/ivanhoe) | - | 120k | - |  | 22/10/2018 | 29/10/2026 | 30/05/2023 |
| 92 | [Keeper](https://sachdonga.vn/products/keeper) | - | 100k | - |  | 22/10/2018 | 29/10/2026 | 30/05/2023 |
| 93 | [Không Gia Đình](https://sachdonga.vn/products/khong-gia-dinh) | - | 150k | - |  | 18/10/2018 | 29/10/2026 | 30/05/2023 |
| 94 | [Những cuộc phiêu lưu của Tom Sawyer](https://sachdonga.vn/products/dong-a-classic-nhung-cuoc-phieu-luu-cua-tom-sawyer) | - | 72k | - |  | 13/11/2018 | 29/10/2026 | 30/05/2023 |
| 95 | [Heidi](https://sachdonga.vn/products/dong-a-classic-heidi) | - | 57k | - |  | 13/11/2018 | 29/10/2026 | 30/05/2023 |
| 96 | [Hội chợ phù hoa](https://sachdonga.vn/products/hoi-cho-phu-hoa) | - | 190k | - |  | 22/10/2018 | 29/10/2026 | 30/05/2023 |
| 97 | [Đông Chu Liệt Quốc](https://sachdonga.vn/products/dong-chu-liet-quoc-bo-3-tap) | - | 750k | - |  | 18/10/2018 | 29/10/2026 | 30/05/2023 |
| 98 | [Liêu Trai Chí Dị](https://sachdonga.vn/products/lieu-trai-chi-di-tron-bo-5-tap) | - | 720k | - |  | 30/08/2019 | 29/10/2026 | 30/05/2023 |
| 99 | [Quân Vương - Bìa cứng](https://sachdonga.vn/products/quan-vuong-bia-cung) | - | 160k | - |  | 20/10/2018 | 29/10/2026 | 30/05/2023 |
| 100 | [Răng sư tử (Tái bản)](https://sachdonga.vn/products/rang-su-tu-tai-ban) | - | 250k | - |  | 04/01/2019 | 29/10/2026 | 30/05/2023 |
| 101 | [Sự thật trần trụi](https://sachdonga.vn/products/su-that-tran-trui-tu-truyen-mike-tyson-18) | - | 169k | - |  | 18/12/2019 | 29/10/2026 | 30/05/2023 |
| 102 | [Tick Tock](https://sachdonga.vn/products/tick-tock) | - | 100k | - |  | 22/10/2018 | 29/10/2026 | 30/05/2023 |
| 103 | [Trong gia đình](https://sachdonga.vn/products/trong-gia-dinh) | - | 100k | - |  | 22/10/2018 | 29/10/2026 | 30/05/2023 |
| 104 | [Truyện Kiều](https://sachdonga.vn/products/truyen-kieu) | - | 250k | - |  | 20/10/2018 | 29/10/2026 | 30/05/2023 |
| 105 | [Tôi là J](https://sachdonga.vn/products/toi-la-j) | - | 80k | - |  | 13/11/2018 | 29/10/2026 | 30/05/2023 |
| 106 | [Tập truyện ngắn Thằng mõ trâu](https://sachdonga.vn/products/tap-truyen-ngan-thang-mo-trau) | - | 27k | - |  | 01/11/2018 | 29/10/2026 | 30/05/2023 |
| 107 | [Văn mới 2009 - 2010](https://sachdonga.vn/products/van-moi-2009-2010) | - | 68k | - |  | 28/10/2018 | 29/10/2026 | 30/05/2023 |
| 108 | [Văn mới 2010 - 2011](https://sachdonga.vn/products/van-moi-2010-2011) | - | 86k | - |  | 28/10/2018 | 29/10/2026 | 30/05/2023 |
| 109 | [Văn mới 2012 - 2013](https://sachdonga.vn/products/van-moi-2012-2013) | - | 100k | - |  | 28/10/2018 | 29/10/2026 | 30/05/2023 |
| 110 | [Văn mới 2013 - 2014](https://sachdonga.vn/products/van-moi-2013-2014) | - | 120k | - |  | 28/10/2018 | 29/10/2026 | 30/05/2023 |
| 111 | [Văn mới 5 năm 2011 - 2015](https://sachdonga.vn/products/van-moi-5-nam-2011-2015) | - | 159k | - |  | 28/10/2018 | 29/10/2026 | 30/05/2023 |
| 112 | [Gió đùa trong liễu](https://sachdonga.vn/products/gio-dua-trong-lieu) | - | 160k | - |  | 22/10/2018 | 29/10/2026 | 27/05/2023 |
| 114 | [Những người khốn khổ](https://sachdonga.vn/products/nhung-nguoi-khon-kho-tron-bo-5-tap) | - | 650k | - |  | 22/10/2018 | 29/10/2026 | 22/05/2023 |
| 115 | [Hoàng Tử Bé (Bìa Cứng, Tái Bản)](https://sachdonga.vn/products/hoang-tu-be) | - | 120k | - |  | 19/10/2018 | 29/10/2026 | 17/05/2023 |
| 116 | [Lửa yêu thương lửa ngục tù](https://sachdonga.vn/products/lua-yeu-thuong-lua-nguc-tu) | - | 90k | - |  | 19/10/2018 | 29/10/2026 | 25/04/2023 |
| 117 | [Đêm Lisbon](https://sachdonga.vn/products/dem-lisbon) | - | 70k | - |  | 19/10/2018 | 29/10/2026 | 25/04/2023 |
| 119 | [Ben-Hur](https://sachdonga.vn/products/ben-hur) | - | 80k | - |  | 22/10/2018 | 29/10/2026 | 25/04/2023 |
| 121 | [Peter Pan](https://sachdonga.vn/products/peter-pan) | - | 450k | - |  | 20/09/2019 | 29/10/2026 | 28/02/2023 |
| 122 | [Câu chuyện nghệ thuật](https://sachdonga.vn/products/cau-chuyen-nghe-thuat-1) | - | 300k | - |  | 01/11/2022 | 29/10/2026 | 16/02/2023 |
| 129 | [Nhà thờ Đức Bà Paris](https://sachdonga.vn/products/nha-tho-duc-ba-paris) | - | 650k | - |  | 13/07/2022 | 29/10/2026 | 03/08/2022 |
| 133 | [Thế Giới Hình Ảnh Của Bé - Phù Thủy Và Thần Tiên](https://sachdonga.vn/products/the-gioi-hinh-anh-cua-be-phu-thuy-va-tien) | - | 75k | - |  | 27/01/2021 | 29/10/2026 | 23/07/2022 |
| 136 | [Boxset 5 tiểu thuyết của Mario Puzo](https://sachdonga.vn/products/box-set-5-tieu-thuyet-cua-mario-puzo) | - | 665k | - |  | 18/10/2018 | 29/10/2026 | 07/06/2022 |
| 139 | [Hán Sở diễn nghĩa (bản dịch mới)](https://sachdonga.vn/products/han-so-dien-nghia-ban-dich-moi-1) | - | 190k | - |  | 23/03/2020 | 29/10/2026 | 25/05/2022 |
| 144 | [Tôn Tử binh pháp - Bìa cứng](https://sachdonga.vn/products/ton-tu-binh-phap-bia-cung) | - | 250k | - |  | 20/10/2018 | 01/12/2026 | 14/02/2022 |
| 145 | [Anh em nhà Karamazov](https://sachdonga.vn/products/anh-em-nha-karamazov-bia-cung) | - | 350k | - |  | 11/06/2019 | 29/10/2026 | 22/01/2022 |
| 148 | [Thần thoại Hy Lạp](https://sachdonga.vn/products/than-thoai-hy-lap-bia-cung) | - | 255k | - |  | 26/11/2018 | 29/10/2026 | 24/12/2021 |
| 149 | [Truyện loài vật](https://sachdonga.vn/products/truyen-loai-vat-1) | - | 150k | - |  | 18/12/2023 | 30/11/2026 | 07/12/2021 |
| 152 | [Nanh Trắng](https://sachdonga.vn/products/nanh-trang) | - | 80k | - |  | 20/10/2021 | 29/10/2026 | 07/12/2021 |
| 153 | [Oliver Twist](https://sachdonga.vn/products/oliver-twist) | - | 150k | - |  | 25/11/2021 | 21/11/2026 | 07/12/2021 |
| 154 | [Sự Tích Các Loài Vật](https://sachdonga.vn/products/su-tich-cac-loai-vat) | - | 70k | - |  | 25/11/2021 | 28/11/2026 | 07/12/2021 |
| 155 | [Túp Lều Bác Tom](https://sachdonga.vn/products/tup-leu-bac-tom) | - | 120k | - |  | 25/11/2021 | 29/10/2026 | 07/12/2021 |
| 156 | [Tam Quốc diễn nghĩa](https://sachdonga.vn/products/tam-quoc-dien-nghia-tron-bo-6-tap-bia-mem) | - | 690k | - |  | 09/04/2019 | 01/12/2026 | 02/11/2021 |
| 157 | [Nghìn lẻ một đêm](https://sachdonga.vn/products/nghin-le-mot-dem) | - | 990k | - |  | 07/10/2021 | 01/12/2026 | 01/11/2021 |
| 158 | [Mahabharata bằng hình - Thiên sử thi vĩ đại nhất của Ấn Độ](https://sachdonga.vn/products/mahabharata-bang-hinh) | - | 720k | - |  | 10/09/2021 | 16/11/2026 | 01/10/2021 |
| 159 | [Truyện Cổ Tích Việt Nam](https://sachdonga.vn/products/truyen-co-tich-viet-nam-bia-mem) | - | 159k | - |  | 03/05/2021 | 29/10/2026 | 11/08/2021 |
| 160 | [Con lừa và tôi](https://sachdonga.vn/products/con-lua-va-toi) | - | 60k | - |  | 22/10/2018 | 29/10/2026 | 16/07/2021 |
| 162 | [Napoléon Bonaparte](https://sachdonga.vn/products/napoleon-bonaparte) | - | 590k | - |  | 26/05/2021 | 29/10/2026 | 01/07/2021 |
| 163 | [Tam Quốc diễn nghĩa](https://sachdonga.vn/products/tam-quoc-dien-nghia-tron-bo-3-tap-bia-mem) | - | 390k | - |  | 09/04/2019 | 29/10/2026 | 15/06/2021 |
| 164 | [Chiêm Tinh Học - Vận Dụng Trí Tuệ Về Các Vì Sao Vào Đời Sống](https://sachdonga.vn/products/chiem-tinh-hoc-van-dung-tri-tue-ve-cac-vi-sao-vao-doi-song) | - | 350k | - |  | 18/08/2020 | 29/10/2026 | 12/06/2021 |
| 166 | [Truyện trẻ con](https://sachdonga.vn/products/truyen-tre-con) | - | 180k | - |  | 19/12/2019 | 29/10/2026 | 01/06/2021 |
| 167 | [Thiên Tài - Các Nhà Phát Minh Vĩ Đại Và Công Trình Của Họ](https://sachdonga.vn/products/thien-tai-cac-nha-phat-minh-vi-dai-va-cong-trinh-cua-ho) | - | 120k | - |  | 22/06/2020 | 29/10/2026 | 31/05/2021 |
| 168 | [Công chúa nhỏ](https://sachdonga.vn/products/dong-a-classic-cong-chua-nho) | - | 60k | - |  | 13/11/2018 | 29/10/2026 | 31/05/2021 |
| 170 | [Răng sư tử](https://sachdonga.vn/products/rang-su-tu-tai-ban-lan-2) | - | 250k | - |  | 10/04/2019 | 29/10/2026 | 06/05/2021 |
| 177 | [Bách khoa tri thức bằng hình](https://sachdonga.vn/products/bach-khoa-tri-thuc-bang-hinh-1) | - | 599k | - |  | 06/11/2018 | 29/10/2026 | 09/10/2020 |
| 179 | [Truyện Ngắn Nguyễn Huy Thiệp](https://sachdonga.vn/products/truyen-ngan-nguyen-huy-thiep-tb2) | - | 450k | - |  | 17/11/2020 | 29/10/2026 | 31/07/2020 |
| 182 | [Tam Quốc diễn nghĩa](https://sachdonga.vn/products/tam-quoc-dien-nghia-tron-bo-2-tap-bia-cung) | - | 550k | - |  | 09/04/2019 | 01/12/2026 | 12/06/2020 |
| 184 | [Kim Bình Mai](https://sachdonga.vn/products/kim-binh-mai-tron-bo-3-tap) | - | 390k | - |  | 30/08/2019 | 29/10/2026 | 01/06/2020 |
| 185 | [Tam Quốc diễn nghĩa](https://sachdonga.vn/products/tam-quoc-dien-nghia-tron-bo-13-tap) | - | 390k | - |  | 30/08/2019 | 29/10/2026 | 26/05/2020 |
| 190 | [Ngựa ô yêu dấu](https://sachdonga.vn/products/ngua-o-yeu-dau-2023) | - | 100k | - |  | 18/12/2023 | 25/11/2026 | 16/01/2020 |
| 209 | [Trên sa mạc và trong rừng thẳm](https://sachdonga.vn/products/tren-sa-mac-va-trong-rung-tham) | - | 120k | - |  | 13/06/2020 | 29/10/2026 | 13/11/2018 |
| 219 | [Hoa tuylip đen](https://sachdonga.vn/products/hoa-tuylip-den-tai-ban-2020) | - | 100k | - |  | 27/02/2020 | 29/10/2026 | 22/10/2018 |
