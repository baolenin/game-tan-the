// ============================================================
// 1/5 - ENGINE-CORE.JS
// Trạng thái game, lưu/tải save, âm thanh, camera bản đồ, đồng hồ & render bản đồ
// ============================================================

    const STORAGE_KEY = "nhat_ky_sup_do_save_v7";
    const LEADERBOARD_KEY = "nhat_ky_sup_do_leaderboard_v1";
    const BASE_BAG_SLOTS = 8;
    const INFECTION_DURATION_MINS = 1440; // 24 giờ = 1440 phút

    const SoundManager = {
      ctx: null,
      muted: false,
      volume: 0.35,
      bgmTimer: null,
      bgmStep: 0,

      ensureCtx() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
      },

      playTone(freq, duration = 0.12, type = "sine", volScale = 0.25, delay = 0) {
        if (this.muted) return;
        this.ensureCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);

        const peak = Math.max(0.001, this.volume * volScale);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      },

      playClick() { this.playTone(520, 0.06, "triangle", 0.16, 0); },
      playMove() {
        this.playTone(190, 0.08, "sine", 0.2, 0);
        this.playTone(230, 0.08, "sine", 0.2, 0.09);
      },
      playScanTick() { this.playTone(680, 0.05, "sine", 0.12, 0); },
      playLootSuccess() {
        this.playTone(523, 0.11, "triangle", 0.25, 0);
        this.playTone(659, 0.11, "triangle", 0.25, 0.10);
        this.playTone(784, 0.18, "triangle", 0.28, 0.20);
      },
      playLootEmpty() {
        this.playTone(320, 0.14, "sine", 0.2, 0);
        this.playTone(250, 0.18, "sine", 0.2, 0.12);
      },
      playCombatHit() {
        this.playTone(130, 0.14, "sawtooth", 0.35, 0);
        this.playTone(95, 0.18, "square", 0.3, 0.08);
      },
      playAlert() {
        this.playTone(440, 0.12, "sawtooth", 0.28, 0);
        this.playTone(370, 0.18, "sawtooth", 0.28, 0.13);
      },
      playHeal() {
        this.playTone(440, 0.12, "sine", 0.22, 0);
        this.playTone(587, 0.16, "sine", 0.24, 0.11);
      },
      playDeath() {
        this.playTone(220, 0.25, "sawtooth", 0.3, 0);
        this.playTone(175, 0.28, "sawtooth", 0.3, 0.24);
        this.playTone(130, 0.45, "sawtooth", 0.32, 0.50);
      },

      startAmbient() {
        if (this.bgmTimer) return;
        const notes = [110, 110, 130.8, 98, 110, 110, 146.8, 123.5];
        this.bgmTimer = setInterval(() => {
          if (this.muted || !game.inMap) return;
          const note = notes[this.bgmStep % notes.length];
          this.bgmStep += 1;
          this.playTone(note, 0.45, "sine", 0.07, 0);
        }, 1600);
      },

      toggleMute() {
        this.muted = !this.muted;
        if (!this.muted) {
          this.ensureCtx();
          this.playClick();
        }
        updateSoundButtons();
        saveGame();
      }
    };

    function updateSoundButtons() {
      const btn = document.getElementById("btnToggleMute");
      if (btn) btn.textContent = SoundManager.muted ? "🔇" : "🔊";
    }

    // BỘ ĐIỀU KHIỂN ZOOM & KÉO THẢ BẢN ĐỒ
    const MapCam = {
      scale: 1.0,
      tx: 0,
      ty: 0,
      minScale: 0.85,
      maxScale: 2.4,
      isDragging: false,
      movedDist: 0,
      startX: 0,
      startY: 0,
      pinchStartDist: 0,
      pinchStartScale: 1.0,

      clamp() {
        const vp = document.getElementById("mapViewport");
        if (!vp) return;
        const w = vp.clientWidth;
        const h = vp.clientHeight;
        const scaledW = w * this.scale;
        const scaledH = h * this.scale;

        if (scaledW <= w) {
          this.tx = (w - scaledW) / 2;
        } else {
          const minX = w - scaledW;
          this.tx = Math.min(0, Math.max(minX, this.tx));
        }

        if (scaledH <= h) {
          this.ty = (h - scaledH) / 2;
        } else {
          const minY = h - scaledH;
          this.ty = Math.min(0, Math.max(minY, this.ty));
        }
      },

      apply() {
        this.clamp();
        const world = document.getElementById("mapWorld");
        if (world) {
          world.style.transform = `translate3d(${this.tx}px, ${this.ty}px, 0) scale(${this.scale})`;
        }
      },

      zoomAt(factor, centerX, centerY) {
        const vp = document.getElementById("mapViewport");
        if (!vp) return;
        const cx = centerX !== undefined ? centerX : vp.clientWidth / 2;
        const cy = centerY !== undefined ? centerY : vp.clientHeight / 2;

        const prevScale = this.scale;
        const nextScale = Math.min(this.maxScale, Math.max(this.minScale, prevScale * factor));
        if (nextScale === prevScale) return;

        const ratio = nextScale / prevScale;
        this.tx = cx - (cx - this.tx) * ratio;
        this.ty = cy - (cy - this.ty) * ratio;
        this.scale = nextScale;
        this.apply();
      },

      focusCurrentNode(keepScale = false) {
        const vp = document.getElementById("mapViewport");
        const curNode = getNode(game.currentId);
        if (!vp || !curNode) return;
        if (!keepScale) this.scale = 1.15;
        const w = vp.clientWidth;
        const h = vp.clientHeight;
        const targetX = (curNode.x / 100) * w * this.scale;
        const targetY = (curNode.y / 100) * h * this.scale;
        this.tx = w / 2 - targetX;
        this.ty = h / 2 - targetY;
        this.apply();
      },

      initEvents() {
        const vp = document.getElementById("mapViewport");
        if (!vp) return;

        vp.addEventListener("wheel", (e) => {
          e.preventDefault();
          const rect = vp.getBoundingClientRect();
          const factor = e.deltaY < 0 ? 1.15 : 0.87;
          this.zoomAt(factor, e.clientX - rect.left, e.clientY - rect.top);
        }, { passive: false });

        vp.addEventListener("mousedown", (e) => {
          this.isDragging = true;
          this.movedDist = 0;
          this.startX = e.clientX - this.tx;
          this.startY = e.clientY - this.ty;
        });

        window.addEventListener("mousemove", (e) => {
          if (!this.isDragging) return;
          const nextTx = e.clientX - this.startX;
          const nextTy = e.clientY - this.startY;
          this.movedDist += Math.hypot(nextTx - this.tx, nextTy - this.ty);
          this.tx = nextTx;
          this.ty = nextTy;
          this.apply();
        });

        window.addEventListener("mouseup", () => {
          this.isDragging = false;
        });

        vp.addEventListener("touchstart", (e) => {
          if (e.touches.length === 1) {
            this.isDragging = true;
            this.movedDist = 0;
            this.startX = e.touches[0].clientX - this.tx;
            this.startY = e.touches[0].clientY - this.ty;
          } else if (e.touches.length === 2) {
            this.isDragging = false;
            this.pinchStartDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            this.pinchStartScale = this.scale;
          }
        }, { passive: true });

        vp.addEventListener("touchmove", (e) => {
          if (e.touches.length === 1 && this.isDragging) {
            const nextTx = e.touches[0].clientX - this.startX;
            const nextTy = e.touches[0].clientY - this.startY;
            this.movedDist += Math.hypot(nextTx - this.tx, nextTy - this.ty);
            this.tx = nextTx;
            this.ty = nextTy;
            this.apply();
          } else if (e.touches.length === 2 && this.pinchStartDist > 0) {
            const curDist = Math.hypot(
              e.touches[0].clientX - e.touches[1].clientX,
              e.touches[0].clientY - e.touches[1].clientY
            );
            const rect = vp.getBoundingClientRect();
            const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2 - rect.left;
            const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2 - rect.top;
            const targetScale = this.pinchStartScale * (curDist / this.pinchStartDist);
            this.zoomAt(targetScale / this.scale, midX, midY);
          }
        }, { passive: true });

        vp.addEventListener("touchend", () => {
          this.isDragging = false;
          this.pinchStartDist = 0;
        });
      }
    };

    const game = {
      difficulty: "easy",
      playerName: "Người Sống Sót",
      godMode: false,
      scenarioId: null,
      inMap: false,
      activeSheet: null, // null | 'node' | 'bag' | 'craft' | 'equip' | 'party' | 'quest' | 'log' | 'leaderboard' | 'achievements'
      reopenNodeSheetAfterAction: false,
      prologueStageIdx: 0,
      prologueLogs: [],
      day: 1,
      minutes: 420,
      hungerStarveAccumMins: 0,
      baseHp: 100,
      baseMaxHp: 100,
      bleeding: false,
      infected: false,
      infectedRemainingMins: 0,
      stamina: 100,
      maxStamina: 100,
      hunger: 80,
      thirst: 80,
      baseAtk: 15,
      baseSpd: 15,
      equipped: { weapon: null, armor: null, gear: null, bag: null },
      party: [],
      viewingMap: 1,
      currentId: "start_cc",
      selectedId: "start_cc",
      currentFloorIdx: 0,
      floorLootLeft: {},
      floorCleared: {},
      lootLeft: {},
      cleared: {},
      lastResetDay: {},
      inventory: [],
      logs: [],
      unreadLogCount: 0,
      quest: {
        started: false,
        radioRevealed: false,
        radioClearedOnce: false,
        genRecipeUnlocked: false,
        genCrafted: false,
        fuelRecipeUnlocked: false,
        fuelCanCrafted: false,
        fuelPumped: false,
        hwRevealed: false,
        circuitFound: false,
        radioRepaired: false,
        highwayRevealed: false,
        map2Unlocked: false,
        claimedMainIds: [],
        unlockedExtraCount: 1,
        autoAnnouncedSteps: []
      },
      stats: {
        surveyedNodeIds: [],
        clearedOrangeRedIds: [],
        combatsCount: 0,
        craftedCount: 0,
        stationCraftedCount: 0,
        zombiesKilled: 0,
        banditsKilled: 0,
        hordesWon: 0,
        deepLootsCount: 0,
        recruitedCount: 0
      },
      achievements: {
        points: { survival: 0, combat: 0, craft: 0 },
        unlockedIds: [],
        unlockMeta: {}, // { [achId]: { day, timeStr } }
        branchHighest: { survival: null, combat: null, craft: null }
      },
      sideGoals: {
        activeList: [],
        nextPoolIdx: 0
      },
      seenDayMilestones: [],
      airdrop: {
        activeNode: null,
        extraEdges: [],
        nextEligibleDay: 1,
        clearedGuard: false,
        looted: false,
        lastCheckedDay: 0
      },
      hordeCooldowns: {},
      impactCooldowns: {}
    };


    function getMaxBagSlots() {
      const bagEq = game.equipped && game.equipped.bag;
      const bagDb = bagEq ? ITEMS_DB[bagEq.id] : null;
      return BASE_BAG_SLOTS + (bagDb && bagDb.bagBonus ? bagDb.bagBonus : 0);
    }

    function getLocationFlavorNote(node, actionType, itemName = "") {
      const id = node ? node.id : "";
      let placeKey = "default";
      if (id.startsWith("mini_") || id.startsWith("sup_") || id === "ind_sup") placeKey = "market";
      else if (id.startsWith("med_") || id === "start_bv" || id === "ind_clinic") placeKey = "medical";

      const pools = {
        market: {
          loot_found: [`Giật vội ${itemName} từ kệ đổ nát sau quầy thu ngân.`, `Kéo được ${itemName} còn sót lại dưới gầm tủ lạnh tắt điện.`],
          loot_empty: [`Các dãy kệ siêu thị đã bị vơ vét sạch trơn, chỉ còn vỏ hộp rỗng.`],
          fight_win: [`Đạp ngã giá hàng chắn lối rồi hạ gục đối thủ ngay giữa lối đi siêu thị.`],
          fight_lose: [`Bị dồn ép vào góc kệ hàng chật hẹp nên chịu đòn trước khi rút ra.`],
          run_win: [`Lách nhanh qua dãy kệ hàng rồi vọt ra cửa kho phía sau.`],
          run_lose: [`Bị vướng vào giỏ hàng đổ ngổn ngang lúc lao ra cửa thoát hiểm.`]
        },
        medical: {
          loot_found: [`Mở khóa tủ thuốc vỡ kính lấy ra ${itemName} còn nguyên tem.`],
          loot_empty: [`Các ngăn kéo tủ thuốc đều bị giật tung, không còn thứ gì dùng được.`],
          fight_win: [`Hạ gục mục tiêu ngay hành lang mùi thuốc sát trùng nồng nặc.`],
          fight_lose: [`Hành lang y tế hẹp khiến bạn khó xoay xở và dính đòn phản công.`],
          run_win: [`Sập mạnh cánh cửa phòng khám chắn đường rồi chạy thoát ra sảnh.`],
          run_lose: [`Bị vấp phải xe đẩy dụng cụ y tế trong lúc vội vã rút lui.`]
        },
        default: {
          loot_found: [`Lục nhanh qua đống đồ bỏ lại và lấy được ${itemName}.`],
          loot_empty: [`Khu vực này đã bị lục sạch, không còn vật tư đáng giá.`],
          fight_win: [`Hạ gục đối thủ gọn gàng rồi nhanh chóng thu gọn đội hình.`],
          fight_lose: [`Pha va chạm ác liệt khiến bạn chịu tổn thất trước khi thoát ra.`],
          run_win: [`Tìm được lối tắt và rút khỏi vòng vây an toàn.`],
          run_lose: [`Bị xây xát trong lúc vội vàng tìm đường rút lui.`]
        }
      };

      const group = pools[placeKey] || pools.default;
      const list = group[actionType] || pools.default[actionType] || [];
      if (list.length === 0) return "";
      return list[Math.floor(Math.random() * list.length)];
    }


    function ensureRunStatsInit() {
      if (!game.stats) {
        game.stats = {
          surveyedNodeIds: [],
          clearedOrangeRedIds: [],
          combatsCount: 0,
          craftedCount: 0,
          stationCraftedCount: 0,
          zombiesKilled: 0,
          banditsKilled: 0,
          hordesWon: 0,
          deepLootsCount: 0,
          recruitedCount: 0
        };
      }
      if (!Array.isArray(game.stats.surveyedNodeIds)) game.stats.surveyedNodeIds = [];
      if (!Array.isArray(game.stats.clearedOrangeRedIds)) game.stats.clearedOrangeRedIds = [];
      if (typeof game.stats.combatsCount !== "number") game.stats.combatsCount = 0;
      if (typeof game.stats.craftedCount !== "number") game.stats.craftedCount = 0;
      if (typeof game.stats.stationCraftedCount !== "number") game.stats.stationCraftedCount = 0;
      if (typeof game.stats.zombiesKilled !== "number") game.stats.zombiesKilled = 0;
      if (typeof game.stats.banditsKilled !== "number") game.stats.banditsKilled = 0;
      if (typeof game.stats.hordesWon !== "number") game.stats.hordesWon = 0;
      if (typeof game.stats.deepLootsCount !== "number") game.stats.deepLootsCount = 0;
      if (typeof game.stats.recruitedCount !== "number") game.stats.recruitedCount = 0;

      ensureAchievementsInit();

      if (!game.sideGoals || !Array.isArray(game.sideGoals.activeList)) {
        game.sideGoals = { activeList: [], nextPoolIdx: 0 };
      }
      while (game.sideGoals.activeList.length < 3) {
        game.sideGoals.activeList.push(createNextSideGoalEntry());
      }
      if (!game.quest) game.quest = {};
      if (!Array.isArray(game.quest.claimedMainIds)) game.quest.claimedMainIds = [];
      if (typeof game.quest.unlockedExtraCount !== "number") game.quest.unlockedExtraCount = 1;
      if (!Array.isArray(game.quest.autoAnnouncedSteps)) game.quest.autoAnnouncedSteps = [];
      if (!Array.isArray(game.seenDayMilestones)) game.seenDayMilestones = [];
      if (typeof game.thirst !== "number") game.thirst = 80;
      if (typeof game.unreadLogCount !== "number") game.unreadLogCount = 0;
      if (typeof game.infected !== "boolean") game.infected = false;
      if (typeof game.infectedRemainingMins !== "number") game.infectedRemainingMins = game.infected ? INFECTION_DURATION_MINS : 0;
      if (!game.playerName) game.playerName = "Người Sống Sót";
      if (!game.airdrop) game.airdrop = { activeNode: null, extraEdges: [], nextEligibleDay: 1, clearedGuard: false, looted: false, lastCheckedDay: 0 };
      if (!game.hordeCooldowns) game.hordeCooldowns = {};
      if (!game.impactCooldowns) game.impactCooldowns = {};
    }


    function buildRunSummaryHtml(scSnapshot, daySnapshot) {
      ensureRunStatsInit();
      const roleName = scSnapshot ? `${scSnapshot.role} - ${game.playerName || "Người Sống Sót"}` : "Không rõ";
      return `
        <div style="font-weight:700; color:var(--accent); margin-bottom:6px;">Hồ sơ tóm tắt hành trình</div>
        <div class="run-summary-grid">
          <div class="run-summary-item"><span>Số ngày sống sót</span><strong>Ngày ${daySnapshot}</strong></div>
          <div class="run-summary-item"><span>Số điểm đã khảo sát</span><strong>${game.stats.surveyedNodeIds.length} điểm</strong></div>
          <div class="run-summary-item"><span>Zombie tiêu diệt</span><strong style="color:var(--ok);">${game.stats.zombiesKilled} con</strong></div>
          <div class="run-summary-item"><span>Kẻ cướp tiêu diệt</span><strong style="color:var(--warn);">${game.stats.banditsKilled} tên</strong></div>
          <div class="run-summary-item"><span>Số lần giao tranh</span><strong>${game.stats.combatsCount} lần</strong></div>
          <div class="run-summary-item"><span>Số đồ đã chế tạo</span><strong>${game.stats.craftedCount} món</strong></div>
          <div class="run-summary-item" style="grid-column:span 2;"><span>Nhân vật</span><strong>${roleName}</strong></div>
        </div>
      `;
    }

    function getScenario() {
      return SCENARIOS.find(s => s.id === game.scenarioId) || SCENARIOS[0];
    }

    function getNodeFloors(node) {
      if (node.floors && node.floors.length > 0) return node.floors;
      return [{ id: "main", label: "Khu chính", loot: node.loot, supply: node.supply }];
    }

    function getFloorKey(nodeId, floorIdx) {
      return `${nodeId}__${floorIdx}`;
    }

    function syncNodeAggregates(nodeId) {
      const node = getNode(nodeId);
      if (!node || node.futureLocked) return;
      const floors = getNodeFloors(node);
      let totalLeft = 0;
      let allClear = true;
      floors.forEach((fl, idx) => {
        const k = getFloorKey(nodeId, idx);
        if (game.floorLootLeft[k] === undefined) game.floorLootLeft[k] = fl.loot;
        if (game.floorCleared[k] === undefined) game.floorCleared[k] = false;
        totalLeft += game.floorLootLeft[k];
        if (!game.floorCleared[k]) allClear = false;
      });
      game.lootLeft[nodeId] = totalLeft;
      game.cleared[nodeId] = allClear;
    }

    function getActiveFloorContext(node) {
      const floors = getNodeFloors(node);
      const safeIdx = Math.max(0, Math.min(floors.length - 1, game.currentFloorIdx || 0));
      const floor = floors[safeIdx];
      const key = getFloorKey(node.id, safeIdx);
      if (game.floorLootLeft[key] === undefined) game.floorLootLeft[key] = floor.loot;
      if (game.floorCleared[key] === undefined) game.floorCleared[key] = false;
      return {
        floors,
        floorIdx: safeIdx,
        floor,
        key,
        floorLeft: game.floorLootLeft[key],
        floorClear: Boolean(game.floorCleared[key])
      };
    }

    function saveGame() {
      try {
        if (!game.scenarioId) return;
        const payload = {
          ...game,
          activeSheet: null,
          audioMuted: SoundManager.muted,
          audioVolume: SoundManager.volume
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      } catch (e) {}
    }

    function clearSavedGame() {
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
    }

    function loadSavedGame() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.scenarioId) return false;
        Object.assign(game, parsed);
        game.activeSheet = null;
        if (typeof parsed.audioMuted === "boolean") SoundManager.muted = parsed.audioMuted;
        if (typeof parsed.audioVolume === "number") SoundManager.volume = parsed.audioVolume;
        game.equipped = { weapon: null, armor: null, gear: null, bag: null, ...(game.equipped || {}) };
        game.party = (game.party || []).map(p => ({
          ...p,
          infected: Boolean(p.infected),
          infectedRemainingMins: typeof p.infectedRemainingMins === "number" ? p.infectedRemainingMins : (p.infected ? INFECTION_DURATION_MINS : 0),
          gear: p.gear || { slot1: null, slot2: null }
        }));
        ensureRunStatsInit();
        getAllActiveNodes().forEach(n => {
          if (!n.futureLocked) syncNodeAggregates(n.id);
        });
        return true;
      } catch (e) {
        return false;
      }
    }

    function checkStartScreenSaveButton() {
      const btn = document.getElementById("btnContinueSave");
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) { btn.classList.add("hidden"); return; }
        const parsed = JSON.parse(raw);
        const sc = SCENARIOS.find(s => s.id === parsed.scenarioId);
        if (!sc) { btn.classList.add("hidden"); return; }
        btn.textContent = `TIẾP TỤC: ${sc.role.toUpperCase()} (NGÀY ${parsed.day} • ${formatClock(parsed.minutes)})`;
        btn.classList.remove("hidden");
      } catch (e) {
        btn.classList.add("hidden");
      }
    }

    function returnToStartScreenOnDeath(deathReason) {
      const scSnapshot = getScenario();
      const daySnapshot = game.day;
      const summaryHtml = buildRunSummaryHtml(scSnapshot, daySnapshot);
      recordPersonalLeaderboardEntry("Đã tử vong");
      clearSavedGame();
      game.scenarioId = null;
      game.inMap = false;
      closeSheet();
      SoundManager.playDeath();

      showModal({
        title: "BẠN ĐÃ TỬ VONG TRONG TẬN THẾ",
        desc: `${deathReason}\n\nHành trình kết thúc. Hệ thống sẽ đưa bạn quay lại màn hình bắt đầu sinh tồn.`,
        extraHtml: summaryHtml,
        buttons: [
          {
            label: "Quay lại bắt đầu sinh tồn",
            cls: "btn-danger",
            onClick: () => {
              hideModal();
              document.getElementById("prologueScreen").classList.add("hidden");
              document.getElementById("mapScreen").classList.add("hidden");
              document.getElementById("startScreen").classList.remove("hidden");
              checkStartScreenSaveButton();
            }
          }
        ]
      });
    }

    function isNodeVisible(node) {
      if (node.isAirdrop) return true;
      if (node.id === "radio_1") return Boolean(game.quest.radioRevealed);
      if (node.id === "hw_1") return Boolean(game.quest.hwRevealed);
      if (node.id === "highway_1") return Boolean(game.quest.highwayRevealed);
      return true;
    }

    function getDifficultyConfig(diffKey = game.difficulty) {
      return DIFFICULTY_CONFIGS[diffKey] || DIFFICULTY_CONFIGS.normal;
    }

    function getPartyStaminaMultiplier() {
      return 1 + game.party.length * 0.15;
    }

    function getNeedStatPenalties() {
      let atkPen = 0, spdPen = 0;
      if (game.hunger <= 0) { atkPen += 2; spdPen += 2; }
      else if (game.hunger < 15) { atkPen += 1; spdPen += 1; }

      if (game.thirst <= 0) { atkPen += 2; spdPen += 2; }
      else if (game.thirst < 15) { atkPen += 1; spdPen += 1; }
      return { atkPen, spdPen };
    }

    function getPartyAndGearModifiers() {
      let atk = 0, spd = 0, maxHp = 0, runBonus = 0, dmgReduce = 0, medBonus = 0;

      game.party.forEach(member => {
        const npc = NPC_COMPANIONS_DB.find(n => n.id === member.id);
        if (!npc) return;

        let memberAtk = npc.atk || 0;
        let memberSpd = npc.spd || 0;
        let memberDmgRed = npc.dmgReduce || 0;
        let memberRun = npc.runBonus || 0;

        if (npc.bonusMaxHp) maxHp += npc.bonusMaxHp;
        if (npc.medBonus) medBonus += npc.medBonus;

        const g = member.gear || {};
        ["slot1", "slot2"].forEach(sKey => {
          const eq = g[sKey];
          const it = eq ? ITEMS_DB[eq.id] : null;
          if (!it) return;
          if (it.atk) memberAtk += Math.round(it.atk * 0.7);
          if (it.spd) memberSpd += Math.round(it.spd * 0.7);
          if (it.dmgReduce) memberDmgRed += Math.max(1, Math.round(it.dmgReduce * 0.7));
          if (it.runBonus) memberRun += Math.max(1, Math.round(it.runBonus * 0.7));
          if (it.maxHp) maxHp += Math.round(it.maxHp * 0.7);
        });

        atk += Math.min(8, memberAtk);
        spd += Math.min(6, memberSpd);
        dmgReduce += Math.min(5, memberDmgRed);
        runBonus += Math.min(4, memberRun);
      });

      return { atk, spd, maxHp, runBonus, dmgReduce, medBonus };
    }

    function getTotalAtk() {
      let bonus = getPartyAndGearModifiers().atk;
      Object.values(game.equipped).forEach(eq => {
        if (eq && ITEMS_DB[eq.id]?.atk) bonus += ITEMS_DB[eq.id].atk;
      });
      const pen = getNeedStatPenalties().atkPen;
      return Math.max(3, game.baseAtk + bonus - pen);
    }

    function getTotalSpd() {
      let bonus = getPartyAndGearModifiers().spd;
      Object.values(game.equipped).forEach(eq => {
        if (eq && ITEMS_DB[eq.id]?.spd) bonus += ITEMS_DB[eq.id].spd;
      });
      const pen = getNeedStatPenalties().spdPen;
      return Math.max(3, game.baseSpd + bonus - pen);
    }

    function getTotalMaxHp() {
      let bonus = getPartyAndGearModifiers().maxHp;
      Object.values(game.equipped).forEach(eq => {
        if (eq && ITEMS_DB[eq.id]?.maxHp) bonus += ITEMS_DB[eq.id].maxHp;
      });
      return game.baseMaxHp + bonus;
    }

    function getEquipCombatModifiers() {
      const pgMod = getPartyAndGearModifiers();
      let fightBonus = 0;
      let runBonus = pgMod.runBonus;
      let dmgReduce = pgMod.dmgReduce;
      let moveCostMult = 1.0;
      let bleedResist = 0;

      Object.values(game.equipped).forEach(eq => {
        const it = eq ? ITEMS_DB[eq.id] : null;
        if (!it) return;
        if (it.fightBonus) fightBonus += it.fightBonus;
        if (it.runBonus) runBonus += it.runBonus;
        if (it.dmgReduce) dmgReduce += it.dmgReduce;
        if (it.moveCostMult) moveCostMult *= it.moveCostMult;
        if (it.bleedResist) bleedResist += it.bleedResist;
      });

      if (getScenario()?.role === "Sinh viên") runBonus += 2;
      return { fightBonus, runBonus, dmgReduce, moveCostMult, bleedResist };
    }

    function getClearLootStaminaCost() {
      const diff = getDifficultyConfig();
      const partyMult = getPartyStaminaMultiplier();
      return Math.max(4, Math.round(14 * 0.4 * diff.staminaCostMult * partyMult));
    }

    function randInt(min, max) {
      return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    function randQuickDurationMs() {
      return Math.round((0.5 + Math.random() * 1.0) * 1000);
    }

    function formatClock(mins) {
      const clamped = Math.max(0, Math.min(1440, mins));
      const h = Math.floor(clamped / 60);
      const m = clamped % 60;
      return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    }

    function getTimeSlot(mins) {
      if (mins < 1140) return "day";
      if (mins < 1320) return "dusk";
      return "night";
    }

    function getPhaseLabel(mins) {
      const slot = getTimeSlot(mins);
      if (slot === "day") return "BAN NGÀY";
      if (slot === "dusk") return "HOÀNG HÔN";
      return "BAN ĐÊM";
    }

    function isNightTime() { return getTimeSlot(game.minutes) === "night"; }
    function isDuskOrNight() { return game.minutes >= 1140; }
    function canSleepOvernight() { return game.minutes >= 1200; }

    function getDayEraInfo(day) {
      if (day <= 7) {
        return { bases: { 1: 12, 2: 15, 3: 18 }, dayStep: Math.floor((day - 1) * 0.5), timeMod: { day: 0, dusk: 1, night: 4 } };
      }
      if (day <= 15) {
        return { bases: { 1: 17, 2: 21, 3: 25 }, dayStep: Math.floor((day - 8) * 0.6), timeMod: { day: 0, dusk: 2, night: 5 } };
      }
      if (day <= 30) {
        return { bases: { 1: 24, 2: 29, 3: 34 }, dayStep: Math.floor((day - 16) * 0.5), timeMod: { day: 0, dusk: 2, night: 6 } };
      }
      return { bases: { 1: 32, 2: 38, 3: 44 }, dayStep: Math.floor((day - 31) * 0.4), timeMod: { day: 0, dusk: 3, night: 7 } };
    }

    function getNodeRiskVal(node) {
      return TIER_META[node.tier]?.riskVal || 2;
    }

    function calcEnemyPower(node, extraMod = 0) {
      const era = getDayEraInfo(game.day);
      const slot = getTimeSlot(game.minutes);
      const diff = getDifficultyConfig();
      const riskVal = getNodeRiskVal(node);
      const base = era.bases[riskVal] || 15;
      const tierBonus = node.tier === "purple" ? 3 : (node.tier === "red" ? 1 : 0);
      const mapBonus = node.map === 2 ? 2 : 0;
      const partyScale = game.party.length * 1.5;
      const raw = base + tierBonus + mapBonus + partyScale + era.dayStep + era.timeMod[slot] + extraMod + diff.enemyPowerFlat;
      return Math.max(5, Math.round(raw * diff.enemyPowerMult));
    }

    function getNode(id) { return getAllActiveNodes().find(n => n.id === id); }
    function findEdge(a, b) {
      const nodeA = getNode(a);
      const nodeB = getNode(b);
      if (!nodeA || !nodeB || !isNodeVisible(nodeA) || !isNodeVisible(nodeB)) return null;
      return getAllActiveEdges().find(e => (e[0] === a && e[1] === b) || (e[1] === a && e[0] === b));
    }

    function calcStaminaCost(km) {
      const spd = getTotalSpd();
      const diff = getDifficultyConfig();
      const { moveCostMult } = getEquipCombatModifiers();
      const partyMult = getPartyStaminaMultiplier();
      const spdBonus = spd >= 17 ? 0.90 : (spd <= 12 ? 1.08 : 1.0);
      const slot = getTimeSlot(game.minutes);
      const timeMult = slot === "night" ? 1.25 : (slot === "dusk" ? 1.1 : 1.0);
      return Math.max(5, Math.round(km * 16 * 0.4 * spdBonus * moveCostMult * partyMult * timeMult * diff.staminaCostMult));
    }

    function processBleedingTick(staminaSpent, actionName) {
      const bleedLoss = Math.max(3, Math.round(staminaSpent * 0.55));

      if (game.bleeding) {
        game.baseHp = Math.max(0, game.baseHp - bleedLoss);
        addLog(`Vết thương chảy máu khi ${actionName} (tốn ${staminaSpent} TL): mất -${bleedLoss} Máu!`);
      }

      const deadCompanions = [];
      game.party.forEach(member => {
        if (!member.bleeding) return;
        const npcInfo = NPC_COMPANIONS_DB.find(n => n.id === member.id);
        const npcBleedDmg = Math.max(4, Math.round(staminaSpent * 0.70));
        member.hp = Math.max(0, member.hp - npcBleedDmg);
        member.bleedActions = (member.bleedActions || 0) + 1;

        if (member.hp <= 0 || member.bleedActions >= 4) {
          deadCompanions.push(member);
          addLog(`Đồng hành ${npcInfo ? npcInfo.name : "NPC"} tử vong vì mất máu quá lâu và rời đội!`);
        } else {
          addLog(`Đồng hành ${npcInfo ? npcInfo.name : "NPC"} chảy máu (-${npcBleedDmg} Máu, ${member.hp}/${member.maxHp} HP — mức ${member.bleedActions}/4).`);
        }
      });

      if (deadCompanions.length > 0) {
        const deadIds = new Set(deadCompanions.map(d => d.id));
        game.party = game.party.filter(m => !deadIds.has(m.id));
        if (game.baseHp > getTotalMaxHp()) game.baseHp = getTotalMaxHp();
      }
    }

    function rollInflictBleeding(baseChance, isFleeing = false) {
      const hasArmor = Boolean(game.equipped.armor);
      const { bleedResist } = getEquipCombatModifiers();
      let finalChance = hasArmor ? Math.max(0.08, baseChance - bleedResist) : Math.min(0.92, baseChance + 0.22);
      if (isFleeing) finalChance *= 0.85;

      let playerGotBleed = false;
      if (!game.bleeding && Math.random() < finalChance) {
        game.bleeding = true;
        playerGotBleed = true;
      }

      const newlyBleedingNpcs = [];
      game.party.forEach(member => {
        const npcInfo = NPC_COMPANIONS_DB.find(n => n.id === member.id);
        const sideDmg = randInt(5, 11);
        member.hp = Math.max(1, member.hp - sideDmg);
        if (!member.bleeding && Math.random() < (baseChance * 0.85)) {
          member.bleeding = true;
          member.bleedActions = 0;
          if (npcInfo) newlyBleedingNpcs.push(npcInfo.name);
        }
      });

      return { playerGotBleed, newlyBleedingNpcs, hasArmor };
    }

    function checkNodeRespawns() {
      checkDailyAirdropEvent();
      let respawnedNames = [];
      NODES.forEach(node => {
        if (node.id === game.currentId || node.futureLocked || node.loot <= 0) return;
        syncNodeAggregates(node.id);
        const left = game.lootLeft[node.id];
        if (left < node.loot) {
          const refDay = game.lastResetDay[node.id] || 1;
          const elapsed = game.day - refDay;
          if (elapsed >= node.loot) {
            const floors = getNodeFloors(node);
            floors.forEach((fl, idx) => {
              const k = getFloorKey(node.id, idx);
              const curF = game.floorLootLeft[k] || 0;
              if (curF < fl.loot) {
                const addL = Math.max(1, Math.round(fl.loot * 0.5));
                game.floorLootLeft[k] = Math.min(fl.loot, curF + addL);
                game.floorCleared[k] = false;
              }
            });
            syncNodeAggregates(node.id);
            game.lastResetDay[node.id] = game.day;
            respawnedNames.push(`${node.name}`);
          }
        }
      });
      if (respawnedNames.length > 0) {
        addLog(`Một số khu vực đã tái xuất hiện vật tư sau nhiều ngày: ${respawnedNames.join(", ")}.`);
      }
    }

    function addLog(msg) {
      const line = `[N${game.day} • ${formatClock(game.minutes)}] ${msg}`;
      game.logs.unshift(line);
      if (game.logs.length > 70) game.logs.length = 70;
      if (game.activeSheet === "log") {
        game.unreadLogCount = 0;
        renderSheetContent();
      } else {
        game.unreadLogCount = (game.unreadLogCount || 0) + 1;
      }
      const badge = document.getElementById("logBadgeCount");
      if (badge) {
        badge.textContent = game.unreadLogCount;
        badge.classList.toggle("hidden", game.unreadLogCount <= 0);
      }
    }

    function applyCombatEquipDurabilityLoss() {
      const brokenNames = [];
      const damagedNotes = [];

      EQUIP_SLOT_META.forEach(meta => {
        if (meta.key === "bag") return;
        const eq = game.equipped[meta.key];
        if (!eq) return;
        if (Math.random() < 0.50) {
          eq.durability -= 1;
          const item = ITEMS_DB[eq.id];
          if (eq.durability <= 0) {
            game.equipped[meta.key] = null;
            brokenNames.push(item.name);
          } else {
            damagedNotes.push(`${item.name} (${eq.durability}/${eq.maxDurability})`);
          }
        }
      });

      game.party.forEach(member => {
        const npc = NPC_COMPANIONS_DB.find(n => n.id === member.id);
        const prefix = npc ? npc.name : "Đồng hành";
        if (!member.gear) return;
        ["slot1", "slot2"].forEach(sKey => {
          const eq = member.gear[sKey];
          if (!eq) return;
          if (Math.random() < 0.50) {
            eq.durability -= 1;
            const item = ITEMS_DB[eq.id];
            if (eq.durability <= 0) {
              member.gear[sKey] = null;
              brokenNames.push(`${prefix}: ${item.name}`);
            } else {
              damagedNotes.push(`${prefix}: ${item.name} (${eq.durability}/${eq.maxDurability})`);
            }
          }
        });
      });

      if (game.baseHp > getTotalMaxHp()) game.baseHp = getTotalMaxHp();
      if (brokenNames.length > 0) addLog(`Trang bị hết độ bền (0) và đã vỡ hỏng: ${brokenNames.join(", ")}!`);
      if (damagedNotes.length > 0) addLog(`Va chạm làm giảm độ bền trang bị: ${damagedNotes.join(", ")}.`);
      return { brokenNames, damagedNotes };
    }


    function checkGameOver(customDeathReason = null) {
      if (game.baseHp > 0) return false;
      const sc = getScenario();
      const reason = customDeathReason || `Thân phận ${sc.role} xuất phát từ ${sc.locationName} đã gục ngã vào Ngày ${game.day} lúc ${formatClock(game.minutes)} (Máu về 0).`;
      returnToStartScreenOnDeath(reason);
      return true;
    }

    function applyNeedsDecayPerHour(hoursPassed) {
      if (hoursPassed <= 0) return;
      let totalDmg = 0;
      const reasons = [];

      if (game.hunger < 15) {
        const hDmg = (game.hunger <= 0 ? 6 : 3) * hoursPassed;
        totalDmg += hDmg;
        reasons.push(game.hunger <= 0 ? "đói cạn" : "đói lả");
      }
      if (game.thirst < 15) {
        const tDmg = (game.thirst <= 0 ? 7 : 4) * hoursPassed;
        totalDmg += tDmg;
        reasons.push(game.thirst <= 0 ? "khát cạn" : "khát khô");
      }

      if (totalDmg > 0) {
        game.baseHp = Math.max(0, game.baseHp - totalDmg);
        addLog(`Đang ${reasons.join(" & ")} trong ${hoursPassed} giờ: tuột -${totalDmg} Máu!`);
      }
    }

    function advanceTime(addedMinutes, sourceNote = "") {
      game.minutes += addedMinutes;
      game.hungerStarveAccumMins = (game.hungerStarveAccumMins || 0) + addedMinutes;

      const hoursPassed = Math.floor(game.hungerStarveAccumMins / 60);
      if (hoursPassed >= 1) {
        game.hungerStarveAccumMins %= 60;
        applyNeedsDecayPerHour(hoursPassed);
      }

      if (game.minutes >= 1440) {
        game.minutes = 1440;
        game.stamina = Math.max(0, game.stamina - 8);
        game.hunger = Math.max(0, game.hunger - 6);
        game.thirst = Math.max(0, game.thirst - 8);
        addLog(`Đã sang nửa đêm (24:00) ${sourceNote ? "khi " + sourceNote : ""}: mất thêm 8 TL, 6 Độ no, 8 Độ khát.`);
      }

      if (processInfectionTimers(addedMinutes)) return;

      renderAllMap();
      saveGame();
      checkGameOver(`Bạn kiệt sức vì đói khát và mất máu vào Ngày ${game.day} lúc ${formatClock(game.minutes)}.`);
    }


    function updateHUD() {
      const sc = getScenario();
      if (!sc) return;
      const phase = getPhaseLabel(game.minutes);
      const slot = getTimeSlot(game.minutes);
      const totalMaxHp = getTotalMaxHp();
      if (game.baseHp > totalMaxHp) game.baseHp = totalMaxHp;

      document.getElementById("hudRoleLabel").textContent = `${sc.role} - ${game.playerName || "Người Sống Sót"}`;

      const clockChip = document.getElementById("hudClockChip");
      clockChip.textContent = `N${game.day} • ${formatClock(game.minutes)} (${phase})`;
      clockChip.className = isDuskOrNight() ? "clock-chip night" : "clock-chip";

      const infChipHtml = game.infected
        ? `<div class="stat-chip hp" style="border-color:var(--danger); color:var(--danger);">☣ Virus<strong>${formatInfectionCountdown(game.infectedRemainingMins)}</strong></div>`
        : "";

      document.getElementById("hudStats").innerHTML = `
        <div class="stat-chip hp">Máu<strong>${game.baseHp}/${totalMaxHp}</strong></div>
        <div class="stat-chip sta">TL<strong>${game.stamina}/${game.maxStamina}</strong></div>
        <div class="stat-chip hun">No<strong>${game.hunger}</strong></div>
        <div class="stat-chip thi">Khát<strong>${game.thirst}</strong></div>
        <div class="stat-chip">Đánh<strong>${getTotalAtk()}</strong></div>
        <div class="stat-chip">Tốc<strong>${getTotalSpd()}</strong></div>
        ${infChipHtml}
      `;

      document.getElementById("dockBagLabel").textContent = `Túi ${getUsedBagSlots()}/${getMaxBagSlots()}`;
      document.getElementById("dockPartyLabel").textContent = `Đội ${game.party.length}/2`;
      const unread = game.unreadLogCount || 0;
      const logBadge = document.getElementById("logBadgeCount");
      if (logBadge) {
        logBadge.textContent = unread;
        logBadge.classList.toggle("hidden", unread <= 0);
      }

      const bleedBtn = document.getElementById("btnQuickBandage");
      if (bleedBtn) {
        bleedBtn.classList.toggle("hidden", !game.bleeding);
        const hasAnyMed = countItemInBag("temp_bandage") > 0 || countItemInBag("bandage") > 0 || countItemInBag("medkit") > 0;
        bleedBtn.textContent = hasAnyMed ? "⚠ Cầm máu!" : "⚠ Hết băng!";
      }

      const vp = document.getElementById("mapViewport");
      if (vp) {
        vp.classList.toggle("dusk-mode", slot === "dusk");
        vp.classList.toggle("night-mode", slot === "night");
        vp.classList.toggle("ind-theme", game.viewingMap === 2);
      }
      renderOutsideBadgeStrip();
      updateSoundButtons();
    }

    function openSettingsModal() {
      SoundManager.playClick();
      game.difficulty = "easy";
      const diffOptions = Object.entries(DIFFICULTY_CONFIGS).map(([k, cfg]) => {
        const isLocked = k !== "easy";
        return `<option value="${k}" ${game.difficulty === k ? "selected" : ""} ${isLocked ? "disabled" : ""}>${cfg.label}${isLocked ? " (Đang khóa)" : ""}</option>`;
      }).join("");

      const rerollRowHtml = game.scenarioId ? `
        <div class="setting-row">
          <span><strong>Nhân vật hiện tại:</strong></span>
          <button class="btn btn-warn" id="modalRecreateCharBtn">Tạo lại nhân vật mới</button>
        </div>
      ` : "";

      showModal({
        title: "Cài Đặt Hệ Thống & Âm Thanh",
        desc: "Tùy chỉnh âm thanh, độ khó và quản lý nhân vật.",
        extraHtml: `
          <div class="setting-row">
            <span><strong>Âm thanh & Nhạc nền:</strong></span>
            <button class="btn ${SoundManager.muted ? "btn-warn" : "btn-ok"}" id="modalMuteBtn">
              ${SoundManager.muted ? "🔇 Đang Tắt — Bấm Bật" : "🔊 Đang Bật — Bấm Tắt"}
            </button>
          </div>
          <div class="setting-row">
            <span><strong>Mức âm lượng:</strong></span>
            <select class="setting-select" id="modalVolSelect">
              <option value="0.15" ${SoundManager.volume <= 0.16 ? "selected" : ""}>Nhỏ (15%)</option>
              <option value="0.35" ${SoundManager.volume > 0.16 && SoundManager.volume <= 0.4 ? "selected" : ""}>Vừa (35%)</option>
              <option value="0.65" ${SoundManager.volume > 0.4 ? "selected" : ""}>Lớn (65%)</option>
            </select>
          </div>
          <div class="setting-row">
            <span><strong>Độ khó hiện tại:</strong></span>
            <select class="setting-select" id="modalDiffSelect">
              ${diffOptions}
            </select>
          </div>
          ${rerollRowHtml}
        `,
        modalStyle: "info-modal",
        buttons: [
          {
            label: "Lưu & Đóng",
            cls: "btn-primary",
            onClick: () => {
              const volSel = document.getElementById("modalVolSelect");
              const diffSel = document.getElementById("modalDiffSelect");
              if (volSel) SoundManager.volume = parseFloat(volSel.value) || 0.35;
              if (diffSel && diffSel.value === "easy") game.difficulty = "easy";
              SoundManager.playClick();
              hideModal();
              if (game.scenarioId) {
                renderAllMap();
                saveGame();
              }
            }
          }
        ]
      });

      const mBtn = document.getElementById("modalMuteBtn");
      if (mBtn) {
        mBtn.onclick = () => {
          SoundManager.toggleMute();
          mBtn.className = `btn ${SoundManager.muted ? "btn-warn" : "btn-ok"}`;
          mBtn.textContent = SoundManager.muted ? "🔇 Đang Tắt — Bấm Bật" : "🔊 Đang Bật — Bấm Tắt";
        };
      }

      const recreateBtn = document.getElementById("modalRecreateCharBtn");
      if (recreateBtn) {
        recreateBtn.onclick = () => {
          SoundManager.playClick();
          hideModal();
          closeSheet();
          openNameSetupScreen();
        };
      }
    }

    function openNameSetupScreen() {
      SoundManager.playClick();
      document.getElementById("startScreen").classList.add("hidden");
      document.getElementById("prologueScreen").classList.add("hidden");
      document.getElementById("mapScreen").classList.add("hidden");
      document.getElementById("modalBackdrop").classList.add("hidden");
      const nameScreen = document.getElementById("nameScreen");
      const inputEl = document.getElementById("playerNameInput");
      if (inputEl) inputEl.value = "";
      nameScreen.classList.remove("hidden");
      if (inputEl) setTimeout(() => inputEl.focus(), 40);
    }

    function startNewRun(customName = null) {
      SoundManager.ensureCtx();
      SoundManager.playClick();
      SoundManager.startAmbient();
      clearSavedGame();

      const trimmedName = (customName !== null ? customName : (document.getElementById("playerNameInput")?.value || "")).trim();
      game.playerName = trimmedName || "Người Sống Sót";

      const sc = SCENARIOS[Math.floor(Math.random() * SCENARIOS.length)];
      game.difficulty = "easy";
      game.godMode = false;
      game.scenarioId = sc.id;
      game.inMap = false;
      game.activeSheet = null;
      game.prologueStageIdx = 0;
      game.prologueLogs = [];
      game.day = 1;
      game.minutes = 420;
      game.hungerStarveAccumMins = 0;
      game.baseHp = sc.stats.hp;
      game.baseMaxHp = sc.stats.maxHp;
      game.bleeding = false;
      game.infected = false;
      game.infectedRemainingMins = 0;
      game.stamina = sc.stats.stamina;
      game.maxStamina = sc.stats.maxStamina;
      game.hunger = sc.stats.hunger;
      game.thirst = sc.stats.thirst;
      game.baseAtk = sc.stats.atk;
      game.baseSpd = sc.stats.spd;

      const sKnife = ITEMS_DB.starter_knife;
      const sShirt = ITEMS_DB.starter_shirt;
      const sShoes = ITEMS_DB.starter_shoes;
      game.equipped = {
        weapon: { id: "starter_knife", durability: sKnife.maxDurability, maxDurability: sKnife.maxDurability },
        armor:  { id: "starter_shirt", durability: sShirt.maxDurability, maxDurability: sShirt.maxDurability },
        gear:   { id: "starter_shoes", durability: sShoes.maxDurability, maxDurability: sShoes.maxDurability },
        bag:    null
      };
      game.baseHp = getTotalMaxHp();

      game.party = [];
      game.viewingMap = 1;
      game.currentId = sc.locationId;
      game.selectedId = sc.locationId;
      game.currentFloorIdx = 0;
      game.floorLootLeft = {};
      game.floorCleared = {};
      game.lootLeft = {};
      game.cleared = {};
      game.lastResetDay = {};
      game.inventory = [];
      game.logs = [];
      game.unreadLogCount = 0;
      game.quest = {
        started: false,
        radioRevealed: false,
        radioClearedOnce: false,
        genRecipeUnlocked: false,
        genCrafted: false,
        fuelRecipeUnlocked: false,
        fuelCanCrafted: false,
        fuelPumped: false,
        hwRevealed: false,
        circuitFound: false,
        radioRepaired: false,
        highwayRevealed: false,
        map2Unlocked: false,
        claimedMainIds: [],
        unlockedExtraCount: 1,
        autoAnnouncedSteps: []
      };
      game.stats = {
        surveyedNodeIds: [],
        clearedOrangeRedIds: [],
        combatsCount: 0,
        craftedCount: 0,
        stationCraftedCount: 0,
        zombiesKilled: 0,
        banditsKilled: 0,
        hordesWon: 0,
        deepLootsCount: 0,
        recruitedCount: 0
      };
      game.achievements = {
        points: { survival: 0, combat: 0, craft: 0 },
        unlockedIds: [],
        unlockMeta: {},
        branchHighest: { survival: null, combat: null, craft: null }
      };
      game.sideGoals = {
        activeList: [],
        nextPoolIdx: 0
      };
      game.airdrop = {
        activeNode: null,
        extraEdges: [],
        nextEligibleDay: 1,
        clearedGuard: false,
        looted: false,
        lastCheckedDay: 0
      };
      game.hordeCooldowns = {};
      game.impactCooldowns = {};
      ensureRunStatsInit();
      game.seenDayMilestones = [];

      NODES.forEach(n => {
        if (n.futureLocked) return;
        const floors = getNodeFloors(n);
        floors.forEach((fl, idx) => {
          const k = getFloorKey(n.id, idx);
          game.floorLootLeft[k] = fl.loot;
          game.floorCleared[k] = false;
        });
        syncNodeAggregates(n.id);
        game.lastResetDay[n.id] = 1;
      });

      addItem("bottled_water", 1);
      addItem("bread", 1);
      if (sc.role === "Giám đốc") {
        addItem("medkit", 1);
        addItem("canned", 1);
      } else if (sc.role === "Bác sĩ" || sc.role === "Y tá") {
        addItem("bandage", 1);
      } else if (sc.role === "Cảnh sát") {
        const batonMeta = ITEMS_DB.baton;
        game.equipped.weapon = { id: "baton", durability: batonMeta.maxDurability, maxDurability: batonMeta.maxDurability };
      } else if (sc.role === "Công nhân") {
        game.baseAtk += 3;
      }

      document.getElementById("startScreen").classList.add("hidden");
      document.getElementById("nameScreen").classList.add("hidden");
      document.getElementById("mapScreen").classList.add("hidden");
      document.getElementById("modalBackdrop").classList.add("hidden");
      document.getElementById("prologueScreen").classList.remove("hidden");

      renderPrologueStage();
      saveGame();
    }

    function resumeSavedRun() {
      SoundManager.ensureCtx();
      SoundManager.playClick();
      SoundManager.startAmbient();

      if (!loadSavedGame()) {
        startNewRun();
        return;
      }
      document.getElementById("startScreen").classList.add("hidden");
      document.getElementById("modalBackdrop").classList.add("hidden");

      if (!game.inMap) {
        document.getElementById("mapScreen").classList.add("hidden");
        document.getElementById("prologueScreen").classList.remove("hidden");
        renderPrologueStage();
      } else {
        document.getElementById("prologueScreen").classList.add("hidden");
        document.getElementById("mapScreen").classList.remove("hidden");
        renderAllMap();
        setTimeout(() => MapCam.focusCurrentNode(false), 40);
      }
    }

    function renderPrologueStage() {
      const sc = getScenario();
      const stage = sc.stages[game.prologueStageIdx];

      document.getElementById("proBadge").textContent = `BỐI CẢNH: ${sc.locationName.toUpperCase()}`;
      document.getElementById("proHeading").textContent = `Thân phận: ${sc.role}`;
      document.getElementById("proStatsLine").textContent = `Máu ${game.baseHp}/${getTotalMaxHp()} • TL ${game.stamina} • No ${game.hunger} • Khát ${game.thirst} • Đánh ${getTotalAtk()} • Tốc ${getTotalSpd()}`;
      document.getElementById("proAdvantage").textContent = sc.pro;
      document.getElementById("proDisadvantage").textContent = sc.con;

      const histBox = document.getElementById("proHistoryBox");
      if (game.prologueLogs.length > 0) {
        histBox.classList.remove("hidden");
        histBox.innerHTML = game.prologueLogs.map(line => `<div>✓ ${line}</div>`).join("");
      } else {
        histBox.classList.add("hidden");
        histBox.innerHTML = "";
      }

      document.getElementById("proStory").innerHTML = `
        <div class="stage-pill">${stage.label}</div>
        <div>${stage.text}</div>
      `;

      document.getElementById("proActions").innerHTML = `
        <button class="btn btn-danger" id="btnProFight">${stage.fightLabel}</button>
        <button class="btn btn-warn" id="btnProRun">${stage.runLabel}</button>
      `;

      document.getElementById("btnProFight").onclick = () => resolvePrologueStage("fight");
      document.getElementById("btnProRun").onclick = () => resolvePrologueStage("run");
    }

    function resolvePrologueStage(mode) {
      const sc = getScenario();
      const stage = sc.stages[game.prologueStageIdx];
      const { fightBonus, runBonus } = getEquipCombatModifiers();
      game.minutes += 20;

      let stepOutcome = "";
      if (mode === "fight") {
        SoundManager.playCombatHit();
        const roll = randInt(-3, 4);
        const score = getTotalAtk() + Math.floor(game.stamina / 25) + fightBonus + roll;
        applyCombatEquipDurabilityLoss();
        if (score >= stage.danger) {
          game.stamina = Math.max(0, game.stamina - 8);
          stepOutcome = `${stage.winText} (-8 Thể lực)`;
        } else {
          const gap = stage.danger - score;
          const severe = gap >= 4;
          const dmg = severe ? 16 : 9;
          game.baseHp = Math.max(0, game.baseHp - dmg);
          game.stamina = Math.max(0, game.stamina - 11);
          const bleedRes = rollInflictBleeding(severe ? 0.55 : 0.30, false);
          if (checkGameOver(`Bạn gục ngã tại ${stage.label} vì vết thương quá nặng.`)) return;
          const levelText = severe ? "BỊ THƯƠNG NẶNG" : "BỊ THƯƠNG NHẸ";
          const bleedText = bleedRes.playerGotBleed ? " + CHẢY MÁU!" : "";
          stepOutcome = `Bạn ${levelText}${bleedText} (-${dmg} Máu, -11 Thể lực) nhưng vẫn vượt qua chặng này.`;
        }
      } else {
        SoundManager.playMove();
        const roll = randInt(-2, 5);
        const score = getTotalSpd() + Math.floor(game.stamina / 25) + runBonus + roll;
        if (score >= stage.danger) {
          game.stamina = Math.max(0, game.stamina - 6);
          stepOutcome = stage.escapeText;
        } else {
          const gap = stage.danger - score;
          const severe = gap >= 4;
          const dmg = severe ? 13 : 7;
          game.baseHp = Math.max(0, game.baseHp - dmg);
          game.stamina = Math.max(0, game.stamina - 10);
          const bleedRes = rollInflictBleeding(severe ? 0.45 : 0.22, true);
          if (checkGameOver(`Bạn kiệt sức và gục ngã khi cố thoát khỏi ${stage.label}.`)) return;
          const levelText = severe ? "BỊ THƯƠNG NẶNG" : "XÂY XÁT NHẸ";
          const bleedText = bleedRes.playerGotBleed ? " + CHẢY MÁU!" : "";
          stepOutcome = `Thoát không trọn vẹn: bạn ${levelText}${bleedText} (-${dmg} Máu, -10 Thể lực) nhưng đã qua được chặng này.`;
        }
      }

      game.prologueLogs.push(stepOutcome);
      game.prologueStageIdx += 1;

      if (game.prologueStageIdx < sc.stages.length) {
        renderPrologueStage();
        saveGame();
      } else {
        finishPrologue(stepOutcome);
      }
    }

    function finishPrologue(lastOutcomeText) {
      const sc = getScenario();
      const histBox = document.getElementById("proHistoryBox");
      histBox.classList.remove("hidden");
      histBox.innerHTML = game.prologueLogs.map(line => `<div>✓ ${line}</div>`).join("");

      document.getElementById("proStory").innerHTML = `
        <div class="stage-pill">ĐÃ THOÁT RA NGOÀI ĐƯỜNG PHỐ</div>
        <div><strong>Chặng cuối:</strong> ${lastOutcomeText}</div>
        <div style="margin-top:8px; color:var(--warn); font-size:12.5px;">
          * Lưu ý: Bấm trực tiếp vào các địa điểm trên bản đồ vệ tinh để xem thông tin, di chuyển hoặc khảo sát lục soát.
        </div>
      `;
      document.getElementById("proActions").innerHTML = `<button class="btn btn-primary" id="btnEnterMap">MỞ BẢN ĐỒ VỆ TINH THÀNH PHỐ</button>`;
      document.getElementById("btnEnterMap").onclick = () => {
        SoundManager.playClick();
        game.inMap = true;
        document.getElementById("prologueScreen").classList.add("hidden");
        document.getElementById("mapScreen").classList.remove("hidden");
        game.logs = [];
        addLog(`Thoát khỏi ${sc.locationName} (${sc.role}). Mở bản đồ vệ tinh.`);
        checkDailyAirdropEvent();
        renderAllMap();
        setTimeout(() => MapCam.focusCurrentNode(false), 40);
        saveGame();
      };
      saveGame();
    }

    // QUẢN LÝ TÚI NHỎ (MẶC ĐỊNH 8 Ô + Ô GẮN BALO)

    function renderMapSwitcher() {
      const tab1 = document.getElementById("tabMap1");
      const tab2 = document.getElementById("tabMap2");
      const sat1 = document.getElementById("satLayerMap1");
      const sat2 = document.getElementById("satLayerMap2");

      tab1.classList.toggle("active", game.viewingMap === 1);
      tab2.classList.toggle("active", game.viewingMap === 2);
      tab2.classList.toggle("hidden", !game.quest.highwayRevealed);
      tab2.textContent = "Khu 2: Công Nghiệp";

      if (game.viewingMap === 1) {
        sat1.classList.remove("hidden");
        sat2.classList.add("hidden");
      } else {
        sat1.classList.add("hidden");
        sat2.classList.remove("hidden");
      }
    }

    function renderMapCanvas() {
      renderMapSwitcher();
      const nodesLayer = document.getElementById("nodesLayer");
      const svg = document.getElementById("edgesSvg");
      nodesLayer.innerHTML = "";

      const visibleNodes = getAllActiveNodes().filter(n => n.map === game.viewingMap && isNodeVisible(n));
      const visibleIds = new Set(visibleNodes.map(n => n.id));

      svg.innerHTML = getAllActiveEdges().filter(([aId, bId]) => visibleIds.has(aId) && visibleIds.has(bId)).map(([aId, bId]) => {
        const a = getNode(aId);
        const b = getNode(bId);
        const active = (aId === game.currentId || bId === game.currentId);
        const isDropEdge = aId === "airdrop_supply_node" || bId === "airdrop_supply_node";
        return `
          <line x1="${a.x}%" y1="${a.y}%" x2="${b.x}%" y2="${b.y}%"
            stroke="${isDropEdge ? "#f59e0b" : (active ? "#34d399" : "#64748b")}"
            stroke-width="${active || isDropEdge ? "2.6" : "1.5"}"
            stroke-dasharray="${active ? "none" : "5 4"}"
            opacity="${active || isDropEdge ? "0.95" : "0.55"}" />
        `;
      }).join("");

      visibleNodes.forEach(node => {
        if (!node.futureLocked) syncNodeAggregates(node.id);

        if (node.id === game.currentId) {
          const radar = document.createElement("div");
          radar.className = "radar-pulse-wrap";
          radar.style.left = `${node.x}%`;
          radar.style.top = `${node.y}%`;
          radar.innerHTML = `<div class="radar-ring"></div><div class="radar-ring ring-2"></div>`;
          nodesLayer.appendChild(radar);
        }

        const btn = document.createElement("button");
        btn.className = `node-btn tier-${node.tier}`;
        if (node.futureLocked) btn.classList.add("locked-node");
        if (node.id === game.currentId) btn.classList.add("current");
        if (node.id === game.selectedId) btn.classList.add("selected");
        if (findEdge(game.currentId, node.id)) btn.classList.add("reachable");

        btn.style.left = `${node.x}%`;
        btn.style.top = `${node.y}%`;
        btn.textContent = node.isAirdrop ? `🚁 ${node.name}` : (node.futureLocked ? `${node.name} 🔒` : node.name);

        btn.onclick = (e) => {
          e.stopPropagation();
          if (MapCam.movedDist > 8) return;
          SoundManager.playClick();
          game.selectedId = node.id;
          renderMapCanvas();
          openSheet("node");
        };
        nodesLayer.appendChild(btn);
      });
    }

    function buildNodeInfoHtml(node) {
      if (!node.futureLocked) syncNodeAggregates(node.id);

      const diff = getDifficultyConfig();
      const isHere = node.id === game.currentId;
      const edge = findEdge(game.currentId, node.id);
      const km = edge ? edge[2] : null;
      const cost = km !== null ? calcStaminaCost(km) : null;
      const actionStaCost = getClearLootStaminaCost();
      const slot = getTimeSlot(game.minutes);
      const moveMins = km !== null
        ? Math.max(40, Math.round(km * 48) + (slot === "night" ? 20 : (slot === "dusk" ? 10 : 0)))
        : null;

      const estEnemy = calcEnemyPower(node);
      const allowOvernight = canSleepOvernight();
      const tierInfo = TIER_META[node.tier] || TIER_META.blue;

      const ctx = getActiveFloorContext(node);
      const isFloorCleared = node.isAirdrop ? Boolean(game.airdrop?.clearedGuard) : ctx.floorClear;
      const floorLeft = ctx.floorLeft;

      let specialQuestBtnHtml = "";
      if (isHere && node.id === "radio_1" && isFloorCleared && !game.quest.radioRepaired) {
        const hasGen = countItemInBag("crude_generator") > 0;
        const hasFuel = countItemInBag("filled_fuel_can") > 0;
        const hasCircuit = countItemInBag("circuit") > 0;
        const readyAll = hasGen && hasFuel && hasCircuit;
        specialQuestBtnHtml = `
          <button class="btn btn-transit" id="btnRepairRadio" ${readyAll ? "" : "disabled"}>
            ${readyAll
              ? "Kích Sửa Trạm Sóng (Máy phát + Xăng + Mạch)"
              : `Cần đủ: Máy phát (${hasGen ? 1 : 0}/1), Can xăng (${hasFuel ? 1 : 0}/1), Mạch (${hasCircuit ? 1 : 0}/1)`}
          </button>
        `;
      }

      if (isHere && node.id === "highway_1" && game.quest.highwayRevealed) {
        const tCost = calcStaminaCost(2.2);
        specialQuestBtnHtml += `
          <button class="btn btn-transit" id="btnGoMap2" ${game.stamina >= tCost ? "" : "disabled"}>
            Sang Khu Công Nghiệp — Khu 2 (-${tCost} TL, +60p)
          </button>
        `;
      }

      if (isHere && node.id === "ind_highway") {
        const tCost = calcStaminaCost(2.2);
        specialQuestBtnHtml += `
          <button class="btn btn-transit" id="btnGoMap1" ${game.stamina >= tCost ? "" : "disabled"}>
            Quay về Trung Tâm TP — Khu 1 (-${tCost} TL, +60p)
          </button>
        `;
      }

      if (isHere && node.id === "gas_1" && isFloorCleared && game.quest.fuelRecipeUnlocked && !isMainStepDone("mq_make_fuel")) {
        const hasEmptyCan = countItemInBag("fuel_can") > 0;
        specialQuestBtnHtml += `
          <button class="btn btn-transit" id="btnPumpGasFuel" ${hasEmptyCan ? "" : "disabled"}>
            ${hasEmptyCan ? "⛽ Bơm xăng vào Can (Dùng Can xăng rỗng)" : "Cần chế tạo Can xăng rỗng trước khi bơm"}
          </button>
        `;
      }

      if (isHere && node.craftStation && isFloorCleared) {
        specialQuestBtnHtml += `
          <button class="btn btn-ok" id="btnOpenStationCraft">
            🔨 Mở Bàn Chế Tạo Chuyên Dụng
          </button>
        `;
      }

      if (node.futureLocked) {
        return `
          <div class="info-line"><strong>Trạng thái tuyến:</strong> <span class="zone-status z-locked">Khu vực mở rộng tương lai</span></div>
          <div class="info-line"><strong>Ghi chú:</strong> ${node.supply}.</div>
        `;
      }

      let routeLine = "Không nối trực tiếp với vị trí hiện tại";
      if (node.map !== getNode(game.currentId).map) {
        routeLine = "Thuộc bản đồ khác — đi tới Đường Cao Tốc Liên Vùng";
      } else if (isHere) {
        routeLine = "Bạn đang đứng tại địa điểm này";
      } else if (edge) {
        routeLine = `${km} km • Tốn ${cost} TL • ~${moveMins} phút`;
      }

      if (!isHere) {
        return `
          <div class="info-line"><strong>Cấp độ quái:</strong> ${tierInfo.label} (Sức mạnh địch ~${estEnemy})</div>
          <div class="info-line"><strong>Lộ trình:</strong> ${routeLine}</div>
          <div class="btn-row">
            <button class="btn btn-primary" id="btnMoveNode" ${edge && game.stamina >= cost ? "" : "disabled"}>
              ${edge ? (game.stamina >= cost ? `Di chuyển đến (-${cost} TL)` : `Thiếu TL (${cost})`) : "Chưa nối đường"}
            </button>
          </div>
        `;
      }

      if (node.isAirdrop) {
        return `
          <div class="info-line"><strong>Tiếp tế trực thăng:</strong> Hòm tiếp tế quân đội (Hạ địch trước khi lục soát)</div>
          <div class="info-line"><strong>Trạng thái canh giữ:</strong> ${isFloorCleared ? `<span class="zone-status z-clear">Đã hạ lực lượng canh giữ</span>` : `<span class="zone-status z-unknown">Đang có địch mạnh canh giữ</span>`}</div>
          <div class="btn-row">
            <button class="btn btn-warn" id="btnClearNode" ${!isFloorCleared && game.stamina >= actionStaCost ? "" : "disabled"}>
              ${isFloorCleared ? "Đã dẹp địch canh giữ" : `Đánh địch canh giữ (-${actionStaCost} TL, +40p)`}
            </button>
            <button class="btn btn-ok" id="btnLootNode" ${isFloorCleared && floorLeft > 0 && game.stamina >= actionStaCost ? "" : "disabled"}>
              ${!isFloorCleared ? "Lục hòm (Khóa - chưa đánh địch)" : (floorLeft > 0 ? `Lục hòm tiếp tế (-${actionStaCost} TL, +45p)` : "Đã lấy hết (Di chuyển đi nơi khác)")}
            </button>
          </div>
        `;
      }

      const clearedRoomsCount = ctx.floors.filter((_, fIdx) => Boolean(game.floorCleared[getFloorKey(node.id, fIdx)])).length;

      const floorBarHtml = ctx.floors.length > 0
        ? `<div class="room-section-label">Không gian bên trong (${clearedRoomsCount}/${ctx.floors.length} phòng đã dọn) — Chọn phòng:</div>
           <div class="floor-bar">${ctx.floors.map((fl, fIdx) => {
            const fKey = getFloorKey(node.id, fIdx);
            const fCl = Boolean(game.floorCleared[fKey]);
            return `<button class="floor-chip ${fIdx === ctx.floorIdx ? "active" : ""} ${fCl ? "f-clear" : "f-dirty"}" data-fidx="${fIdx}">
              <span>${fIdx === ctx.floorIdx ? "▸ " : ""}${fl.label}</span>
              <span class="room-chip-meta">
                <span class="room-badge ${fCl ? "clean" : "dirty"}">${fCl ? "Đã dọn" : "Chưa dọn"}</span>
              </span>
            </button>`;
          }).join("")}</div>`
        : "";

      const statusBadge = isFloorCleared
        ? `<span class="zone-status z-clear">Đã dọn sạch (Mở khóa lục đồ)</span>`
        : `<span class="zone-status z-unknown">Chưa dọn (Cần dọn mới lục được)</span>`;

      return `
        <div class="info-line"><strong>Cấp độ quái:</strong> ${tierInfo.label} (Sức mạnh địch ~${estEnemy})</div>
        <div class="info-line"><strong>Vị trí:</strong> ${routeLine}</div>
        ${floorBarHtml}
        <div class="info-line"><strong>Phòng đang chọn:</strong> ${ctx.floor.label} — ${statusBadge}</div>
        <div class="btn-row">
          <button class="btn btn-warn" id="btnClearNode" ${!isFloorCleared && game.stamina >= actionStaCost ? "" : "disabled"}>
            ${isFloorCleared ? "Phòng đã dọn sạch" : `Dọn dẹp phòng (-${actionStaCost} TL, +40p)`}
          </button>

          <button class="btn btn-ok" id="btnLootNode" ${isFloorCleared && floorLeft > 0 && game.stamina >= actionStaCost ? "" : "disabled"}>
            ${!isFloorCleared ? "Lục phòng (Khóa - chưa dọn)" : (floorLeft > 0 ? `Lục soát phòng (-${actionStaCost} TL, +45p)` : "Phòng đã hết đồ")}
          </button>

          <button class="btn btn-primary" id="btnShortRest" ${isFloorCleared ? "" : "disabled"}>
            Nghỉ ngơi (1-3h)
          </button>

          <button class="btn btn-purple" id="btnSleepNight" ${isFloorCleared && allowOvernight ? "" : "disabled"}>
            ${allowOvernight ? `Ngủ qua đêm (+${diff.sleepStaminaGain} TL)` : "Ngủ đêm (Từ 20:00)"}
          </button>

          ${specialQuestBtnHtml}
        </div>
      `;
    }

    function bindNodeInfoEvents(node) {
      const diff = getDifficultyConfig();
      const isHere = node.id === game.currentId;
      const edge = findEdge(game.currentId, node.id);
      const km = edge ? edge[2] : null;
      const cost = km !== null ? calcStaminaCost(km) : null;
      const actionStaCost = getClearLootStaminaCost();
      const slot = getTimeSlot(game.minutes);
      const moveMins = km !== null
        ? Math.max(40, Math.round(km * 48) + (slot === "night" ? 20 : (slot === "dusk" ? 10 : 0)))
        : null;
      const ctx = getActiveFloorContext(node);

      document.querySelectorAll("button[data-fidx]").forEach(fBtn => {
        fBtn.onclick = () => {
          SoundManager.playClick();
          const newIdx = Number(fBtn.dataset.fidx);
          game.currentFloorIdx = newIdx;
          if (isHere) {
            const k = getFloorKey(node.id, newIdx);
            if (!game.floorCleared[k]) {
              addLog(`Bước sang [${ctx.floors[newIdx].label}] tại ${node.name}: phòng này chưa dọn dẹp!`);
            }
          }
          renderAllMap();
          saveGame();
        };
      });

      const pumpGasBtn = document.getElementById("btnPumpGasFuel");
      if (pumpGasBtn && !pumpGasBtn.disabled) {
        pumpGasBtn.onclick = () => {
          if (!consumeItemsByQty("fuel_can", 1)) return;
          SoundManager.playLootSuccess();
          game.quest.fuelPumped = true;
          closeSheet();
          grantItemWithBagFallback("filled_fuel_can", 1, () => {
            addLog("Bơm đầy nhiên liệu từ bồn ngầm Trạm Xăng vào can ➔ Nhận 1 Can xăng đầy!");
            advanceTime(25, "bơm xăng tại Trạm Xăng Quốc Lộ");
            syncMainQuestProgression(true);
            showModal({
              title: "⛽ Đã Bơm Đầy Can Xăng!",
              desc: "Bạn đã rút & bơm đầy nhiên liệu từ trụ bơm Trạm Xăng Quốc Lộ vào can chứa, nhận được [Can xăng đầy]!\n\nBước tiếp theo: Tới Tiệm Kim Khí & Linh Kiện để lục tìm Mạch điện tử.",
              modalStyle: "ok-modal",
              buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); } }]
            });
          });
        };
      }

      const stationBtn = document.getElementById("btnOpenStationCraft");
      if (stationBtn) {
        stationBtn.onclick = () => {
          SoundManager.playClick();
          openSheet("craft");
        };
      }

      const repairBtn = document.getElementById("btnRepairRadio");
      if (repairBtn && !repairBtn.disabled) {
        repairBtn.onclick = () => {
          if (countItemInBag("crude_generator") < 1 || countItemInBag("filled_fuel_can") < 1 || countItemInBag("circuit") < 1) return;
          consumeItemsByQty("crude_generator", 1);
          consumeItemsByQty("filled_fuel_can", 1);
          consumeItemsByQty("circuit", 1);
          SoundManager.playLootSuccess();
          game.quest.radioRepaired = true;
          game.quest.highwayRevealed = true;
          addLog("Đổ xăng chạy máy phát & lắp Mạch điện tử thành công! Trạm Phát Sóng hé lộ Đường Cao Tốc Liên Vùng!");
          closeSheet();
          advanceTime(40, "kích hoạt & sửa chữa Trạm Phát Sóng");
          syncMainQuestProgression(true);
          showModal({
            title: "Trạm Phát Sóng Đã Khôi Phục Tín Hiệu!",
            desc: "Máy phát điện thô sơ đã nổ máy và phát tín hiệu dẫn đường! Tuyến Đường Cao Tốc Liên Vùng ở rìa Đông Nam Thành Phố đã mở để tiến sang Khu 2: Khu Công Nghiệp.",
            modalStyle: "ok-modal",
            buttons: [{ label: "Đã rõ", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); } }]
          });
        };
      }

      const goMap2Btn = document.getElementById("btnGoMap2");
      if (goMap2Btn && !goMap2Btn.disabled) goMap2Btn.onclick = () => { game.reopenNodeSheetAfterAction = true; closeSheet(); handleRegionTransit(2); };

      const goMap1Btn = document.getElementById("btnGoMap1");
      if (goMap1Btn && !goMap1Btn.disabled) goMap1Btn.onclick = () => { game.reopenNodeSheetAfterAction = true; closeSheet(); handleRegionTransit(1); };

      const moveBtn = document.getElementById("btnMoveNode");
      if (moveBtn && !moveBtn.disabled) {
        moveBtn.onclick = () => { game.reopenNodeSheetAfterAction = true; closeSheet(); openMoveBoardModal(node, km, cost, moveMins); };
      }

      const clearBtn = document.getElementById("btnClearNode");
      if (clearBtn && !clearBtn.disabled) {
        clearBtn.onclick = () => {
          SoundManager.playClick();
          game.reopenNodeSheetAfterAction = true;
          closeSheet();
          game.stamina = Math.max(0, game.stamina - actionStaCost);
          game.hunger = Math.max(0, game.hunger - 4);
          game.thirst = Math.max(0, game.thirst - 5);
          game.lastResetDay[node.id] = game.day;

          if (node.isAirdrop) {
            advanceTime(40, `dẹp địch canh giữ ${node.name}`);
            if (!game.scenarioId) return;
            openCombatModal(
              node,
              `Lực lượng canh giữ hòm tiếp tế trực thăng tại ${node.full} chặn đứng bạn!`,
              {
                enemyType: Math.random() < 0.5 ? "bandit" : "zombie",
                enemyMod: 4,
                packCount: 3,
                onAfterWin: () => {
                  game.airdrop.clearedGuard = true;
                  game.floorCleared[`${node.id}__0`] = true;
                  syncNodeAggregates(node.id);
                  addLog(`Đã hạ lực lượng canh giữ tại ${node.full}! Có thể lục hòm tiếp tế.`);
                  renderAllMap();
                  saveGame();
                  return false;
                }
              }
            );
            return;
          }

          const riskVal = getNodeRiskVal(node);
          const threatChance = Math.min(0.96, diff.clearThreatChance + riskVal * diff.clearThreatRiskStep + (isNightTime() ? 0.10 : 0));
          advanceTime(40, `khảo sát ${node.name}`);
          if (!game.scenarioId) return;
          if (Math.random() < threatChance) {
            triggerZoneEvent(node, "clear");
          } else {
            onFloorClearedSuccess(node, ctx);
            reopenNodeSheetIfNeeded();
          }
        };
      }

      const lootBtn = document.getElementById("btnLootNode");
      if (lootBtn && !lootBtn.disabled) {
        lootBtn.onclick = () => { game.reopenNodeSheetAfterAction = true; closeSheet(); startLootCountdown(node, ctx, actionStaCost); };
      }

      const restBtn = document.getElementById("btnShortRest");
      if (restBtn && !restBtn.disabled) restBtn.onclick = () => { game.reopenNodeSheetAfterAction = true; closeSheet(); openRestModal(node); };

      const sleepBtn = document.getElementById("btnSleepNight");
      if (sleepBtn && !sleepBtn.disabled) {
        sleepBtn.onclick = () => {
          SoundManager.playClick();
          closeSheet();
          const remainingMinsToday = Math.max(60, 1440 - game.minutes + 390);
          game.day += 1;
          game.minutes = 390;
          game.hungerStarveAccumMins = 0;
          const staGain = diff.sleepStaminaGain;
          const hungerCost = 20;
          const thirstCost = 24;
          game.stamina = Math.min(game.maxStamina, game.stamina + staGain);

          const notes = [];
          if (game.hunger >= hungerCost) { game.hunger -= hungerCost; notes.push(`-${hungerCost} No`); }
          else { game.hunger = 0; game.baseHp = Math.max(0, game.baseHp - 10); notes.push("đói cạn (-10 Máu)"); }

          if (game.thirst >= thirstCost) { game.thirst -= thirstCost; notes.push(`-${thirstCost} Khát`); }
          else { game.thirst = 0; game.baseHp = Math.max(0, game.baseHp - 12); notes.push("khát cạn (-12 Máu)"); }

          addLog(`Ngủ qua đêm sang Ngày ${game.day} (06:30): hồi +${staGain} TL (${notes.join(", ")}).`);
          if (game.bleeding) {
            game.baseHp = Math.max(0, game.baseHp - 8);
            addLog("Vết thương chưa cầm máu rỉ máu suốt đêm (-8 Máu)!");
          }
          if (processInfectionTimers(remainingMinsToday)) return;
          checkNodeRespawns();
          updateSideGoalsProgress();
          renderAllMap();
          saveGame();
          if (!checkGameOver(`Bạn đã gục ngã trong giấc ngủ vào Ngày ${game.day}.`)) {
            const unlockedNow = checkAndUnlockAchievements(true);
            if (!unlockedNow || unlockedNow.length === 0) {
              checkDayMilestoneEvent();
            }
          }
        };
      }
    }


    function startCompactActionProgress({ title, statusText, isDanger = false, onSoundTick, onComplete }) {
      const durationMs = randQuickDurationMs();
      const totalSecStr = (durationMs / 1000).toFixed(1);
      let elapsed = 0;
      const stepMs = 50;

      if (onSoundTick) onSoundTick();

      showModal({
        title,
        desc: "",
        extraHtml: `
          <div class="compact-progress-wrap">
            <div style="font-weight:700; font-size:12.5px; color:${isDanger ? "var(--danger)" : "var(--accent)"};" id="compactTimerLabel">
              ${statusText} (${totalSecStr}s)
            </div>
            <div class="progress-track">
              <div class="progress-fill ${isDanger ? "danger-fill" : ""}" id="compactProgressFill"></div>
            </div>
          </div>
        `,
        modalStyle: isDanger ? "" : "info-modal",
        buttons: []
      });

      const timer = setInterval(() => {
        elapsed += stepMs;
        const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
        const remSec = Math.max(0, ((durationMs - elapsed) / 1000)).toFixed(1);

        const fillEl = document.getElementById("compactProgressFill");
        const lblEl = document.getElementById("compactTimerLabel");
        if (fillEl) fillEl.style.width = `${pct}%`;
        if (lblEl) lblEl.textContent = `${statusText} (${remSec}s)`;

        if (elapsed >= durationMs) {
          clearInterval(timer);
          hideModal();
          onComplete();
        }
      }, stepMs);
    }


    function renderAllMap() {
      updateHUD();
      renderMapCanvas();
      if (game.activeSheet) renderSheetContent();
    }

