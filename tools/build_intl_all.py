#!/usr/bin/env python3
"""해외 전체 도시 DB → kamf-aidodo 지역 v2 포맷 + 앱용 지역 메타(assets/intl-regions.js).

입력(읽기 전용)  work/kamf-merchant-db/data/*-merchants.json   (26필드 봉투)
출력            work/kamf-aidodo/data/<city>-merchants.json    (v2, 도쿄·타이베이·나트랑과 같은 포맷)
                work/kamf-aidodo/assets/intl-regions.js        (도시·국가·구(區) 메타 + 검색 별칭)

규칙
- 원본 data/ 는 읽기만 한다. 다른 에이전트가 같은 파일을 참조 중이다.
- 앞 11필드(id·name·catL·catM·catS·dong·addr·lat·lng·flags·floor)는 그대로 두고,
  상호·전화·홈페이지·영업시간·LINE·WhatsApp·다국어 이름·출처를 `extra`(id 기준)로 붙인다.
- catS(OSM 태그 값: restaurant·cafe…)는 화면 표기용 한국어 이름으로 바꾼다. 원본 태그는 extra.tags.
- 주소가 빈 곳은 지어내지 않고 "오사카 기타구"처럼 행정구역까지만 적는다(addr_fallback 표시).
- 도쿄는 5구(tokyo) + 동·북부(tokyo-east)를 한 도시로 합친다. 타이베이는 12구 전체(taipei-full).
- 여러 도시에 같은 이름의 구(中央区·Chinatown·소호…)가 있으면 g=1(일반명)로 표시하고,
  앱은 도시 이름 없이 그 구 이름만으로는 지역을 바꾸지 않는다.
"""
import json
import os
import sys
import collections

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
SRCDB = os.path.join(os.path.dirname(APP), 'kamf-merchant-db')
OUT = os.path.join(APP, 'data')
ASSETS = os.path.join(APP, 'assets')

sys.path.insert(0, SRCDB)
from build_intl_regions import CATS  # noqa: E402  (OSM 태그 → 한국어 표기, 같은 사전을 쓴다)

# ---------------------------------------------------------------- 국가(시·도) 묶음
GROUPS = [
    ('EXTJP', ['일본', 'Japan', 'Nhật Bản', '日本', '日本']),
    ('EXTVN', ['베트남', 'Vietnam', 'Việt Nam', 'ベトナム', '越南']),
    ('EXTTW', ['대만', 'Taiwan', 'Đài Loan', '台湾', '台灣']),
    ('EXTHK', ['홍콩·마카오', 'Hong Kong · Macau', 'Hồng Kông · Ma Cao', '香港・マカオ', '香港·澳門']),
    ('EXTTH', ['태국', 'Thailand', 'Thái Lan', 'タイ', '泰國']),
    ('EXTSG', ['싱가포르', 'Singapore', 'Singapore', 'シンガポール', '新加坡']),
    ('EXTMY', ['말레이시아', 'Malaysia', 'Malaysia', 'マレーシア', '馬來西亞']),
    ('EXTID', ['인도네시아', 'Indonesia', 'Indonesia', 'インドネシア', '印尼']),
    ('EXTPH', ['필리핀', 'Philippines', 'Philippines', 'フィリピン', '菲律賓']),
    ('EXTCN', ['중국', 'China', 'Trung Quốc', '中国', '中國']),
    ('EXTGB', ['영국', 'United Kingdom', 'Anh', 'イギリス', '英國']),
    ('EXTFR', ['프랑스', 'France', 'Pháp', 'フランス', '法國']),
    ('EXTES', ['스페인', 'Spain', 'Tây Ban Nha', 'スペイン', '西班牙']),
    ('EXTUS', ['미국', 'United States', 'Hoa Kỳ', 'アメリカ', '美國']),
]
GROUP_LABEL = dict(GROUPS)
GROUP_ALIASES = {
    'EXTJP': ['일본', 'japan', 'nhật bản', '日本', 'にほん'],
    'EXTVN': ['베트남', 'vietnam', 'việt nam', 'ベトナム', '越南'],
    'EXTTW': ['대만', '타이완', 'taiwan', 'đài loan', '台湾', '台灣'],
    'EXTHK': ['홍콩', '마카오', 'hong kong', 'macau', 'macao', '香港', '澳門'],
    'EXTTH': ['태국', 'thailand', 'thái lan', 'タイ', '泰國'],
    'EXTSG': ['싱가포르', 'singapore', 'シンガポール', '新加坡'],
    'EXTMY': ['말레이시아', 'malaysia', 'マレーシア', '馬來西亞'],
    'EXTID': ['인도네시아', 'indonesia', 'インドネシア', '印尼'],
    'EXTPH': ['필리핀', 'philippines', 'フィリピン', '菲律賓'],
    'EXTCN': ['중국', 'china', 'trung quốc', '中国', '中國', '중국 본토'],
    'EXTGB': ['영국', 'uk', 'united kingdom', 'england', 'イギリス', '英國'],
    'EXTFR': ['프랑스', 'france', 'pháp', 'フランス', '法國'],
    'EXTES': ['스페인', 'spain', 'tây ban nha', 'スペイン', '西班牙'],
    'EXTUS': ['미국', 'usa', 'united states', 'america', 'アメリカ', '美國'],
}

# ---------------------------------------------------------------- 도시
# key: 원본 파일 접두 / code: 앱 지역 코드 / srcs: 원본 파일 목록(합칠 때 여러 개)
CITIES = [
    dict(key='tokyo', code='JP_TOKYO', group='EXTJP', srcs=['tokyo', 'tokyo-east'],
         out='tokyo-merchants.json', ko='도쿄', en='Tokyo', vi='Tokyo', ja='東京', zh='東京',
         aliases=['도쿄', '동경', '토쿄', 'tokyo', 'とうきょう', '東京', '도쿄도']),
    dict(key='osaka', code='JP_OSAKA', group='EXTJP', srcs=['osaka'],
         out='osaka-merchants.json', ko='오사카', en='Osaka', vi='Osaka', ja='大阪', zh='大阪',
         aliases=['오사카', 'osaka', 'おおさか', '大阪', '난바', '도톤보리']),
    dict(key='kyoto', code='JP_KYOTO', group='EXTJP', srcs=['kyoto'],
         out='kyoto-merchants.json', ko='교토', en='Kyoto', vi='Kyoto', ja='京都', zh='京都',
         aliases=['교토', '쿄토', 'kyoto', 'きょうと', '京都']),
    dict(key='fukuoka', code='JP_FUKUOKA', group='EXTJP', srcs=['fukuoka'],
         out='fukuoka-merchants.json', ko='후쿠오카', en='Fukuoka', vi='Fukuoka', ja='福岡', zh='福岡',
         aliases=['후쿠오카', 'fukuoka', 'ふくおか', '福岡', '하카타', 'hakata', '텐진']),
    dict(key='sapporo', code='JP_SAPPORO', group='EXTJP', srcs=['sapporo'],
         out='sapporo-merchants.json', ko='삿포로', en='Sapporo', vi='Sapporo', ja='札幌', zh='札幌',
         aliases=['삿포로', 'sapporo', 'さっぽろ', '札幌', '스스키노', 'susukino']),
    dict(key='yokohama', code='JP_YOKOHAMA', group='EXTJP', srcs=['yokohama'],
         out='yokohama-merchants.json', ko='요코하마', en='Yokohama', vi='Yokohama', ja='横浜', zh='橫濱',
         aliases=['요코하마', 'yokohama', 'よこはま', '横浜', '橫濱', '중화가']),
    dict(key='nagoya', code='JP_NAGOYA', group='EXTJP', srcs=['nagoya'],
         out='nagoya-merchants.json', ko='나고야', en='Nagoya', vi='Nagoya', ja='名古屋', zh='名古屋',
         aliases=['나고야', 'nagoya', 'なごや', '名古屋', '사카에']),
    dict(key='okinawa', code='JP_OKINAWA', group='EXTJP', srcs=['okinawa'],
         out='okinawa-merchants.json', ko='오키나와', en='Okinawa', vi='Okinawa', ja='沖縄', zh='沖繩',
         aliases=['오키나와', 'okinawa', 'おきなわ', '沖縄', '沖繩', '나하', 'naha', '나하시']),

    dict(key='nhatrang', code='NT', group='EXTVN', srcs=[], out=None,
         ko='나트랑', en='Nha Trang', vi='Nha Trang', ja='ニャチャン', zh='芽莊',
         aliases=['나트랑', '냐짱', 'nhatrang', 'nha trang', 'ニャチャン', '芽莊']),
    dict(key='danang', code='VN_DANANG', group='EXTVN', srcs=['danang'],
         out='danang-merchants.json', ko='다낭', en='Da Nang', vi='Đà Nẵng', ja='ダナン', zh='峴港',
         aliases=['다낭', 'danang', 'da nang', 'đà nẵng', 'ダナン', '峴港', '미케비치', 'my khe']),
    dict(key='hcmc', code='VN_HCMC', group='EXTVN', srcs=['hcmc'],
         out='hcmc-merchants.json', ko='호치민', en='Ho Chi Minh City', vi='TP. Hồ Chí Minh', ja='ホーチミン', zh='胡志明市',
         aliases=['호치민', '호찌민', 'hcmc', 'ho chi minh', 'saigon', 'sài gòn', '사이공', 'ホーチミン', '胡志明']),
    dict(key='hanoi', code='VN_HANOI', group='EXTVN', srcs=['hanoi'],
         out='hanoi-merchants.json', ko='하노이', en='Hanoi', vi='Hà Nội', ja='ハノイ', zh='河內',
         aliases=['하노이', 'hanoi', 'hà nội', 'ハノイ', '河內']),
    dict(key='phuquoc', code='VN_PHUQUOC', group='EXTVN', srcs=['phuquoc'],
         out='phuquoc-merchants.json', ko='푸꾸옥', en='Phu Quoc', vi='Phú Quốc', ja='フーコック', zh='富國島',
         aliases=['푸꾸옥', '푸쿽', 'phuquoc', 'phu quoc', 'phú quốc', 'フーコック', '富國島']),

    dict(key='taipei', code='TW_TAIPEI', group='EXTTW', srcs=['taipei-full'],
         out='taipei-merchants.json', ko='타이베이', en='Taipei', vi='Đài Bắc', ja='台北', zh='台北',
         aliases=['타이베이', '타이페이', '타이뻬이', 'taipei', 'tai pei', '台北', '대만']),
    dict(key='newtaipei', code='TW_NEWTAIPEI', group='EXTTW', srcs=['newtaipei'],
         out='newtaipei-merchants.json', ko='신베이', en='New Taipei', vi='Tân Bắc', ja='新北', zh='新北',
         aliases=['신베이', 'newtaipei', 'new taipei', '신북', '新北', '단수이', '지우펀', '스펀']),
    dict(key='kaohsiung', code='TW_KAOHSIUNG', group='EXTTW', srcs=['kaohsiung'],
         out='kaohsiung-merchants.json', ko='가오슝', en='Kaohsiung', vi='Cao Hùng', ja='高雄', zh='高雄',
         aliases=['가오슝', '카오슝', 'kaohsiung', '高雄']),
    dict(key='taichung', code='TW_TAICHUNG', group='EXTTW', srcs=['taichung'],
         out='taichung-merchants.json', ko='타이중', en='Taichung', vi='Đài Trung', ja='台中', zh='台中',
         aliases=['타이중', 'taichung', '台中']),
    dict(key='tainan', code='TW_TAINAN', group='EXTTW', srcs=['tainan'],
         out='tainan-merchants.json', ko='타이난', en='Tainan', vi='Đài Nam', ja='台南', zh='台南',
         aliases=['타이난', 'tainan', '台南']),
    dict(key='taoyuan', code='TW_TAOYUAN', group='EXTTW', srcs=['taoyuan'],
         out='taoyuan-merchants.json', ko='타오위안', en='Taoyuan', vi='Đào Viên', ja='桃園', zh='桃園',
         aliases=['타오위안', 'taoyuan', '桃園']),
    dict(key='hualien', code='TW_HUALIEN', group='EXTTW', srcs=['hualien'],
         out='hualien-merchants.json', ko='화롄', en='Hualien', vi='Hoa Liên', ja='花蓮', zh='花蓮',
         aliases=['화롄', '화련', 'hualien', '花蓮']),

    dict(key='hongkong', code='HK_HONGKONG', group='EXTHK', srcs=['hongkong'],
         out='hongkong-merchants.json', ko='홍콩', en='Hong Kong', vi='Hồng Kông', ja='香港', zh='香港',
         aliases=['홍콩', 'hongkong', 'hong kong', 'ホンコン', '香港', '침사추이', '몽콕']),
    dict(key='macau', code='MO_MACAU', group='EXTHK', srcs=['macau'],
         out='macau-merchants.json', ko='마카오', en='Macau', vi='Ma Cao', ja='マカオ', zh='澳門',
         aliases=['마카오', 'macau', 'macao', 'マカオ', '澳門', '타이파']),

    dict(key='bangkok', code='TH_BANGKOK', group='EXTTH', srcs=['bangkok'],
         out='bangkok-merchants.json', ko='방콕', en='Bangkok', vi='Bangkok', ja='バンコク', zh='曼谷',
         aliases=['방콕', 'bangkok', 'バンコク', '曼谷', '수쿰빗', '카오산']),
    dict(key='chiangmai', code='TH_CHIANGMAI', group='EXTTH', srcs=['chiangmai'],
         out='chiangmai-merchants.json', ko='치앙마이', en='Chiang Mai', vi='Chiang Mai', ja='チェンマイ', zh='清邁',
         aliases=['치앙마이', 'chiangmai', 'chiang mai', 'チェンマイ', '清邁']),
    dict(key='phuket', code='TH_PHUKET', group='EXTTH', srcs=['phuket'],
         out='phuket-merchants.json', ko='푸껫', en='Phuket', vi='Phuket', ja='プーケット', zh='普吉',
         aliases=['푸껫', '푸켓', 'phuket', 'プーケット', '普吉', '파통', 'patong']),

    dict(key='singapore', code='SG_SINGAPORE', group='EXTSG', srcs=['singapore'],
         out='singapore-merchants.json', ko='싱가포르', en='Singapore', vi='Singapore', ja='シンガポール', zh='新加坡',
         aliases=['싱가포르', '싱가폴', 'singapore', 'シンガポール', '新加坡', '센토사']),
    dict(key='kualalumpur', code='MY_KUALALUMPUR', group='EXTMY', srcs=['kualalumpur'],
         out='kualalumpur-merchants.json', ko='쿠알라룸푸르', en='Kuala Lumpur', vi='Kuala Lumpur', ja='クアラルンプール', zh='吉隆坡',
         aliases=['쿠알라룸푸르', '쿠알라룸프르', 'kualalumpur', 'kuala lumpur', 'クアラルンプール', '吉隆坡']),
    dict(key='bali', code='ID_BALI', group='EXTID', srcs=['bali'],
         out='bali-merchants.json', ko='발리', en='Bali', vi='Bali', ja='バリ', zh='峇里',
         aliases=['발리', 'bali', 'バリ', '峇里', '우붓', 'ubud', '스미냑']),
    dict(key='cebu', code='PH_CEBU', group='EXTPH', srcs=['cebu'],
         out='cebu-merchants.json', ko='세부', en='Cebu', vi='Cebu', ja='セブ', zh='宿霧',
         aliases=['세부', 'cebu', 'セブ', '宿霧', '막탄', 'mactan']),

    dict(key='shanghai', code='CN_SHANGHAI', group='EXTCN', srcs=['shanghai'],
         out='shanghai-merchants.json', ko='상하이', en='Shanghai', vi='Thượng Hải', ja='上海', zh='上海',
         aliases=['상하이', '상해', 'shanghai', 'シャンハイ', '上海', '와이탄']),
    dict(key='beijing', code='CN_BEIJING', group='EXTCN', srcs=['beijing'],
         out='beijing-merchants.json', ko='베이징', en='Beijing', vi='Bắc Kinh', ja='北京', zh='北京',
         aliases=['베이징', '북경', 'beijing', 'ペキン', '北京', '왕푸징']),
    dict(key='guangzhou', code='CN_GUANGZHOU', group='EXTCN', srcs=['guangzhou'],
         out='guangzhou-merchants.json', ko='광저우', en='Guangzhou', vi='Quảng Châu', ja='広州', zh='广州',
         aliases=['광저우', 'guangzhou', '広州', '广州', '廣州', '주장신청']),
    dict(key='shenzhen', code='CN_SHENZHEN', group='EXTCN', srcs=['shenzhen'],
         out='shenzhen-merchants.json', ko='선전', en='Shenzhen', vi='Thâm Quyến', ja='深圳', zh='深圳',
         aliases=['선전', 'shenzhen', '深セン', '深圳', '푸톈']),
    dict(key='hangzhou', code='CN_HANGZHOU', group='EXTCN', srcs=['hangzhou'],
         out='hangzhou-merchants.json', ko='항저우', en='Hangzhou', vi='Hàng Châu', ja='杭州', zh='杭州',
         aliases=['항저우', '항주', 'hangzhou', '杭州', '시후', '西湖']),
    dict(key='chengdu', code='CN_CHENGDU', group='EXTCN', srcs=['chengdu'],
         out='chengdu-merchants.json', ko='청두', en='Chengdu', vi='Thành Đô', ja='成都', zh='成都',
         aliases=['청두', 'chengdu', '成都', '춘시루']),
    dict(key='chongqing', code='CN_CHONGQING', group='EXTCN', srcs=['chongqing'],
         out='chongqing-merchants.json', ko='충칭', en='Chongqing', vi='Trùng Khánh', ja='重慶', zh='重庆',
         aliases=['충칭', '충경', 'chongqing', '重慶', '重庆', '제팡베이']),
    dict(key='nanjing', code='CN_NANJING', group='EXTCN', srcs=['nanjing'],
         out='nanjing-merchants.json', ko='난징', en='Nanjing', vi='Nam Kinh', ja='南京', zh='南京',
         aliases=['난징', '남경', 'nanjing', '南京', '신제커우']),
    dict(key='suzhou', code='CN_SUZHOU', group='EXTCN', srcs=['suzhou'],
         out='suzhou-merchants.json', ko='쑤저우', en='Suzhou', vi='Tô Châu', ja='蘇州', zh='苏州',
         aliases=['쑤저우', '쑤주', 'suzhou', '蘇州', '苏州', '관첸제']),
    dict(key='xian', code='CN_XIAN', group='EXTCN', srcs=['xian'],
         out='xian-merchants.json', ko='시안', en="Xi'an", vi='Tây An', ja='西安', zh='西安',
         aliases=['시안', '서안', 'xian', "xi'an", '西安', '종루']),

    dict(key='london', code='GB_LONDON', group='EXTGB', srcs=['london'],
         out='london-merchants.json', ko='런던', en='London', vi='Luân Đôn', ja='ロンドン', zh='倫敦',
         aliases=['런던', 'london', 'ロンドン', '倫敦', '소호']),
    dict(key='paris', code='FR_PARIS', group='EXTFR', srcs=['paris'],
         out='paris-merchants.json', ko='파리', en='Paris', vi='Paris', ja='パリ', zh='巴黎',
         aliases=['파리', 'paris', 'パリ', '巴黎', '마레']),
    dict(key='barcelona', code='ES_BARCELONA', group='EXTES', srcs=['barcelona'],
         out='barcelona-merchants.json', ko='바르셀로나', en='Barcelona', vi='Barcelona', ja='バルセロナ', zh='巴塞隆納',
         aliases=['바르셀로나', 'barcelona', 'バルセロナ', '巴塞隆納', '바르샤']),

    dict(key='newyork', code='US_NEWYORK', group='EXTUS', srcs=['newyork'],
         out='newyork-merchants.json', ko='뉴욕', en='New York', vi='New York', ja='ニューヨーク', zh='紐約',
         aliases=['뉴욕', 'newyork', 'new york', 'nyc', 'ニューヨーク', '紐約', '맨해튼']),
    dict(key='losangeles', code='US_LOSANGELES', group='EXTUS', srcs=['losangeles'],
         out='losangeles-merchants.json', ko='LA', en='Los Angeles', vi='Los Angeles', ja='ロサンゼルス', zh='洛杉磯',
         aliases=['LA', '로스앤젤레스', 'losangeles', 'los angeles', 'ロサンゼルス', '洛杉磯']),
]

# ---------------------------------------------------------------- 구(區)·동 이름
# 현지 표기 → 한국어. 화면(한국어)에서는 한국어 이름을 먼저 보여 준다.
DONGKO = {
    'JP_TOKYO': {
        '港区': '미나토구', '新宿区': '신주쿠구', '千代田区': '지요다구', '渋谷区': '시부야구', '中央区': '주오구',
        '台東区': '다이토구', '豊島区': '도시마구', '文京区': '분쿄구', '墨田区': '스미다구',
        '品川区': '시나가와구', '目黒区': '메구로구',
    },
    'JP_OSAKA': {
        '北区': '기타구', '中央区': '주오구', '西区': '니시구', '浪速区': '나니와구', '福島区': '후쿠시마구',
        '天王寺区': '덴노지구', '阿倍野区': '아베노구',
    },
    'JP_KYOTO': {'中京区': '나카교구', '下京区': '시모교구', '東山区': '히가시야마구', '左京区': '사쿄구'},
    'JP_FUKUOKA': {'中央区': '주오구', '博多区': '하카타구'},
    'JP_SAPPORO': {'中央区': '주오구', '北区': '기타구', '東区': '히가시구'},
    'JP_YOKOHAMA': {'中区': '나카구', '西区': '니시구'},
    'JP_NAGOYA': {'中区': '나카구', '中村区': '나카무라구'},
    'JP_OKINAWA': {'那覇市': '나하시', '北谷町': '차탄초'},
    'TW_TAIPEI': {
        '大安區': '다안구', '中山區': '중산구', '中正區': '중정구', '萬華區': '완화구',
        '信義區': '신이구', '松山區': '쑹산구', '大同區': '다퉁구', '士林區': '스린구',
        '北投區': '베이터우구', '內湖區': '네이후구', '文山區': '원산구',
    },
    'TW_NEWTAIPEI': {
        '板橋區': '반차오구', '三重區': '싼충구', '中和區': '중허구', '淡水區': '단수이구',
        '永和區': '융허구', '瑞芳區': '루이팡구',
    },
    'TW_KAOHSIUNG': {
        '左營區': '쭤잉구', '三民區': '싼민구', '鼓山區': '구산구', '苓雅區': '링야구',
        '新興區': '신싱구', '鹽埕區': '옌청구', '前金區': '첸진구',
    },
    'TW_TAICHUNG': {'西屯區': '시툰구', '西區': '시구', '北區': '베이구', '中區': '중구'},
    'TW_TAINAN': {'中西區': '중시구', '東區': '둥구', '安平區': '안핑구'},
    'TW_TAOYUAN': {'中壢區': '중리구', '桃園區': '타오위안구'},
    'TW_HUALIEN': {'花蓮市': '화롄시'},
    'HK_HONGKONG': {'尖沙咀': '침사추이', '旺角': '몽콕', '灣仔': '완차이', '中環': '센트럴', '銅鑼灣': '코즈웨이베이'},
    'MO_MACAU': {'議事亭前地': '세나도광장', '氹仔': '타이파', '路氹城': '코타이'},
    'VN_DANANG': {'Hải Châu': '하이쩌우', 'Sơn Trà': '선짜', 'Ngũ Hành Sơn': '응우하인선', 'Thanh Khê': '타인케', 'Cẩm Lệ': '캄레'},
    'VN_HCMC': {'Quận 1': '1군', 'Quận 3': '3군', 'Quận 4': '4군', 'Quận 5': '5군', 'Quận 7': '7군',
                'Bình Thạnh': '빈탄', 'Phú Nhuận': '푸뉴언', 'TP. Hồ Chí Minh': '호치민시'},
    'VN_HANOI': {'Hoàn Kiếm': '호안끼엠', 'Ba Đình': '바딘', 'Tây Hồ': '떠이호', 'Cầu Giấy': '꺼우저이',
                 'Đống Đa': '동다', 'Hai Bà Trưng': '하이바쯩', 'Thanh Xuân': '타인쑤언',
                 'Hoàng Mai': '호앙마이', 'Long Biên': '롱비엔', 'Hà Nội': '하노이시'},
    'VN_PHUQUOC': {'Dương Đông': '즈엉동', 'An Thới': '안터이', 'Dương Tơ': '즈엉떠', 'Cửa Dương': '끄어즈엉',
                   'Gành Dầu': '간저우', 'Cửa Cạn': '끄어깐', 'Bãi Thơm': '바이톰', 'Hàm Ninh': '함닌'},
    'TH_BANGKOK': {'Sukhumvit': '수쿰빗', 'Khao San': '카오산', 'Silom': '실롬', 'Siam': '시암', 'Yaowarat': '야오와랏'},
    'TH_CHIANGMAI': {'Old City': '올드시티', 'Nimmanhaemin': '님만해민'},
    'TH_PHUKET': {'Patong': '파통', 'Old Town': '올드타운'},
    'SG_SINGAPORE': {'Bugis': '부기스', 'Chinatown': '차이나타운', 'Orchard': '오차드', 'Marina Bay': '마리나베이', 'Sentosa': '센토사'},
    'MY_KUALALUMPUR': {'Bukit Bintang': '부킷빈탕', 'Chinatown': '차이나타운', 'KLCC': 'KLCC'},
    'ID_BALI': {'Seminyak': '스미냑', 'Kuta': '쿠타', 'Ubud': '우붓', 'Canggu': '짱구'},
    'PH_CEBU': {'Cebu City': '세부시티', 'IT Park': '아이티파크', 'Mactan': '막탄'},
    'CN_SHANGHAI': {'황푸구': '황푸구', '징안구': '징안구', '루자쭈이': '루자쭈이'},
    'CN_BEIJING': {'싼리툰': '싼리툰', '왕푸징': '왕푸징', '궈마오': '궈마오', '중관춘': '중관춘',
                   '둥청구': '둥청구', '시청구': '시청구'},
    'GB_LONDON': {'소호': '소호', '코벤트가든': '코벤트가든', '옥스퍼드서커스': '옥스퍼드서커스', '메이페어': '메이페어'},
    'FR_PARIS': {'1구': '1구', '2구': '2구', '3구': '3구', '4구': '4구', '6구': '6구', '8구': '8구', '9구': '9구'},
    'ES_BARCELONA': {'에이샴플라': '에이샴플라', '고딕지구': '고딕지구', '그라시아': '그라시아'},
    'US_NEWYORK': {'미드타운': '미드타운', '소호': '소호', '코리아타운': '코리아타운', '타임스퀘어': '타임스퀘어'},
    'US_LOSANGELES': {'다운타운': '다운타운', '산타모니카': '산타모니카', '할리우드': '할리우드', '코리아타운': '코리아타운'},
}

# 구 이름만으로 찾을 때 함께 받아 주는 낱말(랜드마크·동의 별칭)
FORMS = {
    'JP_TOKYO': {
        '渋谷区': ['시부야', '시부야구', 'shibuya', '渋谷', '하라주쿠', 'harajuku', '오모테산도', 'omotesando', '에비스', 'ebisu'],
        '新宿区': ['신주쿠', '신주쿠구', 'shinjuku', '新宿', '가부키초', 'kabukicho'],
        '中央区': ['긴자', '긴자구', 'ginza', '銀座', '니혼바시', 'nihonbashi', '주오구', 'chuo'],
        '港区': ['롯폰기', '롯폰기힐스', 'roppongi', '六本木', '미나토', '미나토구', 'minato', '신바시', 'shinbashi', '아자부', 'azabu'],
        '千代田区': ['도쿄역', 'tokyo station', '지요다', '지요다구', 'chiyoda', '千代田', '아키하바라', 'akihabara', '오테마치', 'otemachi'],
        '台東区': ['아사쿠사', 'asakusa', '우에노', 'ueno', '다이토', '다이토구', '台東'],
        '豊島区': ['이케부쿠로', 'ikebukuro', '도시마', '도시마구', '池袋'],
        '文京区': ['혼고', 'hongo', '고라쿠엔', 'korakuen', '분쿄', '분쿄구'],
        '墨田区': ['스카이트리', 'skytree', '긴시초', 'kinshicho', '스미다', '스미다구'],
        '品川区': ['시나가와', '시나가와구', 'shinagawa', '오이마치'],
        '目黒区': ['메구로', '메구로구', 'meguro', '나카메구로'],
    },
    'JP_OSAKA': {
        '北区': ['우메다', 'umeda', '기타구', '키타구', 'osaka station', '오사카역', '나카노시마', 'nakano시마', 'nakano-shima'],
        '中央区': ['난바', 'namba', '도톤보리', 'dotonbori', '신사이바시', 'shinsaibashi', '센니치마에'],
        '浪速区': ['난바', 'namba', '신이마미야', '도톤보리'],
        '西区': ['혼마치', 'hombashi', '신마치', '니시구'],
        '天王寺区': ['덴노지', 'tennoji', '테라마치'],
        '阿倍野区': ['아베노', 'abeno', '하루카스'],
        '福島区': ['후쿠시마', 'fukushima', '우메다'],
    },
    'JP_KYOTO': {
        '中京区': ['가와라마치', 'kawaramachi', '니시키', 'nishiki', '기온', 'gion', '산조', '三条'],
        '下京区': ['교토역', 'kyoto station', '시조', 'shijo', '가라스마'],
        '東山区': ['기온', 'gion', '기요미즈', 'kiyomizu', '기요미즈데라', '히가시야마'],
        '左京区': ['오카자키', 'okazaki', '긴카쿠지', '은각사'],
    },
    'JP_FUKUOKA': {'博多区': ['하카타', 'hakata', '하카타역', '캐널시티', 'canal city', '나카스', 'nakasu'],
                   '中央区': ['텐진', 'tenjin', '야쿠인']},
    'JP_SAPPORO': {'中央区': ['오도리', 'odori', '스스키노', 'susukino', '삿포로역', 'sapporo station', '나카지마']},
    'JP_YOKOHAMA': {'中区': ['중화가', 'chinatown', '야마시타공원', '미나토미라이', 'minatomirai', '모토마치', 'motomachi']},
    'JP_NAGOYA': {'中区': ['사카에', 'sakae', '오스', 'osu', '야바초', '나고야성'],
                  '中村区': ['나고야역', 'nagoya station', '메이에키', 'meieki']},
    'JP_OKINAWA': {'那覇市': ['나하', 'naha', '국제거리', 'kokusai', '마키시', 'makishi'],
                   '北谷町': ['차탄', 'chatan', '미하마', '아메리칸빌리지', 'american village']},
    'TW_TAIPEI': {
        '中正區': ['중정', '중정구', 'zhongzheng', '中正', '중정기념당'],
        '萬華區': ['완화', 'wanhua', '萬華', '룽산', 'longshan', '용산사', '시먼딩', 'ximending', '西門'],
        '大安區': ['다안', 'daan', 'da-an', '大安', '딩타이펑', 'din tai fung'],
        '信義區': ['신이', 'xinyi', '信義', '타이베이101', '타이베이 101', 'taipei 101'],
        '中山區': ['중산', 'zhongshan', '中山', '린선', 'linshen'],
        '松山區': ['쑹산', 'songshan', '松山', '라오허', 'raohe'],
        '大同區': ['다퉁', 'datong', '大同', '디화제', 'dihua'],
        '士林區': ['스린', 'shilin', '士林', '스린야시장', 'shilin night market', '고궁박물관'],
        '北投區': ['베이터우', 'beitou', '北投', '온천'],
        '內湖區': ['네이후', 'neihu', '內湖'],
        '文山區': ['원산', 'wenshan', '文山', '마오쿵', 'maokong', '목책'],
    },
    'HK_HONGKONG': {'尖沙咀': ['침사추이', 'tsimshatsui', 'tsim sha tsui', '海港城'],
                    '旺角': ['몽콕', 'mongkok', 'mong kok', '여인가'],
                    '中環': ['센트럴', 'central', '란콰이퐁', 'lan kwai fong', '소호'],
                    '灣仔': ['완차이', 'wanchai', 'wan chai'],
                    '銅鑼灣': ['코즈웨이베이', 'causewaybay', 'causeway bay']},
    'MO_MACAU': {'議事亭前地': ['세나도광장', 'senado square', '센도광장', '그랜드리스본'],
                 '氹仔': ['타이파', 'taipa'],
                 '路氹城': ['코타이', 'cotai', '베네시안']},
    'VN_DANANG': {'Hải Châu': ['하이쩌우', 'hai chau', '한시장', 'han market', '용다리'],
                  'Sơn Trà': ['선짜', 'son tra', '미케비치', 'my khe', '미케'],
                  'Ngũ Hành Sơn': ['응우하인선', 'ngu hanh son', '마블마운틴'],
                  'Thanh Khê': ['타인케', 'thanh khe'],
                  'Cẩm Lệ': ['캄레', 'cam le']},
    'VN_HCMC': {'Quận 1': ['1군', 'quan 1', 'district 1', '벤탄', 'ben thanh', '동커이', 'dong khoi', '부이비엔', 'bui vien'],
                'Quận 3': ['3군', 'quan 3', 'district 3'],
                'Quận 4': ['4군', 'quan 4', 'district 4'],
                'Quận 5': ['5군', 'quan 5', '차이나타운', 'chinatown', '초런'],
                'Quận 7': ['7군', 'quan 7', 'district 7', '푸미흥', 'phu my hung'],
                'Bình Thạnh': ['빈탄', 'binh thanh'],
                'Phú Nhuận': ['푸뉴언', 'phu nhuan']},
    'VN_HANOI': {'Hoàn Kiếm': ['호안끼엠', 'hoan kiem', '구시가지', 'old quarter', '호안끼엠호'],
                 'Ba Đình': ['바딘', 'ba dinh', '호치민묘소'],
                 'Tây Hồ': ['떠이호', 'tay ho', '서호'],
                 'Cầu Giấy': ['꺼우저이', 'cau giay'],
                 'Đống Đa': ['동다', 'dong da'],
                 'Hai Bà Trưng': ['하이바쯩', 'hai ba trung'],
                 'Thanh Xuân': ['타인쑤언', 'thanh xuan'],
                 'Hoàng Mai': ['호앙마이', 'hoang mai'],
                 'Long Biên': ['롱비엔', 'long bien']},
    'VN_PHUQUOC': {'Dương Đông': ['즈엉동', 'duong dong', '야시장', 'night market'],
                   'An Thới': ['안터이', 'an thoi', '선셋타운', 'sunset town', '케이블카'],
                   'Dương Tơ': ['즈엉떠', 'duong to', '롱비치', 'long beach'],
                   'Cửa Dương': ['끄어즈엉', 'cua duong'],
                   'Gành Dầu': ['간저우', 'ganh dau'],
                   'Cửa Cạn': ['끄어깐', 'cua can'],
                   'Bãi Thơm': ['바이톰', 'bai thom'],
                   'Hàm Ninh': ['함닌', 'ham ninh']},
    'TH_BANGKOK': {'Sukhumvit': ['수쿰빗', 'sukhumvit', '아속', 'asok', '통로', 'thonglor', '에까마이'],
                   'Khao San': ['카오산', 'khaosan', '카오산로드', 'khao san road'],
                   'Silom': ['실롬', 'silom', '사톤', 'sathorn', '팟퐁'],
                   'Siam': ['시암', 'siam', '짜뚜짝', 'chatuchak', '쇼핑'],
                   'Yaowarat': ['야오와랏', 'yaowarat', '차이나타운', 'chinatown']},
    'TH_CHIANGMAI': {'Old City': ['올드시티', 'old city', '구시가지', '타패게이트', 'thapae'],
                     'Nimmanhaemin': ['님만해민', 'nimman', '님만', '니만']},
    'TH_PHUKET': {'Patong': ['파통', 'patong', '파통비치', '방라로드', 'bangla'],
                  'Old Town': ['올드타운', 'old town', '푸껫타운', '푸켓타운']},
    'SG_SINGAPORE': {'Bugis': ['부기스', 'bugis', '아랍스트리트'],
                     'Chinatown': ['차이나타운', 'chinatown', '막스웰'],
                     'Orchard': ['오차드', 'orchard', '오차드로드'],
                     'Marina Bay': ['마리나베이', 'marina bay', '마리나베이샌즈', 'gardens by the bay'],
                     'Sentosa': ['센토사', 'sentosa', '유니버설']},
    'MY_KUALALUMPUR': {'Bukit Bintang': ['부킷빈탕', 'bukit bintang', '파빌리온'],
                       'Chinatown': ['차이나타운', 'chinatown', '페탈링'],
                       'KLCC': ['KLCC', '쌍둥이타워', 'petronas', '페트로나스']},
    'ID_BALI': {'Seminyak': ['스미냑', 'seminyak', '스미냑비치'],
                'Kuta': ['쿠타', 'kuta', '쿠타비치'],
                'Ubud': ['우붓', 'ubud', '우붓시장'],
                'Canggu': ['짱구', 'canggu', '창구']},
    'PH_CEBU': {'Cebu City': ['세부시티', 'cebu city', '세부'],
                'IT Park': ['아이티파크', 'it park'],
                'Mactan': ['막탄', 'mactan', '막탄공항']},
    'GB_LONDON': {'소호': ['소호', 'soho'], '코벤트가든': ['코벤트가든', 'covent garden'],
                  '옥스퍼드서커스': ['옥스퍼드서커스', 'oxford circus', '리전트가', 'regent street'],
                  '메이페어': ['메이페어', 'mayfair']},
    'US_NEWYORK': {'미드타운': ['미드타운', 'midtown', '타임스퀘어', 'times square', '엠파이어스테이트'],
                   '소호': ['소호', 'soho'],
                   '코리아타운': ['코리아타운', 'koreatown', 'k-town', '32가'],
                   '타임스퀘어': ['타임스퀘어', 'times square']},
    'US_LOSANGELES': {'다운타운': ['다운타운', 'downtown', 'dtla'],
                      '산타모니카': ['산타모니카', 'santa monica', '피어'],
                      '할리우드': ['할리우드', 'hollywood', '워크오브페임'],
                      '코리아타운': ['코리아타운', 'koreatown', 'k-town']},
    'ES_BARCELONA': {'에이샴플라': ['에이샴플라', 'eixample', '사그라다파밀리아'],
                     '고딕지구': ['고딕지구', 'gothic', '고딕', '람블라스'],
                     '그라시아': ['그라시아', 'gracia', '그라시아거리']},
    'CN_SHANGHAI': {'황푸구': ['황푸', '황푸구', 'huangpu', '난징동루', '와이탄', 'the bund', '黄浦区'],
                    '징안구': ['징안', '징안구', 'jingan', '난징시루', '静安区'],
                    '쉬후이구': ['쉬후이', '쉬후이구', 'xuhui', '徐汇区', '쉬자후이'],
                    '훙커우구': ['훙커우', '훙커우구', 'hongkou', '虹口区'],
                    '루자쭈이': ['루자쭈이', 'lujiazui', '푸둥', 'pudong', '陆家嘴'],
                    '푸둥신구': ['푸둥', '푸둥신구', 'pudong', '浦东新区']},
    'CN_BEIJING': {'싼리툰': ['싼리툰', 'sanlitun', '三里屯'], '왕푸징': ['왕푸징', 'wangfujing', '王府井'],
                   '궈마오': ['궈마오', 'guomao', 'cbd', '国贸'],
                   '중관춘': ['중관춘', 'zhongguancun', '中关村'],
                   '둥청구': ['둥청', '둥청구', 'dongcheng', '东城区'],
                   '시청구': ['시청', '시청구', 'xicheng', '西城区']},
    'CN_GUANGZHOU': {'주장신청': ['주장신청', 'zhujiang new town', '珠江新城'],
                     '톈허구': ['톈허', '톈허구', 'tianhe', '天河区'],
                     '웨슈구': ['웨슈', '웨슈구', 'yuexiu', '越秀区'],
                     '리완구': ['리완', '리완구', 'liwan', '荔湾区'],
                     '하이주구': ['하이주', '하이주구', 'haizhu', '海珠区', '파저우']},
    'CN_SHENZHEN': {'푸톈구': ['푸톈', '푸톈구', 'futian', '福田区'],
                    '뤄후구': ['뤄후', '뤄후구', 'luohu', '罗湖区', '둥먼'],
                    '난산구': ['난산', '난산구', 'nanshan', '南山区', '선전완']},
    'CN_HANGZHOU': {'상청구': ['상청', '상청구', 'shangcheng', '上城区', '시후', '西湖'],
                    '궁수구': ['궁수', '궁수구', 'gongshu', '拱墅区'],
                    '시후구': ['시후', '시후구', 'xihu', '西湖区', '황룽'],
                    '빈장구': ['빈장', '빈장구', 'binjiang', '滨江区']},
    'CN_CHENGDU': {'진장구': ['진장', '진장구', 'jinjiang', '锦江区', '춘시루'],
                   '칭양구': ['칭양', '칭양구', 'qingyang', '青羊区', '콴자이샹즈'],
                   '우허우구': ['우허우', '우허우구', 'wuhou', '武侯区', '진리']},
    'CN_CHONGQING': {'위중구': ['위중', '위중구', 'yuzhong', '渝中区', '제팡베이'],
                     '장베이구': ['장베이', '장베이구', 'jiangbei', '江北区', '관인차오'],
                     '난안구': ['난안', '난안구', 'nanan', '南岸区', '난빈루']},
    'CN_NANJING': {'쉬안우구': ['쉬안우', '쉬안우구', 'xuanwu', '玄武区'],
                   '친화이구': ['친화이', '친화이구', 'qinhuai', '秦淮区', '신제커우'],
                   '구러우구': ['구러우', '구러우구', 'gulou', '鼓楼区']},
    'CN_SUZHOU': {'구쑤구': ['구쑤', '구쑤구', 'gusu', '姑苏区', '관첸제', '平江路'],
                  '쑤저우공업원구': ['쑤저우공업원구', 'sip', 'suzhou industrial park', '工业园区'],
                  '후추구': ['후추', '후추구', 'huqiu', '虎丘区', '신구']},
    'CN_XIAN': {'베이린구': ['베이린', '베이린구', 'beilin', '碑林区', '종루'],
                '롄후구': ['롄후', '롄후구', 'lianhu', '莲湖区'],
                '신청구': ['신청', '신청구', 'xincheng', '新城区']},
}


def clean(v):
    return '' if v is None else str(v).strip()


# ---------------------------------------------------------------- 신규 도시 메타(37개)
# 긴 목록은 tools/intl_city_meta.json 에 두고 여기서 합친다(_make_intl_meta.py 가 만든다).
# 항목: key·code·group·src(v2 원본)·out·ko·en·vi·ja·zh·aliases·forms(상권 별칭)·dongko
META = os.path.join(HERE, 'intl_city_meta.json')
if os.path.exists(META):
    _m = json.load(open(META, encoding='utf-8'))
    for _g in _m['groups']:
        GROUPS.append((_g['key'], _g['label']))
        GROUP_ALIASES[_g['key']] = _g['aliases']
    GROUP_LABEL = dict(GROUPS)
    for _c in _m['cities']:
        CITIES.append(dict(key=_c['key'], code=_c['code'], group=_c['group'], srcs=[], v2=_c['src'],
                           out=_c['out'], ko=_c['ko'], en=_c['en'], vi=_c['vi'], ja=_c['ja'], zh=_c['zh'],
                           aliases=_c['aliases']))
        if _c.get('dongko'):
            DONGKO[_c['code']] = _c['dongko']
        if _c.get('forms'):
            FORMS[_c['code']] = _c['forms']


def s_label(raw, catM):
    v = CATS.get(clean(raw), '')
    m = clean(catM)
    if not v:
        return ''
    return '' if (v == m or v in m or m in v) else v


def pref(v):
    p, e = (v.split(':', 1) + [''])[:2]
    return p + ':', e


def load_items(cfg):
    rows, fields = [], None
    seen = set()
    for src in cfg['srcs']:
        path = os.path.join(SRCDB, 'data', src + '-merchants.json')
        doc = json.load(open(path, encoding='utf-8'))
        fields = doc['fields']
        ix = {f: i for i, f in enumerate(fields)}
        for it in doc['items']:
            idf = clean(it[ix['id']])
            if idf in seen:
                continue
            seen.add(idf)
            rows.append((doc, it, ix))
    return rows, fields


def convert(cfg):
    rows, fields = load_items(cfg)
    if not fields:
        return None
    L = sorted({clean(r[1][r[2]['catL']]) for r in rows})
    M = sorted({clean(r[1][r[2]['catM']]) for r in rows})
    S = sorted({s_label(r[1][r[2]['catS']], r[1][r[2]['catM']]) for r in rows})
    D = sorted({clean(r[1][r[2]['dong']]) for r in rows})
    P = ['osm:', 'tw:']
    li = {v: n for n, v in enumerate(L)}
    mi = {v: n for n, v in enumerate(M)}
    si = {v: n for n, v in enumerate(S)}
    di = {v: n for n, v in enumerate(D)}
    pi = {v: n for n, v in enumerate(P)}
    dk = DONGKO.get(cfg['code'], {})

    out_items, extra = [], {}
    addr_fb = 0
    unknown = collections.Counter()
    for doc, it, ix in rows:
        idf_raw = it[ix['id']]
        pfx, idend = pref(clean(idf_raw))
        idf = pfx + idend
        dong = clean(it[ix['dong']])
        addr = clean(it[ix['addr']])
        if not addr:
            addr = cfg['ko'] + (' ' + dk.get(dong, dong) if dong else '')
            addr_fb += 1
        catS_raw = clean(it[ix['catS']])
        catS = s_label(catS_raw, it[ix['catM']])
        if catS_raw and catS_raw not in CATS:
            unknown[catS_raw] += 1
        tags = clean(it[ix['tags']])
        out_items.append([
            pi[pfx], idend, clean(it[ix['name']]), '',
            li[clean(it[ix['catL']])], mi[clean(it[ix['catM']])], si[catS], di[dong],
            addr, it[ix['lat']], it[ix['lng']], clean(it[ix['floor']]),
            '', 0
        ])
        ex = {}
        for src_f, dst_f in (('phone', 'phone'), ('website', 'website'), ('opening_hours', 'hours'),
                             ('line', 'line'), ('whatsapp', 'wa'), ('facebook', 'fb'),
                             ('instagram', 'ig'), ('x', 'x'), ('email', 'email'),
                             ('name_ko', 'ko'), ('name_en', 'en'), ('name_local', 'local'),
                             ('aliases', 'al'), ('src', 'src')):
            v = clean(it[ix[src_f]])
            if not v:
                continue
            if dst_f in ('ko', 'en', 'local') and v == clean(it[ix['name']]):
                continue
            if dst_f == 'src' and v == 'osm':
                continue
            ex[dst_f] = v
        if tags:
            ex['tags'] = tags
        if ex:
            extra[idf] = ex

    lats = [i[9] for i in out_items]
    lngs = [i[10] for i in out_items]
    bounds = [[min(lats), min(lngs)], [max(lats), max(lngs)]]
    center = [round((bounds[0][0] + bounds[1][0]) / 2, 6), round((bounds[0][1] + bounds[1][1]) / 2, 6)]
    dongKo = {d: dk[d] for d in D if d in dk and dk[d] != d}
    first = rows[0][0]
    doc = {
        'v': 2,
        'code': cfg['code'],
        'sido': cfg['ko'],
        'sigungu': cfg['ko'],
        'sigunguEn': cfg['en'],
        'noaddrpre': True,
        'count': len(out_items),
        'generated': first.get('generated', ''),
        'src': ' · '.join(sorted({r[0].get('source', '') for r in rows if r[0].get('source')})),
        'bounds': [[round(bounds[0][0], 6), round(bounds[0][1], 6)], [round(bounds[1][0], 6), round(bounds[1][1], 6)]],
        'center': center,
        'L': L, 'M': M, 'S': S, 'D': D, 'P': P,
        'dongKo': dongKo,
        'fields': ['pidx', 'idend', 'name', 'branch', 'li', 'mi', 'si', 'di', 'addr', 'lat', 'lng',
                   'floor', 'ho', 'tags'],
        'extra': extra,
        'items': out_items,
    }
    out = os.path.join(OUT, cfg['out'])
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
    size = os.path.getsize(out)
    print('%-14s %-14s %-26s %7s items  extra %8s  %5.2f MB  addr_fb %5s  dongKo %2s  unk %3s %s'
          % (cfg['key'], cfg['code'], cfg['out'], f'{len(out_items):,}', f'{len(extra):,}',
             size / 1048576, f'{addr_fb:,}', len(dongKo), len(unknown),
             list(unknown)[:4]))
    return doc


def build_js(docs):
    """앱이 읽는 지역 메타(assets/intl-regions.js)."""
    cities = {}
    for cfg in CITIES:
        code = cfg['code']
        doc = docs.get(code)
        if code == 'NT':  # 나트랑은 이미 탑재된 파일을 그대로 쓴다
            try:
                with open(os.path.join(OUT, 'nhatrang-merchants.json'), encoding='utf-8') as nf:
                    nt_count = len((json.load(nf) or {}).get('items') or [])
            except Exception:
                nt_count = 0
            doc = {'count': nt_count, 'center': [12.2388, 109.1967], 'ongKo': {}}
            meta_center = [12.2388, 109.1967]
            dongs, dongko = [], {}
        else:
            meta_center = doc['center']
            dongs, dongko = doc['D'], doc['dongKo']
        cities[code] = {
            'code': code, 'group': cfg['group'],
            'file': 'data/nhatrang-merchants.json' if code == 'NT' else 'data/' + cfg['out'],
            'count': (len(doc.get('items') or []) or doc['count']) if code == 'NT' else doc['count'],
            'name': [cfg['ko'], cfg['en'], cfg['vi'], cfg['ja'], cfg['zh']],
            'short': [cfg['ko'], cfg['en'], cfg['vi'], cfg['ja'], cfg['zh']],
            'sign': ['%s (%s)' % (cfg['ko'], cfg['en']), cfg['en'], cfg['en'],
                     '%s (%s)' % (cfg['ja'], cfg['en']) if cfg['ja'] != cfg['en'] else cfg['en'],
                     '%s (%s)' % (cfg['zh'], cfg['en']) if cfg['zh'] != cfg['en'] else cfg['en']],
            'sido': GROUP_LABEL[cfg['group']],
            'aliases': cfg['aliases'],
            'sidoAliases': GROUP_ALIASES[cfg['group']],
            'center': meta_center,
            'wards': [],
        }
        # 나트랑은 기존 구 목록(중심가·해변)을 그대로 쓴다.
        if code == 'NT':
            cities[code]['wards'] = [
                {'dong': 'Lộc Thọ', 'ko': '록토', 'forms': ['록토', 'loc tho', '중심가', '나트랑 중심']},
                {'dong': 'Vĩnh Hải', 'ko': '빈하이', 'forms': ['빈하이', 'vinh hai']},
            ]

    # 도시별 wards — 데이터의 dong 값 + 한국어 이름 + 별칭
    for cfg in CITIES:
        code = cfg['code']
        if code == 'NT':
            continue
        dk = DONGKO.get(code, {})
        forms = FORMS.get(code, {})
        wards = []
        for d in docs[code]['D']:
            if not d:
                continue
            f = []
            for v in [d, dk.get(d, ''), ] + list(forms.get(d, [])):
                v = (v or '').strip()
                if v and v not in f:
                    f.append(v)
            wards.append({'dong': d, 'ko': dk.get(d, ''), 'forms': f})
        cities[code]['wards'] = wards

    # 여러 도시에 같은 이름이 있는 구는 일반명(g=1) — 도시 이름 없이 그 구만으로는 넘어가지 않는다.
    seen = {}
    for code, c in cities.items():
        for w in c['wards']:
            for f in w['forms']:
                key = f.lower().replace(' ', '')
                seen.setdefault(key, set()).add(code)
    for code, c in cities.items():
        for w in c['wards']:
            if any(len(seen[f.lower().replace(' ', '')]) > 1 for f in w['forms'] if f):
                w['g'] = 1

    groups = [{'key': k, 'label': lab,
               'codes': [c['code'] for c in CITIES if c['group'] == k]}
              for k, lab in GROUPS]
    total = sum(c['count'] for c in cities.values())
    js = ('/* 자동 생성 — tools/build_intl_all.py (수정 금지).\n'
          '   해외 %d개 도시 %s곳 · OSM(ODbL)·대만 관광서. */\n'
          'window.KAMF_INTL=%s;\n'
          % (len(cities), format(total, ','), json.dumps(
              {'total': total, 'cities': cities, 'groups': groups},
              ensure_ascii=False, separators=(',', ':'))))
    path = os.path.join(ASSETS, 'intl-regions.js')
    with open(path, 'w', encoding='utf-8') as f:
        f.write(js)
    print('\nintl-regions.js: %d cities · %s stores · %.1f KB' % (len(cities), format(total, ','),
                                                                 os.path.getsize(path) / 1024))
    for g in groups:
        print('  ', g['key'], g['label'][0],
              [(c, format(cities[c]['count'], ',')) for c in g['codes']])
    return total


def main():
    os.makedirs(OUT, exist_ok=True)
    docs = {}
    for cfg in CITIES:
        if cfg['code'] == 'NT':
            continue
        if cfg.get('v2'):
            # 이미 v2 포맷으로 만들어진 수집 결과 — 그대로 복사하고 메타만 붙인다.
            src = os.path.join(SRCDB, cfg['v2'])
            doc = json.load(open(src, encoding='utf-8'))
            out = os.path.join(OUT, cfg['out'])
            with open(out, 'w', encoding='utf-8') as f:
                json.dump(doc, f, ensure_ascii=False, separators=(',', ':'))
            docs[cfg['code']] = doc
            print('%-14s %-14s %-26s %7s items  (v2 복사)  %5.2f MB  wards %2s'
                  % (cfg['key'], cfg['code'], cfg['out'], f"{doc['count']:,}",
                     os.path.getsize(out) / 1048576, len(doc['D'])))
            continue
        docs[cfg['code']] = convert(cfg)
    build_js(docs)


if __name__ == '__main__':
    main()
