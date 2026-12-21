#!/usr/bin/env python3
"""세부 업종 썸네일 매칭 로컬 검증 (2026-12-21 v2).
   - 로컬 HTTP 서버로 index.html 열고 KAMF_THUMB.key() 규칙 표본 검증
   - 검색어(피자·스시·족발신선생·아이리조트·네일) 결과 카드의 썸네일 이미지 확인
   - 콘솔 에러 0 · 깨진 이미지 0
usage: python3 tools/probe_thumbs_local.py [local|live] [port]"""
import json, os, sys, threading, glob
from http.server import HTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
MODE = sys.argv[1] if len(sys.argv) > 1 else 'local'
PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 8799
BASE = 'https://kamf.aidodo.kr' if MODE == 'live' else f'http://127.0.0.1:{PORT}'

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def __init__(self, *a, **kw): super().__init__(*a, directory=ROOT, **kw)

def serve():
    httpd = HTTPServer(('127.0.0.1', PORT), Quiet)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd

# 매칭 규칙 표본 — [name, catL, catM, catS, category, 기대 key]
SAMPLES = [
    ['피자헛 서울시청점', '음식', '기타 간이', '기타 간이', '', 'pizza'],
    ['도미노피자 명동', '음식', '기타 간이', '피자', '', 'pizza'],
    ['스시로', '음식', '일식', '일식 회/초밥', '', 'japanese'],
    ['스시야', '음식', '음식', '', '', 'japanese'],
    ['족발신선생', '음식', '한식', '족발/보쌈', '', 'jokbal'],
    ['아이리조트', '숙박', '일반 숙박', '펜션', '', 'resort'],
    ['네일아트', '수리·개인', '이용·미용', '', '', 'nail'],
    ['글램핑 네일', '수리·개인', '이용·미용', '네일숍', '', 'nail'],
    ['쌀국수 포', '음식', '기타 간이', '기타 간이', '', 'vietnamese'],
    ['Phở Hà Nội', '음식', '음식', '', '', 'vietnamese'],
    ['BBQ치킨', '음식', '기타 간이', '치킨', '', 'chicken'],
    ['한우숯불갈비', '음식', '한식', '소고기 구이/찜', '', 'korean_bbq'],
    ['김밥천국', '음식', '기타 간이', '김밥/만두/분식', '', 'bunsik'],
    ['해산물구이', '음식', '한식', '해산물 구이/찜', '', 'seafood'],
    ['마라탕', '음식', '중식', '마라탕/훠궈', '', 'chinese'],
    ['생맥주 호프', '음식', '주점', '생맥주 전문', '', 'bar'],
    ['파스타', '음식', '서양식', '파스타/스테이크', '', 'western'],
    ['파리바게뜨', '음식', '기타 간이', '빵/도넛', '', 'bakery'],
    ['아이스크림', '음식', '기타 간이', '아이스크림/빙수', '', 'dessert'],
    ['스타벅스', '음식', '비알코올', '카페', '', 'cafe'],
    ['헤어스케치', '수리·개인', '이용·미용', '미용실', '', 'hair'],
    ['피부관리실', '수리·개인', '이용·미용', '피부 관리실', '', 'skincare'],
    ['치과의원', '보건의료', '의원', '치과의원', '', 'dental'],
    ['약국', '보건의료', '의약·화장품 소매', '약국', '', 'pharmacy'],
    ['헬스장', '예술·스포츠', '스포츠 서비스', '헬스장', '', 'fitness'],
    ['요가학원', '교육', '기타 교육', '요가/필라테스 학원', '', 'fitness'],
    ['사우나', '수리·개인', '욕탕·신체관리', '목욕탕/사우나', '', 'spa'],
    ['부동산', '부동산', '부동산 서비스', '부동산 중개/대리업', '', 'realestate'],
    ['슈퍼마켓', '소매', '종합 소매', '슈퍼마켓', '', 'grocery'],
    ['GS25', '소매', '종합 소매', '편의점', '', 'convenience'],
    ['여성의류', '소매', '섬유·의복·신발 소매', '여성 의류 소매업', '', 'fashion'],
    ['화장품', '소매', '의약·화장품 소매', '화장품 소매업', '', 'cosmetics'],
    ['꽃집', '소매', '식물 소매', '꽃집', '', 'florist'],
    ['정육점', '소매', '식료품 소매', '정육점', '', 'butcher'],
    ['자동차정비', '수리·개인', '자동차 수리·세차', '자동차 정비소', '', 'auto'],
    ['세탁소', '수리·개인', '세탁', '세탁소', '', 'laundry'],
    ['인테리어', '과학·기술', '전문 디자인', '인테리어 디자인업', '', 'interior'],
    ['노래방', '예술·스포츠', '유원지·오락', '노래방', '', 'karaoke'],
    ['청소', '수리·개인', '청소·방제', '건축물 일반 청소업', '', 'cleaning'],
    ['사진관', '예술·스포츠', '사진 촬영', '사진촬영업', '', 'photo'],
    ['명함 간판', '과학·기술', '인쇄·제품제작', '명함/간판/광고물 제작', '', 'print'],
    ['여행사', '예술·스포츠', '여행사·보조', '여행사', '', 'travel'],
    ['백반집', '음식', '한식', '백반/한정식', '', 'korean_baekban'],
    ['국밥집', '음식', '한식', '국/탕/찌개류', '', 'korean_soup'],
    ['분식', '음식', '기타 간이', '김밥/만두/분식', '', 'bunsik'],
    ['버거킹', '음식', '기타 간이', '버거', '', 'burger'],
    ['국수', '음식', '한식', '국수/칼국수', '', 'noodles'],
    ['학원', '교육', '일반 교육', '입시·교과학원', '', 'edu'],
    ['은행', '과학·기술', '금융', '', '', 'finance'],
    ['병원', '보건의료', '의원', '내과/소아과 의원', '', 'clinic'],
    ['호텔', '숙박', '일반 숙박', '여관/모텔', '', 'hotel'],
    ['국일식당', '음식', '한식', '백반/한정식', '', 'korean_baekban'],
    ['가마솥순대국밥', '음식', '한식', '백반/한정식', '', 'korean_soup'],
    ['제일식품', '음식', '기타 간이', '그 외 기타 간이 음식점', '', 'food'],
    ['대봉수대학로족발.보쌈', '음식', '한식', '백반/한정식', '', 'jokbal'],
    ['강촌숯불닭갈비', '음식', '한식', '백반/한정식', '', 'korean_bbq'],
    ['미소쌀국수', '음식', '한식', '백반/한정식', '', 'vietnamese'],
    ['이자카야희망', '음식', '한식', '백반/한정식', '', 'bar'],
    ['칼국수&냉면', '음식', '한식', '백반/한정식', '', 'noodles'],
    ['스터디카페 서울', '예술·스포츠', '유원지·오락', '독서실/스터디 카페', '', 'edu'],
    ['오늘의집', '소매', '섬유·의복·신발 소매', '여성 의류 소매업', '', 'fashion'],
    ['아무개', '과학·기술', '시장 조사', '시장 조사 및 여론 조사업', '', 'corporate'],
    ['아무개', '교육', '기타 교육', '청소년 수련시설', '', 'edu'],
    ['아무개', '수리·개인', '기타 가정용품 수리', '의류/이불 수선업', '', 'service'],
    ['아무개', '과학·기술', '전문 디자인', '패션/섬유/기타 전문 디자인업', '', 'corporate'],
    ['아무개', '과학·기술', '기타 전문 과학', '사업/무형 재산권 중개업', '', 'corporate'],
    ['아무개', '예술·스포츠', '유원지·오락', 'PC방', '', 'leisure'],
    ['아무개', '숙박', '일반 숙박', '캠핑/글램핑', '', 'leisure'],
    ['Spaghetti House', '음식', '서양식', '파스타/스테이크', '', 'western'],
]

with sync_playwright() as p:
    if MODE == 'local':
        httpd = serve()
    b = p.chromium.launch(headless=True)
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, locale='ko-KR', device_scale_factor=2)
    pg = ctx.new_page()
    errs = []
    pg.on('console', lambda m: errs.append(m.type + ': ' + m.text[:300]) if m.type == 'error' else None)
    pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)[:300]))
    pg.goto(BASE + '/?region=11140', wait_until='domcontentloaded')
    pg.wait_for_function("()=>window.KAMF_IKSAN && window.KAMF_IKSAN.ready && window.KAMF_IKSAN.ready()", timeout=60000)
    pg.wait_for_timeout(1500)

    # 1) 규칙 표본
    res = pg.evaluate("""(samples) => samples.map(s => {
        const it = { name: s[0], catL: s[1], catM: s[2], catS: s[3], category: s[4] };
        return { name: s[0], got: window.KAMF_THUMB.key(it), want: s[5], file: window.KAMF_THUMB.path(window.KAMF_THUMB.key(it)) };
    })""", SAMPLES)
    bad = [r for r in res if r['got'] != r['want']]
    print('RULES', len(res), 'ok', len(res) - len(bad), 'bad', len(bad))
    for r in bad: print('  BAD', r)

    # 1b) 서울 중구 24,847곳 실제 아이템 분포 (catS -> key)
    dist = pg.evaluate("""async () => {
        const items = await window.KAMF_IKSAN.load('11140');
        const d = {}, byS = {}, bad = [];
        for (const it of items) {
          const k = window.KAMF_THUMB.key(it);
          d[k] = (d[k] || 0) + 1;
          const s = it.catS || '(빈 소분류)';
          if (!byS[s]) byS[s] = {};
          byS[s][k] = (byS[s][k] || 0) + 1;
          if (!window.KAMF_THUMB.KEYS[k]) bad.push(k);
        }
        const topS = Object.entries(byS).map(([s, m]) => {
          const entries = Object.entries(m).sort((a,b)=>b[1]-a[1]);
          return [entries[0][1], s, entries[0][0], entries.length];
        }).sort((a,b)=>b[0]-a[0]).slice(0, 40);
        return { n: items.length, keys: Object.keys(d).length, d: Object.entries(d).sort((a,b)=>b[1]-a[1]), topS, bad: bad.slice(0,5) };
    }""")
    print('DIST n', dist['n'], 'keys', dist['keys'], 'bad', dist['bad'])
    print('DIST top', json.dumps(dist['d'][:18], ensure_ascii=False))
    for row in dist['topS'][:25]: print('   S', json.dumps(row, ensure_ascii=False))

    # 2) 검색어별 카드 썸네일
    for q in ['피자', '스시', '족발신선생', '아이리조트', '네일']:
        pg.fill('#dirSearch', q)
        pg.wait_for_timeout(900)
        pg.press('#dirSearch', 'Enter')
        pg.wait_for_timeout(2200)
        info = pg.evaluate("""() => {
            const vis=el=>!!el && el.checkVisibility({checkVisibilityCSS:true});
            const cards = Array.from(document.querySelectorAll('.ik-card')).filter(vis).slice(0, 8);
            const out = cards.map(c => {
              const img = c.querySelector('.ik-thumb img');
              const nm = c.querySelector('.ik-name') ? c.querySelector('.ik-name').innerText : '';
              const cat = c.querySelector('.ik-cat-inline') ? c.querySelector('.ik-cat-inline').innerText : '';
              return { name: nm.slice(0, 30), cat: cat.slice(0, 40), src: img ? img.getAttribute('src') : null, dcat: img ? img.getAttribute('data-cat') : null };
            });
            const dt = document.querySelector('.df-dt-thumb img');
            const dtn = document.querySelector('.df-dt-name, #dfDetailName, .df-dt-h b, .df-dt-name b');
            if (!out.length && dt) out.push({ detail: true, name: dtn ? dtn.innerText.slice(0,30) : '', src: dt.getAttribute('src'), dcat: dt.getAttribute('data-cat') });
            return out;
        }""")
        print('QUERY', q, 'cards', len(info))
        for x in info[:5]: print('   ', json.dumps(x, ensure_ascii=False))

    # 3) 깨진 이미지
    broken = pg.evaluate("""() => {
        const imgs = Array.from(document.querySelectorAll('.ik-thumb img'));
        const seen = new Set(); const out = [];
        for (const i of imgs) { const s = i.getAttribute('src'); if (seen.has(s)) continue; seen.add(s);
          if (i.complete && i.naturalWidth === 0) out.push(s); }
        return { total: imgs.length, uniq: seen.size, broken: out };
    }""")
    print('BROKEN', json.dumps(broken, ensure_ascii=False))
    print('ERRS', json.dumps(errs, ensure_ascii=False))
    ctx.close(); b.close()
    if MODE == 'local': httpd.shutdown()
