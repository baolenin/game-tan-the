// ============================================================
// DỮ LIỆU THẾ GIỚI, ĐỊA ĐIỂM, ĐƯỜNG NỐI, THÂN PHẬN & MỐC NGÀY
// ============================================================

    const TIER_META = {
      gray:    { label: "Bậc Xám (Khởi đầu)",      riskVal: 1 },
      blue:    { label: "Bậc Xanh Lam (Thường)",   riskVal: 1 },
      orange:  { label: "Bậc Cam (Trung bình)",    riskVal: 2 },
      red:     { label: "Bậc Đỏ (Khó)",            riskVal: 3 },
      purple:  { label: "Bậc Tím (Nguy hiểm)",     riskVal: 3 },
      transit: { label: "Bậc Xanh Lục (Liên vùng)", riskVal: 2 }
    };

    const DIFFICULTY_CONFIGS = {
      easy: {
        label: "Dễ",
        enemyPowerFlat: -1,
        enemyPowerMult: 0.94,
        moveEventChance: 0.50,
        moveEventRiskStep: 0.08,
        clearThreatChance: 0.44,
        clearThreatRiskStep: 0.10,
        lootAmbushDay: 0.22,
        lootAmbushNight: 0.34,
        eventWeights: { zombie: 0.62, bandit: 0.14, recruit: 0.14, intel: 0.10 },
        dmgTakenMult: 0.85,
        staminaCostMult: 0.95,
        restStaminaGain: 16,
        sleepStaminaGain: 62
      },
      normal: {
        label: "Vừa phải",
        enemyPowerFlat: 1,
        enemyPowerMult: 1.03,
        moveEventChance: 0.64,
        moveEventRiskStep: 0.10,
        clearThreatChance: 0.58,
        clearThreatRiskStep: 0.12,
        lootAmbushDay: 0.34,
        lootAmbushNight: 0.46,
        eventWeights: { zombie: 0.68, bandit: 0.18, recruit: 0.08, intel: 0.06 },
        dmgTakenMult: 1.15,
        staminaCostMult: 1.05,
        restStaminaGain: 14,
        sleepStaminaGain: 56
      },
      hard: {
        label: "Khắc nghiệt",
        enemyPowerFlat: 3,
        enemyPowerMult: 1.14,
        moveEventChance: 0.76,
        moveEventRiskStep: 0.12,
        clearThreatChance: 0.70,
        clearThreatRiskStep: 0.14,
        lootAmbushDay: 0.44,
        lootAmbushNight: 0.56,
        eventWeights: { zombie: 0.70, bandit: 0.20, recruit: 0.05, intel: 0.05 },
        dmgTakenMult: 1.35,
        staminaCostMult: 1.18,
        restStaminaGain: 11,
        sleepStaminaGain: 46
      }
    };

    const SCENARIOS = [
      {
        id: "cc_sv",
        locationId: "start_cc",
        locationName: "Chung Cư Cũ Hẻm Lớn",
        role: "Sinh viên",
        stats: { hp: 90, maxHp: 90, stamina: 100, maxStamina: 100, hunger: 80, thirst: 80, atk: 12, spd: 18 },
        pro: "Ưu điểm: Nhanh nhẹn, luồn lách hành lang và hẻm tốt (+2 Tốc độ khi bỏ trốn).",
        con: "Nhược điểm: Sức đánh cận chiến yếu, dễ gặp bất lợi nếu đối đầu trực diện.",
        stages: [
          {
            label: "Chặng 1/2 • Hành lang Tầng 5 Chung Cư",
            text: "06:30 sáng, tiếng la hét vang dội khắp khu chung cư. Thang máy đã ngắt điện, ngoài hành lang tầng 5 một người hàng xóm mắt trắng dã đang gào thét lao tới trước lối vào cầu thang thoát hiểm.",
            danger: 14,
            fightLabel: "ĐÁNH MỞ LỐI CẦU THANG",
            runLabel: "LÁCH QUA LAN CAN THANG BỘ",
            winText: "Bạn dùng ghế inox ngoài hành lang quật ngã kẻ nhiễm bệnh rồi đẩy cửa bước vào cầu thang thoát hiểm.",
            escapeText: "Nhờ thân hình gọn nhẹ, bạn lách qua khe cửa chống cháy và phóng xuống cầu thang bộ (-6 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Sảnh Tầng Trệt & Hầm Xe",
            text: "Xuống tới tầng trệt, cửa chính chung cư bị đám đông giẫm đạp làm sập một nửa, hai xác sống đang lảng vảng gần chốt bảo vệ chặn đường ra hẻm lớn.",
            danger: 15,
            fightLabel: "ĐÁNH THẲNG QUA SẢNH CHÍNH",
            runLabel: "VÒNG QUA LỐI HẦM ĐỂ XE",
            winText: "Bạn vớ thanh sắt chắn cổng đánh gục kẻ đi đầu và thoát ra đầu hẻm thành công.",
            escapeText: "Bạn men theo dốc hầm để xe, luồn qua các hàng xe máy và vọt ra mặt đường (-7 Thể lực)."
          }
        ]
      },
      {
        id: "cc_cn",
        locationId: "start_cc",
        locationName: "Chung Cư Cũ Hẻm Lớn",
        role: "Công nhân",
        stats: { hp: 115, maxHp: 115, stamina: 110, maxStamina: 110, hunger: 85, thirst: 80, atk: 20, spd: 12 },
        pro: "Ưu điểm: Thể lực dồi dào, quen cầm vật nặng (+3 Sức đánh cận chiến).",
        con: "Nhược điểm: Tốc độ xoay xở chậm, khó thoát thân nếu bị bao vây.",
        stages: [
          {
            label: "Chặng 1/2 • Cầu Thang Bộ Tầng 4 Chung Cư",
            text: "Vừa chuẩn bị đi làm ca sáng thì chung cư náo loạn. Cửa thang máy kẹt cứng, tại chiếu nghỉ tầng 4 một gã thanh niên nhiễm bệnh lao thẳng về phía bạn. Trong tay bạn đang cầm sẵn chiếc tuýp sắt sửa xe.",
            danger: 15,
            fightLabel: "VUNG TUÝP SẮT ĐÁNH GỤC",
            runLabel: "ĐẨY ĐỒ CHẮN LỐI RÚT XUỐNG",
            winText: "Một cú vung tuýp sắt chuẩn xác hạ gục mục tiêu tại chiếu nghỉ. Bạn tiếp tục lao xuống tầng trệt.",
            escapeText: "Bạn kéo chiếc xe đạp cũ chắn ngang cầu thang rồi chạy xuống dưới (-7 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Cổng Sắt Tầng Trệt Chung Cư",
            text: "Tới sảnh tầng trệt, cổng sắt kéo bị khóa hờ bên ngoài trong khi tiếng gầm gừ đang dồn xuống từ các tầng trên.",
            danger: 16,
            fightLabel: "DÙNG SỨC BẨY BUNG CỔNG SẮT",
            runLabel: "CHUI QUA CỬA PHỤ PHÒNG BẢO VỆ",
            winText: "Bạn dùng tuýp sắt bẩy bung chốt cổng kéo và thoát ra ngoài hẻm lớn an toàn.",
            escapeText: "Bạn đập vỡ kính cửa sổ phòng bảo vệ và trèo ra ngoài kịp lúc (-8 Thể lực)."
          }
        ]
      },
      {
        id: "cty_nv",
        locationId: "start_cty",
        locationName: "Cao Ốc Văn Phòng",
        role: "Nhân viên",
        stats: { hp: 95, maxHp: 95, stamina: 95, maxStamina: 95, hunger: 85, thirst: 85, atk: 14, spd: 15 },
        pro: "Ưu điểm: Biết tận dụng thiết bị văn phòng để mở khóa và đánh lạc hướng.",
        con: "Nhược điểm: Thể chất trung bình, dễ kiệt sức khi giao tranh liên tục.",
        stages: [
          {
            label: "Chặng 1/2 • Văn Phòng Tầng 8",
            text: "Tầng 8 cao ốc văn phòng mất điện đột ngột. Qua vách kính mờ, đồng nghiệp cùng phòng đang gầm gừ lao tới chặn lối vào thang bộ thoát hiểm.",
            danger: 14,
            fightLabel: "DÙNG BÌNH CHỮA CHÁY MỞ ĐƯỜNG",
            runLabel: "BẤM CHUÔNG BÁO CHÁY LẺN ĐI",
            winText: "Bạn xịt bình chữa cháy mini thẳng vào mặt kẻ tấn công rồi lao vào thang thoát hiểm.",
            escapeText: "Tiếng chuông báo cháy kéo sự chú ý sang hướng khác, bạn lẻn xuống thang bộ (-6 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Sảnh Lễ Tân Tầng 1",
            text: "Chạy bộ 8 tầng lầu xuống tới sảnh chính, cửa kính tự động đã tắt nguồn và một bảo vệ nhiễm bệnh đang đứng ngay quầy lễ tân.",
            danger: 15,
            fightLabel: "ĐẬP VỠ CỬA KÍNH THOÁT RA",
            runLabel: "LẺN QUA CỬA KỸ THUẬT BÃI XE",
            winText: "Bạn dùng trụ phân cách inox đập vỡ tấm kính cường lực và thoát ra vỉa hè.",
            escapeText: "Bạn quẹt thẻ nhân viên mở cửa ngách dẫn thẳng ra đường lớn (-7 Thể lực)."
          }
        ]
      },
      {
        id: "cty_gd",
        locationId: "start_cty",
        locationName: "Cao Ốc Văn Phòng",
        role: "Giám đốc",
        stats: { hp: 90, maxHp: 90, stamina: 85, maxStamina: 85, hunger: 95, thirst: 90, atk: 13, spd: 13 },
        pro: "Ưu điểm: Giữ bình tĩnh tốt, khởi đầu có sẵn Bộ sơ cứu & Đồ hộp cao cấp trong phòng riêng.",
        con: "Nhược điểm: Thể lực thấp (85), không quen vận động cường độ cao.",
        stages: [
          {
            label: "Chặng 1/2 • Phòng Giám Đốc Tầng 10",
            text: "Qua camera an ninh, bạn thấy sảnh công ty đã thất thủ. Trước cửa phòng riêng, thư ký trực tầng đã biến đổi và đang đập cửa kính dữ dội.",
            danger: 14,
            fightLabel: "ĐÁNH GỤC KẺ XÔNG VÀO",
            runLabel: "MỞ CỬA THANG VIP BÍ MẬT",
            winText: "Bạn dùng chặn giấy kim loại nặng đánh gục mục tiêu và tiến vào lối thang thoát hiểm.",
            escapeText: "Bạn dùng thẻ từ mở cửa thoát hiểm nội bộ và xuống tầng dưới êm thấm (-6 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Hầm Xe Riêng Tầng B1",
            text: "Xuống tới tầng hầm B1, lối lên dốc chính bị xe đâm chắn ngang, chỉ còn khe hẹp cạnh trạm trực bảo vệ đang có tiếng động lạ.",
            danger: 15,
            fightLabel: "DỌN VẬT CẢN MỞ LỐI LÊN DỐC",
            runLabel: "CHẠY NHANH QUA CỬA THOÁT HIỂM BỘ",
            winText: "Bạn húc đổ rào chắn nhựa và thoát lên mặt đường thành công.",
            escapeText: "Bạn nín thở lách qua trạm trực và leo cầu thang bộ thoát lên vỉa hè (-7 Thể lực)."
          }
        ]
      },
      {
        id: "tttm_ql",
        locationId: "start_tttm",
        locationName: "Trung Tâm Thương Mại",
        role: "Quản lý",
        stats: { hp: 95, maxHp: 95, stamina: 95, maxStamina: 95, hunger: 90, thirst: 85, atk: 14, spd: 16 },
        pro: "Ưu điểm: Thông thuộc lối kho hậu cần và giữ tâm lý vững vàng giữa đám đông hỗn loạn.",
        con: "Nhược điểm: Không chuyên cận chiến, khu vực xuất phát có mật độ quái rất cao.",
        stages: [
          {
            label: "Chặng 1/2 • Sảnh Ăn Uống Tầng 3 TTTM",
            text: "Tiếng la hét bùng lên từ khu ẩm thực tầng 3. Thang cuốn ngừng hoạt động, hàng trăm người giẫm đạp lên nhau khi nhóm xác sống tràn lên từ sảnh trung tâm.",
            danger: 16,
            fightLabel: "ĐẨY XE ĐẨY HÀNG MỞ ĐƯỜNG",
            runLabel: "LÁCH VÀO HÀNH LANG NHÂN VIÊN",
            winText: "Bạn húc xe đẩy hàng inox hất văng kẻ lao tới rồi mở cửa vào hành lang nội bộ.",
            escapeText: "Thông thuộc sơ đồ tầng, bạn luồn nhanh qua cửa nhân viên sau quầy thu ngân (-7 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Kho Hậu Cần & Cửa Xuất Hàng Tầng 1",
            text: "Theo thang bộ hậu cần xuống tới kho tầng 1, cửa cuốn khu bốc dỡ hàng chỉ hé mở một nửa, bên ngoài hai xác sống đang tiến lại gần.",
            danger: 17,
            fightLabel: "CẦM THANH KHÓA CỬA ĐÁNH TRẢ",
            runLabel: "CHUI NHANH QUA KHE CỬA CUỐN",
            winText: "Bạn vung thanh sắt khóa cửa cuốn quật ngã kẻ đi đầu và thoát ra mặt đường sau.",
            escapeText: "Bạn lăn người qua khe cửa cuốn và chạy thoát ra phố an toàn (-8 Thể lực)."
          }
        ]
      },
      {
        id: "bv_bs",
        locationId: "start_bv",
        locationName: "Bệnh Viện Đa Khoa",
        role: "Bác sĩ",
        stats: { hp: 90, maxHp: 90, stamina: 88, maxStamina: 88, hunger: 85, thirst: 85, atk: 12, spd: 14 },
        pro: "Ưu điểm: Sơ cứu hiệu quả (+6 Máu mỗi khi dùng thuốc), nhận biết sớm ca biến dị.",
        con: "Nhược điểm: Thể lực thấp, khu vực bệnh viện là tâm điểm bùng phát dịch.",
        stages: [
          {
            label: "Chặng 1/2 • Khoa Cấp Cứu Tầng 2",
            text: "Ca cấp cứu lúc rạng sáng đột ngột bật dậy cắn xé kíp trực. Cả hành lang tầng 2 ngập trong tiếng còi báo động đỏ và mùi máu tanh.",
            danger: 15,
            fightLabel: "DÙNG GIÁ TREO DỊCH TRUYỀN GHÌM ĐỊCH",
            runLabel: "CHỐT CỬA KÍNH RÚT XUỐNG TẦNG 1",
            winText: "Bạn dùng giá inox treo dịch truyền ghìm chặt mục tiêu vào tường rồi chạy xuống thang bộ.",
            escapeText: "Bạn sập chốt cửa ngăn khu điều trị và rút nhanh theo lối thang thoát hiểm (-7 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Hành Lang Nhà Thuốc & Cổng Phụ",
            text: "Xuống tới tầng trệt, sảnh khám bệnh đã hỗn loạn hoàn toàn. Chỉ còn lối đi ngang qua quầy phát thuốc dẫn ra cổng phụ phía sau.",
            danger: 16,
            fightLabel: "PHÁ KHÓA CỬA LƯỚI CỔNG PHỤ",
            runLabel: "LÁCH QUA KHO DƯỢC RA SÂN SAU",
            winText: "Bạn dùng bình cứu hỏa đập gãy ổ khóa cổng phụ và thoát ra ngoài đường.",
            escapeText: "Bạn vòng qua dãy kệ thuốc và thoát ra cổng sau bệnh viện êm thấm (-7 Thể lực)."
          }
        ]
      },
      {
        id: "bv_yt",
        locationId: "start_bv",
        locationName: "Bệnh Viện Đa Khoa",
        role: "Y tá",
        stats: { hp: 92, maxHp: 92, stamina: 95, maxStamina: 95, hunger: 85, thirst: 85, atk: 12, spd: 17 },
        pro: "Ưu điểm: Phản xạ nhanh, sơ cứu vết thương tốt (+6 Máu dùng thuốc), mang sẵn băng gạc y tế.",
        con: "Nhược điểm: Sức đánh cận chiến yếu, khó đối đầu trực diện.",
        stages: [
          {
            label: "Chặng 1/2 • Hành Lang Nội Trú Tầng 3",
            text: "Đang đẩy xe thuốc qua hành lang tầng 3 thì hai bệnh nhân bất ngờ lao tới với đôi mắt đục ngầu, chặn ngang lối xuống cầu thang chính.",
            danger: 15,
            fightLabel: "ĐẨY XE THUỐC INOX TÔNG THẲNG",
            runLabel: "VÒNG QUA BUỒNG TRỰC RA THANG BỘ",
            winText: "Bạn húc mạnh xe thuốc inox làm đối phương ngã nhào rồi lao xuống cầu thang.",
            escapeText: "Bạn lách qua phòng trực y tá và thoát xuống tầng trệt bằng thang bộ (-6 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Sảnh Chờ Cấp Cứu Tầng 1",
            text: "Tại sảnh tầng 1, cửa kính tự động đã vỡ nát, một y bác sĩ nhiễm bệnh đang đứng chắn ngay lối ra bãi xe cứu thương.",
            danger: 15,
            fightLabel: "DÙNG BÌNH CỒN ĐẬP CHOÁNG ĐỊCH",
            runLabel: "CHẠY VÒNG QUA BÃI XE CỨU THƯƠNG",
            winText: "Bạn đánh choáng kẻ chặn đường và thoát ra ngoài cổng bệnh viện.",
            escapeText: "Bạn phóng nhanh qua khe giữa hai xe cứu thương và ra tới mặt phố (-7 Thể lực)."
          }
        ]
      },
      {
        id: "cs_cs",
        locationId: "start_cs",
        locationName: "Đồn Cảnh Sát Quận",
        role: "Cảnh sát",
        stats: { hp: 120, maxHp: 120, stamina: 108, maxStamina: 108, hunger: 90, thirst: 85, atk: 21, spd: 16 },
        pro: "Ưu điểm: Kỹ năng khống chế & cận chiến vượt trội, mang sẵn dùi cui cảnh sát.",
        con: "Nhược điểm: Dễ thu hút sự chú ý và tiêu hao thể lực nhanh khi giao chiến liên tục.",
        stages: [
          {
            label: "Chặng 1/1 • Phòng Trực Ban & Sân Trước Đồn",
            text: "Đồn cảnh sát nhận hàng chục cuộc gọi khẩn cấp trước khi một nghi phạm vừa đưa vào bỗng biến dị, tấn công cán bộ trực ban và chặn lối ra sân trước.",
            danger: 16,
            fightLabel: "KHỐNG CHẾ BẰNG DÙI CUI",
            runLabel: "KHÓA CỬA TRỰC BAN RÚT RA SÂN",
            winText: "Với kỹ năng khống chế chuẩn xác, bạn quật ngã mục tiêu bằng dùi cui và thoát ra cổng đồn.",
            escapeText: "Bạn khóa trái cửa phòng trực ban và rút nhanh qua cổng chính ra đường phố (-7 Thể lực)."
          }
        ]
      },
      {
        id: "cs_tu",
        locationId: "start_cs",
        locationName: "Đồn Cảnh Sát Quận",
        role: "Người thường (Tạm giam)",
        stats: { hp: 105, maxHp: 105, stamina: 100, maxStamina: 100, hunger: 75, thirst: 75, atk: 17, spd: 15 },
        pro: "Ưu điểm: Lì đòn, chịu áp lực cực tốt, quen xoay xở trong hoàn cảnh ngặt nghèo.",
        con: "Nhược điểm: Khởi đầu đói và khát (75) và không có vật tư dự phòng.",
        stages: [
          {
            label: "Chặng 1/2 • Khu Buồng Tạm Giam",
            text: "Bạn đang bị tạm giam trong buồng khóa ở Đồn Cảnh Sát thì bên ngoài vang lên tiếng súng và tiếng gào thét. Cánh cửa sắt buồng giam bị bật tung sau một cú va đập mạnh, trước mặt là một cảnh sát đã hóa xác sống.",
            danger: 15,
            fightLabel: "DÙNG KHUNG CỬA SẮT ĐÁNH GỤC",
            runLabel: "LÁCH QUA GẦM BÀN TRỰC BAN",
            winText: "Bạn lợi dụng khung cửa sắt kẹp chặt tay đối phương rồi tung cú đá hạ gục, thoát khỏi khu tạm giam.",
            escapeText: "Bạn cúi thấp người lách qua bàn trực ban và chạy thẳng ra hành lang sau (-7 Thể lực)."
          },
          {
            label: "Chặng 2/2 • Cổng Sau Khu Hành Chính",
            text: "Ra tới sân sau đồn cảnh sát, cổng sắt phụ đang khép hờ và một xác sống mặc đồng phục đang tiến tới gần.",
            danger: 16,
            fightLabel: "HÚC VĂNG ĐỊCH MỞ CỔNG SAU",
            runLabel: "TRÈO QUA TƯỜNG RÀO SÂN SAU",
            winText: "Bạn lao vai húc ngã mục tiêu, kéo bung cổng sắt và thoát ra đường lớn.",
            escapeText: "Bạn bám vào bốt điện trèo vọt qua tường rào đồn cảnh sát an toàn (-7 Thể lực)."
          }
        ]
      }
    ];

    const NODES = [
      // === MAP 1 ===
      {
        id: "start_cc", map: 1, name: "Chung Cư", full: "Chung Cư Cũ Hẻm Lớn", tier: "gray", loot: 4,
        floors: [
          { id: "r1", label: "Sảnh & Hầm để xe", loot: 1, supply: "Nước đóng chai, mảnh vải" },
          { id: "r2", label: "Hành lang & Căn hộ dân", loot: 2, supply: "Bánh mì, áo dài tay" },
          { id: "r3", label: "Phòng trực bảo vệ & Kỹ thuật", loot: 1, supply: "Mảnh sắt dẹp vụn, cuộn băng keo" }
        ],
        x: 18, y: 18
      },
      {
        id: "start_cty", map: 1, name: "Văn Phòng", full: "Cao Ốc Văn Phòng", tier: "gray", loot: 5,
        floors: [
          { id: "r1", label: "Sảnh lễ tân & Quầy nước", loot: 1, supply: "Nước đóng chai, nước tăng lực" },
          { id: "r2", label: "Khu làm việc chung", loot: 2, supply: "Bánh mì, mảnh vải" },
          { id: "r3", label: "Phòng họp & Phòng Giám đốc", loot: 1, supply: "Bộ sơ cứu chuẩn, đồ hộp thịt" },
          { id: "r4", label: "Kho thiết bị IT & Tạp vụ", loot: 1, supply: "Mảnh sắt dẹp vụn, cuộn băng keo" }
        ],
        x: 44, y: 27
      },
      {
        id: "start_cs", map: 1, name: "Đồn CS", full: "Đồn Cảnh Sát Quận", tier: "gray", loot: 4,
        floors: [
          { id: "r1", label: "Khu trực ban tiếp dân", loot: 1, supply: "Băng gạc y tế, nước đóng chai" },
          { id: "r2", label: "Phòng hồ sơ & Nghiệp vụ", loot: 1, supply: "mảnh vải" },
          { id: "r3", label: "Kho trang bị & Tạm giữ", loot: 2, supply: "Dùi cui cảnh sát, mảnh sắt, băng keo" }
        ],
        x: 20, y: 82
      },

      {
        id: "mini_1", map: 1, name: "Mini Ngõ 12", full: "Cửa Hàng Tiện Lợi Ngõ 12", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu kệ hàng & Quầy thu ngân", loot: 2, supply: "Nước đóng chai, bánh mì" },
          { id: "r2", label: "Kho hàng nhỏ phía sau", loot: 1, supply: "Mảnh vải" }
        ],
        x: 16, y: 34
      },
      {
        id: "mini_2", map: 1, name: "Mini Cầu", full: "Mini Mart Chân Cầu", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu trưng bày thực phẩm", loot: 2, supply: "Đồ hộp, nước đóng chai" },
          { id: "r2", label: "Phòng kho & Tủ đông", loot: 1, supply: "Giày chạy bộ, bánh mì" }
        ],
        x: 60, y: 76
      },
      {
        id: "mini_3", map: 1, name: "Tạp Hóa Dân", full: "Tạp Hóa Khu Dân Cư", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Sạp hàng mặt tiền", loot: 2, supply: "nước đóng chai" },
          { id: "r2", label: "Gác xép chứa đồ", loot: 1, supply: "Mảnh vải, mảnh sắt dẹp vụn" }
        ],
        x: 48, y: 38
      },
      {
        id: "mini_4", map: 1, name: "24H Đại Lộ", full: "Cửa Hàng 24H Đại Lộ", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Quầy tiện lợi & Bàn ăn nhanh", loot: 2, supply: "Đồ hộp, nước đóng chai" },
          { id: "r2", label: "Phòng nhân viên & Kho", loot: 1, supply: "Dao sinh tồn, cuộn băng keo" }
        ],
        x: 34, y: 46
      },
      {
        id: "mini_5", map: 1, name: "Mini BV", full: "Mini Mart Cổng Bệnh Viện", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu quầy nước & Đồ ăn nhẹ", loot: 2, supply: "Nước đóng chai, đồ hộp" },
          { id: "r2", label: "Kho vật tư y tế nhỏ", loot: 1, supply: "Băng gạc, mảnh vải" }
        ],
        x: 72, y: 30
      },
      {
        id: "mini_6", map: 1, name: "Mini Ga Tàu", full: "Cửa Hàng Tiện Lợi Ga Tàu", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu bán hàng sảnh ga", loot: 2, supply: "Đồ hộp, nước tăng lực" },
          { id: "r2", label: "Kho hành lý ký gửi", loot: 1, supply: "Giày chạy bộ, cuộn băng keo" }
        ],
        x: 74, y: 56
      },
      {
        id: "mini_7", map: 1, name: "Tạp Hóa Phố", full: "Tạp Hóa Cuối Phố", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Gian hàng tạp hóa", loot: 2, supply: "Bánh mì, nước đóng chai" },
          { id: "r2", label: "Nhà kho sau bếp", loot: 1, supply: "Mảnh vải, mảnh sắt dẹp vụn" }
        ],
        x: 44, y: 85
      },
      {
        id: "med_1", map: 1, name: "Thuốc Gia Đình", full: "Quầy Thuốc Gia Đình", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Quầy bán thuốc mặt tiền", loot: 2, supply: "Băng gạc, nước đóng chai" },
          { id: "r2", label: "Phòng trực & Tủ dự trữ", loot: 1, supply: "Mảnh vải, băng gạc" }
        ],
        x: 28, y: 23
      },
      {
        id: "med_5", map: 1, name: "Thuốc Chung Cư", full: "Quầy Thuốc Khu Chung Cư", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu quầy dược phẩm", loot: 2, supply: "Băng gạc, nước tăng lực" },
          { id: "r2", label: "Kho thùng carton phía sau", loot: 1, supply: "Nước đóng chai, mảnh vải" }
        ],
        x: 64, y: 19
      },

      {
        id: "sup_1", map: 1, name: "Siêu Thị Bắc", full: "Đại Siêu Thị Phía Bắc", tier: "orange", loot: 4,
        floors: [
          { id: "r1", label: "Quầy thực phẩm & Đồ uống", loot: 2, supply: "Đồ hộp, nước đóng chai, bánh mì" },
          { id: "r2", label: "Khu gia dụng & Đồ mặc", loot: 1, supply: "Balo vải thường, mảnh vải" },
          { id: "r3", label: "Kho hàng phía sau", loot: 1, supply: "Cuộn băng keo, mảnh sắt dẹp vụn" }
        ],
        x: 42, y: 15
      },
      {
        id: "sup_3", map: 1, name: "Siêu Thị Sông", full: "Đại Siêu Thị Ven Sông", tier: "orange", loot: 4,
        floors: [
          { id: "r1", label: "Quầy thực phẩm & Đồ uống", loot: 2, supply: "Đồ hộp, nước đóng chai, băng gạc" },
          { id: "r2", label: "Khu gia dụng & Đồ mặc", loot: 1, supply: "Balo vải thường, áo dài tay" },
          { id: "r3", label: "Kho hàng ven sông", loot: 1, supply: "Mảnh sắt dẹp vụn, cuộn băng keo" }
        ],
        x: 76, y: 84
      },
      {
        id: "med_2", map: 1, name: "Thuốc Ngã Tư", full: "Nhà Thuốc Ngã Tư", tier: "orange", loot: 3,
        floors: [
          { id: "r1", label: "Sảnh quầy thuốc chính", loot: 2, supply: "Bộ sơ cứu chuẩn, băng gạc" },
          { id: "r2", label: "Kho bảo quản dược phẩm", loot: 1, supply: "Nước đóng chai, băng gạc" }
        ],
        x: 28, y: 60
      },
      {
        id: "med_3", map: 1, name: "Dược Chợ Cũ", full: "Quầy Dược Phẩm Chợ Cũ", tier: "orange", loot: 3,
        floors: [
          { id: "r1", label: "Khu quầy thuốc & Vật tư y tế", loot: 2, supply: "Băng gạc, bộ sơ cứu chuẩn" },
          { id: "r2", label: "Phòng kho sau sạp", loot: 1, supply: "Mảnh vải, nước đóng chai" }
        ],
        x: 22, y: 70
      },
      {
        id: "med_4", map: 1, name: "Thuốc Đối BV", full: "Nhà Thuốc Đối Diện BV", tier: "orange", loot: 3,
        floors: [
          { id: "r1", label: "Quầy thuốc cấp cứu nhanh", loot: 2, supply: "Bộ sơ cứu chuẩn, băng gạc" },
          { id: "r2", label: "Phòng trực dược sĩ", loot: 1, supply: "Băng gạc, nước đóng chai" }
        ],
        x: 84, y: 39
      },
      {
        id: "gas_1", map: 1, name: "Trạm Xăng", full: "Trạm Xăng Quốc Lộ", tier: "orange", loot: 3,
        floors: [
          { id: "r1", label: "Cửa hàng tiện lợi trạm xăng", loot: 1, supply: "Nước đóng chai, bánh mì" },
          { id: "r2", label: "Khu trụ bơm & Bồn chứa ngầm", loot: 2, supply: "Mảnh sắt dẹp vụn, tấm nhựa dày, băng keo" }
        ],
        x: 42, y: 71
      },
      {
        id: "hw_1", map: 1, name: "Tiệm Linh Khí", full: "Tiệm Kim Khí & Linh Kiện (Có Bàn Chế Tạo)", tier: "orange", loot: 3, craftStation: true,
        floors: [
          { id: "r1", label: "Quầy trưng bày dụng cụ", loot: 1, supply: "Cuộn dây đồng, mảnh sắt, băng keo" },
          { id: "r2", label: "Phòng kỹ thuật & Tủ linh kiện", loot: 2, supply: "Mạch điện tử (NV), cuộn dây đồng" }
        ],
        x: 16, y: 49
      },

      {
        id: "sup_2", map: 1, name: "Siêu Thị TT", full: "Siêu Thị Tổng Hợp Trung Tâm", tier: "red", loot: 5,
        floors: [
          { id: "r1", label: "Quầy thực phẩm & Đồ uống", loot: 2, supply: "Đồ hộp thịt, nước đóng chai, bộ sơ cứu" },
          { id: "r2", label: "Khu gia dụng & Đồ mặc", loot: 2, supply: "Balo vải thường, áo khoác da" },
          { id: "r3", label: "Kho hàng phía sau", loot: 1, supply: "Xà beng, mảnh sắt dẹp vụn" }
        ],
        x: 50, y: 58
      },
      {
        id: "start_tttm", map: 1, name: "TTTM", full: "Trung Tâm Thương Mại", tier: "red", loot: 5,
        floors: [
          { id: "r1", label: "Sảnh chính & Cửa hàng thời trang", loot: 2, supply: "Balo vải thường, giày chạy bộ" },
          { id: "r2", label: "Khu ẩm thực tầng trên", loot: 2, supply: "Đồ hộp thịt, nước tăng lực, bánh mì" },
          { id: "r3", label: "Kho hậu cần & Bốc dỡ hàng", loot: 1, supply: "Áo khoác da, dùi cui, cuộn băng keo" }
        ],
        x: 62, y: 45
      },
      {
        id: "start_bv", map: 1, name: "Bệnh Viện", full: "Bệnh Viện Đa Khoa", tier: "red", loot: 5,
        floors: [
          { id: "r1", label: "Sảnh cấp cứu", loot: 2, supply: "Băng gạc y tế, nước đóng chai" },
          { id: "r2", label: "Quầy phát thuốc & Kho dược", loot: 2, supply: "Bộ sơ cứu chuẩn, băng gạc y tế" },
          { id: "r3", label: "Khu phòng bệnh nội trú", loot: 1, supply: "Áo bảo hộ, đồ hộp, mảnh vải" }
        ],
        x: 82, y: 20
      },

      {
        id: "radio_1", map: 1, name: "Trạm Sóng", full: "Trạm Phát Sóng Viễn Thông", tier: "purple", loot: 3,
        floors: [
          { id: "r1", label: "Trạm gác cổng & Sân ăng-ten", loot: 1, supply: "Mảnh sắt dẹp vụn, cuộn dây đồng" },
          { id: "r2", label: "Phòng điều khiển phát sóng", loot: 2, supply: "Xà beng thép, trang bị sử thi" }
        ],
        x: 84, y: 65
      },
      {
        id: "highway_1", map: 1, name: "Đường Cao Tốc", full: "Đường Cao Tốc Liên Vùng (Cửa 1)", tier: "transit", loot: 3,
        floors: [
          { id: "r1", label: "Trạm thu phí bỏ hoang", loot: 2, supply: "Nước đóng chai, đồ hộp" },
          { id: "r2", label: "Bãi xe cứu hộ ven đường", loot: 1, supply: "Mảnh sắt dẹp vụn, cuộn băng keo" }
        ],
        x: 85, y: 74
      },

      // === MAP 2 ===
      {
        id: "ind_highway", map: 2, name: "Đường Cao Tốc", full: "Đường Cao Tốc Liên Vùng (Cửa 2)", tier: "transit", loot: 3,
        floors: [
          { id: "r1", label: "Chốt kiểm soát đầu tuyến", loot: 2, supply: "Nước đóng chai, đồ hộp" },
          { id: "r2", label: "Trạm nghỉ chân tài xế", loot: 1, supply: "băng gạc" }
        ],
        x: 18, y: 18
      },
      {
        id: "ind_dorm", map: 2, name: "Ký Túc Xá CN", full: "Khu Ký Túc Xá Công Nhân", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu phòng ở tập thể", loot: 2, supply: "Mảnh vải" },
          { id: "r2", label: "Nhà giặt & Sân phơi", loot: 1, supply: "Nước đóng chai, mảnh vải" }
        ],
        x: 72, y: 19
      },
      {
        id: "ind_canteen", map: 2, name: "Căng Tin KCN", full: "Căng Tin Tập Thể Khu Công Nghiệp", tier: "blue", loot: 3,
        floors: [
          { id: "r1", label: "Khu bàn ăn & Quầy chia cơm", loot: 2, supply: "Đồ hộp thịt, nước đóng chai" },
          { id: "r2", label: "Bếp công nghiệp & Kho khô", loot: 1, supply: "Bánh mì" }
        ],
        x: 48, y: 24
      },
      {
        id: "ind_med_gate", map: 2, name: "Thuốc Cổng KCN", full: "Quầy Thuốc Cổng Khu Công Nghiệp", tier: "orange", loot: 3,
        floors: [
          { id: "r1", label: "Quầy dược phẩm công nhân", loot: 2, supply: "Băng gạc y tế, bộ sơ cứu chuẩn" },
          { id: "r2", label: "Kho vật tư sơ cứu", loot: 1, supply: "Nước đóng chai, băng gạc" }
        ],
        x: 24, y: 30
      },
      {
        id: "ind_sup", map: 2, name: "Siêu Thị CN", full: "Siêu Thị Công Nhân Khu Chế Xuất", tier: "orange", loot: 4,
        floors: [
          { id: "r1", label: "Quầy thực phẩm & Đồ uống", loot: 2, supply: "Đồ hộp, nước đóng chai" },
          { id: "r2", label: "Khu gia dụng & Đồ mặc", loot: 1, supply: "Balo vải thường, bộ sơ cứu" },
          { id: "r3", label: "Kho hàng phía sau", loot: 1, supply: "Cuộn băng keo, mảnh vải" }
        ],
        x: 76, y: 32
      },
      {
        id: "ind_clinic", map: 2, name: "Trạm Y Tế KCN", full: "Trạm Y Tế & Cấp Cứu Khu CN", tier: "red", loot: 3,
        floors: [
          { id: "r1", label: "Phòng sơ cứu tai nạn lao động", loot: 2, supply: "Bộ sơ cứu chuẩn, băng gạc" },
          { id: "r2", label: "Kho thuốc & Đồ bảo hộ y tế", loot: 1, supply: "Áo khoác, bộ sơ cứu" }
        ],
        x: 46, y: 52
      },
      {
        id: "ind_mech", map: 2, name: "Xưởng Cơ Khí 1", full: "Nhà Máy Cơ Khí Số 1 (Có Bàn Chế Tạo)", tier: "red", loot: 4, craftStation: true,
        floors: [
          { id: "r1", label: "Khu sản xuất & Bàn nguội", loot: 2, supply: "Mảnh sắt, cuộn dây đồng, xà beng" },
          { id: "r2", label: "Phòng điều hành & Kỹ thuật", loot: 1, supply: "Cuộn băng keo, bộ sơ cứu" },
          { id: "r3", label: "Kho vật tư & Dụng cụ cơ khí", loot: 1, supply: "Áo khoác da, búa tạ cơ khí" }
        ],
        x: 22, y: 44
      },
      {
        id: "ind_wh", map: 2, name: "Kho Vật Tư TH", full: "Kho Vật Tư & Thiết Bị Tổng Hợp", tier: "red", loot: 4,
        floors: [
          { id: "r1", label: "Khu tập kết hàng hóa chính", loot: 2, supply: "Đồ hộp, mũ bảo hộ, mảnh vải" },
          { id: "r2", label: "Phòng điều vận & Kiểm kê", loot: 1, supply: "Bộ sơ cứu, nước đóng chai" },
          { id: "r3", label: "Kho dụng cụ & Thiết bị nặng", loot: 1, supply: "Áo khoác da, xà beng" }
        ],
        x: 24, y: 63
      },
      {
        id: "ind_elec", map: 2, name: "Xưởng Điện Tử", full: "Xưởng Lắp Ráp Linh Kiện Điện Tử (Có Bàn Chế Tạo)", tier: "purple", loot: 3, craftStation: true,
        floors: [
          { id: "r1", label: "Dây chuyền lắp ráp chính", loot: 1, supply: "Cuộn dây đồng, cuộn băng keo, mảnh sắt" },
          { id: "r2", label: "Phòng kỹ thuật & Kiểm thử", loot: 1, supply: "Mũ bảo hộ sử thi, bộ sơ cứu" },
          { id: "r3", label: "Kho thiết bị chuyên dụng", loot: 1, supply: "Búa tạ cơ khí, áo khoác da" }
        ],
        x: 68, y: 45
      },
      {
        id: "ind_power", map: 2, name: "Trạm Biến Áp", full: "Trạm Biến Áp Cao Thế Khu CN", tier: "purple", loot: 3,
        floors: [
          { id: "r1", label: "Khu trạm biến thế ngoài trời", loot: 1, supply: "Mảnh sắt, cuộn dây đồng, băng keo" },
          { id: "r2", label: "Nhà điều hành trực ca", loot: 2, supply: "Xà beng thép, áo khoác da dày" }
        ],
        x: 68, y: 64
      },
      {
        id: "ind_cont", map: 2, name: "Bãi Container", full: "Bãi Tập Kết Container Phế Liệu", tier: "purple", loot: 4,
        floors: [
          { id: "r1", label: "Bãi tập kết Container Tây", loot: 2, supply: "Búa tạ cơ khí, áo khoác da" },
          { id: "r2", label: "Trạm điều hành bãi cảng khô", loot: 1, supply: "Bộ sơ cứu, nước đóng chai" },
          { id: "r3", label: "Kho Container Đông", loot: 1, supply: "Mũ bảo hộ, xà beng" }
        ],
        x: 46, y: 74
      },
      { id: "ind_port_gate", map: 2, name: "Cầu Vượt Cảng", full: "Cầu Vượt Ra Khu Bến Cảng (Map 3)", tier: "transit", loot: 0, supply: "Chốt chặn hướng Bến Cảng", x: 22, y: 85, futureLocked: true },
      { id: "ind_mil_gate", map: 2, name: "Vành Đai QS", full: "Trạm Gác Vành Đai Quân Sự (Map 4)", tier: "transit", loot: 0, supply: "Cổng vành đai thép đang khóa", x: 74, y: 85, futureLocked: true }
    ];

    const EDGES = [
      ["start_cc", "mini_1", 0.8], ["start_cc", "med_1", 1.0], ["start_cc", "sup_1", 1.8],
      ["mini_1", "hw_1", 1.2], ["mini_1", "med_1", 1.1], ["mini_1", "mini_4", 1.5],
      ["med_1", "sup_1", 2.0], ["med_1", "start_cty", 1.3],
      ["hw_1", "sup_1", 1.6], ["hw_1", "mini_4", 1.3], ["hw_1", "med_2", 1.4],
      ["start_cty", "mini_4", 0.9], ["start_cty", "med_2", 1.4], ["start_cty", "mini_3", 1.0],
      ["start_tttm", "mini_6", 1.0], ["start_tttm", "sup_2", 1.6], ["start_tttm", "mini_3", 1.2], ["start_tttm", "med_4", 1.7],
      ["mini_4", "sup_2", 1.5], ["mini_4", "med_2", 1.2],
      ["med_2", "mini_3", 1.1], ["med_2", "med_3", 1.0], ["med_2", "gas_1", 1.3],
      ["start_bv", "mini_5", 0.5], ["start_bv", "med_4", 0.6], ["start_bv", "med_5", 1.2],
      ["med_4", "med_5", 1.6], ["med_4", "mini_6", 1.4],
      ["mini_5", "radio_1", 2.4], ["mini_5", "med_5", 1.1],
      ["radio_1", "mini_6", 1.3], ["radio_1", "sup_3", 1.7], ["radio_1", "highway_1", 0.9],
      ["highway_1", "sup_3", 1.2], ["highway_1", "mini_2", 1.8],
      ["start_cs", "med_3", 1.0], ["start_cs", "gas_1", 1.7], ["start_cs", "mini_7", 1.5],
      ["med_3", "mini_7", 0.9], ["gas_1", "mini_2", 1.4], ["gas_1", "sup_2", 1.3], ["gas_1", "mini_7", 1.2],
      ["mini_2", "sup_3", 1.9], ["mini_2", "sup_2", 1.5], ["mini_2", "mini_6", 2.2],
      ["sup_1", "mini_4", 2.6], ["sup_1", "med_5", 1.8], ["mini_3", "med_5", 2.1], ["mini_7", "sup_3", 1.8],

      ["ind_highway", "ind_med_gate", 1.1], ["ind_highway", "ind_canteen", 1.8], ["ind_highway", "ind_mech", 2.2],
      ["ind_med_gate", "ind_canteen", 1.4], ["ind_med_gate", "ind_mech", 1.3], ["ind_med_gate", "ind_clinic", 2.0],
      ["ind_canteen", "ind_dorm", 1.5], ["ind_canteen", "ind_sup", 1.7], ["ind_canteen", "ind_clinic", 1.9],
      ["ind_dorm", "ind_sup", 1.2], ["ind_dorm", "ind_elec", 2.1],
      ["ind_sup", "ind_elec", 1.3], ["ind_sup", "ind_clinic", 2.2],
      ["ind_mech", "ind_clinic", 1.6], ["ind_mech", "ind_wh", 1.7],
      ["ind_elec", "ind_clinic", 1.5], ["ind_elec", "ind_power", 1.6],
      ["ind_clinic", "ind_wh", 1.6], ["ind_clinic", "ind_power", 1.7], ["ind_clinic", "ind_cont", 1.8],
      ["ind_wh", "ind_cont", 1.6], ["ind_wh", "ind_port_gate", 2.2],
      ["ind_power", "ind_cont", 1.5], ["ind_power", "ind_mil_gate", 2.1],
      ["ind_cont", "ind_port_gate", 2.0], ["ind_cont", "ind_mil_gate", 2.2]
    ];

    // NHIỆM VỤ PHỤ PHÂN NHÁNH (SINH TỒN / CHIẾN ĐẤU / CHẾ TẠO) + ĐIỂM CỘNG KHI BẤM ✓ NHẬN MỚI
    const DYNAMIC_SIDE_GOAL_POOL = [
      { branch: "craft",    points: 10, type: "craft",         target: 1,  title: "Chế tạo 1 vật phẩm bất kỳ", unit: "món" },
      { branch: "survival", points: 10, type: "survey",        target: 3,  title: "Khảo sát & dọn sạch 3 địa điểm", unit: "điểm" },
      { branch: "combat",   points: 15, type: "kill_zombie",   target: 5,  title: "Tiêu diệt 5 zombie", unit: "zombie" },
      { branch: "combat",   points: 15, type: "combat",        target: 3,  title: "Tham gia 3 trận giao tranh", unit: "trận" },
      { branch: "survival", points: 15, type: "deep_loot",     target: 1,  title: "Thực hiện 1 lần lục sâu góc khuất", unit: "lần" },
      { branch: "craft",    points: 20, type: "station_craft", target: 1,  title: "Chế tạo 1 món tại Bàn Chế Tạo Chuyên Dụng", unit: "món" },
      { branch: "combat",   points: 25, type: "clear_or",      target: 2,  title: "Dọn sạch 2 điểm bậc Cam/Đỏ", unit: "điểm" },
      { branch: "survival", points: 20, type: "survive_day",   target: 4,  title: "Sống sót tới Ngày 4", unit: "ngày" },
      { branch: "combat",   points: 25, type: "horde_win",     target: 1,  title: "Đánh thắng 1 đợt Làn Sóng Zombie", unit: "đợt" },
      { branch: "combat",   points: 25, type: "kill_zombie",   target: 10, title: "Tiêu diệt 10 zombie", unit: "zombie" },
      { branch: "combat",   points: 30, type: "kill_bandit",   target: 2,  title: "Hạ gục 2 kẻ cướp", unit: "kẻ cướp" },
      { branch: "survival", points: 25, type: "survey",        target: 6,  title: "Khảo sát & dọn sạch 6 địa điểm", unit: "điểm" },
      { branch: "craft",    points: 25, type: "craft",         target: 3,  title: "Chế tạo tổng cộng 3 vật phẩm", unit: "món" },
      { branch: "survival", points: 30, type: "recruit",       target: 1,  title: "Chiêu mộ 1 đồng hành gia nhập tổ đội", unit: "người" },
      { branch: "craft",    points: 30, type: "craft",         target: 5,  title: "Chế tạo tổng cộng 5 vật phẩm", unit: "món" }
    ];

    // CHUỖI NHIỆM VỤ CHÍNH TUYẾN MỚI
    const DYNAMIC_MAIN_QUEST_POOL = [
      { id: "mq_radio_clear",  title: "1. Khảo sát & dọn dẹp Trạm Phát Sóng Viễn Thông." },
      { id: "mq_make_gen",     title: "2. Mở khóa & chế tạo Máy phát điện thô sơ tại Bàn Chế Tạo (Tiệm Linh Khí)." },
      { id: "mq_make_fuel",    title: "3. Chế tạo Can xăng rỗng tại Bàn Chế Tạo, sau đó tới Trạm Xăng bơm đầy xăng." },
      { id: "mq_circuit",      title: "4. Lục soát phòng kỹ thuật tại Tiệm Linh Khí để tìm Mạch điện tử." },
      { id: "mq_radio_repair", title: "5. Trở về Trạm Phát Sóng lắp máy phát, đổ xăng & sửa chữa trạm." },
      { id: "mq_map2",         title: "6. Di chuyển tới Đường Cao Tốc Liên Vùng để mở tuyến sang Khu 2: Công Nghiệp." }
    ];

    const DAY_MILESTONES = [
      { day: 2, era: "Giai đoạn Ngày 1–7", title: "Cúp Điện Diện Rộng", text: "Điện lưới bắt đầu ngắt từng quận trung tâm. Tín hiệu điện thoại chập chờn và nhiều khu dân cư rơi vào bóng tối khi đêm xuống." },
      { day: 4, era: "Giai đoạn Ngày 1–7", title: "Tiếng Còi Báo Động Thưa Dần", text: "Tiếng còi cảnh sát và xe cứu thương vang lên thưa thớt hẳn. Các chốt chặn tạm thời ở nội đô gần như đã bỏ trống." },
      { day: 7, era: "Giai đoạn Ngày 1–7", title: "Cuối Tuần Đầu Tiên", text: "Vật tư ở các cửa hàng ven đường cạn dần. Tin đồn về tuyến đường rời trung tâm bắt đầu lan truyền giữa những người đưa tin." },
      { day: 8, era: "Bước sang Giai đoạn Ngày 8–15", title: "Đám Đông Dồn Về Trục Đường Lớn", text: "Thành phố mất điện hoàn toàn. Xác sống tụ tập thành từng cụm đông hơn trên các đại lộ và khu thương mại." },
      { day: 12, era: "Giai đoạn Ngày 8–15", title: "Các Nhóm Cướp Bắt Đầu Lộng Hành", text: "Khi lương thực ngày càng khan hiếm, nhiều nhóm người có vũ khí bắt đầu rình rập quanh các khu vực nhiều vật tư." },
      { day: 16, era: "Bước sang Giai đoạn Ngày 16+", title: "Thành Phố Sụp Đổ Hoàn Toàn", text: "Trật tự đô thị không còn tồn tại. Các đàn xác sống lớn dồn về trục giao thông chính và khu công nghiệp." }
    ];
