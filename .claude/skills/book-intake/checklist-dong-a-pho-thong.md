# Checklist sách Đông A (phổ thông)

## Quy ước

- **Phát hành** lấy `pub_date` theo `DD/MM/YYYY`; nguồn chỉ rõ tháng thì ghi `MM/YYYY`, chỉ rõ năm thì ghi `YYYY`. Ghi `Sắp phát hành` nếu `is_upcoming: true` (web ghi “ĐẶT TRƯỚC”), chưa rõ thì ghi `-`.
- **Giá** chép nguyên `cover_price` của đúng ấn bản trong hồ sơ. Chưa có giá thì ghi `-`.
- **Hình** để trống khi có `gellery_imgs`, ghi `-` khi chưa có gallery của đúng ấn bản.
- **Sort** theo Phát hành: `Sắp phát hành` luôn trên cùng, tiếp theo là ngày phát hành từ mới đến cũ, cuối cùng là `-`. Cùng mốc giữ thứ tự hiện có; STT đánh lại từ 1 sau khi sort.
- **Memo** chỉ ghi điểm cần đối chiếu, như ấn bản chưa có trong hồ sơ, ngày/giá cũ hoặc nguồn mâu thuẫn.
- **Ngày từ web:** từ 01/12/2026, workflow `/book-queue` lưu `published_at` (giờ VN) của sachdonga.vn làm `pub_date` theo yêu cầu người dùng; bản đặt trước không lấy ngày.
- **Nguồn:** chỉ gồm tựa đã đối chiếu và lưu vào hồ sơ; link trỏ tới `data/book/<id>.json`. Tựa chưa nhập nằm ở [checklist raw](checklist-dong-a-pho-thong-raw.md). `node script/book-queue.js done` tự thêm/cập nhật dòng, sort và đánh lại STT; sửa tay thì chạy `node script/book-queue.js sort`.

## Danh sách đối chiếu

| STT | Sách | Phát hành | Giá | Hình | Memo |
| --- | --- | --- | ---: | :---: | --- |
| 1 | [Bà Bovary](../../../data/book/gustave-flaubert-madame-bovary.json) | Sắp phát hành | 180k | - |  |
| 2 | [Truyện cổ Andersen](../../../data/book/hans-christian-andersen-truyen-co-andersen.json) | Sắp phát hành | 1tr250k |  |  |
| 3 | [Kiêu hãnh và định kiến](../../../data/book/jane-austen-pride-and-prejudice.json) | 27/11/2026 | 150k |  |  |
| 4 | [Thầy lang](../../../data/book/tadeusz-doega-mostowicz-znachor.json) | 16/11/2026 | 150k |  |  |
| 5 | [Con ngựa trên bãi biển](../../../data/book/y-nhi-con-ngua-tren-bai-bien.json) | 13/10/2026 | 170k | - |  |
| 6 | [Tam Quốc Diễn Nghĩa](../../../data/book/la-quan-trung-tam-quoc-dien-nghia.json) | 30/09/2026 | 990k |  |  |
| 7 | [Sherlock Holmes toàn tập](../../../data/book/sir-arthur-conan-doyle-the-complete-sherlock-holmes.json) | 24/09/2026 | 1tr200k |  |  |
| 8 | [Hoàng Tử Bé](../../../data/book/antoine-de-saint-exupery-le-petit-prince.json) | 28/08/2026 | 190k |  |  |
| 9 | [Tiếng Gọi Nơi Hoang Dã](../../../data/book/jack-london-the-call-of-the-wild.json) | 28/08/2026 | 220k |  |  |
| 10 | [Bộ sưu tập mù sương](../../../data/book/hao-nguyen-bo-suu-tap-mu-suong.json) | 26/08/2026 | 160k |  |  |
| 11 | [Sherlock Holmes toàn tập](../../../data/book/sir-arthur-conan-doyle-the-complete-sherlock-holmes.json) | 25/08/2026 | 800k |  |  |
| 12 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 19/08/2026 | 250k |  |  |
| 13 | [Khâm định Việt sử thông giám cương mục](../../../data/book/quoc-su-quan-trieu-nguyen-kham-dinh-viet-su-thong-giam-cuong-muc.json) | 04/08/2026 | 1tr900k | - | Web ghi bìa cứng; hồ sơ ghi bìa cứng áo ôm. |
| 14 | [Khuyến học](../../../data/book/fukuzawa-yukichi-gakumon-no-susume.json) | 21/07/2026 | 89k | - |  |
| 15 | [Đắc nhân tâm](../../../data/book/dale-carnegie-how-to-win-friends-and-influence-people.json) | 21/07/2026 | 126k | - |  |
| 16 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 18/07/2026 | 599k |  |  |
| 17 | [Quân Vương](../../../data/book/niccolo-machiavelli-il-principe.json) | 29/06/2026 | 99k | - |  |
| 18 | [Jane Eyre](../../../data/book/charlotte-bronte-jane-eyre.json) | 21/04/2026 | 220k | - |  |
| 19 | [Chú chó Runt](../../../data/book/craig-silvey-runt.json) | 27/03/2026 | 150k | - |  |
| 20 | [Kỹ thuật vẽ sơn dầu](../../../data/book/nguyen-dinh-dang-ky-thuat-ve-son-dau.json) | 26/03/2026 | 450k | - |  |
| 21 | [Tôi kể - Tất cả đều từ sách](../../../data/book/tran-dai-thang-toi-ke-tat-ca-deu-tu-sach.json) | 27/01/2026 | 260k | - |  |
| 22 | [Trần Tiến – Người hát thơ mình – Ca khúc & những câu chuyện](../../../data/book/tran-tien-tran-tien-nguoi-hat-tho-minh-ca-khuc-nhung-cau-chuyen.json) | 20/01/2026 | 1tr200k |  |  |
| 23 | [Đỉnh Gió Hú](../../../data/book/emily-jane-bronte-wuthering-heights.json) | 11/01/2026 | 130k | - |  |
| 24 | [Thép Đã Tôi Thế Đấy](../../../data/book/nikolai-alekseyevich-ostrovsky-how-the-steel-was-tempered.json) | 09/01/2026 | 190k | - |  |
| 25 | [Đảo Mộng Mơ](../../../data/book/nguyen-nhat-anh-dao-mong-mo.json) | 2026 | 75k | - | Chờ bổ sung ngày phát hành |
| 26 | [Sách Tết Bính Ngọ 2026](../../../data/book/ho-anh-thai-sach-tet-binh-ngo-2026.json) | 02/12/2025 | 419k |  |  |
| 27 | [60 bí quyết vẽ sơn dầu](../../../data/book/nguyen-dinh-dang-60-bi-quyet-ve-son-dau.json) | 15/11/2025 | 320k | - |  |
| 28 | [Văn mới 10 năm 2015 - 2025](../../../data/book/van-moi-10-nam-2015-2025-dong-a.json) | 07/09/2025 | 290k | - |  |
| 29 | [Hồ Chí Minh – Tiểu Sử Bằng Hình](../../../data/book/dong-a-ho-chi-minh-tieu-su-bang-hinh.json) | 05/08/2025 | 680k | - |  |
| 30 | [Khu vườn bí mật](../../../data/book/frances-hodgson-burnett-the-secret-garden.json) | 01/08/2025 | 340k |  |  |
| 31 | [Những cuộc phiêu lưu của Tom Sawyer](../../../data/book/mark-twain-the-adventures-of-tom-sawyer.json) | 01/08/2025 | 330k |  |  |
| 32 | [Những cuộc phiêu lưu của Tom Sawyer](../../../data/book/mark-twain-the-adventures-of-tom-sawyer.json) | 02/07/2025 | 110k | - |  |
| 33 | [Khu vườn bí mật](../../../data/book/frances-hodgson-burnett-the-secret-garden.json) | 01/07/2025 | 110k | - |  |
| 34 | [Trong gia đình](../../../data/book/hector-malot-en-famille.json) | 01/07/2025 | 120k | - |  |
| 35 | [Gia đình Robinson Thụy Sỹ](../../../data/book/johann-david-wyss-der-schweizerische-robinson.json) | 01/07/2025 | 120k | - |  |
| 36 | [Về với gia đình](../../../data/book/hector-malot-romain-kalbris.json) | 10/06/2025 | 320k |  |  |
| 37 | [Toán học - Khái lược những tư tưởng lớn](../../../data/book/dk-toan-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 15/04/2025 | 450k | - |  |
| 38 | [Về với gia đình](../../../data/book/hector-malot-romain-kalbris.json) | 20/03/2025 | 100k | - |  |
| 39 | [Sách Tết Ất Tỵ 2025](../../../data/book/ho-anh-thai-sach-tet-at-ty-2025.json) | 06/12/2024 | 419k |  |  |
| 40 | [Thế chiến II - Khái lược những tư tưởng lớn](../../../data/book/dk-the-chien-ii-khai-luoc-nhung-tu-tuong-lon.json) | 02/12/2024 | 450k | - |  |
| 41 | [Lịch Sử Việt Nam Bằng Hình](../../../data/book/dong-a-the-illustrated-history-of-vietnam.json) | 06/09/2024 | 900k | - |  |
| 42 | [Gia đình Robinson Thụy Sỹ](../../../data/book/johann-david-wyss-der-schweizerische-robinson.json) | 10/07/2024 | 350k |  |  |
| 43 | [Trên sa mạc và trong rừng thẳm](../../../data/book/henryk-sienkiewicz-w-pustyni-i-w-puszczy.json) | 10/07/2024 | 420k |  |  |
| 44 | [Tâm Hồn Cao Thượng](../../../data/book/edmondo-de-amicis-cuore.json) | 10/07/2024 | 400k |  |  |
| 45 | [Nghìn Lẻ Một Đêm](../../../data/book/antoine-galland-nghin-le-mot-dem.json) | 05/07/2024 | 100k | - |  |
| 46 | [Truyện Cổ Grimm](../../../data/book/jacob-ludwig-karl-grimm-kinder-und-hausmarchen.json) | 02/07/2024 | 180k | - |  |
| 47 | [Gió đùa trong liễu](../../../data/book/kenneth-grahame-the-wind-in-the-willows.json) | 06/03/2024 | 100k | - |  |
| 48 | [Sinh thái học - Khái lược những tư tưởng lớn](../../../data/book/dk-sinh-thai-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/02/2024 | 450k | - |  |
| 49 | [Sinh học - Khái lược những tư tưởng lớn](../../../data/book/dk-sinh-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/02/2024 | 450k | - |  |
| 50 | [Thiên văn học - Khái lược những tư tưởng lớn](../../../data/book/dk-thien-van-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/02/2024 | 450k | - |  |
| 51 | [Không Gia Đình](../../../data/book/hector-malot-sans-famille.json) | 23/12/2023 | 180k | - |  |
| 52 | [Heidi](../../../data/book/johanna-spyri-heidi.json) | 23/12/2023 | 100k | - |  |
| 53 | [Alice ở xứ sở diệu kì & Alice ở xứ sở trong gương](../../../data/book/lewis-carroll-alices-adventures-in-wonderland.json) | 18/12/2023 | 100k | - |  |
| 54 | [Sách Tết Giáp Thìn 2024](../../../data/book/ho-anh-thai-sach-tet-giap-thin-2024.json) | 05/12/2023 | 399k |  |  |
| 55 | [Ông Trùm Cuối Cùng](../../../data/book/mario-puzo-the-last-don.json) | 14/10/2023 | 230k | - |  |
| 56 | [Cha con Giáo hoàng](../../../data/book/mario-puzo-the-family.json) | 14/10/2023 | 200k | - |  |
| 57 | [Luật im lặng](../../../data/book/mario-puzo-omerta.json) | 04/10/2023 | 150k | - |  |
| 58 | [Đất máu Sicily](../../../data/book/mario-puzo-the-sicilian.json) | 04/10/2023 | 180k | - |  |
| 59 | [Y học - Khái lược những tư tưởng lớn](../../../data/book/dk-y-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 06/09/2023 | 450k | - |  |
| 60 | [Kinh doanh - Khái lược những tư tưởng lớn](../../../data/book/dk-kinh-doanh-khai-luoc-nhung-tu-tuong-lon.json) | 02/08/2023 | 450k | - |  |
| 61 | [Hai vạn dặm dưới biển](../../../data/book/jules-verne-vingt-mille-lieues-sous-les-mers.json) | 29/06/2023 | 110k | - |  |
| 62 | [Đảo giấu vàng](../../../data/book/robert-louis-stevenson-treasure-island.json) | 29/06/2023 | 100k | - |  |
| 63 | [Việt Nam Văn Hoá Sử Cương](../../../data/book/dao-duy-anh-viet-nam-van-hoa-su-cuong.json) | 09/06/2023 | 390k | - |  |
| 64 | [Bản Du Ca Cuối Cùng](../../../data/book/erich-maria-remarque-liebe-deinen-nachsten.json) | 09/06/2023 | 110k | - |  |
| 65 | [Luật pháp - Khái lược những tư tưởng lớn](../../../data/book/dk-luat-phap-khai-luoc-nhung-tu-tuong-lon.json) | 01/06/2023 | 450k | - |  |
| 66 | [Kinh tế học - Khái lược những tư tưởng lớn](../../../data/book/dk-kinh-te-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 25/05/2023 | 450k | - |  |
| 67 | [Tâm lí học - Khái lược những tư tưởng lớn](../../../data/book/dk-tam-li-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 25/04/2023 | 450k | - |  |
| 68 | [Hành Trình Thám Hiểm Đông Dương](../../../data/book/francis-garnier-voyage-dexploration-en-indo-chine.json) | 21/03/2023 | 790k |  |  |
| 69 | [Đôi Lứa Xứng Đôi - Nửa Đêm - Cười](../../../data/book/nam-cao-doi-lua-xung-doi-nua-dem-cuoi.json) | 21/12/2022 | 360k |  |  |
| 70 | [Những Trận Chiến Thay Đổi Lịch Sử](../../../data/book/dk-nhung-tran-chien-thay-doi-lich-su.json) | 23/11/2022 | 500k | - |  |
| 71 | [Gió Đầu Mùa & Hà Nội Băm Sáu Phố Phường](../../../data/book/thach-lam-gio-dau-mua-ha-noi-bam-sau-pho-phuong.json) | 27/07/2022 | 160k |  |  |
| 72 | [Triết học - Khái lược những tư tưởng lớn](../../../data/book/dk-triet-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 25/07/2022 | 390k | - |  |
| 73 | [Xã hội học - Khái lược những tư tưởng lớn](../../../data/book/dk-xa-hoi-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 31/05/2022 | 450k | - |  |
| 74 | [Nữ quyền - Khái lược những tư tưởng lớn](../../../data/book/dk-nu-quyen-khai-luoc-nhung-tu-tuong-lon.json) | 31/05/2022 | 450k | - |  |
| 75 | [Văn học - Khái lược những tư tưởng lớn](../../../data/book/dk-van-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 14/02/2022 | 390k | - |  |
| 76 | [Thương Nhớ Mười Hai](../../../data/book/vu-bang-thuong-nho-muoi-hai.json) | 07/12/2021 | 350k |  |  |
| 77 | [Việt Nam Sử Lược](../../../data/book/tran-trong-kim-viet-nam-su-luoc.json) | 06/07/2021 | 660k | - |  |
| 78 | [Khoa học - Khái lược những tư tưởng lớn](../../../data/book/dk-khoa-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/06/2021 | 450k | - |  |
| 79 | [Nghệ thuật - Khái lược những tư tưởng lớn](../../../data/book/dk-nghe-thuat-khai-luoc-nhung-tu-tuong-lon.json) | 26/05/2021 | 450k | - |  |
| 80 | [Cuốn theo chiều gió](../../../data/book/margaret-mitchell-gone-with-the-wind.json) | 30/03/2021 | 630k |  |  |
| 81 | [Người Kép Già](../../../data/book/kim-lan-nguoi-kep-gia.json) | 06/02/2021 | 360k |  |  |
| 82 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 2021 | 250 | - |  |
| 83 | [Đảo Mộng Mơ](../../../data/book/nguyen-nhat-anh-dao-mong-mo.json) | 31/12/2020 | 200k | - |  |
| 84 | [Số Đỏ](../../../data/book/vu-trong-phung-so-do.json) | 27/07/2020 | 320k |  |  |
| 85 | [Lũ trẻ đường ray](../../../data/book/e-nesbit-the-railway-children.json) | 13/06/2020 | 90k | - |  |
| 86 | [Những tấm lòng cao cả](../../../data/book/edmondo-de-amicis-cuore.json) | 16/01/2020 | 110k | - |  |
| 87 | [Con Bim Trắng Tai Đen](../../../data/book/gavriil-troyepolsky-con-bim-trang-tai-den.json) | 16/01/2020 | 100k | - |  |
| 88 | [Sách Tết Canh Tý 2020](../../../data/book/ho-anh-thai-sach-tet-canh-ty-2020.json) | 05/12/2019 | 288k |  |  |
| 89 | [Thiên hoàng Minh Trị](../../../data/book/donald-keene-emperor-of-japan-meiji-and-his-world-1852-1912.json) | 04/11/2019 | 350k | - |  |
| 90 | [Tôn giáo - Khái lược những tư tưởng lớn](../../../data/book/dk-ton-giao-khai-luoc-nhung-tu-tuong-lon.json) | 07/03/2019 | 390k | - |  |
| 91 | [Chính trị - Khái lược những tư tưởng lớn](../../../data/book/dk-chinh-tri-khai-luoc-nhung-tu-tuong-lon.json) | 07/03/2019 | 450k | - |  |
| 92 | [Tiếng gọi của Hoang Dã](../../../data/book/jack-london-the-call-of-the-wild.json) | 09/11/2018 | 90k | - |  |
| 93 | [Ông Già Khottabych](../../../data/book/lazar-lagin-ong-gia-khottabych.json) | 09/11/2018 | 120k | - |  |
| 94 | [Bóng Tối Thiên Đường](../../../data/book/erich-maria-remarque-schatten-im-paradies.json) | 19/10/2018 | 85k | - |  |
| 95 | [Thời Gian Để Sống Và Thời Gian Để Chết](../../../data/book/erich-maria-remarque-zeit-zu-leben-und-zeit-zu-sterben.json) | 19/10/2018 | 100k | - |  |
| 96 | [Đường Về](../../../data/book/erich-maria-remarque-der-weg-zuruck.json) | 19/10/2018 | 70k | - |  |
| 97 | [Bia Mộ Đen](../../../data/book/erich-maria-remarque-der-schwarze-obelisk.json) | 19/10/2018 | 75k | - |  |
| 98 | [Ba Người Bạn](../../../data/book/erich-maria-remarque-drei-kameraden.json) | 19/10/2018 | 150k | - |  |
| 99 | [Đỉnh Gió Hú](../../../data/book/emily-jane-bronte-wuthering-heights.json) | 18/10/2018 | 100k | - |  |
