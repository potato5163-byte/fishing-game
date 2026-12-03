import { state, playSlotMachine } from './state.js';
import { formatGold } from './utils.js';
import { showToast } from './ui.js';

const SLOT_BET_TIERS = [
  { amount: 1000, label: '1천G' },
  { amount: 10000, label: '1만G' },
  { amount: 100000, label: '10만G' },
  { amount: 1000000, label: '100만G' },
  { amount: 10000000, label: '1,000만G' },
];

export function showSlotMachineModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  let selectedBet = 10000;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-slot-scrim">
      <div class="modal-dialog" style="max-width: 420px;">
        <div class="modal-top-block block-pink" style="padding: var(--space-md); text-align: center; background: linear-gradient(135deg, #ec4899, #be185d); color: #fff;">
          <div style="font-size: 42px; line-height: 1; filter: drop-shadow(0 4px 10px rgba(0,0,0,0.3));">🎰</div>
          <div class="t-eyebrow" style="color: #fce7f3; margin-top: 4px;">FISHING CASINO</div>
          <div class="t-headline" style="color: #fff; font-size: 22px;">황금 슬롯머신</div>
        </div>

        <div class="modal-content" style="padding: var(--space-lg); text-align: center;">
          <div style="display: flex; gap: 4px; justify-content: center; flex-wrap: wrap; margin-bottom: 10px;" id="slot-bet-tiers">
            ${SLOT_BET_TIERS.map((t) => `
              <button class="btn-secondary slot-bet-btn" data-bet="${t.amount}" style="height: 30px; padding: 0 9px; font-size: 11px; font-weight: 800; ${t.amount === selectedBet ? 'background: #be185d; color: #fff; border-color: #be185d;' : ''}">
                ${t.label}
              </button>
            `).join('')}
          </div>

          <div class="t-body-sm" style="color: var(--color-subtext); margin-bottom: 12px;">
            배팅 금액: <strong id="slot-bet-display" style="color: #d97706;">${formatGold(selectedBet)}G</strong> · 보유: <span class="tabular-nums" id="slot-player-gold">${formatGold(state.gold)}G</span>
          </div>

          <!-- 슬롯 3릴 디스플레이 -->
          <div class="slot-machine-case">
            <div class="slot-reel" id="reel-1">🐟</div>
            <div class="slot-reel" id="reel-2">🌟</div>
            <div class="slot-reel" id="reel-3">7️⃣</div>
          </div>

          <div id="slot-result-msg" class="t-card-title" style="min-height: 24px; margin: 12px 0 6px 0; color: #0284c7;">
            배팅 금액을 고르고 레버를 당겨보세요!
          </div>

          <!-- 배당표 요약 (배팅 금액에 비례해 자동 갱신) -->
          <div id="slot-payout-table" style="background: #f8fafc; border: 1px solid var(--color-hairline); border-radius: var(--radius-sm); padding: 8px; font-size: 11px; text-align: left; margin-bottom: 14px;">
          </div>

          <div style="display: flex; gap: 8px;">
            <button id="btn-spin-slot" class="btn-primary" style="flex: 2; height: 44px; font-size: 15px; font-weight: 800; background: linear-gradient(135deg, #f59e0b, #ef4444); border: none;">
              🎰 슬롯 당기기 (1만G)
            </button>
            <button id="btn-close-slot" class="btn-secondary" style="flex: 1; height: 44px;">
              닫기
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const btnSpin = document.getElementById('btn-spin-slot');
  const btnClose = document.getElementById('btn-close-slot');
  const reel1 = document.getElementById('reel-1');
  const reel2 = document.getElementById('reel-2');
  const reel3 = document.getElementById('reel-3');
  const resultMsg = document.getElementById('slot-result-msg');
  const playerGold = document.getElementById('slot-player-gold');
  const betDisplay = document.getElementById('slot-bet-display');
  const payoutTable = document.getElementById('slot-payout-table');
  let isSpinning = false;

  const renderPayoutTable = () => {
    const baitCnt = selectedBet >= 100000 ? 15 : 5;
    if (betDisplay) betDisplay.textContent = `${formatGold(selectedBet)}G`;
    if (btnSpin && !isSpinning) {
      const label = SLOT_BET_TIERS.find((t) => t.amount === selectedBet)?.label || `${formatGold(selectedBet)}G`;
      btnSpin.textContent = `🎰 슬롯 당기기 (${label})`;
    }
    if (payoutTable) {
      payoutTable.innerHTML = `
        <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
          <span>🔥 7️⃣-7️⃣-7️⃣ (초대박 잭팟)</span>
          <strong style="color: #ef4444;">${formatGold(selectedBet * 60)}G (60배)</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
          <span>👑 👑-👑-👑 (황금 왕관)</span>
          <strong style="color: #f59e0b;">${formatGold(selectedBet * 25)}G (25배)</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
          <span>🌟 🌟-🌟-🌟 (별 트리플)</span>
          <strong style="color: #0284c7;">${formatGold(selectedBet * 12)}G + 황금미끼 ${baitCnt}</strong>
        </div>
        <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
          <span>🐟 🐟-🐟-🐟 (풍어 트리플)</span>
          <strong style="color: #0d9488;">${formatGold(selectedBet * 6)}G + 반짝이미끼 ${baitCnt}</strong>
        </div>
        <div style="display: flex; justify-content: space-between;">
          <span>✨ 2개 페어 (💣 제외, 0.7~2배)</span>
          <strong style="color: #10b981;">${formatGold(Math.round(selectedBet * 0.7))} ~ ${formatGold(selectedBet * 2)}G</strong>
        </div>
      `;
    }
  };
  renderPayoutTable();

  modalRoot.querySelectorAll('.slot-bet-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (isSpinning) return;
      selectedBet = Number(btn.dataset.bet) || 10000;
      modalRoot.querySelectorAll('.slot-bet-btn').forEach((b) => {
        const active = Number(b.dataset.bet) === selectedBet;
        b.style.background = active ? '#be185d' : '';
        b.style.color = active ? '#fff' : '';
        b.style.borderColor = active ? '#be185d' : '';
      });
      renderPayoutTable();
    });
  });

  if (btnSpin) {
    btnSpin.addEventListener('click', () => {
      if (isSpinning) return;
      if (state.gold < selectedBet) {
        showToast(`골드가 부족합니다! (필요: ${formatGold(selectedBet)}G)`);
        return;
      }

      isSpinning = true;
      btnSpin.disabled = true;
      btnSpin.textContent = '회전 중...';
      resultMsg.textContent = '두근두근... 릴이 회전합니다!';

      // 릴 회전 애니메이션 연출
      reel1.classList.add('is-spinning');
      reel2.classList.add('is-spinning');
      reel3.classList.add('is-spinning');

      const symbols = ['🐟', '🌟', '👑', '7️⃣', '💣'];
      let spinTimer = setInterval(() => {
        reel1.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        reel2.textContent = symbols[Math.floor(Math.random() * symbols.length)];
        reel3.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      }, 70);

      setTimeout(() => {
        clearInterval(spinTimer);
        const res = playSlotMachine(selectedBet);

        reel1.classList.remove('is-spinning');
        reel2.classList.remove('is-spinning');
        reel3.classList.remove('is-spinning');

        if (res.ok) {
          reel1.textContent = res.reels[0];
          reel2.textContent = res.reels[1];
          reel3.textContent = res.reels[2];

          resultMsg.textContent = res.prizeName;
          resultMsg.style.color = res.rewardGold > 0 ? '#10b981' : '#64748b';

          if (res.rewardGold > 0) {
            showToast(`🎉 당첨! +${formatGold(res.rewardGold)}G를 획득했습니다!`);
          } else {
            showToast('아쉽게도 꽝입니다!');
          }
        }

        if (playerGold) {
          playerGold.textContent = `${formatGold(state.gold)}G`;
        }

        isSpinning = false;
        btnSpin.disabled = false;
        renderPayoutTable();
      }, 1000);
    });
  }

  if (btnClose) {
    btnClose.addEventListener('click', () => {
      modalRoot.innerHTML = '';
    });
  }
}
