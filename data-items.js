// ============================================================
// DỮ LIỆU VẬT PHẨM, BIỂU TƯỢNG, TRANG BỊ, CHẾ TẠO & ĐỒNG HÀNH
// ============================================================

    const ITEM_ICONS = {
      bread: `<svg viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2"><path d="M4 13c0-4 3.5-7 8-7s8 3 8 7v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4z"/></svg>`,
      canned: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><ellipse cx="12" cy="6" rx="7" ry="2.5"/><path d="M5 6v12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5V6"/></svg>`,
      starter_knife: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M17 6L9 14l-2 4 4-2 8-8z"/></svg>`,
      starter_shirt: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M8 5l4 2 4-2 4 3-2 8h-2v-5l-1 8H9l-1-8v5H6L4 8l4-3z"/></svg>`,
      starter_shoes: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M4 16h16v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2z"/><path d="M5 16l2-5 4 2 4-2 4 3v2"/></svg>`,
      water: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M10 3h4v3l2 3v10a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V9l2-3V3z"/><path d="M12 11l-1.5 3h3L12 17"/></svg>`,
      bottled_water: `<svg viewBox="0 0 24 24" fill="none" stroke="#22d3ee" stroke-width="2"><path d="M10 2h4v3l2 3v11a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V8l2-3V2z"/><line x1="8" y1="13" x2="16" y2="13"/></svg>`,
      bandage: `<svg viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2"><rect x="4" y="8" width="16" height="8" rx="3" transform="rotate(-25 12 12)"/><circle cx="12" cy="12" r="1.2" fill="#f87171"/></svg>`,
      temp_bandage: `<svg viewBox="0 0 24 24" fill="none" stroke="#cbd5e1" stroke-width="2"><rect x="4" y="8" width="16" height="8" rx="2" transform="rotate(-20 12 12)"/><line x1="9" y1="10" x2="15" y2="14"/></svg>`,
      medkit: `<svg viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="12" y1="11" x2="12" y2="16"/><line x1="9.5" y1="13.5" x2="14.5" y2="13.5"/></svg>`,
      cloth_scrap: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M5 7l7-3 7 4-2 9-7 3-6-4z"/></svg>`,
      clean_cloth: `<svg viewBox="0 0 24 24" fill="none" stroke="#e2e8f0" stroke-width="2"><rect x="5" y="5" width="14" height="14" rx="2"/><path d="M9 9h6M9 13h6"/></svg>`,
      scrap_metal: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><polygon points="6,4 18,7 16,19 5,16"/><circle cx="10" cy="10" r="1"/></svg>`,
      duct_tape: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/></svg>`,
      scrap_knife: `<svg viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"><path d="M18 5L9 14l-3 5 5-3 9-9z"/><path d="M8 13l3 3"/></svg>`,
      knife: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M19 4L9 14l-3 5 5-3L21 6z"/><line x1="7" y1="12" x2="11" y2="16"/></svg>`,
      crowbar: `<svg viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2.2"><path d="M18 4c-2 0-3 1.5-3 3.5L7 16l-3 3 2 2 3-3 8.5-8.5c1.5 0 2.5-1 2.5-2.5"/></svg>`,
      baton: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2"><line x1="5" y1="19" x2="19" y2="5"/><line x1="8" y1="13" x2="11" y2="16"/></svg>`,
      sledge: `<svg viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2.2"><rect x="12" y="3" width="8" height="5" rx="1" transform="rotate(45 16 5.5)"/><line x1="14" y1="8" x2="4" y2="18"/></svg>`,
      longsleeve: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M8 4l4 2 4-2 5 4-2 9h-3v-7l-1 10H9L8 10v7H5L3 8l5-4z"/></svg>`,
      pipe_armor: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M7 4l5 3 5-3 4 4-2 11h-3v-7h-8v7H5L3 8l4-4z"/><rect x="9" y="9" width="6" height="6"/></svg>`,
      jacket: `<svg viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><path d="M7 4l5 3 5-3 4 4-2 11h-3v-7h-8v7H5L3 8l4-4z"/><line x1="12" y1="7" x2="12" y2="19"/></svg>`,
      sneakers: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><path d="M3 16h18v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2z"/><path d="M4 16l2-6 5 2 4-3 5 4v3"/></svg>`,
      hardhat: `<svg viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><path d="M4 15a8 8 0 0 1 16 0"/><line x1="2" y1="15" x2="22" y2="15"/></svg>`,
      bag_normal: `<svg viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2"><rect x="6" y="7" width="12" height="13" rx="3"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><line x1="6" y1="12" x2="18" y2="12"/></svg>`,
      bag_canvas: `<svg viewBox="0 0 24 24" fill="none" stroke="#c084fc" stroke-width="2"><rect x="5" y="6" width="14" height="14" rx="3"/><path d="M9 6V4a3 3 0 0 1 6 0v2"/><rect x="8" y="11" width="8" height="5" rx="1"/></svg>`,
      circuit: `<svg viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2"><rect x="6" y="6" width="12" height="12" rx="2"/><rect x="9" y="9" width="6" height="6"/></svg>`
    };

    const RARITY_LABELS = {
      common: "Phổ thông",
      rare: "Hiếm",
      epic: "Sử thi",
      quest: "Nhiệm vụ"
    };

    const ITEMS_DB = {
      bread:         { name: "Bánh mì",               rarity: "common", type: "food",  desc: "+22 Độ no, +6 Thể lực",                         hunger: 22, sta: 6 },
      bottled_water: { name: "Nước đóng chai",        rarity: "common", type: "drink", desc: "+38 Độ khát, +5 Thể lực (Dùng giặt vải sạch)",   thirst: 38, sta: 5 },
      water:         { name: "Nước tăng lực",         rarity: "common", type: "drink", desc: "+22 Thể lực, +18 Độ khát, +8 Độ no",             hunger: 8,  thirst: 18, sta: 22 },
      bandage:       { name: "Băng gạc y tế",         rarity: "common", type: "med",   desc: "+22 Máu & cầm máu vết thương",                  hp: 22, stopsBleed: true },
      temp_bandage:  { name: "Băng gạc tạm thời",     rarity: "common", type: "med",   desc: "Chỉ cầm máu vết thương (không hồi máu)",         hp: 0,  stopsBleed: true },

      cloth_scrap:   { name: "Mảnh vải",              rarity: "common", type: "mat",   desc: "Nguyên liệu chế tạo & làm sạch thành vải sạch" },
      clean_cloth:   { name: "Vải sạch",              rarity: "common", type: "mat",   desc: "Vải đã rửa sạch bằng nước đóng chai để băng bó/may" },
      scrap_metal:   { name: "Mảnh sắt dẹp vụn",      rarity: "common", type: "mat",   desc: "Nguyên liệu rèn dao ghép nối & gia cố giáp" },
      duct_tape:     { name: "Cuộn băng keo",         rarity: "rare",   type: "mat",   desc: "Vật liệu kết dính chế tạo giáp & may balo" },

      canned:        { name: "Đồ hộp thịt",           rarity: "rare",   type: "food",  desc: "+42 Độ no, +10 Độ khát, +14 Thể lực",            hunger: 42, thirst: 10, sta: 14 },
      starter_knife: { name: "Dao tân thủ",           rarity: "common", type: "equip", slot: "weapon", maxDurability: 2, desc: "+1 Sức đánh (Trang bị cơ bản)",             atk: 1 },
      starter_shirt: { name: "Áo cơ bản",            rarity: "common", type: "equip", slot: "armor",  maxDurability: 2, desc: "+4 Máu tối đa, giảm 10% chảy máu",          maxHp: 4, bleedResist: 0.10 },
      starter_shoes: { name: "Giày cơ bản",          rarity: "common", type: "equip", slot: "gear",   maxDurability: 2, desc: "+1 Tốc độ, +1 Bỏ trốn",                     spd: 1, runBonus: 1 },
      scrap_knife:   { name: "Dao ghép nối",          rarity: "common", type: "equip", slot: "weapon", maxDurability: 2, desc: "+2 Sức đánh, +1 điểm Đánh",                 atk: 2, fightBonus: 1 },
      knife:         { name: "Dao sinh tồn",          rarity: "rare",   type: "equip", slot: "weapon", maxDurability: 3, desc: "+3 Sức đánh, +1 điểm Đánh",                 atk: 3, fightBonus: 1 },
      baton:         { name: "Dùi cui cảnh sát",      rarity: "rare",   type: "equip", slot: "weapon", maxDurability: 3, desc: "+4 Sức đánh, +1 Tốc độ",                    atk: 4, spd: 1 },
      longsleeve:    { name: "Áo dài tay",            rarity: "rare",   type: "equip", slot: "armor",  maxDurability: 3, desc: "+8 Máu tối đa, -1 ST, giảm 20% chảy máu",   maxHp: 8, dmgReduce: 1, bleedResist: 0.20 },
      pipe_armor:    { name: "Giáp ống đồng gia cố",  rarity: "rare",   type: "equip", slot: "armor",  maxDurability: 3, desc: "+10 Máu tối đa, -2 ST, giảm 25% chảy máu",  maxHp: 10, dmgReduce: 2, bleedResist: 0.25 },
      sneakers:      { name: "Giày chạy bộ",          rarity: "rare",   type: "equip", slot: "gear",   maxDurability: 3, desc: "+2 Tốc độ, +2 Bỏ trốn, -15% TL đi",         spd: 2, runBonus: 2, moveCostMult: 0.85 },
      bag_normal:    { name: "Balo vải thường",       rarity: "rare",   type: "equip", slot: "bag",    bagBonus: 4,      desc: "+4 ô chứa đồ cho Túi nhỏ (Tổng 10 ô)",      bagSlots: 4 },

      medkit:        { name: "Bộ sơ cứu chuẩn",       rarity: "epic",   type: "med",   desc: "+42 Máu, +12 Thể lực & cầm máu",               hp: 42, sta: 12, stopsBleed: true },
      crowbar:       { name: "Xà beng thép",          rarity: "epic",   type: "equip", slot: "weapon", maxDurability: 5, desc: "+6 Sức đánh, +1 điểm Đánh",                 atk: 6, fightBonus: 1 },
      sledge:        { name: "Búa tạ cơ khí",         rarity: "epic",   type: "equip", slot: "weapon", maxDurability: 5, desc: "+8 Sức đánh, +2 điểm Đánh",                 atk: 8, fightBonus: 2 },
      jacket:        { name: "Áo khoác da dày",       rarity: "epic",   type: "equip", slot: "armor",  maxDurability: 5, desc: "+15 Máu tối đa, -3 ST, giảm 40% chảy máu",  maxHp: 15, dmgReduce: 3, bleedResist: 0.40 },
      hardhat:       { name: "Mũ bảo hộ công nghiệp", rarity: "epic",   type: "equip", slot: "gear",   maxDurability: 5, desc: "+10 Máu tối đa, giảm 2 sát thương",         maxHp: 10, dmgReduce: 2 },
      bag_canvas:    { name: "Balo vải bạt tự may",   rarity: "epic",   type: "equip", slot: "bag",    bagBonus: 6,      desc: "+6 ô chứa đồ cho Túi nhỏ (Tổng 12 ô)",      bagSlots: 6 },

      circuit:       { name: "Mạch điện tử",          rarity: "quest",  type: "quest", desc: "Linh kiện chuyên dụng để sửa Trạm Sóng" }
    };

    const CRAFT_RECIPES = [
      {
        id: "craft_clean_cloth",
        category: "basic",
        outputId: "clean_cloth",
        outputQty: 1,
        title: "Làm sạch mảnh vải",
        desc: "Tạo 1 Vải sạch từ mảnh vải & nước suối",
        ingredients: [
          { id: "cloth_scrap", qty: 1 },
          { id: "bottled_water", qty: 1 }
        ],
        requiresKnifeTool: false
      },
      {
        id: "craft_temp_bandage",
        category: "basic",
        outputId: "temp_bandage",
        outputQty: 1,
        title: "Băng gạc tạm thời",
        desc: "Chỉ cầm máu vết thương (không hồi máu)",
        ingredients: [
          { id: "clean_cloth", qty: 1 }
        ],
        requiresKnifeTool: true
      },
      {
        id: "craft_scrap_knife",
        category: "basic",
        outputId: "scrap_knife",
        outputQty: 1,
        title: "Dao ghép nối",
        desc: "Vũ khí cận chiến (+2 Sức đánh, độ bền 2/2)",
        ingredients: [
          { id: "scrap_metal", qty: 1 },
          { id: "cloth_scrap", qty: 3 }
        ],
        requiresKnifeTool: false
      },
      {
        id: "craft_pipe_armor",
        category: "station",
        outputId: "pipe_armor",
        outputQty: 1,
        title: "Giáp ống đồng gia cố",
        desc: "+10 Máu tối đa, -2 ST, giảm 25% chảy máu (Bền 3/3)",
        ingredients: [
          { id: "scrap_metal", qty: 2 },
          { id: "clean_cloth", qty: 2 },
          { id: "duct_tape", qty: 1 }
        ],
        requiresKnifeTool: false
      },
      {
        id: "craft_bag_canvas",
        category: "station",
        outputId: "bag_canvas",
        outputQty: 1,
        title: "Balo vải bạt tự may",
        desc: "Gắn vào Ô 4: Balo ➔ +6 ô chứa đồ (Tổng 12 ô)",
        ingredients: [
          { id: "clean_cloth", qty: 3 },
          { id: "cloth_scrap", qty: 3 },
          { id: "duct_tape", qty: 1 }
        ],
        requiresKnifeTool: false
      }
    ];

    const NPC_COMPANIONS_DB = [
      {
        id: "npc_hoang", name: "Lê Minh Hoàng", role: "Cựu thợ cơ khí", maxHp: 85,
        statText: "+2 Sức đánh", buffText: "Hỗ trợ cận chiến & chống chịu",
        intro: "Một người đàn ông mặc áo bảo hộ dính dầu nhớt đề nghị đi cùng để chia sẻ áp lực giao tranh.",
        atk: 2, dmgReduce: 1
      },
      {
        id: "npc_ha", name: "Phạm Thu Hà", role: "Điều dưỡng viên", maxHp: 75,
        statText: "+8 Máu tối đa", buffText: "+5 Máu hồi khi dùng thuốc",
        intro: "Một nữ điều dưỡng khoác áo blouse lấm bẩn muốn ghép nhóm để cùng tìm nơi an toàn.",
        bonusMaxHp: 8, medBonus: 5
      },
      {
        id: "npc_bao", name: "Trần Quốc Bảo", role: "Shipper đường dài", maxHp: 80,
        statText: "+2 Tốc độ", buffText: "+1 Bỏ trốn",
        intro: "Một thanh niên thông thuộc từng con hẻm khu trung tâm đề nghị nhập đội dẫn đường.",
        spd: 2, runBonus: 1
      },
      {
        id: "npc_hung", name: "Đặng Văn Hùng", role: "Cựu bảo vệ kho", maxHp: 95,
        statText: "+2 Sức đánh", buffText: "Giảm -2 sát thương khi thua",
        intro: "Một cựu bảo vệ vạm vỡ đồng ý gia nhập nhóm để bọc lót tuyến đầu.",
        atk: 2, dmgReduce: 2
      }
    ];

    const EQUIP_SLOT_META = [
      { key: "weapon", label: "Ô 1: Vũ khí" },
      { key: "armor",  label: "Ô 2: Trang phục" },
      { key: "gear",   label: "Ô 3: Phụ kiện" },
      { key: "bag",    label: "Ô 4: Balo" }
    ];

    const NPC_GEAR_SLOT_META = [
      { key: "slot1", label: "Đồ 1 (Vũ khí/Phụ kiện)" },
      { key: "slot2", label: "Đồ 2 (Giáp/Phụ kiện)" }
    ];
