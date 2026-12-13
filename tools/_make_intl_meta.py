#!/usr/bin/env python3
"""일회성 준비 스크립트 — 신규 37개 해외 도시의 지역 메타를 tools/intl_city_meta.json 으로 만든다.

- 이름·별칭·상권(구) 별칭은 여기 표에 적는다.
- intl-sea-india 11개 도시는 수집 작업이 남긴 _manifest_entries.json 을 그대로 쓴다(검수된 값).
- 건수·중심 좌표·상권 목록(D)은 각 v2 파일에서 읽어 대조한다.
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
SRCDB = os.path.join(os.path.dirname(os.path.dirname(HERE)), 'kamf-merchant-db')
OUT = os.path.join(HERE, 'intl_city_meta.json')

GROUPS = [
    ('EXTDE', ['독일', 'Germany', 'Germany', 'ドイツ', '德國'],
     ['독일', 'germany', 'deutschland', 'ドイツ', '德國']),
    ('EXTIT', ['이탈리아', 'Italy', 'Italy', 'イタリア', '義大利'],
     ['이탈리아', 'italy', 'italia', 'イタリア', '義大利']),
    ('EXTNL', ['네덜란드', 'Netherlands', 'Netherlands', 'オランダ', '荷蘭'],
     ['네덜란드', 'netherlands', 'holland', 'オランダ', '荷蘭']),
    ('EXTBE', ['벨기에', 'Belgium', 'Belgium', 'ベルギー', '比利時'],
     ['벨기에', 'belgium', 'belgique', 'ベルギー', '比利時']),
    ('EXTPT', ['포르투갈', 'Portugal', 'Portugal', 'ポルトガル', '葡萄牙'],
     ['포르투갈', 'portugal', 'ポルトガル', '葡萄牙']),
    ('EXTAT', ['오스트리아', 'Austria', 'Austria', 'オーストリア', '奧地利'],
     ['오스트리아', 'austria', 'österreich', 'オーストリア', '奧地利']),
    ('EXTCZ', ['체코', 'Czechia', 'Czechia', 'チェコ', '捷克'],
     ['체코', 'czechia', 'czech', 'チェコ', '捷克']),
    ('EXTHU', ['헝가리', 'Hungary', 'Hungary', 'ハンガリー', '匈牙利'],
     ['헝가리', 'hungary', 'ハンガリー', '匈牙利']),
    ('EXTPL', ['폴란드', 'Poland', 'Poland', 'ポーランド', '波蘭'],
     ['폴란드', 'poland', 'ポーランド', '波蘭']),
    ('EXTSE', ['스웨덴', 'Sweden', 'Sweden', 'スウェーデン', '瑞典'],
     ['스웨덴', 'sweden', 'スウェーデン', '瑞典']),
    ('EXTDK', ['덴마크', 'Denmark', 'Denmark', 'デンマーク', '丹麥'],
     ['덴마크', 'denmark', 'デンマーク', '丹麥']),
    ('EXTIE', ['아일랜드', 'Ireland', 'Ireland', 'アイルランド', '愛爾蘭'],
     ['아일랜드', 'ireland', 'アイルランド', '愛爾蘭']),
    ('EXTGR', ['그리스', 'Greece', 'Greece', 'ギリシャ', '希臘'],
     ['그리스', 'greece', 'hellas', 'ギリシャ', '希臘']),
    ('EXTTR', ['튀르키예', 'Türkiye', 'Türkiye', 'トルコ', '土耳其'],
     ['튀르키예', '터키', 'turkiye', 'türkiye', 'turkey', 'トルコ', '土耳其']),
    ('EXTCH', ['스위스', 'Switzerland', 'Switzerland', 'スイス', '瑞士'],
     ['스위스', 'switzerland', 'schweiz', 'スイス', '瑞士']),
    ('EXTBR', ['브라질', 'Brazil', 'Brazil', 'ブラジル', '巴西'],
     ['브라질', 'brazil', 'brasil', 'ブラジル', '巴西']),
    ('EXTAR', ['아르헨티나', 'Argentina', 'Argentina', 'アルゼンチン', '阿根廷'],
     ['아르헨티나', 'argentina', 'アルゼンチン', '阿根廷']),
    ('EXTCL', ['칠레', 'Chile', 'Chile', 'チリ', '智利'],
     ['칠레', 'chile', 'チリ', '智利']),
    ('EXTCO', ['콜롬비아', 'Colombia', 'Colombia', 'コロンビア', '哥倫比亞'],
     ['콜롬비아', 'colombia', 'コロンビア', '哥倫比亞']),
    ('EXTPE', ['페루', 'Peru', 'Peru', 'ペルー', '秘魯'],
     ['페루', 'peru', 'ペルー', '秘魯']),
]

# code, key, group, src(상대경로), ko, en, vi, ja, zh, aliases, 상권 별칭(한국어 상권명 → 현지·영문)
CITIES = [
    # ---------------- 유럽 서·남부
    ('DE_BERLIN', 'berlin', 'EXTDE', 'intl-europe-west/berlin-merchants.json',
     '베를린', 'Berlin', 'Berlin', 'ベルリン', '柏林',
     ['베를린', '베를린시', 'berlin', 'ベルリン', '柏林', '미테'],
     {'노이쾰른': ['neukolln', 'neukölln'], '미테': ['mitte'],
      '샤를로텐부르크': ['charlottenburg'], '크로이츠베르크': ['kreuzberg'],
      '프렌츨라우어베르크': ['prenzlauer berg', 'prenzlauerberg']}),
    ('DE_MUNICH', 'munich', 'EXTDE', 'intl-europe-west/munich-merchants.json',
     '뮌헨', 'Munich', 'Munich', 'ミュンヘン', '慕尼黑',
     ['뮌헨', '뮌헨시', 'munich', 'münchen', 'muenchen', 'ミュンヘン', '慕尼黑'],
     {'루트비히스포어슈타트': ['ludwigsvorstadt'], '막스포어슈타트': ['maxvorstadt'],
      '슈바빙': ['schwabing'], '알트슈타트': ['altstadt', 'altstadt-lehel']}),
    ('DE_FRANKFURT', 'frankfurt', 'EXTDE', 'intl-europe-west/frankfurt-merchants.json',
     '프랑크푸르트', 'Frankfurt', 'Frankfurt', 'フランクフルト', '法蘭克福',
     ['프랑크푸르트', '프랑크푸르트암마인', 'frankfurt', 'frankfurt am main', 'フランクフルト', '法蘭克福'],
     {'노르트엔트': ['nordend'], '반호프스피어텔': ['bahnhofsviertel'], '베스트엔트': ['westend'],
      '인넨슈타트': ['innenstadt'], '작센하우젠': ['sachsenhausen']}),
    ('IT_ROME', 'rome', 'EXTIT', 'intl-europe-west/rome-merchants.json',
     '로마', 'Rome', 'Rome', 'ローマ', '羅馬',
     ['로마', 'rome', 'roma', 'ローマ', '羅馬'],
     {'몬티': ['monti'], '센트로 스토리코': ['centro storico'], '테스타치오': ['testaccio'],
      '트라스테베레': ['trastevere'], '프라티': ['prati']}),
    ('IT_MILAN', 'milan', 'EXTIT', 'intl-europe-west/milan-merchants.json',
     '밀라노', 'Milan', 'Milan', 'ミラノ', '米蘭',
     ['밀라노', 'milan', 'milano', 'ミラノ', '米蘭'],
     {'나빌리': ['navigli'], '두오모·브레라': ['duomo', 'brera'], '포르타 로마나': ['porta romana'],
      '포르타누오바': ['porta nuova']}),
    ('ES_MADRID', 'madrid', 'EXTES', 'intl-europe-west/madrid-merchants.json',
     '마드리드', 'Madrid', 'Madrid', 'マドリード', '馬德里',
     ['마드리드', 'madrid', 'マドリード', '馬德里'],
     {'라 라티나': ['la latina'], '살라망카': ['salamanca'], '솔·센트로': ['sol', 'centro'],
      '추에카': ['chueca']}),
    ('NL_AMSTERDAM', 'amsterdam', 'EXTNL', 'intl-europe-west/amsterdam-merchants.json',
     '암스테르담', 'Amsterdam', 'Amsterdam', 'アムステルダム', '阿姆斯特丹',
     ['암스테르담', 'amsterdam', 'アムステルダム', '阿姆斯特丹'],
     {'더 파이프': ['de pijp', 'pijp'], '센트룸': ['centrum'], '요르단': ['jordaan'], '주트': ['zuid']}),
    ('BE_BRUSSELS', 'brussels', 'EXTBE', 'intl-europe-west/brussels-merchants.json',
     '브뤼셀', 'Brussels', 'Brussels', 'ブリュッセル', '布魯塞爾',
     ['브뤼셀', '브뤼셀시', 'brussels', 'bruxelles', 'brussel', 'ブリュッセル', '布魯塞爾'],
     {'EU지구': ['eu quarter', 'european quarter'], '브뤼셀 중심가': ['grand place', 'centrum'],
      '생질': ['saint-gilles', 'st gilles'], '이셀': ['ixelles']}),
    ('PT_LISBON', 'lisbon', 'EXTPT', 'intl-europe-west/lisbon-merchants.json',
     '리스본', 'Lisbon', 'Lisbon', 'リスボン', '里斯本',
     ['리스본', 'lisbon', 'lisboa', 'リスボン', '里斯本'],
     {'바이루 알투': ['bairro alto'], '바이샤·시아두': ['baixa', 'chiado'], '벨렝': ['belem', 'belém'],
      '알파마': ['alfama'], '카이스 두 소드레': ['cais do sodre', 'cais do sodré'],
      '프린시피 레알': ['principe real', 'príncipe real']}),
    # ---------------- 유럽 중·북·동부
    ('CH_ZURICH', 'zurich', 'EXTCH', 'intl-europe-east-north/zurich-merchants.json',
     '취리히', 'Zurich', 'Zurich', 'チューリッヒ', '蘇黎世',
     ['취리히', 'zurich', 'zürich', 'zuerich', 'チューリッヒ', '蘇黎世'],
     {'니더도르프': ['niederdorf'], '랑슈트라세': ['langstrasse'], '알트슈타트·반호프': ['altstadt', 'bahnhof'],
      '에셔비스': ['escher wyss', 'escherwyss'], '제펠트': ['seefeld']}),
    ('AT_VIENNA', 'vienna', 'EXTAT', 'intl-europe-east-north/vienna-merchants.json',
     '빈', 'Vienna', 'Vienna', 'ウィーン', '維也納',
     ['빈', '비엔나', 'vienna', 'wien', 'ウィーン', '維也納'],
     {'나슈마르크트·비덴': ['naschmarkt', 'wieden'], '노이바우': ['neubau'],
      '레오폴트슈타트': ['leopoldstadt'], '마리아힐프': ['mariahilf'],
      '인네레 슈타트': ['innere stadt']}),
    ('CZ_PRAGUE', 'prague', 'EXTCZ', 'intl-europe-east-north/prague-merchants.json',
     '프라하', 'Prague', 'Prague', 'プラハ', '布拉格',
     ['프라하', 'prague', 'praha', 'プラハ', '布拉格'],
     {'노베 메스토': ['nove mesto', 'nové město'], '말라 스트라나': ['mala strana', 'malá strana'],
      '비노흐라디': ['vinohrady'], '스타레 메스토': ['stare mesto', 'staré město', 'old town'],
      '카를린': ['karlin', 'karlín']}),
    ('HU_BUDAPEST', 'budapest', 'EXTHU', 'intl-europe-east-north/budapest-merchants.json',
     '부다페스트', 'Budapest', 'Budapest', 'ブダペスト', '布達佩斯',
     ['부다페스트', 'budapest', 'ブダペスト', '布達佩斯'],
     {'벨바로시': ['belvaros', 'belváros'], '부다 성': ['buda castle', 'budai var'],
      '에르제베트바로시': ['erzsebetvaros', 'erzsébetváros'], '요제프바로시': ['jozsefvaros', 'józsefváros'],
      '테레즈바로시': ['terezvaros', 'terézváros']}),
    ('PL_WARSAW', 'warsaw', 'EXTPL', 'intl-europe-east-north/warsaw-merchants.json',
     '바르샤바', 'Warsaw', 'Warsaw', 'ワルシャワ', '華沙',
     ['바르샤바', 'warsaw', 'warszawa', 'ワルシャワ', '華沙'],
     {'볼라': ['wola'], '스루드미에시치에': ['srodmiescie', 'śródmieście'],
      '스타레 미아스토': ['stare miasto', 'old town'], '포비실레': ['powisle', 'powiśle'], '프라가': ['praga']}),
    ('SE_STOCKHOLM', 'stockholm', 'EXTSE', 'intl-europe-east-north/stockholm-merchants.json',
     '스톡홀름', 'Stockholm', 'Stockholm', 'ストックホルム', '斯德哥爾摩',
     ['스톡홀름', 'stockholm', 'ストックホルム', '斯德哥爾摩'],
     {'감라 스탄': ['gamla stan', 'old town'], '노르말름': ['norrmalm'], '바사스탄': ['vasastan'],
      '쇠데르말름': ['sodermalm', 'södermalm'], '외스테르말름': ['ostermalm', 'östermalm']}),
    ('DK_COPENHAGEN', 'copenhagen', 'EXTDK', 'intl-europe-east-north/copenhagen-merchants.json',
     '코펜하겐', 'Copenhagen', 'Copenhagen', 'コペンハーゲン', '哥本哈根',
     ['코펜하겐', 'copenhagen', 'københavn', 'kobenhavn', 'コペンハーゲン', '哥本哈根'],
     {'네레브로': ['norrebro', 'nørrebro'], '베스테르브로': ['vesterbro'], '인드레 뷔': ['indre by'],
      '크리스티안스하운': ['christianshavn'], '프레데릭스베르': ['frederiksberg']}),
    ('IE_DUBLIN', 'dublin', 'EXTIE', 'intl-europe-east-north/dublin-merchants.json',
     '더블린', 'Dublin', 'Dublin', 'ダブリン', '都柏林',
     ['더블린', 'dublin', 'ダブリン', '都柏林'],
     {'그라프턴·시티센터': ['grafton', 'city centre', 'city center'], '도크랜즈': ['docklands'],
      '스미스필드': ['smithfield'], '스티븐스 그린': ['st stephens green'],
      '템플 바': ['temple bar'], '포토벨로': ['portobello'],
      '헨리·캐펄 스트리트': ['henry street', 'capel street']}),
    ('GR_ATHENS', 'athens', 'EXTGR', 'intl-europe-east-north/athens-merchants.json',
     '아테네', 'Athens', 'Athens', 'アテネ', '雅典',
     ['아테네', 'athens', 'athina', 'athína', 'アテネ', '雅典'],
     {'가지·케라메이코스': ['gazi', 'kerameikos'], '모나스티라키·프시리': ['monastiraki', 'psiri', 'psyrri'],
      '신타그마·콜로나키': ['syntagma', 'kolonaki'], '엑사르히아': ['exarchia', 'exarcheia'], '플라카': ['plaka']}),
    ('TR_ISTANBUL', 'istanbul', 'EXTTR', 'intl-europe-east-north/istanbul-merchants.json',
     '이스탄불', 'Istanbul', 'Istanbul', 'イスタンブール', '伊斯坦堡',
     ['이스탄불', '이스탄부르', 'istanbul', 'i̇stanbul', 'イスタンブール', '伊斯坦堡', '伊斯坦布爾'],
     {'갈라타·카라쾨이': ['galata', 'karakoy', 'karaköy'], '니샨타쉬': ['nisantasi', 'nişantaşı'],
      '술탄아흐메트': ['sultanahmet'], '에미뇌뉴·그랜드바자르': ['eminonu', 'eminönü', 'grand bazaar'],
      '카드쾨이': ['kadikoy', 'kadıköy'], '탁심·베이욜루': ['taksim', 'beyoglu', 'beyoğlu']}),
    # ---------------- 중남미
    ('BR_SAOPAULO', 'saopaulo', 'EXTBR', 'intl-latam/saopaulo-merchants.json',
     '상파울루', 'São Paulo', 'São Paulo', 'サンパウロ', '聖保羅',
     ['상파울루', '상파울로', 'saopaulo', 'são paulo', 'sao paulo', 'サンパウロ', '聖保羅'],
     {'아베니다 파울리스타': ['avenida paulista', 'paulista'], '자르딩스': ['jardins'],
      '빌라 마달레나': ['vila madalena'], '피녜이루스': ['pinheiros'], '센트루': ['centro']}),
    ('BR_RIO', 'rio', 'EXTBR', 'intl-latam/rio-merchants.json',
     '리우데자네이루', 'Rio de Janeiro', 'Rio de Janeiro', 'リオデジャネイロ', '里約熱內盧',
     ['리우데자네이루', '리우', 'rio', 'riodejaneiro', 'rio de janeiro', 'リオデジャネイロ', '里約熱內盧'],
     {'코파카바나': ['copacabana'], '이파네마': ['ipanema'], '보타포구': ['botafogo'], '센트루': ['centro']}),
    ('AR_BUENOSAIRES', 'buenosaires', 'EXTAR', 'intl-latam/buenosaires-merchants.json',
     '부에노스아이레스', 'Buenos Aires', 'Buenos Aires', 'ブエノスアイレス', '布宜諾斯艾利斯',
     ['부에노스아이레스', '부에노스', 'buenosaires', 'buenos aires', 'ブエノスアイレス', '布宜諾斯艾利斯'],
     {'팔레르모': ['palermo'], '레콜레타': ['recoleta'], '미크로센트루': ['microcentro'],
      '푸에르토 마데로': ['puerto madero']}),
    ('CL_SANTIAGO', 'santiago', 'EXTCL', 'intl-latam/santiago-merchants.json',
     '산티아고', 'Santiago', 'Santiago', 'サンティアゴ', '聖地牙哥',
     ['산티아고', 'santiago', 'サンティアゴ', '聖地牙哥'],
     {'프로비덴시아': ['providencia'], '라스 콘데스': ['las condes'], '센트루': ['centro']}),
    ('CO_BOGOTA', 'bogota', 'EXTCO', 'intl-latam/bogota-merchants.json',
     '보고타', 'Bogotá', 'Bogotá', 'ボゴタ', '波哥大',
     ['보고타', '보고따', 'bogota', 'bogotá', 'ボゴタ', '波哥大'],
     {'소나 로사': ['zona rosa'], '차피네로': ['chapinero'], '우사켄': ['usaquen', 'usaquén']}),
    ('PE_LIMA', 'lima', 'EXTPE', 'intl-latam/lima-merchants.json',
     '리마', 'Lima', 'Lima', 'リマ', '利馬',
     ['리마', 'lima', 'リマ', '利馬'],
     {'미라플로레스': ['miraflores'], '바랑코': ['barranco'], '산 이시드로': ['san isidro']}),
    ('CO_MEDELLIN', 'medellin', 'EXTCO', 'intl-latam/medellin-merchants.json',
     '메데인', 'Medellín', 'Medellín', 'メデジン', '麥德林',
     ['메데인', '메데진', 'medellin', 'medellín', 'メデジン', '麥德林'],
     {'엘 포블라도': ['el poblado'], '로렐레스': ['laureles']}),
]

SEA_MANIFEST = os.path.join(SRCDB, 'intl-sea-india', '_manifest_entries.json')


def main():
    groups = [{'key': k, 'label': lab, 'aliases': ali} for k, lab, ali in GROUPS]
    cities = []
    for code, key, group, src, ko, en, vi, ja, zh, aliases, forms in CITIES:
        path = os.path.join(SRCDB, src)
        doc = json.load(open(path, encoding='utf-8'))
        d = set(doc['D'])
        missing = [w for w in forms if w not in d]
        if missing:
            raise SystemExit('%s: 상권 이름이 파일에 없습니다 %s (파일에 있는 값: %s)' % (code, missing, sorted(d)))
        if doc['code'] != code:
            raise SystemExit('%s: 파일 코드가 %s 입니다' % (code, doc['code']))
        cities.append({
            'key': key, 'code': code, 'group': group, 'src': src,
            'out': key + '-merchants.json',
            'ko': ko, 'en': en, 'vi': vi, 'ja': ja, 'zh': zh,
            'aliases': aliases, 'forms': forms, 'count': doc['count'],
            'center': doc['center'], 'wards': doc['D'],
        })
    # intl-sea-india 11개 — 수집 작업의 _manifest_entries.json 을 그대로 쓴다.
    sea = json.load(open(SEA_MANIFEST, encoding='utf-8'))
    for code, e in sea['cities'].items():
        src = 'intl-sea-india/' + os.path.basename(e['file'])
        doc = json.load(open(os.path.join(SRCDB, src), encoding='utf-8'))
        if doc['code'] != code or doc['count'] != e['count']:
            raise SystemExit('%s: 파일과 manifest 값이 다릅니다 (%s/%s)' % (code, doc['code'], doc['count']))
        dongko, forms = {}, {}
        for w in e['wards']:
            if w['ko'] and w['ko'] != w['dong']:
                dongko[w['dong']] = w['ko']
            extra = [f for f in w['forms'] if f not in (w['dong'], w['ko'])]
            if extra:
                forms[w['dong']] = extra
        cities.append({
            'key': code.split('_')[1].lower(), 'code': code, 'group': e['group'], 'src': src,
            'out': os.path.basename(e['file']),
            'ko': e['name'][0], 'en': e['name'][1], 'vi': e['name'][2], 'ja': e['name'][3], 'zh': e['name'][4],
            'aliases': e['aliases'], 'dongko': dongko, 'forms': forms,
            'count': doc['count'], 'center': doc['center'], 'wards': doc['D'],
        })
    # 인도는 새 국가 그룹 — 나머지(인도네시아·말레이시아·필리핀)는 build_intl_all.py 에 이미 있다.
    gk = {g['key'] for g in groups}
    if 'EXTIN' not in gk:
        groups.append({'key': 'EXTIN', 'label': sea['group_labels']['EXTIN'],
                       'aliases': sea['group_aliases']['EXTIN']})
    total = sum(c['count'] for c in cities)
    json.dump({'groups': groups, 'cities': cities}, open(OUT, 'w', encoding='utf-8'),
              ensure_ascii=False, indent=1)
    print('cities %d · %s곳 · groups %d → %s' % (len(cities), format(total, ','), len(groups), OUT))
    for c in cities:
        print('  %-16s %-16s %-8s %6d  wards %s' % (c['code'], c['key'], c['group'], c['count'], len(c['wards'])))


if __name__ == '__main__':
    main()
