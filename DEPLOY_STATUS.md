# 배포·검증 기록 — kamf.aidodo.kr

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
