---
version: 1
slug: "kim-dung-index-html"
primary_target: "kim-dung/index.html"
related_targets: []
---

# Trang Kim Dung (/kim-dung/)

- **Phạm vi:** một trang duy nhất `/kim-dung/`. Không có trang con.
- **Mode:** experience.
- **Người xem:** người chưa đọc Kim Dung, phần lớn vào từ link Facebook, trên điện thoại.
- **Việc của trang:** kể bằng scroll cho người xem thấy Kim Dung viết những bộ nào, các bộ nối với nhau ra sao, và nên bắt đầu đọc từ bộ nào. Đo bằng lượt chia sẻ và khách mới.
- **Ràng buộc:** không giống wiki, không chậm hay nặng trên điện thoại, không lộ kết cục, không giống trang phim hay game. Tranh thuỷ mạc theo skill `ink-wash-art` (repo `../paint.biacung.com`). Trên điện thoại chỉ cuộn dọc. Mỗi chương có neo URL, giữ vị trí khi quay lại, có mục lục để nhảy.

## Direction contract

**THESIS:** Một sân khấu thuỷ mạc cố định phủ kín màn hình. Chữ của từng chương trôi qua bên trên. Dưới đáy, một thanh trường kiếm nằm dọc dòng thời gian, mũi kiếm chỉ đúng năm trong truyện; cuộn tới đâu kiếm trượt tới đó, từ Xuân Thu tới đời Càn Long. Kim Dung thành danh với kiếm và chưởng, nên khí cụ ấy là thứ dẫn đường. Các mạch nối giữa các bộ là những nét mực cong nối các mốc trên dòng thời gian, sáng lên khi chương nói tới.

**OWN-WORLD:** Giấy dó ngả màu trà, mực tàu nhiều độ đậm nhạt. Tranh ba lớp xa gần, camera trôi chậm trong một chương rồi chuyển sang tranh của bộ kế tiếp. Chữ đặt ở phần trời trống của tranh, sau chữ là vệt giấy mờ, không có hộp. Đỏ son chỉ dùng cho chấm "đang ở đây" và mối nối đang nói tới. Nét liền là mối nối trong truyện nói thẳng, nét đứt là chỉ có ở một bản hoặc do người đọc suy ra.

**STORY:** Mở đầu là núi Hoa Sơn trống và tên trang. Chương đầu cho thấy thứ tự viết khác thứ tự trong truyện: 15 chữ đầu tên truyện xếp theo năm viết, rồi trượt về đúng năm trong truyện. Sau đó thanh kiếm đi qua từng thời; mỗi chương có một tiêu đề là một điều cụ thể (không phải nhãn), một hai đoạn ngắn kể bộ đó mở đầu thế nào, không lộ kết. Ở các chương mạch nối, nét mực nối hai bộ sáng lên. Gần cuối, dòng thời gian nâng lên giữa màn hình thành tấm bản đồ đủ các mạch. Cuối trang là ba lối vào "Bắt đầu từ đâu" và câu đối 14 chữ, mỗi chữ quay về chương của bộ ấy.

**FIRST VIEWPORT:** Trên điện thoại 390×844:
- Tranh Hoa Sơn phủ kín màn hình, núi ở nửa dưới, trời trống ở nửa trên.
- Thanh trên mảnh: "Bìa Cứng" bên trái, "Mục lục" bên phải.
- Tiêu đề "Kiếm hiệp Kim Dung" cỡ lớn ở góc trên trái, dưới là câu: *Mười lăm bộ truyện, xếp theo dòng thời gian, liền mạch như một cuộn tranh.*
- Một câu chỉ cách đọc: cuộn xuống thì thanh kiếm dưới đáy đi theo năm trong truyện.
- Nút "Rút kiếm" tới chương đầu.
- Đáy màn hình: dải thời gian với thanh kiếm còn nằm trong vỏ, chỉ ló mũi.

Trên desktop, chữ ở cột trái rộng khoảng 34rem.

**FORM:** seed: none (pinned). Người dùng chốt bằng lời: "gói gọn thành một trang /kim-dung/, làm theo cách trên" (cách kể của trang tham khảo: một sân khấu cố định, một trục thời gian câu chuyện, tiêu đề là điều tìm ra, thanh trạng thái sống, mục lục các trạm), và "thay "quả bóng" bằng "thanh trường kiếm"... dùng các khí cụ đó là điều hướng". Hình thức: scrollytelling một sân khấu, một trục thời gian, thanh kiếm làm con trỏ năm.

**FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Quyết định còn mở

- Font: Be Vietnam Pro đậm cho tiêu đề (nét chữ Việt, đồng bộ biacung.com), Yuji Boku cho chữ Hán. Xét lại ở phần soát hoàn thiện.
