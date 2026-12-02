# Checklist sách Đông A (phổ thông)

## Quy ước

- **Phát hành** lấy `pub_date` theo `DD/MM/YYYY`; nguồn chỉ rõ tháng thì ghi `MM/YYYY`, chỉ rõ năm thì ghi `YYYY`. Ghi `Sắp phát hành` nếu `is_upcoming: true` (web ghi “ĐẶT TRƯỚC”), chưa rõ thì ghi `-`.
- **Giá** chép nguyên `cover_price` của đúng ấn bản trong hồ sơ. Chưa có giá thì ghi `-`.
- **Hình** để trống khi có `gellery_imgs`, ghi `-` khi chưa có gallery của đúng ấn bản.
- **Sort** theo Phát hành: `Sắp phát hành` luôn trên cùng, tiếp theo là ngày phát hành từ mới đến cũ, cuối cùng là `-`. Cùng mốc giữ thứ tự hiện có; STT đánh lại từ 1 sau khi sort.
- **Memo** chỉ ghi điểm cần đối chiếu, như ấn bản chưa có trong hồ sơ, ngày/giá cũ hoặc nguồn mâu thuẫn.
- **Ngày từ web:** từ 01/12/2026, workflow `/book-queue` lưu `published_at` (giờ VN) của sachdonga.vn làm `pub_date` theo yêu cầu người dùng; bản đặt trước không lấy ngày.
- **Nguồn:** chỉ gồm tựa đã đối chiếu và lưu vào hồ sơ; link trỏ tới `data/book/<id>.json`. Danh sách thô đã nhập hết và đã xoá. `node script/book-queue.js done` tự thêm/cập nhật dòng, sort và đánh lại STT; sửa tay thì chạy `node script/book-queue.js sort`.

## Danh sách đối chiếu

| STT | Sách | Phát hành | Giá | Hình | Memo |
| --- | --- | --- | ---: | :---: | --- |
| 1 | [Bà Bovary](../../../data/book/gustave-flaubert-madame-bovary.json) | Sắp phát hành | 180k | - |  |
| 2 | [Truyện cổ Andersen](../../../data/book/hans-christian-andersen-truyen-co-andersen.json) | Sắp phát hành | 1tr250k |  |  |
| 3 | [Bằng lửa và gươm](../../../data/book/henryk-sienkiewicz-ogniem-i-mieczem.json) | Sắp phát hành | 390k |  |  |
| 4 | [Sách Tết Đinh Mùi 2027](../../../data/book/ho-anh-thai-sach-tet-dinh-mui-2027.json) | Sắp phát hành | 439k | - |  |
| 5 | [Thành Cát Tư Hãn – Ý chí chinh phục thế giới](../../../data/book/do-am-son-thanh-cat-tu-han-y-chi-chinh-phuc-the-gioi.json) | Sắp phát hành | - | - |  |
| 6 | [Thiên Long Bát Bộ](../../../data/book/kim-dung-thien-long-bat-bo.json) | Sắp phát hành | - |  |  |
| 7 | [Kiêu hãnh và định kiến](../../../data/book/jane-austen-pride-and-prejudice.json) | 27/11/2026 | 150k |  |  |
| 8 | [Thầy lang](../../../data/book/tadeusz-doega-mostowicz-znachor.json) | 16/11/2026 | 150k |  |  |
| 9 | [Con ngựa trên bãi biển](../../../data/book/y-nhi-con-ngua-tren-bai-bien.json) | 13/10/2026 | 170k | - |  |
| 10 | [Tam Quốc Diễn Nghĩa](../../../data/book/la-quan-trung-tam-quoc-dien-nghia.json) | 30/09/2026 | 990k |  |  |
| 11 | [Sherlock Holmes toàn tập](../../../data/book/sir-arthur-conan-doyle-the-complete-sherlock-holmes.json) | 24/09/2026 | 1tr200k |  |  |
| 12 | [Hoàng Tử Bé](../../../data/book/antoine-de-saint-exupery-le-petit-prince.json) | 28/08/2026 | 190k |  |  |
| 13 | [Tiếng Gọi Nơi Hoang Dã](../../../data/book/jack-london-the-call-of-the-wild.json) | 28/08/2026 | 220k |  |  |
| 14 | [Bộ sưu tập mù sương](../../../data/book/hao-nguyen-bo-suu-tap-mu-suong.json) | 26/08/2026 | 160k |  |  |
| 15 | [Sherlock Holmes toàn tập](../../../data/book/sir-arthur-conan-doyle-the-complete-sherlock-holmes.json) | 25/08/2026 | 800k |  |  |
| 16 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 19/08/2026 | 250k |  |  |
| 17 | [Khâm định Việt sử thông giám cương mục](../../../data/book/quoc-su-quan-trieu-nguyen-kham-dinh-viet-su-thong-giam-cuong-muc.json) | 04/08/2026 | 1tr900k | - |  |
| 18 | [Khuyến học](../../../data/book/fukuzawa-yukichi-gakumon-no-susume.json) | 21/07/2026 | 89k | - |  |
| 19 | [Đắc nhân tâm](../../../data/book/dale-carnegie-how-to-win-friends-and-influence-people.json) | 21/07/2026 | 126k | - |  |
| 20 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 18/07/2026 | 599k |  |  |
| 21 | [Đảo Mộng Mơ](../../../data/book/nguyen-nhat-anh-dao-mong-mo.json) | 14/07/2026 | 75k | - |  |
| 22 | [Quân Vương](../../../data/book/niccolo-machiavelli-il-principe.json) | 29/06/2026 | 99k | - |  |
| 23 | [Jane Eyre](../../../data/book/charlotte-bronte-jane-eyre.json) | 21/04/2026 | 220k | - |  |
| 24 | [100 Truyện Đặc Sắc Đó Đây](../../../data/book/nhieu-tac-gia-100-truyen-dac-sac-do-day.json) | 09/04/2026 | 220k | - |  |
| 25 | [Chú chó Runt](../../../data/book/craig-silvey-runt.json) | 27/03/2026 | 150k | - |  |
| 26 | [Kỹ thuật vẽ sơn dầu](../../../data/book/nguyen-dinh-dang-ky-thuat-ve-son-dau.json) | 26/03/2026 | 450k | - |  |
| 27 | [Tôi kể - Tất cả đều từ sách](../../../data/book/tran-dai-thang-toi-ke-tat-ca-deu-tu-sach.json) | 27/01/2026 | 260k | - |  |
| 28 | [Trần Tiến – Người hát thơ mình – Ca khúc & những câu chuyện](../../../data/book/tran-tien-tran-tien-nguoi-hat-tho-minh-ca-khuc-nhung-cau-chuyen.json) | 20/01/2026 | 1tr200k |  |  |
| 29 | [Đỉnh Gió Hú](../../../data/book/emily-jane-bronte-wuthering-heights.json) | 11/01/2026 | 130k | - |  |
| 30 | [Thép Đã Tôi Thế Đấy](../../../data/book/nikolai-alekseyevich-ostrovsky-how-the-steel-was-tempered.json) | 09/01/2026 | 190k | - |  |
| 31 | [Sách Tết Bính Ngọ 2026](../../../data/book/ho-anh-thai-sach-tet-binh-ngo-2026.json) | 02/12/2025 | 419k |  |  |
| 32 | [60 bí quyết vẽ sơn dầu](../../../data/book/nguyen-dinh-dang-60-bi-quyet-ve-son-dau.json) | 15/11/2025 | 320k | - |  |
| 33 | [Văn mới 10 năm 2015 - 2025](../../../data/book/van-moi-10-nam-2015-2025-dong-a.json) | 07/09/2025 | 290k | - |  |
| 34 | [Hồ Chí Minh – Tiểu Sử Bằng Hình](../../../data/book/dong-a-ho-chi-minh-tieu-su-bang-hinh.json) | 05/08/2025 | 680k | - |  |
| 35 | [Khu vườn bí mật](../../../data/book/frances-hodgson-burnett-the-secret-garden.json) | 01/08/2025 | 340k |  |  |
| 36 | [Những cuộc phiêu lưu của Tom Sawyer](../../../data/book/mark-twain-the-adventures-of-tom-sawyer.json) | 01/08/2025 | 330k |  |  |
| 37 | [Những cuộc phiêu lưu của Tom Sawyer](../../../data/book/mark-twain-the-adventures-of-tom-sawyer.json) | 02/07/2025 | 110k | - |  |
| 38 | [Khu vườn bí mật](../../../data/book/frances-hodgson-burnett-the-secret-garden.json) | 01/07/2025 | 110k | - |  |
| 39 | [Trong gia đình](../../../data/book/hector-malot-en-famille.json) | 01/07/2025 | 120k | - |  |
| 40 | [Gia đình Robinson Thụy Sỹ](../../../data/book/johann-david-wyss-der-schweizerische-robinson.json) | 01/07/2025 | 120k | - |  |
| 41 | [Về với gia đình](../../../data/book/hector-malot-romain-kalbris.json) | 10/06/2025 | 320k |  |  |
| 42 | [Toán học - Khái lược những tư tưởng lớn](../../../data/book/dk-toan-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 15/04/2025 | 450k | - |  |
| 43 | [Kho tàng truyện cổ tích Việt Nam](../../../data/book/nguyen-dong-chi-kho-tang-truyen-co-tich-viet-nam.json) | 09/04/2025 | 1200k | - |  |
| 44 | [Về với gia đình](../../../data/book/hector-malot-romain-kalbris.json) | 20/03/2025 | 100k | - |  |
| 45 | [Phía Tây Không Có Gì Lạ](../../../data/book/erich-maria-remarque-im-westen-nichts-neues.json) | 2025 | 100k | - |  |
| 46 | [Sách Tết Ất Tỵ 2025](../../../data/book/ho-anh-thai-sach-tet-at-ty-2025.json) | 06/12/2024 | 419k |  |  |
| 47 | [Thế chiến II - Khái lược những tư tưởng lớn](../../../data/book/dk-the-chien-ii-khai-luoc-nhung-tu-tuong-lon.json) | 02/12/2024 | 450k | - |  |
| 48 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 07/10/2024 | 200k | - |  |
| 49 | [Lịch Sử Việt Nam Bằng Hình](../../../data/book/dong-a-the-illustrated-history-of-vietnam.json) | 06/09/2024 | 900k | - |  |
| 50 | [Gia đình Robinson Thụy Sỹ](../../../data/book/johann-david-wyss-der-schweizerische-robinson.json) | 10/07/2024 | 350k |  |  |
| 51 | [Trên sa mạc và trong rừng thẳm](../../../data/book/henryk-sienkiewicz-w-pustyni-i-w-puszczy.json) | 10/07/2024 | 420k |  |  |
| 52 | [Tâm Hồn Cao Thượng](../../../data/book/edmondo-de-amicis-cuore.json) | 10/07/2024 | 400k |  |  |
| 53 | [Nghìn Lẻ Một Đêm](../../../data/book/antoine-galland-nghin-le-mot-dem.json) | 05/07/2024 | 100k | - |  |
| 54 | [Bách khoa toàn thư biểu tượng và hoa văn Mật Tạng](../../../data/book/robert-beer-the-encyclopedia-of-tibetan-symbols-and-motifs.json) | 04/07/2024 | 690k | - |  |
| 55 | [Truyện Cổ Grimm](../../../data/book/jacob-ludwig-karl-grimm-kinder-und-hausmarchen.json) | 02/07/2024 | 180k | - |  |
| 56 | [Gió đùa trong liễu](../../../data/book/kenneth-grahame-the-wind-in-the-willows.json) | 06/03/2024 | 100k | - |  |
| 57 | [Sinh thái học - Khái lược những tư tưởng lớn](../../../data/book/dk-sinh-thai-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/02/2024 | 450k | - |  |
| 58 | [Sinh học - Khái lược những tư tưởng lớn](../../../data/book/dk-sinh-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/02/2024 | 450k | - |  |
| 59 | [Thiên văn học - Khái lược những tư tưởng lớn](../../../data/book/dk-thien-van-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/02/2024 | 450k | - |  |
| 60 | [Không Gia Đình](../../../data/book/hector-malot-sans-famille.json) | 23/12/2023 | 180k | - |  |
| 61 | [Heidi](../../../data/book/johanna-spyri-heidi.json) | 23/12/2023 | 100k | - |  |
| 62 | [Alice ở xứ sở diệu kì & Alice ở xứ sở trong gương](../../../data/book/lewis-carroll-alices-adventures-in-wonderland.json) | 18/12/2023 | 100k | - |  |
| 63 | [Sách Tết Giáp Thìn 2024](../../../data/book/ho-anh-thai-sach-tet-giap-thin-2024.json) | 05/12/2023 | 399k |  |  |
| 64 | [Ông Trùm Cuối Cùng](../../../data/book/mario-puzo-the-last-don.json) | 14/10/2023 | 230k | - |  |
| 65 | [Cha con Giáo hoàng](../../../data/book/mario-puzo-the-family.json) | 14/10/2023 | 200k | - |  |
| 66 | [Luật im lặng](../../../data/book/mario-puzo-omerta.json) | 04/10/2023 | 150k | - |  |
| 67 | [Đất máu Sicily](../../../data/book/mario-puzo-the-sicilian.json) | 04/10/2023 | 180k | - |  |
| 68 | [Y học - Khái lược những tư tưởng lớn](../../../data/book/dk-y-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 06/09/2023 | 450k | - |  |
| 69 | [Kinh doanh - Khái lược những tư tưởng lớn](../../../data/book/dk-kinh-doanh-khai-luoc-nhung-tu-tuong-lon.json) | 02/08/2023 | 450k | - |  |
| 70 | [Kho tàng truyện cổ tích Việt Nam](../../../data/book/nguyen-dong-chi-kho-tang-truyen-co-tich-viet-nam.json) | 19/07/2023 | 680k | - |  |
| 71 | [Hai vạn dặm dưới biển](../../../data/book/jules-verne-vingt-mille-lieues-sous-les-mers.json) | 29/06/2023 | 110k | - |  |
| 72 | [Đảo giấu vàng](../../../data/book/robert-louis-stevenson-treasure-island.json) | 29/06/2023 | 100k | - |  |
| 73 | [Công Chúa Nhỏ](../../../data/book/frances-hodgson-burnett-a-little-princess.json) | 29/06/2023 | 100k | - |  |
| 74 | [Alice ở xứ sở diệu kì & Alice ở xứ sở trong gương](../../../data/book/lewis-carroll-alices-adventures-in-wonderland.json) | 09/06/2023 | 100k | - |  |
| 75 | [Việt Nam Văn Hoá Sử Cương](../../../data/book/dao-duy-anh-viet-nam-van-hoa-su-cuong.json) | 09/06/2023 | 390k | - |  |
| 76 | [Bản Du Ca Cuối Cùng](../../../data/book/erich-maria-remarque-liebe-deinen-nachsten.json) | 09/06/2023 | 110k | - |  |
| 77 | [Tổng thống K. thứ tư](../../../data/book/mario-puzo-the-fourth-k.json) | 09/06/2023 | 200k |  |  |
| 78 | [Đấu trường u ám](../../../data/book/mario-puzo-the-dark-arena.json) | 09/06/2023 | 150k | - |  |
| 79 | [Đất tiền đất bạc](../../../data/book/mario-puzo-the-fortunate-pilgrim.json) | 09/06/2023 | 150k | - |  |
| 80 | [Dại thì chết](../../../data/book/mario-puzo-fools-die.json) | 09/06/2023 | 250k | - |  |
| 81 | [Luật pháp - Khái lược những tư tưởng lớn](../../../data/book/dk-luat-phap-khai-luoc-nhung-tu-tuong-lon.json) | 01/06/2023 | 450k | - |  |
| 82 | [Thống Khổ Và Phiêu Linh](../../../data/book/irving-stone-the-agony-and-the-ecstasy-a-biographical-novel-of-michelangelo.json) | 01/06/2023 | 500k | - |  |
| 83 | [Thái Bình Thiên Quốc diễn nghĩa](../../../data/book/hoang-tieu-phoi-hong-xiu-quan-yan-yi.json) | 01/06/2023 | 420k | - |  |
| 84 | [Kinh tế học - Khái lược những tư tưởng lớn](../../../data/book/dk-kinh-te-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 25/05/2023 | 450k | - |  |
| 85 | [Tâm lí học - Khái lược những tư tưởng lớn](../../../data/book/dk-tam-li-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 25/04/2023 | 450k | - |  |
| 86 | [Hành Trình Thám Hiểm Đông Dương](../../../data/book/francis-garnier-voyage-dexploration-en-indo-chine.json) | 21/03/2023 | 790k |  |  |
| 87 | [Peter Pan](../../../data/book/j-m-barrie-peter-and-wendy.json) | 28/02/2023 | 450k | - |  |
| 88 | [Câu chuyện nghệ thuật](../../../data/book/susie-hodge-the-short-story-of-art.json) | 16/02/2023 | 300k | - |  |
| 89 | [Những Người Khốn Khổ](../../../data/book/victor-hugo-les-miserables.json) | 2023 | 660k | - |  |
| 90 | [Truyện loài vật](../../../data/book/ernest-seton-thompson-wild-animals-i-have-known.json) | 2023 | 150k | - |  |
| 91 | [Sự tích các loài vật](../../../data/book/rudyard-kipling-just-so-stories.json) | 2023 | 70k | - |  |
| 92 | [Ngựa ô yêu dấu](../../../data/book/anna-sewell-black-beauty.json) | 2023 | 100k | - |  |
| 93 | [Đôi Lứa Xứng Đôi - Nửa Đêm - Cười](../../../data/book/nam-cao-doi-lua-xung-doi-nua-dem-cuoi.json) | 21/12/2022 | 360k |  |  |
| 94 | [Quả Dưa Đỏ](../../../data/book/nguyen-trong-thuat-qua-dua-do.json) | 21/12/2022 | 390k |  |  |
| 95 | [Tây du ký](../../../data/book/ngo-thua-an-tay-du-ky.json) | 06/12/2022 | 650k | - |  |
| 96 | [Những Trận Chiến Thay Đổi Lịch Sử](../../../data/book/dk-nhung-tran-chien-thay-doi-lich-su.json) | 23/11/2022 | 500k | - |  |
| 97 | [Hiệp sĩ Thánh chiến](../../../data/book/henryk-sienkiewicz-krzyzacy.json) | 22/09/2022 | 450k | - |  |
| 98 | [Lịch Sử Khoa Học - Bách Khoa Thư Các Khám Phá Thay Đổi Thế Giới](../../../data/book/dk-lich-su-khoa-hoc-bach-khoa-thu-cac-kham-pha-thay-doi-the-gioi.json) | 13/09/2022 | 620k | - |  |
| 99 | [Bá tước Monte-Cristo](../../../data/book/alexandre-dumas-le-comte-de-monte-cristo.json) | 23/08/2022 | 590k | - |  |
| 100 | [Đại Việt Sử Ký Toàn Thư](../../../data/book/nhieu-tac-gia-dai-viet-su-ky-toan-thu.json) | 09/08/2022 | 2tr500k | - |  |
| 101 | [Nhà Thờ Đức Bà Paris](../../../data/book/victor-hugo-notre-dame-de-paris.json) | 03/08/2022 | 650k | - |  |
| 102 | [Gió Đầu Mùa & Hà Nội Băm Sáu Phố Phường](../../../data/book/thach-lam-gio-dau-mua-ha-noi-bam-sau-pho-phuong.json) | 27/07/2022 | 160k |  |  |
| 103 | [Triết học - Khái lược những tư tưởng lớn](../../../data/book/dk-triet-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 25/07/2022 | 390k | - |  |
| 104 | [Ông Già Và Biển Cả](../../../data/book/ernest-hemingway-the-old-man-and-the-sea.json) | 25/07/2022 | 200k |  |  |
| 105 | [Con Bim Trắng Tai Đen](../../../data/book/gavriil-troyepolsky-con-bim-trang-tai-den.json) | 21/07/2022 | 320k | - |  |
| 106 | [Gatsby vĩ đại](../../../data/book/f-scott-fitzgerald-the-great-gatsby.json) | 18/07/2022 | 280k | - |  |
| 107 | [Boxset 5 tiểu thuyết của Mario Puzo](../../../data/book/mario-puzo-boxset-5-tieu-thuyet.json) | 07/06/2022 | 665k | - |  |
| 108 | [Xã hội học - Khái lược những tư tưởng lớn](../../../data/book/dk-xa-hoi-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 31/05/2022 | 450k | - |  |
| 109 | [Nữ quyền - Khái lược những tư tưởng lớn](../../../data/book/dk-nu-quyen-khai-luoc-nhung-tu-tuong-lon.json) | 31/05/2022 | 450k | - |  |
| 110 | [Nhà văn: Cuộc đời và tác phẩm](../../../data/book/dk-writers-their-lives-and-works.json) | 20/05/2022 | 750k | - |  |
| 111 | [Hoàng Tử Bé](../../../data/book/antoine-de-saint-exupery-le-petit-prince.json) | 22/04/2022 | 260k | - |  |
| 112 | [Văn học - Khái lược những tư tưởng lớn](../../../data/book/dk-van-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 14/02/2022 | 390k | - |  |
| 113 | [Ngụ Ngôn La Fontaine](../../../data/book/la-fontaine-the-fables-of-la-fontaine.json) | 01/01/2022 | 1tr100k |  |  |
| 114 | [Du ký Phan Quang - Tiếc nuối hoa hồng](../../../data/book/phan-quang-du-ky-tiec-nuoi-hoa-hong.json) | 2022 | 450k | - |  |
| 115 | [Bách Khoa Lịch Sử Thế Giới](../../../data/book/jane-bingham-the-internet-linked-encyclopedia-of-world-history.json) | 2022 | 550k | - |  |
| 116 | [Thần thoại Hy Lạp](../../../data/book/nguyen-van-khoa-than-thoai-hy-lap.json) | 2022 | 255k | - |  |
| 117 | [Thương Nhớ Mười Hai](../../../data/book/vu-bang-thuong-nho-muoi-hai.json) | 07/12/2021 | 350k |  |  |
| 118 | [Bỉ vỏ](../../../data/book/nguyen-hong-bi-vo.json) | 07/12/2021 | 320k |  |  |
| 119 | [Nanh Trắng](../../../data/book/jack-london-white-fang.json) | 07/12/2021 | 80k | - |  |
| 120 | [Oliver Twist](../../../data/book/charles-dickens-oliver-twist.json) | 07/12/2021 | 150k | - |  |
| 121 | [Túp lều bác Tom](../../../data/book/harriet-beecher-stowe-uncle-toms-cabin.json) | 07/12/2021 | 120k | - |  |
| 122 | [Tam Quốc Diễn Nghĩa](../../../data/book/la-quan-trung-tam-quoc-dien-nghia.json) | 02/11/2021 | 690k | - |  |
| 123 | [Nghìn Lẻ Một Đêm](../../../data/book/antoine-galland-nghin-le-mot-dem.json) | 01/11/2021 | 990k | - |  |
| 124 | [Mahabharata Bằng Hình - Thiên Sử Thi Vĩ Đại Nhất Của Ấn Độ](../../../data/book/dk-mahabharata-bang-hinh-thien-su-thi-vi-dai-nhat-cua-an-do.json) | 01/10/2021 | 720k | - |  |
| 125 | [Việt Nam Sử Lược](../../../data/book/tran-trong-kim-viet-nam-su-luoc.json) | 06/07/2021 | 660k | - |  |
| 126 | [Khoa học - Khái lược những tư tưởng lớn](../../../data/book/dk-khoa-hoc-khai-luoc-nhung-tu-tuong-lon.json) | 01/06/2021 | 450k | - |  |
| 127 | [Nghệ thuật - Khái lược những tư tưởng lớn](../../../data/book/dk-nghe-thuat-khai-luoc-nhung-tu-tuong-lon.json) | 26/05/2021 | 450k | - |  |
| 128 | [Napoléon Bonaparte](../../../data/book/adam-zamoyski-napoleon-a-life.json) | 05/05/2021 | 590k |  |  |
| 129 | [Cuốn theo chiều gió](../../../data/book/margaret-mitchell-gone-with-the-wind.json) | 30/03/2021 | 630k |  |  |
| 130 | [Truyện Cổ Grimm](../../../data/book/jacob-ludwig-karl-grimm-kinder-und-hausmarchen.json) | 09/03/2021 | 990k | - |  |
| 131 | [Người Kép Già](../../../data/book/kim-lan-nguoi-kep-gia.json) | 06/02/2021 | 360k |  |  |
| 132 | [Những Nhà Lãnh Đạo Thay Đổi Lịch Sử](../../../data/book/dk-nhung-nha-lanh-dao-thay-doi-lich-su.json) | 15/01/2021 | 390k | - |  |
| 133 | [Những Nhà Khoa Học Thay Đổi Lịch Sử](../../../data/book/dk-nhung-nha-khoa-hoc-thay-doi-lich-su.json) | 06/01/2021 | 390k | - |  |
| 134 | [Bố Già](../../../data/book/mario-puzo-the-godfather.json) | 2021 | 250 | - |  |
| 135 | [Đảo Mộng Mơ](../../../data/book/nguyen-nhat-anh-dao-mong-mo.json) | 31/12/2020 | 200k | - |  |
| 136 | [Những Cậu Con Trai Phố Pál](../../../data/book/molnar-ferenc-a-pal-utcai-fiuk.json) | 31/08/2020 | 215k | - |  |
| 137 | [Truyện ngắn Nguyễn Huy Thiệp](../../../data/book/nguyen-huy-thiep-truyen-ngan-nguyen-huy-thiep.json) | 10/08/2020 | 450k |  |  |
| 138 | [Đông Dương Xinh Đẹp Và Kỳ Vĩ](../../../data/book/pierre-dieulefils-indo-chine-pittoresque-monumentale.json) | 31/07/2020 | 680k |  |  |
| 139 | [Số Đỏ](../../../data/book/vu-trong-phung-so-do.json) | 27/07/2020 | 320k |  |  |
| 140 | [Lũ trẻ đường ray](../../../data/book/e-nesbit-the-railway-children.json) | 13/06/2020 | 90k | - |  |
| 141 | [Trên sa mạc và trong rừng thẳm](../../../data/book/henryk-sienkiewicz-w-pustyni-i-w-puszczy.json) | 13/06/2020 | 120k | - |  |
| 142 | [Heidi](../../../data/book/johanna-spyri-heidi.json) | 03/06/2020 | 280k | - |  |
| 143 | [Tam Quốc Diễn Nghĩa](../../../data/book/la-quan-trung-tam-quoc-dien-nghia.json) | 26/05/2020 | 390k | - |  |
| 144 | [Một chiến dịch ở Bắc Kỳ](../../../data/book/charles-edouard-hocquard-mot-chien-dich-o-bac-ky.json) | 18/05/2020 | 600k | - |  |
| 145 | [Quo Vadis](../../../data/book/henryk-sienkiewicz-quo-vadis.json) | 30/03/2020 | 350k | - |  |
| 146 | [Hoa tuylip đen](../../../data/book/alexandre-dumas-la-tulipe-noire.json) | 27/02/2020 | 100k | - |  |
| 147 | [Những Cuốn Sách Thay Đổi Lịch Sử](../../../data/book/michael-collins-remarkable-books.json) | 10/02/2020 | 390k | - |  |
| 148 | [Khát Vọng Sống](../../../data/book/irving-stone-lust-for-life.json) | 05/02/2020 | 268k | - |  |
| 149 | [Những tấm lòng cao cả](../../../data/book/edmondo-de-amicis-cuore.json) | 16/01/2020 | 110k | - |  |
| 150 | [Con Bim Trắng Tai Đen](../../../data/book/gavriil-troyepolsky-con-bim-trang-tai-den.json) | 16/01/2020 | 100k | - |  |
| 151 | [Robinson Crusoe](../../../data/book/daniel-defoe-robinson-crusoe.json) | 07/01/2020 | 260k | - |  |
| 152 | [Ba Người Lính Ngự Lâm](../../../data/book/alexandre-dumas-les-trois-mousquetaires.json) | 2020 | 250k | - |  |
| 153 | [Truyện trẻ con](../../../data/book/charles-perrault-histoires-ou-contes-du-temps-passe.json) | 19/12/2019 | 180k | - |  |
| 154 | [Sự thật trần trụi](../../../data/book/mike-tyson-undisputed-truth.json) | 18/12/2019 | 169k | - |  |
| 155 | [Sách Tết Canh Tý 2020](../../../data/book/ho-anh-thai-sach-tet-canh-ty-2020.json) | 05/12/2019 | 288k |  |  |
| 156 | [Thiên hoàng Minh Trị](../../../data/book/donald-keene-emperor-of-japan-meiji-and-his-world-1852-1912.json) | 04/11/2019 | 350k | - |  |
| 157 | [Vụ án viên nhộng xanh](../../../data/book/john-dickson-carr-the-problem-of-the-green-capsule.json) | 24/10/2019 | 100k | - |  |
| 158 | [Chiếc bản lề cong](../../../data/book/john-dickson-carr-the-crooked-hinge.json) | 24/10/2019 | 90k | - |  |
| 159 | [Người rỗng](../../../data/book/john-dickson-carr-the-hollow-man.json) | 24/10/2019 | 100k | - |  |
| 160 | [Lịch Sử Quân Sự - Bách Khoa Thư Các Loại Vũ Khí Định Hình Thế Giới](../../../data/book/dk-lich-su-quan-su-bach-khoa-thu-cac-loai-vu-khi-dinh-hinh-the-gioi.json) | 30/08/2019 | 550k | - |  |
| 161 | [Liêu Trai Chí Dị](../../../data/book/bo-tung-linh-liao-zhai-zhi-yi.json) | 30/08/2019 | 720k | - |  |
| 162 | [Kim Bình Mai](../../../data/book/lan-lang-tieu-tieu-sinh-jin-ping-mei.json) | 30/08/2019 | 390k | - |  |
| 163 | [Kiêu hãnh và định kiến](../../../data/book/jane-austen-pride-and-prejudice.json) | 12/06/2019 | 200k |  |  |
| 164 | [Những ngôi sao Eger](../../../data/book/gardonyi-geza-egri-csillagok.json) | 12/06/2019 | 260k | - |  |
| 165 | [Anh em nhà Karamazov](../../../data/book/fyodor-dostoevsky-anh-em-nha-karamazov.json) | 11/06/2019 | 350k | - |  |
| 166 | [Thủy Hử](../../../data/book/thi-nai-am-thuy-hu.json) | 09/04/2019 | 320k | - |  |
| 167 | [Tam Quốc Diễn Nghĩa](../../../data/book/la-quan-trung-tam-quoc-dien-nghia.json) | 09/04/2019 | 390k | - |  |
| 168 | [Tam Quốc Diễn Nghĩa](../../../data/book/la-quan-trung-tam-quoc-dien-nghia.json) | 09/04/2019 | 550k | - |  |
| 169 | [Tôn giáo - Khái lược những tư tưởng lớn](../../../data/book/dk-ton-giao-khai-luoc-nhung-tu-tuong-lon.json) | 07/03/2019 | 390k | - |  |
| 170 | [Chính trị - Khái lược những tư tưởng lớn](../../../data/book/dk-chinh-tri-khai-luoc-nhung-tu-tuong-lon.json) | 07/03/2019 | 450k | - |  |
| 171 | [Không Gia Đình](../../../data/book/hector-malot-sans-famille.json) | 23/01/2019 | 200k | - |  |
| 172 | [Răng sư tử](../../../data/book/yen-ba-rang-su-tu.json) | 04/01/2019 | 250k |  |  |
| 173 | [Hán Sở Diễn Nghĩa](../../../data/book/chan-vi-han-so-dien-nghia.json) | 2019 | 199k | - |  |
| 174 | [Túp lều bác Tom](../../../data/book/harriet-beecher-stowe-uncle-toms-cabin.json) | 13/11/2018 | 86k | - |  |
| 175 | [Sự tích các loài vật](../../../data/book/rudyard-kipling-just-so-stories.json) | 13/11/2018 | 36k | - |  |
| 176 | [Đảo giấu vàng](../../../data/book/robert-louis-stevenson-treasure-island.json) | 13/11/2018 | 60k | - |  |
| 177 | [Những cuộc phiêu lưu của Tom Sawyer](../../../data/book/mark-twain-the-adventures-of-tom-sawyer.json) | 13/11/2018 | 72k | - |  |
| 178 | [Heidi](../../../data/book/johanna-spyri-heidi.json) | 13/11/2018 | 57k | - |  |
| 179 | [Công Chúa Nhỏ](../../../data/book/frances-hodgson-burnett-a-little-princess.json) | 13/11/2018 | 60k | - |  |
| 180 | [Tiếng gọi của Hoang Dã](../../../data/book/jack-london-the-call-of-the-wild.json) | 09/11/2018 | 90k | - |  |
| 181 | [Ông Già Khottabych](../../../data/book/lazar-lagin-ong-gia-khottabych.json) | 09/11/2018 | 120k | - |  |
| 182 | [Lịch sử tự nhiên - Bách khoa thư bằng hình về vạn vật trên trái đất](../../../data/book/dk-natural-history.json) | 06/11/2018 | 690k | - |  |
| 183 | [Arsène Lupin – Quý ông kẻ trộm](../../../data/book/maurice-leblanc-arsene-lupin-gentleman-cambrioleur.json) | 05/11/2018 | 95k | - |  |
| 184 | [Arsène Lupin đối đầu Herlock Sholmès](../../../data/book/maurice-leblanc-arsene-lupin-contre-herlock-sholmes.json) | 05/11/2018 | 100k | - |  |
| 185 | [Nhật ký Anne Frank](../../../data/book/anne-frank-het-achterhuis.json) | 26/10/2018 | 100k | - |  |
| 186 | [Vòng quanh thế giới trong 80 ngày](../../../data/book/jules-verne-le-tour-du-monde-en-quatre-vingts-jours.json) | 22/10/2018 | 80k | - |  |
| 187 | [Trà hoa nữ](../../../data/book/alexandre-dumas-fils-la-dame-aux-camelias.json) | 22/10/2018 | 100k | - |  |
| 188 | [Tom Sawyer trên khinh khí cầu & Tom Sawyer làm thám tử](../../../data/book/mark-twain-tom-sawyer-abroad-tom-sawyer-detective.json) | 22/10/2018 | 70k | - |  |
| 189 | [Sáu ngày của Thần Ưng](../../../data/book/james-grady-six-days-of-the-condor.json) | 22/10/2018 | 60k | - |  |
| 190 | [Hảo hán nơi Trảng cát](../../../data/book/jorge-amado-capitaes-da-areia.json) | 22/10/2018 | 100k | - |  |
| 191 | [Đất dữ](../../../data/book/jorge-amado-terras-do-sem-fim.json) | 22/10/2018 | 79k | - |  |
| 192 | [Gulliver du kí](../../../data/book/jonathan-swift-gullivers-travels.json) | 22/10/2018 | 100k | - |  |
| 193 | [Ivanhoe](../../../data/book/walter-scott-ivanhoe.json) | 22/10/2018 | 120k | - |  |
| 194 | [Keeper](../../../data/book/kathi-appelt-keeper.json) | 22/10/2018 | 100k | - |  |
| 195 | [Hội chợ phù hoa](../../../data/book/wm-thackeray-vanity-fair.json) | 22/10/2018 | 190k | - |  |
| 196 | [Tick Tock](../../../data/book/james-patterson-tick-tock.json) | 22/10/2018 | 100k | - |  |
| 197 | [Trong gia đình](../../../data/book/hector-malot-en-famille.json) | 22/10/2018 | 100k | - |  |
| 198 | [Gió đùa trong liễu](../../../data/book/kenneth-grahame-the-wind-in-the-willows.json) | 22/10/2018 | 160k | - |  |
| 199 | [Ben-Hur](../../../data/book/lewis-wallace-ben-hur-a-tale-of-the-christ.json) | 22/10/2018 | 80k | - |  |
| 200 | [Con lừa và tôi](../../../data/book/juan-ramon-jimenez-platero-y-yo.json) | 22/10/2018 | 60k | - |  |
| 201 | [Hai năm trên hoang đảo](../../../data/book/jules-verne-deux-ans-de-vacances.json) | 20/10/2018 | 108k | - |  |
| 202 | [Bọn làm bạc giả](../../../data/book/andre-gide-les-faux-monnayeurs.json) | 20/10/2018 | 100k | - |  |
| 203 | [Bóng Tối Thiên Đường](../../../data/book/erich-maria-remarque-schatten-im-paradies.json) | 19/10/2018 | 85k | - |  |
| 204 | [Thời Gian Để Sống Và Thời Gian Để Chết](../../../data/book/erich-maria-remarque-zeit-zu-leben-und-zeit-zu-sterben.json) | 19/10/2018 | 100k | - |  |
| 205 | [Đường Về](../../../data/book/erich-maria-remarque-der-weg-zuruck.json) | 19/10/2018 | 70k | - |  |
| 206 | [Bia Mộ Đen](../../../data/book/erich-maria-remarque-der-schwarze-obelisk.json) | 19/10/2018 | 75k | - |  |
| 207 | [Ba Người Bạn](../../../data/book/erich-maria-remarque-drei-kameraden.json) | 19/10/2018 | 150k | - |  |
| 208 | [Hòn đảo của tiến sĩ Moreau](../../../data/book/hg-wells-the-island-of-doctor-moreau.json) | 19/10/2018 | 60k | - |  |
| 209 | [Chiến tranh giữa các hành tinh](../../../data/book/hg-wells-the-war-of-the-worlds.json) | 19/10/2018 | 80k | - |  |
| 210 | [Người vô hình](../../../data/book/hg-wells-the-invisible-man.json) | 19/10/2018 | 80k | - |  |
| 211 | [Cỗ máy thời gian](../../../data/book/hg-wells-the-time-machine.json) | 19/10/2018 | 60k | - |  |
| 212 | [Đỉnh Gió Hú](../../../data/book/emily-jane-bronte-wuthering-heights.json) | 18/10/2018 | 100k | - |  |
| 213 | [Đông Chu Liệt Quốc](../../../data/book/phung-mong-long-dong-chu-liet-quoc.json) | 18/10/2018 | 600k | - |  |
| 214 | [Không Gia Đình](../../../data/book/hector-malot-sans-famille.json) | 18/10/2018 | 150k | - |  |
| 215 | [Đông Chu Liệt Quốc](../../../data/book/phung-mong-long-dong-chu-liet-quoc.json) | 18/10/2018 | 750k | - |  |
| 216 | [Tôn Tử Binh Pháp](../../../data/book/ton-tu-ton-tu-binh-phap.json) | 04/11/2017 | 160k | - |  |
| 217 | [Quân Vương](../../../data/book/niccolo-machiavelli-il-principe.json) | 04/11/2017 | 160k | - |  |
| 218 | [Truyện Kiều](../../../data/book/nguyen-du-truyen-kieu.json) | 01/11/2017 | 250k | - |  |
| 219 | [Lục Vân Tiên](../../../data/book/nguyen-dinh-chieu-luc-van-tien.json) | 01/11/2017 | 235k | - |  |
| 220 | [Lịch Sử Thế Giới: Chân Dung Nhân Loại Theo Dòng Sự Kiện](../../../data/book/dk-lich-su-the-gioi-lich-su-the-gioi-chan-dung-nhan-loai-theo-dong-su-kien.json) | 2017 | 590k | - |  |
| 221 | [Khải Hoàn Môn](../../../data/book/erich-maria-remarque-arc-de-triomphe.json) | 2017 | 120k | - |  |
| 222 | [Văn Mới 5 Năm 2011-2015](../../../data/book/nhieu-tac-gia-van-moi-5-nam-2011-2015.json) | 2015 | 159k | - |  |
| 223 | [Bách Khoa Tri Thức Bằng Hình](../../../data/book/nhieu-tac-gia-bach-khoa-tri-thuc-bang-hinh.json) | 2015 | 599k | - |  |
| 224 | [Văn mới 2013 - 2014](../../../data/book/nhieu-tac-gia-van-moi-2013-2014.json) | 2014 | 120k | - |  |
| 225 | [Văn mới 2012 - 2013](../../../data/book/nhieu-tac-gia-van-moi-2012-2013.json) | 2013 | 100k | - |  |
| 226 | [Văn mới 2010 - 2011](../../../data/book/nhieu-tac-gia-van-moi-2010-2011.json) | 2011 | 86k | - |  |
| 227 | [Văn mới 2009 - 2010](../../../data/book/nhieu-tac-gia-van-moi-2009-2010.json) | 2010 | 68k | - |  |
