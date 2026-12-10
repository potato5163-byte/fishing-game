import { state, collectAquariumRevenue, getAquariumPendingGold, releaseFishFromAquarium, sellFishFromAquarium, claimRegionReward, claimMutationReward, claimBossReward, buyAquariumDecor, toggleAquariumDecor, setAquariumTheme, getAquariumDecorBoost } from './state.js';
import { FISH, REGIONS, RARITIES, MESSAGES, BAITS, HIDDEN_FISH, VORTEX_BOSSES, HYBRID_FISH, MUTATION_REWARDS, BOSS_REWARDS, AQUARIUM_THEMES, AQUARIUM_DECORS } from './data.js';
import { formatGold, getFishMeta } from './utils.js';
import { showToast } from './ui.js';
import { getFishSvg } from './fish-icons.js';

let collectionSearchQuery = '';
let collectionFilterCategory = 'all'; // 'all', 'standard', 'hidden', 'mutation', 'boss'

export function renderCollection() {
  const screen = document.getElementById('screen-collection');
  if (!screen) return;

  const collectedCount = Object.keys(state.collection || {}).length;
  const percent = Math.round((collectedCount / FISH.length) * 100);
  const crownTotal = state.stats && state.stats.crownCount ? state.stats.crownCount : 0;
  const pendingRevenue = getAquariumPendingGold();
  const aquariumList = state.aquarium || [];

  const currentTheme = AQUARIUM_THEMES.find((t) => t.id === state.aquariumTheme) || AQUARIUM_THEMES[0];
  const { boostMultiplier, maxLimit } = getAquariumDecorBoost();
  const boostPercent = Math.round((boostMultiplier - 1) * 100);

  screen.innerHTML = `
    <div class="color-block block-lime">
      <div class="t-eyebrow">COLLECTION · AQUARIUM</div>
      <div class="color-block-header">
        <div>
          <div class="t-headline">수족관 & 도감</div>
          <div class="t-subhead">도감 ${collectedCount}/${FISH.length} · 👑 황금 왕관 ${crownTotal}개</div>
        </div>
        <button id="btn-show-rates" class="btn-primary" style="height: 38px; font-size: 13px; padding: 0 var(--space-md); background: #000; color: #fff;">
          📊 물고기 확률표
        </button>
      </div>
      <div class="collection-progress-bar">
        <div class="collection-progress-fill" style="width: ${percent}%;"></div>
      </div>
    </div>

    <!-- 나만의 수족관 라이브 뷰 -->
    <div class="aquarium-live-section">
      <div class="aquarium-header" style="flex-wrap: wrap; gap: 8px;">
        <div>
          <div class="t-card-title">🐟 내 아쿠아리움 (${aquariumList.length}/20)</div>
          <div class="t-body-sm" style="color: var(--color-subtext); font-size: 11px;">
            ${boostPercent > 0 ? `<strong style="color: #059669;">🎨 인테리어 부스트 +${boostPercent}% (최대 ${formatGold(maxLimit)}G)</strong>` : '물고기 클릭 시 판매 또는 방생'}
          </div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button id="btn-aquarium-decor" class="btn-secondary" style="height: 36px; padding: 0 10px; font-size: 12px; background: #fdf4ff; color: #a21caf; border-color: #f0abfc; font-weight: 700;">
            🎨 인테리어
          </button>
          <button id="btn-collect-revenue" class="btn-primary btn-aquarium-claim" ${pendingRevenue <= 0 ? 'disabled' : ''} style="height: 36px;">
            🪙 수령 (${formatGold(pendingRevenue)}G)
          </button>
        </div>
      </div>
      <div class="aquarium-tank" id="aquarium-tank" style="background: ${currentTheme.bg}; position: relative; overflow: hidden; min-height: 200px;">
        <!-- 실시간 60fps Canvas 2D 수조 빛줄기·기포·모래바닥·수초 레이어 -->
        <canvas id="aquarium-live-canvas" style="position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; z-index: 1;"></canvas>
        <!-- 기본 수조 식물 데코 -->
        <div class="aquarium-seaweed seaweed-1">🌿</div>
        <div class="aquarium-seaweed seaweed-2">🪸</div>
        <div class="aquarium-seaweed seaweed-3">🌿</div>
        <div class="aquarium-bubbles-overlay"></div>

        <!-- 수조 바닥 인테리어 배치 데코 레이어 -->
        <div class="aquarium-decors-layer" style="position: absolute; bottom: 6px; left: 14px; right: 14px; display: flex; justify-content: space-around; pointer-events: none; z-index: 2;">
          ${(state.aquariumDecors || []).map((dId) => {
            const dec = AQUARIUM_DECORS.find((d) => d.id === dId);
            return dec ? `<div style="font-size: 30px; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.4)); animation: bounce 2.5s infinite alternate;">${dec.emoji}</div>` : '';
          }).join('')}
        </div>

        ${
          aquariumList.length === 0
            ? `<div class="aquarium-empty-msg">가방 탭에서 잡은 물고기의 [🐠 수족관] 버튼을 눌러 넣어보세요!<br>물고기들이 헤엄치며 방치 관람료 골드를 생산합니다.</div>`
            : aquariumList
                .map((f, i) => {
                  const meta = getFishMeta(f.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || f;
                  const animDuration = 6 + (i % 5) * 1.5;
                  const animDelay = (i * 0.7) % 4;
                  const topPos = 12 + ((i * 22) % 65);
                  return `
                  <div class="aquarium-swimming-fish" style="top: ${topPos}%; animation-duration: ${animDuration}s; animation-delay: -${animDelay}s;" data-aq-id="${f.id}">
                    <span class="fish-sprite">${getFishSvg(meta.id || meta.fishId, 36)}</span>
                    <span class="fish-name-tag">${meta.name || '물고기'}</span>
                  </div>
                `;
                })
                .join('')
        }
      </div>
    </div>

    <!-- 🔍 실시간 도감 검색 & 카테고리 필터 바 -->
    <div class="collection-filter-bar" style="margin: 14px 0 10px; background: #ffffff; padding: 12px; border-radius: var(--radius-lg); border: 1.5px solid var(--color-border); box-shadow: 0 2px 6px rgba(0,0,0,0.03);">
      <div style="display: flex; gap: 8px; margin-bottom: 8px;">
        <input type="text" id="collection-search-input" placeholder="🔍 물고기 검색 (이름, 등급, 설명...)" value="${collectionSearchQuery}" style="flex: 1; height: 38px; padding: 0 12px; border-radius: var(--radius-md); border: 1.5px solid #cbd5e1; font-size: 13px;">
        ${collectionSearchQuery ? `<button id="btn-clear-collection-search" class="btn-secondary" style="height: 38px; padding: 0 12px; font-size: 12px;">✕ 초기화</button>` : ''}
      </div>
      <div style="display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px;">
        <button class="btn-collection-filter ${collectionFilterCategory === 'all' ? 'is-active' : ''}" data-cat="all" style="flex-shrink: 0; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: var(--radius-pill); border: 1.5px solid ${collectionFilterCategory === 'all' ? '#10b981' : '#e2e8f0'}; background: ${collectionFilterCategory === 'all' ? '#dcfce7' : '#f8fafc'}; color: ${collectionFilterCategory === 'all' ? '#15803d' : '#64748b'};">전체 도감</button>
        <button class="btn-collection-filter ${collectionFilterCategory === 'standard' ? 'is-active' : ''}" data-cat="standard" style="flex-shrink: 0; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: var(--radius-pill); border: 1.5px solid ${collectionFilterCategory === 'standard' ? '#10b981' : '#e2e8f0'}; background: ${collectionFilterCategory === 'standard' ? '#dcfce7' : '#f8fafc'}; color: ${collectionFilterCategory === 'standard' ? '#15803d' : '#64748b'};">🐟 일반어종 (${FISH.length})</button>
        <button class="btn-collection-filter ${collectionFilterCategory === 'hidden' ? 'is-active' : ''}" data-cat="hidden" style="flex-shrink: 0; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: var(--radius-pill); border: 1.5px solid ${collectionFilterCategory === 'hidden' ? '#a855f7' : '#e2e8f0'}; background: ${collectionFilterCategory === 'hidden' ? '#f3e8ff' : '#f8fafc'}; color: ${collectionFilterCategory === 'hidden' ? '#7e22ce' : '#64748b'};">✨ 히든 (15)</button>
        <button class="btn-collection-filter ${collectionFilterCategory === 'mutation' ? 'is-active' : ''}" data-cat="mutation" style="flex-shrink: 0; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: var(--radius-pill); border: 1.5px solid ${collectionFilterCategory === 'mutation' ? '#059669' : '#e2e8f0'}; background: ${collectionFilterCategory === 'mutation' ? '#d1fae5' : '#f8fafc'}; color: ${collectionFilterCategory === 'mutation' ? '#065f46' : '#64748b'};">🧬 돌연변이 (100)</button>
        <button class="btn-collection-filter ${collectionFilterCategory === 'boss' ? 'is-active' : ''}" data-cat="boss" style="flex-shrink: 0; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: var(--radius-pill); border: 1.5px solid ${collectionFilterCategory === 'boss' ? '#7c3aed' : '#e2e8f0'}; background: ${collectionFilterCategory === 'boss' ? '#ede9fe' : '#f8fafc'}; color: ${collectionFilterCategory === 'boss' ? '#4c1d95' : '#64748b'};">🌀 레이드보스 (5)</button>
      </div>
    </div>

    <div class="collection-body" id="collection-body-content">
      ${(collectionSearchQuery || collectionFilterCategory !== 'all')
        ? renderFilteredCollection()
        : `
          ${renderBossRaidSection()}
          ${renderMutationSection()}
          ${REGIONS.map((region) => renderRegionSection(region)).join('')}
          ${renderHiddenFishSection()}
        `
      }
    </div>
  `;

  // 관람료 수령 버튼
  const btnCollect = document.getElementById('btn-collect-revenue');
  if (btnCollect) {
    btnCollect.addEventListener('click', () => {
      const earned = collectAquariumRevenue();
      if (earned > 0) {
        showToast(`🪙 수족관 관람료 +${formatGold(earned)}G를 수령했습니다!`);
        renderCollection();
      }
    });
  }

  // 🎨 수족관 인테리어 꾸미기 모달 버튼
  const btnDecor = document.getElementById('btn-aquarium-decor');
  if (btnDecor) {
    btnDecor.addEventListener('click', () => {
      showAquariumDecorModal();
    });
  }

  // 수족관 물고기 클릭 시 액션 모달 (판매 또는 방생)
  const swimFishList = screen.querySelectorAll('.aquarium-swimming-fish');
  swimFishList.forEach((el) => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const aqId = el.dataset.aqId;
      showAquariumFishActionModal(aqId);
    });
  });

  // 실시간 수족관 Canvas 2D 엔진 가동
  initAquariumLiveCanvas();

  // 확률표 모달 버튼 이벤트
  const btnRates = document.getElementById('btn-show-rates');
  if (btnRates) {
    btnRates.addEventListener('click', showRatesModal);
  }

  // 도감 10개 완성 보상 받기 버튼 이벤트
  const claimBtns = screen.querySelectorAll('.btn-claim-region-reward');
  claimBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const regionId = btn.dataset.regionId;
      triggerLotteryClaim(regionId);
    });
  });

  // 🧬 돌연변이 마일스톤 보상 수령 이벤트
  const mutationClaimBtns = screen.querySelectorAll('.btn-claim-mutation-reward');
  mutationClaimBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const count = Number(btn.dataset.count);
      const res = claimMutationReward(count);
      if (res.ok) {
        showToast(`🎉 [${res.milestone.title}] 달성! +${formatGold(res.milestone.gold)}G 획득!`);
        renderCollection();
      } else {
        showToast('보상을 수령할 수 없습니다.');
      }
    });
  });

  // 🌀 보스 레이드 마일스톤 보상 수령 이벤트
  const bossClaimBtns = screen.querySelectorAll('.btn-claim-boss-reward');
  bossClaimBtns.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const count = Number(btn.dataset.count);
      const res = claimBossReward(count);
      if (res.ok) {
        showToast(`👑 [${res.milestone.title}] 달성! +${formatGold(res.milestone.gold)}G 획득!`);
        renderCollection();
      } else {
        showToast('보상을 수령할 수 없습니다.');
      }
    });
  });

  // 미발견 카드 및 발견 카드 클릭 이벤트
  bindCardClickEvents(screen);

  // 🔍 실시간 검색창 이벤트
  const searchInput = document.getElementById('collection-search-input');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      collectionSearchQuery = e.target.value;
      const bodyContent = document.getElementById('collection-body-content');
      if (bodyContent) {
        bodyContent.innerHTML = renderFilteredCollection();
        bindCardClickEvents(screen);
      }
    });
  }

  const btnClearSearch = document.getElementById('btn-clear-collection-search');
  if (btnClearSearch) {
    btnClearSearch.addEventListener('click', () => {
      collectionSearchQuery = '';
      renderCollection();
    });
  }

  // 🏷️ 카테고리 필터 버튼 이벤트
  const catBtns = screen.querySelectorAll('.btn-collection-filter');
  catBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      collectionFilterCategory = btn.dataset.cat;
      renderCollection();
    });
  });
}

function bindCardClickEvents(container) {
  const unknownCards = container.querySelectorAll('.collection-card.is-unknown');
  unknownCards.forEach((card) => {
    card.addEventListener('click', () => {
      showToast(MESSAGES.FISH_UNKNOWN);
    });
  });

  const knownCards = container.querySelectorAll('.collection-card.is-known');
  knownCards.forEach((card) => {
    card.addEventListener('click', () => {
      const fishId = card.dataset.fishId;
      if (fishId) {
        showFishDetailModal(fishId);
      }
    });
  });
}

function renderFilteredCollection() {
  const query = (collectionSearchQuery || '').trim().toLowerCase();
  let list = [];

  if (collectionFilterCategory === 'all' || collectionFilterCategory === 'standard') {
    FISH.forEach((f) => list.push({ ...f, type: 'standard' }));
  }
  if (collectionFilterCategory === 'all' || collectionFilterCategory === 'hidden') {
    HIDDEN_FISH.forEach((f) => list.push({ ...f, type: 'hidden' }));
  }
  if (collectionFilterCategory === 'all' || collectionFilterCategory === 'mutation') {
    HYBRID_FISH.forEach((f) => list.push({ ...f, type: 'mutation' }));
  }
  if (collectionFilterCategory === 'all' || collectionFilterCategory === 'boss') {
    VORTEX_BOSSES.forEach((f) => list.push({ ...f, type: 'boss' }));
  }

  if (query) {
    list = list.filter((item) => {
      const nameMatch = (item.name || '').toLowerCase().includes(query);
      const descMatch = (item.desc || '').toLowerCase().includes(query);
      const rarityMatch = (item.rarity || '').toLowerCase().includes(query);
      return nameMatch || descMatch || rarityMatch;
    });
  }

  if (list.length === 0) {
    return `
      <div style="text-align: center; padding: 48px 16px; background: #ffffff; border-radius: var(--radius-lg); margin-top: 12px; border: 1.5px dashed #cbd5e1;">
        <div style="font-size: 42px; margin-bottom: 8px;">🔍</div>
        <div style="font-weight: 800; font-size: 15px; color: #475569;">일치하는 물고기를 찾을 수 없습니다.</div>
        <div style="font-size: 12px; color: #94a3b8; margin-top: 4px;">다른 검색어나 카테고리를 선택해보세요.</div>
      </div>
    `;
  }

  return `
    <div style="margin-top: 12px;">
      <div style="font-size: 13px; font-weight: 800; color: #047857; margin-bottom: 10px;">
        검색 결과: 총 ${list.length}마리
      </div>
      <div class="collection-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(95px, 1fr)); gap: 8px;">
        ${list.map((item) => {
          if (item.type === 'mutation') {
            return renderMutationCard(item);
          } else if (item.type === 'hidden') {
            return renderHiddenFishCard(item);
          } else if (item.type === 'boss') {
            const isDefeated = state.defeatedBosses && state.defeatedBosses[item.id];
            return `
              <div class="collection-card ${isDefeated ? 'is-known' : 'is-unknown'}" data-fish-id="${item.id}" style="cursor: pointer; padding: 10px 6px; text-align: center; border-radius: var(--radius-md); background: ${isDefeated ? '#f5f3ff' : '#f1f5f9'}; border: 1.5px solid ${isDefeated ? '#c4b5fd' : '#cbd5e1'};">
                <div style="font-size: 32px;">${isDefeated ? item.emoji : '❓'}</div>
                <div style="font-size: 12px; font-weight: 800; color: ${isDefeated ? '#5b21b6' : '#94a3b8'}; margin-top: 4px;">${isDefeated ? item.name : '???'}</div>
                <div style="font-size: 10px; color: #a855f7; font-weight: 700; margin-top: 2px;">🌀 레이드 보스</div>
              </div>
            `;
          } else {
            return renderFishCard(item);
          }
        }).join('')}
      </div>
    </div>
  `;
}

function renderRegionSection(region) {
  const isUnlocked = state.unlockedRegions && state.unlockedRegions.includes(region.id);
  const regionFish = FISH.filter((f) => f.region === region.id);
  const caughtInRegion = regionFish.filter((f) => state.collection && state.collection[f.id]).length;
  const isClaimed = state.claimedRegionRewards && state.claimedRegionRewards.includes(region.id);
  const isCompleted = caughtInRegion >= 10;

  let rewardBadge = '';
  if (isClaimed) {
    rewardBadge = `<span class="collection-reward-tag is-claimed">✅ 보상 수령 완료</span>`;
  } else if (isCompleted) {
    rewardBadge = `
      <button class="btn-primary btn-claim-region-reward" data-region-id="${region.id}" style="height: 32px; font-size: 12px; padding: 0 12px; background: linear-gradient(135deg, #f59e0b, #ef4444); border: none; font-weight: 700; box-shadow: 0 2px 8px rgba(245, 158, 11, 0.4); animation: pulse 1.5s infinite;">
        🎁 10종 완성! 보상+복권 받기
      </button>
    `;
  } else {
    rewardBadge = `<span class="collection-reward-tag">완성 시 ${formatGold(region.completeReward)}G + 🎟️ 복권</span>`;
  }

  return `
    <div class="collection-region-group">
      <div class="collection-region-header">
        <div class="t-card-title">
          ${region.name} ${!isUnlocked ? '🔒' : ''}
          <span class="collection-region-count tabular-nums" style="${isCompleted ? 'color: #10b981; font-weight: 800;' : ''}">${caughtInRegion}/10</span>
        </div>
        ${rewardBadge}
      </div>

      <div class="collection-grid">
        ${regionFish.map((fish) => renderFishCard(fish)).join('')}
      </div>
    </div>
  `;
}

function renderFishCard(fish) {
  const record = state.collection ? state.collection[fish.id] : null;

  if (!record) {
    return `
      <div class="collection-card is-unknown" data-fish-id="${fish.id}">
        <div class="collection-card-emoji-box" style="opacity: 0.35; background: #f8fafc;">❓</div>
        <div class="collection-card-name t-body-sm" style="color: #94a3b8;">???</div>
      </div>
    `;
  }

  const rarity = RARITIES[fish.rarity] || RARITIES.common;
  const cardClass = `rarity-${fish.rarity}-card`;
  const crownBadge = record.crown ? '<span class="collection-crown-badge" title="최대 크기 95% 이상 황금 왕관!">👑</span>' : '';
  const themeClass = `theme-${fish.region || 'lake'}`;

  // 어종 카테고리 태그 식별
  const familyTag =
    ['whale_shark', 'greenland_shark', 'sturgeon', 'magma_shark', 'galaxy_whale', 'white_whale'].includes(fish.id) ? '거대수' :
    ['squid', 'giant_octopus', 'vampire_squid', 'inferno_octopus'].includes(fish.id) ? '두족류' :
    ['glacier_crab', 'pearl_clam', 'ember_crab', 'mantis_shrimp'].includes(fish.id) ? '갑각/조개' :
    ['eel', 'gulper_eel', 'snakehead', 'lava_eel', 'blackhole_eel'].includes(fish.id) ? '장어/포식' :
    ['star_fish', 'plasma_jelly', 'supernova_fish', 'starlight_squid'].includes(fish.id) ? '성운 생명체' :
    ['blue_dragon', 'pulsar_beast', 'cosmic_leviathan', 'salamander_king'].includes(fish.id) ? '환상종' :
    ['minnow', 'crucian', 'bluegill', 'dace', 'pale_chub', 'icefish'].includes(fish.id) ? '소형 담수어' :
    '어류';

  return `
    <div class="collection-card is-known ${cardClass}" data-fish-id="${fish.id}">
      <span class="collection-card-count-badge tabular-nums">${record.count}회</span>
      ${crownBadge}
      <div class="collection-card-emoji-box ${themeClass}">
        ${getFishSvg(fish.id, 56)}
      </div>
      <div class="collection-card-name t-body-sm" style="font-weight: 800; text-align: center; margin: 2px 0;">${fish.name}</div>
      <div style="display: flex; gap: 4px; align-items: center; justify-content: center; width: 100%;">
        <span class="fish-family-tag">${familyTag}</span>
        <span class="badge-rarity rarity-${fish.rarity}" style="font-size: 10px; padding: 1px 6px;">${rarity.name}</span>
      </div>
    </div>
  `;
}

// 🌀 보스 레이드 도감 섹션 렌더링
function renderBossRaidSection() {
  const bosses = VORTEX_BOSSES || [];
  const defeatedCount = Object.keys(state.defeatedBosses || {}).length;

  return `
    <div class="collection-region-group" style="border: 2px solid #7c3aed; border-radius: var(--radius-lg); padding: var(--space-sm); background: linear-gradient(180deg, #f5f3ff 0%, #ffffff 100%); margin-bottom: var(--space-md);">
      <div class="collection-region-header" style="flex-wrap: wrap; gap: 8px;">
        <div class="t-card-title" style="color: #5b21b6; display: flex; align-items: center; gap: 6px;">
          🌀 차원 소용돌이 보스 도감
          <span class="collection-region-count tabular-nums" style="color: #7c3aed; font-weight: 800;">${defeatedCount}/${bosses.length}</span>
        </div>
        <span class="collection-reward-tag" style="background: #ede9fe; color: #6d28d9; border-color: #c4b5fd;">
          레이드 제압 증표 👑
        </span>
      </div>

      <!-- 보스 도감 마일스톤 달성 보상 패널 -->
      <div style="display: flex; gap: 8px; overflow-x: auto; padding: 10px 4px 12px 4px; margin-bottom: 8px; -webkit-overflow-scrolling: touch;">
        ${BOSS_REWARDS.map((rew) => {
          const isClaimed = state.claimedBossRewards && state.claimedBossRewards.includes(rew.count);
          const canClaim = defeatedCount >= rew.count && !isClaimed;
          return `
            <div style="flex: 0 0 160px; background: #ffffff; border-radius: 10px; border: 1.5px solid ${isClaimed ? '#cbd5e1' : canClaim ? '#7c3aed' : '#e2e8f0'}; padding: 8px 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); text-align: center;">
              <div style="font-size: 11px; font-weight: 800; color: #7c3aed;">보스 ${rew.count}종 토벌</div>
              <div style="font-size: 13px; font-weight: 700; color: #1e293b; margin: 2px 0;">${rew.title}</div>
              <div style="font-size: 11px; color: #d97706; font-weight: 800; margin-bottom: 6px;">+${formatGold(rew.gold)}G</div>
              ${
                isClaimed
                  ? `<span style="font-size: 11px; color: #94a3b8; font-weight: 700;">수령 완료</span>`
                  : canClaim
                  ? `<button class="btn-claim-boss-reward btn-primary" data-count="${rew.count}" style="height: 26px; font-size: 11px; padding: 0 8px; width: 100%; background: #7c3aed; animation: pulse 1.5s infinite;">수령하기</button>`
                  : `<span style="font-size: 11px; color: #94a3b8;">${defeatedCount}/${rew.count}</span>`
              }
            </div>
          `;
        }).join('')}
      </div>

      <div class="collection-grid">
        ${bosses.map((boss) => renderBossCard(boss)).join('')}
      </div>
    </div>
  `;
}

function renderBossCard(boss) {
  const record = state.defeatedBosses ? state.defeatedBosses[boss.id] : null;

  if (!record) {
    return `
      <div class="collection-card is-unknown" style="border: 1px dashed #c4b5fd; min-height: 145px;">
        <div class="collection-card-emoji-box" style="opacity: 0.35; background: #ede9fe; font-size: 32px;">❓</div>
        <div class="collection-card-name t-body-sm" style="color: #8b5cf6;">미확인 보스</div>
      </div>
    `;
  }

  return `
    <div class="collection-card is-known rarity-mythic-card" style="min-height: 145px; border: 2px solid #7c3aed; background: linear-gradient(180deg, #ffffff 60%, rgba(124, 58, 237, 0.1) 100%);">
      <span class="collection-card-count-badge tabular-nums" style="background: #7c3aed; color: #fff;">${record.count}회 격퇴</span>
      <div class="collection-card-emoji-box" style="background: radial-gradient(circle, #ede9fe 0%, #ddd6fe 100%);">
        ${getFishSvg(boss.id, 56)}
      </div>
      <div class="collection-card-name t-body-sm" style="font-weight: 800; color: #4c1d95; text-align: center;">${boss.name}</div>
      <span class="badge-rarity rarity-mythic" style="margin-top: 2px;">보스 레이드</span>
    </div>
  `;
}

// 🧬 100종 돌연변이 생체 도감 섹션 렌더링
function renderMutationSection() {
  const muts = HYBRID_FISH || [];
  const discoveredCount = Object.keys(state.mutationCollection || {}).length;

  return `
    <div class="collection-region-group" style="border: 2px solid #10b981; border-radius: var(--radius-lg); padding: var(--space-sm); background: linear-gradient(180deg, #ecfdf5 0%, #ffffff 100%); margin-bottom: var(--space-md);">
      <div class="collection-region-header" style="flex-wrap: wrap; gap: 8px;">
        <div class="t-card-title" style="color: #065f46; display: flex; align-items: center; gap: 6px;">
          🧬 돌연변이 생체 도감
          <span class="collection-region-count tabular-nums" style="color: #059669; font-weight: 800;">${discoveredCount}/100</span>
        </div>
        <span class="collection-reward-tag" style="background: #d1fae5; color: #047857; border-color: #6ee7b7;">
          생체 연구소 융합종 🔬
        </span>
      </div>

      <!-- 돌연변이 100종 마일스톤 달성 보상 패널 -->
      <div style="display: flex; gap: 8px; overflow-x: auto; padding: 10px 4px 12px 4px; margin-bottom: 8px; -webkit-overflow-scrolling: touch;">
        ${MUTATION_REWARDS.map((rew) => {
          const isClaimed = state.claimedMutationRewards && state.claimedMutationRewards.includes(rew.count);
          const canClaim = discoveredCount >= rew.count && !isClaimed;
          return `
            <div style="flex: 0 0 160px; background: #ffffff; border-radius: 10px; border: 1.5px solid ${isClaimed ? '#cbd5e1' : canClaim ? '#10b981' : '#e2e8f0'}; padding: 8px 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.05); text-align: center;">
              <div style="font-size: 11px; font-weight: 800; color: #059669;">변이 ${rew.count}종 수집</div>
              <div style="font-size: 13px; font-weight: 700; color: #1e293b; margin: 2px 0;">${rew.title}</div>
              <div style="font-size: 11px; color: #059669; font-weight: 800; margin-bottom: 6px;">+${formatGold(rew.gold)}G</div>
              ${
                isClaimed
                  ? `<span style="font-size: 11px; color: #94a3b8; font-weight: 700;">수령 완료</span>`
                  : canClaim
                  ? `<button class="btn-claim-mutation-reward btn-primary" data-count="${rew.count}" style="height: 26px; font-size: 11px; padding: 0 8px; width: 100%; background: #059669; animation: pulse 1.5s infinite;">수령하기</button>`
                  : `<span style="font-size: 11px; color: #94a3b8;">${discoveredCount}/${rew.count}</span>`
              }
            </div>
          `;
        }).join('')}
      </div>

      <div class="collection-grid">
        ${muts.map((mut) => renderMutationCard(mut)).join('')}
      </div>
    </div>
  `;
}

function renderMutationCard(mut) {
  const count = state.mutationCollection ? (state.mutationCollection[mut.id] || 0) : 0;

  if (count <= 0) {
    return `
      <div class="collection-card is-unknown" style="border: 1px dashed #a7f3d0; min-height: 145px;">
        <div class="collection-card-emoji-box" style="opacity: 0.35; background: #ecfdf5; font-size: 32px;">❓</div>
        <div class="collection-card-name t-body-sm" style="color: #10b981;">미발견 변이</div>
      </div>
    `;
  }

  const rarityMeta = RARITIES[mut.rarity] || RARITIES.common;
  const cardClass = `rarity-${mut.rarity}-card`;

  return `
    <div class="collection-card is-known ${cardClass}" data-fish-id="${mut.id}" style="min-height: 145px; cursor: pointer;">
      <span class="collection-card-count-badge tabular-nums" style="background: #059669; color: #fff;">${count}회 융합</span>
      <div class="collection-card-emoji-box" style="background: radial-gradient(circle, #ecfdf5 0%, #d1fae5 100%);">
        ${getFishSvg(mut.id, 50)}
      </div>
      <div class="collection-card-name t-body-sm" style="font-weight: 800; color: #065f46; text-align: center;">${mut.name}</div>
      <span class="badge-rarity rarity-${mut.rarity}" style="margin-top: 2px;">${rarityMeta.name}</span>
    </div>
  `;
}

// 🤫 40종 비밀 히든 도감 섹션 렌더링 (서식지/출현조건 철저히 비공개)
function renderHiddenFishSection() {
  const caughtHiddenCount = HIDDEN_FISH.filter((f) => state.collection && state.collection[f.id]).length;

  return `
    <div class="collection-region-group" style="border: 2px dashed #a855f7; border-radius: var(--radius-lg); padding: var(--space-sm); background: linear-gradient(180deg, #faf5ff 0%, #ffffff 100%);">
      <div class="collection-region-header">
        <div class="t-card-title" style="color: #7e22ce; display: flex; align-items: center; gap: 6px;">
          🤫 미지의 비밀 히든 도감
          <span class="collection-region-count tabular-nums" style="color: #9333ea; font-weight: 800;">${caughtHiddenCount}/40</span>
        </div>
        <span class="collection-reward-tag" style="background: #f3e8ff; color: #7e22ce; border-color: #d8b4fe;">
          출현 조건: 일급 비밀 🔒
        </span>
      </div>

      <div class="collection-grid">
        ${HIDDEN_FISH.map((fish) => renderHiddenFishCard(fish)).join('')}
      </div>
    </div>
  `;
}

function renderHiddenFishCard(fish) {
  const record = state.collection ? state.collection[fish.id] : null;

  if (!record) {
    return `
      <div class="collection-card is-unknown" data-fish-id="${fish.id}" style="border: 1px dashed #d8b4fe;">
        <div class="collection-card-emoji-box" style="opacity: 0.35; background: #faf5ff;">❓</div>
        <div class="collection-card-name t-body-sm" style="color: #a855f7;">비밀 생명체</div>
      </div>
    `;
  }

  const rarity = RARITIES[fish.rarity] || RARITIES.legendary;
  const cardClass = fish.rarity === 'mythic' ? 'rarity-mythic-card' : 'rarity-legendary-card';
  const crownBadge = record.crown ? '<span class="collection-crown-badge" title="최대 크기 95% 이상 황금 왕관!">👑</span>' : '';

  return `
    <div class="collection-card is-known ${cardClass}" data-fish-id="${fish.id}">
      <span class="collection-card-count-badge tabular-nums">${record.count}회</span>
      ${crownBadge}
      <div class="collection-card-emoji-box theme-timewarp">
        ${getFishSvg(fish.id, 46)}
      </div>
      <div class="collection-card-name t-body-sm" style="font-weight: 700; color: #6b21a8;">${fish.name}</div>
      <span class="fish-family-tag" style="background: #f3e8ff; color: #7e22ce;">비밀 히든</span>
      <span class="badge-rarity rarity-${fish.rarity}" style="margin-top: 2px;">${rarity.name}</span>
    </div>
  `;
}

// 럭셔리 수족관 상세 모달 (3D 아쿠아리움 뷰어 리마스터)
function showFishDetailModal(fishId) {
  let fish = getFishMeta(fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES);
  let isHidden = HIDDEN_FISH.some((f) => f.id === fishId);
  const record = state.collection ? state.collection[fishId] : null;
  if (!fish || !record) return;

  const region = isHidden ? { name: '🤫 알 수 없음 (일급 비밀)' } : (REGIONS.find((r) => r.id === fish.region) || REGIONS[0]);
  const rarity = RARITIES[fish.rarity] || RARITIES.common;
  const dateStr = record.firstCaughtAt
    ? new Date(record.firstCaughtAt).toLocaleDateString('ko-KR', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).replace(/\. /g, '.').replace(/\.$/, '')
    : '-';

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const crownText = record.crown ? '👑 황금 왕관 (최대치 달성!)' : '일반 등급';

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-detail-scrim">
      <div class="modal-dialog ${fish.rarity === 'mythic' ? 'is-mythic' : fish.rarity === 'legendary' ? 'is-legendary' : ''}" style="max-width: 380px;">
        <div class="modal-content" style="padding: 0; text-align: center; border-radius: var(--radius-lg); overflow: hidden; background: #ffffff;">
          <!-- 아쿠아리움 수조 뷰어 헤더 -->
          <div style="background: radial-gradient(circle at 50% 40%, #0284c7 0%, #0369a1 50%, #0f172a 100%); padding: 36px 16px 24px 16px; position: relative; overflow: hidden; box-shadow: inset 0 -10px 20px rgba(0,0,0,0.3);">
            <div style="position: absolute; inset: 0; background: radial-gradient(circle at 30% 20%, rgba(255,255,255,0.18) 0%, transparent 60%); pointer-events: none;"></div>
            <div style="display: flex; justify-content: center; align-items: center; filter: drop-shadow(0 12px 24px rgba(0,0,0,0.5)); animation: fish-swim-struggle 1.5s infinite alternate ease-in-out;">
              ${getFishSvg(fish.id, 140)}
            </div>
            ${record.crown ? '<span style="position: absolute; top: 12px; right: 14px; font-size: 24px; filter: drop-shadow(0 0 10px #f59e0b);">👑</span>' : ''}
          </div>

          <div style="padding: var(--space-lg);">
            <div class="t-display" style="font-size: 24px; font-weight: 800; color: #0f172a;">${fish.name}</div>
            <div style="margin: 8px 0 12px 0;">
              <span class="badge-rarity rarity-${fish.rarity}" style="font-size: 12px; padding: 3px 12px;">${rarity.name} 어종</span>
            </div>
            <div class="t-body-sm" style="color: #475569; margin-bottom: var(--space-md); line-height: 1.5; background: #f8fafc; padding: 10px 14px; border-radius: var(--radius-md); border: 1px solid #e2e8f0;">
              ${fish.desc}
            </div>

            <div class="modal-info-list" style="text-align: left; width: 100%; border: 1px solid #e2e8f0; border-radius: var(--radius-md); padding: 8px 14px; background: #ffffff;">
              <div class="modal-info-row" style="padding: 6px 0; border-bottom: 1px solid #f1f5f9;">
                <span class="t-body-sm" style="color: #64748b;">주요 서식지</span>
                <span class="t-body-sm" style="font-weight: 700; color: #0284c7;">${region.name}</span>
              </div>
              <div class="modal-info-row" style="padding: 6px 0; border-bottom: 1px solid #f1f5f9;">
                <span class="t-body-sm" style="color: #64748b;">총 포획 수</span>
                <span class="t-body-sm tabular-nums" style="font-weight: 700;">${record.count} 마리</span>
              </div>
              <div class="modal-info-row" style="padding: 6px 0; border-bottom: 1px solid #f1f5f9;">
                <span class="t-body-sm" style="color: #64748b;">최대 크기 기록</span>
                <span class="t-body-sm tabular-nums" style="font-weight: 800; color: #ea580c;">${record.maxSize.toFixed(1)} cm</span>
              </div>
              <div class="modal-info-row" style="padding: 6px 0; border-bottom: 1px solid #f1f5f9;">
                <span class="t-body-sm" style="color: #64748b;">체급 등급</span>
                <span class="t-body-sm" style="font-weight: 700; color: #f59e0b;">${crownText}</span>
              </div>
              <div class="modal-info-row" style="padding: 6px 0;">
                <span class="t-body-sm" style="color: #64748b;">최초 낚은 일자</span>
                <span class="t-body-sm tabular-nums" style="color: #94a3b8;">${dateStr}</span>
              </div>
            </div>

            <button id="btn-close-detail" class="btn-primary modal-action-btn" style="margin-top: var(--space-md); width: 100%; height: 44px; font-weight: 800;">확인</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const btnClose = document.getElementById('btn-close-detail');
  btnClose.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
}

// 실시간 미끼 등급별 출현 확률표 모달 (도감 스포일러 완벽 방지)
export function showRatesModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const currentBait = BAITS[state.selectedBait] || BAITS.basic;
  const currentRegion = REGIONS.find((r) => r.id === state.currentRegion) || REGIONS[0];

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-rates-scrim">
      <div class="modal-dialog" style="max-height: 85vh; display: flex; flex-direction: column;">
        <div class="modal-top-block block-lilac" style="padding: var(--space-md);">
          <div class="t-eyebrow">DROP RATES</div>
          <div class="t-headline" style="font-size: 20px;">등급별 출현 확률표</div>
          <div class="t-subhead" style="font-size: 13px;">현재: ${currentRegion.name} · ${currentBait.name}</div>
        </div>
        
        <div class="modal-content" style="padding: var(--space-md); overflow-y: auto; flex: 1;">
          <div style="width: 100%; margin-bottom: var(--space-md);">
            <div class="t-card-title" style="font-size: 14px; margin-bottom: 8px;">[미끼 등급별 확률]</div>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: var(--color-surface-soft); border-radius: 8px; border: 1px solid var(--color-hairline);">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="badge-rarity rarity-common">일반</span>
                  <span class="t-body-sm" style="font-weight: 700;">일반 등급 어종</span>
                </div>
                <span class="t-body tabular-nums" style="font-weight: 800; font-size: 15px;">${currentBait.weights.common}%</span>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: var(--color-surface-soft); border-radius: 8px; border: 1px solid var(--color-hairline);">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="badge-rarity rarity-rare">희귀</span>
                  <span class="t-body-sm" style="font-weight: 700;">희귀 등급 어종</span>
                </div>
                <span class="t-body tabular-nums" style="font-weight: 800; font-size: 15px; color: #0284c7;">${currentBait.weights.rare}%</span>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: var(--color-surface-soft); border-radius: 8px; border: 1px solid var(--color-hairline);">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="badge-rarity rarity-epic">영웅</span>
                  <span class="t-body-sm" style="font-weight: 700;">영웅 등급 어종</span>
                </div>
                <span class="t-body tabular-nums" style="font-weight: 800; font-size: 15px; color: #7c3aed;">${currentBait.weights.epic}%</span>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: var(--color-surface-soft); border-radius: 8px; border: 1px solid var(--color-hairline);">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="badge-rarity rarity-legendary">전설</span>
                  <span class="t-body-sm" style="font-weight: 700;">전설 등급 어종</span>
                </div>
                <span class="t-body tabular-nums" style="font-weight: 800; font-size: 15px; color: #ca8a04;">${currentBait.weights.legendary}%</span>
              </div>

              <div style="display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: linear-gradient(90deg, rgba(255,0,127,0.1), rgba(0,223,216,0.1)); border-radius: 8px; border: 1px solid #f472b6;">
                <div style="display: flex; align-items: center; gap: 8px;">
                  <span class="badge-rarity rarity-mythic">신화</span>
                  <span class="t-body-sm" style="font-weight: 800; color: #ec4899;">신화 등급 어종</span>
                </div>
                <span class="t-body tabular-nums" style="font-weight: 900; font-size: 16px; color: #ec4899;">${currentBait.weights.mythic || 0}%</span>
              </div>
            </div>
          </div>

          <div style="font-size: 12px; color: var(--color-subtext); text-align: center; margin-top: 8px; line-height: 1.5;">
            🔒 도감 수집의 기대감과 손맛을 위해 개별 물고기 이름은 직접 낚을 때까지 미공개 상태로 유지됩니다!
          </div>

          <button id="btn-close-rates" class="btn-primary modal-action-btn" style="margin-top: var(--space-md); width: 100%;">확인</button>
        </div>
      </div>
    </div>
  `;

  const btnClose = document.getElementById('btn-close-rates');
  btnClose.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
}

export function showKingCelebrationModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-king-scrim">
      <div class="modal-dialog">
        <div class="modal-top-block block-navy">
          <div style="font-size: 72px; line-height: 1;">👑</div>
        </div>
        <div class="modal-content" style="padding: var(--space-lg); text-align: center;">
          <div class="t-display" style="font-size: 26px; margin-bottom: var(--space-xs);">전설의 낚시왕 달성!</div>
          <div class="t-body" style="margin-bottom: var(--space-lg);">
            ${REGIONS.length}개 지역 ${FISH.length}종의 물고기를 모두 정복하셨습니다!<br />당신은 시공간을 초월한 진정한 바다의 신입니다!
          </div>
          <button id="btn-confirm-king" class="btn-primary modal-action-btn">확인</button>
        </div>
      </div>
    </div>
  `;

  const btnConfirm = document.getElementById('btn-confirm-king');
  btnConfirm.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
}

// 수족관 물고기 관리 모달 (판매하기 / 방생하기)
function showAquariumFishActionModal(aquariumId) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const target = (state.aquarium || []).find((f) => f.id === aquariumId);
  if (!target) return;

  const meta = getFishMeta(target.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || target;
  const rarityMeta = RARITIES[target.rarity] || RARITIES.common;
  const price = target.price || 10;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-aquarium-action-scrim">
      <div class="modal-dialog">
        <div class="modal-top-block block-mint" style="display: flex; justify-content: center; align-items: center; padding: var(--space-md);">
          ${getFishSvg(target.fishId, 80)}
        </div>
        <div class="modal-content" style="padding: var(--space-lg); text-align: center;">
          <div class="t-headline" style="margin-bottom: 4px;">${meta.name}</div>
          <div style="margin-bottom: var(--space-sm);">
            <span class="badge-rarity rarity-${target.rarity}">${rarityMeta.name}</span>
            <span class="t-body-sm tabular-nums" style="margin-left: 6px;">${target.size ? target.size.toFixed(1) : '0.0'}cm</span>
          </div>

          <div class="modal-info-list" style="margin-bottom: var(--space-md); text-align: left;">
            <div class="modal-info-row">
              <span class="t-body-sm">판매 예상가</span>
              <span class="t-card-title tabular-nums" style="color: #0284c7;">+${formatGold(price)}G</span>
            </div>
            <div class="modal-info-row">
              <span class="t-body-sm">수족관 방출 효과</span>
              <span class="t-body-sm" style="color: var(--color-subtext);">수조 슬롯 1칸 확보</span>
            </div>
          </div>

          <div style="display: flex; gap: 8px; width: 100%; margin-bottom: 8px;">
            <button id="btn-aq-sell" class="btn-primary" style="flex: 1; height: 42px; background: #0284c7; border: none; font-size: 14px;">
              🪙 ${formatGold(price)}G에 판매
            </button>
            <button id="btn-aq-release" class="btn-secondary" style="flex: 1; height: 42px; font-size: 14px; background: #f1f5f9; color: #475569;">
              🌊 자연으로 방생
            </button>
          </div>
          <button id="btn-aq-cancel" class="btn-secondary modal-action-btn" style="width: 100%;">취소</button>
        </div>
      </div>
    </div>
  `;

  const btnSell = document.getElementById('btn-aq-sell');
  const btnRelease = document.getElementById('btn-aq-release');
  const btnCancel = document.getElementById('btn-aq-cancel');

  if (btnSell) {
    btnSell.addEventListener('click', () => {
      const res = sellFishFromAquarium(aquariumId);
      if (res.ok) {
        showToast(`🪙 ${meta.name}을(를) 수족관에서 꺼내 ${formatGold(res.price)}G에 판매했습니다!`);
        modalRoot.innerHTML = '';
        renderCollection();
      } else {
        showToast(res.error || '판매에 실패했습니다.');
      }
    });
  }

  if (btnRelease) {
    btnRelease.addEventListener('click', () => {
      releaseFishFromAquarium(aquariumId);
      showToast(`🌊 ${meta.name}을(를) 자연으로 돌려보냈습니다.`);
      modalRoot.innerHTML = '';
      renderCollection();
    });
  }

  if (btnCancel) {
    btnCancel.addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  }
}

// 🎟️ 황금 행운 복권 스크래치 모달
export function triggerLotteryClaim(regionId) {
  const result = claimRegionReward(regionId);
  if (!result) return;

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const { regionName, baseGold, lottery, totalGold } = result;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-lottery-scrim">
      <div class="modal-dialog">
        <div class="modal-top-block block-gold" style="background: linear-gradient(135deg, #f59e0b, #d97706); color: #fff; padding: var(--space-md); text-align: center;">
          <div style="font-size: 52px; line-height: 1; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.3));">🎟️</div>
          <div class="t-eyebrow" style="color: #fef08a; margin-top: 4px;">LUCKY GOLD LOTTERY</div>
          <div class="t-headline" style="color: #fff; font-size: 22px;">황금 스크래치 복권</div>
        </div>
        <div class="modal-content" style="padding: var(--space-lg); text-align: center;">
          <div class="t-body-sm" style="color: var(--color-subtext); margin-bottom: 8px;">
            🎉 [${regionName}] 10종 물고기 정복 축하 선물!
          </div>

          <!-- 복권 스크래치 카드 영역 -->
          <div class="lottery-scratch-card" id="lottery-card">
            <div class="lottery-hidden-content">
              <div class="lottery-rank-tag" style="color: ${lottery.color};">${lottery.name}</div>
              <div class="lottery-prize-gold tabular-nums">+${formatGold(lottery.gold)}G</div>
              <div class="lottery-prize-item">🎁 ${lottery.baitName} +${lottery.baitCount}개 추가 지급!</div>
            </div>
            <div class="lottery-scratch-cover" id="lottery-cover">
              <div class="scratch-finger-icon">✨</div>
              <div style="font-size: 14px; font-weight: 800; color: #fff; text-shadow: 0 1px 3px rgba(0,0,0,0.5);">
                여기를 터치하여 긁어보세요!
              </div>
            </div>
          </div>

          <!-- 기본 보상 내역 (긁기 전에는 합산 금액 스포 방지!) -->
          <div class="modal-info-list" style="margin-top: var(--space-md); text-align: left;">
            <div class="modal-info-row">
              <span class="t-body-sm">지역 도감 기본 상금</span>
              <span class="t-body-sm tabular-nums" style="font-weight: 700;">+${formatGold(baseGold)}G</span>
            </div>
            <div class="modal-info-row">
              <span class="t-body-sm">복권 당첨 상금</span>
              <span id="lottery-row-prize" class="t-body-sm tabular-nums" style="color: #64748b; font-weight: 700;">❓ 복권을 긁어 확인하세요</span>
            </div>
            <div class="modal-info-row">
              <span class="t-body-sm">최종 획득 합계</span>
              <span id="lottery-row-total" class="t-card-title tabular-nums" style="color: #10b981;">❓ ??? G</span>
            </div>
          </div>

          <button id="btn-lottery-confirm" class="btn-primary modal-action-btn" style="width: 100%; margin-top: var(--space-md); opacity: 0.5; pointer-events: none;">
            복권을 먼저 긁어주세요
          </button>
        </div>
      </div>
    </div>
  `;

  const cover = document.getElementById('lottery-cover');
  const btnConfirm = document.getElementById('btn-lottery-confirm');
  const rowPrize = document.getElementById('lottery-row-prize');
  const rowTotal = document.getElementById('lottery-row-total');
  let isScratched = false;

  if (cover) {
    cover.addEventListener('click', () => {
      if (isScratched) return;
      isScratched = true;
      cover.classList.add('is-scratched');

      // 스크래치 후에 비로소 당첨금과 총합 금액 공개!
      if (rowPrize) {
        rowPrize.style.color = lottery.color;
        rowPrize.textContent = `+${formatGold(lottery.gold)}G (${lottery.name})`;
      }
      if (rowTotal) {
        rowTotal.textContent = `+${formatGold(totalGold)}G`;
      }
      if (btnConfirm) {
        btnConfirm.style.opacity = '1';
        btnConfirm.style.pointerEvents = 'auto';
        btnConfirm.textContent = '보상 모두 받기';
      }

      showToast(`🎉 축하합니다! [${lottery.name}]에 당첨되었습니다!`);
    });
  }

  if (btnConfirm) {
    btnConfirm.addEventListener('click', () => {
      modalRoot.innerHTML = '';
      renderCollection();
    });
  }
}

// 🎨 수족관 인테리어 & 유물 꾸미기 모달
function showAquariumDecorModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const currentThemeId = state.aquariumTheme || 'default';
  const ownedThemes = state.ownedAquariumThemes || ['default'];
  const placedDecors = state.aquariumDecors || [];
  const ownedDecors = state.ownedAquariumDecors || [];
  const { boostMultiplier, maxLimit } = getAquariumDecorBoost();
  const boostPercent = Math.round((boostMultiplier - 1) * 100);

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="decor-modal-scrim">
      <div class="modal-content color-block block-pink" style="max-height: 85vh; overflow-y: auto; max-width: 420px; padding: 20px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">AQUARIUM DECOR</div>
          <button id="btn-close-decor-modal" class="btn-icon" style="background: rgba(0,0,0,0.1);">✕</button>
        </div>
        <div class="t-headline" style="color: #831843;">🎨 수족관 인테리어 & 유물</div>
        <div class="t-subhead">테마와 유물 장식품을 배치하여 관람료와 보관 한도를 대폭 높이세요!</div>

        <!-- 부스트 현황 배너 -->
        <div style="background: #ffffff; border-radius: var(--radius-md); padding: 12px; margin: 12px 0; border: 1.5px solid #fbcfe8; display: flex; justify-content: space-around; text-align: center;">
          <div>
            <div style="font-size: 11px; color: #9d174d; font-weight: 700;">총 관람료 부스트</div>
            <div style="font-size: 18px; font-weight: 900; color: #db2777;" class="tabular-nums">+${boostPercent}%</div>
          </div>
          <div style="width: 1px; background: #fbcfe8;"></div>
          <div>
            <div style="font-size: 11px; color: #9d174d; font-weight: 700;">최대 보관 한도</div>
            <div style="font-size: 18px; font-weight: 900; color: #059669;" class="tabular-nums">${formatGold(maxLimit)}G</div>
          </div>
        </div>

        <!-- 수조 테마 선택 -->
        <div style="font-size: 13px; font-weight: 800; color: #831843; margin-bottom: 8px;">🌌 수조 배경 테마</div>
        <div style="display: flex; flex-direction: column; gap: 8px; margin-bottom: 18px;">
          ${AQUARIUM_THEMES.map((theme) => {
            const isOwned = ownedThemes.includes(theme.id);
            const isApplied = currentThemeId === theme.id;
            return `
              <div style="padding: 10px; border-radius: var(--radius-md); background: #ffffff; border: 2px solid ${isApplied ? '#db2777' : '#fbcfe8'}; display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <div style="font-weight: 800; font-size: 13px; color: #1e293b;">${theme.name} ${isApplied ? '<span style="color: #db2777; font-size: 11px;">[적용 중]</span>' : ''}</div>
                  <div style="font-size: 11px; color: #64748b; margin-top: 2px;">${theme.desc}</div>
                </div>
                <div>
                  ${
                    isApplied
                      ? `<button class="btn-primary" style="height: 32px; font-size: 11px; padding: 0 10px; background: #db2777;" disabled>사용 중</button>`
                      : isOwned
                      ? `<button class="btn-secondary btn-apply-theme" data-theme-id="${theme.id}" style="height: 32px; font-size: 11px; padding: 0 10px; background: #fdf2f8; color: #db2777; border-color: #f472b6;">적용하기</button>`
                      : `<button class="btn-primary btn-buy-theme" data-theme-id="${theme.id}" style="height: 32px; font-size: 11px; padding: 0 10px; background: #059669;">구매 (${formatGold(theme.price)}G)</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- 유물 및 장식품 목록 -->
        <div style="font-size: 13px; font-weight: 800; color: #831843; margin-bottom: 8px;">🪸 전시 유물 & 인테리어 소품</div>
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${AQUARIUM_DECORS.map((dec) => {
            const isOwned = ownedDecors.includes(dec.id);
            const isPlaced = placedDecors.includes(dec.id);
            return `
              <div style="padding: 10px; border-radius: var(--radius-md); background: #ffffff; border: 2px solid ${isPlaced ? '#059669' : '#e2e8f0'}; display: flex; justify-content: space-between; align-items: center;">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <div style="font-size: 28px;">${dec.emoji}</div>
                  <div>
                    <div style="font-weight: 800; font-size: 13px; color: #1e293b;">${dec.name}</div>
                    <div style="font-size: 11px; color: #059669; font-weight: 700; margin-top: 2px;">${dec.desc}</div>
                  </div>
                </div>
                <div>
                  ${
                    !isOwned
                      ? `<button class="btn-primary btn-buy-decor" data-decor-id="${dec.id}" style="height: 32px; font-size: 11px; padding: 0 10px; background: #059669;">구매 (${formatGold(dec.price)}G)</button>`
                      : isPlaced
                      ? `<button class="btn-secondary btn-toggle-decor" data-decor-id="${dec.id}" style="height: 32px; font-size: 11px; padding: 0 10px; background: #dcfce7; color: #15803d; border-color: #86efac; font-weight: 800;">전시 중 ✕</button>`
                      : `<button class="btn-secondary btn-toggle-decor" data-decor-id="${dec.id}" style="height: 32px; font-size: 11px; padding: 0 10px; background: #f1f5f9; color: #475569;">전시하기</button>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-decor-modal')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    renderCollection();
  });
  document.getElementById('decor-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'decor-modal-scrim') {
      modalRoot.innerHTML = '';
      renderCollection();
    }
  });

  // 테마 구매/적용
  modalRoot.querySelectorAll('.btn-buy-theme, .btn-apply-theme').forEach((btn) => {
    btn.addEventListener('click', () => {
      const themeId = btn.dataset.themeId;
      const res = setAquariumTheme(themeId);
      if (!res.ok) {
        showToast(res.error);
      } else {
        showToast(`🌌 수족관 테마가 [${res.theme.name}](으)로 변경되었습니다!`);
        showAquariumDecorModal();
      }
    });
  });

  // 소품 구매/토글
  modalRoot.querySelectorAll('.btn-buy-decor').forEach((btn) => {
    btn.addEventListener('click', () => {
      const decorId = btn.dataset.decorId;
      const res = buyAquariumDecor(decorId);
      if (!res.ok) {
        showToast(res.error);
      } else {
        showToast(`🪸 [${res.decor.name}]을(를) 구매하여 수족관에 배치했습니다!`);
        showAquariumDecorModal();
      }
    });
  });

  modalRoot.querySelectorAll('.btn-toggle-decor').forEach((btn) => {
    btn.addEventListener('click', () => {
      const decorId = btn.dataset.decorId;
      const res = toggleAquariumDecor(decorId);
      if (res.ok) {
        showAquariumDecorModal();
      }
    });
  });
}

// ========================================================
// 🐠 실시간 60fps Canvas 2D 수족관 어항 엔진
// ========================================================
let aqAnimId = null;
const aqBubbles = [];

function initAquariumLiveCanvas() {
  if (aqAnimId) {
    cancelAnimationFrame(aqAnimId);
    aqAnimId = null;
  }

  const tank = document.getElementById('aquarium-tank');
  const canvas = document.getElementById('aquarium-live-canvas');
  if (!tank || !canvas || typeof canvas.getContext !== 'function') return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  aqBubbles.length = 0;
  for (let i = 0; i < 16; i++) {
    aqBubbles.push({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3,
      speed: 0.08 + Math.random() * 0.14,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // 수조 터치 시 기포 생성 인터랙션
  tank.addEventListener('click', (e) => {
    const rect = tank.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ry = (e.clientY - rect.top) / Math.max(1, rect.height);
    for (let i = 0; i < 6; i++) {
      aqBubbles.push({
        x: rx + (Math.random() - 0.5) * 0.08,
        y: ry + (Math.random() - 0.5) * 0.06,
        r: 2 + Math.random() * 3.5,
        speed: 0.16 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
        temp: true,
      });
    }
    if (aqBubbles.length > 48) aqBubbles.splice(16, aqBubbles.length - 48);
  });

  let lastTime = performance.now();
  let elapsed = 0;

  function stepAquarium(now) {
    if (!document.getElementById('aquarium-live-canvas')) {
      aqAnimId = null;
      return;
    }
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    elapsed += dt;

    if (state.activeTab === 'collection') {
      const rect = tank.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        renderAquariumScene(ctx, rect.width, rect.height, dt, elapsed);
      }
    }
    aqAnimId = requestAnimationFrame(stepAquarium);
  }

  aqAnimId = requestAnimationFrame(stepAquarium);
}

function renderAquariumScene(ctx, w, h, dt, elapsed) {
  ctx.clearRect(0, 0, w, h);

  // 1. 수중 빛줄기 (God Rays)
  for (let i = 0; i < 4; i++) {
    const bx = w * (0.15 + i * 0.24) + Math.sin(elapsed * 0.6 + i) * 14;
    const grad = ctx.createLinearGradient(bx, 0, bx - 25, h);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(bx - 12, 0);
    ctx.lineTo(bx + 16, 0);
    ctx.lineTo(bx - 14, h);
    ctx.lineTo(bx - 52, h);
    ctx.closePath();
    ctx.fill();
  }

  // 2. 바닥 모래 언덕 & 일렁이는 수초
  ctx.fillStyle = 'rgba(245, 222, 179, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.quadraticCurveTo(w * 0.3, h - 22, w * 0.6, h - 10);
  ctx.quadraticCurveTo(w * 0.85, h - 2, w, h - 16);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(74, 222, 128, 0.35)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let s = 0; s < 5; s++) {
    const sx = w * (0.1 + s * 0.2);
    const sway = Math.sin(elapsed * 2 + s) * 8;
    ctx.beginPath();
    ctx.moveTo(sx, h);
    ctx.quadraticCurveTo(sx + sway, h - 24, sx + sway * 1.4, h - 42 - (s % 2) * 12);
    ctx.stroke();
  }

  // 3. 물리 기포 (Bubbles)
  for (let i = aqBubbles.length - 1; i >= 0; i--) {
    const b = aqBubbles[i];
    b.y -= b.speed * dt;
    b.x += Math.sin(elapsed * 3 + b.phase) * 0.0008;
    if (b.y < -0.05) {
      if (b.temp) {
        aqBubbles.splice(i, 1);
        continue;
      }
      b.y = 1.02;
      b.x = Math.random();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(b.x * w, b.y * h, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
