#!/usr/bin/env python3
"""thumbs.js 매칭 규칙을 파이썬으로 옮겨와 전수 분포·오매칭을 점검한다.
   (JS 와 같은 RULES·순서를 유지 — 결과는 참고용, 최종 확인은 브라우저 KAMF_THUMB.key 로 한다.)"""
import json, glob, re, collections, sys

def R(p): return re.compile(p, re.I)

RULES = [
 ['pizza',          R(r'피자|pizza|pizzeria')],
 ['chicken',        R(r'치킨|닭강정|닭\s?\/?\s?오리고기|통닭|chicken|닭\s?구이|닭\s?찜')],
 ['jokbal',         R(r'족발|보쌈|jokbal|bossam')],
 ['chinese',        R(r'중국집|(^|[\s·/&,])중식|중화|마라탕|훠궈|마라|chinese|짬뽕|탕수육|딤섬')],
 ['korean_soup',    R(r'국\s?\/\s?탕|찌개|국밥|설렁탕|곰탕|해장국|순대국|순댓국|삼계탕|감자탕|수제비|추어탕')],
 ['bunsik',         R(r'김밥|만두|분식|떡볶이|순대|튀김|kimbap|mandu|snack\s?bar')],
 ['vietnamese',     R(r'베트남|쌀국수|동남아|phở|pho\b|vietnam|분짜|반미')],
 ['noodles',        R(r'국수|칼국수|냉면|밀면|우동|소바|라멘|일식\s?면|noodle|ramen|udon|soba')],
 ['japanese',       R(r'(^|[\s·/&,])일식|초밥|사시미|스시|sushi|sashimi|돈가스|돈까스|카레|덮밥|오마카세|일본\s?요리|japanese')],
 ['seafood',        R(r'횟집|해산물|해물|복\s?요리|복어|수산물|건어물|젓갈|생선|조개|오징어|seafood|fish\s?market|회\s?\/\s?초밥')],
 ['korean_bbq',     R(r'돼지고기|소고기|구이\s?\/\s?찜|구이|곱창|숯불|바비큐|바베큐|bbq|갈비|고기\s?·?\s?구이|고깃집|육회|정육식당')],
 ['burger',         R(r'버거|햄버거|burger|패스트\s?푸드|fast\s?food')],
 ['bar',            R(r'주점|생맥주|호프|이자카야|유흥|나이트클럽|칵테일|와인\s?바|펍|pub\b|bar\b|wine|(^|\s)바(\s|$)|호프집')],
 ['western',        R(r'경양식|서양식|파스타|스테이크|패밀리레스토랑|이탈리안|프랑스|american|italian|steak|pasta|western|이태리')],
 ['bakery',         R(r'빵|제과|제빵|베이커리|도넛|패스트리|페이스트리|베이글|bakery|donut|pastry|bread|croissant|과자\s?·?\s?제과')],
 ['edu',            R(r'독서실|스터디\s?카페')],
 ['cafe',           R(r'카페|커피|비알코올|찻집|버블티|다방|cafe|coffee|bubble\s?tea|tea\s?house')],
 ['dessert',        R(r'디저트|아이스크림|빙수|케이크|떡\s?\/?\s?한과|한과|떡집|초콜릿|젤라토|dessert|ice\s?cream|gelato|cake|chocolate|와플|마카롱')],
 ['korean_baekban', R(r'백반|한정식|한식|구내식당|뷔페|기타\s?한식|향토\s?음식|향토음식|한국\s?음식|korean')],
 ['nail',           R(r'네일|nail')],
 ['skincare',       R(r'피부\s?관리|피부과|피부\s?\/\s?비뇨기과|에스테틱|체형|비만|skincare|aesthetic')],
 ['dental',         R(r'치과|dental')],
 ['pharmacy',       R(r'약국|약\s?방|건강보조식품|의약|드럭스토어|pharmacy|drug\s?store|drugstore|약사')],
 ['hair',           R(r'미용실|헤어|바버|살롱|이용\s?·\s?미용|뷰티\s?·\s?미용|이용|미용|hair\s?salon|barber|salon')],
 ['fitness',        R(r'헬스\s?장|헬스|피트니스|요가|필라테스|체력단련|gym|fitness|yoga|pilates')],
 ['spa',            R(r'목욕탕|사우나|찜질방|마사지|안마|온천|욕탕|스파|\bspa\b|massage|sauna')],
 ['service',        R(r'수선업')],
 ['realestate',     R(r'부동산|공인\s?중개|real\s?estate|realty')],
 ['butcher',        R(r'정육|육류|butcher|meat\s?shop')],
 ['florist',        R(r'꽃집|꽃\s?배달|플라워|꽃\s?소매|florist|flower')],
 ['cosmetics',      R(r'화장품|cosmetic|beauty\s?supply|향수')],
 ['convenience',    R(r'편의점|convenience')],
 ['grocery',        R(r'슈퍼\s?마켓|슈퍼|마트|식료품|채소|과일|청과|반찬|곡물|곡분|종합\s?소매|종합소매|시장(?!\s?조사)|델리|grocery|supermarket|\bmart\b|delicatessen')],
 ['corporate',      R(r'전문\s?디자인|시각\s?디자인|제품\s?디자인|패션\s?\/?\s?섬유')],
 ['fashion',        R(r'의류|의복|패션|신발|가방|잡화|한복|가발|유아용\s?의류|섬유\s?·\s?의복|boutique|clothing|fashion|apparel')],
 ['auto',           R(r'자동차|모터사이클|타이어|주유|충전소|오토바이|카센터|정비\s?소|auto\s?repair|car\s?wash|car\s?repair|auto\s?shop')],
 ['laundry',        R(r'세탁|빨래방|드라이\s?크리닝|크리닝|dry\s?clean|laundry|의류\s?\/\s?이불\s?수선')],
 ['cleaning',       R(r'청소(?!년)|방제|소독|구충|cleaning|pest\s?control')],
 ['interior',       R(r'인테리어|건축\s?설계|실내\s?장식|리모델링|interior\s?design|remodel')],
 ['karaoke',        R(r'노래방|노래\s?연습장|코인\s?노래|karaoke|노래\s?바')],
 ['leisure',        R(r'만화방|비디오방|PC\s?방|피시방|전자\s?게임장|당구|볼링|골프|수영장|테니스장|탁구장|스쿼시|낚시터|캠핑|글램핑|오락관련|오락장')],
 ['resort',         R(r'펜션|리조트|콘도|풀\s?빌라|풀빌라|resort|pool\s?villa')],
 ['photo',          R(r'사진\s?촬영|사진관|포토\s?스튜디오|photo\s?studio')],
 ['print',          R(r'명함|간판|광고물\s?제작|인쇄|복사|출력|print\s?shop|printing')],
 ['travel',         R(r'여행사|여행\s?·?\s?예약|travel\s?agency|tour\s?operator|투어')],
 ['edu',            R(r'학원|학교|교육|독서실|스터디\s?카페|서점|도서|도서관|academy|school|education|library|tutor|book\s?store|bookstore|study\s?cafe')],
 ['finance',        R(r'은행|금융|보험|증권|핀테크|환전|세무|회계|법무|변호사|법무사|행정사|노무사|변리사|bank|finance|insurance|securities|fintech|tax|law')],
 ['clinic',         R(r'병원|의원|한의원|한방|의료|보건|요양|유사\s?의료|clinic|hospital|medical|veterinar|동물병원')],
 ['hotel',          R(r'호텔|숙박|모텔|여관|게스트하우스|게스트\s?하우스|호스텔|아파트먼트|레지던스|기숙사|고시원|hotel|lodging|guesthouse|hostel|apartment|residence')],
]

FOOD_RE = R(r'음식')
def name_allowed(key, L):
    if not L: return True
    if re.match(r'^(pizza|chicken|burger|jokbal|chinese|korean_soup|korean_bbq|bunsik|vietnamese|noodles|japanese|seafood|bar|western|bakery|cafe|dessert|korean_baekban)$', key):
        return bool(re.search(r'음식', L))
    if re.match(r'^(nail|skincare|dental|pharmacy|hair|fitness|spa)$', key):
        return bool(re.search(r'수리|개인|보건|의료|미용|이용|소매|예술|스포츠', L))
    if re.match(r'^(realestate|grocery|convenience|butcher|florist|cosmetics|fashion|shop)$', key):
        return bool(re.search(r'소매|부동산|사업|과학|기술', L))
    if key == 'auto': return bool(re.search(r'수리|개인|소매|운수|과학|기술', L))
    if key in ('hotel','resort'): return bool(re.search(r'숙박|음식|소매|기타', L))
    if key == 'edu': return bool(re.search(r'교육|소매|음식|기타|예술|스포츠', L))
    if key == 'clinic': return bool(re.search(r'보건|의료|기타|수리|개인|소매', L))
    if key in ('laundry','cleaning','interior','karaoke','photo','print','travel','service','leisure'):
        return bool(re.search(r'수리|개인|사업|기술|과학|예술|스포츠|시설|임대|교육|소매|기타|관광|여가|숙박|음식', L))
    if key == 'finance': return bool(re.search(r'사업|부동산|과학|기술|기타|금융', L))
    if key == 'corporate': return bool(re.search(r'사업|기술|과학|시설|임대|기타|교육|소매', L))
    return True


BR = [
 ('cafe', R(r'카페|커피|다방|찻집|버블티|음료점|cafe|coffee|espresso|tea\s?house|teahouse|bubble\s?tea')),
 ('bakery', R(r'빵|제과|제빵|베이커리|디저트|아이스크림|도넛|케이크|패티세리|bakery|dessert|patisserie|ice\s?cream|donut')),
 ('hotel', R(r'호텔|숙박|숙소|리조트|모텔|게스트하우스|호스텔|아파트먼트|guesthouse|hostel|hotel|resort|lodging|apartment')),
 ('spa', R(r'스파|마사지|뷰티|미용|헤어|네일|바버|살롱|이용·미용|욕탕|사우나|spa|massage|nail|beauty|hair|salon|barber')),
 ('clinic', R(r'약국|병원|의원|클리닉|치과|한의원|의료|보건|스크리닝|pharmacy|clinic|hospital|dental|medical|health')),
 ('edu', R(r'교육|학원|학교|서점|도서|library|school|academy|education|tutor|book')),
 ('finance', R(r'은행|금융|보험|증권|핀테크|환전|세무|회계|법무|bank|finance|financial|insurance|securities|fintech')),
 ('realestate', R(r'부동산|real\s?estate|realty')),
 ('food', R(r'음식|식당|레스토랑|분식|고기|구이|해산물|쌀국수|국밥|찌개|치킨|피자|버거|주점|펍|푸드코트|한식|중식|일식|양식|외식|요리|스테이크|초밥|바비큐|식료품|restaurant|food|seafood|pho|noodle|bbq|grill|pizza|burger|chicken|sushi|kitchen|eatery')),
 ('shop', R(r'마트|편의점|소매|쇼핑|매장|상점|의류|잡화|슈퍼|기념품|화장품|꽃집|shop|store|market|retail|boutique|mall|fashion|florist')),
 ('service', R(r'수리|개인\s?서비스|세탁|이사|청소|용역|repar|laundry|cleaning|service')),
 ('leisure', R(r'관광|여가|예술|스포츠|공원|해변|여행|체육|헬스|오락|노래방|당구|골프|수영|캠핑|낚시|tourist|leisure|travel|attraction|sport|gym|art|museum')),
 ('corporate', R(r'시설|임대|부동산|과학|기술|기업|공공|회사|사업\s?서비스|컨설팅|광고|디자인|엔지니어링|office|corporate|company|public|real\s?estate|tech|agency|consult')),
]

def broad(L, cat):
    if not cat: return 'default'
    for k, rx in BR:
        if rx.search(cat): return k
    if re.search(r'숙박', L): return 'hotel'
    if re.search(r'교육', L): return 'edu'
    if re.search(r'보건|의료', L): return 'clinic'
    if re.search(r'부동산', L): return 'realestate'
    if re.search(r'음식', L): return 'food'
    if re.search(r'소매', L): return 'shop'
    if re.search(r'수리|개인', L): return 'service'
    if re.search(r'예술|스포츠|관광|여가', L): return 'leisure'
    if re.search(r'과학|기술|시설|임대|사업', L): return 'corporate'
    return 'default'

FOOD_KEYS = set(['pizza','chicken','jokbal','chinese','korean_soup','bunsik','vietnamese','noodles','japanese','seafood','korean_bbq','burger','bar','western','bakery','cafe','dessert','korean_baekban'])
GENERIC_FOOD = set(['korean_baekban','food'])
def match_rules(s, food_only=False):
    if not s: return ''
    for k, rx in RULES:
        if food_only and k not in FOOD_KEYS: continue
        if rx.search(s): return k
    return ''

def key_for(catS, catM, catL, name, category=''):
    spec = ' '.join([x for x in [category, catS] if x]).strip()
    k = match_rules(spec)
    if k and k not in GENERIC_FOOD: return k, 'A'
    if k:
        kn = match_rules(name, True)
        if kn and name_allowed(kn, catL): return kn, "A'"
        return k, 'A2'
    k = match_rules(name)
    if k and name_allowed(k, catL): return k, 'B'
    k = match_rules(catM)
    if k: return k, 'C'
    allc = ' '.join([x for x in [category, catS, catM, catL] if x])
    return broad(catL, allc), 'D'

def main():
    files = [f for f in sorted(glob.glob('data/regions/*.json')) if not f.endswith('manifest.json')]
    dist = collections.Counter(); bystage = collections.Counter()
    s2k = collections.defaultdict(collections.Counter)
    total = 0
    for f in files:
        d = json.load(open(f)); L, M, S = d['L'], d['M'], d['S']
        for it in d['items']:
            total += 1
            nm = it[2] or ''
            k, st = key_for(S[it[6]], M[it[5]], L[it[4]], nm)
            dist[k] += 1; bystage[st] += 1
            if len(s2k) < 300: s2k[S[it[6]]][k] += 1
    print('TOTAL', total)
    print('stage', bystage.most_common())
    print('--- key distribution ---')
    for k, v in dist.most_common():
        print(f'{v:8d} {100*v/total:5.1f}% {k}')
    print('--- top S category -> key (top 60) ---')
    # recompute S counts
    Sc = collections.Counter()
    for f in files:
        d = json.load(open(f)); S = d['S']
        for it in d['items']: Sc[S[it[6]]] += 1
    for s, c in Sc.most_common(60):
        print(f'{c:8d} {s} -> {s2k[s].most_common(2)}')

if __name__ == '__main__':
    main()
