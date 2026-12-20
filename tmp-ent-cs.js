          '<div class="sec-demo-c">' +
            '<p class="sec-demo-k">' + L5('AI 고객센터 (CS)', 'AI help desk (CS)', 'Tổng đài AI (CS)', 'AI窓口（CS）', 'AI 客服（CS）') +
              '<span class="sec-demo-e live">' + L5('실제 연결', 'live', 'đã nối', '実接続', '已連結') + '</span></p>' +
            '<div class="sec-cs">' +
              '<p class="sec-cs-q">' + L5('고객 · “납기랑 최소 주문량이 어떻게 되나요?”', 'Customer · “What are the lead time and minimum order?”', 'Khách · “Thời gian giao và số lượng tối thiểu là bao nhiêu?”', 'お客様 · 「納期と最小発注量は？」', '客戶 · 「交期與最小訂購量是多少？」') + '</p>' +
              '<p class="sec-cs-a">' + L5('AI · 정문에서 신원 확인을 마친 문의입니다. 공개된 자료에 있는 값만 안내하고, 확인이 필요한 값은 담당자에게 넘깁니다.', 'AI · This came through the front door with identity checked. It answers only from published material and passes anything unconfirmed to a person.', 'AI · Yêu cầu đã qua xác minh danh tính tại cổng chính. Chỉ trả lời theo tài liệu công khai, giá trị chưa xác nhận thì chuyển cho người phụ trách.', 'AI · 玄関で身元確認を終えた問い合わせです。公開資料にある値だけを案内し、確認が必要な値は担当者へ渡します。', 'AI · 這是已於入口完成身分確認的詢問。只依公開資料回答，需確認的值轉給承辦人。') + '</p>' +
              '<p class="sec-cs-h">' + L5('담당자 · 확인 후 1영업일 안에 회신', 'Staff · reply within one business day after checking', 'Phụ trách · phản hồi trong 1 ngày làm việc', '担当者 · 確認後1営業日以内に返信', '承辦人 · 確認後 1 個工作日內回覆') + '</p>' +
              '<a class="pl-btn p sec-cs-open" href="' + esc(dfCsUrl({ name: dfEntSample.q, url: dfEntSample.url, type: 'corp' })) + '" target="_blank" rel="noopener" data-ent-cs-open>' +
                L5('이 기업 AI 고객센터 열기', 'Open this company’s AI help desk', 'Mở tổng đài AI của công ty này', 'この企業のAI窓口を開く', '開啟該公司 AI 客服') + ' ↗</a>' +
              '<button type="button" class="pl-btn sec-cs-inline" data-cs-toggle="dfEntCsLive" aria-expanded="false" data-cs-label="' + L5('여기서 바로 체험', 'Try it right here', 'Thử ngay tại đây', 'ここで試す', '在此試用') + '">' + L5('여기서 바로 체험', 'Try it right here', 'Thử ngay tại đây', 'ここで試す', '在此試用') + '</button>' +
            '</div>' +
            '<p class="sec-demo-n">' + L5('위 두 줄은 예시 대화입니다. 버튼을 누르면 cs.aidodo.kr의 이 기업 AI 고객센터(승인 전 시범 샘플)가 새 창이나 이 화면 안에서 바로 열립니다.', 'The two lines above are an example. The buttons open this company’s AI help desk at cs.aidodo.kr (a pre-approval sample) in a new window or right here.', 'Hai dòng trên là hội thoại ví dụ. Các nút mở tổng đài AI của công ty tại cs.aidodo.kr (bản mẫu trước khi duyệt) ở cửa sổ mới hoặc ngay tại đây.', '上の2行は会話例です。ボタンを押すと、cs.aidodo.kr のこの企業のAI窓口（承認前の試作サンプル）が新しい窓またはこの画面内で開きます。', '上方兩行是示範對話。按下按鈕會在另開視窗或此畫面內開啟 cs.aidodo.kr 的該公司 AI 客服（核准前示範樣本）。') + '</p>' +
          '</div>' +
          '<div class="sec-demo-c">' +
            '<p class="sec-demo-k">' + L5('KAMF 정문', 'KAMF front door', 'Cổng chính KAMF', 'KAMF 玄関', 'KAMF 入口') + '</p>' +
            '<ul class="sec-gate3">' +
              '<li><b>①</b>' + L5('신원 인증 · 8대 통합회원 SSO', 'identity · eight-site SSO', 'danh tính · SSO 8 trang', '身元認証 · 8サイトSSO', '身分驗證 · 八站 SSO') + '</li>' +
              '<li><b>②</b>' + L5('위임 · dt_ 위임 토큰(응대 범위)', 'delegation · dt_ token (support scope)', 'uỷ quyền · token dt_ (phạm vi hỗ trợ)', '委任 · dt_トークン（応対範囲）', '委派 · dt_ 權杖（應對範圍）') + '</li>' +
              '<li><b>③</b>' + L5('기록 · TRACE 원장', 'record · TRACE ledger', 'bản ghi · sổ TRACE', '記録 · TRACE台帳', '紀錄 · TRACE 帳本') + '</li>' +
            '</ul>' +
            '<p class="sec-gate-route">' + L5('→ CS AI · 견적 데스크로 라우팅', '→ routed to CS AI and the quote desk', '→ chuyển tới CS AI và bàn báo giá', '→ CS AI・見積デスクへ振り分け', '→ 轉至客服 AI 與報價台') + '</p>' +
            '<p class="sec-demo-n">' + L5('정문은 세 영역이 같이 씁니다 — 소상공인 매장도 같은 인증·위임·기록을 씁니다.', 'All three areas share this door — small shops use the same identity, delegation and records.', 'Cả ba lĩnh vực dùng chung cổng này — quán nhỏ cũng dùng cùng xác minh, uỷ quyền, bản ghi.', '玄関は3領域共通です — 小規模店舗も同じ認証・委任・記録を使います。', '入口由三領域共用 — 小微店家也用同一套驗證、委派與紀錄。') + '</p>' +
          '</div>' +
        '</div>' +
        '<div id="dfEntCsLive" class="sec-cs-live" hidden></div>' +
