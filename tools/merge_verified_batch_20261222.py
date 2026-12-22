#!/usr/bin/env python3
"""나트랑 핀셋 검증 배치(80곳)를 data/nhatrang-merchants.json extra 에 병합 (2026-12-22).

원본: data/nhatrang-verified-places-batch.json (Google Places New 로 place_id·평점·리뷰 수를
엄격 검증: 기본 거리 ≤150m + 상호 유사도, 상호 완전·포함 일치만 경계 175m 허용).
병합 필드(extra[key]): gp(placeId) · gmaps(googleMapsUri) · gr(평점, null 이면 생략) · gc(리뷰 수).
기존 56곳(extra.gp 보유)과 겹치는 키는 0곳 — 합계 136곳 검증.
Ha Van Hotel Nha Trang · Sea Moon 2곳은 rating null(리뷰 0) → gr 생략(평점 타일 숨김).

usage: python3 tools/merge_verified_batch_20261222.py [--check]
"""
import json
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
M = os.path.join(ROOT, "data", "nhatrang-merchants.json")
B = os.path.join(ROOT, "data", "nhatrang-verified-places-batch.json")
CHECK = "--check" in sys.argv


def main():
    m = json.load(open(M, encoding="utf-8"))
    b = json.load(open(B, encoding="utf-8"))
    ex = m.setdefault("extra", {})
    ids = set((m["P"][r[0]] or "") + r[1] for r in m["items"])
    added = skipped = 0
    no_rating = []
    for it in b.get("items", []):
        key, pid = it.get("key"), it.get("place_id")
        if not key or not pid or key not in ids:
            skipped += 1
            continue
        patch = it.get("extraPatch") or {}
        e = ex.setdefault(key, {})
        before = (e.get("gp"), e.get("gmaps"), e.get("gr"), e.get("gc"))
        e["gp"] = pid
        e["gmaps"] = patch.get("gmaps") or it.get("google_maps_uri") or e.get("gmaps") or ""
        r = it.get("rating")
        c = it.get("user_rating_count")
        if isinstance(r, (int, float)) and r > 0:
            e["gr"] = round(float(r), 1)
        else:
            e.pop("gr", None)
            no_rating.append(it.get("name"))
        if isinstance(c, (int, float)) and c > 0:
            e["gc"] = int(c)
        else:
            e.pop("gc", None)
        after = (e.get("gp"), e.get("gmaps"), e.get("gr"), e.get("gc"))
        if before != after:
            added += 1
    total_gp = sum(1 for k, v in ex.items() if isinstance(v, dict) and v.get("gp"))
    print(json.dumps({"batch": len(b.get("items", [])), "patched": added, "skipped": skipped,
                      "no_rating": no_rating, "total_gp": total_gp}, ensure_ascii=False))
    if CHECK:
        return
    with open(M, "w", encoding="utf-8") as f:
        json.dump(m, f, ensure_ascii=False, separators=(",", ":"))
    print("written", M, os.path.getsize(M))


if __name__ == "__main__":
    main()
