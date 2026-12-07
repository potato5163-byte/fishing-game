import { BIRDS, GUNS, GUN_ORDER, RARITIES, BIRD_MILESTONES } from './data.js';
import { state, addGold, spendGold, buyGun, equipGun, recordBirdCatch, claimBirdMilestone, getHuntingEnergy, useHuntingEnergy, HUNTING_ENERGY_MAX } from './state.js';
import { formatGold } from './utils.js';
import { showToast } from './ui.js';
import { playSound, vibrate } from './sound.js';

let huntingRafId = null;
let activeBirds = [];
let hitEffects = [];
let ammoInMag = 6;
let isReloading = false;
let reloadTimer = 0;
let comboCount = 0;
let spawnTimer = 0;
let lastFrameTime = 0;
let currentSubTab = 'arena';

function stopHuntingLoop() {
  if (huntingRafId !== null) {
    cancelAnimationFrame(huntingRafId);
    huntingRafId = null;
  }
}

function pickWeightedBird() {
  const totalWeight = BIRDS.reduce((sum, b) => sum + (b.weight || 1), 0);
  let roll = Math.random() * totalWeight;
  for (const bird of BIRDS) {
    roll -= (bird.weight || 1);
    if (roll <= 0) return bird;
  }
  return BIRDS[0];
}

function createBirdEntity(stageW, stageH) {
  const def = pickWeightedBird();
  const fromLeft = Math.random() < 0.5;
  const baseY = 26 + Math.random() * Math.max(80, stageH - 105);
  return {
    uid: `b_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    def,
    hp: def.hp,
    maxHp: def.hp,
    x: fromLeft ? -30 : stageW + 30,
    y: baseY,
    baseY,
    dir: fromLeft ? 1 : -1,
    waveAmp: 8 + Math.random() * 18,
    waveFreq: 1.5 + Math.random() * 2.2,
    phase: Math.random() * Math.PI * 2,
    age: 0,
    hitFlash: 0,
  };
}

function resetGunMag() {
  const gun = GUNS[state.equippedGun] || GUNS.slingshot;
  ammoInMag = gun.magSize;
  isReloading = false;
  reloadTimer = 0;
}

export function showBirdHuntingModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  stopHuntingLoop();
  activeBirds = [];
  hitEffects = [];
  comboCount = 0;
  spawnTimer = 0.2;
  currentSubTab = 'arena';
  resetGunMag();

  renderHuntingModal();
}

function renderHuntingModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;
  stopHuntingLoop();

  const gun = GUNS[state.equippedGun] || GUNS.slingshot;
  const caughtTotal = Object.keys(state.birdCollection || {}).length;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="hunting-modal-scrim">
      <div class="modal-content color-block block-sky" style="max-height: 90vh; overflow-y: auto; max-width: 460px; padding: 18px 14px; background: linear-gradient(180deg, #e0f2fe 0%, #f8fafc 100%);">
        <div class="color-block-header">
          <div class="t-eyebrow" style="color: #0369a1;">SKY HUNTING RANGE</div>
          <button id="btn-close-hunting" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #0c4a6e; font-size: 20px;">🦅 해안 절벽 하늘 사냥터</div>
        <div class="t-subhead" style="font-size: 12px;">총기로 하늘을 나는 50종의 새(전설 10 · 신화 10)를 조준 사격하세요!</div>

        <!-- 상단 보유 골드 & 서브 탭 -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin: 10px 0 8px; gap: 6px; flex-wrap: wrap;">
          <div style="display: flex; gap: 4px;">
            <button class="btn-secondary hunt-tab-btn" data-tab="arena" style="height: 30px; padding: 0 10px; font-size: 11px; font-weight: 800; ${currentSubTab === 'arena' ? 'background: #0284c7; color: #fff; border-color: #0284c7;' : ''}">🎯 사냥터</button>
            <button class="btn-secondary hunt-tab-btn" data-tab="shop" style="height: 30px; padding: 0 10px; font-size: 11px; font-weight: 800; ${currentSubTab === 'shop' ? 'background: #0284c7; color: #fff; border-color: #0284c7;' : ''}">🔫 총기 상점</button>
            <button class="btn-secondary hunt-tab-btn" data-tab="dex" style="height: 30px; padding: 0 10px; font-size: 11px; font-weight: 800; ${currentSubTab === 'dex' ? 'background: #0284c7; color: #fff; border-color: #0284c7;' : ''}">📖 도감 (${caughtTotal}/${BIRDS.length})</button>
          </div>
          <div style="font-size: 12px; font-weight: 800; color: #b45309;" class="tabular-nums">
            💰 <span id="hunt-gold-display">${formatGold(state.gold)}G</span>
          </div>
        </div>

        <div id="hunt-body-area"></div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-hunting')?.addEventListener('click', closeHuntingModal);
  document.getElementById('hunting-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'hunting-modal-scrim') closeHuntingModal();
  });

  modalRoot.querySelectorAll('.hunt-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentSubTab = btn.dataset.tab || 'arena';
      renderHuntingModal();
    });
  });

  if (currentSubTab === 'arena') renderArenaTab(gun);
  else if (currentSubTab === 'shop') renderGunShopTab();
  else renderBirdDexTab();
}

function closeHuntingModal() {
  stopHuntingLoop();
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.innerHTML = '';
}

function renderArenaTab(gun) {
  const body = document.getElementById('hunt-body-area');
  if (!body) return;

  body.innerHTML = `
    <div id="hunt-sky-stage" style="position: relative; width: 100%; height: 270px; border-radius: var(--radius-lg); overflow: hidden; cursor: crosshair; user-select: none; border: 2px solid #38bdf8; background: linear-gradient(180deg, #0284c7 0%, #38bdf8 52%, #bae6fd 84%, #0f172a 100%); box-shadow: inset 0 0 24px rgba(12, 74, 110, 0.25);">
      <!-- 태양 & 구름 & 절벽 실루엣 SVG -->
      <svg viewBox="0 0 400 270" preserveAspectRatio="none" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none;">
        <circle cx="335" cy="48" r="24" fill="#fef08a" opacity="0.9" />
        <ellipse cx="90" cy="52" rx="38" ry="14" fill="#ffffff" opacity="0.65" />
        <ellipse cx="215" cy="76" rx="46" ry="15" fill="#ffffff" opacity="0.5" />
        <path d="M0 245 Q90 232 180 245 T400 240 L400 270 L0 270 Z" fill="#0369a1" opacity="0.7" />
        <path d="M0 270 L0 218 L48 228 L88 250 L310 255 L356 226 L400 214 L400 270 Z" fill="#1e293b" />
      </svg>
      <div id="hunt-birds-layer" style="position: absolute; inset: 0; pointer-events: none;"></div>
      <div id="hunt-fx-layer" style="position: absolute; inset: 0; pointer-events: none;"></div>
    </div>

    <!-- 하단 총기 컨트롤 바 -->
    <div style="background: #ffffff; border-radius: var(--radius-md); padding: 10px 12px; margin-top: 10px; border: 1.5px solid #cbd5e1; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
      <div>
        <div style="font-size: 13px; font-weight: 800; color: #0f172a;">${gun.emoji} ${gun.name}</div>
        <div style="font-size: 11px; color: #64748b;">
          공격력 <strong>${gun.damage}</strong> · 탄약비 <strong>${gun.ammoCost === 0 ? '무료' : formatGold(gun.ammoCost) + 'G/발'}</strong> · 콤보 <strong id="hunt-combo-txt" style="color: #ea580c;">0</strong>
        </div>
        <div style="font-size: 11px; color: #0284c7; font-weight: 700; margin-top: 2px;">
          ⚡ 사냥 에너지: <strong id="hunt-energy-txt">${getHuntingEnergy()}/${HUNTING_ENERGY_MAX}</strong> (물고기 1마리당 +3 회복)
        </div>
      </div>
      <div style="display: flex; align-items: center; gap: 6px;">
        <div id="hunt-ammo-txt" style="font-size: 13px; font-weight: 900; color: #0284c7;" class="tabular-nums">${ammoInMag}/${gun.magSize}</div>
        <button id="btn-hunt-reload" class="btn-secondary" style="height: 32px; padding: 0 10px; font-size: 11px; font-weight: 800;">🔄 재장전</button>
      </div>
    </div>
  `;

  const stage = document.getElementById('hunt-sky-stage');
  stage?.addEventListener('pointerdown', (e) => handleStageFire(e, stage));
  document.getElementById('btn-hunt-reload')?.addEventListener('click', startReload);

  lastFrameTime = performance.now();
  huntingRafId = requestAnimationFrame(updateHuntingLoop);
}

function startReload() {
  const gun = GUNS[state.equippedGun] || GUNS.slingshot;
  if (isReloading || ammoInMag >= gun.magSize) return;
  isReloading = true;
  reloadTimer = gun.reloadMs / 1000;
  playSound('cast');
  updateAmmoHud();
}

function updateAmmoHud() {
  const gun = GUNS[state.equippedGun] || GUNS.slingshot;
  const ammoEl = document.getElementById('hunt-ammo-txt');
  const comboEl = document.getElementById('hunt-combo-txt');
  const goldEl = document.getElementById('hunt-gold-display');
  const energyEl = document.getElementById('hunt-energy-txt');
  if (ammoEl) {
    ammoEl.textContent = isReloading ? '장전중...' : `${ammoInMag}/${gun.magSize}`;
    ammoEl.style.color = isReloading ? '#ea580c' : '#0284c7';
  }
  if (comboEl) comboEl.textContent = String(comboCount);
  if (goldEl) goldEl.textContent = `${formatGold(state.gold)}G`;
  if (energyEl) energyEl.textContent = `${getHuntingEnergy()}/${HUNTING_ENERGY_MAX}`;
}

function handleStageFire(e, stage) {
  const gun = GUNS[state.equippedGun] || GUNS.slingshot;
  if (isReloading) return;
  if (ammoInMag <= 0) {
    startReload();
    return;
  }
  if (getHuntingEnergy() <= 0) {
    showToast('⚡ 사냥 에너지가 부족합니다! 낚시로 물고기를 잡으면(+3) 충전됩니다.');
    return;
  }
  if (gun.ammoCost > 0 && !spendGold(gun.ammoCost)) {
    showToast(`탄약비(${formatGold(gun.ammoCost)}G)가 부족합니다!`);
    return;
  }
  useHuntingEnergy();

  const rect = stage.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  ammoInMag -= 1;
  playSound('cast');
  vibrate(18);
  hitEffects.push({ type: 'shot', x, y, radius: gun.radius, ttl: 0.25, maxTtl: 0.25 });

  let hitAny = false;
  const survivors = [];
  for (const bird of activeBirds) {
    const dx = bird.x - x;
    const dy = bird.y - y;
    const hitRange = gun.radius + (bird.def.size * 0.45);
    if (Math.hypot(dx, dy) <= hitRange) {
      hitAny = true;
      const isArmored = (bird.def.rarity === 'legendary' || bird.def.rarity === 'mythic') && !gun.pierce;
      const actualDmg = isArmored ? Math.max(1, Math.floor(gun.damage * 0.5)) : gun.damage;
      bird.hp -= actualDmg;
      bird.hitFlash = 0.16;
      if (bird.hp <= 0) {
        onBirdCaptured(bird, gun);
      } else {
        hitEffects.push({
          type: 'text',
          x: bird.x,
          y: bird.y - 16,
          text: isArmored ? `-${actualDmg} (방어)` : `-${actualDmg}`,
          color: isArmored ? '#cbd5e1' : '#fef08a',
          ttl: 0.5,
          maxTtl: 0.5,
        });
        survivors.push(bird);
      }
    } else {
      survivors.push(bird);
    }
  }
  activeBirds = survivors;

  if (hitAny) {
    comboCount += 1;
  } else {
    comboCount = 0;
  }
  if (ammoInMag <= 0) startReload();
  updateAmmoHud();
}

function getRegionBirdRewardScale() {
  const unlockedCount = Math.max(1, (state.unlockedRegions || ['lake']).length);
  const scaleTable = [0.08, 0.15, 0.25, 0.4, 0.55, 0.75, 1.0, 1.5, 2.2, 3.5, 6, 10, 18, 30, 50, 80, 120, 180];
  return scaleTable[Math.min(scaleTable.length - 1, unlockedCount - 1)] || 1;
}

function onBirdCaptured(bird, gun) {
  const comboMult = 1 + Math.min(0.5, comboCount * 0.05);
  const regionScale = getRegionBirdRewardScale();
  const reward = Math.max(20, Math.round(bird.def.basePrice * regionScale * gun.rewardBonus * comboMult));
  addGold(reward);

  const rec = recordBirdCatch(bird.def.id);
  const isRareOrHigher = ['epic', 'legendary', 'mythic'].includes(bird.def.rarity);
  playSound(isRareOrHigher ? 'legendary' : 'catch');

  const label = `${rec.isNew ? 'NEW! ' : ''}+${formatGold(reward)}G`;
  hitEffects.push({ type: 'text', x: bird.x, y: bird.y - 18, text: label, color: '#4ade80', ttl: 0.9, maxTtl: 0.9 });

  if (bird.def.rarity === 'legendary' || bird.def.rarity === 'mythic' || rec.isNew) {
    showToast(`🦅 [${RARITIES[bird.def.rarity]?.name}] ${bird.def.name} 포획! (+${formatGold(reward)}G)`);
  }
}

function updateHuntingLoop(now) {
  const stage = document.getElementById('hunt-sky-stage');
  if (!stage) {
    stopHuntingLoop();
    return;
  }

  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;

  if (isReloading) {
    reloadTimer -= dt;
    if (reloadTimer <= 0) {
      resetGunMag();
      updateAmmoHud();
    }
  }

  const stageW = stage.clientWidth || 380;
  const stageH = stage.clientHeight || 270;

  spawnTimer -= dt;
  if (spawnTimer <= 0 && activeBirds.length < 5) {
    activeBirds.push(createBirdEntity(stageW, stageH));
    spawnTimer = 0.7 + Math.random() * 0.8;
  }

  activeBirds.forEach((b) => {
    b.age += dt;
    b.x += b.dir * b.def.speed * dt;
    b.y = b.baseY + Math.sin(b.age * b.waveFreq + b.phase) * b.waveAmp;
    if (b.hitFlash > 0) b.hitFlash -= dt;
  });
  activeBirds = activeBirds.filter((b) => b.x > -60 && b.x < stageW + 60);

  hitEffects.forEach((fx) => { fx.ttl -= dt; });
  hitEffects = hitEffects.filter((fx) => fx.ttl > 0);

  renderArenaEntities();
  huntingRafId = requestAnimationFrame(updateHuntingLoop);
}

function renderArenaEntities() {
  const birdsLayer = document.getElementById('hunt-birds-layer');
  const fxLayer = document.getElementById('hunt-fx-layer');
  if (birdsLayer) {
    birdsLayer.innerHTML = activeBirds.map((b) => {
      const hpPct = Math.max(0, Math.round((b.hp / b.maxHp) * 100));
      const rarityColor = RARITIES[b.def.rarity]?.color || '#e2e8f0';
      const flip = b.dir > 0 ? 'scaleX(-1)' : 'scaleX(1)';
      return `
        <div style="position: absolute; left: ${b.x}px; top: ${b.y}px; transform: translate(-50%, -50%); text-align: center;">
          <div style="width: 36px; height: 4px; background: rgba(15,23,42,0.6); border-radius: 99px; margin: 0 auto 2px; overflow: hidden;">
            <div style="width: ${hpPct}%; height: 100%; background: ${rarityColor};"></div>
          </div>
          <div style="font-size: ${Math.round(b.def.size * 0.75)}px; line-height: 1; transform: ${flip}; filter: ${b.hitFlash > 0 ? 'brightness(2) drop-shadow(0 0 8px #ef4444)' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.35))'};">
            ${b.def.emoji}
          </div>
          <div style="font-size: 9px; font-weight: 800; color: #fff; text-shadow: 0 1px 3px #000; white-space: nowrap;">${b.def.name}</div>
        </div>
      `;
    }).join('');
  }
  if (fxLayer) {
    fxLayer.innerHTML = hitEffects.map((fx) => {
      const alpha = Math.max(0, fx.ttl / fx.maxTtl);
      if (fx.type === 'shot') {
        return `<div style="position: absolute; left: ${fx.x}px; top: ${fx.y}px; width: ${fx.radius * 2}px; height: ${fx.radius * 2}px; transform: translate(-50%, -50%); border-radius: 50%; border: 2px solid rgba(254, 240, 138, ${alpha}); background: rgba(251, 191, 36, ${alpha * 0.25});"></div>`;
      }
      return `<div style="position: absolute; left: ${fx.x}px; top: ${fx.y}px; transform: translate(-50%, -50%); font-size: 13px; font-weight: 900; color: ${fx.color}; text-shadow: 0 1px 4px #000; opacity: ${alpha}; white-space: nowrap;">${fx.text}</div>`;
    }).join('');
  }
}

function renderGunShopTab() {
  const body = document.getElementById('hunt-body-area');
  if (!body) return;
  const owned = state.ownedGuns || ['slingshot'];

  body.innerHTML = `
    <div style="display: flex; flex-direction: column; gap: 8px; margin-top: 6px;">
      ${GUN_ORDER.map((id) => {
        const g = GUNS[id];
        const isOwned = owned.includes(id);
        const isEquipped = state.equippedGun === id;
        return `
          <div style="background: #ffffff; border-radius: var(--radius-md); padding: 12px; border: 1.5px solid ${isEquipped ? '#0284c7' : '#cbd5e1'}; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
            <div style="flex: 1;">
              <div style="font-weight: 800; font-size: 14px; color: #0f172a;">${g.emoji} ${g.name}</div>
              <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${g.desc}</div>
              <div style="font-size: 11px; font-weight: 700; color: #0369a1; margin-top: 4px;">
                피해 ${g.damage} · 범위 ${g.radius}px · 탄창 ${g.magSize}발 · 탄약 ${g.ammoCost === 0 ? '무료' : formatGold(g.ammoCost) + 'G'}
              </div>
            </div>
            <div>
              ${
                isEquipped
                  ? `<span class="badge-rarity" style="background: #e0f2fe; color: #0369a1; font-weight: 800;">장착 중</span>`
                  : isOwned
                  ? `<button class="btn-secondary btn-equip-gun" data-gun-id="${id}" style="height: 32px; padding: 0 10px; font-size: 12px; font-weight: 700;">장착</button>`
                  : `<button class="btn-primary btn-buy-gun" data-gun-id="${id}" style="height: 32px; padding: 0 10px; font-size: 11px; font-weight: 800; background: #0284c7;">구매 (${formatGold(g.price)}G)</button>`
              }
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  body.querySelectorAll('.btn-buy-gun').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = buyGun(btn.dataset.gunId);
      if (res.ok) {
        playSound('catch');
        showToast(`🔫 [${res.gun.name}]을(를) 구매해 장착했습니다!`);
        resetGunMag();
        renderHuntingModal();
      } else {
        showToast(res.error);
      }
    });
  });

  body.querySelectorAll('.btn-equip-gun').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = equipGun(btn.dataset.gunId);
      if (res.ok) {
        resetGunMag();
        renderHuntingModal();
      }
    });
  });
}

function renderBirdDexTab() {
  const body = document.getElementById('hunt-body-area');
  if (!body) return;
  const dex = state.birdCollection || {};
  const caughtCount = Object.keys(dex).length;
  const claimed = state.claimedBirdMilestones || [];

  body.innerHTML = `
    <div style="background: #FFFBEB; border: 1.5px solid #FCD34D; border-radius: 16px; padding: 10px 12px; margin: 6px 0 10px;">
      <div style="font-size: 12px; font-weight: 800; color: #92400E; margin-bottom: 6px;">🎁 조류 도감 → 낚시 연계 보상 (${caughtCount}/${BIRDS.length}종)</div>
      <div style="display: flex; flex-direction: column; gap: 6px;">
        ${BIRD_MILESTONES.map((ms) => {
          const isClaimed = claimed.includes(ms.id);
          const canClaim = !isClaimed && caughtCount >= ms.reqCount;
          return `
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; background: #FFFFFF; border-radius: 12px; padding: 8px 10px; border: 1px solid ${canClaim ? '#F59E0B' : '#E2E8F0'};">
              <div style="min-width: 0; flex: 1;">
                <div style="font-size: 11px; font-weight: 800; color: #0F172A;">${ms.title}</div>
                <div style="font-size: 10px; color: #0284C7; font-weight: 700;">${ms.rewardDesc}</div>
              </div>
              ${
                isClaimed
                  ? `<span style="font-size: 11px; font-weight: 800; color: #10B981;">✅ 수령됨</span>`
                  : canClaim
                  ? `<button class="btn-primary btn-claim-bird-ms" data-ms-id="${ms.id}" style="height: 28px; padding: 0 10px; font-size: 11px; background: linear-gradient(180deg, #FBBF24, #D97706); box-shadow: 0 2px 0 #92400E;">수령</button>`
                  : `<span style="font-size: 10px; font-weight: 700; color: #94A3B8;">${caughtCount}/${ms.reqCount}</span>`
              }
            </div>
          `;
        }).join('')}
      </div>
    </div>

    <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; margin-top: 6px;">
      ${BIRDS.map((b) => {
        const rec = dex[b.id];
        const rarityInfo = RARITIES[b.rarity] || { name: b.rarity, color: '#94a3b8' };
        return `
          <div style="background: ${rec ? '#ffffff' : '#f1f5f9'}; border-radius: var(--radius-sm); padding: 8px; border: 1px solid ${rec ? rarityInfo.color : '#cbd5e1'}; opacity: ${rec ? '1' : '0.7'}; display: flex; align-items: center; gap: 8px;">
            <div style="font-size: 24px;">${rec ? b.emoji : '❓'}</div>
            <div style="min-width: 0; flex: 1;">
              <div style="font-size: 12px; font-weight: 800; color: #0f172a; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${rec ? b.name : '미발견 조류'}</div>
              <div style="font-size: 10px; font-weight: 700; color: ${rarityInfo.color};">${rarityInfo.name} · HP ${b.hp}</div>
              <div style="font-size: 10px; color: #64748b;">${rec ? `${rec.count}마리 포획 (${formatGold(b.basePrice)}G)` : '사냥 시 등록'}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  body.querySelectorAll('.btn-claim-bird-ms').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = claimBirdMilestone(btn.dataset.msId);
      if (res.ok) {
        playSound('legendary');
        showToast(`🎁 [${res.milestone.title}] 낚시 보상 수령 완료!`);
        renderHuntingModal();
      } else {
        showToast(res.error);
      }
    });
  });
}
