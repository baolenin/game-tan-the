// ============================================================
// 2/5 - ENGINE-WORLD-EVENTS.JS
// Tình huống ngẫu nhiên, tiếp tế trực thăng, làn sóng zombie, di chuyển, nghỉ ngơi & lục soát
// ============================================================

    const IMPACT_SCENARIOS = [
      {
        id: "gunshots_distant",
        context: "road",
        title: "Tiếng súng nổ vang lên từ xa",
        desc: "Khi tiến gần khu vực này, tiếng súng dồn dập vọng lại kèm khói bốc lên ở góc đường.",
        optA: "Lại gần kiểm tra",
        optB: "Tránh xa đi tiếp",
        runA: (node) => {
          advanceTime(15, "tiến lại gần nơi có tiếng súng");
          if (!game.scenarioId) return;
          if (Math.random() < 0.50) {
            const pool = ["knife", "baton", "crowbar", "bandage", "medkit", "canned"];
            const dropId = pool[Math.floor(Math.random() * pool.length)];
            grantItemWithBagFallback(dropId, 1, (ok) => {
              SoundManager.playLootSuccess();
              const msg = ok ? `Lục quanh bãi đấu súng gần ${node.name} và nhặt được 1 ${ITEMS_DB[dropId].name}.` : `Thấy 1 ${ITEMS_DB[dropId].name} nhưng túi đầy đành bỏ lại.`;
              addLog(msg);
              showModal({
                title: "Kiểm Tra Bãi Tiếng Súng",
                desc: msg,
                modalStyle: "ok-modal",
                buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); reopenNodeSheetIfNeeded(); } }]
              });
            });
          } else {
            const isBandit = Math.random() < 0.55;
            const cnt = randInt(2, 3);
            openCombatModal(
              node,
              isBandit
                ? `Tiếng súng là do nhóm ${cnt} kẻ cướp vừa thanh toán lẫn nhau — chúng quay sang nhắm vào bạn!`
                : `Tiếng súng kéo theo nhóm ${cnt} xác sống lao thẳng về hướng bạn!`,
              { enemyType: isBandit ? "bandit" : "zombie", enemyMod: 2, packCount: cnt }
            );
          }
        },
        runB: (node) => {
          game.stamina = Math.max(0, game.stamina - 3);
          addLog(`Tránh xa hướng tiếng súng gần ${node.name}, giữ an toàn (+10p, -3 TL).`);
          advanceTime(10, "vòng tránh tiếng súng");
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "survivor_chased",
        context: "road",
        title: "Người sống sót bị zombie rượt đuổi",
        desc: "Một người lạ đang tháo chạy thục mạng trên đường, phía sau là zombie bám sát.",
        optA: "Lao vào cứu",
        optB: "Mặc kệ đi tiếp",
        runA: (node) => {
          openCombatModal(
            node,
            `Bạn lao ra chặn đường nhóm zombie đang truy đuổi người sống sót tại ${node.name}!`,
            {
              enemyType: "zombie",
              enemyMod: 1,
              packCount: randInt(2, 3),
              onAfterWin: () => {
                const currentIds = new Set(game.party.map(m => m.id));
                const avail = NPC_COMPANIONS_DB.filter(n => !currentIds.has(n.id));
                if (game.party.length < 2 && avail.length > 0 && Math.random() < 0.55) {
                  const npc = avail[Math.floor(Math.random() * avail.length)];
                  openCompanionRecruitModal(node, npc);
                  return true;
                }
                const gifts = ["bottled_water", "bread", "bandage"];
                const gId = gifts[Math.floor(Math.random() * gifts.length)];
                grantItemWithBagFallback(gId, 1, (ok) => {
                  if (ok) addLog(`Người được cứu cảm ơn và đưa bạn 1 ${ITEMS_DB[gId].name}.`);
                });
                return false;
              }
            }
          );
        },
        runB: (node) => {
          addLog(`Mặc kệ người bị rượt đuổi gần ${node.name} để bảo toàn sức lực.`);
          renderAllMap();
          saveGame();
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "alarm_warehouse",
        context: "indoor",
        title: "Còi báo động & tiếng nổ ở kho bên cạnh",
        desc: "Một tiếng nổ nhỏ kèm còi hú vang lên từ dãy kho lân cận, có vẻ còn vật tư chưa bị vét.",
        optA: "Xông vào lục nhanh",
        optB: "Lặng lẽ lách qua",
        runA: (node) => {
          game.stamina = Math.max(0, game.stamina - 7);
          const pool = ["scrap_metal", "cloth_scrap", "canned", "duct_tape"];
          const d1 = pool[Math.floor(Math.random() * pool.length)];
          const d2 = pool[Math.floor(Math.random() * pool.length)];
          grantItemWithBagFallback(d1, 1, () => {
            grantItemWithBagFallback(d2, 1, () => {
              SoundManager.playLootSuccess();
              addLog(`Xông vào kho gần ${node.name} chộp nhanh ${ITEMS_DB[d1].name} & ${ITEMS_DB[d2].name} (-7 TL, +20p).`);
              advanceTime(20, "lục nhanh kho báo động");
              if (game.scenarioId && Math.random() < 0.45) {
                openCombatModal(node, `Còi báo động thu hút xác sống ùa vào kho tại ${node.name}!`, { enemyType: "zombie", enemyMod: 1, packCount: 2 });
              } else {
                reopenNodeSheetIfNeeded();
              }
            });
          });
        },
        runB: (node) => {
          addLog(`Lặng lẽ lách qua khu kho gần ${node.name} mà không gây tiếng động.`);
          renderAllMap();
          saveGame();
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "stranger_begs_aid",
        context: "road",
        title: "Người lạ kiệt sức xin nước hoặc băng gạc",
        desc: "Một người ngồi bệt bên tường, hơi thở yếu ớt xin bạn chia sẻ 1 Nước đóng chai hoặc 1 Băng gạc y tế.",
        optA: "Chia sẻ vật tư",
        optB: "Từ chối & rời đi",
        runA: (node) => {
          const hasWater = countItemInBag("bottled_water") > 0;
          const hasBandage = countItemInBag("bandage") > 0;
          if (!hasWater && !hasBandage) {
            showModal({
              title: "Không Có Vật Tư Để Chia Sẻ",
              desc: "Trong túi bạn không có Nước đóng chai lẫn Băng gạc y tế nên đành lắc đầu rời đi.",
              modalStyle: "info-modal",
              buttons: [{ label: "Rời đi", cls: "btn-ghost", onClick: () => { hideModal(); reopenNodeSheetIfNeeded(); } }]
            });
            return;
          }
          const givenName = hasWater ? "Nước đóng chai" : "Băng gạc y tế";
          consumeItemsByQty(hasWater ? "bottled_water" : "bandage", 1);
          const rewardPool = ["bread", "scrap_metal", "cloth_scrap", "canned"];
          const rId = rewardPool[Math.floor(Math.random() * rewardPool.length)];
          grantItemWithBagFallback(rId, 1, (ok) => {
            SoundManager.playLootSuccess();
            const note = ok ? `Họ rút ra 1 ${ITEMS_DB[rId].name} tặng lại bạn.` : `Họ cảm ơn rối rít (túi bạn đã đầy).`;
            addLog(`Chia sẻ 1 ${givenName} cho người lạ tại ${node.name}. ${note}`);
            showModal({
              title: "Đáp Ơn Nghĩa Tình",
              desc: `Bạn đưa 1 ${givenName}. ${note}`,
              modalStyle: "ok-modal",
              buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); reopenNodeSheetIfNeeded(); } }]
            });
          });
        },
        runB: (node) => {
          addLog(`Từ chối chia sẻ vật tư bên đường gần ${node.name} và tiếp tục hành trình.`);
          renderAllMap();
          saveGame();
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "alley_cry_help",
        context: "road",
        title: "Tiếng kêu cứu trong con hẻm nhỏ",
        desc: "Tiếng gọi thất thanh vang lên từ con hẻm tối cạnh lối đi.",
        optA: "Vào hẻm giải vây",
        optB: "Bỏ qua giữ sức",
        runA: (node) => {
          openCombatModal(
            node,
            `Bạn tiến vào con hẻm nhỏ gần ${node.name} để giải vây!`,
            {
              enemyType: "zombie",
              enemyMod: 1,
              packCount: 2,
              onAfterWin: () => {
                const items = ["bottled_water", "bread", "bandage"];
                const pick = items[Math.floor(Math.random() * items.length)];
                grantItemWithBagFallback(pick, 1, (ok) => {
                  if (ok) addLog(`Nhặt được 1 ${ITEMS_DB[pick].name} từ túi đồ để lại trong hẻm.`);
                });
                return false;
              }
            }
          );
        },
        runB: (node) => {
          addLog(`Bỏ qua tiếng kêu cứu trong hẻm gần ${node.name} để giữ thể lực.`);
          renderAllMap();
          saveGame();
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "stalled_supply_truck",
        context: "road",
        title: "Xe tải tiếp tế bị kẹt chắn ngang đường",
        desc: "Một chiếc xe tải cũ nằm chắn lối, khoang hàng phía sau vẫn còn khóa chốt.",
        optA: "Cạy cửa khoang sau",
        optB: "Đi vòng qua xe",
        runA: (node) => {
          game.stamina = Math.max(0, game.stamina - 8);
          advanceTime(25, "cạy khoang xe tải tiếp tế");
          if (!game.scenarioId) return;
          if (Math.random() < 0.70) {
            const foodPool = ["bread", "bottled_water", "canned"];
            const item1 = foodPool[Math.floor(Math.random() * foodPool.length)];
            const item2 = foodPool[Math.floor(Math.random() * foodPool.length)];
            grantItemWithBagFallback(item1, 1, () => {
              grantItemWithBagFallback(item2, 1, () => {
                SoundManager.playLootSuccess();
                const msg = `Cạy được khoang xe tải gần ${node.name}, lấy được ${ITEMS_DB[item1].name} & ${ITEMS_DB[item2].name} (-8 TL, +25p).`;
                addLog(msg);
                showModal({
                  title: "Khoang Hàng Xe Tải",
                  desc: msg,
                  modalStyle: "ok-modal",
                  buttons: [{ label: "Cất đồ", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); reopenNodeSheetIfNeeded(); } }]
                });
              });
            });
          } else {
            openCombatModal(node, `Tiếng cạy cửa xe tải làm động ổ xác sống gần ${node.name}!`, { enemyType: "zombie", enemyMod: 2, packCount: 3 });
          }
        },
        runB: (node) => {
          game.stamina = Math.max(0, game.stamina - 3);
          addLog(`Đi vòng qua xe tải chắn đường gần ${node.name} (-3 TL).`);
          renderAllMap();
          saveGame();
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "sudden_downpour_fog",
        context: "road",
        title: "Trời đổ mưa lớn & sương mù dày",
        desc: "Mưa lớn trút xuống kèm sương mù phủ kín mặt đường, tầm nhìn giảm mạnh.",
        optA: "Cố vượt qua luôn",
        optB: "Trú tạm 45 phút",
        runA: (node) => {
          game.stamina = Math.max(0, game.stamina - 6);
          game.thirst = Math.max(0, game.thirst - 4);
          if (Math.random() < 0.35) {
            const bagPool = ["bandage", "cloth_scrap", "bottled_water"];
            const fId = bagPool[Math.floor(Math.random() * bagPool.length)];
            grantItemWithBagFallback(fId, 1, (ok) => {
              SoundManager.playLootSuccess();
              const msg = ok ? `Đội mưa vượt đường gần ${node.name} và nhặt được 1 ${ITEMS_DB[fId].name} rơi ven đường.` : `Thấy 1 ${ITEMS_DB[fId].name} ven đường nhưng túi đầy.`;
              addLog(msg);
              showModal({
                title: "Vật Tư Ven Đường Trong Mưa",
                desc: msg,
                modalStyle: "ok-modal",
                buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); reopenNodeSheetIfNeeded(); } }]
              });
            });
          } else {
            addLog(`Đội mưa sương mù vượt qua đoạn đường gần ${node.name} (-6 TL, -4 Khát).`);
            renderAllMap();
            saveGame();
            reopenNodeSheetIfNeeded();
          }
        },
        runB: (node) => {
          game.hunger = Math.max(0, game.hunger - 4);
          game.thirst = Math.max(0, game.thirst - 5);
          addLog(`Trú mưa 45 phút gần ${node.name} cho ngớt tầm nhìn (-4 No, -5 Khát).`);
          advanceTime(45, "trú mưa sương mù");
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "wire_glass_trap",
        context: "indoor",
        title: "Bẫy dây kẽm & mảnh kính vỡ chắn lối đi",
        desc: "Hành lang bên trong chằng chịt dây kẽm và mảnh kính sắc được giăng sẵn.",
        optA: "Băng thẳng qua",
        optB: "Lách đường vòng",
        runA: (node) => {
          const matId = Math.random() < 0.5 ? "scrap_metal" : "cloth_scrap";
          let bleedMsg = "";
          if (!game.bleeding && Math.random() < 0.50) {
            game.bleeding = true;
            game.baseHp = Math.max(1, game.baseHp - 6);
            bleedMsg = " Bạn bị mảnh kính cứa rách tay (-6 Máu, CHẢY MÁU)!";
          }
          grantItemWithBagFallback(matId, 1, (ok) => {
            const lootMsg = ok ? ` Gỡ được 1 ${ITEMS_DB[matId].name} vướng trên dây.` : "";
            addLog(`Băng qua đoạn bẫy bên trong ${node.name}.${lootMsg}${bleedMsg}`);
            showModal({
              title: "Vượt Bẫy Chắn Lối",
              desc: `Bạn đã vượt qua đoạn bẫy.${lootMsg}${bleedMsg}`,
              modalStyle: bleedMsg ? "" : "info-modal",
              buttons: [{ label: "Tiếp tục", cls: "btn-primary", onClick: () => { hideModal(); renderAllMap(); saveGame(); reopenNodeSheetIfNeeded(); } }]
            });
          });
        },
        runB: (node) => {
          game.stamina = Math.max(0, game.stamina - 4);
          addLog(`Lách đường vòng an toàn tránh bẫy tại ${node.name} (+15p, -4 TL).`);
          advanceTime(15, "lách đường vòng an toàn");
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "footsteps_behind",
        context: "indoor",
        title: "Tiếng bước chân dồn dập ngoài hành lang",
        desc: "Tiếng chân nặng nề đang tiến sát ngay phía sau cánh cửa phòng khi bạn đang lục tìm.",
        optA: "Phản kích chặn cửa",
        optB: "Nín thở trốn kỹ",
        runA: (node) => {
          openCombatModal(
            node,
            `Bạn lao ra phản kích ngay khi mục tiêu áp sát cửa phòng tại ${node.name}!`,
            {
              enemyType: "zombie",
              enemyMod: 1,
              packCount: 2,
              onAfterWin: () => {
                const drops = ["bandage", "bread", "bottled_water"];
                const dId = drops[Math.floor(Math.random() * drops.length)];
                grantItemWithBagFallback(dId, 1, (ok) => {
                  if (ok) addLog(`Hạ gục kẻ bám theo và nhặt được 1 ${ITEMS_DB[dId].name}.`);
                });
                return false;
              }
            }
          );
        },
        runB: (node) => {
          game.hunger = Math.max(0, game.hunger - 3);
          addLog(`Nín thở ẩn nấp chờ tiếng bước chân qua khỏi tại ${node.name} (+20p).`);
          advanceTime(20, "ẩn nấp tránh địch");
          reopenNodeSheetIfNeeded();
        }
      },
      {
        id: "upper_floor_knocking",
        context: "indoor",
        title: "Tiếng gõ cầu cứu từ phòng phía trên",
        desc: "Tiếng gõ nhịp nhàng vọng xuống từ trần nhà hoặc phòng bên cạnh trong tòa nhà.",
        optA: "Lên kiểm tra",
        optB: "Phớt lờ & ở lại",
        runA: (node) => {
          advanceTime(20, "lên phòng trên kiểm tra");
          if (!game.scenarioId) return;
          if (Math.random() < 0.45) {
            const medPool = ["bandage", "medkit", "scrap_metal"];
            const mId = medPool[Math.floor(Math.random() * medPool.length)];
            grantItemWithBagFallback(mId, 1, (ok) => {
              SoundManager.playLootSuccess();
              const msg = ok ? `Ở phòng trên có người vừa rời đi và để lại 1 ${ITEMS_DB[mId].name}.` : `Thấy 1 ${ITEMS_DB[mId].name} ở phòng trên nhưng túi đầy.`;
              addLog(msg);
              showModal({
                title: "Kiểm Tra Phòng Trên",
                desc: msg,
                modalStyle: "ok-modal",
                buttons: [{ label: "Quay lại", cls: "btn-ok", onClick: () => { hideModal(); renderAllMap(); saveGame(); reopenNodeSheetIfNeeded(); } }]
              });
            });
          } else {
            openCombatModal(node, `Cầu thang hẹp dẫn lên phòng trên có xác sống phục kích ngay góc khuất!`, { enemyType: "zombie", enemyMod: 2, packCount: 2 });
          }
        },
        runB: (node) => {
          addLog(`Phớt lờ tiếng gõ phía trên tại ${node.name} để tránh bị kẹt trong không gian hẹp.`);
          renderAllMap();
          saveGame();
          reopenNodeSheetIfNeeded();
        }
      }
    ];

    // BỘ ĐIỀU KHIỂN ÂM THANH WEB AUDIO API (OFFLINE 100%)

    // ============================================================
    // EVENT DROP TIẾP TẾ TRỰC THĂNG QUÂN ĐỘI
    // ============================================================
    function getAllActiveNodes() {
      const base = NODES.filter(n => !n.futureLocked);
      if (game.airdrop && game.airdrop.activeNode) {
        return [...base, game.airdrop.activeNode];
      }
      return base;
    }

    function getAllActiveEdges() {
      const extra = (game.airdrop && Array.isArray(game.airdrop.extraEdges)) ? game.airdrop.extraEdges : [];
      return [...EDGES, ...extra];
    }

    function computeDistanceKm(a, b) {
      const dx = (a.x - b.x) * 0.045;
      const dy = (a.y - b.y) * 0.045;
      return Math.max(0.8, Number(Math.hypot(dx, dy).toFixed(1)));
    }

    function spawnAirdropEvent(targetMap = null) {
      if (!game.airdrop) {
        game.airdrop = { activeNode: null, extraEdges: [], nextEligibleDay: 1, clearedGuard: false, looted: false, lastCheckedDay: 0 };
      }
      if (game.airdrop.activeNode) return;

      const curNode = getNode(game.currentId);
      const mapNum = targetMap || (curNode ? curNode.map : game.viewingMap) || 1;
      const candidates = NODES.filter(n => !n.futureLocked && n.map === mapNum && isNodeVisible(n) && n.id !== game.currentId);
      if (candidates.length < 2) return;

      const anchor = candidates[Math.floor(Math.random() * candidates.length)];
      const ax = Math.max(12, Math.min(88, anchor.x + randInt(-12, 12)));
      const ay = Math.max(14, Math.min(84, anchor.y + randInt(-11, 11)));

      const dropNode = {
        id: "airdrop_supply_node",
        name: "Hòm Tiếp Tế",
        full: "Hòm Tiếp Tế Trực Thăng Quân Đội",
        map: mapNum,
        tier: "red",
        x: ax,
        y: ay,
        loot: 1,
        supply: "Tiếp tế quân đội thả dù",
        isAirdrop: true,
        floors: [{ id: "drop_zone", label: "Bãi thả dù", loot: 1, supply: "Hòm tiếp tế quân đội" }]
      };

      const sortedOthers = candidates
        .map(n => ({ n, d: Math.hypot(n.x - ax, n.y - ay) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 2);

      const newEdges = sortedOthers.map(({ n }) => [dropNode.id, n.id, computeDistanceKm(dropNode, n)]);

      game.airdrop.activeNode = dropNode;
      game.airdrop.extraEdges = newEdges;
      game.airdrop.clearedGuard = false;
      game.airdrop.looted = false;
      game.floorLootLeft[`${dropNode.id}__0`] = 1;
      game.floorCleared[`${dropNode.id}__0`] = false;
      game.lootLeft[dropNode.id] = 1;
      game.cleared[dropNode.id] = false;

      const linkedNames = sortedOthers.map(x => x.n.name).join(" & ");
      addLog(`[DROP TRỰC THĂNG] Hòm tiếp tế quân đội xuất hiện tại Khu ${mapNum} (nối với ${linkedNames})!`);
      renderAllMap();
      saveGame();

      showModal({
        title: "🚁 TIẾP TẾ TRỰC THĂNG QUÂN ĐỘI!",
        desc: `Một kiện tiếp tế quân đội vừa thả xuống Khu ${mapNum}, mở ra 2 tuyến đường mới nối từ ${linkedNames}.\n\nKhu vực này đang có lực lượng nguy hiểm canh giữ — hãy hạ gục chúng trước khi lục soát!`,
        modalStyle: "info-modal",
        buttons: [{
          label: "Xem trên bản đồ",
          cls: "btn-primary",
          onClick: () => {
            hideModal();
            if (game.viewingMap !== mapNum) {
              game.viewingMap = mapNum;
              renderAllMap();
            }
          }
        }]
      });
    }

    function markAirdropLooted() {
      if (!game.airdrop || !game.airdrop.activeNode) return;
      game.airdrop.looted = true;
      game.floorLootLeft["airdrop_supply_node__0"] = 0;
      game.lootLeft["airdrop_supply_node"] = 0;
      addLog(`Đã lấy hết vật tư tiếp tế trực thăng. Điểm drop sẽ biến mất sau khi bạn rời khỏi đây.`);
    }

    function cleanupAirdropOnLeave(prevNodeId, nextNodeId) {
      if (!game.airdrop || !game.airdrop.activeNode) return;
      if (prevNodeId === "airdrop_supply_node" && nextNodeId !== "airdrop_supply_node" && game.airdrop.looted) {
        game.airdrop.activeNode = null;
        game.airdrop.extraEdges = [];
        game.airdrop.clearedGuard = false;
        game.airdrop.looted = false;
        game.airdrop.nextEligibleDay = game.day + 7;
        if (game.selectedId === "airdrop_supply_node") game.selectedId = nextNodeId;
        addLog(`Bạn đã rời khỏi bãi thả dù. Điểm drop biến mất, 7 ngày sau (Ngày ${game.airdrop.nextEligibleDay}) mới có đợt thả tiếp theo.`);
      }
    }

    function checkDailyAirdropEvent() {
      if (!game.airdrop) {
        game.airdrop = { activeNode: null, extraEdges: [], nextEligibleDay: 1, clearedGuard: false, looted: false, lastCheckedDay: 0 };
      }
      if (game.airdrop.lastCheckedDay === game.day) return;
      game.airdrop.lastCheckedDay = game.day;

      if (game.airdrop.activeNode) return;
      if (game.day < (game.airdrop.nextEligibleDay || 1)) return;

      const curNode = getNode(game.currentId);
      const currentMap = curNode ? curNode.map : game.viewingMap;
      if (!currentMap) return;

      const chance = game.day === 1 ? 0.35 : 0.45;
      if (Math.random() < chance) {
        spawnAirdropEvent(currentMap);
      }
    }

    // ============================================================
    // EVENT LÀN SÓNG ZOMBIE (3 ĐỢT)
    // ============================================================
    function isSpecialHordeZone(node) {
      return node && (node.tier === "red" || node.tier === "purple");
    }

    function areAllRoomsCleared(node) {
      const floors = getNodeFloors(node);
      return floors.every((_, idx) => Boolean(game.floorCleared[getFloorKey(node.id, idx)]));
    }

    function tryTriggerZombieHorde(node) {
      if (!isSpecialHordeZone(node) || !areAllRoomsCleared(node)) return false;
      game.hordeCooldowns = game.hordeCooldowns || {};
      const nextDay = game.hordeCooldowns[node.id] || 0;
      if (game.day < nextDay) return false;

      if (Math.random() < 0.30) {
        const cdDays = randInt(3, 4);
        game.hordeCooldowns[node.id] = game.day + cdDays;
        addLog(`[LÀN SÓNG ZOMBIE] Bầy đàn tràn vào ${node.name}! (Cooldown khu này: ${cdDays} ngày).`);
        startHordeWave(node, 1, 3);
        return true;
      }
      return false;
    }

    function startHordeWave(node, waveNum, totalWaves) {
      const packCount = waveNum === 1 ? 2 : (waveNum === 2 ? 3 : 4);
      const enemyMod = waveNum === 1 ? 1 : (waveNum === 2 ? 3 : 5);
      const enemyPower = calcEnemyPower(node, enemyMod);
      const p = getCombatPreviewNumbers();

      SoundManager.playAlert();
      showModal({
        title: `🌊 Làn Sóng Zombie — Đợt ${waveNum}/${totalWaves} (${node.name})`,
        desc: `Sau khi dọn sạch khu vực, làn sóng zombie đợt ${waveNum} ập tới với ${packCount} xác sống!`,
        extraHtml: `
          <div>• <strong>Làn sóng:</strong> Đợt ${waveNum}/${totalWaves} (${packCount} zombie) • <strong>Sức mạnh:</strong> <span style="color:var(--danger); font-weight:700;">${enemyPower}</span></div>
          <div>• <strong>Đội hình:</strong> Đánh ~${p.fightBase} • Chạy ~${p.runBase} • Giảm ST: -${p.dmgReduce}</div>
        `,
        buttons: [
          {
            label: `Đánh Đợt ${waveNum}`,
            cls: "btn-danger",
            onClick: () => {
              startCompactActionProgress({
                title: `Đánh Làn Sóng Đợt ${waveNum}/${totalWaves}`,
                statusText: "Đang chống cự làn sóng zombie...",
                isDanger: true,
                onSoundTick: () => SoundManager.playCombatHit(),
                onComplete: () => resolveHordeWave(node, waveNum, totalWaves, enemyPower, packCount, "fight")
              });
            }
          },
          {
            label: "Rút lui khỏi làn sóng",
            cls: "btn-warn",
            onClick: () => {
              startCompactActionProgress({
                title: `Rút lui khỏi Làn Sóng Đợt ${waveNum}`,
                statusText: "Đang tìm đường thoát khỏi bầy đàn...",
                isDanger: false,
                onSoundTick: () => SoundManager.playMove(),
                onComplete: () => resolveHordeWave(node, waveNum, totalWaves, enemyPower, packCount, "run")
              });
            }
          }
        ]
      });
    }

    function openHordePrepModal(node, nextWaveNum, totalWaves) {
      const itemsHtml = game.inventory
        .map((entry, idx) => ({ entry, idx, it: ITEMS_DB[entry.id] }))
        .filter(x => x.it && (x.it.type === "food" || x.it.type === "drink" || x.it.type === "med"));

      const listHtml = itemsHtml.length > 0
        ? itemsHtml.map(x => `
            <div class="setting-row">
              <span><strong>${x.it.name}</strong> (x${x.entry.qty}) — ${x.it.desc}</span>
              <button class="btn btn-ok" data-horde-use="${x.idx}">Dùng</button>
            </div>
          `).join("")
        : `<div style="color:var(--muted); font-size:12px;">Không có đồ ăn, nước uống hoặc đồ y tế trong túi.</div>`;

      showModal({
        title: `Chuẩn Bị Trước Đợt ${nextWaveNum}/${totalWaves}`,
        desc: `Máu: ${game.baseHp}/${getTotalMaxHp()} • TL: ${game.stamina}/${game.maxStamina} • No: ${game.hunger} • Khát: ${game.thirst}${game.bleeding ? " • [ĐANG CHẢY MÁU]" : ""}`,
        extraHtml: listHtml,
        modalStyle: "info-modal",
        buttons: [
          {
            label: `Bước vào Đợt ${nextWaveNum}/${totalWaves}`,
            cls: "btn-danger",
            onClick: () => {
              hideModal();
              startHordeWave(node, nextWaveNum, totalWaves);
            }
          }
        ]
      });

      document.querySelectorAll("button[data-horde-use]").forEach(btn => {
        btn.onclick = () => {
          const idx = Number(btn.dataset.hordeUse);
          const entry = game.inventory[idx];
          if (!entry) return;
          const item = ITEMS_DB[entry.id];
          if (item.type === "food" || item.type === "drink") {
            SoundManager.playClick();
            game.hunger = Math.max(0, Math.min(100, game.hunger + (item.hunger || 0)));
            game.thirst = Math.max(0, Math.min(100, game.thirst + (item.thirst || 0)));
            game.stamina = Math.min(game.maxStamina, game.stamina + (item.sta || 0));
          } else if (item.type === "med") {
            SoundManager.playHeal();
            const docBonus = (getScenario().role === "Bác sĩ" || getScenario().role === "Y tá") ? 6 : 0;
            const nurseBonus = getPartyAndGearModifiers().medBonus;
            const totalHeal = (item.hp || 0) > 0 ? ((item.hp || 0) + docBonus + nurseBonus) : 0;
            if (totalHeal > 0) game.baseHp = Math.min(getTotalMaxHp(), game.baseHp + totalHeal);
            game.stamina = Math.min(game.maxStamina, game.stamina + (item.sta || 0));
            if (item.stopsBleed && game.bleeding) game.bleeding = false;
          }
          entry.qty -= 1;
          if (entry.qty <= 0) game.inventory.splice(idx, 1);
          updateHUD();
          saveGame();
          openHordePrepModal(node, nextWaveNum, totalWaves);
        };
      });
    }

    function resolveHordeWave(node, waveNum, totalWaves, enemyPower, packCount, mode) {
      ensureRunStatsInit();
      game.stats.combatsCount += 1;
      const p = getCombatPreviewNumbers();
      const partyMult = getPartyStaminaMultiplier();
      const roll = mode === "fight" ? randInt(-3, 4) : randInt(-2, 5);
      const total = (mode === "fight" ? p.fightBase : p.runBase) + roll;

      if (mode === "fight") applyCombatEquipDurabilityLoss();

      if (total >= enemyPower) {
        const staCost = Math.round((mode === "fight" ? 11 : 8) * partyMult);
        game.stamina = Math.max(0, game.stamina - staCost);
        game.thirst = Math.max(0, game.thirst - 3);
        let infWin = { playerNewlyInfected: false, companionWoundNotes: [] };
        if (mode === "fight") {
          game.stats.zombiesKilled = (game.stats.zombiesKilled || 0) + packCount;
          game.stats.hordesWon = (game.stats.hordesWon || 0) + 1;
          updateSideGoalsProgress();
          checkAndUnlockAchievements(true);
          infWin = evaluateZombieInfectionOnEncounter("zombie", true);
        }
        addLog(`Vượt qua Làn sóng zombie đợt ${waveNum}/${totalWaves} tại ${node.name} (-${staCost} TL).`);

        const infWinExtra = [
          infWin.playerNewlyInfected ? `\n☣ CẢNH BÁO: Bạn đã bị nhiễm virus zombie (đếm ngược 24 giờ)!` : "",
          ...infWin.companionWoundNotes.map(n => `\n• ${n}`)
        ].join("");

        if (waveNum < totalWaves) {
          showModal({
            title: `Qua Đợt ${waveNum}/${totalWaves} — Nghỉ Ngắn Chuẩn Bị`,
            desc: `Bạn đã cầm cự qua đợt ${waveNum}. Có thể dùng thuốc hồi máu hoặc ăn uống trước khi bước vào đợt ${waveNum + 1}.${infWinExtra}`,
            modalStyle: "ok-modal",
            buttons: [
              {
                label: "Hồi máu / Ăn uống",
                cls: "btn-ok",
                onClick: () => {
                  hideModal();
                  openHordePrepModal(node, waveNum + 1, totalWaves);
                }
              },
              {
                label: `Đánh tiếp Đợt ${waveNum + 1} ngay`,
                cls: "btn-danger",
                onClick: () => {
                  hideModal();
                  startHordeWave(node, waveNum + 1, totalWaves);
                }
              }
            ]
          });
        } else {
          SoundManager.playLootSuccess();
          const bonusItem = Math.random() < 0.65 ? (Math.random() < 0.5 ? "bandage" : "canned") : null;
          const finishHordeWin = () => {
            showModal({
              title: `ĐẨY LÙI HOÀN TOÀN LÀN SÓNG (${totalWaves}/${totalWaves} ĐỢT)!`,
              desc: `Bạn đã trụ vững qua cả ${totalWaves} đợt zombie tại ${node.name}!${bonusItem ? `\n\nNhặt được thêm 1 ${ITEMS_DB[bonusItem].name} từ bầy xác sống.` : ""}${infWinExtra}`,
              modalStyle: "ok-modal",
              buttons: [{
                label: "Tiếp tục",
                cls: "btn-ok",
                onClick: () => {
                  hideModal();
                  advanceTime(25, "đẩy lùi làn sóng zombie");
                  reopenNodeSheetIfNeeded();
                }
              }]
            });
          };
          if (bonusItem) {
            grantItemWithBagFallback(bonusItem, 1, (ok) => {
              if (ok) addLog(`Nhặt 1 ${ITEMS_DB[bonusItem].name} sau khi đẩy lùi làn sóng zombie.`);
              finishHordeWin();
            });
          } else {
            finishHordeWin();
          }
        }
        return;
      }

      const dmg = Math.max(4, Math.round((10 + waveNum * 4) * getDifficultyConfig().dmgTakenMult) - p.dmgReduce);
      const staLoss = Math.round(13 * partyMult);
      game.baseHp = Math.max(0, game.baseHp - dmg);
      game.stamina = Math.max(0, game.stamina - staLoss);
      rollInflictBleeding(0.38, mode === "run");
      const infLose = evaluateZombieInfectionOnEncounter("zombie", false);
      if (checkGameOver(`Bạn gục ngã trước làn sóng zombie đợt ${waveNum}/${totalWaves} tại ${node.full}.`)) return;

      addLog(`Bị thương ở Làn sóng đợt ${waveNum}/${totalWaves} tại ${node.name}: -${dmg} Máu, -${staLoss} TL.`);
      saveGame();

      const infLoseExtra = [
        infLose.playerNewlyInfected ? `\n☣ CẢNH BÁO: Bạn đã bị nhiễm virus zombie (đếm ngược 24 giờ)!` : "",
        ...infLose.companionWoundNotes.map(n => `\n• ${n}`)
      ].join("");

      if (waveNum < totalWaves) {
        showModal({
          title: `Chịu Tổn Thất Ở Đợt ${waveNum}/${totalWaves}`,
          desc: `Mất -${dmg} Máu và -${staLoss} TL. Hãy hồi máu/ăn uống trước khi đối mặt đợt ${waveNum + 1}.${infLoseExtra}`,
          buttons: [{
            label: "Hồi máu / Ăn uống chuẩn bị",
            cls: "btn-warn",
            onClick: () => {
              hideModal();
              openHordePrepModal(node, waveNum + 1, totalWaves);
            }
          }]
        });
      } else {
        showModal({
          title: `Rút Khỏi Làn Sóng Cuối (${totalWaves}/${totalWaves})`,
          desc: `Bạn chịu -${dmg} Máu và -${staLoss} TL nhưng đã thoát khỏi làn sóng tại ${node.name}.${infLoseExtra}`,
          buttons: [{
            label: "Tiếp tục",
            cls: "btn-primary",
            onClick: () => { hideModal(); advanceTime(20, "thoát làn sóng zombie"); reopenNodeSheetIfNeeded(); }
          }]
        });
      }
    }


    function checkDayMilestoneEvent() {
      checkDailyAirdropEvent();
      game.seenDayMilestones = game.seenDayMilestones || [];
      const milestone = DAY_MILESTONES.find(m => m.day === game.day && !game.seenDayMilestones.includes(m.day));
      if (!milestone) return;
      game.seenDayMilestones.push(milestone.day);
      addLog(`[Mốc ${milestone.era}] ${milestone.title}: ${milestone.text}`);
      saveGame();
      showModal({
        title: `Nhật Ký Thành Phố — Ngày ${game.day} (${milestone.title})`,
        desc: milestone.text,
        extraHtml: `<div style="color:var(--warn);">• <strong>Cột mốc thời gian:</strong> ${milestone.era}</div>`,
        modalStyle: "info-modal",
        buttons: [{ label: "Ghi nhận", cls: "btn-primary", onClick: hideModal }]
      });
    }


    function openRestModal(node) {
      SoundManager.playClick();
      const diff = getDifficultyConfig();
      const baseSta = diff.restStaminaGain;
      const options = [
        { hours: 1, mins: 60,  sta: baseSta,     hun: 5,  thi: 7 },
        { hours: 2, mins: 120, sta: baseSta * 2, hun: 10, thi: 14 },
        { hours: 3, mins: 180, sta: baseSta * 3, hun: 15, thi: 21 }
      ];

      showModal({
        title: `Nghỉ ngơi tại ${node.name}`,
        desc: `Tầng hiện tại đã dọn sạch nên bạn có thể nghỉ ngơi hồi phục Thể lực.`,
        extraHtml: `
          <div>• <strong>Nghỉ 1 tiếng:</strong> +${options[0].sta} TL | -5 No, -7 Khát (+60p)</div>
          <div>• <strong>Nghỉ 2 tiếng:</strong> +${options[1].sta} TL | -10 No, -14 Khát (+120p)</div>
          <div>• <strong>Nghỉ 3 tiếng:</strong> +${options[2].sta} TL | -15 No, -21 Khát (+180p)</div>
        `,
        modalStyle: "info-modal",
        buttons: [
          ...options.map(opt => ({
            label: `Nghỉ ${opt.hours} tiếng (+${opt.sta} TL)`,
            cls: "btn-primary",
            onClick: () => {
              hideModal();
              executeShortRest(node, opt);
            }
          })),
          { label: "Hủy", cls: "btn-ghost", onClick: () => { hideModal(); reopenNodeSheetIfNeeded(); } }
        ]
      });
    }

    function executeShortRest(node, opt) {
      SoundManager.playClick();
      game.stamina = Math.min(game.maxStamina, game.stamina + opt.sta);
      game.hunger = Math.max(0, game.hunger - opt.hun);
      game.thirst = Math.max(0, game.thirst - opt.thi);
      addLog(`Nghỉ ngơi ${opt.hours} tiếng tại ${node.name}: hồi +${opt.sta} TL, -${opt.hun} No, -${opt.thi} Khát.`);
      advanceTime(opt.mins, `nghỉ ngơi ${opt.hours} tiếng tại ${node.name}`);
      reopenNodeSheetIfNeeded();
    }


    function handleRegionTransit(targetMapNum) {
      const transitCost = calcStaminaCost(2.2);
      const transitMins = 60;
      if (game.stamina < transitCost) {
        showModal({
          title: "Không đủ Thể lực vượt Cao tốc",
          desc: `Cần tối thiểu ${transitCost} Thể lực để vượt qua Đường Cao Tốc Liên Vùng.`,
          modalStyle: "info-modal",
          buttons: [{ label: "Đã hiểu", cls: "btn-primary", onClick: hideModal }]
        });
        return;
      }

      const destLabel = targetMapNum === 2 ? "Khu Công Nghiệp (Khu 2)" : "Trung Tâm Thành Phố (Khu 1)";
      startCompactActionProgress({
        title: `Vượt Đường Cao Tốc Liên Vùng`,
        statusText: `Đang tiến sang ${destLabel}...`,
        onSoundTick: () => SoundManager.playMove(),
        onComplete: () => {
          const prevId = game.currentId;
          game.lastResetDay[prevId] = game.day;

          game.stamina = Math.max(0, game.stamina - transitCost);
          game.hunger = Math.max(0, game.hunger - 9);
          game.thirst = Math.max(0, game.thirst - 12);
          processBleedingTick(transitCost, "vượt Đường Cao Tốc Liên Vùng");

          if (targetMapNum === 2) {
            const firstTimeUnlockMap2 = !game.quest.map2Unlocked;
            game.quest.map2Unlocked = true;
            game.viewingMap = 2;
            game.currentId = "ind_highway";
            game.selectedId = "ind_highway";
            game.currentFloorIdx = 0;
            addLog(`Băng qua Đường Cao Tốc Liên Vùng tới Khu Công Nghiệp (-${transitCost} TL).`);
            advanceTime(transitMins, "vượt Đường Cao Tốc sang Khu Công Nghiệp");
            if (!game.scenarioId) return;
            syncMainQuestProgression(true);
            checkAndUnlockAchievements(true);
            MapCam.focusCurrentNode(false);
            if (game.scenarioId && firstTimeUnlockMap2) {
              SoundManager.playLootSuccess();
              showModal({
                title: "QUA MÀN KHU 1 — ĐÃ MỞ KHU CÔNG NGHIỆP!",
                desc: "Bạn đã hoàn thành tuyến nhiệm vụ Trung Tâm Thành Phố và tiến vào Khu 2: Khu Công Nghiệp.",
                extraHtml: buildRunSummaryHtml(getScenario(), game.day),
                modalStyle: "ok-modal",
                buttons: [{
                  label: "Tiếp tục hành trình tại Khu 2",
                  cls: "btn-ok",
                  onClick: () => {
                    hideModal();
                    if (game.scenarioId && Math.random() < 0.65) {
                      triggerZoneEvent(getNode(game.currentId), "move");
                    }
                  }
                }]
              });
              return;
            }
          } else {
            game.viewingMap = 1;
            game.currentId = "highway_1";
            game.selectedId = "highway_1";
            game.currentFloorIdx = 0;
            addLog(`Quay về Trung Tâm Thành Phố qua Đường Cao Tốc (-${transitCost} TL).`);
            advanceTime(transitMins, "quay về Trung Tâm TP");
            if (!game.scenarioId) return;
            MapCam.focusCurrentNode(false);
          }

          if (game.scenarioId && Math.random() < 0.65) {
            triggerZoneEvent(getNode(game.currentId), "move");
          } else {
            reopenNodeSheetIfNeeded();
          }
        }
      });
    }

    function openMoveBoardModal(targetNode, km, cost, moveMins) {
      SoundManager.playClick();
      const curNode = getNode(game.currentId);
      const hungerLoss = Math.max(4, Math.round(km * 5));
      const thirstLoss = Math.max(5, Math.round(km * 7));
      const bleedWarn = game.bleeding
        ? `<div style="color:var(--danger);">• <strong>Cảnh báo chảy máu:</strong> Đang chảy máu sẽ tuột thêm máu khi di chuyển!</div>`
        : "";
      const partyWarn = game.party.length > 0
        ? `<div style="color:var(--warn);">• <strong>Tổ đội (${game.party.length} người):</strong> Đã cộng hệ số tiêu hao thể lực khi đi chung.</div>`
        : "";

      showModal({
        title: `Di Chuyển — ${curNode.name} ➜ ${targetNode.name}`,
        desc: `Xác nhận di chuyển qua tuyến đường vệ tinh.`,
        extraHtml: `
          <div>• <strong>Quãng đường:</strong> ${km} km • <strong>Thời gian:</strong> +${moveMins} phút</div>
          <div>• <strong>Thể lực tiêu hao:</strong> -${cost} TL (Còn ${Math.max(0, game.stamina - cost)}/${game.maxStamina})</div>
          <div>• <strong>Nhu cầu:</strong> -${hungerLoss} Độ no | -${thirstLoss} Độ khát</div>
          ${partyWarn}
          ${bleedWarn}
        `,
        modalStyle: "info-modal",
        buttons: [
          {
            label: `Di chuyển (-${cost} TL)`,
            cls: "btn-primary",
            onClick: () => {
              startCompactActionProgress({
                title: `Di chuyển tới ${targetNode.name}`,
                statusText: `Đang băng qua tuyến ${km} km...`,
                onSoundTick: () => SoundManager.playMove(),
                onComplete: () => executeMoveToNode(targetNode, km, cost, moveMins, hungerLoss, thirstLoss)
              });
            }
          },
          { label: "Hủy", cls: "btn-ghost", onClick: () => { hideModal(); reopenNodeSheetIfNeeded(); } }
        ]
      });
    }

    function executeMoveToNode(node, km, cost, moveMins, hungerLoss, thirstLoss) {
      const diff = getDifficultyConfig();
      SoundManager.playMove();
      const prevId = game.currentId;
      game.lastResetDay[prevId] = game.day;

      game.stamina = Math.max(0, game.stamina - cost);
      game.hunger = Math.max(0, game.hunger - hungerLoss);
      game.thirst = Math.max(0, game.thirst - thirstLoss);
      game.currentId = node.id;
      game.currentFloorIdx = 0;
      cleanupAirdropOnLeave(prevId, node.id);

      if (!node.isAirdrop) {
        const firstKey = getFloorKey(node.id, 0);
        game.floorCleared[firstKey] = false;
        syncNodeAggregates(node.id);
      }

      processBleedingTick(cost, `di chuyển tới ${node.name}`);
      addLog(`Di chuyển tới ${node.full} (${km} km, -${cost} TL).`);
      advanceTime(moveMins, `di chuyển tới ${node.name}`);
      MapCam.focusCurrentNode(true);
      if (!game.scenarioId) return;

      if (node.isAirdrop && !game.airdrop.clearedGuard) {
        openCombatModal(
          node,
          `Lực lượng bảo vệ hòm tiếp tế trực thăng tại ${node.full} chặn lối vào!`,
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

      // Kích hoạt nhiệm vụ chính từ Ngày 3 trở đi, chỉ khi di chuyển trên đường với tỉ lệ 50%
      if (game.day >= 3 && !game.quest.started && Math.random() < 0.50) {
        openMainQuestIntelModal(node);
        return;
      }

      const riskVal = getNodeRiskVal(node);
      const eventChance = Math.min(0.96, diff.moveEventChance + riskVal * diff.moveEventRiskStep + (isNightTime() ? 0.08 : 0));
      if (Math.random() < eventChance) {
        triggerZoneEvent(node, "move");
      } else {
        reopenNodeSheetIfNeeded();
      }
    }

    function startLootCountdown(node, floorCtx, actionStaCost) {
      startCompactActionProgress({
        title: `Lục soát ${node.name} (${floorCtx.floor.label})`,
        statusText: "Đang rà soát tủ kệ & vật tư...",
        onSoundTick: () => SoundManager.playScanTick(),
        onComplete: () => finishLootExecution(node, floorCtx, actionStaCost)
      });
    }

    // ============================================================
    // CƠ CHẾ "LIỀU ĂN NHIỀU" KHI LỤC SOÁT GÓC KHUẤT
    // ============================================================
    function canOfferDeepRiskLoot(node) {
      if (!node || node.isAirdrop || node.id === "hw_1") return false;
      return game.stamina >= 4 && game.baseHp >= 15;
    }

    function executeDeepRiskLoot(node, floorCtx) {
      const deepStaCost = 4;
      game.stamina = Math.max(0, game.stamina - deepStaCost);
      game.thirst = Math.max(0, game.thirst - 2);
      ensureRunStatsInit();
      game.stats.deepLootsCount = (game.stats.deepLootsCount || 0) + 1;
      updateSideGoalsProgress();

      processBleedingTick(deepStaCost, `lục sâu góc khuất tại ${node.name}`);
      if (checkGameOver(`Bạn mất máu đến kiệt sức khi cố lục sâu góc khuất tại ${node.full}.`)) return;

      startCompactActionProgress({
        title: `Lục sâu góc khuất — ${node.name}`,
        statusText: "Đang cạy tủ & lục lọi ngóc ngách tối...",
        isDanger: true,
        onSoundTick: () => SoundManager.playScanTick(),
        onComplete: () => {
          advanceTime(15, `lục sâu góc khuất tại ${node.name}`);
          if (!game.scenarioId) return;

          if (Math.random() < 0.55) {
            const rarePick = rollValuableLaneItem(node);
            const rDb = ITEMS_DB[rarePick];
            const rTag = RARITY_LABELS[rDb?.rarity] || "Hiếm";
            grantItemWithBagFallback(rarePick, 1, (ok) => {
              SoundManager.playLootSuccess();
              const msg = ok
                ? `Liều lục sâu góc khuất thành công! Bạn tìm thấy 1x ${rDb.name} [${rTag}]!`
                : `Tìm thấy 1x ${rDb.name} [${rTag}] trong góc khuất nhưng túi đã đầy.`;
              addLog(`Liều lục sâu tại ${floorCtx.floor.label} (${node.name}): ${ok ? `nhặt thêm 1 ${rDb.name}` : "túi đầy bỏ lại đồ"}.`);
              showModal({
                title: "Trúng Mánh Góc Khuất!",
                desc: msg,
                modalStyle: "ok-modal",
                buttons: [{
                  label: "Rút ra an toàn",
                  cls: "btn-ok",
                  onClick: () => {
                    hideModal();
                    renderAllMap();
                    saveGame();
                    reopenNodeSheetIfNeeded();
                  }
                }]
              });
            });
          } else {
            game.floorCleared[floorCtx.key] = false;
            syncNodeAggregates(node.id);
            saveGame();
            const isBandit = Math.random() < 0.30;
            const packCount = randInt(2, 3);
            addLog(`Liều lục sâu tại ${node.name} gây tiếng động lớn, bị phục kích!`);
            openCombatModal(
              node,
              isBandit
                ? `Tiếng cạy tủ trong góc khuất thu hút nhóm ${packCount} kẻ cướp ập vào chặn cửa!`
                : `Bức tường mục sập xuống khi bạn lục sâu — nhóm ${packCount} xác sống từ góc tối lao ra!`,
              { enemyType: isBandit ? "bandit" : "zombie", enemyMod: 2, packCount }
            );
          }
        }
      });
    }

    function finishLootExecution(node, floorCtx, actionStaCost) {
      const diff = getDifficultyConfig();
      game.stamina = Math.max(0, game.stamina - actionStaCost);
      game.hunger = Math.max(0, game.hunger - 4);
      game.thirst = Math.max(0, game.thirst - 6);
      game.floorLootLeft[floorCtx.key] = Math.max(0, game.floorLootLeft[floorCtx.key] - 1);
      syncNodeAggregates(node.id);
      game.lastResetDay[node.id] = game.day;

      processBleedingTick(actionStaCost, `lục soát ${node.name} (${floorCtx.floor.label})`);
      if (checkGameOver(`Bạn mất máu đến kiệt sức trong lúc lục soát tại ${node.full}.`)) return;

      if (node.isAirdrop) {
        const dropPool = ["medkit", "canned", "crowbar", "jacket", "hardhat", "bag_normal", "duct_tape"];
        const chosen = [];
        for (let i = 0; i < 3; i++) {
          chosen.push(dropPool[Math.floor(Math.random() * dropPool.length)]);
        }
        const counts = {};
        chosen.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
        const entries = Object.entries(counts);
        let k = 0;
        const doneDrop = () => {
          SoundManager.playLootSuccess();
          const summary = entries.map(([id, q]) => `• ${q}x ${ITEMS_DB[id].name}`).join("\n");
          addLog(`Nhặt tiếp tế trực thăng: ${entries.map(([id, q]) => `${q} ${ITEMS_DB[id].name}`).join(", ")}.`);
          markAirdropLooted();
          showModal({
            title: "Thu Hoạch Hòm Tiếp Tế Trực Thăng!",
            desc: `${summary}\n\nHòm tiếp tế đã được lấy hết. Hãy di chuyển rời khỏi vị trí này (điểm drop sẽ tự biến mất sau khi bạn rời đi và đếm lại 7 ngày).`,
            modalStyle: "ok-modal",
            buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); advanceTime(45, "lục hòm tiếp tế"); reopenNodeSheetIfNeeded(); } }]
          });
        };
        const nextDropGrant = () => {
          if (k >= entries.length) { doneDrop(); return; }
          const [id, q] = entries[k++];
          grantItemWithBagFallback(id, q, () => nextDropGrant());
        };
        nextDropGrant();
        return;
      }

      // LỤC TÌM MẠCH ĐIỆN TỬ TẠI TIỆM LINH KHÍ (KHI ĐÃ XONG BƯỚC NHIÊN LIỆU)
      if (node.id === "hw_1" && game.quest.hwRevealed && isMainStepDone("mq_make_fuel") && !game.quest.circuitFound && countItemInBag("circuit") === 0) {
        game.quest.circuitFound = true;
        grantItemWithBagFallback("circuit", 1, () => {
          SoundManager.playLootSuccess();
          addLog(`Lục soát ${node.full}: tìm thấy 1 Mạch điện tử [Nhiệm vụ]!`);
          syncMainQuestProgression(true);
          showModal({
            title: "Thu Thập Vật Phẩm Nhiệm Vụ!",
            desc: "Bạn tìm thấy bộ Mạch điện tử chuyên dụng còn nguyên vẹn trong tủ kỹ thuật của Tiệm Linh Khí!\n\nHãy mang đủ Máy phát điện thô sơ, Can xăng nhiên liệu và Mạch điện tử quay lại Trạm Phát Sóng để kích hoạt trạm.",
            modalStyle: "ok-modal",
            buttons: [{ label: "Tiếp tục", cls: "btn-ok", onClick: () => { hideModal(); advanceTime(45, "lục soát"); reopenNodeSheetIfNeeded(); } }]
          });
        });
        return;
      }

      const emptyChance = Math.max(0.04, 0.14 - game.party.length * 0.05);
      if (Math.random() < emptyChance) {
        SoundManager.playLootEmpty();
        addLog(`Lục soát ${floorCtx.floor.label} tại ${node.name}: trống rỗng.`);
        const emptyFlavor = getLocationFlavorNote(node, "loot_empty");
        const offerRiskOnEmpty = canOfferDeepRiskLoot(node);
        const emptyBtns = [
          {
            label: offerRiskOnEmpty ? "Rời đi an toàn" : "Tiếp tục",
            cls: "btn-primary",
            onClick: () => {
              hideModal();
              advanceTime(45, "lục soát");
              if (game.scenarioId) triggerPostLootAmbushCheck(node, diff);
            }
          }
        ];
        if (offerRiskOnEmpty) {
          emptyBtns.unshift({
            label: "Lục sâu góc khuất (+15p, -4 TL)",
            cls: "btn-warn",
            onClick: () => {
              hideModal();
              advanceTime(45, "lục soát");
              if (game.scenarioId) executeDeepRiskLoot(node, floorCtx);
            }
          });
        }

        showModal({
          title: `Kết Quả Lục Soát (${floorCtx.floor.label}) — Trống`,
          desc: `Tầng hiện tại không còn vật tư lộ thiên.${offerRiskOnEmpty ? "\n\nBạn có thể liều lục sâu vào các góc khuất bị khóa/che chắn (55% tìm được đồ giá trị, 45% bị tập kích)." : ""}`,
          extraHtml: emptyFlavor ? `<div class="diary-flavor-note">📝 ${emptyFlavor}</div>` : "",
          modalStyle: "info-modal",
          buttons: emptyBtns
        });
        return;
      }

      const baseDropCount = randInt(2, 3);
      const extraLootChance = game.party.length === 1 ? 0.15 : (game.party.length >= 2 ? 0.40 : 0);
      const gotExtraLoot = Math.random() < extraLootChance;
      const totalRolls = baseDropCount + (gotExtraLoot ? 1 : 0);

      const lootedIds = rollMultiLoot(node, totalRolls, gotExtraLoot);
      const countsMap = {};
      lootedIds.forEach(id => { countsMap[id] = (countsMap[id] || 0) + 1; });
      const groupedItems = Object.entries(countsMap).map(([id, qty]) => ({ id, qty, db: ITEMS_DB[id] }));

      const grantedResults = [];
      let idxGrant = 0;

      const finishGrantAll = () => {
        SoundManager.playLootSuccess();
        const failList = grantedResults.filter(x => !x.ok);

        const lines = groupedItems.map(g => {
          const rTag = RARITY_LABELS[g.db.rarity] || "Phổ thông";
          if (g.db.type === "mat") {
            return `• ${g.qty}x ${g.db.name} [${rTag}]`;
          }
          return `• ${g.qty}x ${g.db.name} [${rTag}] — ${g.db.desc}`;
        });
        if (gotExtraLoot) {
          lines.unshift(`(Tổ đội hỗ trợ tìm thêm +1 món vật tư!)`);
        }
        if (failList.length > 0) {
          lines.push(`⚠ Túi đầy nên phải bỏ lại: ${failList.map(f => `${f.qty}x ${f.name}`).join(", ")}.`);
        }

        const logSummary = groupedItems.map(g => `${g.qty} ${g.db.name}`).join(", ");
        const firstLeadName = groupedItems[0] ? groupedItems[0].db.name : "vật tư";
        const lootFlavor = getLocationFlavorNote(node, "loot_found", firstLeadName);
        addLog(`Lục soát ${floorCtx.floor.label} (${node.name}): nhặt ${logSummary}.`);

        const offerRisk = canOfferDeepRiskLoot(node);
        const modalButtons = [
          {
            label: offerRisk ? "Cất vào túi & Rời đi" : "Cất vào túi",
            cls: "btn-ok",
            onClick: () => {
              hideModal();
              advanceTime(45, "lục soát");
              if (game.scenarioId) triggerPostLootAmbushCheck(node, diff);
            }
          }
        ];

        if (offerRisk) {
          modalButtons.unshift({
            label: "Lục sâu góc khuất (+15p, -4 TL)",
            cls: "btn-warn",
            onClick: () => {
              hideModal();
              advanceTime(45, "lục soát");
              if (game.scenarioId) executeDeepRiskLoot(node, floorCtx);
            }
          });
        }

        showModal({
          title: `Kết Quả Lục Soát — Tìm Thấy ${lootedIds.length} Món!`,
          desc: lines.join("\n") + (offerRisk ? "\n\n⚡ Liều ăn nhiều: Lục sâu góc khuất (55% được đồ giá trị, 45% bị tập kích)." : ""),
          extraHtml: lootFlavor ? `<div class="diary-flavor-note">📝 ${lootFlavor}</div>` : "",
          modalStyle: "ok-modal",
          buttons: modalButtons
        });
      };

      const stepGrantNext = () => {
        if (idxGrant >= groupedItems.length) {
          finishGrantAll();
          return;
        }
        const cur = groupedItems[idxGrant++];
        grantItemWithBagFallback(cur.id, cur.qty, (ok) => {
          grantedResults.push({ name: cur.db.name, qty: cur.qty, ok });
          stepGrantNext();
        });
      };

      stepGrantNext();
    }

    function triggerPostLootAmbushCheck(node, diff) {
      if (Math.random() < 0.22) {
        openImpactEventModal(node, "indoor");
        return;
      }
      const noiseChance = isNightTime() ? diff.lootAmbushNight : diff.lootAmbushDay;
      if (Math.random() < noiseChance) {
        const ctx = getActiveFloorContext(node);
        game.floorCleared[ctx.key] = false;
        syncNodeAggregates(node.id);
        saveGame();
        const isBanditRaid = Math.random() < 0.25;
        if (isBanditRaid) {
          const banditCount = randInt(2, 3);
          openCombatModal(node, `Tiếng lục đồ tại ${node.full} (${ctx.floor.label}) kéo theo nhóm ${banditCount} kẻ cướp ập tới!`, { enemyType: "bandit", enemyMod: 2, packCount: banditCount });
        } else {
          const isPack = Math.random() < 0.45;
          const packCount = isPack ? randInt(3, 4) : 1;
          openCombatModal(node, `Tiếng động khi lục đồ tại ${ctx.floor.label} thu hút ${isPack ? `nhóm ${packCount} xác sống` : "xác sống"} tiến vào!`, { enemyType: "zombie", enemyMod: isPack ? 2 : 0, packCount });
        }
      } else {
        renderAllMap();
        saveGame();
        reopenNodeSheetIfNeeded();
      }
    }

    function onFloorClearedSuccess(node, floorCtx) {
      game.floorCleared[floorCtx.key] = true;
      syncNodeAggregates(node.id);
      ensureRunStatsInit();
      if (!game.stats.surveyedNodeIds.includes(node.id)) {
        game.stats.surveyedNodeIds.push(node.id);
      }
      if ((node.tier === "orange" || node.tier === "red") && !game.stats.clearedOrangeRedIds.includes(node.id)) {
        game.stats.clearedOrangeRedIds.push(node.id);
      }
      updateSideGoalsProgress();
      addLog(`Khảo sát & dọn dẹp ${floorCtx.floor.label} tại ${node.name} hoàn tất!`);

      if (node.id === "radio_1" && game.quest.radioRevealed && !game.quest.radioClearedOnce) {
        game.quest.radioClearedOnce = true;
        SoundManager.playLootSuccess();
        addLog("Hoàn tất khảo sát & dọn dẹp Trạm Phát Sóng Viễn Thông!");
        syncMainQuestProgression(true);
        return;
      }

      syncMainQuestProgression(true);
      checkAndUnlockAchievements(true);
      renderAllMap();
      saveGame();

      if (areAllRoomsCleared(node) && tryTriggerZombieHorde(node)) {
        return;
      }
    }

    function rollSurvivalSupplyItem(node) {
      const r = Math.random();
      if (node.id.startsWith("med_") || node.id === "start_bv" || node.id === "ind_clinic") {
        if (r < 0.42) return "bandage";
        if (r < 0.76) return "bottled_water";
        return "cloth_scrap";
      }
      if (node.id === "gas_1") {
        if (r < 0.42) return "plastic_scrap";
        if (r < 0.74) return "scrap_metal";
        return "bottled_water";
      }
      if (node.id === "hw_1" || node.id === "ind_mech" || node.id === "ind_elec") {
        if (r < 0.42) return "copper_coil";
        if (r < 0.76) return "scrap_metal";
        return "bottled_water";
      }
      if (node.tier === "gray") {
        if (r < 0.36) return "bottled_water";
        if (r < 0.70) return "bread";
        if (r < 0.88) return "cloth_scrap";
        return "scrap_metal";
      }
      if (node.tier === "blue") {
        if (r < 0.35) return "bottled_water";
        if (r < 0.68) return "bread";
        if (r < 0.82) return "water";
        if (r < 0.92) return "cloth_scrap";
        return "scrap_metal";
      }
      if (r < 0.34) return "bottled_water";
      if (r < 0.62) return "bread";
      if (r < 0.76) return "bandage";
      if (r < 0.82) return "cloth_scrap";
      if (r < 0.91) return "plastic_scrap";
      return "scrap_metal";
    }

    function rollValuableLaneItem(node) {
      const r = Math.random();
      if (node.tier === "gray") {
        return rollSurvivalSupplyItem(node);
      }
      if (node.tier === "blue") {
        if (node.id.startsWith("med_")) {
          return r < 0.35 ? "bandage" : rollSurvivalSupplyItem(node);
        }
        if (r < 0.09) return "canned";
        if (r < 0.15) return "duct_tape";
        return rollSurvivalSupplyItem(node);
      }
      if (node.tier === "orange") {
        if (node.id === "gas_1") {
          if (r < 0.35) return "plastic_scrap";
          if (r < 0.55) return "duct_tape";
          return rollSurvivalSupplyItem(node);
        }
        if (node.id === "hw_1") {
          if (r < 0.35) return "copper_coil";
          if (r < 0.55) return "duct_tape";
          if (r < 0.65) return "knife";
          return rollSurvivalSupplyItem(node);
        }
        if (node.id.startsWith("med_")) {
          if (r < 0.18) return "medkit";
          if (r < 0.45) return "bandage";
          return rollSurvivalSupplyItem(node);
        }
        if (r < 0.20) {
          const rareConsumable = ["canned", "duct_tape"];
          return rareConsumable[Math.floor(Math.random() * rareConsumable.length)];
        }
        if (r < 0.30) {
          const rareEquip = ["bag_normal", "knife", "baton", "longsleeve", "sneakers"];
          return rareEquip[Math.floor(Math.random() * rareEquip.length)];
        }
        return rollSurvivalSupplyItem(node);
      }
      if (node.tier === "red") {
        if (r < 0.24) {
          const rareConsumable = ["canned", "duct_tape"];
          return rareConsumable[Math.floor(Math.random() * rareConsumable.length)];
        }
        if (r < 0.38) {
          const rareEquip = ["bag_normal", "knife", "baton", "longsleeve", "sneakers"];
          return rareEquip[Math.floor(Math.random() * rareEquip.length)];
        }
        if (r < 0.45) {
          const redEpic = ["medkit", "crowbar", "jacket", "hardhat"];
          return redEpic[Math.floor(Math.random() * redEpic.length)];
        }
        return rollSurvivalSupplyItem(node);
      }
      if (node.tier === "purple") {
        if (r < 0.26) {
          const rareConsumable = ["canned", "duct_tape", "copper_coil"];
          return rareConsumable[Math.floor(Math.random() * rareConsumable.length)];
        }
        if (r < 0.44) {
          const rareEquip = ["baton", "longsleeve", "sneakers", "bag_normal"];
          return rareEquip[Math.floor(Math.random() * rareEquip.length)];
        }
        if (r < 0.57) {
          const purpleEpic = ["medkit", "sledge", "crowbar", "jacket", "hardhat"];
          return purpleEpic[Math.floor(Math.random() * purpleEpic.length)];
        }
        return rollSurvivalSupplyItem(node);
      }
      if (r < 0.25) return "canned";
      return "bottled_water";
    }

    function rollMultiLoot(node, totalCount, hasCompanionBonus) {
      const results = [];
      const baseCount = hasCompanionBonus ? totalCount - 1 : totalCount;

      const survivalRolls = Math.max(1, baseCount - 1);
      for (let i = 0; i < survivalRolls; i++) {
        results.push(rollSurvivalSupplyItem(node));
      }

      const firstSpecial = rollValuableLaneItem(node);
      results.push(firstSpecial);

      let hasValuableInThisLoot = ITEMS_DB[firstSpecial]?.rarity !== "common";

      while (results.length < totalCount) {
        if (!hasValuableInThisLoot && (node.tier === "red" || node.tier === "purple") && Math.random() < 0.12) {
          const candidate = rollValuableLaneItem(node);
          if (ITEMS_DB[candidate]?.rarity !== "common") {
            hasValuableInThisLoot = true;
          }
          results.push(candidate);
        } else {
          results.push(rollSurvivalSupplyItem(node));
        }
      }

      return results;
    }

    function rollBattleBonusBuffItem() {
      const r = Math.random();
      if (r < 0.65) {
        const commonBuffs = ["bottled_water", "bread", "bandage", "cloth_scrap"];
        return commonBuffs[Math.floor(Math.random() * commonBuffs.length)];
      }
      if (r < 0.90) return "canned";
      return "medkit";
    }

    function openImpactEventModal(node, contextType = "road") {
      game.impactCooldowns = game.impactCooldowns || {};
      const contextList = IMPACT_SCENARIOS.filter(sc => sc.context === contextType);
      const baseList = contextList.length > 0 ? contextList : IMPACT_SCENARIOS;
      const eligible = baseList.filter(sc => (game.impactCooldowns[sc.id] || 0) <= game.day);
      const pool = eligible.length > 0 ? eligible : baseList;
      const ev = pool[Math.floor(Math.random() * pool.length)];
      game.impactCooldowns[ev.id] = game.day + 1;

      SoundManager.playAlert();
      showModal({
        title: `⚡ Tình Huống — ${ev.title}`,
        desc: `${ev.desc}\n\nBạn sẽ xử lý thế nào tại ${node.name}?`,
        modalStyle: "info-modal",
        buttons: [
          {
            label: ev.optA,
            cls: "btn-warn",
            onClick: () => {
              hideModal();
              ev.runA(node);
            }
          },
          {
            label: ev.optB,
            cls: "btn-ghost",
            onClick: () => {
              hideModal();
              ev.runB(node);
            }
          }
        ]
      });
    }

    function triggerZoneEvent(node, triggerSource) {
      const contextType = triggerSource === "move" ? "road" : "indoor";
      if (Math.random() < 0.38) {
        openImpactEventModal(node, contextType);
        return;
      }

      const w = getDifficultyConfig().eventWeights;
      const roll = Math.random();
      const tZombie = w.zombie;
      const tBandit = tZombie + w.bandit;
      const tIntel = tBandit + w.intel;
      const riskVal = getNodeRiskVal(node);
      const ctx = getActiveFloorContext(node);

      if (roll < tZombie) {
        const packChance = 0.34 + riskVal * 0.12 + (isNightTime() ? 0.14 : 0);
        const isPack = Math.random() < packChance;
        const packCount = isPack ? randInt(3, 4) : 1;
        const enemyMod = isPack ? (packCount === 4 ? 4 : 2) : 0;
        const msg = isPack
          ? `Một nhóm ${packCount} xác sống đang tụ tập tại ${ctx.floor.label} (${node.full}) và đồng loạt lao tới!`
          : (triggerSource === "move"
              ? `Vừa tiến vào ${node.full}, một xác sống ẩn nấp lao ra!`
              : `Khi rà soát ${ctx.floor.label} tại ${node.full}, một xác sống chặn đường!`);
        openCombatModal(node, msg, { enemyType: "zombie", enemyMod, packCount });
        return;
      }

      if (roll < tBandit) {
        const banditCount = randInt(2, 3);
        const msg = `Nhóm ${banditCount} kẻ cướp mang hung khí xuất hiện tại ${node.full} (${ctx.floor.label}) đòi cướp đồ!`;
        openCombatModal(node, msg, { enemyType: "bandit", enemyMod: 2, packCount: banditCount });
        return;
      }

      if (roll < tIntel) {
        openInfoTradeModal(node);
        return;
      }

      const currentPartyIds = new Set(game.party.map(m => m.id));
      const available = NPC_COMPANIONS_DB.filter(n => !currentPartyIds.has(n.id));
      if (game.party.length >= 2 || available.length === 0) {
        openInfoTradeModal(node);
        return;
      }
      const chosenNpc = available[Math.floor(Math.random() * available.length)];
      openCompanionRecruitModal(node, chosenNpc);
    }

    function openMainQuestIntelModal(node) {
      SoundManager.playAlert();
      const cntWater = countItemInBag("bottled_water") + countItemInBag("water");
      const cntBread = countItemInBag("bread");
      const cntCanned = countItemInBag("canned");
      const canTrade = cntWater >= 3 && cntBread >= 3 && cntCanned >= 2;

      showModal({
        title: `Người Đưa Tin Liên Vùng trên đường tới ${node.name}`,
        desc: "Một trinh sát đường dài nắm giữ tọa độ Trạm Phát Sóng Viễn Thông bỏ hoang và yêu cầu lương thực để đổi thông tin.",
        extraHtml: `
          <div><strong>Yêu cầu trao đổi:</strong></div>
          <div>• Nước uống (Đóng chai/Tăng lực): <strong style="color:${cntWater >= 3 ? "var(--ok)" : "var(--danger)"}">${cntWater}/3</strong></div>
          <div>• Bánh mì: <strong style="color:${cntBread >= 3 ? "var(--ok)" : "var(--danger)"}">${cntBread}/3</strong></div>
          <div>• Đồ hộp thịt: <strong style="color:${cntCanned >= 2 ? "var(--ok)" : "var(--danger)"}">${cntCanned}/2</strong></div>
        `,
        modalStyle: "info-modal",
        buttons: [
          {
            label: canTrade ? "Đổi vật tư lấy tọa độ Trạm Sóng" : "Chưa đủ vật tư yêu cầu",
            cls: "btn-warn",
            disabled: !canTrade,
            onClick: () => {
              SoundManager.playLootSuccess();
              let needW = 3;
              const bw = Math.min(needW, countItemInBag("bottled_water"));
              if (bw > 0) { consumeItemsByQty("bottled_water", bw); needW -= bw; }
              if (needW > 0) consumeItemsByQty("water", needW);

              consumeItemsByQty("bread", 3);
              consumeItemsByQty("canned", 2);
              game.quest.started = true;
              game.quest.radioRevealed = true;
              addLog("Đã trao đổi lấy tọa độ Trạm Phát Sóng Viễn Thông!");
              syncMainQuestProgression(true);
              showModal({
                title: "Đã Mở Khóa Nhiệm Vụ Chính!",
                desc: "Bảng Nhiệm Vụ Chính và [Trạm Sóng] đã hiện trên bản đồ.",
                modalStyle: "ok-modal",
                buttons: [{ label: "Bắt đầu nhiệm vụ", cls: "btn-ok", onClick: () => { hideModal(); openSheet("quest"); renderAllMap(); saveGame(); } }]
              });
            }
          },
          { label: "Để sau", cls: "btn-ghost", onClick: () => { hideModal(); renderAllMap(); reopenNodeSheetIfNeeded(); } }
        ]
      });
    }

    function openCompanionRecruitModal(node, npc) {
      SoundManager.playLootSuccess();
      showModal({
        title: `Gặp Người Sống Sót tại ${node.name}!`,
        desc: `${npc.intro}\n\n• ${npc.name} (${npc.role} • Máu ${npc.maxHp})\n• Chỉ số: ${npc.statText} • ${npc.buffText}\n• Tổ đội: tăng tỉ lệ rơi thêm +1 đồ khi lục soát (1 người: 15% • 2 người: 40%), có 2 ô trang bị, và tốn thêm +15%/người thể lực khi đi chung.`,
        modalStyle: "ok-modal",
        buttons: [
          {
            label: `Ghép đội (${game.party.length + 1}/2)`,
            cls: "btn-ok",
            onClick: () => {
              SoundManager.playClick();
              game.party.push({
                id: npc.id,
                hp: npc.maxHp,
                maxHp: npc.maxHp,
                bleeding: false,
                bleedActions: 0,
                infected: false,
                infectedRemainingMins: 0,
                gear: { slot1: null, slot2: null }
              });
              ensureRunStatsInit();
              game.stats.recruitedCount = (game.stats.recruitedCount || 0) + 1;
              updateSideGoalsProgress();
              if (npc.bonusMaxHp) game.baseHp = Math.min(getTotalMaxHp(), game.baseHp + npc.bonusMaxHp);
              addLog(`${npc.name} (${npc.role}) đã gia nhập tổ đội.`);
              hideModal();
              renderAllMap();
              saveGame();
              reopenNodeSheetIfNeeded();
            }
          },
          {
            label: "Từ chối",
            cls: "btn-ghost",
            onClick: () => {
              addLog(`Từ chối ghép đội với ${npc.name}.`);
              hideModal();
              renderAllMap();
              reopenNodeSheetIfNeeded();
            }
          }
        ]
      });
    }

    function openInfoTradeModal(node) {
      SoundManager.playAlert();
      const consumableIdx = game.inventory.findIndex(entry => {
        const t = ITEMS_DB[entry.id]?.type;
        return t === "food" || t === "drink" || t === "med";
      });
      const hasConsumable = consumableIdx !== -1;
      const tradeItem = hasConsumable ? ITEMS_DB[game.inventory[consumableIdx].id] : null;

      showModal({
        title: `Người Đưa Tin tại ${node.name}`,
        desc: `Một người trinh sát ra hiệu dừng lại, sẵn sàng chia sẻ thông tin nếu bạn đổi 1 vật tư tiêu hao.`,
        extraHtml: hasConsumable
          ? `<div><strong>Chi phí:</strong> 1 ${tradeItem.name}</div><div><strong>Lợi ích:</strong> Hé lộ điểm nhiều đồ, dọn an toàn tầng hiện tại hoặc nhận +16 Thể lực.</div>`
          : `<div style="color:var(--warn);">Bạn không có vật tư tiêu hao nào trong túi để đổi.</div>`,
        modalStyle: "info-modal",
        buttons: [
          {
            label: hasConsumable ? `Đổi 1 ${tradeItem.name}` : "Không đủ đồ đổi",
            cls: "btn-primary",
            disabled: !hasConsumable,
            onClick: () => {
              SoundManager.playClick();
              consumeItemsByQty(game.inventory[consumableIdx].id, 1);
              const tip = generateScoutIntel(node);
              addLog(`Đổi 1 ${tradeItem.name} lấy tin: ${tip}`);
              showModal({
                title: "Thông Tin Tình Báo",
                desc: tip,
                modalStyle: "ok-modal",
                buttons: [{ label: "Đã rõ", cls: "btn-primary", onClick: () => { hideModal(); renderAllMap(); saveGame(); } }]
              });
            }
          },
          { label: "Rời đi", cls: "btn-ghost", onClick: () => { hideModal(); renderAllMap(); reopenNodeSheetIfNeeded(); } }
        ]
      });
    }

    function generateScoutIntel(currentNode) {
      const richNodes = getAllActiveNodes().filter(n => n.map === currentNode.map && isNodeVisible(n) && !n.futureLocked && (game.lootLeft[n.id] || 0) >= 2 && n.id !== currentNode.id);
      const r = Math.random();
      if (r < 0.45 && richNodes.length > 0) {
        const target = richNodes[Math.floor(Math.random() * richNodes.length)];
        return `"${target.full}" hiện vẫn còn ${game.lootLeft[target.id]} lượt vật tư.`;
      }
      if (r < 0.80) {
        const ctx = getActiveFloorContext(currentNode);
        onFloorClearedSuccess(currentNode, ctx);
        return `Người đưa tin giúp dọn sạch mối nguy tại ${ctx.floor.label} của ${currentNode.full}!`;
      }
      game.stamina = Math.min(game.maxStamina, game.stamina + 16);
      return `Nhờ chỉ đường lối tắt, bạn hồi phục được +16 Thể lực.`;
    }

