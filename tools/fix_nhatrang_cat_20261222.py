#!/usr/bin/env python3
"""KAMF 나트랑 데이터 — OSM 포괄 shop 태그 오분류 교정 (2026-12-22 의장 제보).

제보: `Hai sam kho 36 tran phu`(건해삼 가게)가 `종합 소매 · 슈퍼마켓`으로 표시됨.
원인: OSM 에서 작은 식료품점·전문점에도 `shop=supermarket` / `shop=convenience` 를
      포괄적으로 붙이는데, build_nhatrang.py 가 그 태그를 그대로 '슈퍼마켓' 라벨로 옮겼다.
      (shop 태그가 무조건 슈퍼마켓으로 가는 코드는 없다 — OSM 쪽 태그가 포괄적이다.)
교정 원칙:
  · 상호에서 업종이 확인되는 것만 정확한 업종으로 옮긴다.
  · 상호만으로 유형을 알 수 없는 것은 중립 라벨 `소매점`으로 내린다(과대 라벨 금지).
  · 실제 슈퍼마켓·체인(Co.opmart·Lotte Mart·WinMart·Bách hoá XANH)은 그대로 둔다.
같은 규칙은 work/kamf-merchant-db/build_nhatrang.py 의 NAME_CAT_FIX 에도 넣는다.

usage: python3 tools/fix_nhatrang_cat_20261222.py [--dry]
"""
import json
import os
import sys
from collections import Counter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
DATA = os.path.join(ROOT, "data", "nhatrang-merchants.json")
AUDIT = os.path.join(ROOT, "tools", "nhatrang-cat-audit-20261222.json")
RAW_TILES = os.path.join(ROOT, "..", "kamf-merchant-db", "raw", "tiles")

# 상호 → (대분류, 중분류, 소분류)
FIX = {
    # ── 슈퍼마켓 오분류 7건 ──────────────────────────────────────────
    "Hai sam kho 36 tran phu": ("소매", "식료품 소매", "건어물"),      # hải sản khô = 건어물
    "Siêu Thị Sách Tân Tiến": ("소매", "도서·문구 소매", "서점"),     # siêu thị sách = 대형서점
    "Doen may Xanh": ("소매", "가전·통신 소매", "전자제품"),           # Điện máy Xanh = 가전 체인
    "Circle K": ("소매", "종합 소매", "편의점"),                       # 편의점 체인
    "korean market": ("소매", "식료품 소매", "식료품"),                # 한국 식품점
    "Cho Hang Nhat": ("소매", "기타 상품 소매", "소매점"),             # hàng Nhật = 일본 잡화, 유형 미상 → 중립
    "La rosa 17 ly tu trong": ("소매", "기타 상품 소매", "소매점"),    # 상호만으로 유형 미상 → 중립
    # ── 같은 계열(포괄 shop 태그) 오분류 5건 ─────────────────────────
    "Hai San Khô": ("소매", "식료품 소매", "건어물"),                  # shop=hardware 로 잘못 태그됨
    "Cửa hàng bán vé tàu lửa 15 thái nguyên": ("과학·기술", "기타 사업 서비스", "여행·티켓"),  # 기차표 판매점
    "kem Ngon": ("음식", "비알코올", "아이스크림"),                     # kem = 아이스크림
    "Cay xang so 4 duong 23/10": ("소매", "기타 상품 소매", "주유소"),  # cây xăng = 주유소
    "VLXD Sáu Đô": ("소매", "철물·건설자재 소매", "철물"),              # VLXD = 건축자재
}

# 실제 슈퍼마켓 — 그대로 유지(감사 기록용)
KEEP_SUPER = {
    "Bách hoá XANH", "Bách hóa Xanh.com", "Co.opmart",
    "Lotte Mart (23 Tháng 10)", "Lotte Mart (1 Trần Hưng Đạo)",
    "WinMart (Hẻm 18 Thái Nguyên)", "WinMart (66 Mai Xuân Thưởng)",
}


def raw_shop_tags():
    out = {}
    if not os.path.isdir(RAW_TILES):
        return out
    for f in sorted(os.listdir(RAW_TILES)):
        if not f.endswith(".json"):
            continue
        try:
            j = json.load(open(os.path.join(RAW_TILES, f), encoding="utf-8"))
        except Exception:
            continue
        for e in j.get("elements", []):
            out["%s/%s" % (e.get("type"), e.get("id"))] = (e.get("tags") or {}).get("shop", "")
    return out


def main():
    dry = "--dry" in sys.argv
    j = json.load(open(DATA, encoding="utf-8"))
    L, M, S = j["L"], j["M"], j["S"]
    raw = raw_shop_tags()

    def idx(arr, val):
        if val not in arr:
            arr.append(val)
        return arr.index(val)

    audit = {"file": "data/nhatrang-merchants.json", "supermarket_total": 0, "supermarket": [],
             "fixed": [], "kept_supermarket": [], "other_fixed": []}
    changed = 0
    for r in j["items"]:
        name = r[2]
        cur = (L[r[4]], M[r[5]], S[r[6]])
        key = j["P"][r[0]] + r[1]
        shop = raw.get(r[1], "")
        rec = {"id": key, "name": name, "osm_shop": shop, "before": " · ".join(cur)}
        is_super = cur[2] == "슈퍼마켓"
        if is_super:
            audit["supermarket_total"] += 1
        if name in FIX:
            want = FIX[name]
            rec["after"] = " · ".join(want)
            rec["verdict"] = "fix"
            if is_super:
                audit["supermarket"].append(rec)
                audit["kept_supermarket"] = audit["kept_supermarket"]  # noop
            else:
                audit["other_fixed"].append(rec)
            if cur != want:
                r[4] = idx(L, want[0]); r[5] = idx(M, want[1]); r[6] = idx(S, want[2])
                changed += 1
                audit["fixed"].append(rec)
            continue
        if is_super and name in KEEP_SUPER:
            rec["after"] = rec["before"]; rec["verdict"] = "keep"
            audit["supermarket"].append(rec)
            audit["kept_supermarket"].append(rec)
            continue
        if is_super:
            # 슈퍼마켓인데 위 어느 목록에도 없으면 감사에서 빠뜨리지 않는다.
            rec["after"] = rec["before"]; rec["verdict"] = "unreviewed"
            audit["supermarket"].append(rec)

    audit["counts"] = {
        "supermarket_before": audit["supermarket_total"],
        "supermarket_mislabelled": sum(1 for x in audit["supermarket"] if x.get("verdict") == "fix"),
        "supermarket_kept": len(audit["kept_supermarket"]),
        "supermarket_after": sum(1 for r in j["items"] if S[r[6]] == "슈퍼마켓"),
        "other_broad_tag_fixed": len(audit["other_fixed"]),
        "total_rows_changed": changed,
        "rows_total": len(j["items"]),
        "with_google_place_id": sum(1 for k, v in (j.get("extra") or {}).items() if isinstance(v, dict) and v.get("gp")),
    }
    audit["new_subcategories"] = [s for s in S if s in ("건어물", "소매점", "주유소")]
    print(json.dumps({k: v for k, v in audit.items() if k not in ("supermarket",)}, ensure_ascii=False, indent=1))
    for x in audit["supermarket"]:
        print(" SUPER", x["verdict"], "|", x["name"], "|", x["osm_shop"], "|", x["before"], "→", x["after"])

    if not dry:
        j["generated"] = j.get("generated") or "2026-12-15"
        with open(DATA, "w", encoding="utf-8") as f:
            json.dump(j, f, ensure_ascii=False, separators=(",", ":"))
        with open(AUDIT, "w", encoding="utf-8") as f:
            json.dump(audit, f, ensure_ascii=False, indent=1)
        print("wrote", DATA, os.path.getsize(DATA), "bytes /", AUDIT)


if __name__ == "__main__":
    main()
