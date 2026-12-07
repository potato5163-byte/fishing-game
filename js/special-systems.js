/**
 * js/special-systems.js
 * 
 * 1. 🌀 차원 소용돌이 포탈 보스 낚시 (Vortex Boss Raid)
 * 2. 🧬 심해 생체 융합 연구소 (Bio-Fusion Lab)
 * 3. 🏗️ 침몰선 보물 인양 크레인 (Shipwreck Salvage Crane)
 */

import { VORTEX_BOSSES, HYBRID_FISH, SALVAGE_ITEMS, FISH, HIDDEN_FISH, RARITIES, EXPEDITION_COURSES, TOURNAMENT_NPCS, BOATS, PETS, RUNES, TITLES, REGIONS, RODS } from './data.js';
import { state, addGold, saveGame, addFishToBag, buyPet, equipPet, feedPet, getPetBonus, chargeDroneBattery, buyRune, equipRune, unequipRune, getRodRuneBonuses, equipTitle, unlockTitle, checkTitleUnlocks, getActiveTitleBonus } from './state.js';
import { showToast, updateTopbar, switchTab } from './ui.js';
import { startReelGame } from './reel.js';
import { playSound } from './sound.js';
import { getFishMeta, formatGold, randomRange, randomChoice } from './utils.js';
import { getFishSvg } from './fish-icons.js';
import { startDroneAutoFishing, stopDroneAutoFishing, isDroneAutoActive, updateFishingIndicators } from './fishing.js';

// ========================================================
// 1. 🌀 차원 소용돌이 포탈 보스 시스템
// ========================================================

export function showVortexBossModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const availableBosses = VORTEX_BOSSES.map((boss) => {
    const isUnlocked = state.unlockedRegions.includes(boss.region);
    return `
      <div class="shop-item-row" style="padding: 12px; margin-bottom: 8px; border-radius: var(--radius-md); background: ${isUnlocked ? '#f5f3ff' : '#f1f5f9'}; border: 1.5px solid ${isUnlocked ? '#c4b5fd' : '#cbd5e1'};">
        <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          <div>
            <div style="font-weight: 800; font-size: 15px; color: ${isUnlocked ? '#5b21b6' : '#64748b'};">${boss.emoji} ${boss.name}</div>
            <div style="font-size: 12px; color: #64748b; margin-top: 2px;">${boss.desc}</div>
            <div style="font-size: 12px; font-weight: 700; color: #d97706; margin-top: 4px;">격퇴 보상: +${boss.rewardGold.toLocaleString()}G</div>
          </div>
          <div>
            ${
              isUnlocked
                ? `<button class="btn-primary btn-vortex-summon" data-boss-id="${boss.id}" style="height: 36px; padding: 0 14px; font-size: 13px; background: #7c3aed; color: #fff;">소환 (${formatGold(boss.summonCost || 20000)}G)</button>`
                : `<span style="font-size: 12px; color: #94a3b8; font-weight: 700;">해당 지역 미해금</span>`
            }
          </div>
        </div>
      </div>
    `;
  }).join('');

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="vortex-modal-scrim">
      <div class="modal-content color-block block-lilac" style="max-height: 85vh; overflow-y: auto;">
        <div class="color-block-header">
          <div class="t-eyebrow">RAID BOSS</div>
          <button id="btn-close-vortex" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #4c1d95;">🌀 차원 소용돌이 포탈</div>
        <div class="t-subhead">심연과 우주의 거대 네임드 보스를 소환하여 결전을 치릅니다!</div>
        <div style="margin-top: 14px;">
          ${availableBosses}
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-vortex')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('vortex-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'vortex-modal-scrim') modalRoot.innerHTML = '';
  });

  modalRoot.querySelectorAll('.btn-vortex-summon').forEach((btn) => {
    btn.addEventListener('click', () => {
      const bossId = btn.dataset.bossId;
      summonVortexBoss(bossId);
    });
  });
}

function summonVortexBoss(bossId) {
  const boss = VORTEX_BOSSES.find((b) => b.id === bossId);
  if (!boss) return;

  const cost = boss.summonCost || 20000;
  if (state.gold < cost) {
    showToast(`보스를 소환하기 위한 차원 에너지(${formatGold(cost)}G)가 부족합니다.`);
    return;
  }

  state.gold -= cost;
  saveGame();
  updateTopbar();

  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) modalRoot.innerHTML = '';

  showToast(`🌀 [경고] ${boss.name}이(가) 차원 소용돌이를 뚫고 출현했습니다!`);
  playSound('bite');

  // 보스 릴 파이팅 오브젝트 생성 (극악 보스 전용 스탯 전달)
  const bossFishObj = {
    id: boss.id,
    name: boss.name,
    emoji: boss.emoji,
    rarity: 'mythic',
    size: 999.9,
    price: boss.rewardGold,
    difficulty: 5,
    isBoss: true,
    bossHp: boss.hp || 300,
    bossTier: boss.bossTier || 1,
  };

  // 릴 배틀 돌입
  const reelPanel = document.getElementById('reel-panel');
  if (reelPanel) reelPanel.hidden = false;

  startReelGame(bossFishObj, state.equippedRod, (result) => {
    if (result === 'success') {
      addGold(boss.rewardGold);
      playSound('legendary');

      // 보스 도감 기록 갱신
      if (!state.defeatedBosses) state.defeatedBosses = {};
      if (!state.defeatedBosses[boss.id]) {
        state.defeatedBosses[boss.id] = {
          count: 1,
          firstDefeatedAt: new Date().toISOString(),
        };
      } else {
        state.defeatedBosses[boss.id].count = (state.defeatedBosses[boss.id].count || 0) + 1;
      }
      saveGame();
      updateTopbar();

      showBossVictoryModal(boss);
    } else {
      showToast(`${boss.name}이(가) 차원 너머로 도주했습니다...`);
    }
  });
}

// 👑 보스 격퇴 전용 대형 승리 모달
export function showBossVictoryModal(boss) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="boss-victory-scrim">
      <div class="modal-content color-block block-navy" style="max-height: 85vh; text-align: center; padding: 28px 18px; border: 3px solid #f59e0b; box-shadow: 0 0 40px rgba(245, 158, 11, 0.4);">
        <div class="t-eyebrow" style="color: #fbbf24; font-size: 13px; letter-spacing: 2px;">⚡ RAID BOSS DEFEATED ⚡</div>
        <div class="t-headline" style="color: #ffffff; font-size: 26px; margin-top: 4px;">
          ${boss.name} 토벌 완료!
        </div>

        <div style="margin: 20px 0; padding: 20px; background: rgba(15, 23, 42, 0.8); border-radius: var(--radius-lg); border: 2px solid #38bdf8;">
          <div style="font-size: 72px; filter: drop-shadow(0 0 25px #38bdf8); animation: bounce 1s infinite alternate;">
            ${boss.emoji}
          </div>
          <div style="font-size: 14px; color: #cbd5e1; margin-top: 12px; line-height: 1.5;">
            ${boss.desc}
          </div>
          <div style="margin-top: 14px; padding: 8px 16px; background: rgba(245, 158, 11, 0.15); border-radius: var(--radius-pill); display: inline-block; border: 1.5px solid #f59e0b;">
            <span style="font-size: 13px; font-weight: 800; color: #fde68a;">📖 보스 레이드 도감에 영구 등록되었습니다!</span>
          </div>
          <div style="font-size: 26px; font-weight: 900; color: #fbbf24; margin-top: 16px;" class="tabular-nums">
            현상금 +${boss.rewardGold.toLocaleString()}G 지급!
          </div>
        </div>

        <button id="btn-close-boss-victory" class="btn-primary" style="width: 100%; height: 50px; background: #7c3aed; font-size: 16px; font-weight: 800;">
          확인 및 보상 수령
        </button>
      </div>
    </div>
  `;

  document.getElementById('btn-close-boss-victory')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('boss-victory-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'boss-victory-scrim') modalRoot.innerHTML = '';
  });
}

// ========================================================
// 2. 🧬 심해 생체 융합 연구소 시스템
// ========================================================

let selectedFusion1 = null;
let selectedFusion2 = null;

function getFusionCost(item1, item2) {
  if (!item1 || !item2) return 100;
  return Math.max(100, Math.round(((item1.price || 0) + (item2.price || 0)) * 0.4));
}

export function showBioFusionModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  // 🧬 연구소 해금 조건: 3번째 지역(푸른 바다) 해금 또는 도감 10종 이상 등록
  const isUnlocked = (state.unlockedRegions && state.unlockedRegions.includes('sea')) || (state.collection && Object.keys(state.collection).length >= 10);
  if (!isUnlocked) {
    const currentCount = state.collection ? Object.keys(state.collection).length : 0;
    showToast(`🔒 생체 융합 연구소는 [푸른 바다] 해금 또는 도감 10종 이상 수집 시 개방됩니다. (현재 ${currentCount}/10종)`);
    return;
  }

  selectedFusion1 = null;
  selectedFusion2 = null;

  renderFusionContent();
}

function renderFusionContent() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const bagFish = state.bag.map((item, idx) => {
    const fishInfo = getFishMeta(item.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES);
    const isSel1 = selectedFusion1 === idx;
    const isSel2 = selectedFusion2 === idx;
    return `
      <div class="fusion-card ${isSel1 || isSel2 ? 'is-selected' : ''}" data-idx="${idx}" style="cursor: pointer; padding: 8px; border-radius: var(--radius-md); background: ${isSel1 ? '#bbf7d0' : isSel2 ? '#fed7aa' : '#ffffff'}; border: 2px solid ${isSel1 ? '#16a34a' : isSel2 ? '#ea580c' : '#e2e8f0'}; display: flex; align-items: center; justify-content: space-between;">
        <div style="font-size: 14px; font-weight: 700;">${fishInfo.emoji} ${fishInfo.name} (${item.size ? item.size.toFixed(1) : '0.0'}cm)</div>
        <div style="font-size: 12px; color: #059669; font-weight: 700;">${item.price.toLocaleString()}G</div>
      </div>
    `;
  }).join('');

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="fusion-modal-scrim">
      <div class="modal-content color-block block-mint" style="max-height: 85vh; overflow-y: auto;">
        <div class="color-block-header">
          <div class="t-eyebrow">BIO-FUSION LAB</div>
          <button id="btn-close-fusion" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #065f46;">🧬 심해 생체 융합 연구소</div>
        <div class="t-subhead">물고기 2마리의 유전자를 결합해 신화 돌연변이 어종을 탄생시킵니다!</div>

        <!-- 융합 슬롯 2개 -->
        <div style="display: flex; gap: 12px; margin: 16px 0; justify-content: center;">
          <div style="flex: 1; padding: 12px; background: #fff; border-radius: var(--radius-md); text-align: center; border: 2px dashed #16a34a;">
            <div style="font-size: 12px; font-weight: 800; color: #16a34a;">[DNA 슬롯 1]</div>
            <div id="fusion-slot-1-text" style="font-size: 14px; font-weight: 700; margin-top: 6px;">
              ${selectedFusion1 !== null ? (getFishMeta(state.bag[selectedFusion1]?.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES)?.name || '선택됨') : '물고기 선택'}
            </div>
            ${selectedFusion1 !== null ? `<div style="font-size: 12px; color: #059669; font-weight: 700;">${(state.bag[selectedFusion1]?.price || 0).toLocaleString()}G</div>` : ''}
          </div>
          <div style="align-self: center; font-size: 20px;">⚡</div>
          <div style="flex: 1; padding: 12px; background: #fff; border-radius: var(--radius-md); text-align: center; border: 2px dashed #ea580c;">
            <div style="font-size: 12px; font-weight: 800; color: #ea580c;">[DNA 슬롯 2]</div>
            <div id="fusion-slot-2-text" style="font-size: 14px; font-weight: 700; margin-top: 6px;">
              ${selectedFusion2 !== null ? (getFishMeta(state.bag[selectedFusion2]?.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES)?.name || '선택됨') : '물고기 선택'}
            </div>
            ${selectedFusion2 !== null ? `<div style="font-size: 12px; color: #ea580c; font-weight: 700;">${(state.bag[selectedFusion2]?.price || 0).toLocaleString()}G</div>` : ''}
          </div>
        </div>

        ${(() => {
          const item1 = selectedFusion1 !== null ? state.bag[selectedFusion1] : null;
          const item2 = selectedFusion2 !== null ? state.bag[selectedFusion2] : null;
          const isReady = item1 && item2;
          const fusionCost = isReady ? getFusionCost(item1, item2) : 0;
          return `
            <div style="text-align: center; margin-bottom: 8px; font-size: 13px; font-weight: 700; color: #047857;">
              필요 연구비: <span style="font-size: 16px; color: #d97706;" class="tabular-nums">${isReady ? fusionCost.toLocaleString() + 'G' : '물고기 2마리 선택 필요'}</span>
            </div>
            <button id="btn-do-fusion" class="btn-primary" style="width: 100%; height: 48px; background: ${isReady ? '#059669' : '#94a3b8'}; font-weight: 800; cursor: ${isReady ? 'pointer' : 'not-allowed'};" ${isReady ? '' : 'disabled'}>
              🧬 유전자 융합 실행 ${isReady ? `(${fusionCost.toLocaleString()}G)` : ''}
            </button>
          `;
        })()}

        <div style="margin-top: 16px;">
          <div style="font-size: 13px; font-weight: 700; color: #047857; margin-bottom: 8px;">가방 속 물고기 목록 (${state.bag.length}마리):</div>
          <div style="display: flex; flex-direction: column; gap: 6px; max-height: 220px; overflow-y: auto;">
            ${bagFish || '<div style="text-align: center; color: #64748b; padding: 20px;">가방에 물고기가 없습니다.</div>'}
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-fusion')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('fusion-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'fusion-modal-scrim') modalRoot.innerHTML = '';
  });

  modalRoot.querySelectorAll('.fusion-card').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = parseInt(card.dataset.idx, 10);
      if (selectedFusion1 === null) {
        selectedFusion1 = idx;
      } else if (selectedFusion2 === null && selectedFusion1 !== idx) {
        selectedFusion2 = idx;
      } else if (selectedFusion1 === idx) {
        selectedFusion1 = null;
      } else if (selectedFusion2 === idx) {
        selectedFusion2 = null;
      } else {
        selectedFusion2 = idx;
      }
      renderFusionContent();
    });
  });

  document.getElementById('btn-do-fusion')?.addEventListener('click', doFusion);
}

function doFusion() {
  if (selectedFusion1 === null || selectedFusion2 === null) {
    showToast('융합할 물고기 2마리를 먼저 선택해주세요.');
    return;
  }

  const fishItem1 = state.bag[selectedFusion1];
  const fishItem2 = state.bag[selectedFusion2];
  if (!fishItem1 || !fishItem2) return;

  const cost = getFusionCost(fishItem1, fishItem2);
  if (state.gold < cost) {
    showToast(`생체 융합 연구비(${cost.toLocaleString()}G)가 부족합니다.`);
    return;
  }

  const name1 = getFishMeta(fishItem1.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES)?.name || '물고기1';
  const name2 = getFishMeta(fishItem2.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES)?.name || '물고기2';

  // 재료 물고기 제거 (뒤 인덱스부터 제거)
  const idx1 = selectedFusion1;
  const idx2 = selectedFusion2;
  const larger = Math.max(idx1, idx2);
  const smaller = Math.min(idx1, idx2);

  state.bag.splice(larger, 1);
  state.bag.splice(smaller, 1);

  state.gold -= cost;

  // 🧬 재료 물고기의 희귀도 등급 확인
  const meta1 = getFishMeta(fishItem1.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || { rarity: 'common' };
  const meta2 = getFishMeta(fishItem2.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || { rarity: 'common' };
  const rankMap = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };
  const maxRank = Math.max(rankMap[meta1.rarity] || 1, rankMap[meta2.rarity] || 1);

  // 🎲 티어별 융합 확률 적용 (낮은 등급 재료라도 0.3% 신화, 0.5% 전설 대박 로또 가능!)
  const rand = Math.random() * 100;
  let targetRarity = 'common';
  let isFail = false;

  if (maxRank === 1) {
    // ⚪ 일반 재료들만 넣었을 때 (초보자 피라미/붕어 등)
    if (rand < 0.3) {
      targetRarity = 'mythic'; // 🌟 0.3% 기적의 초대박 잭팟!
    } else if (rand < 0.8) {
      targetRarity = 'legendary'; // ✨ 0.5% 전설 대성공! (0.3 ~ 0.8 = 0.5%)
    } else if (rand < 4.0) {
      targetRarity = 'epic'; // 3.2%
    } else if (rand < 22.0) {
      targetRarity = 'rare'; // 18.0%
    } else if (rand < 82.0) {
      targetRarity = 'common'; // 60.0%
    } else {
      isFail = true; // 18.0% 융합 불안정 (실패작 슬라임)
    }
  } else if (maxRank === 2) {
    // 🔵 희귀 재료 포함 시
    if (rand < 0.6) {
      targetRarity = 'mythic'; // 0.6%
    } else if (rand < 3.0) {
      targetRarity = 'legendary'; // 2.4%
    } else if (rand < 18.0) {
      targetRarity = 'epic'; // 15.0%
    } else if (rand < 65.0) {
      targetRarity = 'rare'; // 47.0%
    } else if (rand < 93.0) {
      targetRarity = 'common'; // 28.0%
    } else {
      isFail = true; // 7.0%
    }
  } else if (maxRank === 3) {
    // 🟣 영웅 재료 포함 시
    if (rand < 1.5) {
      targetRarity = 'mythic'; // 1.5%
    } else if (rand < 9.5) {
      targetRarity = 'legendary'; // 8.0%
    } else if (rand < 55.0) {
      targetRarity = 'epic'; // 45.5%
    } else if (rand < 90.0) {
      targetRarity = 'rare'; // 35.0%
    } else {
      targetRarity = 'common'; // 10.0%
    }
  } else {
    // 🟡/🔴 전설 및 신화 재료 포함 시 (하이엔드 합성)
    if (rand < 15.0) {
      targetRarity = 'mythic'; // 15.0%
    } else if (rand < 55.0) {
      targetRarity = 'legendary'; // 40.0%
    } else if (rand < 90.0) {
      targetRarity = 'epic'; // 35.0%
    } else {
      targetRarity = 'rare'; // 10.0%
    }
  }

  // 해당 등급의 돌연변이 풀에서 무작위 선택
  let hybrid;
  let finalPrice;

  if (isFail) {
    hybrid = HYBRID_FISH.find((f) => f.id === 'mut_failed_slime') || HYBRID_FISH[0];
    finalPrice = hybrid.basePrice;
  } else {
    const pool = HYBRID_FISH.filter((f) => f.rarity === targetRarity && f.id !== 'mut_failed_slime');
    hybrid = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : HYBRID_FISH[0];

    const baseCombined = fishItem1.price + fishItem2.price;
    if (targetRarity === 'mythic') {
      finalPrice = Math.round(hybrid.basePrice * 1.5 + baseCombined * 1.5);
    } else if (targetRarity === 'legendary') {
      finalPrice = Math.round(hybrid.basePrice * 1.3 + baseCombined * 1.2);
    } else if (targetRarity === 'epic') {
      finalPrice = Math.round(hybrid.basePrice * 1.2 + baseCombined * 0.8);
    } else if (targetRarity === 'rare') {
      finalPrice = Math.round(hybrid.basePrice * 1.1 + baseCombined * 0.5);
    } else {
      finalPrice = Math.round(hybrid.basePrice * 1.0 + baseCombined * 0.3);
    }
  }

  const newBagItem = {
    uid: 'hyb_' + Date.now(),
    fishId: hybrid.id,
    size: 150.0 + Math.random() * 100,
    price: finalPrice,
    isCrown: targetRarity === 'mythic' || targetRarity === 'legendary',
    caughtAt: new Date().toISOString(),
  };

  addFishToBag(newBagItem);

  // 돌연변이 도감 등록
  if (!state.mutationCollection) state.mutationCollection = {};
  state.mutationCollection[hybrid.id] = (state.mutationCollection[hybrid.id] || 0) + 1;

  // 선택 상태 초기화
  selectedFusion1 = null;
  selectedFusion2 = null;

  saveGame();
  updateTopbar();

  // 🧬 화려한 생체 합성 가속 연출 시작 후 결과 팝업 표시
  playFusionAnimationSequence(hybrid, finalPrice, name1, name2, targetRarity);
}

// 🧬 생체 융합 가속 애니메이션 시퀀스 (1.5초)
function playFusionAnimationSequence(hybrid, finalPrice, name1, name2, targetRarity) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) {
    showFusionResultModal(hybrid, finalPrice, name1, name2);
    return;
  }

  try {
    playSound('reel_tick');
  } catch (e) {}

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="fusion-anim-scrim" style="background: rgba(6, 15, 25, 0.95); z-index: 10000; display: flex; justify-content: center; align-items: center; cursor: pointer;">
      <div style="text-align: center; color: #fff; max-width: 320px; padding: 20px;">
        <div class="fusion-anim-dna" style="font-size: 64px; margin-bottom: 16px;">
          🧬
        </div>
        <div class="fusion-anim-energy" style="font-size: 20px; font-weight: 800; color: #34d399; letter-spacing: 1px;">
          GENETIC SYNTHESIS...
        </div>
        <div style="font-size: 13px; color: #94a3b8; margin-top: 8px;">
          [${name1}] × [${name2}]<br>염색체 재조합 및 세포 가속 중...
        </div>
        <div style="width: 100%; height: 6px; background: rgba(255,255,255,0.1); border-radius: 999px; margin-top: 18px; overflow: hidden; position: relative;">
          <div style="width: 100%; height: 100%; background: linear-gradient(90deg, #10b981, #06b6d4, #a855f7); animation: bounce 0.6s infinite alternate;"></div>
        </div>
        <div style="margin-top: 14px; font-size: 11px; color: #64748b;">(클릭하여 즉시 건너뛰기)</div>
      </div>
    </div>
  `;

  let finished = false;
  const finishAnim = () => {
    if (finished) return;
    finished = true;
    try {
      if (targetRarity === 'mythic' || targetRarity === 'legendary') {
        playSound('legendary');
      } else {
        playSound('catch');
      }
    } catch (e) {}
    showFusionResultModal(hybrid, finalPrice, name1, name2);
  };

  // 클릭 시 스킵 가능하도록 안전장치
  document.getElementById('fusion-anim-scrim')?.addEventListener('click', finishAnim);

  setTimeout(finishAnim, 1200);
}

// 🧬 생체 융합 결과 전용 팝업창
function showFusionResultModal(hybrid, finalPrice, parent1, parent2) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const rarityMeta = RARITIES[hybrid.rarity] || RARITIES.common;
  const isFailed = hybrid.id === 'mut_failed_slime';
  const isMythic = hybrid.rarity === 'mythic';
  const isLegendary = hybrid.rarity === 'legendary';
  const isEpic = hybrid.rarity === 'epic';

  const modalBorderClass = isMythic
    ? 'fusion-modal-mythic'
    : isLegendary
    ? 'fusion-modal-legendary'
    : '';

  const rarityBadgeText = isFailed
    ? '🧪 유전자 융합 불안정 (실패작)'
    : isMythic
    ? '🌟 0.3% 기적의 초월 신화 키메라 (황금 왕관)'
    : isLegendary
    ? '👑 0.5% 기적의 전설 돌연변이 (황금 왕관)'
    : isEpic
    ? '💎 영웅 돌연변이'
    : hybrid.rarity === 'rare'
    ? '✨ 희귀 돌연변이'
    : '🧬 일반 돌연변이';

  const titleText = isFailed
    ? '⚠️ 세포 붕괴! 실패작 슬라임 생성'
    : isMythic
    ? '🌌 [0.3% 로또 잭팟] 신화 키메라 탄생!! 🌌'
    : isLegendary
    ? '✨ [0.5% 로또 대박] 전설 돌연변이 합성 성공! ✨'
    : '🧬 생체 융합 완료!';

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="fusion-result-scrim">
      <div class="modal-content color-block ${isMythic ? 'block-navy' : 'block-mint'} ${modalBorderClass}" style="max-height: 85vh; text-align: center; padding: 24px 18px; border: 2.5px solid ${isMythic ? '#a855f7' : isLegendary ? '#f59e0b' : '#10b981'}; box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);">
        <div class="t-eyebrow" style="color: ${isMythic ? '#c084fc' : '#047857'}; letter-spacing: 1px;">GENETIC SYNTHESIS COMPLETE</div>
        <div class="t-headline" style="color: ${isMythic ? '#fbbf24' : '#065f46'}; font-size: 22px; margin-top: 4px;">
          ${titleText}
        </div>

        <div style="font-size: 13px; color: ${isMythic ? '#94a3b8' : '#047857'}; margin-top: 6px;">
          [${parent1}] + [${parent2}] 의 유전자가 융합되었습니다!
        </div>

        <div style="margin: 18px 0; padding: 20px; background: ${isMythic ? '#0f172a' : '#ffffff'}; border-radius: var(--radius-lg); border: 2px solid ${isMythic ? '#7c3aed' : isLegendary ? '#fbbf24' : '#a7f3d0'};">
          <div style="display: flex; justify-content: center; align-items: center; filter: drop-shadow(0 6px 16px rgba(0,0,0,0.3)); animation: bounce 1s infinite alternate;">
            ${getFishSvg(hybrid.id, 96)}
          </div>
          <div style="font-size: 20px; font-weight: 900; margin-top: 10px; color: ${isMythic ? '#ffffff' : '#065f46'};">
            ${hybrid.name}
          </div>
          <div style="display: inline-block; margin-top: 6px; padding: 4px 14px; background: ${isMythic ? 'rgba(168, 85, 247, 0.2)' : '#ecfdf5'}; border-radius: var(--radius-pill); border: 1px solid ${isMythic ? '#a855f7' : '#10b981'};">
            <span style="font-size: 12px; font-weight: 800; color: ${isMythic ? '#e9d5ff' : '#059669'};">${rarityBadgeText}</span>
          </div>
          <div style="font-size: 13px; color: ${isMythic ? '#cbd5e1' : '#64748b'}; margin-top: 10px; line-height: 1.4;">
            ${hybrid.desc}
          </div>
          <div style="font-size: 24px; font-weight: 900; color: ${isMythic ? '#38bdf8' : isLegendary ? '#f59e0b' : '#059669'}; margin-top: 14px;" class="tabular-nums">
            가치: +${finalPrice.toLocaleString()}G
          </div>
        </div>

        <div style="display: flex; gap: 8px;">
          <button id="btn-fusion-again" class="btn-primary" style="flex: 1; height: 48px; background: ${isMythic ? '#7c3aed' : '#059669'}; font-weight: 800;">
            한 번 더 융합하기
          </button>
          <button id="btn-close-fusion-result" class="btn-secondary" style="flex: 1; height: 48px; font-weight: 700;">
            가방에 보관
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-fusion-result')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('fusion-result-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'fusion-result-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-fusion-again')?.addEventListener('click', () => {
    showBioFusionModal();
  });
}

// ========================================================
// 3. 🏗️ 침몰선 보물 인양 크레인 시스템
// ========================================================

const SALVAGE_TIERS = [
  { cost: 10000, mult: 0.2, label: '1만G' },
  { cost: 50000, mult: 1, label: '5만G' },
  { cost: 500000, mult: 10, label: '50만G' },
  { cost: 5000000, mult: 100, label: '500만G' },
  { cost: 50000000, mult: 1000, label: '5,000만G' },
];

const SALVAGE_WEIGHTS = [44, 28, 16, 7, 4, 1];

function pickWeightedSalvageItem() {
  const total = SALVAGE_WEIGHTS.reduce((a, b) => a + b, 0);
  let roll = Math.random() * total;
  for (let i = 0; i < SALVAGE_ITEMS.length; i++) {
    roll -= (SALVAGE_WEIGHTS[i] || 1);
    if (roll <= 0) return SALVAGE_ITEMS[i];
  }
  return SALVAGE_ITEMS[0];
}

export function showSalvageCraneModal(initialCost = 50000) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  let selectedTier = SALVAGE_TIERS.find((t) => t.cost === initialCost) || SALVAGE_TIERS[1];

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="salvage-modal-scrim">
      <div class="modal-content color-block block-coral" style="max-height: 85vh; overflow-y: auto;">
        <div class="color-block-header">
          <div class="t-eyebrow">DEEP-SEA SALVAGE</div>
          <button id="btn-close-salvage" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #9a3412;">🏗️ 침몰선 보물 인양 크레인</div>
        <div class="t-subhead">투자 금액에 따라 인양되는 유물의 감정 가치가 비례하여 상승합니다!</div>

        <div style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; margin: 12px 0 4px;">
          ${SALVAGE_TIERS.map((t) => `
            <button class="btn-secondary salvage-tier-btn" data-cost="${t.cost}" style="height: 30px; padding: 0 9px; font-size: 11px; font-weight: 800; ${t.cost === selectedTier.cost ? 'background: #ea580c; color: #fff; border-color: #ea580c;' : ''}">
              ${t.label}
            </button>
          `).join('')}
        </div>

        <div style="background: #ffffff; padding: 16px; border-radius: var(--radius-md); margin: 10px 0 14px; border: 2px solid #fdba74; text-align: center;">
          <div style="font-size: 48px; animation: bounce 1s infinite alternate;">⚓</div>
          <div style="font-size: 15px; font-weight: 800; color: #c2410c; margin-top: 8px;">심해 1,000m 바닥 탐사 준비 완료</div>
          <div id="salvage-cost-desc" style="font-size: 12px; color: #78716c; margin-top: 4px;"></div>
        </div>

        <button id="btn-start-salvage" class="btn-primary" style="width: 100%; height: 52px; background: #ea580c; font-size: 16px; font-weight: 800;">
          🏗️ 와이어 투하 & 인양 시작 (${selectedTier.label})
        </button>

        <div id="salvage-loot-list" style="margin-top: 16px; font-size: 12px; color: #78716c;"></div>
      </div>
    </div>
  `;

  const renderSalvageTierInfo = () => {
    const minVal = Math.round(SALVAGE_ITEMS[0].price * selectedTier.mult);
    const maxVal = Math.round(SALVAGE_ITEMS[SALVAGE_ITEMS.length - 1].price * selectedTier.mult);
    const descEl = document.getElementById('salvage-cost-desc');
    if (descEl) {
      descEl.textContent = `인양 1회 비용: ${formatGold(selectedTier.cost)}G (예상 가치: ${formatGold(minVal)}G ~ 최대 ${formatGold(maxVal)}G)`;
    }
    const startBtn = document.getElementById('btn-start-salvage');
    if (startBtn && !startBtn.disabled) {
      startBtn.textContent = `🏗️ 와이어 투하 & 인양 시작 (${formatGold(selectedTier.cost)}G)`;
    }
    const lootList = document.getElementById('salvage-loot-list');
    if (lootList) {
      lootList.innerHTML = `
        <div style="font-weight: 700; color: #9a3412; margin-bottom: 4px;">출현 가능 유물 목록 (배율 ${selectedTier.mult}배):</div>
        ${SALVAGE_ITEMS.map((item, idx) => `<div>• ${item.name} (${formatGold(Math.round(item.price * selectedTier.mult))}G, ${SALVAGE_WEIGHTS[idx]}%)</div>`).join('')}
      `;
    }
  };
  renderSalvageTierInfo();

  modalRoot.querySelectorAll('.salvage-tier-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = Number(btn.dataset.cost);
      selectedTier = SALVAGE_TIERS.find((t) => t.cost === c) || SALVAGE_TIERS[1];
      modalRoot.querySelectorAll('.salvage-tier-btn').forEach((b) => {
        const active = Number(b.dataset.cost) === selectedTier.cost;
        b.style.background = active ? '#ea580c' : '';
        b.style.color = active ? '#fff' : '';
        b.style.borderColor = active ? '#ea580c' : '';
      });
      renderSalvageTierInfo();
    });
  });

  document.getElementById('btn-close-salvage')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('salvage-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'salvage-modal-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-start-salvage')?.addEventListener('click', () => {
    if (state.gold < selectedTier.cost) {
      showToast(`인양 작업비(${formatGold(selectedTier.cost)}G)가 부족합니다.`);
      return;
    }

    state.gold -= selectedTier.cost;
    saveGame();
    updateTopbar();

    const startBtn = document.getElementById('btn-start-salvage');
    if (startBtn) {
      startBtn.disabled = true;
      startBtn.textContent = '⏳ 심해 와이어 인양 중...';
    }

    playSound('cast');
    showToast('⚓ 초고강도 와이어가 심해 1,000m 바닥으로 내려갑니다...');

    const activeTier = selectedTier;
    setTimeout(() => {
      const pickedItem = pickWeightedSalvageItem();
      const scaledPrice = Math.round(pickedItem.price * activeTier.mult);
      addGold(scaledPrice);
      playSound('legendary');

      showSalvageResultModal(pickedItem, scaledPrice, activeTier);
    }, 1200);
  });
}

function showSalvageResultModal(item, scaledPrice, tier) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const isJackpot = scaledPrice >= tier.cost * 3;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="salvage-result-scrim">
      <div class="modal-content color-block ${isJackpot ? 'block-navy' : 'block-cream'}" style="max-height: 85vh; text-align: center; padding: 24px 16px;">
        <div class="t-eyebrow" style="${isJackpot ? 'color: #38bdf8;' : ''}">SALVAGE SUCCESS</div>
        <div class="t-headline" style="${isJackpot ? 'color: #fbbf24;' : 'color: #9a3412;'}">
          ${isJackpot ? '✨ 대박 유물 건져올림!! ✨' : '🏗️ 침몰선 보물 인양 완료!'}
        </div>

        <div style="margin: 20px 0; padding: 20px; background: ${isJackpot ? '#0f172a' : '#ffffff'}; border-radius: var(--radius-lg); border: 2px solid ${isJackpot ? '#f59e0b' : '#fed7aa'}; box-shadow: 0 4px 15px rgba(0,0,0,0.1);">
          <div style="font-size: 60px; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.3)); animation: bounce 1s infinite alternate;">
            ${item.id.includes('anchor') ? '⚓' : item.id.includes('goblet') ? '🏆' : item.id.includes('crown') ? '👑' : item.id.includes('artifact') ? '🛸' : item.id.includes('tablet') ? '📜' : '🪙'}
          </div>
          <div style="font-size: 20px; font-weight: 900; margin-top: 12px; color: ${isJackpot ? '#ffffff' : '#1e293b'};">
            ${item.name}
          </div>
          <div style="font-size: 13px; color: ${isJackpot ? '#94a3b8' : '#64748b'}; margin-top: 6px;">
            ${item.desc}
          </div>
          <div style="font-size: 24px; font-weight: 900; color: #f59e0b; margin-top: 14px;" class="tabular-nums">
            +${formatGold(scaledPrice)}G 획득!
          </div>
        </div>

        <div style="display: flex; gap: 8px;">
          <button id="btn-salvage-again" class="btn-primary" style="flex: 1; height: 48px; background: #ea580c; font-weight: 800;">
            한 번 더 (${formatGold(tier.cost)}G)
          </button>
          <button id="btn-close-salvage-result" class="btn-secondary" style="flex: 1; height: 48px; font-weight: 700;">
            확인
          </button>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-salvage-result')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('salvage-result-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'salvage-result-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-salvage-again')?.addEventListener('click', () => {
    showSalvageCraneModal(tier.cost);
    setTimeout(() => {
      document.getElementById('btn-start-salvage')?.click();
    }, 100);
  });
}

// ========================================================
// 4. 🚢 먼바다 원정 탐험대 시스템 (Expedition Fleet)
// ========================================================

export function showExpeditionModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const currentBoat = BOATS[state.equippedBoat] || BOATS.wood_raft;
  const exp = state.expeditionData;
  const now = Date.now();

  let activeCourse = null;
  let remainingSec = 0;
  let isReadyToClaim = false;

  if (exp && exp.isActive) {
    activeCourse = EXPEDITION_COURSES.find((c) => c.id === exp.courseId) || EXPEDITION_COURSES[0];
    const elapsed = Math.floor((now - exp.startedAt) / 1000);
    remainingSec = Math.max(0, exp.durationSec - elapsed);
    if (remainingSec <= 0) {
      isReadyToClaim = true;
    }
  }

  // 배에 따른 보너스 계산 (BOATS 실제 ID 기준, 최대 +50% 상한)
  const EXPEDITION_BOAT_BONUS = {
    wood_raft: 0,
    fishing_boat: 5,
    speed_boat: 10,
    luxury_yacht: 18,
    hover_craft: 26,
    hyperion_mothership: 34,
    dimension_ark: 42,
    quantum_mothership: 50,
  };
  const boatSpeedBonus = EXPEDITION_BOAT_BONUS[state.equippedBoat] || 0;
  let expMult = 1;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="expedition-modal-scrim">
      <div class="modal-content color-block block-mint" style="max-height: 85vh; overflow-y: auto; max-width: 420px; padding: 22px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">EXPEDITION FLEET</div>
          <button id="btn-close-expedition" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #065f46;">🚢 먼바다 어선 원정 탐험대</div>
        <div class="t-subhead">보유 어선에 선원을 태워 먼바다 외해로 출항시켜 황금과 진귀한 물고기를 수집합니다!</div>

        <!-- 출항 어선 정보 카드 -->
        <div style="background: #ffffff; border-radius: var(--radius-md); padding: 12px; margin: 14px 0 10px; border: 1.5px solid #a7f3d0; display: flex; align-items: center; justify-content: space-between;">
          <div style="display: flex; align-items: center; gap: 8px;">
            <div style="font-size: 28px;">${currentBoat.emoji}</div>
            <div>
              <div style="font-weight: 800; font-size: 13px; color: #065f46;">원정 어선: ${currentBoat.name}</div>
              <div style="font-size: 11px; color: #059669; font-weight: 700;">어선 보너스: 보상 골드 +${boatSpeedBonus}%</div>
            </div>
          </div>
        </div>

        ${
          exp && exp.isActive
            ? `
            <!-- 진행 중인 원정 배너 -->
            <div style="background: #ffffff; border-radius: var(--radius-md); padding: 16px; margin: 12px 0; border: 2px solid ${isReadyToClaim ? '#10b981' : '#38bdf8'}; text-align: center;">
              <div style="font-size: 36px; animation: bounce 1.5s infinite alternate;">${activeCourse.emoji}</div>
              <div style="font-weight: 800; font-size: 15px; color: #1e293b; margin-top: 6px;">[${activeCourse.name}] 항해 중</div>
              
              <div style="margin: 12px 0;">
                ${
                  isReadyToClaim
                    ? `<div style="font-size: 16px; font-weight: 900; color: #059669;">✨ 원정 복귀 완료! 보상이 준비되었습니다!</div>`
                    : `
                      <div style="font-size: 12px; color: #64748b;">복귀까지 남은 시간</div>
                      <div id="expedition-timer-text" style="font-size: 26px; font-weight: 900; color: #0284c7; margin-top: 2px;" class="tabular-nums">
                        ${formatTimeMinutes(remainingSec)}
                      </div>
                    `
                }
              </div>

              ${
                isReadyToClaim
                  ? `<button id="btn-claim-expedition" class="btn-primary" style="width: 100%; height: 48px; background: #059669; font-weight: 800; font-size: 15px;">🎁 탐험 보상 수령하기</button>`
                  : `
                    <div style="display: flex; gap: 8px;">
                      <button id="btn-rush-expedition" class="btn-primary" style="flex: 1; height: 42px; background: #0284c7; font-size: 13px; font-weight: 700;">⚡ 빠른 귀환 (${formatGold(Math.round(activeCourse.cost * (exp.mult || 1) * 1.5))}G)</button>
                      <button id="btn-cancel-expedition" class="btn-secondary" style="flex: 1; height: 42px; font-size: 13px;">원정 철수</button>
                    </div>
                  `
              }
            </div>
          `
            : `
            <!-- 원정 코스 선택 리스트 -->
            <div style="display: flex; justify-content: space-between; align-items: center; margin: 14px 0 8px;">
              <div style="font-size: 13px; font-weight: 800; color: #065f46;">📍 탐사 항로 선택:</div>
              <div style="display: flex; gap: 4px;">
                ${[1, 5, 20].map((m) => `
                  <button class="btn-secondary exp-mult-btn" data-mult="${m}" style="height: 26px; padding: 0 8px; font-size: 11px; font-weight: 800; ${m === expMult ? 'background: #059669; color: #fff; border-color: #059669;' : ''}">
                    ${m}배 투자
                  </button>
                `).join('')}
              </div>
            </div>
            <div id="exp-course-list" style="display: flex; flex-direction: column; gap: 10px;">
            </div>
          `
        }
      </div>
    </div>
  `;

  const renderExpeditionCourses = () => {
    const listEl = document.getElementById('exp-course-list');
    if (!listEl) return;
    listEl.innerHTML = EXPEDITION_COURSES.map((course) => `
      <div style="background: #ffffff; padding: 12px; border-radius: var(--radius-md); border: 1.5px solid #cbd5e1; display: flex; flex-direction: column; gap: 6px;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div style="font-weight: 800; font-size: 14px; color: #1e293b;">${course.emoji} ${course.name}</div>
          <div style="font-size: 12px; font-weight: 700; color: #0284c7;">소요: ${Math.round(course.durationSec / 60)}분</div>
        </div>
        <div style="font-size: 11px; color: #64748b; line-height: 1.4;">${course.desc}</div>
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 4px; padding-top: 6px; border-top: 1px dashed #e2e8f0;">
          <div style="font-size: 12px; color: #d97706; font-weight: 700;">예상: +${formatGold(course.minGold * expMult)} ~ ${formatGold(course.maxGold * expMult)}G</div>
          <button class="btn-primary btn-start-course" data-course-id="${course.id}" style="height: 34px; padding: 0 12px; font-size: 12px; background: #059669;">출항 (${formatGold(course.cost * expMult)}G)</button>
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('.btn-start-course').forEach((btn) => {
      btn.addEventListener('click', () => {
        startExpeditionCourse(btn.dataset.courseId, expMult);
      });
    });
  };
  renderExpeditionCourses();

  modalRoot.querySelectorAll('.exp-mult-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      expMult = Number(btn.dataset.mult) || 1;
      modalRoot.querySelectorAll('.exp-mult-btn').forEach((b) => {
        const active = Number(b.dataset.mult) === expMult;
        b.style.background = active ? '#059669' : '';
        b.style.color = active ? '#fff' : '';
        b.style.borderColor = active ? '#059669' : '';
      });
      renderExpeditionCourses();
    });
  });

  document.getElementById('btn-close-expedition')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('expedition-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'expedition-modal-scrim') modalRoot.innerHTML = '';
  });

  // 보상 수령 버튼
  document.getElementById('btn-claim-expedition')?.addEventListener('click', () => {
    claimExpeditionRewards();
  });

  // 빠른 귀환 버튼 (원정 비용의 150% 과금으로 즉시 완료 돈 복사 차단)
  document.getElementById('btn-rush-expedition')?.addEventListener('click', () => {
    const rushCourse = EXPEDITION_COURSES.find((c) => c.id === state.expeditionData?.courseId) || EXPEDITION_COURSES[0];
    const rushCost = Math.round(rushCourse.cost * (state.expeditionData?.mult || 1) * 1.5);
    if (state.gold < rushCost) {
      showToast(`빠른 귀환 연료비(${formatGold(rushCost)}G)가 부족합니다.`);
      return;
    }
    state.gold -= rushCost;
    if (state.expeditionData) {
      state.expeditionData.startedAt = Date.now() - state.expeditionData.durationSec * 1000 - 1000;
    }
    saveGame();
    updateTopbar();
    showExpeditionModal();
  });

  // 취소 버튼
  document.getElementById('btn-cancel-expedition')?.addEventListener('click', () => {
    state.expeditionData = null;
    saveGame();
    showToast('원정을 취소하고 어선이 귀항했습니다.');
    showExpeditionModal();
  });
}

function startExpeditionCourse(courseId, mult = 1) {
  const course = EXPEDITION_COURSES.find((c) => c.id === courseId);
  if (!course) return;

  const totalCost = course.cost * mult;
  if (state.gold < totalCost) {
    showToast(`출항 준비금(${formatGold(totalCost)}G)이 부족합니다.`);
    return;
  }

  state.gold -= totalCost;
  state.expeditionData = {
    courseId: course.id,
    mult,
    startedAt: Date.now(),
    durationSec: course.durationSec,
    isActive: true,
  };

  saveGame();
  updateTopbar();
  playSound('cast');
  showToast(`🚢 [${course.name}] 어선이 힘차게 뱃고동을 울리며 출항했습니다!`);
  showExpeditionModal();
}

function claimExpeditionRewards() {
  const exp = state.expeditionData;
  if (!exp) return;

  const course = EXPEDITION_COURSES.find((c) => c.id === exp.courseId) || EXPEDITION_COURSES[0];
  const EXPEDITION_BOAT_BONUS = {
    wood_raft: 0,
    fishing_boat: 5,
    speed_boat: 10,
    luxury_yacht: 18,
    hover_craft: 26,
    hyperion_mothership: 34,
    dimension_ark: 42,
    quantum_mothership: 50,
  };
  const boatBonusPct = EXPEDITION_BOAT_BONUS[state.equippedBoat] || 0;
  const mult = exp.mult || 1;

  const baseGold = randomRange(course.minGold, course.maxGold) * mult;
  const rewardGold = Math.round(baseGold * (1 + boatBonusPct / 100));

  addGold(rewardGold);

  // 랜덤 물고기 1마리 획득 (원정 코스에 따라 희귀/영웅/전설)
  const pool = course.id === 'exp_cosmic'
    ? FISH.filter((f) => f.rarity === 'legendary' || f.rarity === 'mythic')
    : course.id === 'exp_trench'
    ? FISH.filter((f) => f.rarity === 'epic' || f.rarity === 'rare')
    : FISH.filter((f) => f.rarity === 'rare' || f.rarity === 'common');

  const pickedFish = pool.length > 0 ? randomChoice(pool) : FISH[0];
  const bagItem = {
    uid: 'exp_' + Date.now(),
    fishId: pickedFish.id,
    size: randomRange(pickedFish.minSize, pickedFish.maxSize),
    price: pickedFish.basePrice,
    isCrown: false,
    caughtAt: new Date().toISOString(),
  };

  addFishToBag(bagItem);

  state.expeditionData = null;
  saveGame();
  updateTopbar();
  playSound('legendary');

  showExpeditionRewardModal(course, rewardGold, pickedFish);
}

function showExpeditionRewardModal(course, rewardGold, fish) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="exp-reward-scrim">
      <div class="modal-content color-block block-mint" style="max-height: 85vh; text-align: center; padding: 24px 16px;">
        <div class="t-eyebrow">EXPEDITION SUCCESS</div>
        <div class="t-headline" style="color: #065f46;">🚢 원정대 무사 귀환!</div>
        <div class="t-subhead">[${course.name}]에서 만선으로 복귀했습니다!</div>

        <div style="background: #ffffff; border-radius: var(--radius-lg); padding: 18px; margin: 16px 0; border: 2px solid #a7f3d0;">
          <div style="font-size: 52px; animation: bounce 1s infinite alternate;">${fish.emoji}</div>
          <div style="font-size: 18px; font-weight: 800; color: #1e293b; margin-top: 8px;">${fish.name}</div>
          <div style="font-size: 12px; color: #059669; font-weight: 700; margin-top: 4px;">가방에 안전하게 보관되었습니다!</div>
          <div style="font-size: 24px; font-weight: 900; color: #d97706; margin-top: 14px;" class="tabular-nums">
            +${formatGold(rewardGold)}G 획득!
          </div>
        </div>

        <button id="btn-close-exp-reward" class="btn-primary" style="width: 100%; height: 48px; background: #059669; font-weight: 800;">
          보상 수령 완료
        </button>
      </div>
    </div>
  `;

  document.getElementById('btn-close-exp-reward')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('exp-reward-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'exp-reward-scrim') modalRoot.innerHTML = '';
  });
}

function formatTimeMinutes(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
}

// ========================================================
// 5. ⚔️ 실시간 제한시간 대어 토너먼트 리그 (Fishing Tournament)
// ========================================================

export function showTournamentModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const t = state.tournamentData;
  const now = Date.now();
  let remainingSec = 0;
  let isEnded = false;

  if (t && t.isActive) {
    const elapsed = Math.floor((now - t.startedAt) / 1000);
    remainingSec = Math.max(0, t.durationSec - elapsed);
    if (remainingSec <= 0) {
      isEnded = true;
    }
  }

  // 랭킹 리스트 정렬 (플레이어 + NPC)
  let leaderboard = [];
  if (t && t.isActive) {
    const elapsed = Math.floor((now - t.startedAt) / 1000);
    leaderboard.push({
      name: '나 (플레이어)',
      emoji: '🎣',
      isPlayer: true,
      record: t.playerRecord || 0,
      fishName: t.playerFishName || '기록 없음',
    });

    (t.npcList || TOURNAMENT_NPCS).forEach((npc) => {
      // 시간에 따라 NPC 기록 조금씩 성장
      const extra = Math.min(npc.growth * 30, (elapsed / 6) * npc.growth);
      const currentScore = Math.round((npc.baseSize + extra) * 10) / 10;
      leaderboard.push({
        name: npc.name,
        emoji: npc.emoji,
        isPlayer: false,
        record: currentScore,
        fishName: '대어 낚음',
      });
    });

    leaderboard.sort((a, b) => b.record - a.record);
  }

  const playerRank = leaderboard.findIndex((item) => item.isPlayer) + 1;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="tournament-modal-scrim">
      <div class="modal-content color-block block-coral" style="max-height: 85vh; overflow-y: auto; max-width: 420px; padding: 22px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">TOURNAMENT LEAGUE</div>
          <button id="btn-close-tournament" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #9a3412;">⚔️ 실시간 대어 토너먼트 리그</div>
        <div class="t-subhead">제한 시간 3분 동안 최고의 대어를 낚아 명인들과 순위를 겨룹니다!</div>

        ${
          t && t.isActive
            ? `
            <!-- 진행 중 상태 -->
            <div style="background: #ffffff; border-radius: var(--radius-md); padding: 14px; margin: 14px 0 10px; border: 2px solid ${isEnded ? '#ea580c' : '#fdba74'}; text-align: center;">
              <div style="font-size: 12px; color: #78716c;">대회 종료까지 남은 시간</div>
              <div style="font-size: 32px; font-weight: 900; color: #ea580c; margin-top: 2px;" class="tabular-nums">
                ${isEnded ? '⏰ 대회 종료!' : formatTimeMinutes(remainingSec)}
              </div>
              <div style="font-size: 13px; font-weight: 800; color: #1e293b; margin-top: 6px;">
                내 최고 기록: <span style="color: #0284c7; font-size: 16px;">${t.playerRecord ? t.playerRecord.toFixed(1) + 'cm (' + t.playerFishName + ')' : '아직 물고기를 낚지 못함'}</span>
              </div>
              <div style="font-size: 14px; font-weight: 800; color: #d97706; margin-top: 4px;">
                현재 순위: <strong style="font-size: 18px;">${playerRank > 0 ? playerRank + '위' : '-'}</strong> / 6명
              </div>
            </div>

            <!-- 실시간 순위표 리더보드 -->
            <div style="font-size: 13px; font-weight: 800; color: #9a3412; margin: 10px 0 6px;">🏆 실시간 리더보드 (1~6위):</div>
            <div style="display: flex; flex-direction: column; gap: 6px; margin-bottom: 16px;">
              ${leaderboard.map((item, idx) => `
                <div style="padding: 8px 12px; border-radius: var(--radius-md); background: ${item.isPlayer ? '#fef3c7' : '#ffffff'}; border: 1.5px solid ${item.isPlayer ? '#f59e0b' : '#e2e8f0'}; display: flex; justify-content: space-between; align-items: center;">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <div style="font-weight: 900; font-size: 14px; width: 22px; color: ${idx === 0 ? '#d97706' : idx === 1 ? '#64748b' : idx === 2 ? '#b45309' : '#94a3b8'};">
                      ${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : (idx + 1) + '.'}
                    </div>
                    <div style="font-size: 18px;">${item.emoji}</div>
                    <div style="font-weight: 800; font-size: 13px; color: ${item.isPlayer ? '#b45309' : '#1e293b'};">
                      ${item.name}
                    </div>
                  </div>
                  <div style="font-size: 14px; font-weight: 900; color: ${idx === 0 ? '#d97706' : '#0284c7'};" class="tabular-nums">
                    ${item.record > 0 ? item.record.toFixed(1) + 'cm' : '-'}
                  </div>
                </div>
              `).join('')}
            </div>

            ${
              isEnded
                ? `<button id="btn-claim-tournament" class="btn-primary" style="width: 100%; height: 48px; background: #ea580c; font-weight: 800; font-size: 15px;">🏆 최종 순위 확정 & 상금 수령</button>`
                : `<button id="btn-go-fish-tournament" class="btn-primary" style="width: 100%; height: 48px; background: #ea580c; font-weight: 800; font-size: 15px;">🎣 낚시터로 가서 대어 낚기!</button>`
            }
          `
            : `
            <!-- 대회 출전 안내 -->
            <div style="background: #ffffff; border-radius: var(--radius-md); padding: 16px; margin: 14px 0; border: 2px solid #fdba74; text-align: center;">
              <div style="font-size: 48px; animation: bounce 1s infinite alternate;">🏆</div>
              <div style="font-size: 16px; font-weight: 900; color: #c2410c; margin-top: 8px;">물결 낚시터 명인 챔피언십</div>
              <div style="font-size: 12px; color: #78716c; margin-top: 4px;">참가비(리그)에 비례해 우승 상금이 결정됩니다!</div>

              <div style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; margin-top: 12px;">
                ${[
                  { fee: 5000, label: '일반 (5천G)' },
                  { fee: 50000, label: '프로 (5만G)' },
                  { fee: 500000, label: '마스터 (50만G)' },
                  { fee: 5000000, label: '레전드 (500만G)' },
                ].map((tier, i) => `
                  <button class="btn-secondary tour-tier-btn" data-fee="${tier.fee}" style="height: 28px; padding: 0 8px; font-size: 11px; font-weight: 800; ${i === 0 ? 'background: #ea580c; color: #fff; border-color: #ea580c;' : ''}">
                    ${tier.label}
                  </button>
                `).join('')}
              </div>

              <div id="tour-prize-preview" style="background: #fff7ed; padding: 12px; border-radius: var(--radius-md); margin-top: 12px; border: 1px solid #ffedd5; text-align: left; font-size: 12px; line-height: 1.6;">
              </div>
            </div>

            <button id="btn-start-tournament" data-fee="5000" class="btn-primary" style="width: 100%; height: 50px; background: #ea580c; font-size: 16px; font-weight: 800;">
              ⚔️ 토너먼트 리그 출전하기 (5,000G)
            </button>
          `
        }
      </div>
    </div>
  `;

  document.getElementById('btn-close-tournament')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('tournament-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'tournament-modal-scrim') modalRoot.innerHTML = '';
  });

  const renderTourPrizePreview = (fee) => {
    const previewEl = document.getElementById('tour-prize-preview');
    const startBtn = document.getElementById('btn-start-tournament');
    if (previewEl) {
      previewEl.innerHTML = `
        <div style="font-weight: 800; color: #9a3412; margin-bottom: 4px;">🏆 순위별 상금 안내 (참가비 ${formatGold(fee)}G):</div>
        <div>🥇 1위 (15배): <strong style="color: #d97706;">${formatGold(fee * 15)}G</strong></div>
        <div>🥈 2위 (6배): <strong style="color: #64748b;">${formatGold(fee * 6)}G</strong></div>
        <div>🥉 3위 (2.5배): <strong style="color: #b45309;">${formatGold(Math.round(fee * 2.5))}G</strong></div>
        <div>4~6위 참가상 (30%): <strong>${formatGold(Math.round(fee * 0.3))}G</strong></div>
      `;
    }
    if (startBtn) {
      startBtn.dataset.fee = String(fee);
      startBtn.textContent = `⚔️ 토너먼트 리그 출전하기 (${formatGold(fee)}G)`;
    }
  };
  renderTourPrizePreview(5000);

  modalRoot.querySelectorAll('.tour-tier-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const fee = Number(btn.dataset.fee) || 5000;
      modalRoot.querySelectorAll('.tour-tier-btn').forEach((b) => {
        const active = Number(b.dataset.fee) === fee;
        b.style.background = active ? '#ea580c' : '';
        b.style.color = active ? '#fff' : '';
        b.style.borderColor = active ? '#ea580c' : '';
      });
      renderTourPrizePreview(fee);
    });
  });

  // 대회 시작 버튼
  document.getElementById('btn-start-tournament')?.addEventListener('click', (e) => {
    const fee = Number(e.currentTarget.dataset.fee) || 5000;
    startTournament(fee);
  });

  // 낚시터 가기
  document.getElementById('btn-go-fish-tournament')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    switchTab('fishing');
  });

  // 최종 상금 수령
  document.getElementById('btn-claim-tournament')?.addEventListener('click', () => {
    finishTournament(playerRank, leaderboard);
  });
}

function startTournament(entryFee = 5000) {
  if (state.gold < entryFee) {
    showToast(`토너먼트 참가비(${formatGold(entryFee)}G)가 부족합니다.`);
    return;
  }

  const regionIdx = Math.max(0, (state.unlockedRegions?.length || 1) - 1);
  const npcScale = Math.min(1.5, 0.22 + regionIdx * 0.12);

  state.gold -= entryFee;
  state.tournamentData = {
    isActive: true,
    entryFee,
    startedAt: Date.now(),
    durationSec: 180, // 3분
    playerRecord: 0,
    playerFishName: '기록 없음',
    npcList: TOURNAMENT_NPCS.map((npc) => ({
      ...npc,
      baseSize: Math.max(15, (npc.baseSize + Math.random() * 20 - 10) * npcScale),
      growth: npc.growth * npcScale,
    })),
  };

  saveGame();
  updateTopbar();
  playSound('bite');
  showToast('⚔️ 토너먼트 리그가 시작되었습니다! 3분 동안 대어를 낚으세요!');
  showTournamentModal();
}

export function checkTournamentCatch(fishItem) {
  if (!state.tournamentData || !state.tournamentData.isActive) return;

  const now = Date.now();
  const elapsed = Math.floor((now - state.tournamentData.startedAt) / 1000);
  if (elapsed >= state.tournamentData.durationSec) {
    return; // 대회 종료됨
  }

  const fishSize = fishItem.size || 0;
  if (fishSize > (state.tournamentData.playerRecord || 0)) {
    state.tournamentData.playerRecord = fishSize;
    state.tournamentData.playerFishName = fishItem.name || '물고기';
    saveGame();
    playSound('legendary');
    showToast(`⚔️ [토너먼트 신기록!] ${fishItem.name} (${fishSize.toFixed(1)}cm) 갱신!`);
  }
}

function finishTournament(rank, leaderboard) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const entryFee = state.tournamentData?.entryFee || 5000;
  let prizeGold = Math.round(entryFee * 0.3);
  let trophyText = '참가상';
  if (rank === 1) {
    prizeGold = entryFee * 15;
    trophyText = '🥇 1위 챔피언 트로피';
  } else if (rank === 2) {
    prizeGold = entryFee * 6;
    trophyText = '🥈 2위 실버 트로피';
  } else if (rank === 3) {
    prizeGold = Math.round(entryFee * 2.5);
    trophyText = '🥉 3위 브론즈 트로피';
  }

  addGold(prizeGold);
  state.tournamentData = null;
  saveGame();
  updateTopbar();
  playSound('legendary');

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="tour-victory-scrim">
      <div class="modal-content color-block block-coral" style="max-height: 85vh; text-align: center; padding: 26px 16px;">
        <div class="t-eyebrow">TOURNAMENT COMPLETED</div>
        <div class="t-headline" style="color: #9a3412; font-size: 24px;">
          ${rank === 1 ? '👑 명인 토너먼트 제패!! 👑' : '⚔️ 토너먼트 완주!'}
        </div>
        <div class="t-subhead">총 6명의 명인들 중 최종 [${rank}위]를 달성했습니다!</div>

        <div style="background: #ffffff; border-radius: var(--radius-lg); padding: 20px; margin: 18px 0; border: 2px solid #ea580c;">
          <div style="font-size: 56px; animation: bounce 1s infinite alternate;">
            ${rank === 1 ? '🏆' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🎖️'}
          </div>
          <div style="font-size: 20px; font-weight: 900; color: #c2410c; margin-top: 8px;">${trophyText}</div>
          <div style="font-size: 26px; font-weight: 900; color: #ea580c; margin-top: 14px;" class="tabular-nums">
            +${formatGold(prizeGold)}G 상금 수령!
          </div>
        </div>

        <button id="btn-close-tour-victory" class="btn-primary" style="width: 100%; height: 48px; background: #ea580c; font-weight: 800;">
          확인 및 상금 수령
        </button>
      </div>
    </div>
  `;

  document.getElementById('btn-close-tour-victory')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('tour-victory-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'tour-victory-scrim') modalRoot.innerHTML = '';
  });
}

// ========================================================
// 6. 🐾 낚시 조수 펫 & 컴패니언 시스템 (Fishing Pet Companion)
// ========================================================

export function showPetModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const equippedPetId = state.equippedPet || null;
  const ownedPets = state.ownedPets || [];
  const petLevels = state.petLevels || {};
  const petExp = state.petExp || {};

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="pet-modal-scrim">
      <div class="modal-content color-block block-cream" style="max-height: 85vh; overflow-y: auto; max-width: 420px; padding: 22px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">FISHING COMPANION</div>
          <button id="btn-close-pet" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #854d0e;">🐾 낚시 조수 펫 & 컴패니언</div>
        <div class="t-subhead">귀여운 낚시 파트너를 입양하고 물고기를 먹여 성장시키세요!</div>

        <!-- 펫 목록 -->
        <div style="display: flex; flex-direction: column; gap: 12px; margin: 16px 0;">
          ${PETS.map((pet) => {
            const isOwned = ownedPets.includes(pet.id);
            const isEquipped = equippedPetId === pet.id;
            const level = petLevels[pet.id] || 1;
            const exp = petExp[pet.id] || 0;
            const nextExp = level * 100;
            const expPercent = Math.min(100, Math.round((exp / nextExp) * 100));

            return `
              <div style="background: #ffffff; padding: 14px; border-radius: var(--radius-md); border: 2px solid ${isEquipped ? '#f59e0b' : '#e2e8f0'}; display: flex; flex-direction: column; gap: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                  <div style="display: flex; align-items: center; gap: 8px;">
                    <div style="font-size: 36px;">${pet.emoji}</div>
                    <div>
                      <div style="font-weight: 800; font-size: 14px; color: #1e293b;">
                        ${pet.name} ${isOwned ? `<span style="font-size: 11px; color: #d97706;">Lv.${level}</span>` : ''}
                      </div>
                      <div style="font-size: 11px; color: #059669; font-weight: 700; margin-top: 2px;">
                        ✨ ${pet.skillName}
                      </div>
                    </div>
                  </div>
                  <div>
                    ${
                      !isOwned
                        ? `<button class="btn-primary btn-buy-pet" data-pet-id="${pet.id}" style="height: 34px; padding: 0 12px; font-size: 12px; background: #059669;">입양 (${formatGold(pet.price)}G)</button>`
                        : isEquipped
                        ? `<button class="btn-primary" style="height: 34px; padding: 0 12px; font-size: 12px; background: #f59e0b;" disabled>동행 중</button>`
                        : `<button class="btn-secondary btn-equip-pet" data-pet-id="${pet.id}" style="height: 34px; padding: 0 12px; font-size: 12px;">동행하기</button>`
                    }
                  </div>
                </div>

                <div style="font-size: 11px; color: #64748b; line-height: 1.4;">${pet.desc}</div>

                ${
                  isOwned
                    ? `
                    <div style="margin-top: 4px; padding-top: 8px; border-top: 1px dashed #e2e8f0;">
                      <div style="display: flex; justify-content: space-between; font-size: 11px; color: #64748b; margin-bottom: 3px;">
                        <span>친밀도 경험치</span>
                        <span class="tabular-nums">${exp}/${nextExp} (${expPercent}%)</span>
                      </div>
                      <div style="width: 100%; height: 6px; background: #f1f5f9; border-radius: 999px; overflow: hidden;">
                        <div style="width: ${expPercent}%; height: 100%; background: linear-gradient(90deg, #f59e0b, #ef4444); border-radius: 999px;"></div>
                      </div>
                      ${
                        isEquipped
                          ? `<button class="btn-secondary btn-feed-pet-modal" style="width: 100%; height: 32px; font-size: 12px; margin-top: 8px; background: #fef3c7; color: #b45309; border-color: #fde68a; font-weight: 700;">🐟 가방 속 물고기 먹이 주기</button>`
                          : ''
                      }
                    </div>
                  `
                    : ''
                }
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-pet')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('pet-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'pet-modal-scrim') modalRoot.innerHTML = '';
  });

  // 입양 버튼
  modalRoot.querySelectorAll('.btn-buy-pet').forEach((btn) => {
    btn.addEventListener('click', () => {
      const petId = btn.dataset.petId;
      const res = buyPet(petId);
      if (!res.ok) {
        showToast(res.error);
      } else {
        playSound('catch');
        showToast(`🐾 [${res.pet.name}]을(를) 입양했습니다! 낚시에 동행합니다.`);
        updateFishingIndicators();
        showPetModal();
      }
    });
  });

  // 동행 버튼
  modalRoot.querySelectorAll('.btn-equip-pet').forEach((btn) => {
    btn.addEventListener('click', () => {
      const petId = btn.dataset.petId;
      equipPet(petId);
      updateFishingIndicators();
      showPetModal();
    });
  });

  // 먹이 주기 모달 열기
  modalRoot.querySelectorAll('.btn-feed-pet-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      showFeedPetSelectModal();
    });
  });
}

function showFeedPetSelectModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const bagFish = state.bag.filter((item) => !item.isLocked);

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="feed-modal-scrim">
      <div class="modal-content color-block block-cream" style="max-height: 80vh; overflow-y: auto; max-width: 380px; padding: 20px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">FEED PET</div>
          <button id="btn-close-feed" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #854d0e; font-size: 20px;">🐟 펫에게 먹이 주기</div>
        <div class="t-subhead">먹이를 주면 경험치가 올라가고 스킬 위력이 영구 증가합니다!</div>

        <div style="margin: 12px 0; max-height: 260px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px;">
          ${
            bagFish.length === 0
              ? '<div style="text-align: center; color: #94a3b8; padding: 30px;">먹이로 줄 수 있는 물고기가 없습니다.</div>'
              : bagFish.map((item) => {
                  const meta = getFishMeta(item.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES);
                  return `
                    <div style="padding: 8px 12px; border-radius: var(--radius-md); background: #ffffff; border: 1px solid #cbd5e1; display: flex; justify-content: space-between; align-items: center;">
                      <div>
                        <div style="font-weight: 700; font-size: 13px;">${meta.emoji} ${meta.name} (${item.size ? item.size.toFixed(1) : '0'}cm)</div>
                        <div style="font-size: 11px; color: #059669; font-weight: 700;">+${Math.max(10, Math.round((item.price || 10) * 0.1))} EXP</div>
                      </div>
                      <button class="btn-primary btn-do-feed" data-uid="${item.uid}" style="height: 30px; font-size: 11px; padding: 0 10px; background: #ea580c;">먹이기</button>
                    </div>
                  `;
                }).join('')
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-feed')?.addEventListener('click', () => {
    showPetModal();
  });

  modalRoot.querySelectorAll('.btn-do-feed').forEach((btn) => {
    btn.addEventListener('click', () => {
      const uid = btn.dataset.uid;
      const res = feedPet(uid);
      if (res.ok) {
        playSound('bite');
        if (res.leveledUp) {
          playSound('legendary');
          showToast(`🎉 [${res.pet.name}]이(가) Lv.${res.currentLevel}로 레벨업했습니다! 스킬이 강화됩니다!`);
        } else {
          showToast(`😋 [${res.pet.name}]이(가) 맛있게 먹었습니다!`);
        }
        showFeedPetSelectModal();
      }
    });
  });
}

// ========================================================
// 🛸 7. 자동 낚시 드론 & 어군 탐지기 레이더 (Drone & Sonar Radar)
// ========================================================

export function showDroneModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const currentRegionDef = REGIONS.find((r) => r.id === state.currentRegion) || REGIONS[0];
  const regionFishList = FISH.filter((f) => f.region === state.currentRegion);
  const isDroneRunning = isDroneAutoActive();
  const batteryCount = state.droneBattery || 0;
  const currentRegionIdx = Math.max(0, REGIONS.findIndex((r) => r.id === state.currentRegion));
  const droneCostTable = [
    3000, 7500, 18000, 45000, 110000, 260000, 600000, 1400000, 3200000,
    7500000, 16000000, 35000000, 75000000, 160000000, 350000000, 750000000, 1500000000, 3000000000,
  ];
  const droneChargeCost = droneCostTable[Math.min(droneCostTable.length - 1, currentRegionIdx)] || 15000;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="drone-modal-scrim">
      <div class="modal-content color-block block-cyan" style="max-height: 85vh; overflow-y: auto; max-width: 440px; padding: 20px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">AUTONOMOUS DRONE & SONAR</div>
          <button id="btn-close-drone" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #0e7490; font-size: 20px;">🛸 자동 낚시 드론 & 어군 레이더</div>
        <div class="t-subhead">현재 지역의 수중 생태계를 탐지하고 드론을 급파해 자동 수확합니다!</div>

        <!-- 어군 초음파 레이더 UI -->
        <div style="margin: 14px 0; background: #0f172a; border-radius: var(--radius-lg); padding: 14px; color: #38bdf8; position: relative; overflow: hidden; border: 1.5px solid #0284c7; box-shadow: inset 0 0 20px rgba(2, 132, 199, 0.3);">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-weight: 800; font-size: 13px; color: #38bdf8;">📡 SONAR SCANNER: ${currentRegionDef.name}</span>
            <span style="font-size: 11px; background: rgba(56, 189, 248, 0.2); color: #7dd3fc; padding: 2px 8px; border-radius: 9999px;">실시간 가동</span>
          </div>
          
          <!-- 원형 레이더 화면 -->
          <div style="width: 140px; height: 140px; margin: 10px auto; border-radius: 50%; border: 2px solid #0284c7; position: relative; background: radial-gradient(circle, #082f49 10%, #0369a1 80%, #0f172a 100%); overflow: hidden;">
            <div style="position: absolute; top: 50%; left: 0; width: 100%; height: 1px; background: rgba(56, 189, 248, 0.4);"></div>
            <div style="position: absolute; left: 50%; top: 0; width: 1px; height: 100%; background: rgba(56, 189, 248, 0.4);"></div>
            <div style="position: absolute; top: 25%; left: 25%; width: 50%; height: 50%; border-radius: 50%; border: 1px dashed rgba(56, 189, 248, 0.3);"></div>
            
            <!-- 블립 핑 (물고기 반응) -->
            <div style="position: absolute; top: 30%; left: 40%; width: 8px; height: 8px; border-radius: 50%; background: #4ade80; box-shadow: 0 0 8px #4ade80;"></div>
            <div style="position: absolute; top: 60%; left: 70%; width: 10px; height: 10px; border-radius: 50%; background: #fbbf24; box-shadow: 0 0 10px #fbbf24;"></div>
            <div style="position: absolute; top: 75%; left: 35%; width: 7px; height: 7px; border-radius: 50%; background: #38bdf8; box-shadow: 0 0 6px #38bdf8;"></div>
            <div style="position: absolute; top: 20%; left: 65%; width: 11px; height: 11px; border-radius: 50%; background: #c084fc; box-shadow: 0 0 12px #c084fc;"></div>
          </div>

          <div style="font-size: 12px; color: #94a3b8; text-align: center; margin-top: 6px;">
            어군 밀도: <strong style="color: #4ade80;">최상</strong> · 대어 출현율 <strong style="color: #fbbf24;">+40% 감지</strong>
          </div>
        </div>

        <!-- 현재 서식 어종 프리뷰 -->
        <div style="margin-bottom: 14px;">
          <div style="font-size: 13px; font-weight: 800; color: #155e75; margin-bottom: 6px;">📍 서식 어종 목록 (${regionFishList.length}종)</div>
          <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 4px;">
            ${regionFishList.map((f) => `
              <div style="flex-shrink: 0; padding: 6px 10px; border-radius: var(--radius-sm); background: #ffffff; border: 1px solid #cbd5e1; text-align: center; font-size: 11px;">
                <div style="font-size: 18px;">${f.emoji}</div>
                <div style="font-weight: 700; margin-top: 2px;">${f.name}</div>
                <div class="badge-rarity rarity-${f.rarity}" style="font-size: 9px; padding: 1px 4px; margin-top: 2px;">${RARITIES[f.rarity]?.name || f.rarity}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- 배터리 충전 및 오토 낚시 컨트롤 -->
        <div style="background: #ffffff; border-radius: var(--radius-md); padding: 14px; border: 1px solid #cbd5e1;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div>
              <div style="font-weight: 800; font-size: 14px; color: #0f172a;">🔋 잔여 배터리</div>
              <div style="font-size: 12px; color: #64748b; margin-top: 2px;">1회 가동 시 물고기 1마리를 자동 수확합니다.</div>
            </div>
            <div style="font-size: 20px; font-weight: 800; color: #0284c7;">
              ${batteryCount}회
            </div>
          </div>

          <div style="display: flex; gap: 8px; margin-top: 12px;">
            <button id="btn-charge-battery-gold" class="btn-secondary" style="flex: 1; height: 38px; font-size: 12px; background: #e0f2fe; color: #0369a1; border-color: #bae6fd; font-weight: 700;">
              ⚡ 배터리 충전 (${formatGold(droneChargeCost)}G / +30회)
            </button>
          </div>
        </div>

        <!-- 드론 가동 시작/중지 버튼 -->
        <div style="margin-top: 14px;">
          ${
            isDroneRunning
              ? `<button id="btn-toggle-drone" class="btn-primary" style="width: 100%; height: 46px; font-size: 15px; font-weight: 800; background: #ef4444; color: #fff;">⏹️ 드론 오토 낚시 중지</button>`
              : `<button id="btn-toggle-drone" class="btn-primary" style="width: 100%; height: 46px; font-size: 15px; font-weight: 800; background: #0891b2; color: #fff;" ${batteryCount <= 0 ? 'disabled style="opacity: 0.5;"' : ''}>🛸 드론 오토 낚시 출격</button>`
          }
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-drone')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('drone-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'drone-modal-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-charge-battery-gold')?.addEventListener('click', () => {
    if (state.gold < droneChargeCost) {
      showToast(`골드가 부족합니다! (필요: ${formatGold(droneChargeCost)}G)`);
      return;
    }
    state.gold -= droneChargeCost;
    chargeDroneBattery(30);
    playSound('catch');
    showToast('🔋 드론 배터리가 30회 완충되었습니다!');
    showDroneModal();
  });

  document.getElementById('btn-toggle-drone')?.addEventListener('click', () => {
    if (isDroneAutoActive()) {
      stopDroneAutoFishing('🛸 드론이 기지로 복귀했습니다.');
    } else {
      modalRoot.innerHTML = '';
      startDroneAutoFishing();
    }
  });
}

// ========================================================
// 🔮 8. 낚싯대 마법 룬 인챈트 각인 시스템 (Rune Enchanting)
// ========================================================

export function showEnchantModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const rodId = state.equippedRod;
  const rodDef = RODS[rodId] || RODS.bamboo;
  if (!state.rodRunes) state.rodRunes = {};
  if (!state.rodRunes[rodId]) state.rodRunes[rodId] = [null, null, null];
  const currentSlots = state.rodRunes[rodId];
  const bonuses = getRodRuneBonuses(rodId);

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="enchant-modal-scrim">
      <div class="modal-content color-block block-lilac" style="max-height: 85vh; overflow-y: auto; max-width: 440px; padding: 20px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">RUNE ENCHANTMENT</div>
          <button id="btn-close-enchant" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #6b21a8; font-size: 20px;">🔮 낚싯대 마법 룬 각인</div>
        <div class="t-subhead">[${rodDef.emoji} ${rodDef.name}]에 태초의 마법 룬을 각인하여 특수 패시브를 부여합니다!</div>

        <!-- 현재 슬롯 3개 상태 -->
        <div style="margin: 14px 0; background: #ffffff; border-radius: var(--radius-md); padding: 14px; border: 1.5px solid #d8b4fe;">
          <div style="font-weight: 800; font-size: 13px; color: #581c87; margin-bottom: 10px;">⚡ 룬 각인 소켓 (3슬롯)</div>
          <div style="display: flex; gap: 8px;">
            ${[0, 1, 2].map((slotIdx) => {
              const runeId = currentSlots[slotIdx];
              const rune = runeId ? RUNES[runeId] : null;
              return `
                <div style="flex: 1; padding: 10px; border-radius: var(--radius-md); background: ${rune ? '#faf5ff' : '#f8fafc'}; border: 1.5px dashed ${rune ? '#a855f7' : '#cbd5e1'}; text-align: center; min-height: 90px; display: flex; flex-direction: column; justify-content: space-between;">
                  <div style="font-size: 11px; font-weight: 700; color: #94a3b8;">슬롯 ${slotIdx + 1}</div>
                  ${
                    rune
                      ? `
                        <div>
                          <div style="font-size: 20px;">${rune.emoji}</div>
                          <div style="font-size: 11px; font-weight: 800; color: #6b21a8; margin-top: 2px;">${rune.name}</div>
                        </div>
                        <button class="btn-secondary btn-unequip-rune" data-slot="${slotIdx}" style="height: 24px; font-size: 10px; padding: 0 4px; border-color: #f87171; color: #ef4444; margin-top: 4px;">해제</button>
                      `
                      : `
                        <div style="font-size: 11px; color: #94a3b8; margin: 10px 0;">비어있음</div>
                        <div style="font-size: 10px; color: #cbd5e1;">-</div>
                      `
                  }
                </div>
              `;
            }).join('')}
          </div>

          <!-- 통합 룬 보너스 요약 -->
          <div style="margin-top: 12px; padding: 8px 12px; background: #f3e8ff; border-radius: var(--radius-sm); font-size: 11px; color: #6b21a8;">
            <strong>✨ 적용 중인 각인 효과:</strong>
            릴 파워 +${Math.round(bonuses.reelPower * 100)}% · 판매가 +${Math.round(bonuses.goldBoost * 100)}% · 잡기 영역 +${Math.round(bonuses.zoneWidth * 100)}% · 물고기 감속 -${Math.round(bonuses.fishSlow * 100)}%
          </div>
        </div>

        <!-- 룬 상점 및 보유 룬 목록 -->
        <div>
          <div style="font-weight: 800; font-size: 13px; color: #581c87; margin-bottom: 8px;">📜 마법 룬 도감 & 인벤토리</div>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${Object.values(RUNES).map((r) => {
              const ownedCount = (state.ownedRunes && state.ownedRunes[r.id]) || 0;
              const hasEmptySlot = currentSlots.some((s) => s === null);
              return `
                <div style="padding: 10px 12px; border-radius: var(--radius-md); background: #ffffff; border: 1px solid #cbd5e1; display: flex; justify-content: space-between; align-items: center;">
                  <div style="flex: 1; padding-right: 8px;">
                    <div style="font-weight: 800; font-size: 13px; color: #1e293b;">${r.emoji} ${r.name} <span style="font-size: 11px; color: #0284c7;">(보유: ${ownedCount}개)</span></div>
                    <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${r.desc}</div>
                    <div style="font-size: 11px; font-weight: 700; color: #d97706; margin-top: 3px;">가격: ${r.price.toLocaleString()}G</div>
                  </div>
                  <div style="display: flex; flex-direction: column; gap: 4px;">
                    <button class="btn-secondary btn-buy-rune" data-rune-id="${r.id}" style="height: 28px; font-size: 11px; padding: 0 10px; background: #faf5ff; color: #7e22ce; border-color: #d8b4fe;">구매</button>
                    <button class="btn-primary btn-equip-rune" data-rune-id="${r.id}" style="height: 28px; font-size: 11px; padding: 0 10px; background: #7c3aed;" ${ownedCount <= 0 || !hasEmptySlot ? 'disabled style="opacity: 0.4;"' : ''}>각인</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-enchant')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('enchant-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'enchant-modal-scrim') modalRoot.innerHTML = '';
  });

  // 룬 구매 이벤트
  modalRoot.querySelectorAll('.btn-buy-rune').forEach((btn) => {
    btn.addEventListener('click', () => {
      const runeId = btn.dataset.runeId;
      const res = buyRune(runeId);
      if (res.ok) {
        playSound('catch');
        showToast(`✅ [${res.rune.name}]을(를) 구매했습니다!`);
        showEnchantModal();
      } else {
        showToast(res.error);
      }
    });
  });

  // 룬 각인 이벤트 (첫 번째 빈 슬롯에 장착)
  modalRoot.querySelectorAll('.btn-equip-rune').forEach((btn) => {
    btn.addEventListener('click', () => {
      const runeId = btn.dataset.runeId;
      const emptySlotIdx = currentSlots.findIndex((s) => s === null);
      if (emptySlotIdx === -1) {
        showToast('모든 슬롯이 꽉 찼습니다. 기존 룬을 해제해 주세요.');
        return;
      }
      const res = equipRune(rodId, emptySlotIdx, runeId);
      if (res.ok) {
        playSound('legendary');
        showToast(`🔮 슬롯 ${emptySlotIdx + 1}에 [${res.rune.name}]을(를) 각인했습니다!`);
        showEnchantModal();
      } else {
        showToast(res.error);
      }
    });
  });

  // 룬 해제 이벤트
  modalRoot.querySelectorAll('.btn-unequip-rune').forEach((btn) => {
    btn.addEventListener('click', () => {
      const slotIdx = Number(btn.dataset.slot);
      const res = unequipRune(rodId, slotIdx);
      if (res.ok) {
        showToast('룬 각인을 안전하게 해제하여 인벤토리로 회수했습니다.');
        showEnchantModal();
      }
    });
  });
}

// ========================================================
// 👑 9. 명예 칭호 & 마일스톤 업적 시스템 (Honor Titles)
// ========================================================

export function showTitleModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  checkTitleUnlocks();
  const unlocked = state.unlockedTitles || ['title_novice'];
  const equipped = state.equippedTitle || 'title_novice';
  const activeBonus = getActiveTitleBonus();

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="titles-modal-scrim">
      <div class="modal-content color-block block-cream" style="max-height: 85vh; overflow-y: auto; max-width: 440px; padding: 20px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">HONOR TITLES & ACHIEVEMENTS</div>
          <button id="btn-close-titles" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #854d0e; font-size: 20px;">👑 명예 칭호 & 마일스톤</div>
        <div class="t-subhead">위대한 업적을 달성하고 영구 패시브 효과를 지닌 칭호를 착용하세요!</div>

        <!-- 현재 착용 중인 칭호 카드 -->
        <div style="margin: 14px 0; background: #ffffff; border-radius: var(--radius-md); padding: 14px; border: 1.5px solid #fde047; box-shadow: 0 2px 10px rgba(234, 179, 8, 0.15);">
          <div style="font-size: 12px; font-weight: 700; color: #a16207;">현재 착용 중인 칭호</div>
          <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 6px;">
            <div style="font-weight: 800; font-size: 17px; color: #0f172a;">
              ${TITLES.find((t) => t.id === equipped)?.emoji || '🎣'} ${TITLES.find((t) => t.id === equipped)?.name || '풋내기 낚시꾼'}
            </div>
            <span class="badge-rarity" style="background: #fef08a; color: #854d0e; font-weight: 800;">장착 중</span>
          </div>
          <div style="font-size: 12px; color: #059669; font-weight: 700; margin-top: 6px;">
            ✨ ${TITLES.find((t) => t.id === equipped)?.effectDesc || '효과 없음'}
          </div>
        </div>

        <!-- 칭호 목록 -->
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${TITLES.map((t) => {
            const isUnlocked = unlocked.includes(t.id);
            const isEquipped = equipped === t.id;
            return `
              <div style="padding: 12px; border-radius: var(--radius-md); background: ${isUnlocked ? '#ffffff' : '#f8fafc'}; border: 1px solid ${isEquipped ? '#eab308' : (isUnlocked ? '#cbd5e1' : '#e2e8f0')}; opacity: ${isUnlocked ? '1' : '0.65'}; display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div style="font-weight: 800; font-size: 14px; color: ${isUnlocked ? '#1e293b' : '#64748b'};">
                    ${t.emoji} ${t.name} ${isUnlocked ? '' : '🔒'}
                  </div>
                  <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${t.desc}</div>
                  <div style="font-size: 11px; font-weight: 700; color: ${isUnlocked ? '#0284c7' : '#94a3b8'}; margin-top: 4px;">
                    보너스: ${t.effectDesc}
                  </div>
                </div>
                <div>
                  ${
                    isEquipped
                      ? `<span style="font-size: 12px; font-weight: 800; color: #eab308;">👑 사용 중</span>`
                      : (isUnlocked
                          ? `<button class="btn-secondary btn-equip-title" data-title-id="${t.id}" style="height: 32px; font-size: 12px; padding: 0 12px; background: #fef9c3; color: #854d0e; border-color: #fde047; font-weight: 700;">장착</button>`
                          : `<span style="font-size: 11px; color: #94a3b8; font-weight: 700;">미달성</span>`)
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-titles')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  document.getElementById('titles-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'titles-modal-scrim') modalRoot.innerHTML = '';
  });

  modalRoot.querySelectorAll('.btn-equip-title').forEach((btn) => {
    btn.addEventListener('click', () => {
      const titleId = btn.dataset.titleId;
      const res = equipTitle(titleId);
      if (res.ok) {
        playSound('catch');
        showToast(`👑 [${res.title.name}] 칭호를 장착했습니다!`);
        showTitleModal();
      }
    });
  });
}
