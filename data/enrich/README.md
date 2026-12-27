# data/enrich — KAMF 전국 상가정보 공공데이터 보강 오버레이

`data/regions/{시군구코드}.json`(소상공인시장진흥공단 상가(상권)정보 20260930, 2,753,779곳)의 빈 속성을
**무료 공공데이터**로만 채운 보강 파일입니다. 기존 `data/regions/*.json` 값은 덮어쓰지 않습니다.

## 파일 (시군구코드별 1개)

| 키 | 내용 |
|---|---|
| `v` | 1 |
| `code` / `sido` / `sigungu` | 시군구코드·시도·시군구 |
| `sbiz_fields` | 아래 `sbiz_items` 배열의 열 이름 (상가(상권)정보 원본 39열 중 KAMF에 없던 9열) |
| `sbiz_items` | `data/regions/{code}.json`의 `items`와 **같은 순서**. 행마다 9개 값: 신우편번호, 지번주소, 건물명, 표준산업분류명, 표준산업분류코드, 행정동명, 지번코드(PNU), 도로명코드, 건물관리번호 |
| `localdata_fields` | `localdata` 값의 키: phone, status, dstatus, lic, area, uptae, zip, mgt, slug |
| `localdata` | 상가업소번호(id) → 지방행정 인허가 매칭 결과. 매칭 기준: 정규화 상호 + 도로명주소(도로명+건물번호) 일치 |

### 원천
- **소상공인시장진흥공단 상가(상권)정보 20260930** — 공공데이터포털 15083033 (CSV 16개, 349MB zip, 2,753,778행 39열). `상가업소번호` == `data/regions/*.json` item id.
- **행정안전부 지방행정 인허가 데이터** — `file.localdata.go.kr/file/download/{업종slug}/info?orgCode={자치단체코드}` (무인증 CSV, 매일 갱신). 2026-04-15 `www.localdata.go.kr` 폐쇄 후 공공데이터포털로 이관, 파일 서버만 열려 있음.
- 유료 API 0원.

### 주의
- `localdata`의 `phone`은 표시용 포맷(`02-1234-5678`)으로 변환한 값, `phone_raw`는 원본.
- 매칭은 상호+도로명주소 문자열 일치라 동명 상호 오매칭 가능성이 낮으나 0은 아님. `mgt`(관리번호)·`slug`(업종)로 추적 가능.
- 첫 적용: `11680` 서울 강남구 (2026-12-27, 파일럿).
