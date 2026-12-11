/* ============================================================
   kamf.aidodo.kr — demo, directory, consent, RFQ form
   language index: 0 = KO, 1 = EN, 2 = VI
   ============================================================ */
(function () {
  'use strict';

  const LI = { ko: 0, en: 1, vi: 2 };
  let lang = 'ko';
  let T = (v) => (Array.isArray(v) ? v[0] : v);

  /* ---------------- UI strings (3 languages) ---------------- */
  const S = {
    dirCount: [
      (n, all) => `샘플 ${all}곳 중 ${n}곳`,
      (n, all) => `${n} of ${all} sample stores`,
      (n, all) => `${n} trên ${all} quán mẫu`
    ],
    dirEmpty: ['조건에 맞는 매장이 없습니다.', 'No store matches that search.', 'Không có quán nào phù hợp.'],
    toastConsent: [
      (n) => `${n} · 프로토타입이라 실제 저장·전송은 되지 않습니다.`,
      (n) => `${n} · prototype only, nothing is stored or sent.`,
      (n) => `${n} · chỉ là bản mẫu, không lưu hay gửi dữ liệu.`
    ],
    toastNeedOwner: [
      '사장님 본인 확인에 먼저 동의해 주세요.',
      'Please confirm you are the owner first.',
      'Vui lòng xác nhận bạn là chủ quán trước.'
    ],
    toastCopied: ['복사했습니다.', 'Copied.', 'Đã sao chép.'],
    toastSaved: ['파일을 내려받았습니다.', 'File downloaded.', 'Đã tải tệp xuống.'],
    toastEdit: [
      '문구를 다른 톤으로 바꿨습니다. (프로토타입)',
      'Switched to another copy tone. (prototype)',
      'Đã đổi sang giọng khác. (bản mẫu)'
    ],
    toastBooked: [
      '예약을 확정했습니다. 확정 안내 문구를 만들었습니다.',
      'Booking confirmed. The confirmation text is ready.',
      'Đã xác nhận đặt bàn. Nội dung xác nhận đã sẵn sàng.'
    ],
    pvEmptyTitle: ['아직 결과가 없습니다', 'No result yet', 'Chưa có kết quả'],
    pvEmptyBody: [
      '대화에서 업무를 시키면 결과가 여기에 쌓입니다. 왼쪽의 예시 칩을 눌러 보세요.',
      'Ask for something in the chat and the result appears here. Try a suggestion on the left.',
      'Hãy yêu cầu trong hội thoại, kết quả sẽ hiện ở đây. Thử một gợi ý bên trái.'
    ],
    chatFallback: [
      '프로토타입에서는 아래 예시 네 가지를 재현합니다. 칩을 눌러 보세요 — “이번 주말 홍보물 만들어줘”처럼 말해도 됩니다.',
      'This prototype reproduces the four examples below. Tap a chip — or phrase it like “make a weekend poster”.',
      'Bản mẫu mô phỏng bốn ví dụ bên dưới. Hãy nhấn một gợi ý — hoặc nói “làm ấn phẩm cuối tuần”.'
    ],
    copyDraft: ['초안 복사', 'Copy draft', 'Sao chép'],
    makeDraft: ['답변 초안', 'Draft reply', 'Soạn trả lời'],
    answered: ['답변함', 'Replied', 'Đã trả lời'],
    formOk: [
      (id) => `<b>접수되었습니다.</b>${id ? `접수번호 ${id}. ` : ''}입력하신 이메일로 접수 확인 메일이 갑니다. 담당자가 매장 정보를 확인한 뒤 회신드립니다.`,
      (id) => `<b>Received.</b>${id ? ` Reference ${id}. ` : ''}A confirmation email is on its way. We will reply after checking the store details.`,
      (id) => `<b>Đã tiếp nhận.</b>${id ? ` Mã ${id}. ` : ''}Email xác nhận đang được gửi tới. Chúng tôi sẽ phản hồi sau khi kiểm tra thông tin quán.`
    ],
    formNet: [
      '접수 요청을 보냈습니다. 입력하신 이메일로 확인 메일이 오면 접수된 것입니다. 메일이 오지 않으면 cs@krsys.net 로 알려 주세요.',
      'Your request has been sent. If a confirmation email reaches you, it is registered. If not, please tell us at cs@krsys.net.',
      'Yêu cầu đã được gửi. Nếu bạn nhận được email xác nhận là đã tiếp nhận. Nếu không, xin báo cs@krsys.net.'
    ],
    formBad: [
      '입력하지 않았거나 형식이 맞지 않는 항목이 있습니다. 표시된 곳을 확인해 주세요.',
      'Some fields are missing or malformed. Please check the highlighted fields.',
      'Có mục còn thiếu hoặc sai định dạng. Vui lòng kiểm tra các mục được đánh dấu.'
    ],
    consentRequired: [
      '개인정보 수집·이용 동의가 필요합니다.',
      'Please agree to the data use notice.',
      'Vui lòng đồng ý việc sử dụng thông tin.'
    ],
    sending: ['보내는 중…', 'Sending…', 'Đang gửi…'],
    sendBtn: ['신청 보내기', 'Send request', 'Gửi yêu cầu'],
    openCard: ['PANC 명함 열기', 'Open the PANC card', 'Mở danh thiếp PANC'],
    pancDemoNote: [
      '연동 예시 — 대표님 PANC 명함으로 열립니다. 실제 도입 때는 이 자리가 사장님 명함으로 바뀝니다.',
      'Linked example — this opens the chairman’s real PANC card. In a live store it opens the owner’s own card.',
      'Ví dụ liên kết — mở danh thiếp PANC thật của chủ tịch. Khi triển khai thật, đây là danh thiếp của chủ quán.'
    ],
    pancBadge: ['PANC · 자동 조인', 'PANC · auto-linked', 'PANC · tự động liên kết'],
    pancTitle: ['사장님 PANC AI 명함', 'Owner’s PANC AI card', 'Danh thiếp AI PANC của chủ quán'],
    pancHint: [
      '단체 예약·제휴 문의가 오면 AI가 답변에서 사장님 판크 명함으로 바로 연결합니다.',
      'When a group booking or partnership enquiry arrives, the AI links the owner’s PANC card right from the reply.',
      'Khi có đặt bàn đoàn hoặc lời mời hợp tác, AI nối thẳng tới danh thiếp PANC của chủ quán ngay trong câu trả lời.'
    ],
    sqlPlaceholder: ['—', '—', '—']
  };

  /* ---------------- store data ---------------- */
  const STORES = {
    seoul: {
      id: 'seoul',
      name: ['서울식당', 'Seoul Restaurant', 'Nhà hàng Seoul'],
      initial: ['서', 'S', 'S'],
      sub: ['고객 응대부터 식당 업무까지', 'From guest replies to restaurant admin', 'Từ trả lời khách đến việc của quán'],
      posterImg: 'assets/seoul-table.jpg',
      poster: {
        a: {
          k: ['이번 주말,', 'THIS WEEKEND,', 'CUỐI TUẦN NÀY,'],
          t: ['서울식당에서', 'Seoul Restaurant', 'Nhà hàng Seoul'],
          sub: ['정성으로 준비한 한 끼', 'A table set with care', 'Một bữa ăn chuẩn bị tận tâm'],
          foot: ['메뉴·가격은 확인 후 반영 · 프로토타입 예시', 'Menu and prices confirmed in store · prototype sample', 'Thực đơn · giá xem tại quán · ví dụ bản mẫu']
        },
        b: {
          k: ['토요일 저녁,', 'SATURDAY EVENING,', 'TỐI THỨ BẢY,'],
          t: ['김치찌개 한 그릇', 'Kimchi jjigae', 'Một nồi kimchi jjigae'],
          sub: ['불 맛 그대로 · 11,000원', 'Straight from the fire · KRW 11,000', 'Đúng vị bếp than · 11.000 KRW'],
          foot: ['예시 문구입니다 · 프로토타입', 'Sample copy · prototype', 'Nội dung ví dụ · bản mẫu']
        }
      },
      info: [
        { k: ['주소', 'Address', 'Địa chỉ'], v: ['서울 종로구 수표로 00 · 익선동', '00 Supyo-ro, Jongno-gu, Seoul', '00 Supyo-ro, Jongno-gu, Seoul'] },
        { k: ['영업시간', 'Hours', 'Giờ mở'], v: ['11:00–21:30 (브레이크 15:00–16:30)', '11:00–21:30 (break 15:00–16:30)', '11:00–21:30 (nghỉ 15:00–16:30)'] },
        { k: ['휴무', 'Closed', 'Nghỉ'], v: ['매주 월요일', 'Mondays', 'Thứ Hai'] },
        { k: ['주차', 'Parking', 'Đỗ xe'], v: ['건물 뒤 3대 · 30분 무료', '3 spaces behind the building · 30 min free', '3 chỗ sau toà nhà · miễn phí 30 phút'] },
        { k: ['예약', 'Bookings', 'Đặt bàn'], v: ['4인 이상 전화·채팅 · 단체 12석', '4+ by phone or chat · group table for 12', 'Từ 4 người qua điện thoại/chat · bàn nhóm 12'] },
        { k: ['대표 메뉴', 'Signature', 'Món chính'], v: ['김치찌개 11,000 · 제육볶음 13,000 · 불고기 정식 17,000', 'Kimchi jjigae 11,000 · Jeyuk 13,000 · Bulgogi set 17,000', 'Kimchi jjigae 11.000 · Jeyuk 13.000 · Set bulgogi 17.000'] }
      ],
      chips: [
        ['메뉴·가격', 'Menu & prices', 'Thực đơn & giá'],
        ['주차 3대', '3 parking spaces', '3 chỗ đỗ xe'],
        ['예약 4인 이상', 'Booking 4+', 'Đặt bàn từ 4'],
        ['단체 12석', 'Group table 12', 'Bàn nhóm 12'],
        ['KO·EN·VI', 'KO·EN·VI', 'KO·EN·VI']
      ],
      panc: {
        name: ['김서울', 'Kim Seoul', 'Kim Seoul'],
        role: ['서울식당 대표', 'Owner, Seoul Restaurant', 'Chủ Nhà hàng Seoul'],
        note: ['단체 예약·제휴 문의는 제 명함으로 바로 연결됩니다.', 'Group bookings and partnership enquiries reach my card directly.', 'Đặt bàn đoàn và hợp tác sẽ tới thẳng danh thiếp của tôi.']
      },
      requests: [
        {
          src: ['카카오톡', 'KakaoTalk', 'KakaoTalk'],
          when: ['12분 전', '12 min ago', '12 phút trước'],
          text: [
            '토요일 19시에 6명(아이 2명 포함) 예약 가능할까요? 창가 자리면 더 좋습니다.',
            'Can we book for six on Saturday at 19:00 (two children)? A window table would be even better.',
            'Cho mình đặt 6 người (2 trẻ em) 19:00 thứ Bảy được không? Bàn cạnh cửa sổ thì tốt hơn.'
          ],
          draft: [
            '안녕하세요, 서울식당입니다. 토요일 19시 6명 예약 가능합니다. 창가 자리는 18:30부터 준비되어 있어 19시에 바로 앉으실 수 있습니다. 아이 2명 포함으로 접수하겠습니다. 단체·제휴 문의는 사장님 PANC 명함으로 바로 연결됩니다.',
            'Hello, this is Seoul Restaurant. Saturday 19:00 for six is available. The window table is ready from 18:30, so you can be seated at 19:00. I will note two children. Group bookings and partnership enquiries go straight to the owner’s PANC card.',
            'Xin chào, đây là Nhà hàng Seoul. Thứ Bảy 19:00 cho 6 người còn bàn. Bàn cạnh cửa sổ sẵn từ 18:30 nên 19:00 quý khách có thể ngồi ngay. Tôi ghi nhận 2 trẻ em. Đặt bàn đoàn và hợp tác sẽ tới danh thiếp PANC của chủ quán.'
          ]
        },
        {
          src: ['네이버 톡톡', 'Naver TalkTalk', 'Naver TalkTalk'],
          when: ['41분 전', '41 min ago', '41 phút trước'],
          text: [
            '주차장 입구가 어디인가요? 휠체어로 방문합니다.',
            'Where is the parking entrance? I will be visiting in a wheelchair.',
            'Cổng gửi xe ở đâu? Tôi đi xe lăn.'
          ],
          draft: [
            '안녕하세요, 서울식당입니다. 주차장은 건물 뒤편 골목으로 들어오시면 오른쪽에 있습니다. 3대까지 주차되고 30분은 무료입니다. 휠체어로 오시면 정문 옆 경사로를 이용하실 수 있고, 내부 화장실도 휠체어로 이동 가능합니다. 도착하실 때 말씀 주시면 직원이 문 앞에서 안내드리겠습니다.',
            'Hello, this is Seoul Restaurant. The car park is behind the building, on the right as you enter the alley. Three spaces, 30 minutes free. With a wheelchair, please use the ramp beside the main door; the restroom inside is wheelchair accessible. Let us know when you arrive and a staff member will meet you at the door.',
            'Xin chào, đây là Nhà hàng Seoul. Bãi xe ở phía sau toà nhà, bên phải khi vào hẻm. Có 3 chỗ, miễn phí 30 phút. Đi xe lăn, quý khách dùng dốc bên cạnh cửa chính; nhà vệ sinh bên trong cũng dùng xe lăn được. Khi tới, xin báo để nhân viên ra đón.'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12'], wd: ['토', 'Sat', 'T7'], title: ['김○○ · 6명 (아이 2)', 'Kim · party of 6 (2 children)', 'Kim · 6 người (2 trẻ em)'], meta: ['19:00 · 창가 희망 · 카카오톡', '19:00 · window seat · KakaoTalk', '19:00 · muốn bàn cửa sổ · KakaoTalk'], tag: 'wait' },
        { d: '13', m: ['12월', 'Dec', 'Th12'], wd: ['일', 'Sun', 'CN'], title: ['응우옌 · 4명', 'Nguyen · party of 4', 'Nguyễn · 4 người'], meta: ['12:00 · 단체석 아님 · 확정', '12:00 · regular table · confirmed', '12:00 · bàn thường · đã xác nhận'], tag: 'ok' },
        { d: '14', m: ['12월', 'Dec', 'Th12'], wd: ['월', 'Mon', 'T2'], title: ['정기 휴무', 'Closed', 'Nghỉ định kỳ'], meta: ['매주 월요일', 'Every Monday', 'Thứ Hai hằng tuần'], tag: 'closed' },
        { d: '19', m: ['12월', 'Dec', 'Th12'], wd: ['토', 'Sat', 'T7'], title: ['박○○ · 12명 단체', 'Park · group of 12', 'Park · đoàn 12'], meta: ['18:30 · 단체석 · 제휴 문의', '18:30 · group table · partnership', '18:30 · bàn nhóm · hợp tác'], tag: 'wait' }
      ],
      intents: {
        poster: {
          user: ['이번 주말 홍보물 만들어줘', 'Make a weekend poster', 'Làm ấn phẩm cuối tuần'],
          ai: [
            '서울식당의 메뉴와 영업정보로 주말 홍보물 초안을 준비했어요. 오른쪽에서 확인하시고, 문구가 마음에 안 들면 [수정 요청]을 눌러 주세요.',
            'I prepared a weekend poster from the menu and opening hours. Check it on the right, and press [Request changes] if the copy does not feel right.',
            'Tôi đã soạn ấn phẩm cuối tuần từ thực đơn và giờ mở cửa. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.'
          ],
          card: ['주말 홍보물 초안', 'Weekend poster draft', 'Bản nháp ấn phẩm cuối tuần'],
          meta: ['이미지 · 1장', 'Image · 1 file', 'Hình ảnh · 1 tệp']
        },
        requests: {
          user: ['예약 문의 2건 확인', 'Check the 2 booking requests', 'Kiểm tra 2 yêu cầu đặt bàn'],
          ai: [
            '예약 문의 2건을 확인했어요. 토요일 19시 6명은 예약 가능하고, 주차 문의는 휠체어 동선까지 안내하면 됩니다. 확정 카드를 오른쪽에 띄웠습니다. [확정]을 누르면 안내 문구까지 만들어 드려요.',
            'Both requests are checked. Saturday 19:00 for six is available, and the parking question needs the wheelchair route. I put the confirmation card on the right — press [Confirm] and I will write the guest message too.',
            'Đã kiểm tra 2 yêu cầu. Thứ Bảy 19:00 cho 6 người còn bàn, còn câu hỏi gửi xe cần hướng dẫn đường xe lăn. Thẻ xác nhận ở bên phải — nhấn [Xác nhận] để tôi soạn tin nhắn cho khách.'
          ],
          card: ['예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt bàn'],
          meta: ['2건 중 1건 확정 대기', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận']
        },
        parking: {
          user: ['오늘 주차·차량 안내', 'Today’s parking and directions', 'Hướng dẫn gửi xe hôm nay'],
          ai: [
            '오늘 저녁 단체 예약이 있어 주차 자리가 일찍 찹니다. 손님 안내 문구를 오른쪽에 준비했어요. 문자·톡톡에 그대로 붙여 넣으시면 됩니다.',
            'There is a group booking tonight, so spaces fill early. I prepared the guest notice on the right — paste it straight into a text message.',
            'Tối nay có đoàn đặt bàn nên chỗ đỗ xe kín sớm. Tôi soạn sẵn lời nhắn cho khách ở bên phải, dán thẳng vào tin nhắn được.'
          ],
          card: ['주차·동선 안내 문구', 'Parking and access notice', 'Nội dung hướng dẫn gửi xe'],
          meta: ['텍스트 · 1개', 'Text · 1 item', 'Văn bản · 1 mục']
        },
        vat: {
          user: ['부가세·매출 요약', 'VAT and sales summary', 'Tóm tắt VAT và doanh thu'],
          ai: [
            '11월 매출과 부가세 예상액을 정리했어요. 수치는 예시입니다. 신고 전에는 홈택스 자료와 꼭 대조해 주세요. 오른쪽에서 확인하고 내려받으실 수 있습니다.',
            'Here is the November sales and estimated VAT summary. The figures are examples — always reconcile with Hometax before filing. You can check and download it on the right.',
            'Đây là tóm tắt doanh thu tháng 11 và VAT ước tính. Số liệu chỉ là ví dụ — hãy đối chiếu với Hometax trước khi kê khai. Xem và tải ở bên phải.'
          ],
          card: ['11월 매출·부가세 요약', 'November sales and VAT', 'Doanh thu và VAT tháng 11'],
          meta: ['표 · 예시 수치', 'Table · sample figures', 'Bảng · số liệu ví dụ']
        }
      },
      parkingDoc: [
        '서울식당 주차 안내\n\n· 주차장: 건물 뒤편 골목 진입 후 오른쪽, 3대까지\n· 30분 무료, 이후 10분당 1,000원\n· 만차 시 익선동 공영주차장(도보 3분)을 안내드립니다\n· 휠체어 방문: 정문 옆 경사로 이용, 내부 화장실 이동 가능\n\n문의: 02-000-0000 (영업 중 응대)',
        'Seoul Restaurant — parking and access\n\n· Car park: enter the alley behind the building, on the right, 3 spaces\n· 30 minutes free, then KRW 1,000 per 10 minutes\n· When full, use the Ikseon-dong public car park (3 min walk)\n· Wheelchair: ramp beside the main door, restroom is accessible\n\nQuestions: 02-000-0000 (during service)',
        'Nhà hàng Seoul — gửi xe và lối vào\n\n· Bãi xe: vào hẻm sau toà nhà, bên phải, 3 chỗ\n· Miễn phí 30 phút, sau đó 1.000 KRW/10 phút\n· Khi hết chỗ, dùng bãi công cộng Ikseon-dong (đi bộ 3 phút)\n· Xe lăn: dốc cạnh cửa chính, nhà vệ sinh dùng được\n\nLiên hệ: 02-000-0000 (trong giờ mở cửa)'
      ],
      vatRows: [
        { k: ['매출', 'Sales', 'Doanh thu'], v: ['38,400,000', '38,400,000', '38,400,000'] },
        { k: ['과세 매출', 'Taxable sales', 'Chịu thuế'], v: ['37,100,000', '37,100,000', '37,100,000'] },
        { k: ['면세·비과세', 'Exempt', 'Miễn thuế'], v: ['1,300,000', '1,300,000', '1,300,000'] },
        { k: ['매입세액', 'Input VAT', 'VAT đầu vào'], v: ['1,980,000', '1,980,000', '1,980,000'] },
        { k: ['납부 예상', 'Estimated due', 'Ước phải nộp'], v: ['1,730,000', '1,730,000', '1,730,000'], total: true }
      ]
    },

    nhatrang: {
      id: 'nhatrang',
      name: ['나트랑 해변 시푸드', 'Bến Cảng Seafood', 'Bến Cảng Seafood'],
      initial: ['나', 'B', 'B'],
      sub: ['Từ trả lời khách đến việc của quán', 'From guest replies to the daily books', 'Từ trả lời khách đến việc của quán'],
      posterImg: 'assets/nhatrang-seafood.jpg',
      poster: {
        a: {
          k: ['HOÀNG HÔN NÀY,', 'TONIGHT AT SUNSET,', 'HOÀNG HÔN NÀY,'],
          t: ['Bến Cảng Seafood', 'Bến Cảng Seafood', 'Bến Cảng Seafood'],
          sub: ['Hải sản tươi · ngay bờ biển', 'Fresh seafood · right on the beach', 'Hải sản tươi · ngay bờ biển'],
          foot: ['Thực đơn · giá xem tại quán · ví dụ bản mẫu', 'Menu and prices in store · prototype sample', 'Thực đơn · giá xem tại quán · ví dụ bản mẫu']
        },
        b: {
          k: ['TỐI NAY,', 'TONIGHT,', 'TỐI NAY,'],
          t: ['Tôm nướng muối ớt', 'Salt-chilli grilled prawns', 'Tôm nướng muối ớt'],
          sub: ['199.000đ / phần · đủ 2 người', 'VND 199,000 · serves two', '199.000đ / phần · đủ 2 người'],
          foot: ['Nội dung ví dụ · bản mẫu', 'Sample copy · prototype', 'Nội dung ví dụ · bản mẫu']
        }
      },
      info: [
        { k: ['Địa chỉ', 'Address', 'Địa chỉ'], v: ['46 Trần Phú, Nha Trang', '46 Tran Phu, Nha Trang', '46 Trần Phú, Nha Trang'] },
        { k: ['Giờ mở', 'Hours', 'Giờ mở'], v: ['10:00–23:00 hằng ngày', '10:00–23:00 daily', '10:00–23:00 hằng ngày'] },
        { k: ['Đỗ xe', 'Parking', 'Đỗ xe'], v: ['Bãi công cộng cách 2 phút đi bộ', 'Public car park 2 min walk', 'Bãi công cộng cách 2 phút đi bộ'] },
        { k: ['Đặt bàn', 'Bookings', 'Đặt bàn'], v: ['Từ 6 người · qua chat hoặc điện thoại', '6+ guests · chat or phone', 'Từ 6 người · qua chat hoặc điện thoại'] },
        { k: ['Món chính', 'Signature', 'Món chính'], v: ['Tôm nướng 199.000đ · cua hấp 320.000đ · nghêu hấp sả 149.000đ', 'Grilled prawns 199,000 · steamed crab 320,000 · clams 149,000', 'Tôm nướng 199.000đ · cua hấp 320.000đ · nghêu hấp sả 149.000đ'] },
        { k: ['Ngôn ngữ', 'Languages', 'Ngôn ngữ'], v: ['Tiếng Việt · English · 한국어', 'Vietnamese · English · Korean', 'Tiếng Việt · English · 한국어'] }
      ],
      chips: [
        ['Thực đơn & giá', 'Menu & prices', 'Thực đơn & giá'],
        ['Đỗ xe 2 phút', '2 min parking', 'Đỗ xe 2 phút'],
        ['Đặt bàn 6+', 'Booking 6+', 'Đặt bàn 6+'],
        ['Nhận đoàn', 'Groups welcome', 'Nhận đoàn'],
        ['VI·EN·KO', 'VI·EN·KO', 'VI·EN·KO']
      ],
      panc: {
        name: ['Trần Mai', 'Tran Mai', 'Trần Mai'],
        role: ['Chủ Bến Cảng Seafood', 'Owner, Bến Cảng Seafood', 'Chủ Bến Cảng Seafood'],
        note: ['Đặt bàn đoàn và hợp tác xin liên hệ qua danh thiếp PANC của tôi.', 'Group bookings and partnerships reach my PANC card directly.', 'Đặt bàn đoàn và hợp tác xin liên hệ qua danh thiếp PANC của tôi.']
      },
      requests: [
        {
          src: ['Zalo', 'Zalo', 'Zalo'],
          when: ['8 phút trước', '8 min ago', '8 phút trước'],
          text: [
            'Tối mai 8 người, có 2 trẻ nhỏ. Có bàn ngoài trời nhìn biển không?',
            'Tomorrow evening, 8 people including 2 small children. Is there an outdoor table facing the sea?',
            'Tối mai 8 người, có 2 trẻ nhỏ. Có bàn ngoài trời nhìn biển không?'
          ],
          draft: [
            'Chào anh/chị, Bến Cảng Seafood xin phục vụ. Tối mai bàn ngoài trời 8 người còn trống lúc 18:30. Có ghế cho trẻ nhỏ. Đoàn đông hoặc hợp tác xin liên hệ qua danh thiếp PANC của chủ quán.',
            'Hello, Bến Cảng Seafood here. Tomorrow evening an outdoor table for 8 is free at 18:30, with child seats. For groups or partnerships, reach the owner’s PANC card directly.',
            'Chào anh/chị, Bến Cảng Seafood xin phục vụ. Tối mai bàn ngoài trời 8 người còn trống lúc 18:30, có ghế cho trẻ nhỏ. Đoàn đông hoặc hợp tác xin liên hệ qua danh thiếp PANC của chủ quán.'
          ]
        },
        {
          src: ['WhatsApp', 'WhatsApp', 'WhatsApp'],
          when: ['26 phút trước', '26 min ago', '26 phút trước'],
          text: [
            'Do you take card payment? And is the crab price per kilo?',
            'Do you take card payment? And is the crab price per kilo?',
            'Do you take card payment? And is the crab price per kilo?'
          ],
          draft: [
            'Yes, we accept Visa, Mastercard and local QR payment. Crab is priced per kilo — today 890,000đ/kg, and we show the weight before cooking. For group bookings, the owner’s PANC card is linked in this chat.',
            'Yes, we accept Visa, Mastercard and local QR payment. Crab is priced per kilo — today 890,000đ/kg, and we show the weight before cooking. For group bookings, the owner’s PANC card is linked in this chat.',
            'Yes, we accept Visa, Mastercard and local QR payment. Crab is priced per kilo — today 890,000đ/kg, and we show the weight before cooking. For group bookings, the owner’s PANC card is linked in this chat.'
          ]
        }
      ],
      schedule: [
        { d: '12', m: ['12월', 'Dec', 'Th12'], wd: ['토', 'Sat', 'T7'], title: ['Trần · 8 người (2 trẻ)', 'Tran · party of 8 (2 children)', 'Trần · 8 người (2 trẻ)'], meta: ['18:30 · bàn ngoài trời · Zalo', '18:30 · outdoor table · Zalo', '18:30 · bàn ngoài trời · Zalo'], tag: 'wait' },
        { d: '13', m: ['12월', 'Dec', 'Th12'], wd: ['일', 'Sun', 'CN'], title: ['Anna · 2 người', 'Anna · party of 2', 'Anna · 2 người'], meta: ['19:00 · bàn trong · confirmed', '19:00 · indoor table · confirmed', '19:00 · bàn trong · confirmed'], tag: 'ok' },
        { d: '15', m: ['12월', 'Dec', 'Th12'], wd: ['화', 'Tue', 'T3'], title: ['Đoàn tour 24 người', 'Tour group of 24', 'Đoàn tour 24 người'], meta: ['11:30 · set menu · chờ xác nhận', '11:30 · set menu · awaiting confirmation', '11:30 · set menu · chờ xác nhận'], tag: 'wait' }
      ],
      intents: {
        poster: {
          user: ['Làm ấn phẩm cuối tuần', 'Make a weekend poster', 'Làm ấn phẩm cuối tuần'],
          ai: [
            'Tôi đã soạn ấn phẩm hoàng hôn từ thực đơn và giờ mở cửa. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.',
            'Here is a sunset poster built from the menu and hours. Check it on the right, and press [Request changes] to adjust the copy.',
            'Tôi đã soạn ấn phẩm hoàng hôn từ thực đơn và giờ mở cửa. Xem ở bên phải, nhấn [Yêu cầu sửa] nếu muốn đổi lời.'
          ],
          card: ['Ấn phẩm hoàng hôn', 'Sunset poster draft', 'Bản nháp ấn phẩm'],
          meta: ['Hình ảnh · 1 tệp', 'Image · 1 file', 'Hình ảnh · 1 tệp']
        },
        requests: {
          user: ['Kiểm tra 2 yêu cầu đặt bàn', 'Check the 2 booking requests', 'Kiểm tra 2 yêu cầu'],
          ai: [
            'Đã kiểm tra 2 yêu cầu. Bàn ngoài trời 8 người tối mai còn trống, câu hỏi thanh toán thẻ thì trả lời bằng bảng giá theo kg. Thẻ xác nhận ở bên phải.',
            'Both requests are checked. The outdoor table for 8 is free tomorrow evening, and the card question is answered with the per-kilo price. Confirmation card on the right.',
            'Đã kiểm tra 2 yêu cầu. Bàn ngoài trời 8 người tối mai còn trống, câu hỏi thanh toán thẻ thì trả lời bằng bảng giá theo kg. Thẻ xác nhận ở bên phải.'
          ],
          card: ['Thẻ xác nhận đặt bàn', 'Booking confirmation card', 'Thẻ xác nhận đặt bàn'],
          meta: ['1/2 chờ xác nhận', '1 of 2 awaiting confirmation', '1/2 chờ xác nhận']
        },
        parking: {
          user: ['Hướng dẫn gửi xe hôm nay', 'Parking and directions today', 'Hướng dẫn gửi xe hôm nay'],
          ai: [
            'Bãi công cộng Trần Phú còn chỗ, cách quán 2 phút đi bộ. Lời nhắn cho khách ở bên phải.',
            'The Tran Phu public car park has space, two minutes on foot. Guest message is ready on the right.',
            'Bãi công cộng Trần Phú còn chỗ, cách quán 2 phút đi bộ. Lời nhắn cho khách ở bên phải.'
          ],
          card: ['Lời nhắn gửi xe', 'Parking notice', 'Lời nhắn gửi xe'],
          meta: ['Văn bản · 1 mục', 'Text · 1 item', 'Văn bản · 1 mục']
        },
        vat: {
          user: ['Tóm tắt doanh thu tuần', 'Weekly sales summary', 'Tóm tắt doanh thu tuần'],
          ai: [
            'Doanh thu tuần và thuế ước tính đã xong. Số liệu là ví dụ — cần đối chiếu với sổ sách trước khi kê khai.',
            'Weekly sales and estimated tax are ready. Figures are examples — reconcile with the books before filing.',
            'Doanh thu tuần và thuế ước tính đã xong. Số liệu là ví dụ — cần đối chiếu với sổ sách trước khi kê khai.'
          ],
          card: ['Doanh thu tuần · ước tính', 'Weekly sales · estimate', 'Doanh thu tuần · ước tính'],
          meta: ['Bảng · số liệu ví dụ', 'Table · sample figures', 'Bảng · số liệu ví dụ']
        }
      },
      parkingDoc: [
        'Bến Cảng Seafood — gửi xe và lối vào\n\n· Bãi công cộng Trần Phú, cách quán 2 phút đi bộ\n· Xe máy đỗ trước quán theo chỉ dẫn của nhân viên\n· Đoàn đông: báo trước để giữ chỗ bãi\n· Lối vào có dốc cho xe lăn\n\nLiên hệ: +84 258 000 0000',
        'Bến Cảng Seafood — parking and access\n\n· Tran Phu public car park, 2 minutes on foot\n· Motorbikes park in front as directed by staff\n· Groups: let us know in advance to hold parking\n· Step-free entrance for wheelchairs\n\nContact: +84 258 000 0000',
        'Bến Cảng Seafood — gửi xe và lối vào\n\n· Bãi công cộng Trần Phú, cách quán 2 phút đi bộ\n· Xe máy đỗ trước quán theo chỉ dẫn của nhân viên\n· Đoàn đông: báo trước để giữ chỗ bãi\n· Lối vào có dốc cho xe lăn\n\nLiên hệ: +84 258 000 0000'
      ],
      vatRows: [
        { k: ['Doanh thu tuần', 'Weekly sales', 'Doanh thu tuần'], v: ['412,000,000', '412,000,000', '412,000,000'] },
        { k: ['VAT 8%', 'VAT 8%', 'VAT 8%'], v: ['30,500,000', '30,500,000', '30,500,000'] },
        { k: ['Phí POS', 'POS fees', 'Phí POS'], v: ['4,120,000', '4,120,000', '4,120,000'] },
        { k: ['Ước tính còn lại', 'Estimated net', 'Ước tính còn lại'], v: ['377,380,000', '377,380,000', '377,380,000'], total: true }
      ]
    }
  };

  let storeId = 'seoul';let activePanel = 'chat';
  let chatState = [];
  let previewState = { type: 'empty' };
  let answered = {};   // request index -> true
  let confirmed = {};  // schedule index -> true
  let pendingTimeouts = [];

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const store = () => STORES[storeId];
  const PANC_URL = 'https://panc.krsys.net/card/cmvv6c7eb009jnbb2hehlkf2u';

  /* ---------------- i18n for the DOM ---------------- */
  const baseline = { text: {}, html: {}, attr: {} };

  function captureBaseline() {
    $$('[data-i18n]').forEach(el => { baseline.text[keyOf(el)] = el.textContent; });
    $$('[data-i18n-html]').forEach(el => { baseline.html[keyOf(el, 'data-i18n-html')] = el.innerHTML; });
    $$('[data-i18n-placeholder]').forEach(el => { baseline.attr['ph:' + keyOf(el, 'data-i18n-placeholder')] = el.getAttribute('placeholder') || ''; });
    $$('[data-i18n-aria]').forEach(el => { baseline.attr['ar:' + keyOf(el, 'data-i18n-aria')] = el.getAttribute('aria-label') || ''; });
  }
  function keyOf(el, attr) {
    const a = attr || 'data-i18n';
    return el.getAttribute(a) || '';
  }

  function applyLang(l) {
    lang = l;
    T = (v) => (Array.isArray(v) ? v[LI[l]] : v);
    const dict = l === 'ko' ? null : window.KAMF_I18N[l];
    document.documentElement.lang = l;

    $$('[data-i18n]').forEach(el => {
      const k = keyOf(el);
      const val = dict ? dict[k] : baseline.text[k];
      if (val != null) el.textContent = val;
    });
    $$('[data-i18n-html]').forEach(el => {
      const k = keyOf(el, 'data-i18n-html');
      const val = dict ? dict[k] : baseline.html[k];
      if (val != null) el.innerHTML = val;
    });
    $$('[data-i18n-placeholder]').forEach(el => {
      const k = keyOf(el, 'data-i18n-placeholder');
      const val = dict ? dict[k] : baseline.attr['ph:' + k];
      if (val != null) el.setAttribute('placeholder', val);
    });
    $$('[data-i18n-aria]').forEach(el => {
      const k = keyOf(el, 'data-i18n-aria');
      const val = dict ? dict[k] : baseline.attr['ar:' + k];
      if (val != null) el.setAttribute('aria-label', val);
    });

    const meta = window.KAMF_I18N.META[l];
    if (meta) {
      document.title = meta.title;
      const d = $('meta[name="description"]'); if (d) d.setAttribute('content', meta.desc);
    }

    $$('.lang-btn').forEach(b => {
      const on = b.dataset.lang === l;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { localStorage.setItem('kamf.lang', l); } catch (e) {}

    renderDirCount();
    renderFlags();
    renderStoreChrome();
    renderChat();
    renderChips();
    renderPanel(activePanel);
    renderPreview();
    syncConsentedStates();
  }

  /* keep the state text of already-consented directory cards after a language switch */
  function syncConsentedStates() {
    $$('.store').forEach(card => {
      if (card.dataset.consented !== '1') return;
      const state = card.querySelector('[data-state]');
      const label = state && state.querySelector('span:last-child');
      if (state) state.classList.add('on');
      if (label) label.textContent = L3('AI 켜짐', 'AI on', 'AI đang bật');
      const btn = card.querySelector('[data-consent]');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg><span>${L3('AI 매니저 켜짐', 'AI manager is on', 'AI quản lý đang bật')}</span>`;
      }
    });
  }

  /* ---------------- toast ---------------- */
  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('on'), 3200);
  }

  /* ---------------- demo: store chrome ---------------- */
  const REGION = {
    seoul: ['서울', 'Seoul', 'Seoul'],
    busan: ['부산', 'Busan', 'Busan'],
    seongnam: ['성남', 'Seongnam', 'Seongnam'],
    jeju: ['제주', 'Jeju', 'Jeju'],
    nhatrang: ['나트랑', 'Nha Trang', 'Nha Trang'],
    tokyo: ['도쿄', 'Tokyo', 'Tokyo'],
    osaka: ['오사카', 'Osaka', 'Osaka'],
    taipei: ['타이베이', 'Taipei', 'Taipei']
  };

  function renderFlags() {
    $$('.store-flag').forEach(el => {
      const card = el.closest('.store');
      const code = (card && card.dataset.country ? card.dataset.country : 'kr').toUpperCase();
      const reg = REGION[el.dataset.region];
      if (reg) el.textContent = code + ' · ' + T(reg);
    });
  }

  function renderStoreChrome() {
    const s = store();
    $$('[data-shop-name]').forEach(el => { el.textContent = T(s.name); });
    $$('[data-shop-title]').forEach(el => {
      const nm = T(s.name);
      el.textContent = lang === 'vi' ? `AI quản lý ${nm}` : `${nm} ${L3('AI 매니저', 'AI Manager', 'AI Manager')}`;
    });
    $$('[data-shop-sub]').forEach(el => { el.textContent = T(s.sub); });
    /* 베트남 매장은 베트남어로 응대한다는 것을 알린다 */
    const head = document.querySelector('.chat-head');
    if (head) {
      let badge = head.querySelector('.chat-lang');
      if (!badge) { badge = document.createElement('p'); badge.className = 'chat-lang'; head.appendChild(badge); }
      if (storeId === 'nhatrang' && lang !== 'vi') {
        badge.hidden = false;
        badge.textContent = L3('베트남어로 응대 · VI', 'Answers in Vietnamese · VI', 'Trả lời bằng tiếng Việt · VI');
      } else {
        badge.hidden = true;
      }
    }
    $$('[data-shop-initial]').forEach(el => { el.textContent = T(s.initial); });
    $('#app').dataset.store = storeId;
  }

  /* ---------------- demo: chat ---------------- */
  function resetDemo() {
    pendingTimeouts.forEach(clearTimeout);
    pendingTimeouts = [];
    chatState = initialChat();
    previewState = { type: 'poster', variant: 0 };
    renderChat();
    renderPreview();
  }

  /* short second AI line, mirrors the design (“예약 문의 2건도 확인이 필요해요.”) */
  const SECOND_LINE = {
    seoul: [
      '예약 문의 2건도 확인이 필요해요.',
      'Two booking requests also need a look.',
      'Hai yêu cầu đặt bàn cũng cần kiểm tra.'
    ],
    nhatrang: [
      'Còn 2 yêu cầu đặt bàn cần kiểm tra.',
      'Two booking requests still need checking.',
      'Còn 2 yêu cầu đặt bàn cần kiểm tra.'
    ]
  };

  function initialChat() {
    const s = store();
    return [
      { role: 'me', arr: s.intents.poster.user },
      { role: 'ai', arr: s.intents.poster.ai, card: { arr: s.intents.poster.card, metaArr: s.intents.poster.meta, img: s.posterImg, preview: 'poster' } },
      { role: 'ai', arr: SECOND_LINE[storeId] }
    ];
  }

  function renderChat() {
    const log = $('#chatLog');
    if (!log) return;
    log.innerHTML = '';
    chatState.forEach((m, i) => log.appendChild(messageEl(m, i)));
    log.scrollTop = log.scrollHeight;
  }

  function messageEl(m, i) {
    const wrap = document.createElement('div');
    wrap.className = 'msg ' + (m.role === 'me' ? 'msg-me' : 'msg-ai');
    const av = document.createElement('span');
    av.className = 'mav ' + (m.role === 'me' ? 'me' : 'ai');
    if (m.role === 'me') {
      av.textContent = T(store().initial);
    } else {
      av.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.3 6.2 6.2 2.3-6.2 2.3L12 19.6l-2.3-6.2L3.5 11.1l6.2-2.3z"/></svg>';
    }
    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const text = m.textArr ? T(m.textArr) : (m.arr ? T(m.arr) : (m.raw || ''));
    bubble.textContent = text;

    if (m.card) {
      const c = document.createElement('div');
      c.className = 'file-card';
      c.innerHTML = `<img src="${m.card.img}" alt="" width="46" height="46">
        <div><div class="fc-t">${m.card.title || T(m.card.arr)}</div><div class="fc-m">${m.card.meta || T(m.card.metaArr)}</div></div>
        <button type="button" class="fc-b"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2.5 12s3.6-6 9.5-6 9.5 6 9.5 6-3.6 6-9.5 6-9.5-6-9.5-6z"/><circle cx="12" cy="12" r="2.6"/></svg><span>${previewWord()}</span></button>`;
      c.querySelector('button').addEventListener('click', () => {
        previewState = { type: m.card.preview, variant: 0 };
        renderPreview();
        openPreviewMobile();
      });
      bubble.appendChild(c);
    }

    if (m.role === 'me') { wrap.appendChild(bubble); wrap.appendChild(av); }
    else { wrap.appendChild(av); wrap.appendChild(bubble); }
    return wrap;
  }

  function previewWord() {
    return { ko: '미리보기', en: 'Preview', vi: 'Xem trước' }[lang];
  }

  function pushMe(value) {
    if (Array.isArray(value)) chatState.push({ role: 'me', arr: value });
    else chatState.push({ role: 'me', raw: value });
    renderChat();
  }

  function pushTypingAndReply(intentKey) {
    const log = $('#chatLog');
    const typing = document.createElement('div');
    typing.className = 'msg msg-ai';
    typing.innerHTML = '<span class="mav ai"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.6l2.3 6.2 6.2 2.3-6.2 2.3L12 19.6l-2.3-6.2L3.5 11.1l6.2-2.3z"/></svg></span><div class="bubble"><span class="typing"><i></i><i></i><i></i></span></div>';
    log.appendChild(typing);
    log.scrollTop = log.scrollHeight;

    const t = setTimeout(() => {
      typing.remove();
      const it = store().intents[intentKey];
      if (!it) {
        chatState.push({ role: 'ai', textArr: S.chatFallback });
      } else {
        chatState.push({
          role: 'ai', arr: it.ai,
          card: { arr: it.card, metaArr: it.meta, img: previewImgFor(intentKey), preview: previewTypeFor(intentKey) }
        });
        previewState = { type: previewTypeFor(intentKey), variant: 0 };
      }
      renderChat();
      renderPreview();
      openPreviewMobile();
    }, 560);
    pendingTimeouts.push(t);
  }

  function previewTypeFor(k) {
    return { poster: 'poster', requests: 'reservation', parking: 'parking', vat: 'vat' }[k] || 'empty';
  }
  function previewImgFor(k) {
    const s = store();
    return k === 'parking' || k === 'vat' ? '' : s.posterImg;
  }

  function sendIntent(k) {
    const it = store().intents[k];
    if (!it) return;
    pushMe(it.user);
    pushTypingAndReply(k);
  }

  function matchIntent(text) {
    const t = text.toLowerCase();
    const rules = [
      ['poster', ['홍보', '포스터', '전단', 'poster', 'promo', 'flyer', 'ấn phẩm', 'quảng cáo']],
      ['requests', ['예약 문의', '요청', '문의', 'booking request', 'requests', 'đặt bàn', 'yêu cầu']],
      ['parking', ['주차', '차량', 'parking', 'car park', 'đỗ xe', 'gửi xe']],
      ['vat', ['부가세', '매출', '세금', '정산', 'vat', 'tax', 'sales', 'doanh thu', 'thuế']]
    ];
    for (const [k, words] of rules) if (words.some(w => t.includes(w))) return k;
    return null;
  }

  /* ---------------- demo: panels ---------------- */
  function renderPanel(name) {
    activePanel = name;
    $$('.side-item[data-panel]').forEach(b => b.classList.toggle('is-on', b.dataset.panel === name));
    $$('.pane').forEach(p => p.classList.toggle('is-on', p.dataset.pane === name));

    if (name === 'requests') renderRequests();
    if (name === 'calendar') renderCalendar();
    if (name === 'info') renderInfo();
    if (name === 'results') renderResults();
  }

  function renderRequests() {
    const s = store();
    const pane = $('.pane[data-pane="requests"]');
    const open = s.requests.filter((_, i) => !answered[i]).length;
    pane.innerHTML = `
      <div class="pane-h"><h3>${L3('고객 요청', 'Guest requests', 'Yêu cầu khách')}</h3><span>${open} / ${s.requests.length}</span></div>
      <p class="pane-sub">${L3('외부 AI와 채팅으로 들어온 요청입니다. 초안을 만들고, 사장님 확인 후 보냅니다.', 'Requests that arrived through outside AIs and chat. Draft, then send after the owner checks.', 'Yêu cầu đến từ AI bên ngoài và chat. Soạn nháp, chủ quán kiểm tra rồi gửi.')}</p>
      ${s.requests.map((r, i) => `
        <article class="req" data-i="${i}">
          <div class="req-top"><span class="src">${T(r.src)}</span><span class="when">${T(r.when)}</span></div>
          <p>${T(r.text)}</p>
          <div class="req-acts">
            <button type="button" class="p" data-draft="${i}">${answered[i] ? L3('초안 복사', 'Copy draft', 'Sao chép nháp') : L3('답변 초안', 'Draft reply', 'Soạn trả lời')}</button>
            <a class="panc-mini" href="${PANC_URL}" target="_blank" rel="noopener">PANC ↗</a>
          </div>
          <div class="req-draft${answered[i] ? ' on' : ''}" data-draftbox="${i}"><b>${L3('답변 초안', 'Draft reply', 'Bản nháp')}</b>${T(r.draft)}</div>
        </article>`).join('')}`;

    pane.querySelectorAll('[data-draft]').forEach(btn => {
      btn.addEventListener('click', () => {
        const i = +btn.dataset.draft;
        answered[i] = true;
        const box = pane.querySelector(`[data-draftbox="${i}"]`);
        box.classList.add('on');
        btn.textContent = L3('초안 복사', 'Copy draft', 'Sao chép nháp');
        copyText(T(store().requests[i].draft));
        updateReqBadge();
        renderRequests();
        toast(T(S.toastCopied) + ' · ' + T(store().requests[i].src));
      });
    });
  }

  function updateReqBadge() {
    const open = store().requests.filter((_, i) => !answered[i]).length;
    const b = $('#reqBadge');
    if (b) { b.textContent = open; b.style.display = open ? '' : 'none'; }
  }

  function renderCalendar() {
    const s = store();
    const pane = $('.pane[data-pane="calendar"]');
    pane.innerHTML = `
      <div class="pane-h"><h3>${L3('예약·일정', 'Bookings', 'Đặt bàn')}</h3><span>12월 · Dec · Th12</span></div>
      <p class="pane-sub">${L3('정원 장부와 함께 관리합니다. 확인이 필요한 건은 눌러서 확정하세요.', 'Kept alongside the seat ledger. Press a pending row to confirm.', 'Quản lý cùng sổ chỗ ngồi. Nhấn dòng chờ để xác nhận.')}</p>
      ${s.schedule.map((r, i) => `
        <div class="cal-row" data-i="${i}">
          <div class="cal-date"><b>${r.d}</b><span>${T(r.wd)}</span></div>
          <div class="cal-main"><b>${T(r.title)}</b><span>${T(r.meta)}</span></div>
          <span class="cal-tag ${confirmed[i] ? '' : r.tag}">${confirmed[i] || r.tag === 'ok' ? L3('확정', 'Confirmed', 'Đã xác nhận') : r.tag === 'closed' ? L3('휴무', 'Closed', 'Nghỉ') : L3('확인 대기', 'Pending', 'Chờ')}</span>
        </div>`).join('')}`;

    pane.querySelectorAll('.cal-row').forEach(row => {
      row.addEventListener('click', () => {
        const i = +row.dataset.i;
        if (store().schedule[i].tag === 'closed') return;
        confirmed[i] = true;
        renderCalendar();
        toast(L3('예약을 확정했습니다. 확정 안내 카드를 결과에 담았습니다.', 'Booking confirmed. The confirmation card is in Results.', 'Đã xác nhận. Thẻ xác nhận đã vào Kết quả.'));
        previewState = { type: 'reservation', variant: 0 };
        renderPreview();
      });
    });
  }

  function renderInfo() {
    const s = store();
    const pane = $('.pane[data-pane="info"]');
    pane.innerHTML = `
      <div class="pane-h"><h3>${L3('사업장 정보', 'Store profile', 'Hồ sơ quán')}</h3><span>${L3('AI가 읽는 항목', 'AI-readable', 'AI được đọc')}</span></div>
      <p class="pane-sub">${L3('사장님이 확인한 정보만 외부 AI가 읽습니다.', 'Outside AIs read only what the owner has confirmed.', 'AI bên ngoài chỉ đọc thông tin chủ quán đã xác nhận.')}</p>
      <dl>${s.info.map(r => `<div class="info-row"><dt>${T(r.k)}</dt><dd>${T(r.v)}</dd></div>`).join('')}</dl>
      <div class="info-chips">${s.chips.map(c => `<span>${T(c)}</span>`).join('')}</div>
      <div class="panc">
        <div class="panc-top"><span class="panc-badge"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg>${T(S.pancBadge)}</span></div>
        <div class="panc-main">
          <span class="panc-av">${T(s.panc.name).slice(0, 1)}</span>
          <div><b>${T(s.panc.name)}</b><span>${T(s.panc.role)}</span></div>
        </div>
        <p class="panc-note">${T(s.panc.note)}</p>
        <a class="panc-btn" href="${PANC_URL}" target="_blank" rel="noopener">${T(S.openCard)}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>
        </a>
        <p class="panc-demo">${T(S.pancDemoNote)}</p>
      </div>
      <p class="info-foot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v6c0 4.2-2.9 7.4-7 9-4.1-1.6-7-4.8-7-9V6z"/></svg>${L3('항목별로 켜고 끌 수 있고, 동의는 언제든 철회할 수 있습니다.', 'Each field can be switched on or off, and consent can be withdrawn anytime.', 'Bật/tắt từng mục và thu hồi đồng ý bất cứ lúc nào.')}</p>`;
  }

  function renderResults() {
    const s = store();
    const pane = $('.pane[data-pane="results"]');
    const items = [
      { type: 'poster', t: store().intents.poster.card, m: L3('이미지 · PNG 내려받기', 'Image · download PNG', 'Hình ảnh · tải PNG'), img: s.posterImg },
      { type: 'reservation', t: L3('예약 확인 카드', 'Booking check card', 'Thẻ kiểm tra đặt bàn'), m: L3('표 · 확인 대기 2건', 'Table · 2 pending', 'Bảng · 2 chờ') },
      { type: 'parking', t: store().intents.parking.card, m: L3('텍스트 · 복사 가능', 'Text · copyable', 'Văn bản · sao chép') },
      { type: 'vat', t: store().intents.vat.card, m: L3('표 · 예시 수치', 'Table · sample figures', 'Bảng · số liệu ví dụ') }
    ];
    pane.innerHTML = `
      <div class="pane-h"><h3>${L3('결과', 'Results', 'Kết quả')}</h3><span>${items.length}</span></div>
      <p class="pane-sub">${L3('만든 결과를 다시 열어 확인하고 내려받을 수 있습니다.', 'Reopen, check and download anything you have made.', 'Mở lại, kiểm tra và tải xuống kết quả.')}</p>
      <div class="res-grid">${items.map((it, i) => `
        <button type="button" class="res-item" data-type="${it.type}">
          ${it.img ? `<img src="${it.img}" alt="" loading="lazy">` : `<span class="ri-ph"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5M9 12h7M9 15.5h5"/></svg></span>`}
          <span class="ri-b"><b>${T(it.t)}</b><span>${it.m}</span></span>
        </button>`).join('')}</div>`;

    pane.querySelectorAll('.res-item').forEach(b => b.addEventListener('click', () => {
      previewState = { type: b.dataset.type, variant: 0 };
      renderPreview();
      openPreviewMobile();
    }));
  }

  /* ---------------- demo: preview ---------------- */
  function renderPreview() {
    const body = $('#pvBody');
    if (!body) return;
    const s = store();

    if (previewState.type === 'empty') {
      body.innerHTML = `<div class="pv-empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14 3.5V8h5"/></svg><b>${T(S.pvEmptyTitle)}</b><br>${T(S.pvEmptyBody)}</div>`;
      return;
    }

    if (previewState.type === 'poster') {
      const v = previewState.variant ? s.poster.b : s.poster.a;
      body.innerHTML = `
        <div class="pv-doc">
          <div class="poster${previewState.variant ? ' dark' : ''}" id="posterEl">
            <div class="poster-top">
              <p class="poster-k">${T(v.k)}</p>
              <p class="poster-t">${T(v.t)}<em></em></p>
              <div class="poster-rule"></div>
              <p class="poster-sub">${T(v.sub)}</p>
            </div>
            <img src="${s.posterImg}" alt="${T(s.name)} poster preview" width="1200" height="960">
            <div class="poster-foot">${T(v.foot)}</div>
          </div>
        </div>
        <p class="pv-meta">${L3('예시 이미지 · 실제 매장 사진으로 교체됩니다', 'Sample image · replaced with your own photo', 'Hình mẫu · sẽ thay bằng ảnh quán')}</p>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvEdit">${L3('수정 요청', 'Request changes', 'Yêu cầu sửa')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L3('다운로드', 'Download', 'Tải xuống')}</button>
        </div>`;
      $('#pvEdit').addEventListener('click', () => {
        previewState.variant = previewState.variant ? 0 : 1;
        renderPreview();
        toast(T(S.toastEdit));
      });
      $('#pvDl').addEventListener('click', downloadPoster);
      return;
    }

    if (previewState.type === 'reservation') {
      const r = s.requests[0];
      const booked = confirmed[0] || previewState.confirmed;
      body.innerHTML = `
        <div class="pv-doc rcard">
          <div class="rcard-top"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>${L3('예약 확인', 'Booking check', 'Kiểm tra đặt bàn')}</div>
          <h5>${T(s.schedule[0].title)}</h5>
          <dl>
            <dt>${L3('시간', 'Time', 'Giờ')}</dt><dd>${L3('12월 12일 (토) 19:00–21:00', 'Sat 12 Dec, 19:00–21:00', 'T7 12/12, 19:00–21:00')}</dd>
            <dt>${L3('요청', 'Request', 'Yêu cầu')}</dt><dd>${L3('창가 자리 · 아이 2명', 'Window table · 2 children', 'Bàn cửa sổ · 2 trẻ em')}</dd>
            <dt>${L3('경로', 'Source', 'Nguồn')}</dt><dd>${T(r.src)}</dd>
            <dt>${L3('좌석', 'Seats', 'Chỗ')}</dt><dd>${L3('단체석 12석 중 6석 · 가능', '6 of 12 group seats · available', '6/12 chỗ nhóm · còn')}</dd>
          </dl>
          <p class="rcard-note">${L3('확정하면 손님께 보낼 안내 문구를 만들고, 단체·제휴 문의는 사장님 PANC 명함으로 연결합니다.', 'Confirming writes the guest message; group and partnership enquiries link to the owner’s PANC card.', 'Xác nhận sẽ soạn tin cho khách; đặt bàn đoàn và hợp tác nối tới danh thiếp PANC.')}</p>
          <div class="rcard-acts">
            <button type="button" id="rcConfirm" class="p" ${booked ? 'disabled' : ''}>${booked ? L3('확정됨', 'Confirmed', 'Đã xác nhận') : L3('확정', 'Confirm', 'Xác nhận')}</button>
            <button type="button" id="rcHold">${L3('보류', 'Hold', 'Giữ lại')}</button>
          </div>
          <p class="rcard-status">${booked ? L3('확정 안내 문구가 준비되었습니다 · 다운로드 가능', 'Guest message ready · downloadable', 'Tin nhắn cho khách đã sẵn sàng · tải được') : L3('프로토타입 · 저장되지 않습니다', 'Prototype · nothing is saved', 'Bản mẫu · không lưu dữ liệu')}</p>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyRes">${L3('안내 문구 복사', 'Copy guest message', 'Sao chép tin nhắn')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L3('다운로드', 'Download', 'Tải xuống')}</button>
        </div>`;
      const cb = $('#rcConfirm');
      if (cb) cb.addEventListener('click', () => {
        confirmed[0] = true;
        previewState.confirmed = true;
        renderPreview();
        updateReqBadge();
        toast(T(S.toastBooked));
      });
      $('#rcHold').addEventListener('click', () => toast(L3('보류로 표시했습니다 (프로토타입)', 'Marked as hold (prototype)', 'Đã đánh dấu giữ lại (bản mẫu)')));
      $('#pvCopyRes').addEventListener('click', () => { copyText(reservationText()); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(reservationText(), `${storeId}-booking.txt`));
      return;
    }

    if (previewState.type === 'parking') {
      const txt = T(s.parkingDoc);
      body.innerHTML = `
        <div class="pv-doc tdoc">
          <h5>${T(s.intents.parking.card)}</h5>
          <p>${txt}</p>
          <div class="tmeta">${L3('프로토타입 예시 · 실제 매장 정보로 교체됩니다', 'Prototype sample · replaced with real store data', 'Ví dụ bản mẫu · sẽ thay bằng dữ liệu quán')}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L3('복사', 'Copy', 'Sao chép')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L3('다운로드', 'Download', 'Tải xuống')}</button>
        </div>`;
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-parking.txt`));
      return;
    }

    if (previewState.type === 'vat') {
      const rows = s.vatRows;
      body.innerHTML = `
        <div class="pv-doc tdoc">
          <h5>${T(s.intents.vat.card)}</h5>
          <table class="vtable">
            <thead><tr><th>${L3('항목', 'Item', 'Mục')}</th><th>${L3('금액', 'Amount', 'Số tiền')}</th></tr></thead>
            <tbody>
              ${rows.map(r => `<tr class="${r.total ? 'total' : ''}"><td>${T(r.k)}</td><td>${T(r.v)}</td></tr>`).join('')}
            </tbody>
          </table>
          <div class="tmeta">${L3('예시 수치입니다. 신고 전 홈택스 자료와 대조가 필요합니다.', 'Sample figures. Reconcile with Hometax before filing.', 'Số liệu ví dụ. Cần đối chiếu Hometax trước khi kê khai.')}</div>
        </div>
        <div class="pv-acts">
          <button type="button" class="btn btn-ghost" id="pvCopyTxt">${L3('복사', 'Copy', 'Sao chép')}</button>
          <button type="button" class="btn btn-primary" id="pvDl">${L3('다운로드', 'Download', 'Tải xuống')}</button>
        </div>`;
      const txt = vatText();
      $('#pvCopyTxt').addEventListener('click', () => { copyText(txt); toast(T(S.toastCopied)); });
      $('#pvDl').addEventListener('click', () => downloadText(txt, `${storeId}-vat.txt`));
    }
  }

  function reservationText() {
    const s = store();
    const r = s.requests[0];
    return [
      T(s.name) + ' — ' + L3('예약 확인', 'Booking', 'Đặt bàn'),
      '',
      T(s.schedule[0].title),
      L3('12월 12일 (토) 19:00', 'Sat 12 Dec, 19:00', 'T7 12/12, 19:00'),
      L3('요청: 창가 자리 · 아이 2명', 'Request: window table · 2 children', 'Yêu cầu: bàn cửa sổ · 2 trẻ em'),
      L3('경로: ', 'Source: ', 'Nguồn: ') + T(r.src),
      '',
      T(r.draft)
    ].join('\n');
  }

  function vatText() {
    const s = store();
    return [T(s.intents.vat.card), ''].concat(s.vatRows.map(r => `${T(r.k)}: ${T(r.v)}`)).concat(['', L3('예시 수치입니다.', 'Sample figures.', 'Số liệu ví dụ.')]).join('\n');
  }

  /* ---------------- downloads ---------------- */
  function downloadText(text, filename) {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast(T(S.toastSaved));
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }

  function downloadPoster() {
    const s = store();
    const v = previewState.variant ? s.poster.b : s.poster.a;
    const W = 1080, H = 1350;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const dark = !!previewState.variant;
    const img = new Image();
    img.onload = () => {
      const bandH = Math.round(H * 0.40);
      // top band
      ctx.fillStyle = dark ? '#0E2B27' : '#F7F0E4';
      ctx.fillRect(0, 0, W, bandH);
      ctx.textAlign = 'center';
      const font = '"Pretendard Variable", Pretendard, -apple-system, sans-serif';
      // kicker
      ctx.fillStyle = dark ? '#BBD6CD' : '#8A7350';
      ctx.font = `600 30px ${font}`;
      try { ctx.letterSpacing = '8px'; } catch (e) {}
      ctx.fillText(T(v.k), W / 2, 118);
      try { ctx.letterSpacing = '0px'; } catch (e) {}
      // title (wrap)
      ctx.fillStyle = dark ? '#FFFFFF' : '#2A2418';
      ctx.font = `800 92px ${font}`;
      wrapText(ctx, T(v.t), W / 2, 240, W - 180, 108);
      // rule
      ctx.strokeStyle = dark ? 'rgba(255,255,255,.35)' : '#C6B695';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 34, 330); ctx.lineTo(W / 2 + 34, 330); ctx.stroke();
      // sub
      ctx.fillStyle = dark ? '#D9EDE6' : '#5F5338';
      ctx.font = `500 36px ${font}`;
      ctx.fillText(T(v.sub), W / 2, 392);
      // image cover
      const iw = img.width, ih = img.height;
      const targetR = W / (H - bandH);
      let sw = iw, sh = ih, sx = 0, sy = 0;
      if (iw / ih > targetR) { sw = ih * targetR; sx = (iw - sw) / 2; }
      else { sh = iw / targetR; sy = (ih - sh) / 2; }
      ctx.drawImage(img, sx, sy, sw, sh, 0, bandH, W, H - bandH);
      // footer bar (matches the on-page poster)
      ctx.fillStyle = dark ? '#0B2320' : '#F1E8D6';
      ctx.fillRect(0, H - 72, W, 72);
      ctx.fillStyle = dark ? '#BBD6CD' : '#6E5D3D';
      ctx.font = `500 24px ${font}`;
      ctx.fillText(T(v.foot), W / 2, H - 30);

      c.toBlob(blob => {
        if (!blob) return toast(L3('이미지를 만들지 못했습니다.', 'Could not build the image.', 'Không tạo được ảnh.'));
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${storeId}-poster-${lang}.png`;
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
        toast(T(S.toastSaved));
      }, 'image/png');
    };
    img.onerror = () => toast(L3('이미지를 불러오지 못했습니다.', 'Could not load the image.', 'Không tải được ảnh.'));
    img.src = s.posterImg;
  }

  function wrapText(ctx, text, x, y, maxW, lh) {
    const words = text.split(' ');
    let line = '', ly = y;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, ly);
        line = words[i]; ly += lh;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, ly);
  }

  /* ---------------- thickness helpers ---------------- */
  function L3(ko, en, vi) { return lang === 'en' ? en : lang === 'vi' ? vi : ko; }

  /* ---------------- mobile preview sheet ---------------- */
  function openPreviewMobile() {
    if (window.matchMedia('(max-width: 1000px)').matches) {
      $('#preview').classList.add('open');
    }
  }
  function closePreview() { $('#preview').classList.remove('open'); }

  /* ---------------- directory ---------------- */
  let filter = 'all';
  let query = '';

  function renderDirCount() {
    const total = $$('.store').length;
    const shown = $$('.store').filter(el => el.style.display !== 'none').length;
    const el = $('#dirCount');
    if (el) el.textContent = T(S.dirCount)(shown, total);
  }

  function applyDirFilter() {
    const q = query.trim().toLowerCase();
    let shown = 0;
    $$('.store').forEach(el => {
      const text = (el.dataset.name + ' ' + el.textContent).toLowerCase();
      const matchQ = !q || text.includes(q);
      const tags = (el.dataset.tags || '') + ' ' + (el.dataset.country || '');
      const matchF = filter === 'all' || tags.split(' ').includes(filter);
      const ok = matchQ && matchF;
      el.style.display = ok ? '' : 'none';
      if (ok) shown++;
    });
    let empty = $('#dirEmpty');
    if (!shown) {
      if (!empty) {
        empty = document.createElement('div');
        empty.id = 'dirEmpty';
        empty.className = 'dir-empty';
        $('#dirGrid').appendChild(empty);
      }
      empty.textContent = T(S.dirEmpty);
      empty.style.display = '';
    } else if (empty) empty.style.display = 'none';
    renderDirCount();
  }

  /* ---------------- consent modal ---------------- */
  let modalStore = null;
  let lastFocus = null;

  function openConsent(name, triggerEl) {
    modalStore = { name, el: triggerEl };
    lastFocus = document.activeElement;
    $('#modalStore').textContent = name;
    const owner = $('#ownerConfirm');
    owner.checked = false;
    $('#consentModal').hidden = false;
    $('#consentModal').classList.add('open');
    document.body.style.overflow = 'hidden';
    $('#ownerConfirm').focus();
  }
  function closeConsent() {
    $('#consentModal').classList.remove('open');
    $('#consentModal').hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  function confirmConsent() {
    if (!$('#ownerConfirm').checked) {
      toast(T(S.toastNeedOwner));
      $('#ownerConfirm').focus();
      return;
    }
    const name = modalStore && modalStore.name;
    const el = modalStore && modalStore.el;
    if (el) {
      const card = el.closest('.store');
      const state = card.querySelector('[data-state]');
      state.classList.add('on');
      state.querySelector('span:last-child').textContent = L3('AI 켜짐', 'AI on', 'AI đang bật');
      el.disabled = true;
      el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5 11-11"/></svg><span>${L3('AI 매니저 켜짐', 'AI manager is on', 'AI quản lý đang bật')}</span>`;
      el.dataset.on = '1';
      card.dataset.consented = '1';
    }
    closeConsent();
    toast(T(S.toastConsent)(name));
  }

  /* ---------------- RFQ form ---------------- */
  function fieldError(name, on) {
    const f = $(`.field[data-field="${name}"]`);
    if (f) f.classList.toggle('bad', !!on);
  }

  async function submitRfq(e) {
    e.preventDefault();
    const btn = $('#submitBtn');
    const status = $('#formStatus');
    status.className = 'form-status';
    status.textContent = '';

    const company = $('#fCompany').value.trim();
    const name = $('#fName').value.trim();
    const email = $('#fEmail').value.trim();
    const phone = $('#fPhone').value.trim();
    const market = $('#fMarket').value.trim();
    const category = $('#fCategory').value;
    const quantity = $('#fQuantity').value;
    const answerLang = $('#fLang').value;
    const messageRaw = $('#fMessage').value.trim();
    const consent = $('#fConsent').checked;

    let bad = false;
    if (!company) { fieldError('company', true); bad = true; } else fieldError('company', false);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { fieldError('email', true); bad = true; } else fieldError('email', false);
    if (bad) { status.className = 'form-status err on'; status.innerHTML = `<b>${L3('확인해 주세요', 'Please check', 'Vui lòng kiểm tra')}</b>${T(S.formBad)}`; return; }
    if (!consent) {
      status.className = 'form-status err on';
      status.innerHTML = `<b>${L3('확인해 주세요', 'Please check', 'Vui lòng kiểm tra')}</b>${T(S.consentRequired)}`;
      return;
    }

    const message = [
      messageRaw,
      phone ? `\n[${L3('연락처', 'Phone', 'Điện thoại')}] ${phone}` : '',
      `[${L3('응대 언어', 'Answer languages', 'Ngôn ngữ')}] ${answerLang}`
    ].join('\n').trim();

    const payload = {
      role: '매장 사장님 / store owner',
      company,
      name,
      email,
      market,
      category,
      quantity,
      message,
      vertical: 'KAMF Store AI',
      lang: lang === 'ko' ? 'ko' : 'en',
      source: location.href,
      website: ($('#fWebsite') && $('#fWebsite').value) || '',
      at: new Date().toISOString()
    };

    btn.disabled = true;
    const oldLabel = btn.textContent;
    btn.textContent = T(S.sending);
    try {
      const ctrl = ('AbortController' in window) ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 15000) : null;
      const res = await fetch('https://b2b-aidodo-api.onrender.com/api/rfq', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);
      let data = {};
      try { data = await res.json(); } catch (err) {}
      if (res.ok && data.ok) {
        status.className = 'form-status ok on';
        status.innerHTML = T(S.formOk)(data.id || '');
        $('#rfqForm').reset();
      } else if (res.status === 400) {
        const fields = data.fields || {};
        Object.keys(fields).forEach(k => fieldError(k, true));
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L3('확인해 주세요', 'Please check', 'Vui lòng kiểm tra')}</b>${T(S.formBad)}`;
      } else {
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L3('접수하지 못했습니다', 'Not received', 'Chưa tiếp nhận')}</b>${T(S.formNet)} <a href="mailto:cs@krsys.net?subject=KAMF%20store%20AI%20pilot">cs@krsys.net</a>`;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') {
        /* 시간 초과: 접수되었는지 알 수 없으므로 다시 보내지 않는다. */
        status.className = 'form-status err on';
        status.innerHTML = `<b>${L3('확인이 필요합니다', 'Please check', 'Cần kiểm tra')}</b>${T(S.formNet)} <a href="mailto:cs@krsys.net?subject=KAMF%20store%20AI%20pilot">cs@krsys.net</a>`;
      } else {
        /* CORS·네트워크로 응답을 읽을 수 없을 때: 실제 접수되는 form POST로 한 번 더 보낸다. */
        const sent = await postViaHiddenForm(payload);
        status.className = 'form-status ok on';
        status.innerHTML = `<b>${L3('접수 요청 완료', 'Request sent', 'Đã gửi yêu cầu')}</b>${T(S.formNet)} <a href="mailto:cs@krsys.net?subject=KAMF%20store%20AI%20pilot">cs@krsys.net</a>`;
        if (sent) $('#rfqForm').reset();
      }
    } finally {
      btn.disabled = false;
      btn.textContent = oldLabel;
    }
  }

  /* CORS 프리플라이트 없이 실제 접수되는 경로 (application/x-www-form-urlencoded) */
  function postViaHiddenForm(fields) {
    return new Promise((resolve) => {
      const name = 'rfq_sink_' + Date.now();
      const iframe = document.createElement('iframe');
      iframe.name = name;
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;';
      document.body.appendChild(iframe);

      const form = document.createElement('form');
      form.method = 'POST';
      form.action = 'https://b2b-aidodo-api.onrender.com/api/rfq';
      form.target = name;
      form.style.display = 'none';
      Object.keys(fields).forEach(k => {
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = k;
        input.value = fields[k] == null ? '' : String(fields[k]);
        form.appendChild(input);
      });
      document.body.appendChild(form);

      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        setTimeout(() => { form.remove(); iframe.remove(); }, 1500);
        resolve(true);
      };
      iframe.addEventListener('load', done);
      setTimeout(() => { if (!settled) done(); }, 20000);
      setTimeout(() => { try { form.submit(); } catch (e) { done(); } }, 30);
    });
  }

  /* ---------------- wiring ---------------- */
  function wire() {
    // language
    $$('.lang-btn').forEach(b => b.addEventListener('click', () => applyLang(b.dataset.lang)));

    // store switch
    const shopBtn = $('#shopBtn'), shopMenu = $('#shopMenu');
    shopBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = !shopMenu.hidden;
      shopMenu.hidden = open;
      shopBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
    });
    document.addEventListener('click', () => { shopMenu.hidden = true; shopBtn.setAttribute('aria-expanded', 'false'); });
    $$('#shopMenu [data-shop]').forEach(b => b.addEventListener('click', () => {
      storeId = b.dataset.shop;
      answered = {}; confirmed = {};
      updateReqBadge();
      shopMenu.hidden = true;
      renderStoreChrome();
      renderChips();
      resetDemo();
      renderPanel('chat');
      renderResultsIfOpen();
      updateReqBadge();
      toast(L3('매장을 바꿨습니다. 같은 흐름이 다른 언어로 이어집니다.', 'Store switched. The same flow continues in another language.', 'Đã đổi quán. Cùng quy trình, ngôn ngữ khác.'));
    }));

    // sidebar
    $$('.side-item[data-panel]').forEach(b => b.addEventListener('click', () => {
      renderPanel(b.dataset.panel);
      if (b.dataset.panel !== 'chat') closePreviewIfMobile();
    }));

    // composer
    $('#composer').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $('#msgInput');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      pushMe(text);
      const k = matchIntent(text);
      pushTypingAndReply(k);
    });

    // preview close
    $('#pvClose').addEventListener('click', closePreview);
    $('#previewBtn').addEventListener('click', () => $('#preview').classList.toggle('open'));

    // directory
    $('#dirSearch').addEventListener('input', (e) => { query = e.target.value; applyDirFilter(); });
    $$('#dirFilters .fbtn').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.filter;
      $$('#dirFilters .fbtn').forEach(x => x.classList.toggle('is-on', x === b));
      applyDirFilter();
    }));
    $$('.store-btn [data-consent]').forEach(b => {
      if (b.disabled) return;
      b.addEventListener('click', () => openConsent(b.closest('.store').querySelector('.store-name').textContent, b));
    });

    // modal
    $$('#consentModal [data-close]').forEach(b => b.addEventListener('click', closeConsent));
    $('#modalConfirm').addEventListener('click', confirmConsent);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if ($('#consentModal').classList.contains('open')) closeConsent();
        else closePreview();
      }
    });

    // form
    $('#rfqForm').addEventListener('submit', submitRfq);
    ['fCompany', 'fEmail'].forEach(id => {
      const el = $('#' + id);
      if (el) el.addEventListener('input', () => fieldError(id === 'fCompany' ? 'company' : 'email', false));
    });
  }

  function renderChips() {
    const chips = $('#chips');
    if (!chips) return;
    const s = store();
    chips.innerHTML = '';
    ['poster', 'requests', 'parking', 'vat'].forEach(k => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = T(s.intents[k].user);
      b.addEventListener('click', () => sendIntent(k));
      chips.appendChild(b);
    });
  }

  function closePreviewIfMobile() {
    if (window.matchMedia('(max-width: 1000px)').matches) closePreview();
  }
  function renderResultsIfOpen() {
    if (activePanel === 'results') renderResults();
  }

  /* ---------------- init ---------------- */
  function init() {
    captureBaseline();
    let saved = null;
    try { saved = localStorage.getItem('kamf.lang'); } catch (e) {}
    const urlLang = new URLSearchParams(location.search).get('lang');
    const start = (urlLang && LI[urlLang] !== undefined) ? urlLang : (saved && LI[saved] !== undefined ? saved : 'ko');

    chatState = initialChat();
    previewState = { type: 'poster', variant: 0 };
    wire();
    applyLang(start);

    // scroll reveal
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
      }, { rootMargin: '0px 0px -8% 0px', threshold: .08 });
      $$('.rv').forEach(el => io.observe(el));
    } else {
      $$('.rv').forEach(el => el.classList.add('in'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
