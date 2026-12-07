import { FISHING_CONFIG, RODS, BOATS } from './data.js';
import { clamp } from './utils.js';
import { playSound, vibrate } from './sound.js';
import { state, getRodEnhanceLevel, getRodRuneBonuses, getBirdFishingBonuses } from './state.js';
import { getFishSvg } from './fish-icons.js';
import { getCurrentWeather } from './weather.js';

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
const wakeTrail = [];
const lensDroplets = [];
const reelWeatherParticles = [];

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
    vibrate([35, 25, 50]);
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

  // 물고기 속도 밸런스 (보스일 경우 극악의 초고속 기동)
  const diff = fish.difficulty || 1;
  const isBoss = Boolean(fish.isBoss);
  const bossTier = fish.bossTier || 1;
  fishSpeed = isBoss ? (58 + bossTier * 13) : (35 + diff * 13);

  isFishJumping = false;
  jumpTimer = 0;
  // 점프 판정 시간 (보스는 0.65초로 매우 촉박)
  jumpWindowTime = isBoss
    ? Math.max(0.55, 0.72 - (bossTier * 0.03) + (enhanceBonus * 0.02))
    : Math.max(0.8, 1.25 - (diff * 0.08) + (enhanceBonus * 0.04));
  nextJumpCooldown = isBoss ? (1.4 + Math.random() * 1.4) : (2.0 + Math.random() * 2.0);

  isStunned = false;
  stunTimer = 0;
  isRageMode = false;

  progress = isBoss ? 15 : 25; // 보스는 15%부터 시작
  let timeLimit = isBoss ? 28 : Math.max(20, 28 - diff * 1.5); // 보스전 28초 제한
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
    panel.classList.remove('is-breakout');
    const isCin = fish && (fish.rarity === 'legendary' || fish.rarity === 'mythic' || fish.isBoss);
    panel.classList.toggle('is-cinematic', !!isCin);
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
    playCatchBreakout();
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
        // 점프 기회 놓침 (보스는 바늘털이 -18%, 일반은 -12%)
        isFishJumping = false;
        const isBoss = Boolean(currentFish.isBoss);
        nextJumpCooldown = isBoss ? (1.6 + Math.random() * 1.4) : (2.5 + Math.random() * 2.0);
        progress = clamp(progress - (isBoss ? 18 : 12), 0, 100);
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
    const isBoss = Boolean(currentFish.isBoss);
    const rageThreshold = isBoss ? 45 : 60;
    const isHighRarity = ['epic', 'legendary', 'mythic'].includes(currentFish.rarity);
    if ((isHighRarity || isBoss) && progress >= rageThreshold && !isRageMode) {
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
      fishTurnTimer = isBoss
        ? (isRageMode ? (0.28 + Math.random() * 0.35) : (0.45 + Math.random() * 0.55))
        : (isRageMode ? (0.4 + Math.random() * 0.6) : (0.8 + Math.random() * 1.0));
    }

    const dist = fishTargetX - fishX;
    const runeBonuses = getRodRuneBonuses(state.equippedRod);
    const slowRate = runeBonuses ? runeBonuses.fishSlow : 0;
    const rageMult = isBoss ? 1.45 : 1.35;
    const baseSpeed = isRageMode ? fishSpeed * rageMult : fishSpeed;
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
  // 낚싯대 조준 반경 너비 (에코 낚싯대 +10, 조류 도감 보너스, 강화/룬 체감 유지 + 상한 72, 보스전은 조준각 25% 축소)
  const isBoss = Boolean(currentFish.isBoss);
  const ecoWidthBonus = state.hasEcoRod ? 10 : 0;
  const birdBonuses = getBirdFishingBonuses();
  const rawRodWidth = ((currentRodData ? currentRodData.trackingWidth : 20) + (enhanceBonus * 1.8) + ecoWidthBonus + birdBonuses.trackingBonus) * (1 + runeZone);
  const rodWidth = Math.min(72, rawRodWidth) * (isBoss ? 0.75 : 1.0);
  const halfWidth = rodWidth / 2;
  const isLockedOn = Math.abs(fishX - aimX) <= halfWidth;

  const runeReelPower = runeBonuses ? runeBonuses.reelPower : 0;
  const boatPowerMult = 1 + ((BOATS[state.equippedBoat]?.powerBonus || 0) / 100) * 0.5;
  const rawReelMult = (currentRodData ? currentRodData.reelMultiplier : 1.0) * (1 + enhanceBonus * 0.05) * (1 + runeReelPower) * boatPowerMult * (1 + birdBonuses.reelBonus);
  // 보스 HP(300~1000)에 비례해 묵직한 저항감 부여
  const bossResist = isBoss ? clamp(260 / (currentFish.bossHp || 300), 0.32, 0.85) : 1.0;
  const reelMult = Math.min(6.0, rawReelMult) * bossResist;

  if (isLockedOn) {
    // 록온 상태: 물고기를 당겨옴!
    const stunBonus = isStunned ? 1.6 : 1.0;
    progress += 10.5 * reelMult * stunBonus * dt;
  } else {
    // 조준 이탈 패널티 (보스전은 1.45배 빠른 역주행)
    const baseLoss = isStunned ? 1.5 : (8.0 + (currentFish.difficulty || 1) * 2.2);
    const lossSpeed = isBoss && !isStunned ? baseLoss * 1.45 : baseLoss;
    progress -= lossSpeed * dt;
  }
  progress = clamp(progress, 0, 100);
}

let lastRenderedFishState = '';

function getFishDepthMetrics() {
  const depthT = clamp(progress / 100, 0, 1);
  const yNorm = 0.34 + depthT * 0.25; // 멀수록 수평선(34%), 가까워질수록 앞쪽(59%)
  const scale = 0.62 + depthT * 0.78; // 0.62배 -> 1.40배
  return { depthT, yNorm, scale };
}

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
  const horizonGlow = document.querySelector('.reel-horizon-glow');

  const runeBonuses = getRodRuneBonuses(state.equippedRod);
  const runeZone = runeBonuses ? runeBonuses.zoneWidth : 0;
  const rodWidth = ((currentRodData ? currentRodData.trackingWidth : 26) + (enhanceBonus * 2.5)) * (1 + runeZone);
  const isLockedOn = Math.abs(fishX - aimX) <= (rodWidth / 2);
  const { depthT, yNorm, scale } = getFishDepthMetrics();
  const camPanX = (aimX - 50) * -0.3;
  const oceanView = document.getElementById('reel-ocean-view');

  if (oceanView) {
    const tiltDeg = ((fishX - 50) * 0.035 + (aimX - 50) * 0.02);
    oceanView.style.transform = `rotate(${tiltDeg.toFixed(2)}deg) scale(1.035)`;
  }

  if (horizonGlow) {
    horizonGlow.style.transform = `translateX(${camPanX.toFixed(1)}px)`;
  }

  // 1. 2.5D 원근 조준 링 (수면 위에 눕혀진 3D 리티클)
  if (crosshair) {
    crosshair.style.left = `${aimX}%`;
    crosshair.style.top = `${(yNorm * 100).toFixed(1)}%`;
    const visualDia = Math.max(66, Math.min(180, Math.round(rodWidth * 2.4)));
    crosshair.style.width = `${visualDia}px`;
    crosshair.style.height = `${visualDia}px`;
    const ringScale = 0.75 + depthT * 0.45;
    crosshair.style.transform = `translate(-50%, -50%) perspective(420px) rotateX(44deg) scale(${ringScale.toFixed(2)})`;
    crosshair.classList.toggle('is-locked', isLockedOn);
  }

  // 2. 2.5D 물고기 위치 & Z축 원근 크기 & 점프 상태
  if (fish3D) {
    fish3D.style.left = `${fishX}%`;
    fish3D.style.top = `${(yNorm * 100).toFixed(1)}%`;
    fish3D.style.transform = `translate(-50%, -50%) scale(${scale.toFixed(2)})`;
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

  // 3. 낚싯줄 SVG 실시간 연결선 (1인칭 낚싯대 끝 -> 2.5D 물고기 좌표)
  const w = reelFxW || 380;
  const h = reelFxH || 280;
  const rodAngleDeg = -12 + (aimX - 50) * 0.42;
  const rodTipX = w * 0.78 + (aimX - 50) * 1.4;
  const rodTipY = h * (isHoldingReel ? 0.56 : 0.48);
  const fishCoordX = (fishX / 100) * w;
  const fishCoordY = isFishJumping ? h * (yNorm - 0.18) : h * yNorm;

  if (linePath) {
    const sag = isFishJumping || isLockedOn ? -8 : 26;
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
  wakeTrail.length = 0;
  lensDroplets.length = 0;
  reelWeatherParticles.length = 0;

  const oceanView = document.getElementById('reel-ocean-view');
  if (oceanView) oceanView.style.transform = '';

  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }

  const panel = document.getElementById('reel-panel');
  if (panel) {
    panel.hidden = true;
    panel.classList.remove('is-cinematic', 'is-breakout');
  }

  if (onFinishCallback) {
    onFinishCallback(result, currentFish);
  }
}

// 🎬 수면 돌파 포획 컷신 (0.42초 카메라 앞 점프 아크 & 빛 폭발)
function playCatchBreakout() {
  isReeling = false;
  if (animFrameId) {
    cancelAnimationFrame(animFrameId);
    animFrameId = null;
  }

  const panel = document.getElementById('reel-panel');
  const fish3D = document.getElementById('reel-fish-3d');
  if (panel) panel.classList.add('is-breakout');
  if (fish3D) {
    fish3D.style.top = '26%';
    fish3D.style.transform = 'translate(-50%, -50%) scale(2.05)';
  }

  triggerImpactFx(fishX / 100, 0.42, '#fde047');
  updateAndRenderReelFx(0.016);

  setTimeout(() => {
    finishGame('success');
  }, 420);
}

// ========================================================
// 🎨 1인칭 릴 액션 Canvas FX 엔진 (원근 파도, 물보라, 충격파, 집중선)
// ========================================================

function initReelFxCanvas() {
  reelParticles.length = 0;
  reelShockwaves.length = 0;
  wakeTrail.length = 0;
  lensDroplets.length = 0;
  reelWeatherParticles.length = 0;

  const oceanView = document.getElementById('reel-ocean-view');
  if (oceanView) oceanView.style.transform = '';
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
  initReelWebGL();
  initReelWeatherParticles();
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
  spawnLensDroplets(6);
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

const REEL_REGION_PALETTES = {
  lake: { sky1: '#38bdf8', sky2: '#bae6fd', water1: '#0284c7', water2: '#0c4a6e', grid: 'rgba(224,242,254,0.22)' },
  river: { sky1: '#34d399', sky2: '#d1fae5', water1: '#059669', water2: '#064e3b', grid: 'rgba(209,250,229,0.22)' },
  sea: { sky1: '#0284c7', sky2: '#7dd3fc', water1: '#0369a1', water2: '#082f49', grid: 'rgba(186,230,253,0.24)' },
  abyss: { sky1: '#1e1b4b', sky2: '#312e81', water1: '#0f172a', water2: '#020617', grid: 'rgba(56,189,248,0.2)' },
  glacier: { sky1: '#bae6fd', sky2: '#f0fdfa', water1: '#0e7490', water2: '#164e63', grid: 'rgba(255,255,255,0.28)' },
  palace: { sky1: '#be185d', sky2: '#fde68a', water1: '#7e22ce', water2: '#3b0764', grid: 'rgba(253,224,71,0.22)' },
  nebula: { sky1: '#3b0764', sky2: '#7e22ce', water1: '#1e1b4b', water2: '#09090b', grid: 'rgba(192,132,252,0.26)' },
  volcano: { sky1: '#450a0a', sky2: '#ea580c', water1: '#991b1b', water2: '#1c1917', grid: 'rgba(251,146,60,0.28)' },
  timewarp: { sky1: '#312e81', sky2: '#ec4899', water1: '#4c1d95', water2: '#0f172a', grid: 'rgba(244,114,182,0.25)' },
  sky_ocean: { sky1: '#f59e0b', sky2: '#fef08a', water1: '#0284c7', water2: '#1e3a8a', grid: 'rgba(254,240,138,0.28)' },
  rift: { sky1: '#4c1d95', sky2: '#06b6d4', water1: '#1e1b4b', water2: '#09090b', grid: 'rgba(34,211,238,0.28)' },
  horizon: { sky1: '#020617', sky2: '#b45309', water1: '#09090b', water2: '#000000', grid: 'rgba(245,158,11,0.24)' },
  atlantis: { sky1: '#0f766e', sky2: '#99f6e4', water1: '#115e59', water2: '#042f2e', grid: 'rgba(45,212,191,0.26)' },
  chronos: { sky1: '#701a75', sky2: '#fbbf24', water1: '#1e293b', water2: '#0f172a', grid: 'rgba(251,191,36,0.24)' },
  genesis: { sky1: '#fef08a', sky2: '#ffffff', water1: '#38bdf8', water2: '#0369a1', grid: 'rgba(255,255,255,0.34)' },
  cyberpunk: { sky1: '#090d16', sky2: '#ec4899', water1: '#1e1b4b', water2: '#020617', grid: 'rgba(34,211,238,0.34)' },
  fairy_forest: { sky1: '#064e3b', sky2: '#a7f3d0', water1: '#047857', water2: '#022c22', grid: 'rgba(167,243,208,0.25)' },
  void_abyss: { sky1: '#000000', sky2: '#312e81', water1: '#020617', water2: '#000000', grid: 'rgba(129,140,248,0.24)' },
};

function updateAndRenderReelFx(dt) {
  if (!reelFxCtx) return;
  syncReelFxCanvasSize();
  const ctx = reelFxCtx;
  ctx.clearRect(0, 0, reelFxW, reelFxH);

  const { yNorm, scale } = getFishDepthMetrics();
  const fx = (fishX / 100) * reelFxW;
  const fy = yNorm * reelFxH;

  // 낚싯줄 수면 스프레이 & 물고기 V자 물살 궤적
  if (!isFishJumping) {
    if (Math.random() < 0.65) {
      wakeTrail.push({ x: fx, y: fy, size: 12 * scale, life: 0, maxLife: 0.65 });
    }
    if (isHoldingReel && Math.random() < 0.5) {
      reelParticles.push({
        x: fx + (aimX - fishX) * 0.4,
        y: fy - 4,
        vx: (Math.random() - 0.5) * 40,
        vy: -35 - Math.random() * 45,
        r: 1.4 + Math.random() * 1.6,
        life: 0,
        maxLife: 0.32,
        color: '#ffffff',
      });
    }
    if (Math.random() < (isRageMode ? 0.78 : 0.45)) {
      reelParticles.push({
        x: fx + (Math.random() - 0.5) * 20 * scale,
        y: fy,
        vx: (Math.random() - 0.5) * 65 * scale,
        vy: (-55 - Math.random() * 75) * scale,
        r: (1.8 + Math.random() * 2.2) * scale,
        life: 0,
        maxLife: 0.45,
        color: isRageMode ? '#fca5a5' : '#bae6fd',
      });
    }
  }

  renderReelWebGL();
  drawReelRegionBackdrop(ctx);
  drawPerspectiveWaterGrid(ctx);
  drawFishWaterReflection(ctx, fx, fy, scale);
  if (!isFishJumping) drawSpineFishUnderWater(ctx, fx, fy + 8 * scale, scale);
  updateAndDrawWakeTrail(ctx, dt);
  updateAndDrawReelParticles(ctx, dt);
  updateAndDrawShockwaves(ctx, dt);
  if (isRageMode) drawRageLightning(ctx, fx, isFishJumping ? fy - reelFxH * 0.16 : fy);
  updateAndDrawReelWeather(ctx, dt);
  updateAndDrawLensDroplets(ctx, dt);
  if (speedLineTimer > 0) {
    speedLineTimer = Math.max(0, speedLineTimer - dt);
    drawSpeedLines(ctx, speedLineTimer / 0.35);
  }
}

function drawReelRegionBackdrop(ctx) {
  const pal = REEL_REGION_PALETTES[state.currentRegion] || REEL_REGION_PALETTES.lake;
  const horizonY = reelFxH * 0.28;
  const pan = (aimX - 50) * -0.45;

  const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
  skyGrad.addColorStop(0, pal.sky1);
  skyGrad.addColorStop(1, pal.sky2);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, reelFxW, horizonY);

  // 원경 2.5D 실루엣 (패럴랙스 이동)
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.moveTo(-40, horizonY);
  for (let x = -40; x <= reelFxW + 40; x += 48) {
    const h = 14 + Math.abs(Math.sin((x - pan) * 0.025)) * 22;
    ctx.lineTo(x, horizonY - h);
  }
  ctx.lineTo(reelFxW + 40, horizonY);
  ctx.closePath();
  ctx.fill();

  if (!reelGl) {
    const waterGrad = ctx.createLinearGradient(0, horizonY, 0, reelFxH);
    waterGrad.addColorStop(0, pal.water1);
    waterGrad.addColorStop(1, pal.water2);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, horizonY, reelFxW, reelFxH - horizonY);
  }
}

function drawPerspectiveWaterGrid(ctx) {
  const pal = REEL_REGION_PALETTES[state.currentRegion] || REEL_REGION_PALETTES.lake;
  const horizonY = reelFxH * 0.28;
  const vanishX = reelFxW * 0.5 + (aimX - 50) * -1.2;

  ctx.save();
  ctx.strokeStyle = pal.grid;
  ctx.lineWidth = 1.1;

  // 2.5D 방사형 원근 경선 (소실점에서 카메라로 뻗어나감)
  for (let i = -5; i <= 5; i++) {
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.moveTo(vanishX + i * 24, horizonY);
    ctx.lineTo(vanishX + i * 115, reelFxH);
    ctx.stroke();
  }

  // 다가오는 2.5D 수평 파도선
  for (let i = 1; i <= 7; i++) {
    const t = ((i / 7 + reelElapsed * 0.3) % 1);
    const y = horizonY + Math.pow(t, 1.85) * (reelFxH - horizonY);
    ctx.globalAlpha = t * 0.55;
    ctx.beginPath();
    for (let x = 0; x <= reelFxW; x += 18) {
      const wave = Math.sin(x * 0.04 + reelElapsed * 4.5 + i) * (1.5 + t * 3.5);
      if (x === 0) ctx.moveTo(x, y + wave);
      else ctx.lineTo(x, y + wave);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawFishWaterReflection(ctx, fx, fy, scale) {
  ctx.save();
  const shimmer = Math.sin(reelElapsed * 7) * 3;
  ctx.fillStyle = isRageMode ? 'rgba(239, 68, 68, 0.22)' : 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(fx + shimmer, fy + 18 * scale, 22 * scale, 6 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// 🐟 관절 척추(Spine Kinematics) 기반 S자 수중 유영 실루엣
function drawSpineFishUnderWater(ctx, fx, fy, scale) {
  const dir = fishTargetX > fishX ? -1 : 1;
  const freq = isRageMode ? 15 : 8;
  const segCount = 6;
  const radii = [9, 10, 8, 6, 4, 7];

  ctx.save();
  ctx.fillStyle = isRageMode ? 'rgba(220, 38, 38, 0.32)' : 'rgba(2, 132, 199, 0.38)';
  for (let i = 0; i < segCount; i++) {
    const wave = Math.sin(reelElapsed * freq - i * 0.75) * (2.5 + i * 1.4) * scale;
    const sx = fx - dir * i * 7.5 * scale;
    const sy = fy + wave * 0.45;
    const r = radii[i] * scale;
    ctx.beginPath();
    ctx.ellipse(sx, sy, r * 1.1, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function updateAndDrawWakeTrail(ctx, dt) {
  for (let i = wakeTrail.length - 1; i >= 0; i--) {
    const w = wakeTrail[i];
    w.life += dt;
    if (w.life >= w.maxLife) {
      wakeTrail.splice(i, 1);
      continue;
    }
    const prog = w.life / w.maxLife;
    const radius = w.size * (0.6 + prog * 1.9);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${((1 - prog) * 0.5).toFixed(2)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(w.x, w.y + prog * 18, radius, radius * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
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

function drawRageLightning(ctx, fx, fy) {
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

// ========================================================
// 💧 카메라 렌즈 물방울 & 릴 화면 날씨·지역 파티클
// ========================================================
function spawnLensDroplets(count = 5) {
  for (let i = 0; i < count; i++) {
    lensDroplets.push({
      x: 0.1 + Math.random() * 0.8,
      y: 0.15 + Math.random() * 0.65,
      r: 4 + Math.random() * 6,
      vy: 0.04 + Math.random() * 0.06,
      life: 0,
      maxLife: 1.6 + Math.random() * 0.9,
    });
  }
  if (lensDroplets.length > 18) lensDroplets.splice(0, lensDroplets.length - 18);
}

function updateAndDrawLensDroplets(ctx, dt) {
  for (let i = lensDroplets.length - 1; i >= 0; i--) {
    const d = lensDroplets[i];
    d.life += dt;
    d.y += d.vy * dt;
    if (d.life >= d.maxLife || d.y > 1.05) {
      lensDroplets.splice(i, 1);
      continue;
    }
    const px = d.x * reelFxW;
    const py = d.y * reelFxH;
    const alpha = Math.min(1, (1 - d.life / d.maxLife) * 1.4);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(px, py, d.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(px - d.r * 0.3, py - d.r * 0.3, d.r * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function initReelWeatherParticles() {
  reelWeatherParticles.length = 0;
  for (let i = 0; i < 24; i++) {
    reelWeatherParticles.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.06,
      vy: 0.2 + Math.random() * 0.4,
      size: 1.5 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
    });
  }
}

function updateAndDrawReelWeather(ctx, dt) {
  const weather = getCurrentWeather();
  const region = state.currentRegion || 'lake';
  const isRain = weather === 'rainy';
  const isSnow = region === 'glacier';
  const isEmber = region === 'volcano' || state.isFeverActive;
  const isGlow = region === 'fairy_forest' || region === 'cyberpunk' || weather === 'night';
  if (!isRain && !isSnow && !isEmber && !isGlow) return;

  ctx.save();
  for (const p of reelWeatherParticles) {
    p.phase += dt * 3;
    if (isRain) {
      p.x -= dt * 0.22;
      p.y += dt * 1.4;
    } else if (isEmber) {
      p.x += Math.sin(p.phase) * 0.04 * dt;
      p.y -= dt * 0.35;
    } else {
      p.x += (p.vx + Math.sin(p.phase) * 0.03) * dt;
      p.y += p.vy * 0.4 * dt;
    }
    if (p.y > 1.05) p.y = -0.04;
    if (p.y < -0.06) p.y = 1.02;
    if (p.x < -0.05) p.x = 1.04;
    if (p.x > 1.05) p.x = -0.04;

    const px = p.x * reelFxW;
    const py = p.y * reelFxH;
    if (isRain) {
      ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 4, py + 14);
      ctx.stroke();
    } else if (isSnow) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (isEmber) {
      ctx.fillStyle = 'rgba(251, 146, 60, 0.8)';
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (isGlow) {
      ctx.fillStyle = region === 'cyberpunk' ? 'rgba(34, 211, 238, 0.75)' : 'rgba(190, 242, 100, 0.75)';
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

// ========================================================
// 🌐 1인칭 릴 전용 WebGL 원근(Perspective) 바다 셰이더
// ========================================================
let reelGl = null;
let reelGlCanvas = null;
let reelGlProg = null;
let reelGlUniforms = {};

const REEL_VS = `attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;
const REEL_FS = `
  precision mediump float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_pan;
  uniform vec3 u_w1;
  uniform vec3 u_w2;

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float yTop = 1.0 - uv.y;
    if (yTop < 0.28) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float depth = (yTop - 0.28) / 0.72;
    float z = 1.0 / max(depth, 0.045);
    float wx = (uv.x - 0.5 + u_pan) * z;

    float w1 = sin(wx * 4.2 + u_time * 3.0 + z * 1.6);
    float w2 = cos(wx * 6.8 - z * 2.4 - u_time * 2.2);
    float crest = smoothstep(0.95, 1.85, w1 + w2) * (1.0 - depth * 0.4);
    float mist = exp(-depth * 14.0) * 0.55;

    vec3 col = mix(u_w1, u_w2, depth);
    col = mix(col, vec3(0.88, 0.96, 1.0), clamp(crest * 0.65 + mist, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
  }
`;

function hexToRgb01(hex) {
  const clean = (hex || '#0284c7').replace('#', '');
  const n = parseInt(clean, 16);
  if (Number.isNaN(n)) return [0.05, 0.45, 0.75];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

function initReelWebGL() {
  if (reelGl) return;
  reelGlCanvas = document.getElementById('reel-shader-canvas');
  if (!reelGlCanvas || typeof reelGlCanvas.getContext !== 'function') return;

  reelGl = reelGlCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!reelGl) return;

  const compile = (type, src) => {
    const s = reelGl.createShader(type);
    reelGl.shaderSource(s, src);
    reelGl.compileShader(s);
    return reelGl.getShaderParameter(s, reelGl.COMPILE_STATUS) ? s : null;
  };
  const vs = compile(reelGl.VERTEX_SHADER, REEL_VS);
  const fs = compile(reelGl.FRAGMENT_SHADER, REEL_FS);
  if (!vs || !fs) { reelGl = null; return; }

  reelGlProg = reelGl.createProgram();
  reelGl.attachShader(reelGlProg, vs);
  reelGl.attachShader(reelGlProg, fs);
  reelGl.linkProgram(reelGlProg);
  if (!reelGl.getProgramParameter(reelGlProg, reelGl.LINK_STATUS)) { reelGl = null; return; }

  const buf = reelGl.createBuffer();
  reelGl.bindBuffer(reelGl.ARRAY_BUFFER, buf);
  reelGl.bufferData(reelGl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), reelGl.STATIC_DRAW);
  const loc = reelGl.getAttribLocation(reelGlProg, 'a_pos');
  reelGl.enableVertexAttribArray(loc);
  reelGl.vertexAttribPointer(loc, 2, reelGl.FLOAT, false, 0, 0);

  reelGlUniforms = {
    res: reelGl.getUniformLocation(reelGlProg, 'u_res'),
    time: reelGl.getUniformLocation(reelGlProg, 'u_time'),
    pan: reelGl.getUniformLocation(reelGlProg, 'u_pan'),
    w1: reelGl.getUniformLocation(reelGlProg, 'u_w1'),
    w2: reelGl.getUniformLocation(reelGlProg, 'u_w2'),
  };
}

function renderReelWebGL() {
  if (!reelGl || !reelGlCanvas || !reelGlProg) return;
  const w = Math.max(1, Math.round(reelFxW));
  const h = Math.max(1, Math.round(reelFxH));
  if (reelGlCanvas.width !== w || reelGlCanvas.height !== h) {
    reelGlCanvas.width = w;
    reelGlCanvas.height = h;
  }
  const pal = REEL_REGION_PALETTES[state.currentRegion] || REEL_REGION_PALETTES.lake;
  const c1 = hexToRgb01(pal.water1);
  const c2 = hexToRgb01(pal.water2);

  reelGl.viewport(0, 0, w, h);
  reelGl.clearColor(0, 0, 0, 0);
  reelGl.clear(reelGl.COLOR_BUFFER_BIT);
  reelGl.useProgram(reelGlProg);
  reelGl.uniform2f(reelGlUniforms.res, w, h);
  reelGl.uniform1f(reelGlUniforms.time, reelElapsed);
  reelGl.uniform1f(reelGlUniforms.pan, (aimX - 50) * -0.004);
  reelGl.uniform3f(reelGlUniforms.w1, c1[0], c1[1], c1[2]);
  reelGl.uniform3f(reelGlUniforms.w2, c2[0], c2[1], c2[2]);
  reelGl.drawArrays(reelGl.TRIANGLE_STRIP, 0, 4);
}
