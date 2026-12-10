import { FISHING_PASS_TIERS, FISHING_PASS_XP_PER_LEVEL, PEARL_SHOP_ITEMS } from './data.js';
import {
  state,
  getPassLevel,
  unlockPremiumPass,
  claimPassReward,
  buyPearlShopItem,
  claimDailyAdReward,
} from './state.js';
import { formatGold } from './utils.js';
import { showToast } from './ui.js';
import { playSound, vibrate } from './sound.js';

export function showFishingPassModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const level = getPassLevel();
  const xp = state.passXp || 0;
  const maxXp = FISHING_PASS_TIERS.length * FISHING_PASS_XP_PER_LEVEL;
  const xpInLevel = xp % FISHING_PASS_XP_PER_LEVEL;
  const xpPct = level >= FISHING_PASS_TIERS.length ? 100 : Math.round((xpInLevel / FISHING_PASS_XP_PER_LEVEL) * 100);
  const isPrem = Boolean(state.passPremium);
  const freeClaimed = state.passClaimedFree || [];
  const premClaimed = state.passClaimedPremium || [];

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="pass-modal-scrim">
      <div class="modal-content color-block block-cream" style="max-height: 88vh; overflow-y: auto; max-width: 440px; padding: 18px 14px;">
        <div class="color-block-header">
          <div class="t-eyebrow">SEASON FISHING PASS</div>
          <button id="btn-close-pass" class="btn-icon" style="background: rgba(0,0,0,0.08);">✕</button>
        </div>
        <div class="t-headline" style="color: #0C4A6E; font-size: 20px;">🎫 물결 시즌 낚시 패스</div>
        <div class="t-subhead" style="font-size: 12px;">물고기를 낚을 때마다 +10 XP! 무료·프리미엄 2단 보상을 받으세요.</div>

        <!-- 현재 패스 레벨 & 경험치 바 -->
        <div style="background: #FFFFFF; border: 1.5px solid #BAE6FD; border-radius: 16px; padding: 12px; margin: 12px 0;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <div style="font-size: 15px; font-weight: 900; color: #0369A1;">패스 Lv.${level} / ${FISHING_PASS_TIERS.length}</div>
            <div style="font-size: 12px; font-weight: 800; color: #B45309;">💎 ${formatGold(state.pearls || 0)}</div>
          </div>
          <div style="width: 100%; height: 10px; background: #E0F2FE; border-radius: 99px; overflow: hidden; margin: 8px 0 4px;">
            <div style="width: ${xpPct}%; height: 100%; background: linear-gradient(90deg, #38BDF8, #0284C7); border-radius: 99px;"></div>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 11px; color: #64748B;">
            <span>총 XP: ${xp} / ${maxXp}</span>
            <span>${isPrem ? '👑 프리미엄 활성됨' : '무료 트랙 이용 중'}</span>
          </div>
          ${
            !isPrem
              ? `<button id="btn-unlock-prem-pass" class="btn-primary" style="width: 100%; height: 40px; margin-top: 10px; font-size: 13px; background: linear-gradient(180deg, #FBBF24, #D97706); box-shadow: 0 3px 0 #92400E;">👑 프리미엄 패스 해금 (💎 150)</button>`
              : ''
          }
        </div>

        <!-- 2단 보상 트랙 -->
        <div style="display: flex; flex-direction: column; gap: 6px;">
          ${FISHING_PASS_TIERS.map((t) => {
            const reached = level >= t.level;
            const gotFree = freeClaimed.includes(t.level);
            const gotPrem = premClaimed.includes(t.level);
            return `
              <div style="display: grid; grid-template-columns: 44px 1fr 1fr; gap: 6px; align-items: center; background: #FFFFFF; border: 1.5px solid ${reached ? '#38BDF8' : '#E2E8F0'}; border-radius: 14px; padding: 8px;">
                <div style="text-align: center; font-weight: 900; font-size: 12px; color: ${reached ? '#0284C7' : '#94A3B8'};">Lv.${t.level}</div>

                <div style="background: #F8FAFC; border-radius: 10px; padding: 6px; text-align: center; border: 1px solid #E2E8F0;">
                  <div style="font-size: 10px; color: #64748B; font-weight: 700;">무료</div>
                  <div style="font-size: 11px; font-weight: 800; color: #0F172A; margin: 2px 0;">${t.free.label}</div>
                  ${
                    gotFree
                      ? `<span style="font-size: 10px; font-weight: 800; color: #10B981;">✅ 수령됨</span>`
                      : reached
                      ? `<button class="btn-primary btn-claim-pass" data-level="${t.level}" data-prem="0" style="height: 24px; padding: 0 8px; font-size: 10px;">받기</button>`
                      : `<span style="font-size: 10px; color: #94A3B8;">잠김</span>`
                  }
                </div>

                <div style="background: #FFFBEB; border-radius: 10px; padding: 6px; text-align: center; border: 1px solid #FDE68A; opacity: ${isPrem ? '1' : '0.75'};">
                  <div style="font-size: 10px; color: #B45309; font-weight: 800;">👑 프리미엄</div>
                  <div style="font-size: 11px; font-weight: 800; color: #92400E; margin: 2px 0;">${t.premium.label}</div>
                  ${
                    gotPrem
                      ? `<span style="font-size: 10px; font-weight: 800; color: #10B981;">✅ 수령됨</span>`
                      : reached && isPrem
                      ? `<button class="btn-primary btn-claim-pass" data-level="${t.level}" data-prem="1" style="height: 24px; padding: 0 8px; font-size: 10px; background: linear-gradient(180deg, #FBBF24, #D97706); box-shadow: 0 2px 0 #92400E;">받기</button>`
                      : `<span style="font-size: 10px; color: #B45309;">${isPrem ? '잠김' : '🔒 프리미엄'}</span>`
                  }
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-pass')?.addEventListener('click', () => { modalRoot.innerHTML = ''; });
  document.getElementById('pass-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'pass-modal-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-unlock-prem-pass')?.addEventListener('click', () => {
    const res = unlockPremiumPass();
    if (res.ok) {
      playSound('legendary');
      vibrate([40, 30, 60]);
      showToast('👑 프리미엄 낚시 패스가 활성화되었습니다!');
      showFishingPassModal();
    } else {
      showToast(res.error);
    }
  });

  modalRoot.querySelectorAll('.btn-claim-pass').forEach((btn) => {
    btn.addEventListener('click', () => {
      const lv = Number(btn.dataset.level);
      const isP = btn.dataset.prem === '1';
      const res = claimPassReward(lv, isP);
      if (res.ok) {
        playSound('catch');
        vibrate(25);
        showToast(`🎫 Lv.${lv} 보상 [${res.grantedLabel}] 수령!`);
        showFishingPassModal();
      } else {
        showToast(res.error);
      }
    });
  });
}

export function showPearlShopModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const ad = state.dailyAdRewards || { pearlCount: 0, energyCount: 0 };

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="pearl-modal-scrim">
      <div class="modal-content color-block block-cream" style="max-height: 88vh; overflow-y: auto; max-width: 430px; padding: 18px 14px;">
        <div class="color-block-header">
          <div class="t-eyebrow">PEARL BOUTIQUE</div>
          <button id="btn-close-pearl" class="btn-icon" style="background: rgba(0,0,0,0.08);">✕</button>
        </div>
        <div class="t-headline" style="color: #0C4A6E; font-size: 20px;">💎 진주 상점 & 스폰서 보상</div>
        <div class="t-subhead" style="font-size: 12px;">보유 진주: <strong style="color: #0284C7;">💎 ${formatGold(state.pearls || 0)}</strong></div>

        <!-- 보상형 광고 연동 슬롯 -->
        <div style="background: #EFF6FF; border: 1.5px solid #93C5FD; border-radius: 16px; padding: 12px; margin: 12px 0;">
          <div style="font-size: 12px; font-weight: 800; color: #1D4ED8; margin-bottom: 8px;">📺 일일 스폰서 무료 보상 (광고 슬롯)</div>
          <div style="display: flex; gap: 8px;">
            <button id="btn-ad-pearl" class="btn-primary" style="flex: 1; height: 38px; font-size: 11px;">
              📺 무료 💎 +10 (${ad.pearlCount || 0}/3)
            </button>
            <button id="btn-ad-energy" class="btn-secondary" style="flex: 1; height: 38px; font-size: 11px;">
              ⚡ 사냥 에너지 +15 (${ad.energyCount || 0}/3)
            </button>
          </div>
        </div>

        <!-- 진주 교환 상품 -->
        <div style="display: flex; flex-direction: column; gap: 8px;">
          ${PEARL_SHOP_ITEMS.map((item) => `
            <div style="background: #FFFFFF; border: 1.5px solid #DCE7F0; border-radius: 16px; padding: 12px; display: flex; justify-content: space-between; align-items: center; gap: 8px;">
              <div style="display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1;">
                <span style="font-size: 28px;">${item.emoji}</span>
                <div style="min-width: 0;">
                  <div style="font-size: 13px; font-weight: 800; color: #0F172A;">${item.name}</div>
                  <div style="font-size: 11px; color: #64748B;">${item.desc}</div>
                </div>
              </div>
              <button class="btn-primary btn-buy-pearl-item" data-item-id="${item.id}" style="height: 36px; padding: 0 12px; font-size: 12px; flex-shrink: 0;">
                💎 ${item.pearlCost}
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;

  document.getElementById('btn-close-pearl')?.addEventListener('click', () => { modalRoot.innerHTML = ''; });
  document.getElementById('pearl-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'pearl-modal-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-ad-pearl')?.addEventListener('click', () => {
    const res = claimDailyAdReward('pearl');
    if (res.ok) {
      playSound('legendary');
      showToast(res.msg);
      showPearlShopModal();
    } else {
      showToast(res.error);
    }
  });

  document.getElementById('btn-ad-energy')?.addEventListener('click', () => {
    const res = claimDailyAdReward('energy');
    if (res.ok) {
      playSound('catch');
      showToast(res.msg);
      showPearlShopModal();
    } else {
      showToast(res.error);
    }
  });

  modalRoot.querySelectorAll('.btn-buy-pearl-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const res = buyPearlShopItem(btn.dataset.itemId);
      if (res.ok) {
        playSound('legendary');
        vibrate(30);
        showToast(res.msg);
        showPearlShopModal();
      } else {
        showToast(res.error);
      }
    });
  });
}
