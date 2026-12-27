"""Rebuild <main> of story/kim-dung/index.html from the chapter frame and the copy files.

  python3 script/kim-dung-art/build_page.py            # uses docs/kim-dung/script/*.md when present, else the current page copy
"""
import html
import re
import sys
from pathlib import Path

ROOT = Path("/Users/khanhto/Documents/Projects/biacung.com")
PAGE = ROOT / "story" / "kim-dung" / "index.html"
SCRIPT = ROOT / "docs" / "kim-dung" / "script"
IMG = "/assets/img/kim-dung/"

# Book line shown above the headline on the chapter that opens a book:
# chapter id -> list of (Vietnamese title, Han title, year written).
BOOK = {
    "viet-nu": [("Việt nữ kiếm", "越女劍", 1970)],
    "thien-long": [("Thiên long bát bộ", "天龍八部", 1963)],
    "xa-dieu": [("Anh hùng xạ điêu", "射鵰英雄傳", 1957)],
    "than-dieu": [("Thần điêu hiệp lữ", "神鵰俠侶", 1959)],
    "y-thien": [("Ỷ thiên đồ long ký", "倚天屠龍記", 1961)],
    "hiep-khach": [("Hiệp khách hành", "俠客行", 1965)],
    "tieu-ngao": [("Tiếu ngạo giang hồ", "笑傲江湖", 1967)],
    "bich-huyet": [("Bích huyết kiếm", "碧血劍", 1956)],
    "loc-dinh": [("Lộc đỉnh ký", "鹿鼎記", 1969)],
    "ba-bo-ngan": [("Uyên ương đao", "鴛鴦刀", 1961), ("Liên thành quyết", "連城訣", 1963),
                   ("Bạch mã khiếu tây phong", "白馬嘯西風", 1961)],
    "thu-kiem": [("Thư kiếm ân cừu lục", "書劍恩仇錄", 1955)],
    "ho-phi": [("Phi hồ ngoại truyện", "飛狐外傳", 1960), ("Tuyết sơn phi hồ", "雪山飛狐", 1959)],
}


# Context line for chapters that do not open a book: which book(s) the screen is about.
# A plain string is lead text; a string starting with "*" is a book title.
CTX = {
    "thu-tu": ["Cả mười lăm bộ"],
    "khoang-trong": ["Giữa", "*Việt nữ kiếm", "và", "*Thiên long bát bộ"],
    "hoa-son": ["Kể lại trong", "*Anh hùng xạ điêu"],
    "noi-nguoc": ["Mối nối", "*Việt nữ kiếm", "và", "*Thiên long bát bộ", "→", "*Anh hùng xạ điêu"],
    "cai-bang": ["Từ", "*Thiên long bát bộ", "tới", "*Lộc đỉnh ký"],
    "ban-do": ["Cả mười lăm bộ"],
    "roster-thien-long": ["Giang hồ trong", "*Thiên long bát bộ"],
}


def ctx_line(parts):
    out = "".join(f"<cite>{x[1:]}</cite>" if x.startswith("*") else f'<span class="lead">{x}</span>'
                  for x in parts)
    return f'        <p class="book ctx">{out}</p>\n'


def book_line(cid, kind="", a=None):
    books = BOOK.get(cid)
    if cid in CTX:
        return ctx_line(CTX[cid])
    if not books and kind == "hero" and a and a.get("novel"):
        return ctx_line(["Nhân vật trong", "*" + a["novel"]])
    if not books:
        return ""
    if len(books) == 1:
        vi, han, w = books[0]
        return (f'        <p class="book"><span class="han" lang="zh-Hant">{han}</span>'
                f'<cite>{vi}</cite><span class="w">Kim Dung viết năm {w}</span></p>\n')
    # Each book keeps its Han title next to the Vietnamese one, as on single-book screens.
    names = "".join(f'<span class="it"><span class="han" lang="zh-Hant">{han}</span><cite>{vi}</cite></span>'
                    for vi, han, _ in books)
    years = sorted({w for _, _, w in books})
    span = f"{years[0]}–{years[-1]}" if len(years) > 1 else str(years[0])
    label = "Ba truyện ngắn" if len(books) == 3 else "Hai bộ"
    return (f'        <p class="book"><span class="lead">{label}</span>{names}'
            f'<span class="w">viết {span}</span></p>\n')

# id, kind, attrs. kind: scene | hero | link
FRAME = [
    ("mo-dau", "top", dict(scene="hoa-son", year="sheath", when="Năm trong truyện", toc="Mở đầu")),
    ("thu-tu", "link", dict(scene="hoa-son", year="-480", mode="order", when="Năm viết, rồi năm trong truyện", toc="Thứ tự viết và thứ tự truyện")),
    ("viet-nu", "scene", dict(scene="viet-nu", year="-480", when="Xuân Thu", novel="Việt nữ kiếm", toc="Việt nữ kiếm")),
    ("a-thanh", "hero", dict(han="阿青", year="-480", when="Xuân Thu", novel="Việt nữ kiếm", toc="A Thanh")),
    ("khoang-trong", "link", dict(scene="khoang-trong", year="-480", to="1092", when="Không có truyện nào", toc="Mười lăm thế kỷ yên ắng")),
    ("thien-long", "scene", dict(scene="thien-long", year="1092", when="Bắc Tống", novel="Thiên long bát bộ", toc="Thiên long bát bộ")),
    ("kieu-phong", "hero", dict(han="喬峯", year="1092", when="Bắc Tống", novel="Thiên long bát bộ", toc="Kiều Phong")),
    ("doan-du", "hero", dict(han="段譽", year="1092", when="Bắc Tống", novel="Thiên long bát bộ", toc="Đoàn Dự")),
    ("hu-truc", "hero", dict(han="虛竹", year="1092", when="Bắc Tống", novel="Thiên long bát bộ", toc="Hư Trúc")),
    ("roster-thien-long", "roster", dict(scene="thien-long", dim="0.35", year="1092", when="Bắc Tống", novel="Thiên long bát bộ", toc="Tám gương mặt quanh ba chàng trai", sub="1")),
    ("hoa-son", "scene", dict(scene="hoa-son", year="1190", when="Nam Tống, trước năm 1199", labels="peaks", toc="Hoa Sơn luận kiếm")),
    ("xa-dieu", "scene", dict(scene="xa-dieu", year="1199", when="Nam Tống", novel="Anh hùng xạ điêu", toc="Anh hùng xạ điêu")),
    ("quach-tinh", "hero", dict(han="郭靖", year="1199", when="Nam Tống", novel="Anh hùng xạ điêu", toc="Quách Tĩnh")),
    ("hoang-dung", "hero", dict(han="黃蓉", year="1199", when="Nam Tống", novel="Anh hùng xạ điêu", toc="Hoàng Dung")),
    ("noi-nguoc", "link", dict(scene="xa-dieu", year="1199", threads="viet-nu doan-thi", when="Nam Tống", novel="Anh hùng xạ điêu", toc="Kiếm pháp Việt nữ còn sống")),
    ("than-dieu", "scene", dict(scene="than-dieu", year="1236", threads="tam-bo", when="Nam Tống", novel="Thần điêu hiệp lữ", toc="Thần điêu hiệp lữ")),
    ("duong-qua", "hero", dict(han="楊過", year="1236", when="Nam Tống", novel="Thần điêu hiệp lữ", toc="Dương Quá")),
    ("tieu-long-nu", "hero", dict(han="小龍女", year="1236", when="Nam Tống", novel="Thần điêu hiệp lữ", toc="Tiểu Long Nữ")),
    ("y-thien", "scene", dict(scene="y-thien", year="1336", threads="tam-bo", when="Cuối đời Nguyên", novel="Ỷ thiên đồ long ký", toc="Ỷ thiên đồ long ký")),
    ("truong-vo-ky", "hero", dict(han="張無忌", year="1336", when="Cuối đời Nguyên", novel="Ỷ thiên đồ long ký", toc="Trương Vô Kỵ")),
    ("cai-bang", "link", dict(scene="none", weapon="arm-staff", year="1336", threads="cai-bang", when="Bắc Tống tới đời Thanh", novel="Cái Bang", toc="Cái Bang")),
    ("hiep-khach", "scene", dict(scene="hiep-khach", year="1480", year_text="Minh", when="không rõ năm", novel="Hiệp khách hành", toc="Hiệp khách hành")),
    ("thach-pha-thien", "hero", dict(han="石破天", year="1480", year_text="Minh", when="không rõ năm", novel="Hiệp khách hành", toc="Thạch Phá Thiên")),
    ("tieu-ngao", "scene", dict(scene="tieu-ngao", year="1590", year_text="Minh", when="không rõ năm", novel="Tiếu ngạo giang hồ", toc="Tiếu ngạo giang hồ")),
    ("lenh-ho-xung", "hero", dict(han="令狐沖", year="1590", year_text="Minh", threads="doc-co", when="không rõ năm", novel="Tiếu ngạo giang hồ", toc="Lệnh Hồ Xung")),
    ("bich-huyet", "scene", dict(scene="bich-huyet", year="1628", when="Cuối đời Minh", novel="Bích huyết kiếm", toc="Bích huyết kiếm")),
    ("vien-thua-chi", "hero", dict(han="袁承志", year="1628", when="Cuối đời Minh", novel="Bích huyết kiếm", toc="Viên Thừa Chí")),
    ("loc-dinh", "scene", dict(scene="loc-dinh", year="1668", when="Thanh, đời Khang Hy", novel="Lộc đỉnh ký", toc="Lộc đỉnh ký")),
    ("vi-tieu-bao", "hero", dict(han="韋小寶", year="1668", when="Thanh, đời Khang Hy", novel="Lộc đỉnh ký", toc="Vi Tiểu Bảo")),
    ("khang-hy", "hero", dict(han="康熙", year="1668", threads="minh-mat", when="Thanh, đời Khang Hy", novel="Lộc đỉnh ký", toc="Khang Hy")),
    ("ba-bo-ngan", "scene", dict(scene="bach-ma", year="1710", year_text="Thanh", when="không rõ năm", novel="Ba bộ ngắn", toc="Uyên ương đao, Liên thành quyết, Bạch mã khiếu tây phong")),
    ("dich-van", "hero", dict(han="狄雲", year="1710", year_text="Thanh", threads="lien-thanh", when="không rõ năm", novel="Liên thành quyết", toc="Địch Vân")),
    ("ly-van-tu", "hero", dict(han="李文秀", year="1720", year_text="Thanh", when="không rõ năm", novel="Bạch mã khiếu tây phong", toc="Lý Văn Tú")),
    ("thu-kiem", "scene", dict(scene="thu-kiem", year="1757", when="Thanh, đời Càn Long", novel="Thư kiếm ân cừu lục", toc="Thư kiếm ân cừu lục")),
    ("tran-gia-lac", "hero", dict(han="陳家洛", year="1757", when="Thanh, đời Càn Long", novel="Thư kiếm ân cừu lục", toc="Trần Gia Lạc")),
    ("ho-phi", "hero", dict(han="胡斐", scene="tuyet-son", dim="0.4", year="1765", to="1780", threads="ho-phi", when="Thanh, đời Càn Long", novel="Phi hồ ngoại truyện, Tuyết sơn phi hồ", toc="Hồ Phỉ: Phi hồ, Tuyết sơn")),
    ("ban-do", "long", dict(scene="none", year="1780", mode="map", threads="all", when="Xuân Thu tới đời Càn Long", novel="Mười lăm bộ", toc="Sợi chỉ nối mười lăm bộ")),
]

ALT = {
    "viet-nu": "cô gái chăn dê cầm gậy trúc, con vượn trắng đu trên cành trúc",
    "thien-long": "cửa ải phương bắc giữa núi",
    "hoa-son": "các đỉnh núi Hoa Sơn dựng đứng trong mây",
    "xa-dieu": "chàng trai cưỡi ngựa giương cung trên thảo nguyên, lều nỉ và đàn ngựa phía xa",
    "than-dieu": "núi tuyết và vách đá, một con chim lớn đứng cạnh người áo trắng",
    "y-thien": "một đoàn người cầm cờ đi dưới chân núi đá",
    "hiep-khach": "một thị trấn nhỏ ven núi",
    "tieu-ngao": "hai người ngồi bên con thuyền nhỏ dưới vách núi, một người gảy đàn",
    "bich-huyet": "thành quách cuối đời Minh",
    "loc-dinh": "mái cung điện nhà Thanh",
    "bach-ma": "con ngựa trắng trên thảo nguyên rộng",
    "khoang-trong": "mặt hồ phẳng lặng trong sương, một thuyền câu nhỏ, núi xa mờ",
    "thu-kiem": "sóng triều sông Tiền Đường dâng như bức tường nước, một thư sinh đứng trên đê xem",
}

# Copy written by me for the two opening screens.
OWN = {
    "mo-dau": None,  # kept from the page as is
    "thu-tu": {
        "tiêu đề": "Viết sau cùng, xảy ra trước nhất",
        "đoạn 1": "Tên gốc của mỗi bộ là tiếng Hán. Lấy chữ đầu tên mỗi bộ, ta có mười lăm chữ, như 天 của *Thiên long bát bộ*, 鹿 của *Lộc đỉnh ký*. Xếp theo năm Kim Dung viết, chữ 書 của *Thư kiếm ân cừu lục* đứng đầu, năm 1955; chữ 越 của *Việt nữ kiếm* đứng cuối, năm 1970.",
        "đoạn 2": "Xếp lại theo năm xảy ra trong truyện thì thứ tự xáo trộn hẳn. Truyện ngắn ông viết sau cùng lùi về tận thời Xuân Thu, hơn bốn trăm năm trước Công nguyên, còn bộ đầu tay lại đứng gần cuối, giữa đời Càn Long.",
    },
}


def parse_md(path):
    blocks, cur = {}, None
    for line in path.read_text(encoding="utf-8").splitlines():
        m = re.match(r"^##\s+(\S+)", line)
        if m:
            cur = blocks.setdefault(m.group(1), {})
            continue
        m = re.match(r"^-\s*([^:]+):\s*(.*)$", line)
        if cur is not None and m:
            cur[m.group(1).strip().lower()] = m.group(2).strip()
    return blocks


def inline(text):
    text = html.escape(text, quote=False)
    return re.sub(r"\*([^*]+)\*", r"<cite>\1</cite>", text)


def old_copy(page):
    """Copy of the current page, per chapter id, as fallback."""
    out = {}
    for m in re.finditer(r'<section class="chap[^"]*" id="([^"]+)"(.*?)</section>', page, re.S):
        out[m.group(1)] = m.group(2)
    return out


def kit(b):
    """Signature skills and weapon, shown with the name like a character card."""
    rows = [("Tuyệt kỹ", b.get("tuyệt kỹ", "")), ("Binh khí", b.get("binh khí", ""))]
    rows = [(k, v) for k, v in rows if v]
    if not rows:
        return ""
    inner = "".join(f"<div><dt>{k}</dt><dd>{inline(v)}</dd></div>" for k, v in rows)
    return f'        <dl class="kit">{inner}</dl>\n'


def attrs_html(kind, a):
    keys = ["scene", "dim", "weapon", "hero", "han", "year", "to", "year_text", "mode", "labels", "threads", "when", "novel", "toc", "sub"]
    parts = ["data-stop"]
    for k in keys:
        if k in a:
            parts.append(f'data-{k.replace("_", "-")}="{html.escape(a[k])}"')
    return " ".join(parts)


# Cards of the roster screen, in this order, from docs/kim-dung/script/roster-*.md.
ROSTER = {
    "roster-thien-long": ["vuong-ngu-yen", "a-chau", "a-tu", "mo-dung-phuc",
                          "cuu-ma-tri", "doan-dien-khanh", "dinh-xuan-thu", "thien-son-dong-lao"],
}


ARROW = {
    "prev": '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M17 10H4M9 4l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>',
    "next": '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 10h13M11 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" /></svg>',
}


def roster_html(cid, copy):
    """A row of standing figures that swipes sideways, like a handscroll; plain list without script."""
    cards = []
    for n, pid in enumerate(ROSTER[cid], 1):
        p = copy.get(pid, {})
        name = html.escape(p.get("tên", pid))
        cards.append(
            f'          <li class="card" id="nv-{pid}">\n'
            f'            <img src="{IMG}portrait-{pid}.webp" alt="Chân dung thuỷ mạc: {name}." loading="lazy" decoding="async" width="600" height="800" />\n'
            f'            <p class="nm"><span class="han" lang="zh-Hant">{html.escape(p.get("hán", ""))}</span><b>{name}</b></p>\n'
            f'            <p class="hook">{inline(p.get("móc", ""))}</p>\n'
            f'  {kit(p).strip()}\n'
            f'          </li>')
    total = len(cards)
    return (f'        <div class="deck">\n'
            f'          <ul class="roster" tabindex="0" aria-label="{total} nhân vật, vuốt ngang để xem">\n'
            + "\n".join(cards) +
            f'\n          </ul>\n'
            f'          <div class="deck-nav" hidden><button type="button" class="prev" aria-label="Người trước">{ARROW["prev"]}</button>'
            f'<span class="track" aria-hidden="true"><i></i></span>'
            f'<button type="button" class="next" aria-label="Người sau">{ARROW["next"]}</button>'
            f'<span class="count sr" aria-live="polite"></span></div>\n'
            f'        </div>\n')


def still(cid, kind, a):
    if kind == "hero":
        return (f'<picture class="still"><img src="{IMG}portrait-{cid}.webp" alt="Chân dung thuỷ mạc: {html.escape(a["toc"])}." '
                f'loading="lazy" decoding="async" width="600" height="800" /></picture>')
    sc = a.get("scene")
    if kind in ("scene",) and sc and sc in ALT:
        return (f'<picture class="still"><source media="(min-aspect-ratio: 4/5)" srcset="{IMG}{sc}-bg-l.webp" />'
                f'<img src="{IMG}{sc}-bg-p.webp" alt="Tranh thuỷ mạc: {ALT[sc]}." loading="lazy" decoding="async" width="900" height="1900" /></picture>')
    if cid == "cai-bang":
        return f'<picture class="still"><img src="{IMG}arm-staff.webp" alt="Tranh thuỷ mạc: cây gậy trúc xanh, Đả cẩu bổng." loading="lazy" decoding="async" width="480" height="960" /></picture>'
    return ""


def main():
    page = PAGE.read_text(encoding="utf-8")
    copy = {}
    for f in sorted(SCRIPT.glob("*.md")) if SCRIPT.exists() else []:
        copy.update(parse_md(f))
    copy.update({k: v for k, v in OWN.items() if v})
    old = old_copy(page)
    out = []
    missing = []
    for cid, kind, a in FRAME:
        cls = "chap" + {"top": " top", "long": " long", "hero": " hero", "roster": " long roster"}.get(kind, "")
        if kind == "hero":
            a = dict(a, hero=cid, scene=a.get("scene", "none"))
        head = f'    <section class="{cls}" id="{cid}" {attrs_html(kind, a)}>'
        if cid == "mo-dau":
            body = old[cid].split(">", 1)[1]
            out.append(head + body.rstrip() + "\n    </section>")
            continue
        b = copy.get(cid)
        if not b:
            missing.append(cid)
            m = re.search(r'<div class="copy">.*?</div>', old.get(cid, ""), re.S)
            inner = m.group(0) if m else f'<div class="copy"><h2 tabindex="-1">{html.escape(a["toc"])}</h2><p>(chưa có lời)</p></div>'
            out.append(f"{head}\n      {inner}\n      {still(cid, kind, a)}\n    </section>")
            continue
        paras = [b.get("đoạn 1", ""), b.get("đoạn 2", "")]
        paras = "\n".join(f"          <p>{inline(p)}</p>" for p in paras if p)
        title = inline(b.get("tiêu đề", a["toc"]))
        if kind == "roster":
            inner = (f'<div class="copy">\n{book_line(cid, kind, a)}        <h2 tabindex="-1">{title}</h2>\n'
                     f'        <p class="lede">{inline(b.get("lời dẫn", ""))}</p>\n'
                     f'{roster_html(cid, copy)}      </div>')
        elif kind == "hero":
            inner = (f'<div class="copy">\n{book_line(cid, kind, a)}        <h2 tabindex="-1">{title}</h2>\n'
                     f'        <p class="trait">{inline(b.get("đặc điểm", ""))}</p>\n'
                     f'{kit(b)}'
                     f'        <div class="more">\n{paras}\n        </div>\n      </div>')
        else:
            inner = f'<div class="copy">\n{book_line(cid, kind, a)}        <h2 tabindex="-1">{title}</h2>\n{paras.replace("          <p>", "        <p>")}\n      </div>'
        out.append(f"{head}\n      {inner}\n      {still(cid, kind, a)}\n    </section>")
    main_html = "<main>\n" + "\n\n".join(out) + "\n  </main>"
    page = re.sub(r"<main>.*?</main>", lambda m: main_html, page, flags=re.S)
    PAGE.write_text(page, encoding="utf-8")
    print("chapters:", len(FRAME), "missing copy:", ", ".join(missing) or "none")


if __name__ == "__main__":
    main()
