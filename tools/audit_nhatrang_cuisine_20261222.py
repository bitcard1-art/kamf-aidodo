#!/usr/bin/env python3
"""KAMF 2026-12-22 — 나트랑 식당 취급품목(cuisine) 오분류 실측 — MCP kamf_search_stores 라이브 감사.

usage: python3 tools/audit_nhatrang_cuisine_20261222.py [out.json]

· 엔드포인트: https://api.aidodo.kr/mcp · tool kamf_search_stores
  (area=나트랑 · include_google=false · entity_type=smb · limit=20)
· 19개 쿼리(맛집·음식·음식점·베트남·쌀국수·pho·카페·레스토랑·restaurant·분식·한식·치킨·피자·해산물·고기·스시·초밥·국밥·찌개)의
  응답 매장을 이름+주소로 중복 제거해 product_keywords 를 집계한다.
· 한식 키워드(한식/국밥/찌개/분식)가 붙은 비한식 매장(카테고리에 '한식' 없고 상호에 한식 단서 없음)을 오분류로 센다.

2026-12-22 실측(교정 전 → 후): 155곳/99 hit/79 비한식 오분류 → 170곳/38 hit/0 비한식 오분류.
결과 요약은 tools/nhatrang-cuisine-audit-20261222.json 참고.
"""
import json
import re
import sys
import time
import urllib.request

URL = "https://api.aidodo.kr/mcp"
QUERIES = ["맛집", "음식", "음식점", "베트남", "쌀국수", "pho", "카페", "레스토랑", "restaurant",
           "분식", "한식", "치킨", "피자", "해산물", "고기", "스시", "초밥", "국밥", "찌개"]
KW = ["한식", "국밥", "찌개", "분식"]
KOREAN_NAME_RE = re.compile(r"한식|korean|korea|코리안|삼겹|갈비|국밥|찌개|분식|김밥|떡볶이|냉면|비빔밥|불고기|족발|보쌈|치킨|bbq|고기구이", re.I)


def call(method, params=None, id=1):
    body = {"jsonrpc": "2.0", "id": id, "method": method}
    if params is not None:
        body["params"] = params
    req = urllib.request.Request(URL, data=json.dumps(body).encode(), method="POST",
                                 headers={"Content-Type": "application/json",
                                          "Accept": "application/json, text/event-stream",
                                          "User-Agent": "kamf-audit/1.0"})
    for attempt in range(3):
        try:
            return json.loads(urllib.request.urlopen(req, timeout=120).read().decode("utf-8", "replace"))
        except Exception:
            time.sleep(2)
            if attempt == 2:
                raise


def is_korean(row):
    cat = str(row.get("category") or "")
    nm = str(row.get("name") or "")
    if "한식" in cat:
        return True
    return bool(KOREAN_NAME_RE.search(nm))


def main():
    out = sys.argv[1] if len(sys.argv) > 1 else "nhatrang-cuisine-audit-run.json"
    seen = {}
    for q in QUERIES:
        d = call("tools/call", {"name": "kamf_search_stores",
                                "arguments": {"area": "나트랑", "query": q, "limit": 20,
                                              "include_google": False, "entity_type": "smb"}}, id=5)
        sc = d.get("result", {}).get("structuredContent", {})
        for s in sc.get("stores", []) or []:
            key = (s.get("name") or "") + "|" + str(s.get("address") or "")
            if key not in seen:
                seen[key] = s
        time.sleep(0.2)
    rows = []
    for s in seen.values():
        tw = s.get("tailored") or {}
        rows.append({"name": s.get("name"), "category": s.get("category"),
                     "product_keywords": tw.get("product_keywords") or [],
                     "sub_industry": (tw.get("sub_industry") or {}).get("label_ko")})
    hit = [r for r in rows if any(w in r["product_keywords"] for w in KW)]
    mis = [r for r in hit if not is_korean(r)]
    summary = {
        "rows": len(rows), "korean_keyword_hit": len(hit), "non_korean_misclassified": len(mis),
        "vietnamese_food": sum(1 for r in rows if "베트남 음식" in r["product_keywords"]),
        "cafe_dessert": sum(1 for r in rows if "카페/디저트" in r["product_keywords"]),
        "korean_food": sum(1 for r in rows if "한식" in r["product_keywords"]),
        "generic": sum(1 for r in rows if r["product_keywords"] == ["외식", "음식점"]),
    }
    json.dump({"summary": summary, "rows": rows}, open(out, "w"), ensure_ascii=False, indent=1)
    print(json.dumps(summary, ensure_ascii=False))
    if mis:
        print("MISCLASSIFIED:", len(mis))
        for r in mis[:20]:
            print(" ", r["name"], "|", r["category"], "|", r["product_keywords"])


if __name__ == "__main__":
    main()
