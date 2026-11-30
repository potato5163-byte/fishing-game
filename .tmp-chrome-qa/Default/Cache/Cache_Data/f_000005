import { FISHING_CONFIG, RODS } from './data.js';
import { clamp } from './utils.js';
import { playSound } from './sound.js';
import { state, getRodEnhanceLevel, getRodRuneBonuses } from './state.js';
import { getFishSvg } from './fish-icons.js';

let isReeling = false;
let currentFish = null;
let onFinishCallback = null;

// 플레이어 조준선 위치 (X: 0 ~ 100%)
let aimX = 50;
let aimTargetX = 50;
let aimMoveDir = 0; // -1: 좌, 0: 정지, 1: 우

// 마우스/터치 드래그로 직접 조준 위치 지정
export function setAimDirectPosition(percentX) {
  aimX = clamp(percentX, 10, 90);
}

// 물고기 위치 (X: 0 ~ 100%, Y: 깊이/점프 높이)
let fishX = 50;
let fishTargetX = 50;
let fishTurnTimer = 0;
let fishSpeed = 35; // 난이도에 따른 속도

// 물고기 점프(JUMP) 시스템 변수
let isFishJumping = false;
let jumpTimer = 0;
let jumpWindowTime = 1.3; // 스매시 칠 수 있는 시간 윈도우
let nextJumpCooldown = 4.0; // 다음 점프까지 쿨다운
let isStunned = false;
let stunTimer = 0;

// 신규: 물고기 폭주 (RAGE) 모드 (영웅/전설/신화 물고기가 체력 40% 이하일 때 발동)
let isRageMode = false;

// 파이팅 진행도 및 제한시간
let progress = 30; // 0 ~ 100 (100 도달 시 포획 성공)
let timeLeft = 25;
let lastFrameTime = 0;
let animFrameId = null;

let currentRodData = null;
let enhanceBonus = 0;

// 1인칭 릴 액션 Canvas FX 상태
let reelFxCanvas = null;
let reelFxCtx = null;
let reelFxW = 400;
let reelFxH = 300;
let reelElapsed = 0;
let hitstopTimer = 0;
let speedLineTimer = 0;
const reelParticles = [];
const reelShockwaves = [];

// QTE 특수 커맨드 상태 변수
let qteActive = false;
let qteSequence = [];
let qteIndex = 0;
let qteTimer = 0;
let qteMaxTime = 2.5;
let qteTriggeredCount = 0;

const QTE_POSSIBLE_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const QTE_KEY_LABELS = {
  ArrowUp: '⬆️',
  ArrowDown: '⬇️',
  ArrowLeft: '⬅️',
  ArrowRight: '➡️',
  Space: 'SPACE',
};

export function isQTEActive() {
  return qteActive;
}

export function handleQTEInput(key) {
  if (!qteActive) return false;

  const expectedKey = qteSequence[qteIndex];
  if (key === expectedKey) {
    playSound('qte_hit');
    qteIndex++;
    updateQTEDOM();

    if (qteIndex >= qteSequence.length) {
      resolveQTE(true);
    }
    return true;
  } else {
    qteTimer = Math.max(0, qteTimer - 0.4);
    playSound('qte_fail');
    return true;
  }
}

function triggerQTE() {
  qteActive = true;
  qteTriggeredCount++;

  let count = 3;
  let timeLimit = 2.8;
  if (currentFish.rarity === 'mythic') {
    count = 6;
    timeLimit = 1.8;
  } else if (currentFish.rarity === 'legendary') {
    count = 5;
    timeLimit = 2.2;
  }

  qteSequence = [];
  for (let i = 0; i < count; i++) {
    const randomKey = QTE_POSSIBLE_KEYS[Math.floor(Math.random() * QTE_POSSIBLE_KEYS.length)];
    qteSequence.push(randomKey);
  }

  qteIndex = 0;
  qteMaxTime = timeLimit;
  qteTimer = qteMaxTime;

  playSound('qte_prompt');

  const container = document.getElementById('reel-qte-container');
  if (container) {
    container.hidden = false;
  }
  updateQTEDOM();
}

function updateQTEDOM() {
  const promptEl = document.getElementById('reel-qte-prompt');
  const timerFill = document.getElementById('reel-qte-timer-fill');

  if (promptEl) {
    promptEl.innerHTML = qteSequence
      .map((k, idx) => {
        let cls = 'qte-key-badge';
        if (idx < qteIndex) cls += ' cleared';
        else if (idx === qteIndex) cls += ' current';
        return `<span class="${cls}">${QTE_KEY_LABELS[k] || k}</span>`;
      })
      .join('');
  }

  if (timerFill) {
    const pct = Math.max(0, Math.min(100, (qteTimer / qteMaxTime) * 100));
    timerFill.style.width = `${pct}%`;
  }
}

function resolveQTE(success) {
  qteActive = false;
  const container = document.getElementById('reel-qte-container');
  if (container) {
    container.hidden = true;
  }

  const oceanView = document.getElementById('reel-ocean-view');

  if (success) {
    playSound('qte_success');
    progress = clamp(progress + 22, 0, 100);
    isStunned = true;
    stunTimer = 3.0; // 3초 완전 무력화
    triggerImpactFx(fishX / 100, 0.45, '#fde047');

    if (oceanView) {
      oceanView.classList.add('smash-flash');
      setTimeout(() => oceanView.classList.remove('smash-flash'), 350);
    }
  } else {
    playSound('qte_fail');
    progress = clamp(progress - 15, 0, 100);

    const app = document.getElementById('app');
    if (app) {
      app.classList.remove('screen-shake');
      void app.offsetWidth;
      app.classList.add('screen-shake');
    }
  }
}

// 플레이어 조준 이동 제어 (-1: 좌, 0: 정지, 1: 우)
export function setAimDirection(dir) {
  aimMoveDir = dir;
}

// 플레이어 Space 스매시 시도 (점프 중일 때 타격!)
export function trySmashAction() {
  if (!isReeling) return false;

  // 물고기가 점프 중일 때 스페이스바로 강타!
  if (isFishJumping) {
    isFishJumping = false;
    jumpTimer = 0;

    playSound('smash_hit');

    // 스턴 시간 난이도 보정:
    // 어려운 물고기(난이도 3, 4, 5 / 영웅, 전설, 신화)일수록 스턴 저항력이 강해 기절 시간이 짧음!
    const diff = currentFish ? (currentFish.difficulty || 1) : 1;
    const baseStun = currentRodData ? (currentRodData.stunDuration || 1.2) : 1.2;
    // 난이도당 스턴 시간 0.25초씩 감쇄 (최소 0.5초 보장)
    const difficultyStunResistance = (diff - 1) * 0.25;
    const calculatedStun = Math.max(0.5, baseStun - difficultyStunResistance + (enhanceBonus * 0.15));
    stunTimer = calculatedStun;
    isStunned = true;

    // 진행도 상승치도 난이도가 높을수록 적당한 긴장감 유지 (쉬운 고기 +20%, 신화급 +12%)
    const smashGain = Math.max(10, (20 - diff * 2) + (enhanceBonus * 1.2));
    progress = clamp(progress + smashGain, 0, 100);
    triggerImpactFx(fishX / 100, 0.35, '#38bdf8');

    // 강타 플래시 & 화면 진동
    const oceanView = document.getElementById('reel-ocean-view');
    if (oceanView) {
      oceanView.classList.add('smash-flash');
      setTimeout(() => oceanView.classList.remove('smash-flash'), 350);
    }

    const jumpAlert = document.getElementById('fish-jump-alert');
    if (jumpAlert) jumpAlert.hidden = true;

    // 점프 스매시 퀘스트 카운트
    state.dailyQuests && import('./state.js').then((s) => s.updateDailyQuestProgress('smash', 1));

    return true;
  }
  return false;
}

export function startReelGame(fish, equippedRodId, onFinish) {
  currentFish = fish;
  onFinishCallback = onFinish;
  isReeling = true;

  currentRodData = RODS[equippedRodId] || RODS.bamboo;
  enhanceBonus = getRodEnhanceLevel(equippedRodId);

  aimX = 50;
  aimTargetX = 50;
  aimMoveDir = 0;

  fishX = 50;
  fishTargetX = 50;
  fishTurnTimer = 1.0;

  // 물고기 속도 대폭 상향 (난이도 1~5: 기존 35~75 -> 55~135로 폭풍 질주!)
  const diff = fish.difficulty || 1;
  fishSpeed = 45 + diff * 18;

  isFishJumping = false;
  jumpTimer = 0;
  // 점프 판정 시간 빡빡하게: 기본 0.95초 (난이도 높으면 0.7초)
  jumpWindowTime = Math.max(0.65, 1.05 - (diff * 0.08) + (enhanceBonus * 0.04));
  nextJumpCooldown = 2.0 + Math.random() * 2.0;

  isStunned = false;
  stunTimer = 0;
  isRageMode = false;

  progress = 25; // 시작 진행도 25% (더 팽팽하게)
  let timeLimit = Math.max(16, 26 - diff * 2); // 고난도 물고기는 제한시간도 촉박 (16초~24초)
  if (state.specialItems && state.specialItems.hourglass_time > 0) {
    timeLimit += 15;
  }
  timeLeft = timeLimit;

  qteActive = false;
  qteSequence = [];
  qteIndex = 0;
  qteTimer = 0;
  qteTriggeredCount = 0;

  const panel = document.getElementById('reel-panel');
  if (panel) {
    panel.hidden = false;
  }

  const nameEl = document.getElementById('reel-target-name');
  if (nameEl) {
    const isAlreadyCaught = state.collection && !!state.collection[fish.id];
    if (isAlreadyCaught) {
      // 이미 한 번이라도 잡아서 도감에 있는 물고기는 친숙하게 원래 이름 표시!
      nameEl.textContent = `${fish.emoji} ${fish.name} (${fish.rarity.toUpperCase()})`;
    } else {
      // 아직 도감에 없는 미지의 물고기는 스포일러 방지 실루엣 물음표!
      const rarityLabel = {
        common: '일반 어종',
        rare: '희귀 어종',
        epic: '영웅 어종',
        legendary: '전설 어종',
        mythic: '신화의 지배자',
      }[fish.rarity] || '미지의 물고기';
      nameEl.textContent = `❓ [미지의 생명체] - ${rarityLabel}`;
    }
  }

  const qteContainer = document.getElementById('reel-qte-container');
  if (qteContainer) qteContainer.hidden = true;

  const jumpAlert = document.getElementById('fish-jump-alert');
  if (jumpAlert) jumpAlert.hidden = true;

  initReelFxCanvas();
  updateReelDOM();
  lastFrameTime = performance.now();
  animFrameId = requestAnimationFrame(gameLoop);
}

let isHoldingReel = false;

export function setReelHolding(holding) {
  isHoldingReel = holding;
  const panel = document.getElementById('reel-panel');
  if (panel) {
    if (holding) {
      panel.classList.add('is-reeling-spin');
    } else {
      panel.classList.remove('is-reeling-spin');
    }
  }

  // 스페이스바가 눌렸을 때 점프 중이면 스매시 타격, 아니면 기본 당김
  if (holding) {
    trySmashAction();
  }
}

export function isReelingActive() {
  return isReeling;
}

function gameLoop(currentTime) {
  if (!isReeling) return;

  if (document.hidden) {
    lastFrameTime = currentTime;
    animFrameId = requestAnimationFrame(gameLoop);
    return;
  }

  let dt = (currentTime - lastFrameTime) / 1000;
  lastFrameTime = currentTime;
  if (dt > FISHING_CONFIG.MAX_DT) dt = FISHING_CONFIG.MAX_DT;

  reelElapsed += dt;
  if (hitstopTimer > 0) {
    hitstopTimer = Math.max(0, hitstopTimer - dt);
    updateAndRenderReelFx(dt);
  } else {
    updatePhysics(dt);
    updateReelDOM();
    updateAndRenderReelFx(dt);
  }

  // 승리 / 패배 검사
  if (progress >= 100) {
    finishGame('success');
    return;
  }
  if (progress <= 0) {
    finishGame('fail_escaped');
    return;
  }
  if (timeLeft <= 0) {
    finishGame('fail_timeout');
    return;
  }

  animFrameId = requestAnimationFrame(gameLoop);
}

function updatePhysics(dt) {
  // 1. 제한시간 감소
  if (!qteActive) {
    timeLeft -= dt;
    if (timeLeft < 0) timeLeft = 0;
  }

  // 2. QTE 처리
  if (qteActive) {
    qteTimer -= dt;
    updateQTEDOM();
    if (qteTimer <= 0) {
      resolveQTE(false);
    }
    return;
  }

  // 3. QTE 발동 체크 (영웅/전설/신화)
  const isHighRarity = ['epic', 'legendary', 'mythic'].includes(currentFish.rarity);
  const maxQteCount = currentFish.rarity === 'epic' ? 1 : 2;
  if (isHighRarity && qteTriggeredCount < maxQteCount) {
    let shouldTrigger = false;
    if (qteTriggeredCount === 0 && progress >= 40 && progress <= 65) shouldTrigger = true;
    else if (qteTriggeredCount === 1 && progress >= 70 && progress <= 88) shouldTrigger = true;

    if (shouldTrigger) {
      triggerQTE();
      return;
    }
  }

  // 4. 조준선(Aim) 이동 (좌우 입력)
  // 낚싯대 강화에 따라 회전 조준 속도 상승
  const aimSpeed = 80 + (enhanceBonus * 5);
  aimX += aimMoveDir * aimSpeed * dt;
  aimX = clamp(aimX, 10, 90);

  // 5. 스턴 처리
  if (isStunned) {
    stunTimer -= dt;
    if (stunTimer <= 0) {
      isStunned = false;
    }
  }

  // 6. 물고기 점프(JUMP) 주기 처리
  if (!isStunned) {
    if (!isFishJumping) {
      nextJumpCooldown -= dt;
      if (nextJumpCooldown <= 0) {
        // 물고기 점프 발동!
        isFishJumping = true;
        jumpTimer = jumpWindowTime;
        playSound('fish_jump');
      }
    } else {
      jumpTimer -= dt;
      if (jumpTimer <= 0) {
        // 점프 기회 놓침 (바늘털이 발생: 진행도 -20% 큰 타격!)
        isFishJumping = false;
        nextJumpCooldown = 2.5 + Math.random() * 2.0;
        progress = clamp(progress - 20, 0, 100);
        playSound('qte_fail');

        const app = document.getElementById('app');
        if (app) {
          app.classList.remove('screen-shake');
          void app.offsetWidth;
          app.classList.add('screen-shake');
        }
      }
    }
  }

  // 7. 물고기 폭주(RAGE) 및 좌우 이동 물리
  if (!isStunned) {
    // 영웅/전설/신화 물고기는 진행도 60% 이상(남은 거리 40% 이하)일 때 결사 항전 폭주(RAGE)!
    const isHighRarity = ['epic', 'legendary', 'mythic'].includes(currentFish.rarity);
    if (isHighRarity && progress >= 60 && !isRageMode) {
      isRageMode = true;
      playSound('qte_prompt');
      const app = document.getElementById('app');
      if (app) {
        app.classList.remove('screen-shake');
        void app.offsetWidth;
        app.classList.add('screen-shake');
      }
    }

    fishTurnTimer -= dt;
    if (fishTurnTimer <= 0) {
      fishTargetX = 15 + Math.random() * 70;
      fishTurnTimer = isRageMode ? (0.4 + Math.random() * 0.6) : (0.8 + Math.random() * 1.0);
    }

    const dist = fishTargetX - fishX;
    const runeBonuses = getRodRuneBonuses(state.equippedRod);
    const slowRate = runeBonuses ? runeBonuses.fishSlow : 0;
    const baseSpeed = isRageMode ? fishSpeed * 1.35 : fishSpeed;
    const currentSpeed = baseSpeed * Math.max(0.4, (1 - slowRate));
    const step = currentSpeed * dt;
    if (Math.abs(dist) <= step) {
      fishX = fishTargetX;
    } else {
      fishX += Math.sign(dist) * step;
    }
    fishX = clamp(fishX, 15, 85);
  }

  // 8. 록온 판정 및 진행도 증감
  const runeBonuses = getRodRuneBonuses(state.equippedRod);
  const runeZone = runeBonuses ? runeBonuses.zoneWidth : 0;
  // 낚싯대 조준 반경 너비 (정밀 조준 요구: 기본 너비를 타이트하게 조절 + 룬 보너스)
  const rodWidth = ((currentRodData ? currentRodData.trackingWidth : 20) + (enhanceBonus * 1.8)) * (1 + runeZone);
  const halfWidth = rodWidth / 2;
  const isLockedOn = Math.abs(fishX - aimX) <= halfWidth;

  const runeReelPower = runeBonuses ? runeBonuses.reelPower : 0;
  const reelMult = (currentRodData ? currentRodData.reelMultiplier : 1.0) * (1 + enhanceBonus * 0.05) * (1 + runeReelPower);

  if (isLockedOn) {
    // 록온 상태: 물고기를 당겨옴!
    const stunBonus = isStunned ? 1.6 : 1.0;
    // 당김 속도도 긴장감 있게 적정선 유지
    progress += 10.5 * reelMult * stunBonus * dt;
  } else {
    // 조준을 벗어나면 물고기가 미친 듯이 도망침! (탈출 패널티 -18%/s)
    const lossSpeed = isStunned ? 2.0 : (16.0 + (currentFish.difficulty || 1) * 3);
    progress -= lossSpeed * dt;
  }
  progress = clamp(progress, 0, 100);
}

let lastRenderedFishState = '';

function updateReelDOM() {
  const crosshair = document.getElementById('reel-crosshair');
  const fish3D = document.getElementById('reel-fish-3d');
  const fishEmoji = document.getElementById('fish-avatar-emoji');
  const linePath = document.getElementById('reel-line-path');
  const jumpAlert = document.getElementById('fish-jump-alert');
  const progressFill = document.getElementById('reel-hud-progress-fill');
  const distText = document.getElementById('reel-target-dist');
  const timeText = document.getElementById('reel-hud-time');
  const firstPersonRod = document.getElementById('first-person-rod');

  const runeBonuses = getRodRuneBonuses(state.equippedRod);
  const runeZone = runeBonuses ? runeBonuses.zoneWidth : 0;
  const rodWidth = ((currentRodData ? currentRodData.trackingWidth : 26) + (enhanceBonus * 2.5)) * (1 + runeZone);
  const isLockedOn = Math.abs(fishX - aimX) <= (rodWidth / 2);

  // 1. 조준선 위치 및 실제 판정 크기 반영
  if (crosshair) {
    crosshair.style.left = `${aimX}%`;
    const visualDia = Math.max(66, Math.min(180, Math.round(rodWidth * 2.4)));
    crosshair.style.width = `${visualDia}px`;
    crosshair.style.height = `${visualDia}px`;
    if (isLockedOn) {
      crosshair.classList.add('is-locked');
    } else {
      crosshair.classList.remove('is-locked');
    }
  }

  // 2. 3D 물고기 위치 & 점프 상태
  if (fish3D) {
    fish3D.style.left = `${fishX}%`;
    fish3D.classList.toggle('is-jumping', isFishJumping);
    fish3D.classList.toggle('is-rage-mode', isRageMode);
  }

  if (fishEmoji) {
    const isAlreadyCaught = state.collection && !!state.collection[currentFish?.id];
    const stateKey = isStunned ? 'stunned' : `${currentFish?.id}_${isAlreadyCaught ? 'known' : 'sil'}`;
    if (lastRenderedFishState !== stateKey) {
      lastRenderedFishState = stateKey;
      if (isStunned) {
        fishEmoji.innerHTML = '<span style="font-size: 38px;">💫</span>';
      } else if (currentFish) {
        fishEmoji.innerHTML = getFishSvg(currentFish.id, 58, !isAlreadyCaught);
      }
    }
    fishEmoji.style.display = 'inline-block';
    fishEmoji.style.transform = fishTargetX > fishX ? 'scaleX(-1)' : 'scaleX(1)';
  }

  if (jumpAlert) {
    jumpAlert.hidden = !isFishJumping;
  }

  // 3. 낚싯줄 SVG 실시간 연결선 (1인칭 낚싯대 끝 -> 물고기)
  const w = reelFxW || 380;
  const h = reelFxH || 280;
  const rodAngleDeg = -12 + (aimX - 50) * 0.42;
  const rodTipX = w * 0.78 + (aimX - 50) * 1.4;
  const rodTipY = h * (isHoldingReel ? 0.56 : 0.48);
  const fishCoordX = (fishX / 100) * w;
  const fishCoordY = isFishJumping ? h * 0.24 : h * 0.46;

  if (linePath) {
    const sag = isFishJumping || isLockedOn ? -8 : 28;
    const midX = (rodTipX + fishCoordX) / 2;
    const midY = (rodTipY + fishCoordY) / 2 + sag;
    linePath.setAttribute('d', `M ${rodTipX.toFixed(1)} ${rodTipY.toFixed(1)} Q ${midX.toFixed(1)} ${midY.toFixed(1)} ${fishCoordX.toFixed(1)} ${fishCoordY.toFixed(1)}`);
    linePath.setAttribute('stroke', isFishJumping ? '#ef4444' : isLockedOn ? '#4ade80' : 'rgba(255,255,255,0.78)');
    linePath.setAttribute('stroke-width', isFishJumping || isLockedOn ? '2.5' : '1.8');
  }

  // 4. 1인칭 낚싯대 기울기 & 동적 휨새
  if (firstPersonRod) {
    firstPersonRod.style.transform = `rotate(${rodAngleDeg}deg)`;
    const fpBlank = firstPersonRod.querySelector('.fp-rod-blank');
    if (fpBlank) {
      const bendOffset = isHoldingReel || isFishJumping ? 45 : 130;
      const tipY = isHoldingReel || isFishJumping ? 48 : 20;
      fpBlank.setAttribute('d', `M 170 240 Q 140 ${bendOffset} 50 ${tipY}`);
    }
  }

  // 5. 진행도 및 HUD 정보
  if (progressFill) {
    progressFill.style.width = `${progress}%`;
  }
  if (distText) {
    const remainingMeters = Math.max(0, Math.round((100 - progress) * 0.8));
    distText.textContent = `거리 ${remainingMeters}m`;
  }
  if (timeText) {
    timeText.textContent = `${Math.ceil(timeLeft)}s`;
  }
}

function finishGame(result) {
  isReeling = false;
  qteActive = false;
  isFishJumping = false;
  isStunned = false;
  lastRenderedFishState = '';
  reelParticles.length = 0;
  reelShockwaves.length = 0;

  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }

  const panel = document.getElementById('reel-panel');
  if (panel) {
    panel.hidden = true;
  }

  if (onFinishCallback) {
    onFinishCallback(result, currentFish);
  }
}

// ========================================================
// 🎨 1인칭 릴 액션 Canvas FX 엔진 (원근 파도, 물보라, 충격파, 집중선)
// ========================================================

function initReelFxCanvas() {
  reelParticles.length = 0;
  reelShockwaves.length = 0;
  hitstopTimer = 0;
  speedLineTimer = 0;
  reelElapsed = 0;
  lastRenderedFishState = '';

  const canvas = document.getElementById('reel-fx-canvas');
  if (!canvas || typeof canvas.getContext !== 'function') {
    reelFxCanvas = null;
    reelFxCtx = null;
    return;
  }
  reelFxCanvas = canvas;
  reelFxCtx = canvas.getContext('2d');
  syncReelFxCanvasSize();
}

function syncReelFxCanvasSize() {
  if (!reelFxCanvas || !reelFxCtx) return;
  const parent = reelFxCanvas.parentElement;
  if (!parent) return;
  const rect = parent.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (reelFxCanvas.width !== w || reelFxCanvas.height !== h) {
    reelFxCanvas.width = w;
    reelFxCanvas.height = h;
  }
  reelFxW = rect.width;
  reelFxH = rect.height;
  reelFxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function triggerImpactFx(xNorm, yNorm, color = '#38bdf8') {
  hitstopTimer = 0.055;
  speedLineTimer = 0.35;
  reelShockwaves.push({
    x: xNorm * reelFxW,
    y: yNorm * reelFxH,
    r: 10,
    maxR: Math.max(reelFxW, reelFxH) * 0.45,
    alpha: 0.95,
    color,
  });
  for (let i = 0; i < 20; i++) {
    const angle = (Math.PI * 2 * i) / 20 + Math.random() * 0.3;
    const speed = 110 + Math.random() * 170;
    reelParticles.push({
      x: xNorm * reelFxW,
      y: yNorm * reelFxH,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 2.5 + Math.random() * 3,
      life: 0,
      maxLife: 0.45 + Math.random() * 0.25,
      color,
    });
  }
}

function updateAndRenderReelFx(dt) {
  if (!reelFxCtx) return;
  syncReelFxCanvasSize();
  const ctx = reelFxCtx;
  ctx.clearRect(0, 0, reelFxW, reelFxH);

  // 물고기 이동 물보라 생성
  if (!isFishJumping && Math.random() < (isRageMode ? 0.75 : 0.4)) {
    reelParticles.push({
      x: (fishX / 100) * reelFxW + (Math.random() - 0.5) * 20,
      y: reelFxH * 0.47,
      vx: (Math.random() - 0.5) * 60,
      vy: -55 - Math.random() * 75,
      r: 1.8 + Math.random() * 2.2,
      life: 0,
      maxLife: 0.45,
      color: isRageMode ? '#fca5a5' : '#bae6fd',
    });
  }

  drawPerspectiveWaterGrid(ctx);
  updateAndDrawReelParticles(ctx, dt);
  updateAndDrawShockwaves(ctx, dt);
  if (isRageMode) drawRageLightning(ctx);
  if (speedLineTimer > 0) {
    speedLineTimer = Math.max(0, speedLineTimer - dt);
    drawSpeedLines(ctx, speedLineTimer / 0.35);
  }
}

function drawPerspectiveWaterGrid(ctx) {
  const horizonY = reelFxH * 0.3;
  ctx.save();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 6; i++) {
    const t = ((i / 6 + reelElapsed * 0.28) % 1);
    const y = horizonY + Math.pow(t, 1.7) * (reelFxH - horizonY);
    ctx.globalAlpha = t * 0.45;
    ctx.beginPath();
    for (let x = 0; x <= reelFxW; x += 16) {
      const wave = Math.sin(x * 0.04 + reelElapsed * 4 + i) * (2 + t * 3);
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function updateAndDrawReelParticles(ctx, dt) {
  for (let i = reelParticles.length - 1; i >= 0; i--) {
    const p = reelParticles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      reelParticles.splice(i, 1);
      continue;
    }
    p.vy += 280 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function updateAndDrawShockwaves(ctx, dt) {
  for (let i = reelShockwaves.length - 1; i >= 0; i--) {
    const sw = reelShockwaves[i];
    sw.r += 420 * dt;
    sw.alpha -= dt * 2.1;
    if (sw.alpha <= 0 || sw.r >= sw.maxR) {
      reelShockwaves.splice(i, 1);
      continue;
    }
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = sw.alpha;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRageLightning(ctx) {
  const fx = (fishX / 100) * reelFxW;
  const fy = (isFishJumping ? 0.25 : 0.45) * reelFxH;
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.85)';
  ctx.lineWidth = 2;
  for (let b = 0; b < 2; b++) {
    ctx.beginPath();
    let cx = fx + (Math.random() - 0.5) * 20;
    let cy = fy + (Math.random() - 0.5) * 20;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 3; s++) {
      cx += (Math.random() - 0.5) * 34;
      cy += (Math.random() - 0.5) * 34;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpeedLines(ctx, ratio) {
  const cx = reelFxW * 0.5;
  const cy = reelFxH * 0.42;
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${(ratio * 0.45).toFixed(2)})`;
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * 2 * i) / 16 + reelElapsed * 2;
    const inner = Math.min(reelFxW, reelFxH) * 0.26;
    const outer = Math.max(reelFxW, reelFxH) * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * outer, cy + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}
