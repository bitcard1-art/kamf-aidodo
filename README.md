# kamf.aidodo.kr — KAMF · AIDODO 매장 AI 디렉토리 & AI 매니저

소상공인·글로벌 매장용 **매장 AI 디렉토리 + AI 매니저** 화면 프로토타입 (정적 사이트, GitHub Pages).
3개국어(KO·EN·VI), 인터랙티브 체험존, 매장 디렉토리 10곳(샘플), 1클릭 동의 모달, 도입 신청 폼(실제 접수).

- 라이브: https://kamf.aidodo.kr/
- 저장소: https://github.com/bitcard1-art/kamf-aidodo
- 운영: 주식회사 케이알시스 (KRSYS Inc.)

## 구조

```
index.html            단일 페이지 (KO 마크업 + data-i18n 키)
assets/styles.css     디자인 시스템 (KAMF 민트/틸, 에코 밴드 골드)
assets/i18n.js        EN·VI 사전 + meta
assets/app.js         체험존 상태·디렉토리·동의 모달·RFQ 폼
assets/*.jpg          매장 사진 (생성 이미지, 1200px) + 썸네일(*-thumb.jpg)
assets/og-kamf.jpg    OG 이미지 1200×630
CNAME                 kamf.aidodo.kr
llms.txt / robots.txt / sitemap.xml
```

## 체험존

- 매장 전환: `서울식당` ↔ `나트랑 해변 시푸드`
- 왼쪽 메뉴: 대화 · 고객 요청(2) · 예약·일정 · 사업장 정보(PANC 명함 포함) · 결과
- 대화 칩: 주말 홍보물 / 예약 문의 2건 / 주차·차량 안내 / 부가세·매출 요약
- 결과 미리보기: 홍보물(캔버스로 PNG 실제 다운로드) · 예약 확인 카드 · 안내 문구(.txt) · 매출·부가세 표

## 도입 신청 폼

`POST https://b2b-aidodo-api.onrender.com/api/rfq` 로 실제 접수합니다(`ALLOWED_ORIGINS`에 `https://bitcard1-art.github.io` 포함 확인).
테스트 제출은 남기지 않습니다. 검증은 잘못된 본문(400 validation_failed)으로만 수행했습니다.

## 사실 관계

- 체험존 대화·홍보물·정산 요약은 **시안 재현 예시**이며 실제 AI 응답이 아니고 저장·전송되지 않습니다.
- 디렉토리 10곳은 **샘플**입니다(공공데이터 형식 참고). 실제 사업장·동의가 아닙니다.
- 매장 사진은 AI로 생성한 이미지이며 특정 실제 매장의 사진이 아닙니다.
