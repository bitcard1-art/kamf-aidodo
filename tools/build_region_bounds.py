#!/usr/bin/env python3
"""시·군·구 경계 상자 색인 — data/region-bounds.json

「내 주변」이 현재 좌표가 들어 있는 시·군·구를 먼저 고르고, 어느 경계에도
들지 않을 때만 중심점이 가장 가까운 지역을 고르게 하기 위한 10KB 색인.

usage: python3 tools/build_region_bounds.py
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MANIFEST = os.path.join(ROOT, "data", "regions", "manifest.json")
OUT = os.path.join(ROOT, "data", "region-bounds.json")


def main():
    man = json.load(open(MANIFEST, encoding="utf-8"))
    bounds = {}
    missing = []
    for sido in man.get("sido", []):
        for g in sido.get("sigungu", []):
            code, path = g.get("code"), g.get("file")
            if not code or not path:
                continue
            f = os.path.join(ROOT, path)
            try:
                j = json.load(open(f, encoding="utf-8"))
            except Exception:
                missing.append(code)
                continue
            b = j.get("bounds")
            if not b or len(b) != 2:
                missing.append(code)
                continue
            (la1, lo1), (la2, lo2) = b
            bounds[code] = [round(min(la1, la2), 4), round(min(lo1, lo2), 4),
                            round(max(la1, la2), 4), round(max(lo1, lo2), 4)]
    out = {"v": 1, "generated": "2026-12-13", "src": "data/regions/*.json bounds", "units": len(bounds), "b": bounds}
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {OUT} units={len(bounds)} missing={missing[:5]} bytes={os.path.getsize(OUT)}")


if __name__ == "__main__":
    main()
