// ============================================================
// BỘ MÁY XỬ LÝ LUẬT CHƠI, GIAO DIỆN, CHIẾN ĐẤU, NHIỆM VỤ & THÀNH TỰU
// ============================================================

    const STORAGE_KEY = "nhat_ky_sup_do_save_v7";
    const LEADERBOARD_KEY = "nhat_ky_sup_do_leaderboard_v1";
    const BASE_BAG_SLOTS = 8;
    const INFECTION_DURATION_MINS = 1440; // 24 giờ = 1440 phút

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

    function renderAllMap() {
      updateHUD();
      renderMapCanvas();
      if (game.activeSheet) renderSheetContent();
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
