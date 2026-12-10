import {
  state,
  buyRod,
  equipRod,
  buyBait,
  buyBagUpgrade,
  buySpecialItem,
  getSpecialItemPrice,
  getRodEnhanceLevel,
  getRodEnhanceCost,
  enhanceRod,
  buyBoat,
  equipBoat,
} from './state.js';
import {
  RODS,
  ROD_ORDER,
  BAITS,
  BAIT_ORDER,
  BAG_UPGRADES,
  SPECIAL_ITEMS,
  BOATS,
  BOAT_ORDER,
  MESSAGES,
} from './data.js';
import { formatGold, formatMessage } from './utils.js';
import { showToast } from './ui.js';
import { updateFishingIndicators } from './fishing.js';

let activeShopTab = 'rod'; // 'rod', 'bait', 'bag'

export function renderShop() {
  const screen = document.getElementById('screen-shop');
  if (!screen) return;

  screen.innerHTML = `
    <div class="color-block block-lilac">
      <div class="t-eyebrow">SHOP</div>
      <div class="t-headline">상점</div>
      <div class="t-subhead">🪙 보유 ${formatGold(state.gold)}G</div>
    </div>

    <!-- 상점 탭 토글 (알약 5개) -->
    <div class="shop-tab-group">
      <button class="shop-tab-pill ${activeShopTab === 'rod' ? 'is-active' : ''}" data-shoptab="rod">낚싯대</button>
      <button class="shop-tab-pill ${activeShopTab === 'boat' ? 'is-active' : ''}" data-shoptab="boat">⛵ 낚싯배</button>
      <button class="shop-tab-pill ${activeShopTab === 'bait' ? 'is-active' : ''}" data-shoptab="bait">미끼</button>
      <button class="shop-tab-pill ${activeShopTab === 'special' ? 'is-active' : ''}" data-shoptab="special">특수 아이템</button>
      <button class="shop-tab-pill ${activeShopTab === 'bag' ? 'is-active' : ''}" data-shoptab="bag">가방</button>
    </div>

    <div class="shop-content-pane" id="shop-content">
      ${activeShopTab === 'rod'
      ? renderRodTab()
      : activeShopTab === 'boat'
        ? renderBoatTab()
        : activeShopTab === 'bait'
          ? renderBaitTab()
          : activeShopTab === 'special'
            ? renderSpecialTab()
            : renderBagTab()
    }
    </div>
  `;

  // 탭 토글 이벤트
  const tabPills = screen.querySelectorAll('.shop-tab-pill');
  tabPills.forEach((pill) => {
    pill.addEventListener('click', () => {
      activeShopTab = pill.dataset.shoptab;
      renderShop();
    });
  });

  // 버튼 이벤트 바인딩
  bindShopEvents(screen);
}

let hideOwnedEquip = false;

function renderRodTab() {
  const list = hideOwnedEquip ? ROD_ORDER.filter((id) => !state.ownedRods.includes(id)) : ROD_ORDER;
  return `
    <div style="display: flex; justify-content: flex-end; margin-bottom: 8px;">
      <button id="btn-toggle-unowned" class="btn-secondary" style="height: 30px; font-size: 11px; padding: 0 10px; ${hideOwnedEquip ? 'background: #0284c7; color: #fff; border-color: #0284c7;' : ''}">
        ${hideOwnedEquip ? '✅ 미보유만 보는 중' : '🔍 미보유 장비만 보기'}
      </button>
    </div>
    <div class="shop-list">
      ${list.length === 0 ? '<div class="t-body-sm" style="text-align:center; padding: 24px 0; color: #64748b;">모든 낚싯대를 보유 중입니다! 👑</div>' : list.map((id) => {
    const rod = RODS[id];
    const isOwned = state.ownedRods.includes(id);
    const isEquipped = state.equippedRod === id;
    const enhanceLvl = getRodEnhanceLevel(id);
    const enhanceCost = getRodEnhanceCost(id);

    let btnHtml = '';
    if (isEquipped) {
      btnHtml = `<button class="btn-secondary" disabled>장착 중</button>`;
    } else if (isOwned) {
      btnHtml = `<button class="btn-secondary btn-equip-rod" data-rod-id="${id}">장착</button>`;
    } else {
      btnHtml = `<button class="btn-primary btn-buy-rod" data-rod-id="${id}" style="height: 44px; padding: 0 var(--space-md); font-size: 14px;">구매 ${formatGold(rod.price)}G</button>`;
    }

    let enhanceBtnHtml = '';
    if (isOwned) {
      if (enhanceLvl >= 10) {
        enhanceBtnHtml = `<span class="badge-rarity rarity-mythic" style="font-size: 11px;">MAX +10강</span>`;
      } else {
        enhanceBtnHtml = `
          <button class="btn-primary btn-enhance-rod" data-rod-id="${id}" style="height: 34px; font-size: 12px; padding: 0 10px; background: #ea580c;">
            ⚡+${enhanceLvl + 1}강 (${formatGold(enhanceCost)}G)
          </button>
        `;
      }
    }

    return `
          <div class="shop-item-row ${enhanceLvl > 0 ? 'is-enhanced-rod' : ''}">
            <div class="shop-item-emoji">${rod.emoji}</div>
            <div class="shop-item-info">
              <div class="t-card-title">
                ${rod.name}
                ${enhanceLvl > 0 ? `<span style="color: #ea580c; font-weight: 900; margin-left: 4px;">+${enhanceLvl}강</span>` : ''}
              </div>
              <div class="t-body-sm">${rod.desc}</div>
              <div class="t-body-sm" style="color: var(--color-ink); opacity: 0.85;">
                🎯 조준각 ${(rod.trackingWidth + enhanceLvl * 2.5).toFixed(0)}° · ⚡ 스매시 기절 ${(rod.stunDuration + enhanceLvl * 0.25).toFixed(1)}초 · 💨 감기속도 ×${(rod.reelMultiplier * (1 + enhanceLvl * 0.05)).toFixed(2)}
              </div>
            </div>
            <div class="shop-item-action" style="display: flex; flex-direction: column; gap: 4px; align-items: flex-end;">
              ${btnHtml}
              ${enhanceBtnHtml}
            </div>
          </div>
        `;
  }).join('')}
    </div>
  `;
}

function renderBaitTab() {
  const shopBaits = BAIT_ORDER.filter((id) => !BAITS[id].infinite);

  return `
    <div class="shop-list">
      ${shopBaits.map((id) => {
    const bait = BAITS[id];
    const ownedCount = state.baits[id] || 0;
    const price1 = bait.price;
    const price10 = bait.price * 10;

    return `
          <div class="shop-item-row">
            <div class="shop-item-emoji">${bait.emoji}</div>
            <div class="shop-item-info">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="t-card-title">${bait.name}</span>
                <span class="t-body-sm tabular-nums" style="font-weight: 600;">보유 ${ownedCount}개</span>
              </div>
              <div class="t-body-sm">${bait.desc}</div>
            </div>
            <div class="shop-item-action" style="flex-direction: column; gap: 4px;">
              <button class="btn-secondary btn-buy-bait" data-bait-id="${id}" data-qty="1" style="height: 36px; font-size: 13px; width: 100%;">
                1개 ${formatGold(price1)}G
              </button>
              <button class="btn-secondary btn-buy-bait" data-bait-id="${id}" data-qty="10" style="height: 36px; font-size: 13px; width: 100%;">
                10개 ${formatGold(price10)}G
              </button>
            </div>
          </div>
        `;
  }).join('')}
    </div>
  `;
}

function renderBoatTab() {
  const ownedBoats = state.ownedBoats || ['wood_raft'];
  const equippedBoat = state.equippedBoat || 'wood_raft';
  const list = hideOwnedEquip ? BOAT_ORDER.filter((id) => !ownedBoats.includes(id)) : BOAT_ORDER;

  return `
    <div style="display: flex; justify-content: flex-end; margin-bottom: 8px;">
      <button id="btn-toggle-unowned" class="btn-secondary" style="height: 30px; font-size: 11px; padding: 0 10px; ${hideOwnedEquip ? 'background: #0284c7; color: #fff; border-color: #0284c7;' : ''}">
        ${hideOwnedEquip ? '✅ 미보유만 보는 중' : '🔍 미보유 어선만 보기'}
      </button>
    </div>
    <div class="shop-list">
      ${list.length === 0 ? '<div class="t-body-sm" style="text-align:center; padding: 24px 0; color: #64748b;">모든 어선을 보유 중입니다! ⛵</div>' : list.map((id) => {
        const boat = BOATS[id];
        const isOwned = ownedBoats.includes(id);
        const isEquipped = equippedBoat === id;

        return `
          <div class="shop-item-row ${isEquipped ? 'is-equipped' : ''}">
            <div class="shop-item-emoji">${boat.emoji}</div>
            <div class="shop-item-info">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="t-card-title">${boat.name}</span>
                ${isEquipped ? '<span class="collection-reward-tag is-claimed">장착 중</span>' : ''}
              </div>
              <div class="t-body-sm" style="color: var(--color-subtext);">${boat.desc}</div>
            </div>
            <div class="shop-item-action">
              ${
                isEquipped
                  ? `<button class="btn-secondary" disabled>장착 중</button>`
                  : isOwned
                  ? `<button class="btn-secondary btn-equip-boat" data-boat-id="${id}">탑승하기</button>`
                  : `<button class="btn-primary btn-buy-boat" data-boat-id="${id}" style="height: 44px; padding: 0 var(--space-md); font-size: 14px;">구매 ${formatGold(boat.price)}G</button>`
              }
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderSpecialTab() {
  const items = Object.values(SPECIAL_ITEMS);
  return `
    <div class="shop-list">
      ${items.map((item) => {
        const dynamicPrice = getSpecialItemPrice(item.id);
        let statusStr = '';
        let btnDisabled = false;
        let btnText = `구매 ${formatGold(dynamicPrice)}G`;

        if (item.isPermanent) {
          const owned = state.specialItems && state.specialItems.magnet_gold;
          if (owned) {
            statusStr = '<span class="collection-reward-tag is-claimed">영구 적용 중</span>';
            btnDisabled = true;
            btnText = '보유 중';
          } else {
            statusStr = '<span class="collection-reward-tag">영구 패시브</span>';
          }
        } else {
          const count = (state.specialItems && state.specialItems[item.id]) || 0;
          statusStr = `<span class="t-body-sm tabular-nums" style="font-weight: 700;">남은 횟수: ${count}회</span>`;
        }

        return `
          <div class="shop-item-row">
            <div class="shop-item-emoji">${item.emoji}</div>
            <div class="shop-item-info">
              <div style="display: flex; align-items: center; gap: 6px;">
                <span class="t-card-title">${item.name}</span>
                ${statusStr}
              </div>
              <div class="t-body-sm">${item.desc}</div>
            </div>
            <div class="shop-item-action">
              <button class="btn-primary btn-buy-special" data-item-id="${item.id}" style="height: 44px; padding: 0 var(--space-md); font-size: 14px;" ${btnDisabled ? 'disabled' : ''}>
                ${btnText}
              </button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderBagTab() {
  const currentCap = state.bagCapacity;
  const upgrade = BAG_UPGRADES.find((u) => u.from === currentCap);
  const isMax = currentCap >= 1000 || !upgrade;

  return `
    <div class="shop-list">
      <div class="shop-item-row">
        <div class="shop-item-emoji">🎒</div>
        <div class="shop-item-info">
          <div class="t-card-title">가방 확장</div>
          <div class="t-body-sm">
            ${isMax ? '가방이 최대 크기예요 (1,000마리)' : `현재 ${currentCap}마리 → ${upgrade.to}마리`}
          </div>
        </div>
        <div class="shop-item-action">
          ${isMax
      ? `<button class="btn-secondary" disabled>최대 용량이에요</button>`
      : `<button class="btn-primary btn-buy-bag" style="height: 44px; padding: 0 var(--space-md); font-size: 14px;">구매 ${formatGold(upgrade.price)}G</button>`
    }
        </div>
      </div>
    </div>
  `;
}

function bindShopEvents(screen) {
  document.getElementById('btn-toggle-unowned')?.addEventListener('click', () => {
    hideOwnedEquip = !hideOwnedEquip;
    renderShop();
  });

  // 낚싯대 구매
  const buyRodBtns = screen.querySelectorAll('.btn-buy-rod');
  buyRodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const rodId = btn.dataset.rodId;
      const rod = RODS[rodId];
      if (!rod) return;

      if (rod.price >= 1000) {
        showHighPriceConfirmModal(`${rod.name}을(를) ${formatGold(rod.price)}G에 살까요?`, () => {
          executeBuyRod(rodId);
        });
      } else {
        executeBuyRod(rodId);
      }
    });
  });

  // 낚싯대 강화
  const enhanceRodBtns = screen.querySelectorAll('.btn-enhance-rod');
  enhanceRodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const rodId = btn.dataset.rodId;
      const rod = RODS[rodId];
      if (!rod) return;

      const cost = getRodEnhanceCost(rodId);
      const level = getRodEnhanceLevel(rodId);
      showHighPriceConfirmModal(`${rod.name}을(를) +${level + 1}강으로 강화할까요? (${formatGold(cost)}G)`, () => {
        const res = enhanceRod(rodId);
        if (res.ok) {
          showToast(`⚡ [${rod.name}] +${res.newLevel}강 강화 성공!`);
          updateFishingIndicators();
          renderShop();
        } else {
          showToast(res.error);
        }
      });
    });
  });
  const equipRodBtns = screen.querySelectorAll('.btn-equip-rod');
  equipRodBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const rodId = btn.dataset.rodId;
      const rod = RODS[rodId];
      equipRod(rodId);
      showToast(formatMessage(MESSAGES.EQUIP_ROD, { rodName: rod.name }));
      updateFishingIndicators();
      renderShop();
    });
  });

  // ⛵ 보트 구매 및 탑승 이벤트
  const buyBoatBtns = screen.querySelectorAll('.btn-buy-boat');
  buyBoatBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const boatId = btn.dataset.boatId;
      const boat = BOATS[boatId];
      if (!boat) return;

      showHighPriceConfirmModal(`${boat.name}을(를) ${formatGold(boat.price)}G에 구매하시겠습니까?`, () => {
        const res = buyBoat(boatId);
        if (res.ok) {
          showToast(`⛵ [${boat.name}]을(를) 구매하여 탑승했습니다!`);
          updateFishingIndicators();
          renderShop();
        } else {
          showToast(res.error);
        }
      });
    });
  });

  const equipBoatBtns = screen.querySelectorAll('.btn-equip-boat');
  equipBoatBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const boatId = btn.dataset.boatId;
      const boat = BOATS[boatId];
      equipBoat(boatId);
      showToast(`⛵ [${boat.name}]에 탑승했습니다!`);
      updateFishingIndicators();
      renderShop();
    });
  });

  // 특수 아이템 구매 이벤트
  const buySpecialBtns = screen.querySelectorAll('.btn-buy-special');
  buySpecialBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const itemId = btn.dataset.itemId;
      const item = SPECIAL_ITEMS[itemId];
      if (!item) return;

      if (item.price >= 1000) {
        showHighPriceConfirmModal(`${item.name}을(를) ${formatGold(item.price)}G에 살까요?`, () => {
          executeBuySpecial(itemId);
        });
      } else {
        executeBuySpecial(itemId);
      }
    });
  });

  // 미끼 구매
  const buyBaitBtns = screen.querySelectorAll('.btn-buy-bait');
  buyBaitBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const baitId = btn.dataset.baitId;
      const qty = parseInt(btn.dataset.qty, 10);
      const bait = BAITS[baitId];
      const totalPrice = bait.price * qty;

      if (totalPrice >= 1000) {
        showHighPriceConfirmModal(`${bait.name} ${qty}개를 ${formatGold(totalPrice)}G에 살까요?`, () => {
          executeBuyBait(baitId, qty);
        });
      } else {
        executeBuyBait(baitId, qty);
      }
    });
  });

  // 가방 확장 구매
  const buyBagBtn = screen.querySelector('.btn-buy-bag');
  if (buyBagBtn) {
    buyBagBtn.addEventListener('click', () => {
      const currentCap = state.bagCapacity;
      const upgrade = BAG_UPGRADES.find((u) => u.from === currentCap);
      if (!upgrade) return;

      if (upgrade.price >= 1000) {
        showHighPriceConfirmModal(`가방 확장을 ${formatGold(upgrade.price)}G에 살까요?`, () => {
          executeBuyBagUpgrade();
        });
      } else {
        executeBuyBagUpgrade();
      }
    });
  }
}

function executeBuyRod(rodId) {
  const rod = RODS[rodId];
  const res = buyRod(rodId);
  if (!res.ok) {
    if (res.error === 'E02') {
      showToast(formatMessage(MESSAGES.E02, { price: formatGold(rod.price), gold: formatGold(state.gold) }));
    }
    return;
  }

  showToast(formatMessage(MESSAGES.BUY_ROD, { rodName: rod.name }));
  updateFishingIndicators();
  renderShop();
}

function executeBuyBait(baitId, qty) {
  const bait = BAITS[baitId];
  const res = buyBait(baitId, qty);
  if (!res.ok) {
    if (res.error === 'E02') {
      showToast(formatMessage(MESSAGES.E02, { price: formatGold(bait.price * qty), gold: formatGold(state.gold) }));
    } else if (res.error === 'BAIT_MAX_LIMIT') {
      showToast(MESSAGES.BAIT_MAX_LIMIT);
    }
    return;
  }

  showToast(formatMessage(MESSAGES.BUY_ITEM, { itemName: `${bait.name} ${qty}개` }));
  updateFishingIndicators();
  renderShop();
}

function executeBuySpecial(itemId) {
  const item = SPECIAL_ITEMS[itemId];
  const res = buySpecialItem(itemId);
  if (!res.ok) {
    if (res.error === 'E02') {
      showToast(formatMessage(MESSAGES.E02, { price: formatGold(item.price), gold: formatGold(state.gold) }));
    }
    return;
  }
  showToast(`✨ ${item.name} 구매 완료!`);
  renderShop();
}

function executeBuyBagUpgrade() {
  const currentCap = state.bagCapacity;
  const upgrade = BAG_UPGRADES.find((u) => u.from === currentCap);
  const res = buyBagUpgrade();
  if (!res.ok) {
    if (res.error === 'E02' && upgrade) {
      showToast(formatMessage(MESSAGES.E02, { price: formatGold(upgrade.price), gold: formatGold(state.gold) }));
    }
    return;
  }

  showToast(formatMessage(MESSAGES.BAG_EXPAND, { capacity: res.newCapacity }));
  renderShop();
}

function showHighPriceConfirmModal(message, onConfirm) {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-confirm-scrim">
      <div class="modal-dialog">
        <div class="modal-content" style="padding: var(--space-xl) var(--space-lg); text-align: center;">
          <div class="t-headline" style="margin-bottom: var(--space-sm);">구매 확인</div>
          <div class="t-body" style="margin-bottom: var(--space-lg);">${message}</div>
          <div style="display: flex; gap: var(--space-xs); width: 100%;">
            <button id="btn-cancel-buy" class="btn-secondary" style="flex: 1;">취소</button>
            <button id="btn-confirm-buy" class="btn-primary" style="flex: 1;">구매</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const btnCancel = document.getElementById('btn-cancel-buy');
  const btnConfirm = document.getElementById('btn-confirm-buy');

  const close = () => {
    modalRoot.innerHTML = '';
  };

  btnCancel.addEventListener('click', close);
  btnConfirm.addEventListener('click', () => {
    close();
    onConfirm();
  });
}
