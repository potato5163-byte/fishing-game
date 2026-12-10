import { ATTENDANCE_REWARDS } from './data.js';
import {
  state,
  canClaimAttendanceToday,
  claimDailyAttendance,
  getOfflineRewardInfo,
  claimOfflineReward,
  markTutorialDone,
  addGold,
} from './state.js';
import { formatGold } from './utils.js';
import { showToast } from './ui.js';
import { playSound, vibrate } from './sound.js';

export function showAttendanceModal() {
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const streak = state.attendance?.streak || 0;
  const canClaim = canClaimAttendanceToday();
  const unlockedIdx = Math.min(17, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
  const regionScale = [1, 2, 4, 8, 16, 32, 65, 130, 260, 520, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000][unlockedIdx] || 1;
  const nextIdx = streak % ATTENDANCE_REWARDS.length;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="attendance-modal-scrim">
      <div class="modal-content color-block block-cream" style="max-height: 85vh; overflow-y: auto; max-width: 430px; padding: 20px 16px;">
        <div class="color-block-header">
          <div class="t-eyebrow">DAILY CHECK-IN</div>
          <button id="btn-close-attendance" class="btn-icon" style="background: rgba(0,0,0,0.08);">✕</button>
        </div>
        <div class="t-headline" style="color: #0C4A6E; font-size: 21px;">📅 7일 연속 출석 체크</div>
        <div class="t-subhead" style="font-size: 12px;">매일 접속해 미끼와 해금 지역 비례 골드 보상을 받으세요!</div>

        <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0;">
          ${ATTENDANCE_REWARDS.map((r, idx) => {
            const isPast = idx < streak && !(canClaim && idx === nextIdx);
            const isToday = canClaim && idx === nextIdx;
            const spanStyle = idx === 6 ? 'grid-column: span 3;' : '';
            const goldTxt = r.gold > 0 ? `${formatGold(r.gold * regionScale)}G` : '';
            return `
              <div style="${spanStyle} background: ${isToday ? '#FEF9C3' : (isPast ? '#ECFDF5' : '#FFFFFF')}; border: 2px solid ${isToday ? '#F59E0B' : (isPast ? '#10B981' : '#DCE7F0')}; border-radius: 16px; padding: 10px 8px; text-align: center;">
                <div style="font-size: 11px; font-weight: 800; color: ${isToday ? '#B45309' : '#64748B'};">${r.title}</div>
                <div style="font-size: 24px; margin: 4px 0;">${isPast ? '✅' : r.emoji}</div>
                <div style="font-size: 10px; font-weight: 700; color: #0F172A; line-height: 1.3;">
                  ${goldTxt ? `${goldTxt}<br>` : ''}${r.desc.replace(/^[\d,]+G \+ /, '')}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <button id="btn-claim-attendance" class="btn-primary btn-primary-main" style="height: 50px; font-size: 15px;" ${canClaim ? '' : 'disabled'}>
          ${canClaim ? `🎁 ${ATTENDANCE_REWARDS[nextIdx].title} 출석 보상 받기` : '✅ 오늘 출석 완료 (내일 다시 만나요!)'}
        </button>
      </div>
    </div>
  `;

  document.getElementById('btn-close-attendance')?.addEventListener('click', () => { modalRoot.innerHTML = ''; });
  document.getElementById('attendance-modal-scrim')?.addEventListener('click', (e) => {
    if (e.target.id === 'attendance-modal-scrim') modalRoot.innerHTML = '';
  });

  document.getElementById('btn-claim-attendance')?.addEventListener('click', () => {
    const res = claimDailyAttendance();
    if (res.ok) {
      playSound('legendary');
      vibrate([30, 30, 60]);
      showToast(`📅 ${res.reward.title} 출석 완료!${res.scaledGold > 0 ? ` (+${formatGold(res.scaledGold)}G)` : ''}`);
      showAttendanceModal();
    } else {
      showToast(res.error);
    }
  });
}

export function checkAndShowOfflineReward() {
  const info = getOfflineRewardInfo();
  if (!info || info.gold <= 0) {
    if (canClaimAttendanceToday() && state.tutorialDone) {
      showAttendanceModal();
    }
    return;
  }

  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  const hours = Math.floor(info.elapsedMin / 60);
  const mins = info.elapsedMin % 60;
  const timeText = hours > 0 ? `${hours}시간 ${mins}분` : `${mins}분`;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="offline-modal-scrim">
      <div class="modal-dialog" style="max-width: 380px;">
        <div class="modal-top-block block-mint" style="padding: 24px 16px; text-align: center;">
          <div style="font-size: 54px; line-height: 1;">⛵</div>
          <div class="t-eyebrow" style="margin-top: 8px; color: #065F46;">WELCOME BACK</div>
          <div class="t-headline" style="color: #064E3B; font-size: 22px;">오프라인 어선 수익 도착!</div>
        </div>
        <div class="modal-content" style="text-align: center;">
          <div style="font-size: 13px; color: #475569;">
            자리를 비우신 <strong>${timeText}</strong> 동안 낚싯배가 벌어온 수익입니다.
          </div>
          <div style="font-size: 28px; font-weight: 900; color: #D97706; margin: 8px 0;" class="tabular-nums">
            +${formatGold(info.gold)}G
          </div>
          <div style="display: flex; flex-direction: column; gap: 8px; width: 100%;">
            <button id="btn-claim-offline-2x" class="btn-primary btn-primary-main" style="height: 48px; font-size: 15px;">
              📺 스폰서 2배 받기 (+${formatGold(info.gold * 2)}G)
            </button>
            <button id="btn-claim-offline" class="btn-secondary" style="height: 42px; font-size: 14px;">
              🪙 기본 수령 (+${formatGold(info.gold)}G)
            </button>
          </div>
        </div>
      </div>
    </div>
  `;

  const finishOfflineClaim = (amount) => {
    claimOfflineReward(amount);
    playSound('gold');
    vibrate(40);
    modalRoot.innerHTML = '';
    showToast(`⛵ 오프라인 수익 +${formatGold(amount)}G를 수령했습니다!`);
    if (canClaimAttendanceToday()) {
      setTimeout(showAttendanceModal, 250);
    }
  };

  document.getElementById('btn-claim-offline-2x')?.addEventListener('click', () => finishOfflineClaim(info.gold * 2));
  document.getElementById('btn-claim-offline')?.addEventListener('click', () => finishOfflineClaim(info.gold));
}

export function startFirstCatchTutorial() {
  if (state.tutorialDone) return;
  const fishingScreen = document.getElementById('screen-fishing');
  if (!fishingScreen || document.getElementById('tutorial-coach-bar')) return;

  const bar = document.createElement('div');
  bar.id = 'tutorial-coach-bar';
  bar.style.cssText = `
    margin: 8px 16px 0;
    padding: 10px 14px;
    border-radius: 16px;
    background: linear-gradient(180deg, #FEF9C3 0%, #FDE68A 100%);
    border: 2px solid #F59E0B;
    box-shadow: 0 4px 12px rgba(217, 119, 6, 0.18);
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    font-weight: 800;
    color: #92400E;
  `;
  bar.innerHTML = `
    <span id="tutorial-coach-text">🎣 튜토리얼: 아래 [던지기] 버튼을 눌러 찌를 던져보세요!</span>
    <button id="btn-skip-tutorial" style="font-size: 11px; font-weight: 800; color: #B45309; text-decoration: underline; flex-shrink: 0;">건너뛰기</button>
  `;
  fishingScreen.prepend(bar);

  const initialCaught = state.stats?.totalCaught || 0;
  let watcherId = null;

  const cleanup = () => {
    if (watcherId) clearInterval(watcherId);
    bar.remove();
  };

  document.getElementById('btn-skip-tutorial')?.addEventListener('click', () => {
    markTutorialDone();
    cleanup();
  });

  watcherId = setInterval(() => {
    if (!document.getElementById('tutorial-coach-bar')) {
      clearInterval(watcherId);
      return;
    }
    const textEl = document.getElementById('tutorial-coach-text');
    const mainBtn = document.getElementById('btn-main-action');
    const reelPanel = document.getElementById('reel-panel');

    if ((state.stats?.totalCaught || 0) > initialCaught) {
      markTutorialDone();
      addGold(500);
      playSound('legendary');
      showToast('🎉 첫 낚시 성공! 튜토리얼 보너스 +500G 지급!');
      cleanup();
      return;
    }

    if (reelPanel && !reelPanel.hidden) {
      if (textEl) textEl.textContent = '🎯 3단계: 좌우 버튼(또는 터치)으로 물고기를 조준해 끌어올리세요!';
    } else if (mainBtn && mainBtn.textContent.includes('당기기')) {
      if (textEl) textEl.textContent = '⚡ 2단계: 입질이 왔어요! 지금 바로 [당기기] 버튼을 누르세요!';
    } else if (mainBtn && mainBtn.textContent.includes('기다리는')) {
      if (textEl) textEl.textContent = '⏳ 찌에 입질이 올 때까지 잠시 기다려 주세요...';
    }
  }, 250);
}
