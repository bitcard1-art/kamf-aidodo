#!/usr/bin/env python3
"""Build the 24 optimized real photos for the first-screen 3-section carousel.

Master list: slug, place names, google_place_id, source image, credit.
Outputs: assets/real-photos/{slug}.jpg (600x400, JPEG q80) + credits.json
"""
import json, os, sys, urllib.request, urllib.parse, time
from PIL import Image

ROOT = "/workspace/work/kamf-aidodo"
CAND = os.path.join(ROOT, "tmp-photos/cand")
OUT = os.path.join(ROOT, "assets/real-photos")
os.makedirs(OUT, exist_ok=True)

# sections: hot / lmk / stay
ITEMS = [
 # ── 주변 핫플 둘러보기 (8) ──────────────────────────────────────────────
 dict(slug="louisiane-brewhouse", section="hot", ko="Louisiane Brewhouse", en="Louisiane Brewhouse",
      gpid="ChIJxcswvkZncDERQl0fDKfK6EY", src="lou_a.img", bias=0.5,
      kind="official", site="https://louisianebrewhouse.com.vn/",
      file_url="https://louisianebrewhouse.com.vn/wp-content/uploads/2025/08/cover-website-111.webp",
      note="공식 홈페이지 대표 커버(수제맥주)"),
 dict(slug="oc-ngon", section="hot", ko="Oc Ngon", en="Oc Ngon",
      gpid="ChIJ-aq6LbdncDERaqiLFZBjbBw", src="fb_haemul.img", bias=0.5,
      kind="fallback", site="",
      commons="File:Haemul-sutbul-gui.jpg", note="해산물 숯불구이 대체 사진(공식 사진 없음)"),
 dict(slug="nom-nom", section="hot", ko="Nom nom", en="Nom nom",
      gpid="ChIJS2Cia31ncDERJ7Xak7sCnNA", src="nom_e.img", bias=0.5,
      kind="official", site="https://nomnomnhatrang.com/",
      file_url="https://nomnomnhatrang.com/assets/uploads/nomnomnhatrang.com_1635836758700.jpeg",
      note="공식 홈페이지 피자 사진"),
 dict(slug="quan-com-mk", section="hot", ko="Quán Cơm M&K", en="Quán Cơm M&K",
      gpid="ChIJxSTwX31ncDERoP6zsWeTd0M", src="mk_a.img", bias=0.25,
      kind="official", site="https://www.facebook.com/profile.php?id=61569222657798",
      file_url="https://lookaside.fbsbx.com/lookaside/crawler/media/?media_id=61569222657798",
      note="공식 페이스북 대표 이미지(매장 전경)"),
 dict(slug="galangal", section="hot", ko="Galangal", en="Galangal",
      gpid="ChIJvQl-ImNncDERhCeoeJVKIuY", src="gal_a.img", bias=0.5,
      kind="official", site="https://galangal.vn/",
      file_url="https://galangal.vn/storage/v2026/hero/hero.jpg",
      note="공식 홈페이지 히어로(매장 전경)"),
 dict(slug="bogosov-cactus", section="hot", ko="Bogosov Cactus Mexican food", en="Bogosov Cactus Mexican food",
      gpid="ChIJc_VjyWRncDERI0NlC_rsS_w", src="fb_tacos1.img", bias=0.5,
      kind="fallback", site="",
      commons="File:001 Tacos de carnitas, carne asada y al pastor.jpg", note="타코 대체 사진(공식 사진 없음)"),
 dict(slug="yens-restaurant", section="hot", ko="Nha Hang Yen's Restaurant", en="Nha Hang Yen's Restaurant",
      gpid="ChIJaSyyimRncDERLwthetmp37Y", src="yen_DSC_0068.jpg", bias=0.5,
      kind="official-archive", site="http://yensrestaurantnhatrang.com/ (Wayback 2016)",
      file_url="http://web.archive.org/web/20160214154353im_/http://yensrestaurantnhatrang.com/wp-content/uploads/2014/10/DSC_0068.jpg",
      note="구 공식 홈페이지 보관본(매장 내부)"),
 dict(slug="grill-garden-2", section="hot", ko="Grill Garden 2 (BBQ Buffet)", en="Grill Garden 2 (BBQ Buffet)",
      gpid="ChIJ45eh1PtncDER9ELeVW9qf5Q", src="fb_seafood.img", bias=0.5,
      kind="fallback", site="",
      commons="File:Seafood Dinner Spread (50653591692).jpg", note="구이·해산물 차림 대체 사진(공식 사진 없음)"),
 # ── 대표 명소 (8) ──────────────────────────────────────────────────────
 dict(slug="po-nagar-towers", section="lmk", ko="탑 뽀 나가", en="Po Nagar Towers",
      gpid="ChIJUfK4YYxncDERfB2v8ZdvXxE", src="po_c.img", bias=0.5,
      kind="wikimedia", commons="File:Po Nagar Cham Towers.jpeg", note="위키미디어 공용"),
 dict(slug="dam-market", section="lmk", ko="담시장", en="Dam Market",
      gpid="ChIJjz9TQYZncDERdYcVnKtZn-c", src="dam_a.img", bias=0.5,
      kind="wikimedia", commons="File:Dam Market Nha Trang 1.jpg", note="위키미디어 공용"),
 dict(slug="long-son-pagoda", section="lmk", ko="롱선사", en="Long Son Pagoda",
      gpid="ChIJ6VnfP3ldcDERHoQBNdIRQhs", src="long_a.img", bias=0.5,
      kind="wikimedia", commons="File:Long Son Pagoda 1.jpg", note="위키미디어 공용"),
 dict(slug="tram-huong-tower", section="lmk", ko="트램흐엉 타워", en="Tram Huong Tower",
      gpid="ChIJEwTU1HtncDERBl13UGJnQ3Y", src="tram_a.img", bias=0.5,
      kind="wikimedia", commons="File:Tháp Trầm Hương - panoramio.jpg", note="위키미디어 공용"),
 dict(slug="nha-trang-center", section="lmk", ko="나트랑 센터", en="Nha Trang Center",
      gpid="ChIJn6DURYJncDERMx8H-KRgn-I", src="ntc_a.img", bias=0.5,
      kind="wikimedia", commons="File:Nha Trang , Vietnam - panoramio (39).jpg", note="위키미디어 공용"),
 dict(slug="sailing-club", section="lmk", ko="세일링 클럽", en="Sailing Club",
      gpid="ChIJix8YGGVncDERjFbduc6Ffrg", src="scl_e.img", bias=0.5,
      kind="official-archive", site="https://sailingclubnhatrang.com/ (Wayback 2025)",
      file_url="http://web.archive.org/web/20250406101140im_/https://sailingclubnhatrang.com/wp-content/uploads/2024/08/Beach-Bar-optimized.jpg",
      note="공식 홈페이지 보관본(비치 바)"),
 dict(slug="nha-trang-night-market", section="lmk", ko="나트랑 야시장", en="Night Market Nha Trang",
      gpid="ChIJ2TBhifdncDER-bv_z5RkrGo", src="nm_a.img", bias=0.5,
      kind="wikimedia", commons="File:Nha Trang night market - panoramio.jpg", note="위키미디어 공용"),
 dict(slug="nha-trang-cathedral", section="lmk", ko="나트랑 대성당", en="Nha Trang Cathedral",
      gpid="ChIJR0Cr4n9dcDERhrCYXyjifKQ", src="cath_c.img", bias=0.5,
      kind="wikimedia", commons="File:Nhà Thờ Đá Nha Trang - panoramio.jpg", note="위키미디어 공용"),
 # ── 숙박시설 (8) ───────────────────────────────────────────────────────
 dict(slug="havana-nha-trang", section="stay", ko="Havana Nha Trang Hotel", en="Havana Nha Trang Hotel",
      gpid="ChIJ_12M_XhncDERZYGVZbFDw9M", src="hav_a.img", bias=0.22,
      kind="wikimedia", commons="File:Hotelo Havana Nha Trang 5 (01).jpg", note="위키미디어 공용"),
 dict(slug="intercontinental-nha-trang", section="stay", ko="InterContinental Nha Trang", en="InterContinental Nha Trang",
      gpid="ChIJz9GDk3hncDER70e9Z85BVdc", src="ic_a.img", bias=0.5,
      kind="wikimedia", commons="File:InterContinental Nha Trang.jpg", note="위키미디어 공용"),
 dict(slug="sheraton-nha-trang", section="stay", ko="Sheraton Nha Trang Hotel & Spa", en="Sheraton Nha Trang Hotel & Spa",
      gpid="ChIJFaisupWrNTERG5UmoYkX7E0", src="she_b.img", bias=0.28,
      kind="wikimedia", commons="File:Sheraton Nha Trang.jpg", note="위키미디어 공용"),
 dict(slug="panama-hotel", section="stay", ko="PANAMA HOTEL", en="PANAMA HOTEL",
      gpid="ChIJ02QwRidncDERUf0BOpjitvs", src="pan_ext.img", bias=0.58,
      kind="official", site="https://panamanhatrang.com/",
      file_url="https://panamanhatrang.com/wp-content/uploads/2025/12/Panama_Mat-tien-KS_2-copy.jpg",
      note="공식 홈페이지 갤러리(호텔 외관)"),
 dict(slug="starcity-bayfront", section="stay", ko="Ks Star City 城市星星", en="Ks Star City",
      gpid="ChIJdTK9GGVncDERGlSMZM5Qgg8", src="sta_a.img", bias=0.90,
      kind="official", site="https://starcitynhatrang.com/",
      file_url="https://starcitynhatrang.com/wp-content/uploads/2026/12/StarCIty_Exterior_1-1600x2400.jpg",
      note="공식 홈페이지 외관 사진"),
 dict(slug="sunrise-nha-trang", section="stay", ko="Sunrise Nha Trang Beach Hotel & Spa", en="Sunrise Nha Trang Beach Hotel & Spa",
      gpid="ChIJDbDbhINncDERb9NeTWDJ0ww", src="sun_a.img", bias=0.5,
      kind="official-archive", site="https://sunrisenhatrang.com.vn/ (Wayback 2026)",
      file_url="http://web.archive.org/web/20260818234151im_/https://sunrisenhatrang.com.vn/wp-content/uploads/sites/220/2017/12/DJI_0284-1.jpg",
      note="공식 홈페이지 보관본(항공 외관)"),
 dict(slug="diamond-bay-hotel", section="stay", ko="Diamond Bay Hotel", en="Diamond Bay Hotel",
      gpid="ChIJA26eaoJncDERfN44FEnja7k", src="dia_a.img", bias=0.5,
      kind="official", site="https://diamondbayhotel.com/",
      file_url="https://diamondbayhotel.com/site-data/wp-content/uploads/2026/11/DMB-1.8MB-scaled.jpg",
      note="공식 홈페이지 외관 사진"),
 dict(slug="vien-dong-hotel", section="stay", ko="Viễn Đông Hotel", en="Viễn Đông Hotel",
      gpid="ChIJX3nHOnlncDERb5nPeol-8Us", src="vie_d.img", bias=0.5,
      kind="official", site="https://tranviendonghotel.vn/",
      file_url="https://tranviendonghotel.vn/wp-content/uploads/2024/04/DJI_0612-Panorama-Edit.jpg",
      note="공식 홈페이지 외관 사진"),
]

UA = {"User-Agent": "KAMF-AIDODO-photo-fetch/1.0 (https://kamf.aidodo.kr; contact: bitcard1@gmail.com)"}

def commons_meta(title):
    u = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
        "action": "query", "titles": title, "prop": "imageinfo",
        "iiprop": "url|extmetadata|size", "format": "json"})
    d = json.load(urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30))
    p = list(d["query"]["pages"].values())[0]
    ii = p["imageinfo"][0]
    em = ii.get("extmetadata", {})
    import re
    artist = re.sub(r"<[^>]+>", "", (em.get("Artist") or {}).get("value", "")).strip()
    lic = (em.get("LicenseShortName") or {}).get("value", "")
    lic_url = (em.get("LicenseUrl") or {}).get("value", "")
    return {"title": title, "page": ii.get("descriptionurl", "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))),
            "artist": artist, "license": lic, "license_url": lic_url}

def crop_resize(src_path, dst_path, bias, size=(600, 400), q=80, max_kb=70):
    im = Image.open(src_path).convert("RGB")
    w, h = im.size
    tw, th = size
    target = tw / th
    cur = w / h
    if abs(cur - target) > 0.001:
        if cur > target:  # too wide → crop width
            nw = int(round(h * target)); x = (w - nw) // 2
            im = im.crop((x, 0, x + nw, h))
        else:  # too tall → crop height with vertical bias
            nh = int(round(w / target)); y = int(round((h - nh) * bias))
            im = im.crop((0, y, w, y + nh))
    im = im.resize((tw, th), Image.LANCZOS)
    for qq in (q, 78, 76, 74, 72, 70):
        im.save(dst_path, "JPEG", quality=qq, optimize=True, progressive=True)
        if os.path.getsize(dst_path) <= max_kb * 1024:
            break
    return os.path.getsize(dst_path)

def main():
    previews = []
    credits = []
    meta_cache = {}
    for it in ITEMS:
        src = os.path.join(CAND, it["src"])
        dst = os.path.join(OUT, it["slug"] + ".jpg")
        kb = crop_resize(src, dst, it.get("bias", 0.5)) / 1024
        c = {
            "slug": it["slug"], "section": it["section"], "ko": it["ko"], "en": it["en"],
            "google_place_id": it["gpid"], "file": "assets/real-photos/" + it["slug"] + ".jpg",
            "source_type": it["kind"], "note": it.get("note", ""),
            "source_page": it.get("site", ""), "source_file": it.get("file_url", ""),
            "retrieved": "2026-12-22",
        }
        if it["kind"] == "wikimedia" or it["kind"] == "fallback":
            t = it["commons"]
            if t not in meta_cache:
                meta_cache[t] = commons_meta(t); time.sleep(0.6)
            m = meta_cache[t]
            c.update({"source_title": m["title"], "source_page": m["page"], "artist": m["artist"],
                      "license": m["license"], "license_url": m["license_url"]})
            if it["kind"] == "fallback":
                c["note"] = it["note"] + " · 위키미디어 공용 " + m["license"]
        else:
            c.update({"artist": "", "license": "매장 공식 홈페이지 공개 대표 이미지(출처 표기)", "license_url": ""})
        credits.append(c)
        previews.append((it["slug"], it["section"], kb))
        print(f"{it['slug']:<28} {kb:5.1f}KB  {it['kind']}")
    json.dump({"v": 1, "generated": "2026-12-22", "region": "NT", "note": "KAMF 첫 화면 3섹션 캐러셀 24곳 실사진 출처 메타데이터", "items": credits},
              open(os.path.join(OUT, "credits.json"), "w"), ensure_ascii=False, indent=1)
    print("credits written:", len(credits))
    # contact sheet preview
    from PIL import ImageDraw
    cols = 4; rows = (len(ITEMS) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * 310, rows * 250), "white"); d = ImageDraw.Draw(sheet)
    for i, it in enumerate(ITEMS):
        im = Image.open(os.path.join(OUT, it["slug"] + ".jpg")); im.thumbnail((300, 200))
        x = (i % cols) * 310 + 5; y = (i // cols) * 250 + 30
        sheet.paste(im, (x, y)); d.text((x, y - 22), f"{it['slug']} ({it['section']})", fill="black")
    sheet.save(os.path.join(ROOT, "tmp-photos/final_sheet.jpg"), quality=85)
    print("preview written")

if __name__ == "__main__":
    main()
