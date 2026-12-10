// ============================================================
// 5/5 - ENGINE-UI-BOOT.JS
// Điều khiển Modal, Sheet, gắn sự kiện nút bấm giao diện & khởi động game
// ============================================================

    function showModal({ title, desc, extraHtml = "", buttons, modalStyle = "" }) {
      const backdrop = document.getElementById("modalBackdrop");
      const card = document.getElementById("modalCard");
      const extraBox = document.getElementById("modalExtra");
      card.className = "modal-card" + (modalStyle ? ` ${modalStyle}` : "");
      document.getElementById("modalTitle").textContent = title;
      document.getElementById("modalDesc").textContent = desc;

      if (extraHtml) {
        extraBox.innerHTML = extraHtml;
        extraBox.classList.remove("hidden");
      } else {
        extraBox.innerHTML = "";
        extraBox.classList.add("hidden");
      }

      const act = document.getElementById("modalActions");
      act.innerHTML = "";
      buttons.forEach(b => {
        const btn = document.createElement("button");
        btn.className = `btn ${b.cls || "btn-primary"}`;
        btn.textContent = b.label;
        if (b.disabled) btn.disabled = true;
        btn.onclick = b.onClick;
        act.appendChild(btn);
      });
      backdrop.classList.remove("hidden");
    }

    function hideModal() {
      document.getElementById("modalBackdrop").classList.add("hidden");
    }


    function reopenNodeSheetIfNeeded() {
      if (!game.reopenNodeSheetAfterAction || !game.scenarioId) return;
      game.reopenNodeSheetAfterAction = false;
      game.selectedId = game.currentId;
      renderMapCanvas();
      openSheet("node");
    }

    function openSheet(sheetKey) {
      game.activeSheet = sheetKey;
      if (sheetKey === "log") {
        game.unreadLogCount = 0;
        const badge = document.getElementById("logBadgeCount");
        if (badge) {
          badge.textContent = "0";
          badge.classList.add("hidden");
        }
        saveGame();
      }
      const backdrop = document.getElementById("sheetBackdrop");
      const sheet = document.getElementById("bottomSheet");
      backdrop.onclick = (e) => {
        if (e.target.id === "sheetBackdrop") {
          SoundManager.playClick();
          closeSheet();
        }
      };
      if (sheet) sheet.onclick = null;
      backdrop.classList.remove("hidden");
      document.querySelectorAll(".dock-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.sheet === sheetKey);
      });
      renderSheetContent();
    }

    function closeSheet() {
      game.activeSheet = null;
      isSurvivalGuideOpen = false;
      const backdrop = document.getElementById("sheetBackdrop");
      const sheet = document.getElementById("bottomSheet");
      backdrop.classList.add("hidden");
      backdrop.onclick = (e) => {
        if (e.target.id === "sheetBackdrop") {
          SoundManager.playClick();
          closeSheet();
        }
      };
      if (sheet) sheet.onclick = null;
      document.querySelectorAll(".dock-btn").forEach(btn => btn.classList.remove("active"));
    }

    function renderSheetContent() {
      if (!game.activeSheet) return;
      const titleEl = document.getElementById("sheetTitle");
      const bodyEl = document.getElementById("sheetBody");

      if (game.activeSheet === "node") {
        const node = getNode(game.selectedId) || getNode(game.currentId);
        titleEl.textContent = `📍 ${node.full}`;
        bodyEl.innerHTML = buildNodeInfoHtml(node);
        bindNodeInfoEvents(node);
      } else if (game.activeSheet === "bag") {
        titleEl.textContent = `🎒 Túi nhỏ trên người (${getUsedBagSlots()}/${getMaxBagSlots()} ô)`;
        bodyEl.innerHTML = buildInventoryHtml();
        bindInventoryEvents();
      } else if (game.activeSheet === "craft") {
        titleEl.textContent = `🔨 Hệ thống Chế tạo (Craft)`;
        bodyEl.innerHTML = buildCraftHtml();
        bindCraftEvents();
      } else if (game.activeSheet === "equip") {
        titleEl.textContent = `🛡 Trang bị nhân vật chính (4 ô)`;
        bodyEl.innerHTML = buildEquipHtml();
        bindEquipEvents();
      } else if (game.activeSheet === "party") {
        titleEl.textContent = `👥 Tổ đội đồng hành (${game.party.length}/2 người)`;
        bodyEl.innerHTML = buildPartyHtml();
        bindPartyEvents();
      } else if (game.activeSheet === "quest") {
        titleEl.textContent = `📜 Nhiệm vụ & Mục tiêu`;
        bodyEl.innerHTML = buildQuestHtml();
        bindQuestEvents();
      } else if (game.activeSheet === "leaderboard") {
        titleEl.textContent = `🏆 Bảng xếp hạng cá nhân`;
        bodyEl.innerHTML = buildLeaderboardHtml();
      } else if (game.activeSheet === "achievements") {
        titleEl.textContent = `🏅 Huy Hiệu Thành Tựu (3 Nhánh)`;
        bodyEl.innerHTML = buildAchievementsHtml();
      } else if (game.activeSheet === "log") {
        titleEl.textContent = `📔 Nhật ký sinh tồn (${game.logs.length} dòng)`;
        bodyEl.innerHTML = `
          <div class="log-list-full">
            ${game.logs.length > 0
              ? game.logs.map(l => `<div class="log-entry">${l}</div>`).join("")
              : `<div class="log-entry" style="color:var(--muted);">Chưa có ghi chép sinh tồn.</div>`}
          </div>
        `;
      }
    }


    document.getElementById("btnQuickBandage").onclick = () => {
      if (!game.bleeding) return;
      let usedName = "";
      let healVal = 0;
      const docBonus = (getScenario().role === "Bác sĩ" || getScenario().role === "Y tá") ? 6 : 0;
      const nurseBonus = getPartyAndGearModifiers().medBonus;

      if (consumeItemsByQty("temp_bandage", 1)) { usedName = "Băng gạc tạm thời"; healVal = 0; }
      else if (consumeItemsByQty("bandage", 1)) { usedName = "Băng gạc y tế"; healVal = 22 + docBonus + nurseBonus; }
      else if (consumeItemsByQty("medkit", 1)) {
        usedName = "Bộ sơ cứu chuẩn";
        healVal = 42 + docBonus + nurseBonus;
        game.stamina = Math.min(game.maxStamina, game.stamina + 12);
      } else {
        openSheet("bag");
        return;
      }

      SoundManager.playHeal();
      game.bleeding = false;
      if (healVal > 0) game.baseHp = Math.min(getTotalMaxHp(), game.baseHp + healVal);
      addLog(`Sử dụng ${usedName}: đã CẦM MÁU${healVal > 0 ? ` và hồi +${healVal} Máu` : " (không hồi máu)"}!`);
      renderAllMap();
      saveGame();
    };

    document.querySelectorAll(".dock-btn").forEach(btn => {
      btn.onclick = () => {
        SoundManager.playClick();
        const key = btn.dataset.sheet;
        if (key === "here") {
          game.selectedId = game.currentId;
          MapCam.focusCurrentNode(true);
          renderMapCanvas();
          if (game.activeSheet === "node") closeSheet();
          else openSheet("node");
          return;
        }
        if (game.activeSheet === key) closeSheet();
        else openSheet(key);
      };
    });

    document.getElementById("btnFloatCraft").onclick = () => {
      SoundManager.playClick();
      if (game.activeSheet === "craft") closeSheet();
      else openSheet("craft");
    };

    document.getElementById("btnFloatLog").onclick = () => {
      SoundManager.playClick();
      if (game.activeSheet === "log") closeSheet();
      else openSheet("log");
    };

    const floatLbBtn = document.getElementById("btnFloatLeaderboard");
    if (floatLbBtn) {
      floatLbBtn.onclick = () => {
        SoundManager.playClick();
        if (game.activeSheet === "leaderboard") closeSheet();
        else openSheet("leaderboard");
      };
    }
    ["bannerBadgeSlot0", "bannerBadgeSlot1", "bannerBadgeSlot2"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.onclick = () => {
          SoundManager.playClick();
          if (game.activeSheet === "achievements") closeSheet();
          else openSheet("achievements");
        };
      }
    });


    const floatAchBtn = document.getElementById("btnFloatAchievements");
    if (floatAchBtn) {
      floatAchBtn.onclick = () => {
        SoundManager.playClick();
        if (game.activeSheet === "achievements") closeSheet();
        else openSheet("achievements");
      };
    }

    document.getElementById("btnCloseSheet").onclick = () => {
      SoundManager.playClick();
      closeSheet();
    };
    document.getElementById("sheetBackdrop").onclick = (e) => {
      if (e.target.id === "sheetBackdrop") {
        SoundManager.playClick();
        closeSheet();
      }
    };

    document.getElementById("btnZoomIn").onclick = () => { SoundManager.playClick(); MapCam.zoomAt(1.25); };
    document.getElementById("btnZoomOut").onclick = () => { SoundManager.playClick(); MapCam.zoomAt(0.8); };
    document.getElementById("btnZoomReset").onclick = () => {
      SoundManager.playClick();
      game.selectedId = game.currentId;
      MapCam.focusCurrentNode(false);
      renderMapCanvas();
    };

    document.getElementById("tabMap1").onclick = () => {
      SoundManager.playClick();
      game.viewingMap = 1;
      game.selectedId = getNode(game.currentId)?.map === 1 ? game.currentId : "highway_1";
      closeSheet();
      renderAllMap();
      MapCam.focusCurrentNode(false);
      saveGame();
    };

    document.getElementById("tabMap2").onclick = () => {
      SoundManager.playClick();
      if (!game.quest.highwayRevealed) {
        showModal({
          title: "Chưa Mở Khóa Khu 2: Khu Công Nghiệp",
          desc: "Hãy kiên trì sinh tồn từ Ngày 3 trở đi và di chuyển trên đường để gặp Người Đưa Tin mở tuyến nhiệm vụ chính.",
          modalStyle: "info-modal",
          buttons: [{ label: "Đã hiểu", cls: "btn-primary", onClick: hideModal }]
        });
        return;
      }
      game.viewingMap = 2;
      game.selectedId = getNode(game.currentId)?.map === 2 ? game.currentId : "ind_highway";
      closeSheet();
      renderAllMap();
      MapCam.focusCurrentNode(false);
      saveGame();
    };

    document.getElementById("btnToggleMute").onclick = () => SoundManager.toggleMute();
    document.getElementById("btnOpenSettings").onclick = openSettingsModal;
    document.getElementById("btnStartSettings").onclick = openSettingsModal;
    document.getElementById("btnProSettings").onclick = openSettingsModal;
    document.getElementById("btnStartGame").onclick = openNameSetupScreen;
    document.getElementById("btnConfirmName").onclick = () => startNewRun();
    document.getElementById("playerNameInput").addEventListener("keydown", (e) => {
      if (e.key === "Enter") startNewRun();
    });
    document.getElementById("btnBackToStart").onclick = () => {
      SoundManager.playClick();
      document.getElementById("nameScreen").classList.add("hidden");
      document.getElementById("startScreen").classList.remove("hidden");
      checkStartScreenSaveButton();
    };
    document.getElementById("btnContinueSave").onclick = resumeSavedRun;

    // ============================================================
    // NHẬT KÝ HƯỚNG DẪN SINH TỒN (4 BƯỚC + BẢNG HOÀN TẤT)
    // ============================================================
    const SURVIVAL_GUIDE_SEEN_KEY = "nksd_guide_seen_v2";
    const LEGACY_STORAGE_KEYS = [
      "nksd_save_v1",
      "nksd_save",
      "nksd_guide_seen_v1",
      "nksd_tutorial_seen",
      "survival_guide_seen"
    ];

    const SURVIVAL_GUIDE_STEPS = [
      {
        heading: "Bước 1 — Nhìn chỉ số & xử lý khẩn cấp",
        content:
          "Theo dõi <strong>Máu, Thể lực, Đói, Khát</strong> và ngày giờ ở <strong>thanh thông tin trên cùng</strong>. Nếu bị chảy máu, hãy bấm ngay nút <strong>⚠ Cầm máu!</strong> nổi ở góc dưới bên phải."
      },
      {
        heading: "Bước 2 — Di chuyển & lục tìm nguồn lực",
        content:
          "Kéo/thu phóng bản đồ hoặc bấm <strong>+ / − / 🎯</strong> ở góc dưới bên phải để định vị; bấm vào <strong>điểm địa điểm trên bản đồ</strong> rồi chọn <strong>Hiện Tại</strong> ở thanh dưới cùng để vào từng phòng/khu vực lục đồ. Ưu tiên tích nước, đồ ăn, vật liệu và chừa thể lực để trụ an toàn."
      },
      {
        heading: "Bước 3 — Chế tạo & dùng đồ kịp thời",
        content:
          "Bấm nút <strong>🔨 Chế Tạo</strong> ở góc dưới bên trái để ghép đồ cứu thương hoặc vật dụng cần thiết; bấm <strong>Túi</strong> và <strong>Trang Bị</strong> trên thanh 5 nút dưới cùng để dùng đồ hoặc mặc trang bị trước khi chỉ số cạn kiệt."
      },
      {
        heading: "Bước 4 — Theo mục tiêu & sống sót dài ngày",
        content:
          "Bấm <strong>Nhiệm Vụ</strong> và <strong>Đội</strong> trên thanh dưới cùng, bấm <strong>Nhật Ký</strong> ở góc trên bên phải để xem diễn biến, và dùng nút chuyển <strong>Khu 1 / Khu 2</strong> khi mở khóa. Khi đã rõ cách chơi, cách chơi chính là tính toán từng bước để sống sót lâu nhất có thể."
      }
    ];

    let survivalGuideStepIndex = 0;
    let isSurvivalGuideOpen = false;

    function resetLegacyPlayerDataOnce() {
      const migrationFlag = "nksd_migrated_v2";
      if (localStorage.getItem(migrationFlag)) return;
      LEGACY_STORAGE_KEYS.forEach((k) => {
        try { localStorage.removeItem(k); } catch (_) {}
      });
      try {
        Object.keys(localStorage).forEach((k) => {
          if (k !== SURVIVAL_GUIDE_SEEN_KEY && k !== migrationFlag && (k.startsWith("nksd_") || k.includes("save"))) {
            localStorage.removeItem(k);
          }
        });
      } catch (_) {}
      localStorage.setItem(migrationFlag, "1");
    }

    function markSurvivalGuideCompleted() {
      try {
        localStorage.setItem(SURVIVAL_GUIDE_SEEN_KEY, "1");
      } catch (_) {}
    }

    function openGuideFinishedModal() {
      isSurvivalGuideOpen = false;
      markSurvivalGuideCompleted();

      const backdrop = document.getElementById("sheetBackdrop");
      const sheet = document.getElementById("bottomSheet");
      document.getElementById("sheetTitle").textContent = "📖 Nhật Ký Hướng Dẫn Sinh Tồn";
      document.getElementById("sheetBody").innerHTML = `
        <div class="guide-step-box">
          Đã xong hướng dẫn hãy cố gắn sống sót và khám phá tận thế này...
        </div>
        <div class="guide-nav-row">
          <button type="button" class="btn btn-ghost" id="btnGuideReopenSteps">← Xem lại từ đầu</button>
          <button type="button" class="btn btn-ok" id="btnGuideFinishClose">Bắt đầu sinh tồn</button>
        </div>
      `;
      backdrop.classList.remove("hidden");

      backdrop.onclick = (e) => {
        if (e.target === backdrop) {
          SoundManager.playClick();
          closeSheet();
        }
      };

      sheet.onclick = (e) => e.stopPropagation();

      document.getElementById("btnGuideReopenSteps").onclick = () => {
        SoundManager.playClick();
        openSurvivalGuide(0);
      };
      document.getElementById("btnGuideFinishClose").onclick = () => {
        SoundManager.playClick();
        closeSheet();
      };
    }

    function openSurvivalGuide(startStep = 0) {
      isSurvivalGuideOpen = true;
      game.activeSheet = null;
      document.querySelectorAll(".dock-btn").forEach((btn) => btn.classList.remove("active"));

      survivalGuideStepIndex = Math.max(0, Math.min(SURVIVAL_GUIDE_STEPS.length - 1, startStep));
      const step = SURVIVAL_GUIDE_STEPS[survivalGuideStepIndex];
      const isLastStep = survivalGuideStepIndex === SURVIVAL_GUIDE_STEPS.length - 1;

      const backdrop = document.getElementById("sheetBackdrop");
      const sheet = document.getElementById("bottomSheet");
      document.getElementById("sheetTitle").textContent = "📖 Nhật Ký Hướng Dẫn Sinh Tồn";
      document.getElementById("sheetBody").innerHTML = `
        <div class="guide-step-counter">BƯỚC ${survivalGuideStepIndex + 1} / ${SURVIVAL_GUIDE_STEPS.length} • ${step.heading}</div>
        <div class="guide-step-box">${step.content}</div>
        <div class="guide-nav-row">
          <button type="button" class="btn btn-ghost" id="btnGuidePrev" ${survivalGuideStepIndex === 0 ? "disabled" : ""}>← Trước</button>
          <button type="button" class="btn btn-primary" id="btnGuideNext">${isLastStep ? "Hoàn tất hướng dẫn ✓" : "Tiếp theo →"}</button>
        </div>
      `;
      backdrop.classList.remove("hidden");

      backdrop.onclick = (e) => {
        if (e.target === backdrop) {
          SoundManager.playClick();
          isSurvivalGuideOpen = false;
          closeSheet();
        }
      };
      sheet.onclick = (e) => e.stopPropagation();

      document.getElementById("btnGuidePrev").onclick = () => {
        SoundManager.playClick();
        openSurvivalGuide(survivalGuideStepIndex - 1);
      };
      document.getElementById("btnGuideNext").onclick = () => {
        SoundManager.playClick();
        if (isLastStep) {
          openGuideFinishedModal();
        } else {
          openSurvivalGuide(survivalGuideStepIndex + 1);
        }
      };
    }

    function triggerFirstTimeSurvivalGuideIfNeeded() {
      if (localStorage.getItem(SURVIVAL_GUIDE_SEEN_KEY)) return;
      setTimeout(() => {
        if (!document.getElementById("mapScreen").classList.contains("hidden")) {
          openSurvivalGuide(0);
        }
      }, 250);
    }

    const openGuideBtn = document.getElementById("btnOpenSurvivalGuide");
    if (openGuideBtn) {
      openGuideBtn.onclick = () => {
        SoundManager.playClick();
        openSurvivalGuide(0);
      };
    }

    const mapScreenEl = document.getElementById("mapScreen");
    if (mapScreenEl && typeof MutationObserver !== "undefined") {
      const guideObserver = new MutationObserver(() => {
        if (!mapScreenEl.classList.contains("hidden")) {
          triggerFirstTimeSurvivalGuideIfNeeded();
        }
      });
      guideObserver.observe(mapScreenEl, { attributes: true, attributeFilter: ["class"] });
    }

    resetLegacyPlayerDataOnce();
    MapCam.initEvents();
    checkStartScreenSaveButton();
