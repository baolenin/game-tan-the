// ============================================================
// 3/5 - ENGINE-COMBAT-ITEMS.JS
// Lây nhiễm virus, giao tranh, túi đồ, trang bị, tổ đội đồng hành & chế tạo
// ============================================================

    // ============================================================
    // HỆ THỐNG LÂY NHIỄM VIRUS ZOMBIE (NHÂN VẬT CHÍNH & ĐỒNG ĐỘI)
    // ============================================================
    function formatInfectionCountdown(mins) {
      const clamped = Math.max(0, Math.round(mins || 0));
      const h = Math.floor(clamped / 60);
      const m = clamped % 60;
      return `${h}g ${String(m).padStart(2, "0")}p`;
    }

    function hasValidArmorProtection() {
      const armor = game.equipped && game.equipped.armor;
      return Boolean(armor && (armor.durability === undefined || armor.durability > 0));
    }

    function companionHasValidArmor(member) {
      if (!member || !member.gear) return false;
      return ["slot1", "slot2"].some(sKey => {
        const eq = member.gear[sKey];
        if (!eq) return false;
        const it = ITEMS_DB[eq.id];
        if (!it) return false;
        const isProtective = it.slot === "armor" || (it.dmgReduce && it.dmgReduce > 0) || (it.maxHp && it.maxHp > 0);
        const durOk = eq.durability === undefined || eq.durability > 0;
        return isProtective && durOk;
      });
    }

    function infectPlayerDirect(reasonLog = null) {
      if (game.infected) return false;
      game.infected = true;
      game.infectedRemainingMins = INFECTION_DURATION_MINS;
      addLog(reasonLog || "☣ CẢNH BÁO: Bạn đã bị nhiễm virus zombie! Không có thuốc chữa — cơ thể sẽ biến đổi sau 24 giờ.");
      return true;
    }

    function infectCompanionSilently(member, isWinFight = false) {
      if (!member || member.infected) return null;
      member.infected = true;
      member.infectedRemainingMins = INFECTION_DURATION_MINS;
      const npcInfo = NPC_COMPANIONS_DB.find(n => n.id === member.id);
      const npcName = npcInfo ? npcInfo.name : "Đồng hành";
      const woundVerb = isWinFight ? "bị zombie cào trúng" : "bị zombie cắn trúng";
      const note = `${npcName} ${woundVerb} trong lúc giao chiến!`;
      addLog(note);
      return note;
    }

    function evaluateZombieInfectionOnEncounter(enemyType, didWin) {
      if (enemyType !== "zombie") {
        return { playerNewlyInfected: false, companionWoundNotes: [] };
      }

      let playerNewlyInfected = false;
      if (!game.infected) {
        const hasArmor = hasValidArmorProtection();
        const playerChance = hasArmor
          ? (didWin ? 0 : 0.01)
          : (didWin ? 0.05 : 0.10);
        if (playerChance > 0 && Math.random() < playerChance) {
          playerNewlyInfected = infectPlayerDirect();
        }
      }

      const companionWoundNotes = [];
      game.party.forEach(member => {
        if (member.infected) return;
        const compArmor = companionHasValidArmor(member);
        const compChance = compArmor
          ? (didWin ? 0 : 0.01)
          : (didWin ? 0.05 : 0.10);
        if (compChance > 0 && Math.random() < compChance) {
          const note = infectCompanionSilently(member, didWin);
          if (note) companionWoundNotes.push(note);
        }
      });

      return { playerNewlyInfected, companionWoundNotes };
    }

    function processInfectionTimers(elapsedMins) {
      if (!game.scenarioId || elapsedMins <= 0) return false;

      if (Array.isArray(game.party) && game.party.length > 0) {
        const turnedMembers = [];
        game.party.forEach(member => {
          if (!member.infected) return;
          member.infectedRemainingMins = Math.max(0, (member.infectedRemainingMins ?? INFECTION_DURATION_MINS) - elapsedMins);
          if (member.infectedRemainingMins <= 0) {
            turnedMembers.push(member);
          }
        });

        if (turnedMembers.length > 0) {
          const turnedIds = new Set(turnedMembers.map(m => m.id));
          const turnedNames = turnedMembers.map(m => {
            const info = NPC_COMPANIONS_DB.find(n => n.id === m.id);
            return info ? info.name : "Đồng hành";
          });

          game.party = game.party.filter(m => !turnedIds.has(m.id));
          if (game.baseHp > getTotalMaxHp()) game.baseHp = getTotalMaxHp();

          const dualTurned = turnedMembers.length >= 2;
          const ambushChance = dualTurned ? 0.65 : 0.45;
          const crossInfectChance = dualTurned ? 0.80 : 0.40;
          const namesStr = turnedNames.join(" và ");

          if (dualTurned && Math.random() < 0.50) {
            addLog(`☣ THẢM KỊCH: Cả ${namesStr} đồng thời phát bệnh hóa zombie sau 24 giờ và lao vào xé xác bạn!`);
            returnToStartScreenOnDeath(`Sau 24 giờ đi chung, cả 2 đồng đội (${namesStr}) đồng thời hóa zombie và tấn công chí mạng khiến bạn không kịp trở tay!`);
            return true;
          }

          if (Math.random() < ambushChance) {
            SoundManager.playAlert();
            const sneakDmg = dualTurned ? randInt(18, 28) : randInt(10, 18);
            game.baseHp = Math.max(0, game.baseHp - sneakDmg);
            if (!game.bleeding && Math.random() < (dualTurned ? 0.65 : 0.40)) {
              game.bleeding = true;
            }

            let crossPlayerMsg = "";
            if (!game.infected && Math.random() < crossInfectChance) {
              infectPlayerDirect(`☣ ${namesStr} hóa zombie tấn công lén khiến bạn bị lây nhiễm virus (đếm ngược 24 giờ)!`);
              crossPlayerMsg = "\n• Bạn đã bị lây nhiễm virus zombie (đếm ngược 24 giờ)!";
            }

            const crossCompNotes = [];
            game.party.forEach(survivorMember => {
              if (!survivorMember.infected && Math.random() < crossInfectChance) {
                const n = infectCompanionSilently(survivorMember, false);
                if (n) crossCompNotes.push(n);
              }
            });

            addLog(`☣ BIẾN CỐ ĐỒNG ĐỘI: ${namesStr} phát bệnh hóa zombie sau 24 giờ và tấn công lén bạn (-${sneakDmg} Máu)!`);
            if (checkGameOver(`Bạn bị đồng đội hóa zombie (${namesStr}) tấn công lén dẫn đến tử vong!`)) {
              return true;
            }

            showModal({
              title: "☣ ĐỒNG ĐỘI HÓA ZOMBIE TẤN CÔNG LÉN!",
              desc: `Sau 24 giờ đi chung, ${namesStr} bất ngờ phát bệnh biến thành xác sống và lao vào cắn xé bạn từ phía sau!\n\n• Tổn thất: -${sneakDmg} Máu${game.bleeding ? " + CHẢY MÁU" : ""}${crossPlayerMsg}${crossCompNotes.length > 0 ? "\n• " + crossCompNotes.join("\n• ") : ""}`,
              buttons: [{
                label: "Gượng dậy tiếp tục",
                cls: "btn-danger",
                onClick: () => {
                  hideModal();
                  renderAllMap();
                  saveGame();
                }
              }]
            });
          } else {
            SoundManager.playAlert();
            addLog(`☣ BIẾN CỐ ĐỒNG ĐỘI: ${namesStr} phát bệnh hóa zombie sau 24 giờ và lao đi mất dạng khỏi tổ đội!`);
            showModal({
              title: "☣ ĐỒNG ĐỘI BIẾN ĐỔI THÀNH ZOMBIE!",
              desc: `Sau 24 giờ chống chọi vết thương, ${namesStr} mất kiểm soát hoàn toàn, biến thành xác sống và lao vào bóng tối rời khỏi tổ đội.`,
              modalStyle: "info-modal",
              buttons: [{
                label: "Đã rõ",
                cls: "btn-warn",
                onClick: () => {
                  hideModal();
                  renderAllMap();
                  saveGame();
                }
              }]
            });
          }
        }
      }

      if (game.infected) {
        game.infectedRemainingMins = Math.max(0, (game.infectedRemainingMins ?? INFECTION_DURATION_MINS) - elapsedMins);
        if (game.infectedRemainingMins <= 0) {
          addLog("☣ Virus zombie đã xâm chiếm toàn bộ cơ thể sau 24 giờ. Bạn biến thành xác sống!");
          returnToStartScreenOnDeath("Sau đúng 24 giờ chống chọi, virus zombie đã xâm chiếm hoàn toàn cơ thể và biến bạn thành xác sống.");
          return true;
        }
      }

      return false;
    }


    function getUsedBagSlots() {
      return game.inventory.length;
    }

    function addItem(itemId, qty = 1, customDurability = null) {
      const dbItem = ITEMS_DB[itemId];
      if (!dbItem) return false;
      const cap = getMaxBagSlots();

      if (dbItem.type === "equip") {
        if (getUsedBagSlots() + qty > cap) return false;
        const maxDur = dbItem.maxDurability || 3;
        const dur = customDurability !== null ? customDurability : maxDur;
        for (let i = 0; i < qty; i++) {
          game.inventory.push(
            dbItem.slot === "bag"
              ? { id: itemId, qty: 1 }
              : { id: itemId, qty: 1, durability: dur, maxDurability: maxDur }
          );
        }
        return true;
      }

      const existing = game.inventory.find(i => i.id === itemId);
      if (existing) {
        existing.qty += qty;
        return true;
      }
      if (getUsedBagSlots() + 1 > cap) return false;
      game.inventory.push({ id: itemId, qty });
      return true;
    }

    function grantItemWithBagFallback(itemId, qty = 1, onDone = null) {
      if (addItem(itemId, qty)) {
        if (onDone) onDone(true);
        return;
      }
      const dbIt = ITEMS_DB[itemId];
      const cap = getMaxBagSlots();
      SoundManager.playAlert();
      showModal({
        title: `Túi Đầy (${getUsedBagSlots()}/${cap} ô) — Không Thể Cất Thêm!`,
        desc: `Bạn nhặt được ${qty}x ${dbIt.name}, nhưng túi đã đầy ${cap} ô. Hãy vứt bớt 1 món trong túi hoặc bỏ món vừa nhặt.`,
        extraHtml: game.inventory.map((entry, i) => {
          const it = ITEMS_DB[entry.id];
          return `<div class="setting-row">
            <span><strong>${it.name}</strong> (x${entry.qty})</span>
            <button class="btn btn-danger" data-drop-idx="${i}">Vứt món này</button>
          </div>`;
        }).join(""),
        modalStyle: "info-modal",
        buttons: [
          {
            label: `Bỏ lại ${dbIt.name}`,
            cls: "btn-ghost",
            onClick: () => {
              hideModal();
              addLog(`Túi đầy (${cap}/${cap} ô), phải bỏ lại ${qty}x ${dbIt.name}.`);
              if (onDone) onDone(false);
            }
          }
        ]
      });

      document.querySelectorAll("button[data-drop-idx]").forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.dropIdx);
          const removed = game.inventory[idx];
          if (removed) {
            addLog(`Đã vứt bớt ${ITEMS_DB[removed.id]?.name} x${removed.qty} để nhường chỗ túi.`);
            game.inventory.splice(idx, 1);
          }
          hideModal();
          grantItemWithBagFallback(itemId, qty, onDone);
        };
      });
    }

    function countItemInBag(itemId) {
      return game.inventory
        .filter(e => e.id === itemId)
        .reduce((sum, e) => sum + e.qty, 0);
    }

    function hasAnyKnifeForCrafting() {
      const eqW = game.equipped.weapon?.id;
      if (eqW === "knife" || eqW === "scrap_knife") return true;
      return countItemInBag("knife") > 0 || countItemInBag("scrap_knife") > 0;
    }

    function consumeItemsByQty(itemId, neededQty = 1) {
      if (countItemInBag(itemId) < neededQty) return false;
      let leftToRemove = neededQty;
      for (const entry of game.inventory) {
        if (entry.id !== itemId || leftToRemove <= 0) continue;
        const take = Math.min(entry.qty, leftToRemove);
        entry.qty -= take;
        leftToRemove -= take;
      }
      game.inventory = game.inventory.filter(e => e.qty > 0);
      return true;
    }

    function equipItemFromInventory(invIdx) {
      const entry = game.inventory[invIdx];
      if (!entry) return;
      const item = ITEMS_DB[entry.id];
      if (!item || item.type !== "equip") return;

      SoundManager.playClick();
      const slot = item.slot;
      const prevEquipped = game.equipped[slot];

      if (slot === "bag") {
        game.equipped.bag = { id: entry.id };
        game.inventory.splice(invIdx, 1);
        if (prevEquipped) addItem(prevEquipped.id, 1);
        addLog(`Đã gắn ${item.name} (+${item.bagBonus} ô ➔ tổng ${getMaxBagSlots()} ô chứa đồ).`);
        renderAllMap();
        saveGame();
        return;
      }

      const maxDur = entry.maxDurability || item.maxDurability || 3;
      const curDur = entry.durability !== undefined ? entry.durability : maxDur;
      game.equipped[slot] = { id: entry.id, durability: curDur, maxDurability: maxDur };
      game.inventory.splice(invIdx, 1);

      if (prevEquipped) addItem(prevEquipped.id, 1, prevEquipped.durability);
      if (item.maxHp) game.baseHp = Math.min(getTotalMaxHp(), game.baseHp + item.maxHp);
      addLog(`Trang bị ${item.name} (Độ bền ${curDur}/${maxDur}) vào ${EQUIP_SLOT_META.find(s => s.key === slot).label}.`);
      renderAllMap();
      saveGame();
    }

    function unequipSlot(slotKey) {
      const eq = game.equipped[slotKey];
      if (!eq) return;

      if (slotKey === "bag") {
        if (getUsedBagSlots() + 1 > BASE_BAG_SLOTS) {
          addLog(`Không thể tháo ${ITEMS_DB[eq.id].name}: đồ trong túi đang vượt quá ${BASE_BAG_SLOTS} ô cơ bản!`);
          showModal({
            title: "Không Thể Tháo Balo!",
            desc: `Túi nhỏ cơ bản chỉ có ${BASE_BAG_SLOTS} ô, nhưng bạn đang chứa ${getUsedBagSlots()} ô đồ. Hãy dùng hoặc vứt bớt đồ trước khi tháo balo.`,
            modalStyle: "info-modal",
            buttons: [{ label: "Đã hiểu", cls: "btn-primary", onClick: hideModal }]
          });
          return;
        }
        SoundManager.playClick();
        const item = ITEMS_DB[eq.id];
        game.equipped.bag = null;
        addItem(eq.id, 1);
        addLog(`Tháo ${item.name} cất vào túi nhỏ (${BASE_BAG_SLOTS} ô).`);
        renderAllMap();
        saveGame();
        return;
      }

      if (getUsedBagSlots() + 1 > getMaxBagSlots()) {
        addLog(`Túi đã đầy (${getUsedBagSlots()}/${getMaxBagSlots()} ô), không thể tháo ${ITEMS_DB[eq.id].name}!`);
        return;
      }
      SoundManager.playClick();
      const item = ITEMS_DB[eq.id];
      game.equipped[slotKey] = null;
      addItem(eq.id, 1, eq.durability);
      if (game.baseHp > getTotalMaxHp()) game.baseHp = getTotalMaxHp();
      addLog(`Tháo ${item.name} (Độ bền ${eq.durability}/${eq.maxDurability}) cất vào túi.`);
      renderAllMap();
      saveGame();
    }

    function equipItemToCompanion(partyIdx, npcSlotKey, invIdx) {
      const member = game.party[partyIdx];
      const entry = game.inventory[invIdx];
      if (!member || !entry) return;
      const item = ITEMS_DB[entry.id];
      if (!item || item.type !== "equip" || item.slot === "bag") return;

      member.gear = member.gear || { slot1: null, slot2: null };
      const prev = member.gear[npcSlotKey];
      const maxDur = entry.maxDurability || item.maxDurability || 3;
      const curDur = entry.durability !== undefined ? entry.durability : maxDur;

      member.gear[npcSlotKey] = { id: entry.id, durability: curDur, maxDurability: maxDur };
      game.inventory.splice(invIdx, 1);
      if (prev) addItem(prev.id, 1, prev.durability);

      const npc = NPC_COMPANIONS_DB.find(n => n.id === member.id);
      SoundManager.playClick();
      addLog(`Trang bị ${item.name} (${curDur}/${maxDur}) cho đồng hành ${npc ? npc.name : "NPC"}.`);
      renderAllMap();
      saveGame();
    }

    function unequipCompanionSlot(partyIdx, npcSlotKey) {
      const member = game.party[partyIdx];
      if (!member || !member.gear || !member.gear[npcSlotKey]) return;
      if (getUsedBagSlots() + 1 > getMaxBagSlots()) {
        addLog(`Túi đầy (${getUsedBagSlots()}/${getMaxBagSlots()} ô), không thể tháo đồ đồng hành!`);
        return;
      }
      const eq = member.gear[npcSlotKey];
      member.gear[npcSlotKey] = null;
      addItem(eq.id, 1, eq.durability);
      const npc = NPC_COMPANIONS_DB.find(n => n.id === member.id);
      SoundManager.playClick();
      addLog(`Tháo ${ITEMS_DB[eq.id].name} của ${npc ? npc.name : "NPC"} cất vào túi.`);
      renderAllMap();
      saveGame();
    }

    function dismissCompanion(npcId) {
      const idx = game.party.findIndex(m => m.id === npcId);
      if (idx === -1) return;
      const member = game.party[idx];
      if (member.gear) {
        ["slot1", "slot2"].forEach(k => {
          if (member.gear[k] && getUsedBagSlots() + 1 <= getMaxBagSlots()) {
            addItem(member.gear[k].id, 1, member.gear[k].durability);
          }
        });
      }
      SoundManager.playClick();
      const npc = NPC_COMPANIONS_DB.find(n => n.id === npcId);
      game.party.splice(idx, 1);
      if (game.baseHp > getTotalMaxHp()) game.baseHp = getTotalMaxHp();
      addLog(`Đồng hành ${npc ? npc.name : "NPC"} đã rời khỏi tổ đội.`);
      renderAllMap();
      saveGame();
    }

    function healCompanionWithBandage(npcId) {
      const member = game.party.find(m => m.id === npcId);
      if (!member) return;
      const npc = NPC_COMPANIONS_DB.find(n => n.id === npcId);

      let usedItemName = "";
      let healVal = 0;
      if (consumeItemsByQty("temp_bandage", 1)) { usedItemName = "Băng gạc tạm thời"; healVal = 0; }
      else if (consumeItemsByQty("bandage", 1)) { usedItemName = "Băng gạc y tế"; healVal = 25; }
      else if (consumeItemsByQty("medkit", 1)) { usedItemName = "Bộ sơ cứu chuẩn"; healVal = 45; }
      else return;

      SoundManager.playHeal();
      member.bleeding = false;
      member.bleedActions = 0;
      member.hp = Math.min(member.maxHp, member.hp + healVal);
      addLog(`Dùng ${usedItemName} băng bó cho ${npc ? npc.name : "NPC"}: đã cầm máu${healVal > 0 ? ` & hồi +${healVal} Máu` : ""}!`);
      renderAllMap();
      saveGame();
    }

    function isRecipeVisible(recipe) {
      if (!recipe.questUnlockFlag) return true;
      return Boolean(game.quest && game.quest[recipe.questUnlockFlag]);
    }

    function canCraftRecipe(recipe) {
      if (!isRecipeVisible(recipe)) return false;
      const curNode = getNode(game.currentId);
      if (recipe.category === "station") {
        if (!curNode || !curNode.craftStation) return false;
        const ctx = getActiveFloorContext(curNode);
        if (!ctx.floorClear) return false;
      }
      if (recipe.requiresKnifeTool && !hasAnyKnifeForCrafting()) return false;
      for (const ing of recipe.ingredients) {
        if (countItemInBag(ing.id) < ing.qty) return false;
      }
      return true;
    }

    function executeCraftRecipe(recipeId) {
      const recipe = CRAFT_RECIPES.find(r => r.id === recipeId);
      if (!recipe || !canCraftRecipe(recipe)) return;

      for (const ing of recipe.ingredients) {
        consumeItemsByQty(ing.id, ing.qty);
      }

      ensureRunStatsInit();
      game.stats.craftedCount = (game.stats.craftedCount || 0) + 1;
      if (recipe.category === "station") {
        game.stats.stationCraftedCount = (game.stats.stationCraftedCount || 0) + 1;
      }
      updateSideGoalsProgress();

      grantItemWithBagFallback(recipe.outputId, recipe.outputQty, () => {
        SoundManager.playLootSuccess();
        addLog(`Chế tạo thành công: ${recipe.outputQty}x ${ITEMS_DB[recipe.outputId].name}!`);

        if (recipe.outputId === "crude_generator") {
          game.quest.genCrafted = true;
        } else if (recipe.outputId === "fuel_can") {
          game.quest.fuelCanCrafted = true;
          addLog("Đã chế tạo Can xăng rỗng! Hãy mang tới Trạm Xăng Quốc Lộ để bơm đầy nhiên liệu.");
        }

        advanceTime(15, `chế tạo ${ITEMS_DB[recipe.outputId].name}`);
        syncMainQuestProgression(true);
        checkAndUnlockAchievements(true);
      });
    }

    function buildCraftHtml() {
      const curNode = getNode(game.currentId);
      const isAtStation = Boolean(curNode && curNode.craftStation);
      const isStationCleared = isAtStation && getActiveFloorContext(curNode).floorClear;

      const renderRecipeItem = (r) => {
        const ok = canCraftRecipe(r);
        const ingTexts = r.ingredients.map(ing => {
          const have = countItemInBag(ing.id);
          const color = have >= ing.qty ? "var(--ok)" : "var(--danger)";
          return `<span style="color:${color};">${ITEMS_DB[ing.id].name} (${have}/${ing.qty})</span>`;
        });
        if (r.requiresKnifeTool) {
          const hasK = hasAnyKnifeForCrafting();
          ingTexts.push(`<span style="color:${hasK ? "var(--ok)" : "var(--danger)"};">Có 1 Dao (${hasK ? "Có" : "Thiếu"})</span>`);
        }

        return `
          <div class="craft-card">
            <div class="craft-info">
              <div class="craft-name">${r.title}</div>
              <div class="craft-desc">${r.desc}</div>
              <div class="craft-req">Cần: ${ingTexts.join(" + ")}</div>
            </div>
            <button class="btn btn-ok" data-craft-id="${r.id}" ${ok ? "" : "disabled"}>Chế tạo</button>
          </div>
        `;
      };

      const basicRecipes = CRAFT_RECIPES.filter(r => r.category === "basic" && isRecipeVisible(r));
      const stationRecipes = CRAFT_RECIPES.filter(r => r.category === "station" && isRecipeVisible(r));

      const canShowStationRecipes = isAtStation && isStationCleared;
      const stationStatus = !isAtStation
        ? `<span style="color:var(--danger);">(Cần tìm nơi có Bàn Chế Tạo — VD: Tiệm Linh Khí)</span>`
        : (!isStationCleared
            ? `<span style="color:var(--warn);">(Cần dọn dẹp sạch phòng này để mở bàn chế tạo)</span>`
            : `<span style="color:var(--ok);">(Đang ở bàn chế tạo chuyên dụng)</span>`);

      return `
        <div class="craft-section-title" style="margin-top:0;">1. Chế tạo cơ bản (Mọi lúc)</div>
        ${basicRecipes.map(renderRecipeItem).join("")}
        <div class="craft-section-title">2. Chế tạo chuyên dụng ${stationStatus}</div>
        ${canShowStationRecipes ? stationRecipes.map(renderRecipeItem).join("") : ""}
      `;
    }

    function bindCraftEvents() {
      document.querySelectorAll("button[data-craft-id]").forEach(btn => {
        btn.onclick = () => executeCraftRecipe(btn.dataset.craftId);
      });
    }


    function buildPartyHtml() {
      const hasBandageOrMed = countItemInBag("bandage") > 0 || countItemInBag("temp_bandage") > 0 || countItemInBag("medkit") > 0;
      const equippableInBag = game.inventory
        .map((entry, invIdx) => ({ entry, invIdx, item: ITEMS_DB[entry.id] }))
        .filter(x => x.item && x.item.type === "equip" && x.item.slot !== "bag");

      const slots = [0, 1].map(pIdx => {
        const member = game.party[pIdx];
        if (!member) {
          return `<div class="party-slot empty"><div>Ô đồng hành ${pIdx + 1}: Trống</div><div style="font-size:10px;">Gặp người sống sót trên đường để ghép đội</div></div>`;
        }
        member.gear = member.gear || { slot1: null, slot2: null };
        const npc = NPC_COMPANIONS_DB.find(n => n.id === member.id);
        const bleedBadge = member.bleeding
          ? `<span class="party-bleed-tag">⚠ CHẢY MÁU (${member.bleedActions || 0}/4)</span>`
          : "";
        const needHeal = member.bleeding || member.hp < member.maxHp;

        const gearRowsHtml = NPC_GEAR_SLOT_META.map(gMeta => {
          const eq = member.gear[gMeta.key];
          if (eq) {
            const it = ITEMS_DB[eq.id];
            return `
              <div class="npc-gear-row">
                <span><strong>${it.name}</strong> <span style="color:var(--warn);">(${eq.durability}/${eq.maxDurability})</span></span>
                <button class="btn-unequip-npc" data-unequip-p="${pIdx}" data-unequip-s="${gMeta.key}">Tháo</button>
              </div>
            `;
          }
          const opts = equippableInBag.map(x => {
            const dur = x.entry.durability ?? x.item.maxDurability ?? 3;
            return `<option value="${x.invIdx}">${x.item.name} (${dur}/${x.item.maxDurability || 3})</option>`;
          }).join("");
          return `
            <div class="npc-gear-row">
              <span style="color:var(--muted);">${gMeta.label}:</span>
              ${equippableInBag.length > 0
                ? `<select class="npc-gear-select" data-equip-p="${pIdx}" data-equip-s="${gMeta.key}"><option value="">-- Mặc đồ --</option>${opts}</select>`
                : `<span style="color:var(--muted);">Trống</span>`}
            </div>
          `;
        }).join("");

        return `
          <div class="party-slot ${member.bleeding ? "bleeding-slot" : ""}">
            <div>
              <div class="party-name">
                <span>${npc.name}</span>
                ${bleedBadge}
              </div>
              <div class="party-role">${npc.role} (${npc.statText})</div>
              <div class="party-hp-line">Máu: ${member.hp}/${member.maxHp} • ${npc.buffText}</div>
            </div>
            <div class="npc-gear-box">${gearRowsHtml}</div>
            <div class="party-actions">
              ${needHeal ? `<button class="btn-heal-npc" data-heal-npcid="${npc.id}" ${hasBandageOrMed ? "" : "disabled"}>Băng bó</button>` : ""}
              <button class="btn-dismiss-npc" data-npcid="${npc.id}">Tách nhóm</button>
            </div>
          </div>
        `;
      });

      return `
        <div style="font-size:10.5px; color:var(--muted); margin-bottom:4px;">
          * Mỗi đồng hành: tăng tỉ lệ rơi thêm +1 đồ khi lục soát (1 người: 15% • 2 người: 40%), có 2 ô trang bị, và tăng +15% tiêu hao thể lực khi đi chung.
        </div>
        <div class="party-grid">${slots.join("")}</div>
      `;
    }

    function bindPartyEvents() {
      document.querySelectorAll("button[data-npcid]").forEach(btn => {
        btn.onclick = () => dismissCompanion(btn.dataset.npcid);
      });
      document.querySelectorAll("button[data-heal-npcid]").forEach(btn => {
        btn.onclick = () => healCompanionWithBandage(btn.dataset.healNpcid);
      });
      document.querySelectorAll("button[data-unequip-p]").forEach(btn => {
        btn.onclick = () => unequipCompanionSlot(Number(btn.dataset.unequipP), btn.dataset.unequipS);
      });
      document.querySelectorAll("select[data-equip-p]").forEach(sel => {
        sel.onchange = () => {
          if (sel.value === "") return;
          equipItemToCompanion(Number(sel.dataset.equipP), sel.dataset.equipS, Number(sel.value));
        };
      });
    }

    function buildEquipHtml() {
      return `
        <div class="equip-grid">
          ${EQUIP_SLOT_META.map(meta => {
            const eq = game.equipped[meta.key];
            if (!eq) {
              return `
                <div class="equip-slot empty">
                  <div>
                    <div class="equip-slot-label">${meta.label}</div>
                    <div class="equip-slot-val">Trống</div>
                  </div>
                </div>
              `;
            }
            const item = ITEMS_DB[eq.id];
            const rarity = item.rarity || "common";
            const durLine = meta.key === "bag"
              ? `<div class="equip-durability">Mở rộng: +${item.bagBonus} ô túi</div>`
              : `<div class="equip-durability">Độ bền: ${eq.durability}/${eq.maxDurability}</div>`;

            return `
              <div class="equip-slot rarity-${rarity}">
                <div>
                  <div class="equip-slot-label">${meta.label}</div>
                  <div class="equip-slot-head" style="margin-top:3px;">
                    <div class="item-icon-box">${ITEM_ICONS[eq.id] || ""}</div>
                    <div>
                      <div class="equip-slot-val">${item.name}</div>
                      <span class="r-tag ${rarity}">${RARITY_LABELS[rarity]}</span>
                    </div>
                  </div>
                  <div class="equip-slot-stat" style="margin-top:3px;">${item.desc}</div>
                  ${durLine}
                </div>
                <button data-slot="${meta.key}">Tháo</button>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    function bindEquipEvents() {
      document.querySelectorAll("button[data-slot]").forEach(btn => {
        btn.onclick = () => unequipSlot(btn.dataset.slot);
      });
    }

    function buildInventoryHtml() {
      const cap = getMaxBagSlots();
      if (game.inventory.length === 0) {
        return `<span style="color:var(--muted); font-size:11.5px;">Túi nhỏ trống (0/${cap} ô). Hãy khảo sát và lục soát các khu vực.</span>`;
      }

      return `
        <div style="font-size:10.5px; color:var(--muted);">Gắn Balo vào Ô 4 Trang bị để mở rộng sức chứa túi.</div>
        <div class="inv-list">
          ${game.inventory.map((entry, idx) => {
            const item = ITEMS_DB[entry.id];
            const rarity = item.rarity || "common";
            const isEquip = item.type === "equip";
            const isQuest = item.type === "quest";
            const isMat = item.type === "mat";

            let metaTag = "";
            if (isEquip && item.slot !== "bag") {
              const maxDur = entry.maxDurability || item.maxDurability || 3;
              const curDur = entry.durability !== undefined ? entry.durability : maxDur;
              metaTag = `<span class="inv-meta">Bền: ${curDur}/${maxDur}</span>`;
            } else if (isEquip && item.slot === "bag") {
              metaTag = `<span class="inv-meta">+${item.bagBonus} ô túi</span>`;
            } else if (isQuest) {
              metaTag = `<span class="inv-meta">Nhiệm vụ</span>`;
            } else if (isMat) {
              metaTag = `<span class="inv-meta">Nguyên liệu</span>`;
            }

            const useBtn = (isQuest || isMat)
              ? ""
              : `<button class="${isEquip ? "btn-equip-item" : ""}" data-use-idx="${idx}">${isEquip ? (item.slot === "bag" ? "Gắn balo" : "Trang bị") : "Dùng"}</button>`;
            const dropBtn = isQuest ? "" : `<button class="btn-drop-item" data-drop-bag-idx="${idx}">Vứt</button>`;

            return `
              <div class="inv-item rarity-${rarity}">
                <div class="inv-item-main">
                  <div class="item-icon-box">${ITEM_ICONS[entry.id] || ""}</div>
                  <div class="inv-item-text">
                    <div class="inv-item-title">
                      <strong>${item.name}</strong>
                      <span>x${entry.qty}</span>
                      <span class="r-tag ${rarity}">${RARITY_LABELS[rarity]}</span>
                    </div>
                    <div class="inv-item-sub">${isMat ? (metaTag || "") : `${item.desc} ${metaTag ? "• " + metaTag : ""}`}</div>
                  </div>
                </div>
                <div class="inv-item-btns">
                  ${useBtn}
                  ${dropBtn}
                </div>
              </div>
            `;
          }).join("")}
        </div>
      `;
    }

    function bindInventoryEvents() {
      document.querySelectorAll("button[data-use-idx]").forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.useIdx);
          const entry = game.inventory[idx];
          if (!entry) return;
          const item = ITEMS_DB[entry.id];
          if (item.type === "equip") {
            equipItemFromInventory(idx);
            return;
          }
          if (item.type === "food" || item.type === "drink") {
            SoundManager.playClick();
            game.hunger = Math.max(0, Math.min(100, game.hunger + (item.hunger || 0)));
            game.thirst = Math.max(0, Math.min(100, game.thirst + (item.thirst || 0)));
            game.stamina = Math.min(game.maxStamina, game.stamina + (item.sta || 0));
            addLog(`Dùng ${item.name}: hồi phục thể trạng (No ${game.hunger}, Khát ${game.thirst}).`);
          } else if (item.type === "med") {
            SoundManager.playHeal();
            const docBonus = (getScenario().role === "Bác sĩ" || getScenario().role === "Y tá") ? 6 : 0;
            const nurseBonus = getPartyAndGearModifiers().medBonus;
            const totalHeal = (item.hp || 0) > 0 ? ((item.hp || 0) + docBonus + nurseBonus) : 0;
            if (totalHeal > 0) game.baseHp = Math.min(getTotalMaxHp(), game.baseHp + totalHeal);
            game.stamina = Math.min(game.maxStamina, game.stamina + (item.sta || 0));
            let bleedNote = "";
            if (item.stopsBleed && game.bleeding) {
              game.bleeding = false;
              bleedNote = "đã CẦM MÁU vết thương";
            }
            const healText = totalHeal > 0 ? `hồi +${totalHeal} Máu` : "không hồi máu";
            addLog(`Dùng ${item.name}: ${healText}${bleedNote ? " & " + bleedNote : ""}.`);
          }
          entry.qty -= 1;
          if (entry.qty <= 0) game.inventory.splice(idx, 1);
          renderAllMap();
          saveGame();
        };
      });

      document.querySelectorAll("button[data-drop-bag-idx]").forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.dropBagIdx);
          const entry = game.inventory[idx];
          if (!entry) return;
          SoundManager.playClick();
          const name = ITEMS_DB[entry.id]?.name || "vật phẩm";
          entry.qty -= 1;
          if (entry.qty <= 0) game.inventory.splice(idx, 1);
          addLog(`Đã vứt bỏ 1 ${name} khỏi túi.`);
          renderAllMap();
          saveGame();
        };
      });
    }


    function getCombatPreviewNumbers() {
      const slot = getTimeSlot(game.minutes);
      const staBonus = Math.floor(game.stamina / 25);
      const { fightBonus, runBonus, dmgReduce } = getEquipCombatModifiers();
      const fightTimePenalty = slot === "night" ? -2 : (slot === "dusk" ? -1 : 0);
      const runTimeBonus = slot === "night" ? 1 : 0;
      const fightBase = getTotalAtk() + staBonus + fightBonus + fightTimePenalty;
      const runBase = getTotalSpd() + staBonus + runBonus + runTimeBonus;
      return { slot, staBonus, fightBonus, runBonus, dmgReduce, fightBase, runBase };
    }

    function openCombatModal(node, introMsg, options = { enemyType: "zombie", enemyMod: 0, packCount: 1 }) {
      SoundManager.playAlert();
      const enemyMod = options.enemyMod || 0;
      const enemyType = options.enemyType || "zombie";
      const packCount = options.packCount || 1;
      const enemyPower = calcEnemyPower(node, enemyMod);
      const phase = getPhaseLabel(game.minutes);
      const p = getCombatPreviewNumbers();

      const enemyLabel = enemyType === "bandit"
        ? `Nhóm ${packCount} kẻ cướp`
        : (packCount > 1 ? `Nhóm ${packCount} zombie` : "Zombie đơn lẻ");

      const extraHtml = `
        <div>• <strong>Đối thủ:</strong> ${enemyLabel} • <strong>Sức mạnh:</strong> <span style="color:var(--danger); font-weight:700;">${enemyPower}</span></div>
        <div>• <strong>Thời điểm:</strong> Ngày ${game.day} • ${phase}</div>
        <div>• <strong>Đội hình:</strong> Đánh ~${p.fightBase} • Liều đánh ~${p.fightBase + 3} • Chạy ~${p.runBase} • Giảm ST: -${p.dmgReduce}</div>
        <div style="font-size:11px; color:var(--warn);">• <strong>Liều đánh phủ đầu:</strong> +3 sức mạnh đánh, tốn thêm +4 TL, thắng chắc chắn rơi đồ; nếu thua chịu +40% sát thương & +20% chảy máu.</div>
      `;

      showModal({
        title: `Chạm Trán — ${node.name} (${enemyLabel})!`,
        desc: introMsg,
        extraHtml,
        buttons: [
          {
            label: "ĐÁNH TRỰC DIỆN",
            cls: "btn-danger",
            onClick: () => {
              startCompactActionProgress({
                title: `Giao chiến với ${enemyLabel}`,
                statusText: "Đang giao tranh trực diện...",
                isDanger: true,
                onSoundTick: () => SoundManager.playCombatHit(),
                onComplete: () => resolveCombat(node, enemyPower, "fight", { ...options, enemyLabel })
              });
            }
          },
          {
            label: "LIỀU ĐÁNH PHỦ ĐẦU (+3 Đánh)",
            cls: "btn-warn",
            disabled: game.stamina < 8,
            onClick: () => {
              startCompactActionProgress({
                title: `Liều đánh phủ đầu ${enemyLabel}`,
                statusText: "Dồn toàn lực tấn công phủ đầu...",
                isDanger: true,
                onSoundTick: () => SoundManager.playCombatHit(),
                onComplete: () => resolveCombat(node, enemyPower, "gamble", { ...options, enemyLabel })
              });
            }
          },
          {
            label: "BỎ TRỐN",
            cls: "btn-ghost",
            onClick: () => {
              startCompactActionProgress({
                title: `Bỏ trốn khỏi ${enemyLabel}`,
                statusText: "Đang tìm lối thoát khỏi vòng vây...",
                isDanger: false,
                onSoundTick: () => SoundManager.playMove(),
                onComplete: () => resolveCombat(node, enemyPower, "run", { ...options, enemyLabel })
              });
            }
          }
        ]
      });
    }

    function resolveCombat(node, enemyPower, mode, options = {}) {
      ensureRunStatsInit();
      game.stats.combatsCount += 1;
      const diff = getDifficultyConfig();
      const p = getCombatPreviewNumbers();
      const partyMult = getPartyStaminaMultiplier();
      const riskVal = getNodeRiskVal(node);
      const enemyType = options.enemyType || "zombie";
      const enemyLabel = options.enemyLabel || "Địch";
      const ctx = getActiveFloorContext(node);
      const isGamble = mode === "gamble";
      const isFightLike = mode === "fight" || isGamble;

      const roll = isFightLike ? randInt(-3, 4) : randInt(-2, 5);
      const baseScore = isGamble ? (p.fightBase + 3) : (mode === "fight" ? p.fightBase : p.runBase);
      const total = baseScore + roll;

      if (isFightLike) SoundManager.playCombatHit();
      else SoundManager.playMove();

      let durReport = { brokenNames: [], damagedNotes: [] };
      if (isFightLike) durReport = applyCombatEquipDurabilityLoss();

      const durHtml = (durReport.brokenNames.length > 0 || durReport.damagedNotes.length > 0)
        ? `<div style="color:var(--warn); margin-top:4px;">• <strong>Độ bền trang bị:</strong> ${
            [...durReport.brokenNames.map(n => `${n} VỠ HỎNG (0)`), ...durReport.damagedNotes].join(" | ")
          }</div>`
        : "";

      if (total >= enemyPower) {
        if (isFightLike) {
          const baseSta = isGamble ? 16 : 12;
          const staSpent = Math.round(baseSta * partyMult);
          game.stamina = Math.max(0, game.stamina - staSpent);
          game.thirst = Math.max(0, game.thirst - 3);
          const scratchBleed = rollInflictBleeding(enemyType === "zombie" ? 0.16 : 0.12, false);
          const infWin = evaluateZombieInfectionOnEncounter(enemyType, true);

          const defeatedCount = options.packCount || 1;
          if (enemyType === "bandit") {
            game.stats.banditsKilled = (game.stats.banditsKilled || 0) + defeatedCount;
          } else {
            game.stats.zombiesKilled = (game.stats.zombiesKilled || 0) + defeatedCount;
          }
          updateSideGoalsProgress();

          const infWinHtml = [
            infWin.playerNewlyInfected ? `<div style="color:var(--danger); font-weight:700;">• ☣ NHIỄM VIRUS: Bạn đã bị lây nhiễm virus zombie (đếm ngược 24 giờ)!</div>` : "",
            ...infWin.companionWoundNotes.map(n => `<div style="color:var(--warn);">• ${n}</div>`)
          ].join("");

          let bonusDropText = "Không có vật phẩm rơi thêm.";
          const finishWin = () => {
            addLog(`${isGamble ? "Liều đánh phủ đầu" : "Đánh"} thắng ${enemyLabel} tại ${node.name} (${total} vs ${enemyPower}, -${staSpent} TL).`);
            if (typeof options.onAfterWin === "function") {
              const handled = options.onAfterWin();
              if (handled) return;
            }
            if (!node.isAirdrop) {
              onFloorClearedSuccess(node, ctx);
            }
            checkAndUnlockAchievements(true);
            showModal({
              title: isGamble ? "Kết Quả — PHỦ ĐẦU THẮNG LỢI!" : "Kết Quả Chiến Đấu — THẮNG LỢI",
              desc: `Bạn và tổ đội đã hạ gục ${enemyLabel} tại ${ctx.floor.label} (${node.name}).`,
              extraHtml: `
                <div>• <strong>Điểm giao tranh:</strong> ${total} vs ${enemyPower} (Thắng)</div>
                <div>• <strong>Tiêu hao:</strong> -${staSpent} TL, -3 Khát (+20 phút)</div>
                <div style="color:var(--ok);">• <strong>Chiến lợi phẩm:</strong> ${bonusDropText}</div>
                ${scratchBleed.playerGotBleed ? `<div style="color:var(--danger);">• <strong>Cảnh báo:</strong> Bị trầy xước gây CHẢY MÁU!</div>` : ""}
                ${infWinHtml}
                ${durHtml}
                <div class="diary-flavor-note">📝 ${getLocationFlavorNote(node, "fight_win")}</div>
              `,
              modalStyle: "ok-modal",
              buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); advanceTime(20, "chiến đấu"); reopenNodeSheetIfNeeded(); } }]
            });
          };

          const dropChance = isGamble ? 1.0 : 0.30;
          if (Math.random() < dropChance) {
            const dropId = rollBattleBonusBuffItem();
            grantItemWithBagFallback(dropId, 1, (ok) => {
              bonusDropText = ok ? `+1 ${ITEMS_DB[dropId].name}` : `Rớt ${ITEMS_DB[dropId].name} nhưng túi đầy`;
              finishWin();
            });
          } else {
            finishWin();
          }
        } else {
          const staSpent = Math.round(9 * partyMult);
          game.stamina = Math.max(0, game.stamina - staSpent);
          game.thirst = Math.max(0, game.thirst - 3);
          addLog(`Bỏ trốn thành công khỏi ${enemyLabel} tại ${node.name} (${total} vs ${enemyPower}, -${staSpent} TL).`);
          showModal({
            title: "Kết Quả Bỏ Trốn — THOÁT AN TOÀN",
            desc: `Bạn đã rút lui khỏi ${enemyLabel} tại ${node.name} an toàn.`,
            extraHtml: `
              <div>• <strong>Điểm bỏ trốn:</strong> ${total} vs ${enemyPower} (Thoát)</div>
              <div>• <strong>Tiêu hao:</strong> -${staSpent} TL, -3 Khát (+15 phút)</div>
              <div class="diary-flavor-note">📝 ${getLocationFlavorNote(node, "run_win")}</div>
            `,
            modalStyle: "info-modal",
            buttons: [{ label: "Tiếp tục", cls: "btn-primary", onClick: () => { hideModal(); advanceTime(15, "bỏ trốn"); reopenNodeSheetIfNeeded(); } }]
          });
        }
        return;
      }

      const gap = enemyPower - total;
      let tierLabel = "";
      let rawDmg = 0;
      let baseStaLoss = 0;
      let baseBleedChance = 0.35;

      if (isFightLike) {
        if (gap <= 3) { tierLabel = isGamble ? "PHẢN ĐÒN THƯƠNG NHẸ" : "THƯƠNG NHẸ"; rawDmg = 8 + riskVal * 2; baseStaLoss = 12; baseBleedChance = 0.35; }
        else if (gap <= 7) { tierLabel = isGamble ? "PHẢN ĐÒN THƯƠNG NẶNG" : "THƯƠNG NẶNG"; rawDmg = 15 + riskVal * 3; baseStaLoss = 16; baseBleedChance = 0.55; }
        else { tierLabel = isGamble ? "PHỦ ĐẦU THẤT BẠI" : "BỊ ÁP ĐẢO"; rawDmg = 24 + riskVal * 4; baseStaLoss = 20; baseBleedChance = 0.72; }

        if (isGamble) {
          rawDmg = Math.round(rawDmg * 1.40);
          baseStaLoss += 4;
          baseBleedChance = Math.min(0.95, baseBleedChance + 0.20);
        }
      } else {
        if (gap <= 3) { tierLabel = "XÂY XÁT LÚC CHẠY"; rawDmg = 5 + riskVal * 2; baseStaLoss = 10; baseBleedChance = 0.25; }
        else if (gap <= 7) { tierLabel = "VẤP NGÃ BỊ QUÀO"; rawDmg = 11 + riskVal * 2; baseStaLoss = 14; baseBleedChance = 0.42; }
        else { tierLabel = "BỊ CHẶN ĐƯỜNG"; rawDmg = 18 + riskVal * 3; baseStaLoss = 17; baseBleedChance = 0.60; }
      }

      const staLoss = Math.round(baseStaLoss * partyMult);
      game.stamina = Math.max(0, game.stamina - staLoss);
      game.thirst = Math.max(0, game.thirst - 4);
      const scaledDmg = Math.round(rawDmg * diff.dmgTakenMult);
      const finalDmg = Math.max(2, scaledDmg - p.dmgReduce);
      game.baseHp = Math.max(0, game.baseHp - finalDmg);
      const bleedResult = rollInflictBleeding(baseBleedChance, mode === "run");
      const infLose = evaluateZombieInfectionOnEncounter(enemyType, false);

      if (checkGameOver(`Bạn gục ngã sau pha va chạm với ${enemyLabel} tại ${node.full}.`)) return;

      addLog(`${tierLabel} trước ${enemyLabel} tại ${node.name}: -${finalDmg} Máu, -${staLoss} TL${game.bleeding ? " [CHẢY MÁU]" : ""}.`);
      saveGame();

      const infLoseHtml = [
        infLose.playerNewlyInfected ? `<div style="color:var(--danger); font-weight:700;">• ☣ NHIỄM VIRUS: Bạn đã bị lây nhiễm virus zombie (đếm ngược 24 giờ)!</div>` : "",
        ...infLose.companionWoundNotes.map(n => `<div style="color:var(--warn);">• ${n}</div>`)
      ].join("");

      showModal({
        title: `Kết Quả Giao Tranh — ${tierLabel}`,
        desc: `Bạn đã thoát khỏi pha đụng độ ${enemyLabel} tại ${node.name} nhưng chịu tổn thất.`,
        extraHtml: `
          <div>• <strong>Điểm so sánh:</strong> ${total} vs ${enemyPower} (Thất thế)</div>
          <div style="color:var(--danger);">• <strong>Tổn thất:</strong> -${finalDmg} Máu, -${staLoss} TL, -4 Khát</div>
          <div style="color:${game.bleeding ? "var(--danger)" : "var(--ok)"};">• <strong>Chảy máu:</strong> ${game.bleeding ? "ĐANG CHẢY MÁU (cần Băng gạc)" : "Không chảy máu"}</div>
          ${bleedResult.newlyBleedingNpcs.length > 0 ? `<div style="color:var(--warn);">• <strong>Đồng hành chảy máu:</strong> ${bleedResult.newlyBleedingNpcs.join(", ")}</div>` : ""}
          ${infLoseHtml}
          ${durHtml}
          <div class="diary-flavor-note">📝 ${getLocationFlavorNote(node, isFightLike ? "fight_lose" : "run_lose")}</div>
        `,
        buttons: [{
          label: "Tiếp tục sinh tồn",
          cls: "btn-primary",
          onClick: () => { hideModal(); advanceTime(isFightLike ? 25 : 18, "va chạm"); reopenNodeSheetIfNeeded(); }
        }]
      });
    }

