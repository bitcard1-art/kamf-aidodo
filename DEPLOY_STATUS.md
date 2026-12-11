# 배포·검증 기록 — kamf.aidodo.kr

## 2026-12-12 — 상단 언어 JA·ZH(번체) 5개국어 확장 + KR 파이낸스 × 케이알시스 지방세 연동

- 커밋: `12fcbef`(5개국어+세금·요금 정리), `106f12d`(aria·주소 lang 동기화), `e583be0`(정적 자산 캐시 버전 v=20261212p)
- 언어: `KO · EN · VI · JA · ZH` 5버튼. `?lang=ja`, `?lang=zh`(zh-TW·zh-Hant 별칭 포함) 딥링크 동작. 언어를 바꾸면 주소의 `lang`도 함께 갱신(공유·뒤로가기 대응), KO는 `lang` 제거.
- 번역 범위: 히어로·4단계 개념·세금 연동 띠·체험존(대화·패널·결과 미리보기)·14곳 디렉토리·동의 모달·도입 폼·에코 밴드·footer·aria-label·`<title>`/description. `data-i18n*` 키 270개 전수 존재 확인(빠진 키 0, 안 쓰는 키 0).
- KR 파이낸스 × 케이알시스 지방세 연동: 개념 ③ 본문과 별도 띠, 체험존 안내 4번째 항목, `부가세·종소세·지방세 정리` 칩 → 결과 카드에 8행 표(매출·과세매출·부가세·종합소득세·지방세(개인분·사업소분)·상하수도요금·이사정산·합계)와 `세무사 최종 검증 전 예상치` 문구. 나트랑 매장은 매출·VAT·POS·전기수도·잔여 예상으로 구성.
- hreflang `ja`·`zh-Hant`, `og:locale:alternate` `ja_JP`·`zh_TW`, JSON-LD `inLanguage`에 `ja`,`zh-Hant` 추가.

### 브라우저 검증 (Chrome, 라이브 https://kamf.aidodo.kr/)

| 항목 | 결과 |
|---|---|
| `?lang=ja` 첫 로드 | 제목·히어로·개념·체험존·디렉토리·폼·footer·aria 전부 일본어, 빈 문자열 0개 |
| `?lang=zh` 첫 로드 | 동일하게 번체 중국어, 빈 문자열 0개 |
| 5버튼 왕복(KO→JA→ZH→KO) | 레이아웃 깨짐 없음, 가로 스크롤 없음(문서 scrollWidth ≤ clientWidth), KO 복귀 시 원문 복원 |
| 일본 매장(お好み焼き まる) 동의 모달 | 모달 제목·항목·버튼·닫기 라벨 일본어 |
| 대만 매장(牛肉麵 老張) 동의 모달 | 번체 중국어, 국가 필터 台灣 → 2곳 |
| 부가세·종소세·지방세 칩 | 대화 응답 + 결과 카드에 세금·요금 표 8행, 세무사 검증 전 문구 표시 |
| 좁은 폭(360·320px) 헤더 | 실측 필요 폭 281px(로고 86 + 언어 5버튼 + 계정 아이콘), 320px에서도 넘침 없음 |

스크린샷: `screenshots/04-hero-ja.png`(JA 상단·5버튼), `05-hero-zh.png`(ZH 상단), `06-tax-sheet-ja.png`(JA 세금·요금 카드)

- 캐시: HTML은 Pages 기본 캐시(약 10분) 때문에 배포 직후에는 이전 `?v=` 자산을 참조할 수 있음 → 자산 버전을 올려 해결.

---

## 2026-12-12 (1차) — 최초 배포

- 배포일: 2026-12-12 (KST)
- 저장소: https://github.com/bitcard1-art/kamf-aidodo (public)
- 커스텀 도메인: kamf.aidodo.kr → bitcard1-art.github.io (사용자가 uhost DNS CNAME 등록)
- Pages: Deploy from a branch · main · /(root) · CNAME 파일 포함 · **Enforce HTTPS 켜짐**

## 확인된 상태

| 항목 | 결과 |
|---|---|
| `https://kamf.aidodo.kr/` | HTTP 200 |
| `https://kamf.aidodo.kr/assets/{styles.css,app.js,i18n.js}` | 200 |
| `https://kamf.aidodo.kr/{llms.txt,robots.txt,sitemap.xml,assets/og-kamf.jpg}` | 200 |
| GitHub Pages API | `status: built`, `cname: kamf.aidodo.kr`, `https_enforced: true`, `https_certificate.state: approved` |
| `https://bitcard1-art.github.io/kamf-aidodo/` | 커스텀 도메인으로 301 |

## 브라우저 검증 (Chrome, 라이브 페이지)

- KO · EN · VI 전환: 제목·본문·체험존·디렉토리·필터·aria 라벨까지 전환, KO 복귀 시 원문 복원 확인
- `?lang=en`, `?lang=vi` 딥링크 동작
- 체험존: 예시 칩 4종 → 대화 말풍선+파일 카드+결과 미리보기 전환, 예약 확인 카드 `수정 요청`/`확정` 동작
- 홍보물 `다운로드` → 1080×1350 PNG 실제 생성(`downloads/seoul-poster-ko.png` 확인)
- 매장 전환 서울식당 ↔ Bến Cảng Seafood (베트남어 응대 배지 표시)
- 디렉토리: 14곳 렌더, 국가 필터 일본 → 2곳, 대만 → 2곳, 검색 동작
- 동의 모달: 사장님 확인·항목 체크 후 카드가 `AI 켜짐`으로 바뀌고 토스트 표시 (저장·전송 없음)
- PANC: 사업장 정보 카드의 `PANC 명함 열기` → https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u 새 탭으로 열림 (소유자 로그인 세션이라 PANC 홈으로 랜딩)

스크린샷: `screenshots/01-hero-ko.png`, `02-seoul-restaurant-demo.png`, `03-store-info-panc.png`

## 접수 API 연동 상태

- `OPTIONS /api/rfq` (Origin: kamf.aidodo.kr) → 204, 본문 없음 (ACAO 미허용)
- `OPTIONS /api/rfq` (Origin: bitcard1-art.github.io) → 204 + `access-control-allow-origin: https://bitcard1-art.github.io`
- `POST /api/rfq` `{}` → 400 `validation_failed` (행 생성·메일 없음)
- `POST /api/rfq` urlencoded `company=&email=&message=` → 400 `validation_failed` (파서 동작 확인)
- 결론: JSON fetch 는 CORS 로 막히고, **숨은 form POST 경로로 실제 접수**된다. 접수번호 표시는 `ALLOWED_ORIGINS` 에 `https://kamf.aidodo.kr` 추가 시 가능.
- 테스트 행·테스트 메일은 남기지 않았다(유효 제출을 한 번도 보내지 않음).

## 남은 일 / 참고

- Render `ALLOWED_ORIGINS` 에 `https://kamf.aidodo.kr` 추가 → 1차 JSON 경로 활성화(권장, 선택)
- PANC 명함 링크는 대표님 실제 명함이다. 실제 매장 도입 시 각 사장님 명함으로 교체 필요.
