# Cài đặt token Facebook (làm một lần)

Mục tiêu: lấy **Page access token không hết hạn** cho fanpage Bìa Cứng và lưu vào `.env` ở repo root. File `.env` đã nằm trong `.gitignore`.

## 1. Tạo app Meta

1. Vào https://developers.facebook.com/apps, đăng nhập bằng tài khoản đang là admin của fanpage.
2. **Create app**. Ở bước chọn use case, chọn **Manage everything on your Page** (hoặc “Other” → loại **Business** nếu không thấy).
3. Không cần gửi App Review hay chuyển sang Live. Ở chế độ Development, người có vai trò trong app (chính bạn) vẫn dùng được các quyền với page mình quản lý.
4. Vào **App settings → Basic**, lấy **App ID** và **App Secret**.

## 2. Lấy user token ngắn hạn

1. Mở **Graph API Explorer**: https://developers.facebook.com/tools/explorer
2. Chọn app vừa tạo ở ô *Meta App*. Ô *User or Page* chọn **User Token**.
3. Thêm các quyền: `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` (đăng bài), `pages_manage_engagement` (bình luận link dưới bài). Page thuộc business portfolio thì thêm `business_management`. Quyền nào không có trong danh sách thì vào app → **Use cases** → *Manage everything on your Page* → **Customize** → **Add** quyền đó trước.
4. Bấm **Generate Access Token**, đăng nhập và **chọn đúng fanpage Bìa Cứng** khi được hỏi.
5. Copy token vừa hiện.

## 3. Ghi vào `.env` và chạy setup

Copy file mẫu `example.env` thành `.env` ở repo root (`cp example.env .env`), rồi điền:

```
FB_APP_ID=<App ID>
FB_APP_SECRET=<App Secret>
FB_USER_TOKEN=<token ở bước 2>
```

Quản lý nhiều page thì thêm `FB_PAGE_ID=<id page Bìa Cứng>`. Nếu không thêm, `setup` sẽ liệt kê các page để chọn.

Chạy:

```
node script/fb-post.js setup
node script/fb-post.js check
```

`setup` kiểm tra đủ quyền, đổi token ngắn hạn thành token dài hạn, lấy Page token (không hết hạn), ghi `FB_PAGE_ID` và `FB_PAGE_TOKEN` vào `.env`, rồi xóa `FB_USER_TOKEN`. `check` in tên, link page, quyền của token và `ok: true` khi đủ quyền.

## Khi token bị vô hiệu

Page token sẽ mất hiệu lực khi bạn đổi mật khẩu Facebook, mất quyền admin page, gỡ app hoặc thu hồi quyền. Lỗi thường gặp là code 190. Khi đó làm lại bước 2–3.

Tùy chọn: `FB_GRAPH_VERSION=v24.0` để đổi phiên bản Graph API khi Meta ngừng hỗ trợ phiên bản cũ.
