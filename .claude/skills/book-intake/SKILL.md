---
name: book-intake
description: "Nhập trọn sách từ tin phát hành/ảnh: tra nguồn, lập nháp, lưu qua form book-input bằng script Playwright, xử lý ảnh và kiểm tra UI. Cập nhật sách đã có khi người dùng yêu cầu; chỉ dừng ở nháp nếu được chỉ định."
disable-model-invocation: true
---

# Nhập sách

Đọc [workflow](references/book-intake-workflow.md) trước khi làm; lệnh chạy từ repo root. Luồng mặc định: đọc raw → bổ sung dữ kiện còn thiếu → xử lý ảnh → preview và lưu một lần qua form bằng `script/book-form.js` → xác nhận detail đúng sách/edition → cleanup. Tự hoàn tất, không đòi người dùng điền schema hoặc duyệt từng bước.

**Bắt buộc lưu qua form `book-input`:** mọi thao tác nhập mới và cập nhật thông tin sách phải đi qua `/book-input.html`, xem preview rồi bấm nút lưu của form, điều khiển bằng `script/book-form.js` (Playwright + Google Chrome cài sẵn; cách dùng ở [book-batch-input](../book-batch-input/SKILL.md)). Form là nguồn quy tắc thống nhất về chuẩn hóa, ID và đồng bộ dữ liệu. Không gọi API ghi trực tiếp, kể cả `fetch`/POST trong file `--fill`, không dùng shell/script khác hoặc sửa JSON chính thức để thay bước lưu form. Script lỗi, không mở được Chrome hoặc thiếu server thì báo ngay lỗi thực tế, giữ nháp và dừng nhập/lưu; không tự chuyển sang API, Chrome MCP hay công cụ khác. CLI còn lại chỉ phục vụ chuẩn bị nháp/asset và các bước kiểm tra, sắp xếp đã có trong workflow.

- **Sách mới:** một tựa mỗi lượt, đầu vào/nháp tại `data/_raw/`. Tiếp tục nháp đang dở của cùng lượt, không nhập trùng.
- **Book ID:** dùng tên tác giả và tựa gốc đã xác minh khi tạo được slug Latin; sách có tựa gốc tiếng Anh phải dùng tựa đó, không mặc định tựa Việt. Không tự dịch ngược để tạo tên tiếng Anh. Không đổi hàng loạt ID cũ.
- **Gộp/tách edition:** gộp V20 và S80 của cùng ấn bản Đông A thành một edition `S100`, kể cả khi khác chất liệu bìa. Dùng giá S80 làm `cover_price`, ghi giá và quy cách hai bản trong `detail`, giữ mọi Format liên quan và hợp nhất ảnh không trùng. Với trường hợp khác chỉ khác hộp/phụ kiện/giá còn ruột, bìa, chữ ký và dải số giống nhau, hỏi người dùng gộp hay tách một lần.
- **Thumbnail:** chọn trong tập ảnh người dùng cung cấp, ưu tiên bìa rõ và đúng bản ở kích thước card. Không tự tìm/tải thêm ảnh web khi đã có ảnh đầu vào; ảnh không dùng được thì báo người dùng. Một ảnh thì chỉ thumbnail, gallery `[]`.
- **Sách đã có:** nhập thêm edition vào đúng tác phẩm đã có; giữ các edition và dữ kiện cũ. Sửa trường cũ theo [cập nhật có phạm vi](references/update-existing.md); không tự xóa tên người, làm rỗng mảng hoặc chuyển vai trò đã lưu.
- **Tham khảo edition tương đồng:** khi edition mới thiếu thông tin, chủ động tìm edition đã có của cùng tác phẩm, tác giả và đơn vị phát hành; đối chiếu dịch giả cùng các dấu hiệu về bản dịch/nội dung. Nếu tương đồng cao, đề xuất edition nguồn và từng trường/giá trị muốn sao chép, hỏi xác nhận trước khi áp dụng theo [quy tắc tham khảo](references/book-intake-workflow.md#tham-khảo-edition-tương-đồng). Không hỏi lại phạm vi đã được xác nhận.
- **Ngày phát hành:** chỉ có năm → `pub_year`, bỏ `pub_date`; có tháng/năm → thêm `pub_date` với ngày 01; đủ ngày/tháng/năm → giữ ngày thật. Chi tiết trong [quy ước ngày](references/book-intake-workflow.md#ngày-phát-hành).
- **Giá bìa:** dưới 1 triệu dùng `k` (`900k`); từ 1 triệu dùng `tr` và phần nghìn `k` (`3tr900k`), tròn triệu ghi `3tr`. Chi tiết trong [workflow](references/book-intake-workflow.md#giá-bìa).
- **Caption/Format:** ưu tiên keyword và Memo trong [bảng tham chiếu](references/caption-format.md), không dùng `vocab`. Vật liệu dùng keyword Format cụ thể khi nguồn đủ rõ; quy ước mảng cho edition nhiều vật liệu và tình trạng hỗ trợ form nằm trong bảng. Format chưa xác định được thì hỏi người dùng trước khi lưu. Lượt nào làm đổi Caption/Format thì cập nhật luôn số liệu trong bảng đó cho đúng `data/book/*.json` (xem quy tắc đầu file).
- **Quy cách ấn phẩm (`detail`):** chỉ lấy từ nguồn người dùng gửi (tin, trang bản quyền, banner thông số; không lấy chữ/nhãn/tem trên bìa) hoặc nguồn uy tín tìm được (đơn vị phát hành, NXB, nhà sách chính thức). Không tự diễn giải từ hình như màu bìa, chất liệu, dây đánh dấu, quà tặng, phụ kiện thấy trong ảnh/mockup. Không lưu phí/miễn phí vận chuyển và lịch dự kiến gửi sách vào `detail`. Chi tiết trong [workflow](references/book-intake-workflow.md#quy-tắc-dữ-liệu).
- **Lưu dữ liệu:** dùng [book-batch-input](../book-batch-input/SKILL.md).
- **Ảnh:** dùng [book-image-crop-safe](../book-image-crop-safe/SKILL.md) để giảm dung lượng, giữ chất lượng/toàn khung. Mỗi nguồn tối đa một asset; không clone, backup, tạo biến thể hoặc tự bổ sung ảnh “official”/gallery. Kiểm cả pixel và byte, không coi ảnh trong giới hạn pixel là đã tối ưu.

Bắt đầu bằng `node script/book-intake.js sources` và xem `git status --short`. `sources` tự tạo raw nếu chưa có; chỉ chạy `init` nếu cần tạo nháp. Raw bị gitignore: mở từng ảnh được liệt kê và ghi review trước khi tra web hoặc hỏi danh tính sách. Không lặp sources/check ở từng skill con.

Chỉ tra cứu dữ kiện còn thiếu; dừng khi có nguồn đủ rõ. Không thử nhiều keyword để kiểm chức năng search. Form tự sort edition và index khi lưu theo [quy ước ngày](references/book-intake-workflow.md#ngày-phát-hành): sắp phát hành đứng đầu; index nhóm này dùng `updated_at` mới nhất. Các bản đã phát hành dùng năm/ngày giảm dần, không dùng `updated_at`. Chỉ chạy `sort-book` nếu index thực tế chưa đúng.

Khi sửa lỗi quy trình, sửa hướng dẫn/nháp trước rồi lưu lại qua form `book-input` bằng script; không vá JSON đầu ra hoặc đổi logic ứng dụng. Không commit/push/deploy khi chưa được yêu cầu.

Báo ngắn gọn sách/edition đã lưu, link detail đã kiểm tra, dữ kiện thiếu và trạng thái dọn nháp. Xác minh đúng edition mới/cập nhật và ảnh trên detail là đủ; không bắt kiểm home, search, các trang tác giả/series. Chạy `cleanup` một lần sau xác minh (đã bao gồm kiểm tra cuối); `finish` chỉ dùng khi muốn kiểm mà chưa dọn.
