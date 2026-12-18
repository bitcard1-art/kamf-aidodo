#!/usr/bin/env python3
"""kamf.aidodo.kr/sitemap-db.xml 생성기 — KAMF 전체 DB 분할 사이트맵 인덱스.

  · 소상공인 매장 kamf_place_scores(637만) · 기업 리드 mined_leads(527만) · 동의 업체 kamf_consents · 중소기업 kr_companies(108,295) · 공공기관(180)
  · Overture Maps 2026-12-16.0 places 9,902만 행(sitemap-ov-0~1980.xml · S3 Parquet 실시간 · 1,981 분할)
  · 실제 분할 사이트맵(파일당 ≤50,000 URL)은 api.aidodo.kr/v1/kamf/sitemap-*.xml 이 동적으로 만든다.
    (consent 1 + smb 258 + lead 256 + sme 3 + public 1 + ov 1,981 = 2,500 분할 · 약 1,107만 URL+
     Overture 9,902만 = 1억 1,077만 URL)
  · 이 스크립트는 그 sitemap-index 를 받아 같은 호스트(kamf.aidodo.kr) 인덱스 파일에 옮겨 적는다.
    (Search Console 은 속성 도메인 kamf.aidodo.kr 의 같은 호스트 사이트맵 제출만 받는다.)

실행:  python3 tools/gen_sitemap_db.py [출력경로]
"""
import re
import sys
import urllib.request

SRC = "https://api.aidodo.kr/v1/kamf/sitemap-index.xml"
OUT = sys.argv[1] if len(sys.argv) > 1 else "sitemap-db.xml"
HEAD = """<?xml version="1.0" encoding="UTF-8"?>
<!-- KAMF DB 분할 사이트맵 인덱스 — kamf.aidodo.kr/sitemap-db.xml
     실제 내용은 api.aidodo.kr/v1/kamf/sitemap-*.xml 이 동적으로 만든다 (소상공인 kamf_place_scores 637만 + 기업 리드 mined_leads 527만 + 중소기업 108,295 + 공공기관 180 + 동의 업체 + Overture Maps 9,902만 행 1,981 분할).
     이 파일은 tools/gen_sitemap_db.py 로 다시 만든다. -->
"""


def main():
    req = urllib.request.Request(SRC, headers={"User-Agent": "kamf-sitemap-db/1.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        xml = r.read().decode("utf-8")
    pairs = re.findall(r"<sitemap><loc>([^<]+)</loc><lastmod>([^<]+)</lastmod></sitemap>", xml)
    if not pairs:
        raise SystemExit("no sitemap entries in " + SRC)
    lines = [HEAD.rstrip("\n"), '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for loc, lastmod in pairs:
        lines.append(f"  <sitemap><loc>{loc}</loc><lastmod>{lastmod}</lastmod></sitemap>")
    lines.append("</sitemapindex>")
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"wrote {OUT}: {len(pairs)} sitemaps")


if __name__ == "__main__":
    main()
