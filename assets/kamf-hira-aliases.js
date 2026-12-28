/* KAMF 검색 별칭 레지스트리 — HIRA(건강보험심사평가원) 2026.9 등재 기관의 '검색 별칭' (2026-12-28)
   ─────────────────────────────────────────────────────────────────────────────
   · 심평원 등재명(official_name)과 간판·검색어(alias)가 다른 기관을 잇는다.
     예) 「하늘피부과의원」 검색 → 하늘성형외과의원 (부산 서면 · 서면로 62-1 · 051-806-0090)
   · 허위 상호 교체 금지 — 카드 이름은 항상 공식 등재명(official_name) 그대로이고,
     별칭은 검색 매칭에만 쓴다. 진료과목·전문의 수·주소·전화·좌표는 HIRA 원천 값 그대로다.
   · 정본 데이터: work/kr-hira-db/enrichment/hira_search_aliases_2026Q3.json (build_aliases.py 가 생성)
   · 이 파일은 app.js 의 hiraAlias*( ) 함수가 읽는다 — window.KAMF_HIRA_ALIASES */
window.KAMF_HIRA_ALIASES = {
  "version": "2026-12-28.1",
  "updated_at": "2026-12-28",
  "source": "건강보험심사평가원_전국 병의원 및 약국 현황 2026.9 (공공데이터포털 파일데이터 15051059 · 공공저작물 출처표시)",
  "rule": "심평원 등재명(official_name) 유지 + 검색 별칭(alias)만 연결한다. 진료과목·전문의 수·주소·전화·좌표는 HIRA 원천 값 그대로 — 허위 상호 교체·지어낸 값 없음.",
  "aliases": [
    {
      "id": "haneul-derm-hira-alias",
      "alias": "하늘피부과의원",
      "alias_variants": [
        "하늘피부과",
        "하늘 피부과 의원",
        "하늘 피부과"
      ],
      "official_name": "하늘성형외과의원",
      "ykiho": "JDQ4MTAxMiM1MSMkMiMkMCMkMDAkMzgxMTkxIzUxIyQxIyQ1IyQ4OSQyNjEyMjIjNjEjJDEjJDQjJDgz",
      "kind": "hospital",
      "cl_cd_nm": "의원",
      "sido": "부산",
      "sggu": "부산진구",
      "emdong": "부전동",
      "postno": "47286",
      "region": "부산 부산진구",
      "address": "부산광역시 부산진구 서면로 62-1, 3~10층 (부전동)",
      "road_key": "서면로|62-1",
      "tel": "051-806-0090",
      "lat": 35.1563164,
      "lng": 129.058046,
      "estb_dd": "2000-10-09",
      "found_nm": "개인",
      "doctors_total": 12,
      "mdept_sdr": 9,
      "subjects": [
        {
          "name": "성형외과",
          "specialists": 7,
          "labels": {
            "en": "Plastic surgery",
            "vi": "Phẫu thuật tạo hình",
            "ja": "形成外科",
            "zh": "整形外科"
          }
        },
        {
          "name": "이비인후과",
          "specialists": 0,
          "labels": {
            "en": "ENT",
            "vi": "Tai mũi họng",
            "ja": "耳鼻咽喉科",
            "zh": "耳鼻喉科"
          }
        },
        {
          "name": "피부과",
          "specialists": 1,
          "labels": {
            "en": "Dermatology",
            "vi": "Da liễu",
            "ja": "皮膚科",
            "zh": "皮膚科"
          }
        }
      ],
      "derma_specialists": 1,
      "equipment": [
        {
          "name": "콘빔CT",
          "count": 1
        }
      ],
      "beds": {
        "beds_general_high": 2,
        "beds_operating": 4
      },
      "match": {
        "kr_shard": 1,
        "kr_line": 692945,
        "match_type": "road"
      },
      "evidence": [
        "HIRA 2026.9 요양기관 등재: 의원 · 부산 부산진구 서면로 62-1, 3~10층 (부전동 · 우편 47286) · 전화 051-806-0090 · 개설 2000-10-09",
        "HIRA 진료과목: 성형외과(전문의 7) · 이비인후과 · 피부과(전문의 1) · 의사 12명(의과전문의 9)",
        "공개 대조(2026-12-28): skin.skydoctor.co.kr 「하늘피부과의원」 페이지 주소(서면로 62-1 3~10층)·전화(051-806-0090)가 HIRA 하늘성형외과의원과 동일",
        "kr_companies 스냅샷 매칭: 서면로|62-1 (shard 1 · line 692945)"
      ]
    }
  ]
};
