#!/usr/bin/env python3
"""행정동 중심 좌표 색인 — data/region-centers.json

「내 주변」이 지금 좌표에서 가장 가까운 시·군·구를 고를 때, 시·군·구 대표점 하나가
아니라 그 안 행정동별 매장 중심(매장 좌표 평균)과 비교한다. 경계 근처에서 옆 동네로
잘못 넘어가는 일을 줄인다(예: 역삼동 → 서초구가 아니라 강남구).

형식: {"v":1,"units":256,"n":3941,"c":{"11680":[[lat,lng],...], ...}}
매장이 0곳인 동은 넣지 않는다. 값은 소수 4자리(약 11m)로 반올림.

usage: python3 tools/build_region_centers.py
"""
import json
import os

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
MANIFEST = os.path.join(ROOT, "data", "regions", "manifest.json")
OUT = os.path.join(ROOT, "data", "region-centers.json")


def main():
    man = json.load(open(MANIFEST, encoding="utf-8"))
    centers = {}
    total = 0
    for sido in man.get("sido", []):
        for g in sido.get("sigungu", []):
            code, path = g.get("code"), g.get("file")
            if not code or not path:
                continue
            f = os.path.join(ROOT, path)
            if not os.path.exists(f):
                continue
            j = json.load(open(f, encoding="utf-8"))
            dongs = j.get("D") or []
            acc = {}
            for r in j.get("items", []):
                di = r[7]
                if di is None or di >= len(dongs):
                    continue
                a = acc.setdefault(di, [0, 0.0, 0.0])
                a[0] += 1
                a[1] += r[9]
                a[2] += r[10]
            pts = [[round(v[1] / v[0], 4), round(v[2] / v[0], 4)] for v in acc.values() if v[0] > 0]
            if pts:
                centers[code] = pts
                total += len(pts)
    out = {"v": 1, "generated": "2026-12-13", "src": "data/regions/*.json 매장 좌표 평균(행정동)",
           "units": len(centers), "n": total, "c": centers}
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, separators=(",", ":"))
    print(f"wrote {OUT} units={len(centers)} points={total} bytes={os.path.getsize(OUT)}")


if __name__ == "__main__":
    main()
