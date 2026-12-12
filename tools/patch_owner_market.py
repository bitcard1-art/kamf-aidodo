import io, re, sys

p = 'assets/app.js'
s = open(p, encoding='utf-8').read()
orig = s

# ---------------------------------------------------------------
# 1) 사장님 홈: 플랫폼 설명 H2 + 긴 리드 문단 제거 (상권 분석으로 집중)
# ---------------------------------------------------------------
h2_anchor = "        '<h2>' + L5('사람이 보는 플레이스와, AI 비서가 읽는 정보를 같은 화면에서'"
i = s.find(h2_anchor)
assert i > 0, 'h2 anchor missing'
# remove until the end of the ow-lead paragraph line
j = s.find("'</p>' +\n", s.find("'<p class=\"ow-lead\">'", i))
assert j > i, 'lead end missing'
j = s.find('\n', j) + 1
removed_lead = s[i:j]
s = s[:i] + s[j:]
print('removed lead block chars:', len(removed_lead))

# ---------------------------------------------------------------
# 2) '내 주변 상권 분석' 카드 → 새 '내 주변 상권 · 옆집 분석' 카드로 교체하고 ow-grid 맨 앞으로
# ---------------------------------------------------------------
start_marker = "        '<article class=\"ow-card\">' +\n          '<h3>' + PL_ICON.chart + L5('내 주변 상권 분석'"
e = s.find(start_marker)
assert e > 0, 'market card start missing'
next_marker = "        '<article class=\"ow-card\">' +\n          '<h3>' + PL_ICON.chart + L5('평점·리뷰 분석'"
f = s.find(next_marker, e + 10)
assert f > e, 'next card missing'
old_card = s[e:f]
s = s[:e] + s[f:]
print('removed old market card chars:', len(old_card))

NEW = r'''        '<article class="ow-card ow-market">' +
          '<h3>' + PL_ICON.chart + L5('내 주변 상권 · 옆집 분석', 'My market and the shop next door', 'Khu vực quanh quán và quán bên cạnh', '周辺商圏と隣の店', '我的周邊商圈與隔壁店家') + '</h3>' +
          '<p class="ow-sub">' + L5('반경 500m·1km 실제 상가 데이터로 같은 업종과 옆집을 셉니다. 익산시 공공데이터(2026-09-30)를 지금 다시 계산한 값입니다.', 'Same-category shops and the shops next door, counted from the real shop dataset within 500 m and 1 km — recalculated now from the Iksan public dataset (30 Sep 2026).', 'Đếm quán cùng ngành và quán bên cạnh từ dữ liệu thật trong 500 m và 1 km — tính lại ngay từ dữ liệu công khai Iksan (30/09/2026).', '半径500m・1kmの実際の商街データで同業種と隣の店を数えます。益山市の公共データ（2026-09-30）を今すぐ再計算した値です。', '以半徑 500 公尺、1 公里的實際商街資料計算同業別與隔壁店家，為益山市公共資料（2026-09-30）即時重算值。') + '</p>' +
          (ik
            ? '<div class="ow-market-grid">' +
                '<div class="ow-mkt">' +
                  '<p class="ow-mkt-k">' + L5('① 내 가게와 같은 업종', '① Same category as my shop', '① Cùng ngành với quán tôi', '① 自店と同じ業種', '① 與我的店家同業別') + '</p>' +
                  '<p class="ow-mkt-line"><span>' + L5('반경 500m', 'Within 500 m', 'Trong 500 m', '半径500m', '半徑 500 公尺') + '</span><b>' + L5('한식 ', 'Korean ', 'món Hàn ', '韓食 ', '韓式 ') + nf(ik.same500) + L5('곳', '', ' quán', '店', ' 家') + '</b><em>' + L5('전체 ' + nf(ik.r500) + '곳 중', 'of ' + nf(ik.r500) + ' shops', 'trong ' + nf(ik.r500) + ' quán', '全' + nf(ik.r500) + '店中', '全部 ' + nf(ik.r500) + ' 家中') + '</em></p>' +
                  '<p class="ow-mkt-line"><span>' + L5('반경 1km', 'Within 1 km', 'Trong 1 km', '半径1km', '半徑 1 公里') + '</span><b>' + L5('한식 ', 'Korean ', 'món Hàn ', '韓食 ', '韓式 ') + nf(ik.same1000) + L5('곳', '', ' quán', '店', ' 家') + '</b><em>' + L5('전체 ' + nf(ik.r1000) + '곳 중', 'of ' + nf(ik.r1000) + ' shops', 'trong ' + nf(ik.r1000) + ' quán', '全' + nf(ik.r1000) + '店中', '全部 ' + nf(ik.r1000) + ' 家中') + '</em></p>' +
                '</div>' +
                '<div class="ow-mkt">' +
                  '<p class="ow-mkt-k">' + L5('② AI 연동 vs 사장님 미연동', '② AI-linked vs not linked', '② Đã liên kết AI vs chưa liên kết', '② AI連携 vs 未連携', '② AI 已連結 vs 未連結') + '</p>' +
                  '<p class="ow-mkt-row"><span>' + L5('같은 업종 500m ' + nf(ik.same500) + '곳', 'Same category, 500 m: ' + nf(ik.same500), 'Cùng ngành 500 m: ' + nf(ik.same500), '同業種500m ' + nf(ik.same500) + '店', '同業別 500 公尺 ' + nf(ik.same500) + ' 家') + '</span><b class="on">' + L5('AI 연동 ' + nf(ik.aiSame500), 'AI-linked ' + nf(ik.aiSame500), 'đã liên kết ' + nf(ik.aiSame500), 'AI連携 ' + nf(ik.aiSame500), 'AI 已連結 ' + nf(ik.aiSame500)) + '</b><b class="off">' + L5('미연동 ' + nf(ik.same500 - ik.aiSame500), 'not linked ' + nf(ik.same500 - ik.aiSame500), 'chưa liên kết ' + nf(ik.same500 - ik.aiSame500), '未連携 ' + nf(ik.same500 - ik.aiSame500), '未連結 ' + nf(ik.same500 - ik.aiSame500)) + '</b></p>' +
                  '<p class="ow-mkt-row"><span>' + L5('전체 500m ' + nf(ik.r500) + '곳', 'All shops, 500 m: ' + nf(ik.r500), 'Tất cả 500 m: ' + nf(ik.r500), '全店舗500m ' + nf(ik.r500) + '店', '全部 500 公尺 ' + nf(ik.r500) + ' 家') + '</span><b class="on">' + L5('AI 연동 ' + nf(ik.aiAll500) + (ik.own ? '(내 가게)' : ''), 'AI-linked ' + nf(ik.aiAll500) + (ik.own ? ' (my shop)' : ''), 'đã liên kết ' + nf(ik.aiAll500) + (ik.own ? ' (quán tôi)' : ''), 'AI連携 ' + nf(ik.aiAll500) + (ik.own ? '（自店）' : ''), 'AI 已連結 ' + nf(ik.aiAll500) + (ik.own ? '（我的店）' : '')) + '</b><b class="off">' + L5('미연동 ' + nf(ik.r500 - ik.aiAll500), 'not linked ' + nf(ik.r500 - ik.aiAll500), 'chưa liên kết ' + nf(ik.r500 - ik.aiAll500), '未連携 ' + nf(ik.r500 - ik.aiAll500), '未連結 ' + nf(ik.r500 - ik.aiAll500)) + '</b></p>' +
                  '<p class="ow-note">' + L5('혼밥·단체·외국인 응대는 공공데이터에 없는 속성이라, 사장님 연동으로 정보가 확인된 매장만 셀 수 있습니다 — 같은 업종 500m 안 ' + nf(ik.aiSame500) + '곳.', 'Eating alone, group size and languages are not in the public dataset, so only stores with owner-linked, confirmed details can be counted — ' + nf(ik.aiSame500) + ' in the same category within 500 m.', 'Ăn một mình, nhóm, ngôn ngữ phục vụ không có trong dữ liệu công khai, nên chỉ đếm được quán đã liên kết và xác nhận thông tin — ' + nf(ik.aiSame500) + ' quán cùng ngành trong 500 m.', '一人ごはん・団体・対応言語は公共データにない属性のため、オーナー連携で情報が確認できた店だけを数えられます — 同業種500m内 ' + nf(ik.aiSame500) + '店。', '一個人吃、團體、服務語言不在公共資料中，因此只能計算已由老闆連結並確認資訊的店家 — 同業別 500 公尺內 ' + nf(ik.aiSame500) + ' 家。') + '</p>' +
                '</div>' +
              '</div>' +
              '<h4 class="ow-mkt-h">' + L5('③ 옆집 — 반경 500m 같은 업종 가까운 순 ' + nf(ik.nearest.length) + '곳', '③ Next door — nearest ' + nf(ik.nearest.length) + ' same-category shops within 500 m', '③ Quán bên cạnh — ' + nf(ik.nearest.length) + ' quán cùng ngành gần nhất trong 500 m', '③ 隣の店 — 半径500mの同業種で近い順 ' + nf(ik.nearest.length) + '店', '③ 隔壁店家 — 半徑 500 公尺內同業別最近 ' + nf(ik.nearest.length) + ' 家') + '</h4>' +
              (ik.nearest.length
                ? '<div class="rv-table-wrap"><table class="rv-table ow-nei"><thead><tr><th>' + L5('상호명', 'Shop', 'Tên quán', '店名', '店名') + '</th><th>' + L5('거리', 'Distance', 'Khoảng cách', '距離', '距離') + '</th><th>' + L5('세부 업종', 'Sub-category', 'Ngành nhỏ', '小分類', '細類') + '</th><th>' + L5('AI 연동', 'AI link', 'Liên kết AI', 'AI連携', 'AI 連結') + '</th></tr></thead><tbody>' +
                    ik.nearest.map(function (n) {
                      return '<tr><td><b>' + esc(n.name) + '</b><small>' + esc(n.dong) + '</small></td><td>' + nf(n.dist) + 'm</td><td>' + esc(n.catS || n.catM) + '</td><td>' + (n.ai ? '<span class="ow-tag">' + L5('AI 연동', 'AI-linked', 'đã liên kết', 'AI連携', 'AI 已連結') + '</span>' : '<span class="ow-tag wait">' + L5('미연동', 'not linked', 'chưa liên kết', '未連携', '未連結') + '</span>') + '</td></tr>';
                    }).join('') +
                  '</tbody></table></div>'
                : '<p class="ow-note">' + L5('반경 500m에 같은 업종 매장이 없습니다.', 'No same-category shop within 500 m.', 'Không có quán cùng ngành trong 500 m.', '半径500mに同業種の店舗はありません。', '半徑 500 公尺內沒有同業別店家。') + '</p>') +
              '<p class="ow-note">' + L5('공공데이터에 등록된 값만 씁니다. 옆집의 영업시간·메뉴·평점은 사장님 연동 전이라 비어 있고, 없는 값을 지어내지 않습니다.', 'Only values in the public dataset are used. Hours, menus and ratings for the shops next door stay empty until their owners link, and nothing is invented.', 'Chỉ dùng giá trị có trong dữ liệu công khai. Giờ, thực đơn, điểm của quán bên cạnh để trống tới khi chủ quán liên kết; không bịa giá trị.', '公共データに登録された値のみを使います。隣の店の営業時間・メニュー・評価はオーナー未連携のため空欄で、ない値は作りません。', '只使用公共資料登録的值。隔壁店家的營業時間、菜單、評分在老闆連結前為空白，不會編造。') + '</p>'
            : '<p class="ow-note">' + L5('익산시 공공데이터를 불러오는 중입니다…', 'Loading the Iksan public dataset…', 'Đang tải dữ liệu công khai Iksan…', '益山市の公共データを読み込み中…', '正在載入益山市公共資料…') + '</p>') +
          '<div class="pl-actions"><button type="button" class="pl-btn" data-ow="dir">' + L5('주변 매장 지도에서 보기', 'See nearby stores on the map', 'Xem quán quanh đây trên bản đồ', '周辺店舗を地図で見る', '在地圖看周邊店家') + '</button></div>' +
        '</article>' +

'''

grid_anchor = "      '<div class=\"ow-grid\">' +\n\n"
g = s.find(grid_anchor)
assert g > 0, 'ow-grid anchor missing'
g_end = g + len(grid_anchor)
s = s[:g_end] + NEW + s[g_end:]
print('inserted new market card')

open(p, 'w', encoding='utf-8').write(s)
print('written', len(s), 'was', len(orig))
