# data/enrich — KAMF 전국 상가정보 공공데이터 보강 오버레이 (v2, 열·사전 압축)

`data/regions/{시군구코드}.json`(소상공인시장진흥공단 상가(상권)정보 20260930, 전국 2,753,779곳)의 빈 속성을
**무료 공공데이터**로만 채운 보강 파일입니다. 기존 `data/regions/*.json` 값은 덮어쓰지 않습니다(전부 별도 파일).

- **전국 256개 시군구, 2,753,778행 매칭(100%)** — 원천 상가(상권)정보 2,753,778행 전부와 상가업소번호(= item id)로 결합.
- **총 용량 111.6MB** (v1 원형 9필드 JSON 이었다면 약 620MB → 열 사전압축 v2 로 약 1/5.5).
- 행 순서는 `data/regions/{시군구코드}.json` 의 `items` 와 **1:1 (같은 index)** 입니다.
- 유료 API 0원.

## 파일 (시군구코드별 1개, `data/enrich/{시군구코드}.json`)

| 키 | 내용 |
|---|---|
| `v` | 2 (v2 압축 포맷) |
| `code` / `sido` / `sigungu` | 시군구코드·시도·시군구 |
| `src` | 원천 (`소상공인시장진흥공단 상가(상권)정보 20260930`) |
| `n` | 행 수 (= `data/regions/{code}.json` 의 `items` 길이) |
| `f` | **사전(dictionary)** — `zip`(신우편번호), `dong`(행정동명), `ksic`(`[코드, 명]` 표준산업분류), `place`(지번 동/리+산), `bjd`(법정동코드), `bname`(건물명), `road`(도로명코드), `bm`(건물관리번호 앞 19자리). 인덱스 0 = 값 없음. |
| `p` | **필지(지번) 표** — 고유 지번마다 `[placeIdx, bjdIdx, gubun(대지구분 1=대지·2=산), bon(본번), bu(부번)]` (예외 필지는 `gubun 0` + 6번째 값에 전체 지번주소/PNU) |
| `c` | **열(column) 배열** — 행 index 마다: `zip`, `dong`, `ksic`, `par`(→ `p` 인덱스), `bn`(→ `f.bname`), `rd`(→ `f.road`), `bp`(→ `f.bm`; **-1 이면 이 행의 PNU**, 0 이면 없음), `bs`(건물관리번호 뒤 6자리 숫자) |
| `ldf` / `ld` | (강남구 `11680`만) 지방행정 인허가(localdata) 매칭 — 행 index(문자열) → `ldf` 순서의 값 배열: `phone, phone_raw, status, dstatus, lic, area, uptae, zip, mgt, slug` |

### 복원 규칙 (`assets/enrich.js` 의 `KAMF_ENRICH.row(data, i)`)

- 신우편번호 = `f.zip[c.zip[i]]`
- 행정동명 = `f.dong[c.dong[i]]`
- 표준산업분류 = `f.ksic[c.ksic[i]]` → `[코드, 명]`
- 건물명 = `f.bname[c.bn[i]]`
- 지번주소 = `sido + ' ' + sigungu + ' ' + place + ' ' + bon + (부번 ? '-' + 부번 : '')`  (`gubun 0` 이면 `place` 가 전체 지번주소)
- PNU(지번코드) = `bjd + gubun + zfill(bon,4) + zfill(bu,4)`  (본번 없음 → `bjd + gubun + '0000'`, 15자리)
- 도로명코드 = `f.road[c.rd[i]]`
- 건물관리번호 = (`f.bm[c.bp[i]]` (bp=-1 이면 위 PNU)) + `zfill(bs,6)`

### 원천
- **소상공인시장진흥공단 상가(상권)정보 20260930** — 공공데이터포털 15083033 (CSV 16개, 349MB zip, 2,753,778행 39열). `상가업소번호` == `data/regions/*.json` item id.
- **행정안전부 지방행정 인허가 데이터** — `file.localdata.go.kr/file/download/{업종slug}/info?orgCode={자치단체코드}` (무인증 CSV, 매일 갱신). 현재 **서울 강남구(11680) 파일럿 13,249곳**만 `ld` 에 들어 있음.

### 주의
- `ld`의 `phone`은 표시용 포맷(`02-1234-5678`)으로 변환한 값, `phone_raw`는 원본.
- localdata 매칭은 정규화 상호+도로명주소 문자열 일치라 동명 상호 오매칭 가능성이 낮으나 0은 아님. `mgt`(관리번호)·`slug`(업종)로 추적 가능.
- 이 파일은 `assets/enrich.js`가 상세 화면을 열 때만 지연 로드(lazy)합니다. 파일이 없으면 화면은 그대로(조용히 생략).
