# KAMF 검색 결과 묶음 3사 종합 분석 (4단계) — 구축·배포·라이브 검증 보고

- 사이트: https://kamf.aidodo.kr/ (저장소 `bitcard1-art/kamf-aidodo`, `main`, 커밋 `b97905a`)
- API: https://api.aidodo.kr (저장소 `bitcard1-art/b2b-aidodo-api`, `main`, 커밋 `e0661fb`)
- 자산 버전: `app.js?v=20261213r11` · `iksan.js?v=20261213r11` · `place.css?v=20261213r11` · `sw.js` `kamf-v56-20261213r11`
- API 버전: `/health` **v1.15.0** · `/v1/kamf/health` **1.3.0** · `places-batch-score` **1.0.0**
- 손대지 않은 저장소: `work/pro-aidodo`, `work/outsourcing-aidodo`, `work/kr-ax-cloud` (변경 없음)

## 1. 무엇이 생겼나

### 백엔드 — `POST /v1/kamf/places-batch-score`
```
요청  { places: [{ key, name, address, dong, sigunguCode, category, x, y }], lang, refresh? }   ← 최대 15곳
응답  200 { ok, version, count, requested, cached, analyzed, order: "kamf_score_desc",
            results: [{ key, inputKey, name, sigunguCode, kamf_score, score_basis:{used,reviews,weight},
                        ai_summary, ai_summary_source, platforms{google,naver,kakao}, summary, links,
                        cached, fetched_at, expires_at }], elapsedMs, generatedAt }
```
- **캐시**: Supabase `vera-market`(`gpuqbakwiktozqaidzck`) `public.kamf_place_scores`
  (`place_key` unique, 3사 평점·리뷰 수, `kamf_score` 상한 4.9, `ai_summary`, `raw_sources` jsonb,
  `fetched_at`, `expires_at`=+7일, 인덱스 3). `expires_at > now()` 인 행만 히트.
  RLS + `revoke from anon, authenticated` → **anon 직접 조회 401(42501)** 실측, 서버(service_role)만.
- **미스만 3사 조회**: 기존 `place-analyze`(구글·네이버·카카오)를 **동시성 4**, 항목별 15초 상한으로 실행.
  좌표(x,y)·행정동(dong)을 함께 보내 같은 이름 다른 지점을 걸러내고 3사 확정률을 높인다.
- **점수**: 프런트와 같은 규칙을 서버에서 계산(`src/place/score.js`) — `status==='ok'` 평점만, 리뷰 수 가중,
  평균 4.2·가중 20건 보정, 소수 1자리, **상한 4.9**. 확인된 평점이 하나도 없으면 **null**(가짜 점수 금지).
- **AI 1줄**: `GEMINI_API_KEY`가 동작하면 1회 호출로 최대 15곳의 1줄 요약을 만들고,
  402·타임아웃·미설정이면 **실측 수치 결정론 문장**으로 대체 — 이 경로 때문에 500을 내지 않는다.
- **정렬**: `kamf_score` 내림차순, 점수 없는 매장은 입력 순서대로 뒤에(안정 정렬).
- 레이트리밋: IP 시간당 40회(별도 버킷). 캐시·분석기·Gemini가 모두 실패해도 200 + 부분 결과.

### 프런트 — 검색/칩을 고르면 자동으로
1. 기존 순서(관련도)로 카드 리스트를 **즉시** 표시.
2. 상위 **12곳**을 묶음 조회. 결과 영역 상단에 은은한 한 줄 —
   `3사 실시간 종합 분석 중… (N곳)` → `3사 종합 점수순 반영 완료 · 12곳`.
3. 카드 앞면: `KAMF 추천 ★4.6 · 2사 종합` 단일 배지 + **AI 1줄 평가 슬롯**(`구글 ★4.4(34)·네이버 ★4.5(428) 기반 추천`).
   플랫폼별 수치는 앞면에 노출하지 않고 상세(정보 보기)에서만 비교 — 사용자 확정 규칙 유지.
4. 리스트를 종합 점수순으로 재정렬. **상세 모달이 열려 있거나 목록 위쪽을 지나 스크롤한 상태**면
   화면을 갈아엎지 않고 `3사 종합 점수가 도착했습니다. 12곳` + `[점수순으로 정렬]` 버튼만 제공(화면 튐 방지).
5. 묶음 결과는 기존 6시간 캐시(`kamf.rate.v3:`)에 그대로 저장 — 카드를 눌러 상세를 열어도 **재조회 0회**.
6. 검색어·업종·동·동행 조건이 없을 때(첫 화면 지역 전체)는 자동 조회하지 않는다(쿼터 보호).
7. 5개국어 문구(ko·en·vi·ja·zh) 동시 반영.

## 2. 라이브 실측 (2026-12-13 02:0x–02:1x +07)

### API — `scripts/verify-kamf-batch-live.mjs` **28/28 PASS**
| 항목 | 결과 |
|---|---|
| health | `1.3.0` · `placesBatchScore{cache:"supabase", storage:{ok:true}}` |
| 캐시 미스 2곳 | 200 · 1,966ms · `analyzed=2` |
| 점수 | 다원맛집(용인 기흥 보라동) **★4.3 · 3사 종합 · 리뷰 461** (구글★4.3·345 / 네이버★4.5·112 / 카카오★4.7·4)<br>서울식당(익산) **★4.4 · 카카오 기준** (네이버 리뷰 91 · 카카오★5.0(8)) |
| 정렬 | `[4.4, 4.3]` 내림차순 |
| 캐시 히트 | `cached=2, analyzed=0` · **332ms** |
| DB | 행 2개 · `expires_at − fetched_at = 7일` · `kamf_score`·`ai_summary` 저장 |
| anon 차단 | 401 `42501` |
| 검증 실패 | 16곳 400 `too_many_places` · 이름 없음 400 · places 없음 400 |
| CORS | preflight 204 · `access-control-allow-origin: https://kamf.aidodo.kr` |

### 화면 — Playwright(Chromium) 라이브 E2E · 1440×900 / 390×844
| 확인 | 1440 | 390 |
|---|---|---|
| `강남구 카페` 검색 → `places-batch-score` | 200 | 200 |
| 상단 문구 | `3사 종합 점수순 반영 완료 · 12곳` | 동일 |
| 카드 순서(★) | 4.8·4.7·4.6·4.3·4.3·4.3·4.2·4.2·4.2·4.1·3.8·(없음) | 동일 |
| AI 1줄 슬롯 | 12장 | 12장 |
| `보라동 맛집` → 순서 | 4.6·4.5·4.4·4.4·4.3·4.3·4.1·4.0·3.9·3.9·3.8·(없음) | 동일 |
| 상세 모달 | `KAMF 추천 점수 ★4.6` + AI 1줄 + 4칸 비교(Google·NAVER·Kakao·KAMF) | 동일 |
| 모달 열 때 `place-analyze` 재조회 | **0회** | **0회** |
| 스크롤 중 도착 → `[점수순으로 정렬]` | defer → 클릭 시 done(4.6→4.2 정렬) | 동일 |
| 콘솔 에러 | **0건** | **0건** |
| 가로 넘침 | **0px** | **0px** |

스크린샷(저장소 `screenshots/batch-score/`):
- `live1440-4-gangnam-done.png` — 강남구 카페 12곳 점수순 반영(목록 상단 문구 포함)
- `live1440-5-card.png` / `live390-5-card.png` — 카드 앞면 단일 배지 + AI 1줄(데스크톱/모바일)
- `live1440-6-modal-hero.png` / `live390-6-modal-hero.png` — 상세 상단 대표 점수·AI 1줄·3사 비교
- `live1440-7-defer.png` — 스크롤 중 도착 시 안내·정렬 버튼
- `live390-4-gangnam-done.png` — 모바일 목록

## 3. 테스트
- `npm test` **321/321** (기존 298 + 신규 `test/kamf-batch.test.js` 23: 입력 검증 7, 점수·요약 6, 동시성 1, HTTP 9)
- 신규: `schema_kamf_place_scores.sql` · `src/place/score.js` · `src/placeScoreStore.js` · `src/kamfBatch.js`
  · `scripts/verify-kamf-batch-live.mjs`

## 4. 남은 일·알아둘 것
- **Gemini 키가 402(prepayment credits depleted)** 로 닫혀 있어 AI 1줄은 지금 실측 수치 문장이다.
  키가 살아나면 재배포 없이 같은 엔드포인트가 Gemini 문장으로 바뀐다(크레딧 충전은 비용 발생 → 사용자 결정).
- 캐시는 7일. 매장 정보가 바뀐 매장은 `refresh: true`(프런트는 `data-ikrate-refresh` 재조회)로 즉시 갱신.
- `/v1/kamf/chat`(12-12)과 같은 402 상태라 챗봇 생성도 여전히 503 — 같은 원인.
