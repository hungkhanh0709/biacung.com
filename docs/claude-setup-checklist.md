# Checklist setup Claude Code

Cập nhật: 2026-11-30. Đánh dấu `[x]` khi xong.

## 1. Cấu hình dự án — đã làm
- [x] `CLAUDE.md` là nguồn quy tắc dự án duy nhất (đã gộp từ `AGENTS.md` cũ).
- [x] Skills nằm ở `.claude/skills/` (đã chuyển từ `.agents/skills/`, bỏ file `agents/openai.yaml` của Codex).
- [x] `.claude/settings.json` (commit được, dùng chung):
  - allow: `npm test`, các script npm của dự án, `git status/diff/log/show/branch`, `ffprobe`, `jq`.
  - deny: đọc `.env`, `git push --force`, `git reset --hard`, `rm -rf`.
- [x] `.gitignore` bỏ qua `.claude/settings.local.json` (quyền cá nhân, không commit).
- [x] GitHub CLI: `gh` 2.106.0, đã đăng nhập.
- [x] Pillow 13.0.0 cài vào `.venv` (cần cho `script/book-images.py`); `npm test` 36/36 pass.
- [x] Thêm `requirements.txt` (Pillow), hướng dẫn cài trong README.
- [x] Commit toàn bộ thay đổi setup trên nhánh `chore/claude`.
- [ ] Tự thêm vào `allow` của `.claude/settings.json` (Claude không được tự nới quyền): `Bash(npm run book-input-server)`, `Bash(npm run static-server)`, `Bash(python3 script/book-images.py:*)`; xoá `Bash(npm run test:*)` (không có script tương ứng).

## 2. Việc bạn tự làm
- [x] Chrome MCP cho `/book-intake`, `/book-batch-input`, `/check-book-new`: chuyển từ Codex (`~/.codex/config.toml`) sang `.mcp.json` của dự án — server `chrome-devtools` (`chrome-devtools-mcp@1.13.0`, ghim phiên bản thay cho `@latest`). Đã thử bắt tay MCP: liệt kê được 33 tool.
- [x] Đã approve server `chrome-devtools`, `/mcp` báo connected; `list_pages` gọi được (2026-11-30).
- [ ] `/config` → chọn model mặc định, theme, auto mode.
- [ ] `/permissions` → xem quyền; sau vài ngày chạy `/fewer-permission-prompts` để tự gợi ý allowlist.
- [ ] (Tuỳ chọn) `~/.claude/CLAUDE.md` — quy tắc cá nhân cho mọi dự án, ví dụ "luôn trả lời tiếng Việt".

## 3. Skills / plugins
- [x] `/book-intake` chỉ chạy khi gọi thủ công (`disable-model-invocation: true`); các skill dự án khác Claude có thể tự gọi khi phù hợp.
- [x] Có sẵn: `skill-creator` (tạo skill mới), `/code-review`, `/simplify`, `/security-review`, `/loop`.
- [ ] Duyệt plugin chính thức: `/plugin` → Marketplaces. Chỉ cài từ nguồn tin cậy — skill/plugin chạy lệnh với quyền của bạn.
- [ ] "find-skill", "100x engineer skill": chưa xác minh nguồn chính thức → chưa cài. Có link repo thì đọc SKILL.md/script trước khi cài.

## 4. Edit video
- [x] `ffmpeg` 8.1.2 + `ffprobe` đã có.
- [ ] (Tuỳ chọn) `brew install yt-dlp` nếu cần tải video nguồn.
- [ ] Khi có quy trình lặp lại (cắt, ghép, phụ đề, xuất định dạng mạng xã hội): dùng `skill-creator` tạo skill `video-edit`.
- [ ] Làm video trong repo/thư mục riêng, không để file video lớn trong repo website.

## 5. Thói quen làm việc
- Việc lớn: `Shift+Tab` vào **plan mode** để lập kế hoạch trước khi sửa.
- `/clear` khi đổi sang việc không liên quan; `/compact` khi phiên dài.
- `Esc` để ngắt; `Esc Esc` để quay lại tin nhắn trước.
- Trước khi commit: `/code-review`.
- Nói "nhớ rằng..." để Claude lưu sở thích lâu dài.
