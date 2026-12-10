// ============================================================
// 4/5 - ENGINE-QUESTS-BADGES.JS
// Hệ thống 3 nhánh huy hiệu thành tựu, bảng xếp hạng cá nhân, nhiệm vụ chính & mục tiêu phụ
// ============================================================

    // ============================================================
    // HỆ THỐNG ĐIỂM SINH TỒN & 9 HUY HIỆU THÀNH TỰU PHÁT QUANG
    // ============================================================
    function ensureAchievementsInit() {
      if (!game.achievements || typeof game.achievements !== "object") {
        game.achievements = {
          points: { survival: 0, combat: 0, craft: 0 },
          unlockedIds: [],
          unlockMeta: {},
          branchHighest: { survival: null, combat: null, craft: null }
        };
      }
      if (!game.achievements.points) game.achievements.points = { survival: 0, combat: 0, craft: 0 };
      if (!Array.isArray(game.achievements.unlockedIds)) game.achievements.unlockedIds = [];
      if (!game.achievements.unlockMeta) game.achievements.unlockMeta = {};
      if (!game.achievements.branchHighest) game.achievements.branchHighest = { survival: null, combat: null, craft: null };
    }

    function isAchievementConditionMet(ach) {
      ensureRunStatsInit();
      ensureAchievementsInit();
      const pts = game.achievements.points[ach.branch] || 0;
      if (pts < (ach.pointsReq || 0)) return false;

      if (ach.id === "surv_1") return game.day >= 2;
      if (ach.id === "surv_2") return game.stats.surveyedNodeIds.length >= 5;
      if (ach.id === "surv_3") return game.day >= 10 && Boolean(game.quest.map2Unlocked);

      if (ach.id === "comb_1") return (game.stats.zombiesKilled || 0) >= 8;
      if (ach.id === "comb_2") return (game.stats.hordesWon || 0) >= 1;
      if (ach.id === "comb_3") return ((game.stats.zombiesKilled || 0) + (game.stats.banditsKilled || 0)) >= 25;

      if (ach.id === "craft_1") return (game.stats.craftedCount || 0) >= 3;
      if (ach.id === "craft_2") return (game.stats.stationCraftedCount || 0) >= 1;
      if (ach.id === "craft_3") return (game.stats.craftedCount || 0) >= 8;
      return false;
    }

    function getAchievementSubProgressText(ach) {
      ensureRunStatsInit();
      if (ach.id === "surv_1") return `Ngày sống sót: Ngày ${game.day}/2`;
      if (ach.id === "surv_2") return `Khảo sát: ${game.stats.surveyedNodeIds.length}/5 điểm`;
      if (ach.id === "surv_3") return `Ngày ${game.day}/10 • Mở Khu 2: ${game.quest.map2Unlocked ? "Đã mở" : "Chưa mở"}`;

      if (ach.id === "comb_1") return `Zombie diệt: ${game.stats.zombiesKilled || 0}/8`;
      if (ach.id === "comb_2") return `Thắng Làn Sóng Zombie: ${game.stats.hordesWon || 0}/1 đợt`;
      if (ach.id === "comb_3") {
        const total = (game.stats.zombiesKilled || 0) + (game.stats.banditsKilled || 0);
        return `Tổng kẻ địch diệt: ${total}/25`;
      }

      if (ach.id === "craft_1") return `Đồ đã chế tạo: ${game.stats.craftedCount || 0}/3`;
      if (ach.id === "craft_2") return `Chế tạo tại bàn chuyên dụng: ${game.stats.stationCraftedCount || 0}/1`;
      if (ach.id === "craft_3") return `Đồ đã chế tạo: ${game.stats.craftedCount || 0}/8`;
      return "";
    }

    function getBranchDisplayBadge(branchKey) {
      ensureAchievementsInit();
      const id = game.achievements.branchHighest[branchKey];
      if (!id) return null;
      return ACHIEVEMENTS_DB.find(a => a.id === id) || null;
    }

        function renderOutsideBadgeStrip() {
      ensureAchievementsInit();
      const slotIds = ["bannerBadgeSlot0", "bannerBadgeSlot1", "bannerBadgeSlot2"];
      const fallbackIcons = ["🛡", "⚔", "🔧"];

      ACHIEVEMENT_BRANCHES.forEach((br, idx) => {
        const btn = document.getElementById(slotIds[idx]);
        if (!btn) return;

        const badge = getBranchDisplayBadge(br.key);
        btn.className = "banner-badge-slot";

        if (!badge) {
          btn.innerHTML = `<span style="opacity:0.65;">${fallbackIcons[idx]}</span>`;
          btn.title = `${br.label}: Chưa mở khóa huy hiệu (Bấm để xem tiến độ)`;
        } else {
          btn.classList.add(`unlocked-tier-${badge.tier}`);
          btn.innerHTML = badge.svg;
          btn.title = `${br.label}: ${badge.name} (Bậc ${badge.tier}/3) — Bấm để xem chi tiết`;
        }

        btn.onclick = () => {
          SoundManager.playClick();
          if (game.activeSheet === "achievements") closeSheet();
          else openSheet("achievements");
        };
      });
    }


    function buildThreeBranchBadgeCardsHtml(branchHighestMap, unlockMetaMap = {}) {
      return `
        <div class="ach-branch-slots">
          ${ACHIEVEMENT_BRANCHES.map(br => {
            const id = branchHighestMap ? branchHighestMap[br.key] : null;
            const ach = id ? ACHIEVEMENTS_DB.find(a => a.id === id) : null;
            if (!ach) {
              return `
                <div class="ach-slot-card">
                  <div class="ach-slot-branch">${br.label.replace("Nhánh ", "")}</div>
                  <div class="ach-svg-wrap"><span style="color:#475569; font-size:15px;">✦</span></div>
                  <div class="ach-slot-title" style="color:var(--muted);">Chưa mở</div>
                  <div class="ach-slot-time">—</div>
                </div>
              `;
            }
            const meta = unlockMetaMap[ach.id];
            const timeStr = meta ? `N${meta.day} • ${meta.timeStr}` : `Bậc ${ach.tier}/3`;
            return `
              <div class="ach-slot-card badge-glow-tier${ach.tier}">
                <div class="ach-slot-branch" style="color:${br.color};">${br.label.replace("Nhánh ", "")}</div>
                <div class="ach-svg-wrap badge-glow-tier${ach.tier}">${ach.svg}</div>
                <div class="ach-slot-title">${ach.name}</div>
                <div class="ach-slot-time">${timeStr}</div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    function openAchievementUnlockedModal(newlyUnlockedList) {
      if (!newlyUnlockedList || newlyUnlockedList.length === 0) return;
      const sc = getScenario();
      const roleAndName = `${sc ? sc.role : "Người Sống Sót"} - ${game.playerName || "Người Sống Sót"}`;
      const clockLabel = `Ngày ${game.day} • ${formatClock(game.minutes)}`;
      const latest = newlyUnlockedList[newlyUnlockedList.length - 1];

      SoundManager.playLootSuccess();
      showModal({
        title: `🏅 ĐẠT HUY HIỆU THÀNH TỰU MỚI!`,
        desc: `Chúc mừng bạn đã mở khóa huy hiệu: ${latest.name} (Bậc ${latest.tier}/3)!`,
        extraHtml: `
          <div style="margin-bottom:8px; padding:7px 9px; background:#111824; border:1px solid #334155; border-radius:8px;">
            <div>• <strong>Nhân vật:</strong> ${roleAndName}</div>
            <div>• <strong>Thời điểm đạt:</strong> ${clockLabel}</div>
            <div>• <strong>Huy hiệu vừa đạt:</strong> <span style="color:var(--warn); font-weight:800;">${latest.name}</span> (${latest.reqText})</div>
          </div>
          <div style="font-size:11px; font-weight:800; color:var(--accent); margin-bottom:5px;">
            3 Ô HUY HIỆU ĐẠI DIỆN HIỆN TẠI (TỐI ĐA 3 LOẠI RIÊNG BIỆT):
          </div>
          ${buildThreeBranchBadgeCardsHtml(game.achievements.branchHighest, game.achievements.unlockMeta)}
        `,
        modalStyle: "ok-modal",
        buttons: [{
          label: "Vinh danh & Tiếp tục",
          cls: "btn-ok",
          onClick: () => {
            hideModal();
            renderAllMap();
            saveGame();
          }
        }]
      });
    }

    function checkAndUnlockAchievements(showPopup = true) {
      if (!game.scenarioId) return [];
      ensureAchievementsInit();
      const newlyUnlocked = [];

      ACHIEVEMENT_BRANCHES.forEach(br => {
        const branchAchs = ACHIEVEMENTS_DB
          .filter(a => a.branch === br.key)
          .sort((a, b) => a.tier - b.tier);

        for (let i = 0; i < branchAchs.length; i++) {
          const ach = branchAchs[i];
          // Phải mở khóa tuần tự từng bậc trong cùng nhánh
          if (i > 0 && !game.achievements.unlockedIds.includes(branchAchs[i - 1].id)) {
            break;
          }
          if (!game.achievements.unlockedIds.includes(ach.id) && isAchievementConditionMet(ach)) {
            game.achievements.unlockedIds.push(ach.id);
            game.achievements.unlockMeta[ach.id] = {
              day: game.day,
              timeStr: formatClock(game.minutes)
            };
            game.achievements.branchHighest[br.key] = ach.id;
            newlyUnlocked.push(ach);
            addLog(`🏅 Đạt huy hiệu [${br.label}]: "${ach.name}" (Bậc ${ach.tier}/3)!`);
          }
        }
      });

      if (newlyUnlocked.length > 0) {
        renderOutsideBadgeStrip();
        saveGame();
        if (showPopup && game.inMap) {
          openAchievementUnlockedModal(newlyUnlocked);
        }
      }
      return newlyUnlocked;
    }

    function buildAchievementsHtml() {
      ensureRunStatsInit();
      ensureAchievementsInit();
      const pts = game.achievements.points;

      const branchSections = ACHIEVEMENT_BRANCHES.map(br => {
        const list = ACHIEVEMENTS_DB.filter(a => a.branch === br.key).sort((a, b) => a.tier - b.tier);
        return `
          <div class="ach-progress-card">
            <div class="ach-progress-head">
              <span style="color:${br.color};">${br.label}</span>
              <span style="color:#fff;">Điểm tích lũy: <strong>${pts[br.key] || 0} đ</strong></span>
            </div>
            ${list.map(ach => {
              const unlocked = game.achievements.unlockedIds.includes(ach.id);
              const meta = game.achievements.unlockMeta[ach.id];
              const subProg = getAchievementSubProgressText(ach);
              return `
                <div class="ach-req-line" style="display:flex; align-items:center; gap:7px; padding:4px 0; border-top:1px dashed #222b38;">
                  <div class="lb-mini-badge ${unlocked ? `badge-glow-tier${ach.tier}` : ""}" style="${unlocked ? "" : "opacity:0.4;"}">
                    ${ach.svg}
                  </div>
                  <div style="flex:1;">
                    <div>
                      <strong style="color:${unlocked ? "var(--ok)" : "#e2e8f0"};">Bậc ${ach.tier}: ${ach.name}</strong>
                      ${unlocked ? `<span style="color:var(--warn); font-size:10px;"> ✓ Đã đạt (${meta ? `N${meta.day} ${meta.timeStr}` : ""})</span>` : ""}
                    </div>
                    <div style="font-size:10px; color:var(--muted);">Yêu cầu: ${ach.reqText}</div>
                    ${!unlocked ? `<div style="font-size:10px; color:var(--accent);">Tiến độ: ${pts[br.key] || 0}/${ach.pointsReq} đ • ${subProg}</div>` : ""}
                  </div>
                </div>
              `;
            }).join("")}
          </div>
        `;
      }).join("");

      return `
        <div style="font-size:11px; color:var(--muted); margin-bottom:6px;">
          Hoàn thành nhiệm vụ phụ và bấm <strong>✓ Nhận mới</strong> để tích điểm nâng bậc 3 ô huy hiệu vinh danh trong lượt chơi này.
        </div>
        ${buildThreeBranchBadgeCardsHtml(game.achievements.branchHighest, game.achievements.unlockMeta)}
        ${branchSections}
      `;
    }


    // ============================================================
    // BẢNG XẾP HẠNG CÁ NHÂN (LƯU KÈM 3 HUY HIỆU ĐẠI DIỆN KHI CHẾT)
    // ============================================================
    function loadLeaderboard() {
      try {
        const raw = localStorage.getItem(LEADERBOARD_KEY);
        const list = raw ? JSON.parse(raw) : [];
        return Array.isArray(list) ? list : [];
      } catch (e) {
        return [];
      }
    }

    function saveLeaderboard(list) {
      try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list.slice(0, 20)));
      } catch (e) {}
    }

    function recordPersonalLeaderboardEntry(outcomeLabel = "Đang sinh tồn") {
      if (!game.scenarioId) return;
      ensureRunStatsInit();
      ensureAchievementsInit();
      const sc = getScenario();
      const totalKills = (game.stats.zombiesKilled || 0) + (game.stats.banditsKilled || 0);
      const now = new Date();
      const recordedDate = `${String(now.getDate()).padStart(2, "0")}/${String(now.getMonth() + 1).padStart(2, "0")}/${now.getFullYear()}`;

      const badgeSnapshot = {
        survival: game.achievements.branchHighest.survival || null,
        combat: game.achievements.branchHighest.combat || null,
        craft: game.achievements.branchHighest.craft || null
      };

      const list = loadLeaderboard();
      const entry = {
        id: `run_${game.scenarioId}_${game.playerName}_${game.day}_${totalKills}_${Date.now()}`,
        playerName: game.playerName || "Người Sống Sót",
        role: sc ? sc.role : "Không rõ",
        daysSurvived: game.day,
        kills: totalKills,
        zombiesKilled: game.stats.zombiesKilled || 0,
        banditsKilled: game.stats.banditsKilled || 0,
        outcome: outcomeLabel,
        recordedDate,
        badges: badgeSnapshot
      };

      list.push(entry);
      list.sort((a, b) => (b.daysSurvived - a.daysSurvived) || (b.kills - a.kills));
      saveLeaderboard(list);
    }

    function buildLeaderboardHtml() {
      const list = loadLeaderboard();
      if (list.length === 0) {
        return `<div style="color:var(--muted); font-size:12px;">Chưa có thành tích cá nhân nào được ghi nhận. Kết quả & huy hiệu đạt được sẽ được lưu tại đây khi hành trình kết thúc.</div>`;
      }
      return `
        <div style="font-size:11px; color:var(--muted); margin-bottom:6px;">
          Xếp hạng theo <strong>Số ngày sống sót</strong> & <strong>Tổng mục tiêu tiêu diệt</strong> kèm huy hiệu vinh danh.
        </div>
        <div class="log-list-full">
          ${list.slice(0, 12).map((item, idx) => {
            const bMap = item.badges || {};
            const badgesHtml = ACHIEVEMENT_BRANCHES.map(br => {
              const achId = bMap[br.key];
              const ach = achId ? ACHIEVEMENTS_DB.find(a => a.id === achId) : null;
              if (!ach) {
                return `<span class="lb-mini-badge" style="opacity:0.3;" title="${br.label}: Chưa đạt"><span style="font-size:9px;">✦</span></span>`;
              }
              return `<span class="lb-mini-badge badge-glow-tier${ach.tier}" title="${br.label}: ${ach.name}">${ach.svg}</span>`;
            }).join("");

            return `
              <div class="log-entry" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div>
                  <div><strong>#${idx + 1} ${item.playerName}</strong> — <span style="color:var(--accent);">${item.role}</span></div>
                  <div style="font-size:11px; color:var(--muted);">Ngày ghi nhận: ${item.recordedDate} • ${item.outcome || ""}</div>
                  <div class="lb-badges-row">${badgesHtml}</div>
                </div>
                <div style="text-align:right; white-space:nowrap;">
                  <div><strong>Ngày ${item.daysSurvived}</strong></div>
                  <div style="color:var(--warn);">⚔ ${item.kills} diệt</div>
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }


    // ============================================================
    // NHIỆM VỤ CHÍNH TỰ ĐỘNG BẬT BƯỚC & MỞ KHÓA CÔNG THỨC THEO TỪNG CHẶNG
    // ============================================================
    function syncMainQuestProgression(autoOpenSheet = true) {
      if (!game.quest || !game.quest.started) return;
      game.quest.autoAnnouncedSteps = game.quest.autoAnnouncedSteps || [];
      let totalUnlocked = game.quest.unlockedExtraCount || 1;
      let newlyCompletedStep = null;

      for (let i = 0; i < DYNAMIC_MAIN_QUEST_POOL.length; i++) {
        const step = DYNAMIC_MAIN_QUEST_POOL[i];
        if (!isMainStepDone(step.id)) {
          totalUnlocked = Math.max(totalUnlocked, i + 1);
          break;
        }
        if (!game.quest.autoAnnouncedSteps.includes(step.id)) {
          game.quest.autoAnnouncedSteps.push(step.id);
          newlyCompletedStep = step;
        }
        totalUnlocked = Math.max(totalUnlocked, Math.min(DYNAMIC_MAIN_QUEST_POOL.length, i + 2));
      }

      game.quest.unlockedExtraCount = totalUnlocked;

      if (newlyCompletedStep) {
        const nextStep = DYNAMIC_MAIN_QUEST_POOL[totalUnlocked - 1];
        addLog(`Hoàn thành nhiệm vụ chính: "${newlyCompletedStep.title}"${nextStep ? ` ➔ Mở bước mới: "${nextStep.title}"` : ""}.`);

        // Kích hoạt công thức & thông báo đặc biệt khi vừa mở bước mới
        if (nextStep && nextStep.id === "mq_make_gen" && !game.quest.genRecipeUnlocked) {
          game.quest.genRecipeUnlocked = true;
          game.quest.hwRevealed = true;
          SoundManager.playLootSuccess();
          addLog("Nhận được công thức chế tạo: [Máy phát điện thô sơ] tại Bàn Chế Tạo Chuyên Dụng!");
          renderAllMap();
          saveGame();
          showModal({
            title: "📜 Nhận Công Thức Chế Tạo Mới!",
            desc: "Sau khi khảo sát Trạm Phát Sóng, bạn nhận ra hệ thống điện chính đã cháy rụi và tự phác thảo được công thức:\n\n• Công thức mở khóa: MÁY PHÁT ĐIỆN THÔ SƠ\n• Nguyên liệu cần: 2 Mảnh sắt dẹp vụn + 2 Cuộn dây đồng + 1 Cuộn băng keo\n• Nơi chế tạo: Bàn Chế Tạo Chuyên Dụng (Tiệm Kim Khí & Linh Kiện).",
            modalStyle: "ok-modal",
            buttons: [{
              label: "Xem bảng Nhiệm Vụ",
              cls: "btn-ok",
              onClick: () => {
                hideModal();
                if (autoOpenSheet && game.inMap) openSheet("quest");
              }
            }]
          });
          return;
        }

        if (nextStep && nextStep.id === "mq_make_fuel" && !game.quest.fuelRecipeUnlocked) {
          game.quest.fuelRecipeUnlocked = true;
          SoundManager.playLootSuccess();
          addLog("Nhận được công thức chế tạo: [Can xăng rỗng] tại Bàn Chế Tạo Chuyên Dụng!");
          renderAllMap();
          saveGame();
          showModal({
            title: "⛽ Mở Khóa Công Thức Can Chứa Nhiên Liệu!",
            desc: "Máy phát điện thô sơ đã sẵn sàng nhưng cần bình chứa kín để đi lấy nhiên liệu! Bạn mở khóa công thức:\n\n• Công thức mở khóa: CAN XĂNG RỖNG\n• Nguyên liệu cần: 2 Tấm nhựa dày + 1 Mảnh sắt dẹp vụn + 1 Cuộn băng keo (tại Bàn Chế Tạo Chuyên Dụng).\n• Sau khi chế tạo xong Can xăng rỗng, hãy mang tới Trạm Xăng Quốc Lộ để bơm đầy xăng!",
            modalStyle: "ok-modal",
            buttons: [{
              label: "Xem bảng Nhiệm Vụ",
              cls: "btn-ok",
              onClick: () => {
                hideModal();
                if (autoOpenSheet && game.inMap) openSheet("quest");
              }
            }]
          });
          return;
        }

        if (autoOpenSheet && game.inMap) {
          openSheet("quest");
        }
      }
    }


    function getSideGoalCurrentValue(goal) {
      ensureRunStatsInit();
      if (goal.type === "craft") return game.stats.craftedCount || 0;
      if (goal.type === "station_craft") return game.stats.stationCraftedCount || 0;
      if (goal.type === "survey") return game.stats.surveyedNodeIds.length;
      if (goal.type === "kill_zombie") return game.stats.zombiesKilled || 0;
      if (goal.type === "kill_bandit") return game.stats.banditsKilled || 0;
      if (goal.type === "combat") return game.stats.combatsCount || 0;
      if (goal.type === "clear_or") return game.stats.clearedOrangeRedIds.length;
      if (goal.type === "survive_day") return game.day;
      if (goal.type === "horde_win") return game.stats.hordesWon || 0;
      if (goal.type === "deep_loot") return game.stats.deepLootsCount || 0;
      if (goal.type === "recruit") return game.stats.recruitedCount || 0;
      return 0;
    }

    function createNextSideGoalEntry() {
      const idx = game.sideGoals.nextPoolIdx || 0;
      const tpl = DYNAMIC_SIDE_GOAL_POOL[idx % DYNAMIC_SIDE_GOAL_POOL.length];
      const cycle = Math.floor(idx / DYNAMIC_SIDE_GOAL_POOL.length);
      game.sideGoals.nextPoolIdx = idx + 1;
      const scaledTarget = tpl.target + cycle * Math.max(1, Math.round(tpl.target * 0.5));
      const title = cycle === 0
        ? tpl.title
        : tpl.title.replace(String(tpl.target), String(scaledTarget));
      return {
        uid: `sg_${idx}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        branch: tpl.branch || "survival",
        points: tpl.points || 15,
        type: tpl.type,
        target: scaledTarget,
        title,
        unit: tpl.unit,
        notified: false
      };
    }


    function updateSideGoalsProgress() {
      ensureRunStatsInit();
      let newlyDone = [];
      game.sideGoals.activeList.forEach(g => {
        const cur = getSideGoalCurrentValue(g);
        if (!g.notified && cur >= g.target) {
          g.notified = true;
          newlyDone.push(g.title);
        }
      });
      if (newlyDone.length > 0) {
        SoundManager.playLootSuccess();
        newlyDone.forEach(t => addLog(`Đạt mục tiêu phụ: ${t} (Bấm dấu ✓ trong bảng Nhiệm vụ để nhận điểm & mục tiêu mới)!`));
      }
    }


    function isMainStepDone(stepId) {
      if (stepId === "mq_radio_clear")  return Boolean(game.quest.radioClearedOnce);
      if (stepId === "mq_make_gen")     return Boolean(game.quest.genCrafted || countItemInBag("crude_generator") > 0);
      if (stepId === "mq_make_fuel")    return Boolean(game.quest.fuelPumped || countItemInBag("filled_fuel_can") > 0);
      if (stepId === "mq_circuit")      return Boolean(game.quest.circuitFound || countItemInBag("circuit") > 0);
      if (stepId === "mq_radio_repair") return Boolean(game.quest.radioRepaired);
      if (stepId === "mq_map2")         return Boolean(game.quest.map2Unlocked);
      return false;
    }

    function buildQuestHtml() {
      ensureRunStatsInit();
      syncMainQuestProgression(false);
      let mainQuestHtml = "";
      if (game.quest.started) {
        const currentIdx = DYNAMIC_MAIN_QUEST_POOL.findIndex(m => !isMainStepDone(m.id));
        const activeStep = currentIdx >= 0
          ? DYNAMIC_MAIN_QUEST_POOL[currentIdx]
          : null;

        mainQuestHtml = `
          <div class="quest-box">
            <h4>Nhiệm Vụ Chính (Bước hiện tại)</h4>
            ${activeStep
              ? `<div class="quest-step">
                  <span>▸ Bước ${currentIdx + 1}/${DYNAMIC_MAIN_QUEST_POOL.length}: ${activeStep.title}</span>
                </div>`
              : `<div style="font-size:11.5px; color:var(--ok);">✓ Đã hoàn thành toàn bộ tuyến nhiệm vụ chính Khu 1 & mở cửa Khu 2!</div>`}
          </div>
        `;
      }

      const activeGoals = game.sideGoals.activeList || [];
      const branchShortLabel = { survival: "Sinh tồn", combat: "Chiến đấu", craft: "Chế tạo" };

      return `
        ${mainQuestHtml}
        <div class="side-goal-box">
          <h4>Mục Tiêu Phụ (Bấm ✓ Nhận mới để cộng điểm Thành Tựu)</h4>
          ${activeGoals.map(g => {
            const cur = getSideGoalCurrentValue(g);
            const done = cur >= g.target;
            const progStr = g.type === "survive_day" ? `Ngày ${Math.min(cur, g.target)}/${g.target}` : `${Math.min(cur, g.target)}/${g.target} ${g.unit}`;
            const bTag = branchShortLabel[g.branch] || "Sinh tồn";
            const ptsVal = g.points || 15;
            return `
              <div class="side-goal-step ${done ? "done" : ""}" ${done ? `data-claim-side="${g.uid}"` : ""}>
                <div>
                  <div>${done ? "✓" : "•"} ${g.title}</div>
                  <div style="font-size:10px; color:var(--warn);">Thưởng: +${ptsVal}đ ${bTag}</div>
                </div>
                ${done ? `<span class="claim-check-pill">✓ Nhận mới</span>` : `<strong>${progStr}</strong>`}
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    function bindQuestEvents() {
      document.querySelectorAll("[data-claim-side]").forEach(el => {
        el.onclick = () => {
          const uid = el.dataset.claimSide;
          const idx = (game.sideGoals.activeList || []).findIndex(x => x.uid === uid);
          if (idx === -1) return;
          SoundManager.playLootSuccess();
          ensureAchievementsInit();
          const finishedGoal = game.sideGoals.activeList[idx];
          const bKey = finishedGoal.branch || "survival";
          const ptsGain = finishedGoal.points || 15;
          game.achievements.points[bKey] = (game.achievements.points[bKey] || 0) + ptsGain;

          const branchNames = { survival: "Sinh tồn", combat: "Chiến đấu", craft: "Chế tạo" };
          const nextGoal = createNextSideGoalEntry();
          game.sideGoals.activeList.splice(idx, 1, nextGoal);
          addLog(`Hoàn thành "${finishedGoal.title}" (+${ptsGain}đ ${branchNames[bKey]}) ➔ Nhận mục tiêu mới: "${nextGoal.title}".`);
          updateSideGoalsProgress();
          renderSheetContent();
          saveGame();
          checkAndUnlockAchievements(true);
        };
      });
    }

