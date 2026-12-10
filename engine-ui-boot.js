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
      document.getElementById("sheetBackdrop").classList.remove("hidden");
      document.querySelectorAll(".dock-btn").forEach(btn => {
        btn.classList.toggle("active", btn.dataset.sheet === sheetKey);
      });
      renderSheetContent();
    }

    function closeSheet() {
      game.activeSheet = null;
      document.getElementById("sheetBackdrop").classList.add("hidden");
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

    MapCam.initEvents();
    checkStartScreenSaveButton();
