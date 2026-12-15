#!/usr/bin/env python3
"""KAMF 「한식」 검색 회귀 점검 — 배포 전 로컬 확인(quickjs, 브라우저 불필요).

- 기본: assets/iksan.js 로 지역별 검색 건수를 센다.
- --file <경로>: 다른 사본(예: 직전 배포본)과 비교할 때.
- --names: 상위 결과 상호를 함께 찍는다.

사용법:
  python3 tools/_korean_fix_check.py NT 52140
  python3 tools/_korean_fix_check.py NT --file .tmp-iksan-base.js --names
"""
import json
import os
import sys

import _korean_fix_harness as H

QUERIES = ["한식", "한식집", "중식", "일식", "양식", "분식", "맛집", "부대찌개", "삼겹살", "스파"]


def main():
    args = [a for a in sys.argv[1:]]
    want_names = "--names" in args
    if "--file" in args:
        H.IKSAN = args[args.index("--file") + 1]
    keys = [a for a in args if not a.startswith("--") and a not in ("", H.IKSAN.split("/")[-1])]
    keys = [k for k in keys if not k.endswith(".js")] or ["NT", "52140"]
    ctx = H.make_ctx()
    for k in keys:
        n = H.load_region(ctx, k)
        print("== %s loaded=%s ext=%s" % (k, n, ctx.eval("KAMF_IKSAN.isExt()")))
        for q in QUERIES:
            print("   %-5s %s" % (q, ctx.eval("KAMF_IKSAN.matchCount(%s)" % json.dumps(q))))
        if want_names:
            for q in ("한식",):
                names, meta = H.top_names(ctx, q)
                print("   [%s] %s" % (q, json.dumps(meta, ensure_ascii=False)))
                for nm in names[:10]:
                    print("       -", nm)
    errs = ctx.eval("JSON.stringify(__errors.slice(0,5))")
    print("console errors:", errs)


if __name__ == "__main__":
    main()
