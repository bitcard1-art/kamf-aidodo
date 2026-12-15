#!/usr/bin/env python3
"""나트랑 한식당 재수집·적재 — Google Places API (New).

2026-12-15 37차 배포에 쓴 도구. 키는 환경변수 GOOGLE_PLACES_API_KEY 에서 읽는다
(코드·문서에 키를 적지 않는다).

  # 1) 수집만 (후보 목록 + 상세 → /tmp 파일)
  python3 tools/_nhatrang_korean_places.py collect /tmp/nt-korean

  # 2) 수집 결과를 data/nhatrang-merchants.json 에 적재 (한식 근거가 확인된 곳만)
  python3 tools/_nhatrang_korean_places.py apply /tmp/nt-korean

적재 규칙
- v2 형식 그대로: [pidx, idend, name, branch, li, mi, si, di, addr, lat, lng, floor, ho, tags]
- id `gplace:<place_id>`, P 사전에 `gplace:` 추가, catL 음식 · catM 한식 · catS 한식
- 전화·홈페이지·영업시간·Google Maps 주소는 extra 에. 없는 값은 채우지 않는다.
- KEEP 에 든 후보만 적재한다. 후보 목록이 바뀌면 리뷰로 한식 근거를 확인하고 KEEP 을 고친다
  (Google 업종이 korean_restaurant 여도 베트남 식당·폐업 매장이 섞인다).
"""
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.request

CENTER = {"latitude": 12.2388, "longitude": 109.1967}
BOUNDS = [[12.1887195, 109.1424387], [12.2989685, 109.2264181]]
FIELDS = ','.join([
    'places.id', 'places.displayName', 'places.formattedAddress', 'places.shortFormattedAddress',
    'places.addressComponents', 'places.location', 'places.types', 'places.primaryType',
    'places.primaryTypeDisplayName', 'places.businessStatus', 'places.rating',
    'places.userRatingCount', 'places.priceLevel', 'places.nationalPhoneNumber',
    'places.websiteUri', 'places.googleMapsUri', 'places.regularOpeningHours.weekdayDescriptions',
    'places.reviews',
])
QUERIES = [
    ('Korean restaurant in Nha Trang, Vietnam', 'en'),
    ('나트랑 한식당', 'ko'),
    ('나트랑 삼겹살', 'ko'),
    ('Korean BBQ Nha Trang', 'en'),
    ('nhà hàng Hàn Quốc Nha Trang', 'vi'),
    ('Korean food kimchi bibimbap Nha Trang', 'en'),
    ('한식당 나트랑 갈비 국밥', 'ko'),
    ('Korean fried chicken Nha Trang', 'en'),
]
# 2026-12-15 수집분(68곳) 중 리뷰·상호로 한식 근거가 확인된 52곳의 place_id 는
# tools/_nhatrang_korean_keep.txt 에 있다(apply 가 그 파일을 읽는다).
DAY = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']


def key():
    k = os.environ.get('GOOGLE_PLACES_API_KEY', '')
    if not k:
        sys.exit('GOOGLE_PLACES_API_KEY 가 없습니다.')
    return k


def call(url, body, mask):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method='GET' if data is None else 'POST', headers={
        'Content-Type': 'application/json', 'X-Goog-Api-Key': key(), 'X-Goog-FieldMask': mask})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        print('HTTP', e.code, e.read().decode()[:300])
        return {}


def collect(outdir):
    os.makedirs(outdir, exist_ok=True)
    url = 'https://places.googleapis.com/v1/places:searchText'
    found = {}
    for q, lang in QUERIES:
        d = call(url, {"textQuery": q, "languageCode": lang, "regionCode": "VN", "pageSize": 20,
                       "locationBias": {"circle": {"center": CENTER, "radius": 10000.0}}}, FIELDS)
        for p in d.get('places', []):
            found.setdefault(p['id'], p)
        print(f'{q}: {len(d.get("places", []))}')
        time.sleep(1.0)
    nurl = 'https://places.googleapis.com/v1/places:searchNearby'
    for radius in (10000.0, 20000.0):
        d = call(nurl, {"includedTypes": ["korean_restaurant"], "maxResultCount": 20,
                        "locationRestriction": {"circle": {"center": CENTER, "radius": radius}}}, FIELDS)
        for p in d.get('places', []):
            found.setdefault(p['id'], p)
        print(f'nearby {radius}: {len(d.get("places", []))}')
    details = []
    for pid in found:
        # Place Details 는 GET — body 없이
        details.append(call('https://places.googleapis.com/v1/places/' + pid, None, FIELDS))
        time.sleep(0.15)
    json.dump(details, open(os.path.join(outdir, 'details.json'), 'w'), ensure_ascii=False, indent=1)
    print('candidates:', len(details), '→', outdir)


def hav(a, b, c, e):
    R = 6371000
    p1, p2 = math.radians(a), math.radians(c)
    x = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(e - b) / 2) ** 2
    return 2 * R * math.asin(math.sqrt(x))


def to24(t):
    m = re.match(r'(\d{1,2}):(\d{2})\s*(AM|PM)', t.strip(), re.I)
    if not m:
        return t.strip()
    h, mi, ap = int(m.group(1)) % 12, m.group(2), m.group(3).upper()
    return f'{h + (12 if ap == "PM" else 0):02d}:{mi}'


def hours_line(desc):
    rows = []
    for line in desc or []:
        if ':' not in line:
            continue
        d, rest = line.split(':', 1)
        d, rest = d.strip()[:2], rest.strip()
        if 'Closed' in rest:
            rows.append((d, 'off'))
        elif re.search(r'[–-]', rest):
            a, b = re.split(r'\s*[–-]\s*', rest, 1)
            rows.append((d, f'{to24(a)}-{to24(b)}'))
        else:
            rows.append((d, rest))
    groups = []
    for d, v in rows:
        if groups and groups[-1][1] == v and DAY.index(d) == DAY.index(groups[-1][2][-1]) + 1:
            groups[-1][2].append(d)
        else:
            groups.append([d, v, [d]])
    return ', '.join((g[2][0] if len(g[2]) == 1 else f'{g[2][0]}-{g[2][-1]}') + ' ' + g[1] for g in groups)


def clean_addr(a):
    a = re.sub(r'\s+', ' ', a or '').strip()
    a = re.sub(r',?\s*Khánh Hòa \d{5,6}', '', a)
    a = re.sub(r',?\s*Vietnam$', '', a, flags=re.I)
    a = a.replace(', phường,', ',')
    # 같은 도로명 주소가 두 번 붙은 경우(구글 원본) 뒤엣것을 덜어낸다
    parts = [x.strip() for x in a.split(',') if x.strip()]
    seen, out = set(), []
    for x in parts:
        k = re.sub(r'[^0-9a-zA-Z가-힣]', '', x).lower()
        if k and k in seen:
            continue
        if k:
            seen.add(k)
        out.append(x)
    return ', '.join(out)


def apply(outdir):
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    data = os.path.join(root, 'data', 'nhatrang-merchants.json')
    keepfile = os.path.join(outdir, 'keep.txt')
    if not os.path.exists(keepfile):
        keepfile = os.path.join(os.path.dirname(os.path.abspath(__file__)), '_nhatrang_korean_keep.txt')
    keep = set(x.strip() for x in open(keepfile, encoding='utf-8') if x.strip())
    details = json.load(open(os.path.join(outdir, 'details.json'), encoding='utf-8'))
    j = json.load(open(data, encoding='utf-8'))
    L, M, S, D, P, items = j['L'], j['M'], j['S'], j['D'], j['P'], j['items']
    if '한식' not in M:
        M.append('한식')
    if '한식' not in S:
        S.append('한식')
    if 'gplace:' not in P:
        P.append('gplace:')
    li, mi, si, pidx, pre = L.index('음식'), M.index('한식'), S.index('한식'), P.index('gplace:'), 'gplace:'
    have = {str(r[1]) for r in items}
    added = 0
    for d in details:
        pid = d.get('id')
        if pid not in keep or pid in have:
            continue
        la, lo = d['location']['latitude'], d['location']['longitude']
        if not (BOUNDS[0][0] <= la <= BOUNDS[1][0] and BOUNDS[0][1] <= lo <= BOUNDS[1][1]):
            print('bounds skip', d['displayName']['text'])
            continue
        name = re.sub(r'\s+', ' ', d['displayName']['text']).strip()
        if any(name.lower() == str(r[2]).lower() and hav(la, lo, r[9], r[10]) < 60 for r in items):
            continue
        near = min(items, key=lambda r: hav(la, lo, r[9], r[10]))
        ex = {'src': 'gplace', 'gp': pid}
        if d.get('nationalPhoneNumber'):
            ex['phone'] = d['nationalPhoneNumber']
        if d.get('websiteUri'):
            ex['website'] = d['websiteUri']
        if d.get('googleMapsUri'):
            ex['gmaps'] = d['googleMapsUri']
        h = hours_line(d.get('regularOpeningHours', {}).get('weekdayDescriptions'))
        if h:
            ex['hours'] = h
        items.append([pidx, pid, name, '', li, mi, si, near[7], clean_addr(d.get('formattedAddress')),
                      round(la, 7), round(lo, 7), '', '', 0])
        j.setdefault('extra', {})[pre + pid] = ex
        added += 1
    j['count'] = len(items)
    json.dump(j, open(data, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('added', added, 'total', len(items))


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    {'collect': collect, 'apply': apply}[sys.argv[1]](sys.argv[2])
