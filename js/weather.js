import { state } from './state.js';

// 날씨 시스템 (맑음, 비, 안개, 밤)
export const WeatherType = {
  SUNNY: 'sunny',
  RAINY: 'rainy',
  FOGGY: 'foggy',
  NIGHT: 'night',
};

export const WEATHERS = {
  sunny: { id: 'sunny', name: '맑음', emoji: '☀️', bonusRarity: null },
  rainy: { id: 'rainy', name: '비', emoji: '🌧️', bonusRarity: 'rare' },
  foggy: { id: 'foggy', name: '안개', emoji: '🌫️', bonusRarity: 'epic' },
  night: { id: 'night', name: '밤하늘', emoji: '🌙', bonusRarity: 'legendary' },
};

let currentWeather = WeatherType.SUNNY;

export function getCurrentWeather() {
  return currentWeather;
}

export function cycleWeather() {
  const list = [WeatherType.SUNNY, WeatherType.RAINY, WeatherType.FOGGY, WeatherType.NIGHT];
  const nextIdx = (list.indexOf(currentWeather) + 1) % list.length;
  currentWeather = list[nextIdx];
  updateWeatherVisual();
  return WEATHERS[currentWeather];
}

export function updateWeatherVisual() {
  if (typeof document === 'undefined') return;
  const scene = document.getElementById('fishing-scene');
  const weatherBadge = document.getElementById('fishing-weather-badge');

  if (weatherBadge) {
    const w = WEATHERS[currentWeather];
    weatherBadge.textContent = `${w.emoji} ${w.name}`;
  }

  if (scene) {
    scene.classList.remove('weather-sunny', 'weather-rainy', 'weather-foggy', 'weather-night');
    scene.classList.add(`weather-${currentWeather}`);
  }
}

// ========================================================
// 🎨 실시간 60fps Canvas 2D 환경·수면·생태계·파티클 엔진
// ========================================================

let envCanvas = null;
let envCtx = null;
let envWidth = 400;
let envHeight = 300;
let envAnimId = null;
let lastFrameTime = 0;
let elapsedSec = 0;

const ambientParticles = [];
const swimmingFish = [];
const waterRipples = [];
const splashDrops = [];
const skyStars = [];

const WATERLINE_RATIO = 0.44;
const SPACE_REGIONS = new Set(['nebula', 'rift', 'horizon', 'chronos', 'void_abyss']);

function initEntities() {
  skyStars.length = 0;
  for (let i = 0; i < 36; i++) {
    skyStars.push({
      x: Math.random(),
      y: Math.random() * 0.4,
      r: 0.6 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
    });
  }

  swimmingFish.length = 0;
  for (let i = 0; i < 7; i++) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    swimmingFish.push({
      x: Math.random(),
      y: 0.52 + Math.random() * 0.4,
      dir,
      speed: (0.03 + Math.random() * 0.045) * dir,
      size: 10 + Math.random() * 14,
      tailPhase: Math.random() * Math.PI * 2,
      depthAlpha: 0.22 + Math.random() * 0.25,
    });
  }

  ambientParticles.length = 0;
  for (let i = 0; i < 32; i++) {
    ambientParticles.push(createAmbientParticle(true));
  }
}

function createAmbientParticle(randomY = false) {
  return {
    x: Math.random(),
    y: randomY ? Math.random() : -0.05,
    vx: (Math.random() - 0.5) * 0.04,
    vy: 0.08 + Math.random() * 0.16,
    size: 1.5 + Math.random() * 2.5,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.35 + Math.random() * 0.5,
  };
}

export function spawnCanvasSplash(xNorm = 0.45, yNorm = 0.45, count = 12, color = '#e0f2fe') {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * 0.15 - Math.random() * Math.PI * 0.7;
    const speed = 70 + Math.random() * 120;
    splashDrops.push({
      x: xNorm * envWidth,
      y: yNorm * envHeight,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      r: 2 + Math.random() * 2.8,
      life: 0,
      maxLife: 0.45 + Math.random() * 0.3,
      color,
    });
  }
  spawnRipple(xNorm, yNorm, true);
}

export function spawnRipple(xNorm = 0.45, yNorm = 0.45, strong = false) {
  waterRipples.push({
    x: xNorm,
    y: yNorm,
    radius: strong ? 6 : 2,
    maxRadius: strong ? 44 : 22,
    alpha: strong ? 0.85 : 0.45,
    speed: strong ? 48 : 26,
  });
}

function syncCanvasSize() {
  if (!envCanvas) return;
  const parent = envCanvas.parentElement;
  if (!parent) return;
  const rect = parent.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (envCanvas.width !== targetW || envCanvas.height !== targetH) {
    envCanvas.width = targetW;
    envCanvas.height = targetH;
  }
  envWidth = rect.width;
  envHeight = rect.height;
  envCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function initEnvironmentCanvas() {
  if (typeof document === 'undefined') return;
  const canvas = document.getElementById('fishing-env-canvas');
  if (!canvas || typeof canvas.getContext !== 'function') return;

  envCanvas = canvas;
  envCtx = canvas.getContext('2d');
  if (!envCtx) return;

  initEntities();
  syncCanvasSize();
  initWebGLWaterShader();

  if (envAnimId) cancelAnimationFrame(envAnimId);
  lastFrameTime = performance.now();
  envAnimId = requestAnimationFrame(stepEnvironment);
}

function stepEnvironment(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
  lastFrameTime = now;
  elapsedSec += dt;

  if (state.activeTab === 'fishing' && envCtx) {
    syncCanvasSize();
    updateEntities(dt);
    renderWebGLWater();
    renderEnvironment(dt);
  }

  envAnimId = requestAnimationFrame(stepEnvironment);
}

function updateEntities(dt) {
  updateFishSchool(dt);
  updateParticles(dt);
  updateRipplesAndSplash(dt);
}

function updateFishSchool(dt) {
  const attractToBobber = state.isFishingActive;
  for (const fish of swimmingFish) {
    fish.tailPhase += dt * (attractToBobber ? 9 : 5.5);
    if (attractToBobber && Math.abs(fish.x - 0.45) > 0.06 && Math.random() < 0.03) {
      fish.dir = fish.x < 0.45 ? 1 : -1;
      fish.speed = Math.abs(fish.speed) * fish.dir;
    }
    fish.x += fish.speed * dt;
    if (fish.x > 1.08) {
      fish.x = 1.08;
      fish.dir = -1;
      fish.speed = -Math.abs(fish.speed);
    } else if (fish.x < -0.08) {
      fish.x = -0.08;
      fish.dir = 1;
      fish.speed = Math.abs(fish.speed);
    }
  }
}

function updateParticles(dt) {
  const isRain = currentWeather === WeatherType.RAINY;
  for (let i = 0; i < ambientParticles.length; i++) {
    const p = ambientParticles[i];
    p.phase += dt * 3;
    if (isRain) {
      p.x -= dt * 0.14;
      p.y += dt * 1.15;
      if (p.y >= WATERLINE_RATIO + 0.03) {
        if (Math.random() < 0.22) spawnRipple(p.x, p.y, false);
        ambientParticles[i] = createAmbientParticle(false);
      }
    } else {
      p.x += (p.vx + Math.sin(p.phase) * 0.015) * dt;
      p.y += p.vy * 0.35 * dt;
      if (p.y > 0.98 || p.x < -0.05 || p.x > 1.05) {
        ambientParticles[i] = createAmbientParticle(false);
      }
    }
  }
}

function updateRipplesAndSplash(dt) {
  for (let i = waterRipples.length - 1; i >= 0; i--) {
    const r = waterRipples[i];
    r.radius += r.speed * dt;
    r.alpha -= dt * 0.75;
    if (r.alpha <= 0 || r.radius >= r.maxRadius) {
      waterRipples.splice(i, 1);
    }
  }
  for (let i = splashDrops.length - 1; i >= 0; i--) {
    const d = splashDrops[i];
    d.life += dt;
    d.vy += 320 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    if (d.life >= d.maxLife) {
      splashDrops.splice(i, 1);
    }
  }
}

function renderEnvironment(dt = 0.016) {
  const ctx = envCtx;
  ctx.clearRect(0, 0, envWidth, envHeight);
  drawSkyCelestials(ctx);
  drawParallaxTerrain(ctx);
  drawPatrolDrone(ctx);
  drawGodRays(ctx);
  drawWaterReflections(ctx);
  drawSwimmingFish(ctx);
  drawWaveSurface(ctx);
  drawRipples(ctx);
  drawWeatherParticles(ctx);
  drawSplashDrops(ctx);
  updateAndDrawLightning(ctx, dt);
}

function drawPatrolDrone(ctx) {
  if (typeof window === 'undefined' || !window.__isDroneActive) return;
  const dx = envWidth * (0.5 + Math.sin(elapsedSec * 1.1) * 0.28);
  const dy = envHeight * 0.16 + Math.sin(elapsedSec * 3.2) * 3;

  ctx.save();
  // 수면을 향한 소나 스캔 레이저 빔
  const beamGrad = ctx.createLinearGradient(dx, dy + 6, dx, envHeight * WATERLINE_RATIO);
  beamGrad.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
  beamGrad.addColorStop(1, 'rgba(34, 211, 238, 0.04)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(dx - 4, dy + 6);
  ctx.lineTo(dx + 4, dy + 6);
  ctx.lineTo(dx + 28, envHeight * WATERLINE_RATIO);
  ctx.lineTo(dx - 28, envHeight * WATERLINE_RATIO);
  ctx.closePath();
  ctx.fill();

  // 드론 동체 & 로터
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = '#22d3ee';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(dx, dy, 12, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const rotorW = 6 + Math.abs(Math.sin(elapsedSec * 28)) * 5;
  ctx.strokeStyle = '#bae6fd';
  ctx.beginPath();
  ctx.moveTo(dx - 11 - rotorW, dy - 4);
  ctx.lineTo(dx - 11 + rotorW, dy - 4);
  ctx.moveTo(dx + 11 - rotorW, dy - 4);
  ctx.lineTo(dx + 11 + rotorW, dy - 4);
  ctx.stroke();
  ctx.restore();
}

function drawWaterReflections(ctx) {
  const waterY = envHeight * WATERLINE_RATIO;
  ctx.save();
  // 배 수면 거울 반사
  const boatX = envWidth * 0.17;
  for (let i = 0; i < 4; i++) {
    const wy = waterY + 8 + i * 6;
    const waveOffset = Math.sin(elapsedSec * 3 + i * 1.1) * 4;
    ctx.fillStyle = `rgba(15, 23, 42, ${(0.18 - i * 0.035).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(boatX + waveOffset, wy, 36 - i * 6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // 찌 수면 반사 (낚시 중일 때)
  if (state.isFishingActive) {
    const bobX = envWidth * 0.45 + Math.sin(elapsedSec * 4) * 2;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
    ctx.beginPath();
    ctx.ellipse(bobX, waterY + 10, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSkyCelestials(ctx) {
  const region = state.currentRegion || 'lake';
  const isNight = currentWeather === WeatherType.NIGHT || SPACE_REGIONS.has(region);

  if (isNight) {
    for (const s of skyStars) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(elapsedSec * 1.6 + s.phase));
      ctx.fillStyle = `rgba(255, 255, 255, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(s.x * envWidth, s.y * envHeight, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (region === 'horizon' || region === 'void_abyss') {
    drawBlackHoleHalo(ctx);
  } else if (currentWeather === WeatherType.SUNNY && !SPACE_REGIONS.has(region)) {
    const sx = envWidth * 0.82;
    const sy = envHeight * 0.16;
    const grad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 52);
    grad.addColorStop(0, 'rgba(255, 251, 214, 0.9)');
    grad.addColorStop(0.35, 'rgba(253, 224, 71, 0.38)');
    grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, 52, 0, Math.PI * 2);
    ctx.fill();

    // 2.5D 떠가는 구름 & 갈매기 실루엣
    drawCloudsAndBirds(ctx);
  }
}

function drawCloudsAndBirds(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  for (let i = 0; i < 3; i++) {
    const cx = (((i * 0.36 + elapsedSec * (0.012 + i * 0.004)) % 1.2) - 0.1) * envWidth;
    const cy = envHeight * (0.1 + i * 0.06);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 28 + i * 6, 9 + i * 2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 16, cy - 3, 18, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
  ctx.lineWidth = 1.4;
  for (let b = 0; b < 2; b++) {
    const bx = (((b * 0.48 + elapsedSec * 0.032) % 1.15) - 0.08) * envWidth;
    const by = envHeight * (0.14 + b * 0.07) + Math.sin(elapsedSec * 3 + b) * 3;
    const flap = Math.sin(elapsedSec * 7 + b * 2) * 3;
    ctx.beginPath();
    ctx.moveTo(bx - 6, by + flap);
    ctx.quadraticCurveTo(bx - 3, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 3, bx + 6, by + flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBlackHoleHalo(ctx) {
  const cx = envWidth * 0.5;
  const cy = envHeight * 0.21;
  const pulse = 22 + Math.sin(elapsedSec * 2) * 2;
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, pulse + 20);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.95)');
  grad.addColorStop(0.45, 'rgba(139, 92, 246, 0.55)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, pulse + 20, 0, Math.PI * 2);
  ctx.fill();
}

function drawGodRays(ctx) {
  const waterY = envHeight * WATERLINE_RATIO;
  const rayAlpha = currentWeather === WeatherType.NIGHT ? 0.05 : 0.11;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const baseX = envWidth * (0.18 + i * 0.22) + Math.sin(elapsedSec * 0.7 + i) * 14;
    const grad = ctx.createLinearGradient(baseX, waterY, baseX - 30, envHeight);
    grad.addColorStop(0, `rgba(224, 242, 254, ${rayAlpha})`);
    grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(baseX - 10, waterY);
    ctx.lineTo(baseX + 18, waterY);
    ctx.lineTo(baseX - 18, envHeight);
    ctx.lineTo(baseX - 62, envHeight);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSwimmingFish(ctx) {
  for (const fish of swimmingFish) {
    const px = fish.x * envWidth;
    const py = fish.y * envHeight + Math.sin(elapsedSec * 1.8 + fish.tailPhase * 0.3) * 3;
    const tailAngle = Math.sin(fish.tailPhase) * 0.35;
    const s = fish.size;

    ctx.save();
    ctx.translate(px, py);
    ctx.scale(fish.dir, 1);
    ctx.fillStyle = `rgba(6, 20, 40, ${fish.depthAlpha.toFixed(2)})`;

    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.62, s * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(-s * 0.56, 0);
    ctx.rotate(tailAngle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-s * 0.42, -s * 0.26);
    ctx.lineTo(-s * 0.32, 0);
    ctx.lineTo(-s * 0.42, s * 0.26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }
}

function drawWaveSurface(ctx) {
  const baseY = envHeight * WATERLINE_RATIO;
  ctx.save();
  ctx.strokeStyle = state.isFeverActive ? 'rgba(253, 224, 71, 0.85)' : 'rgba(224, 242, 254, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= envWidth; x += 6) {
    const wave = Math.sin(x * 0.03 + elapsedSec * 2.4) * 2.6 + Math.cos(x * 0.015 - elapsedSec * 1.5) * 1.6;
    const y = baseY + wave;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // 수면 반짝임 윤슬 글린트
  for (let i = 0; i < 6; i++) {
    const gx = ((i * 0.17 + elapsedSec * 0.04) % 1) * envWidth;
    const gy = baseY + 6 + (i % 3) * 8;
    const alpha = 0.2 + 0.4 * Math.abs(Math.sin(elapsedSec * 3 + i));
    ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.fillRect(gx, gy, 14 + (i % 2) * 8, 1.5);
  }
  ctx.restore();
}

function drawRipples(ctx) {
  for (const r of waterRipples) {
    ctx.strokeStyle = `rgba(224, 242, 254, ${Math.max(0, r.alpha).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(r.x * envWidth, r.y * envHeight, r.radius, r.radius * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawWeatherParticles(ctx) {
  const region = state.currentRegion || 'lake';
  const isRain = currentWeather === WeatherType.RAINY;

  for (const p of ambientParticles) {
    const px = p.x * envWidth;
    const py = p.y * envHeight;
    if (isRain) {
      ctx.strokeStyle = `rgba(224, 242, 254, ${(p.alpha * 0.75).toFixed(2)})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - 3, py + 11);
      ctx.stroke();
    } else if (region === 'glacier') {
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, p.size * 0.9, 0, Math.PI * 2);
      ctx.fill();
    } else if (region === 'volcano' || state.isFeverActive) {
      ctx.fillStyle = `rgba(251, 146, 60, ${p.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, envHeight - py, p.size * 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (region === 'fairy_forest' || region === 'cyberpunk' || currentWeather === WeatherType.NIGHT) {
      const glowColor = region === 'cyberpunk' ? '34, 211, 238' : '190, 242, 100';
      const tw = p.alpha * (0.5 + 0.5 * Math.sin(elapsedSec * 4 + p.phase));
      ctx.fillStyle = `rgba(${glowColor}, ${tw.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSplashDrops(ctx) {
  for (const d of splashDrops) {
    const alpha = Math.max(0, 1 - d.life / d.maxLife);
    ctx.fillStyle = d.color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ========================================================
// ⛰️ 5단 패럴랙스 중경 지형 & 폭풍우 번개 동적 조명
// ========================================================
let lightningAlpha = 0;
let lightningBolt = null;

function drawParallaxTerrain(ctx) {
  const waterY = envHeight * WATERLINE_RATIO;
  const shift = Math.sin(elapsedSec * 0.25) * 6;
  const region = state.currentRegion || 'lake';

  ctx.save();
  // 원경 산맥/지형 레이어
  ctx.fillStyle = SPACE_REGIONS.has(region) ? 'rgba(30, 27, 75, 0.32)' : 'rgba(15, 23, 42, 0.16)';
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (let x = 0; x <= envWidth; x += 24) {
    const h = 16 + Math.sin(x * 0.018 + 1.2) * 10 + Math.cos(x * 0.04) * 5;
    ctx.lineTo(x, waterY - h);
  }
  ctx.lineTo(envWidth, waterY);
  ctx.closePath();
  ctx.fill();

  // 중경 등대 / 섬 실루엣 (우측 원경)
  const lx = envWidth * 0.86 + shift * 0.5;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.beginPath();
  ctx.ellipse(lx, waterY, 26, 7, 0, Math.PI, 0);
  ctx.fill();
  if (!SPACE_REGIONS.has(region)) {
    ctx.fillRect(lx - 3, waterY - 22, 6, 17);
    const beamAlpha = 0.12 + 0.12 * Math.abs(Math.sin(elapsedSec * 1.4));
    ctx.fillStyle = `rgba(254, 240, 138, ${beamAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(lx, waterY - 21);
    ctx.lineTo(lx - 55, waterY - 34);
    ctx.lineTo(lx - 55, waterY - 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function updateAndDrawLightning(ctx, dt) {
  if (currentWeather !== WeatherType.RAINY) {
    lightningAlpha = 0;
    return;
  }
  if (lightningAlpha <= 0 && Math.random() < 0.004) {
    lightningAlpha = 0.75;
    const startX = envWidth * (0.2 + Math.random() * 0.6);
    lightningBolt = [{ x: startX, y: 0 }];
    let cx = startX;
    let cy = 0;
    for (let i = 0; i < 5; i++) {
      cx += (Math.random() - 0.5) * 28;
      cy += (envHeight * WATERLINE_RATIO) / 5;
      lightningBolt.push({ x: cx, y: cy });
    }
  }
  if (lightningAlpha > 0) {
    ctx.save();
    ctx.fillStyle = `rgba(224, 242, 254, ${(lightningAlpha * 0.35).toFixed(2)})`;
    ctx.fillRect(0, 0, envWidth, envHeight);
    if (lightningBolt && lightningAlpha > 0.25) {
      ctx.strokeStyle = `rgba(255, 255, 255, ${lightningAlpha.toFixed(2)})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      lightningBolt.forEach((pt, idx) => (idx === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y)));
      ctx.stroke();
    }
    ctx.restore();
    lightningAlpha = Math.max(0, lightningAlpha - dt * 2.8);
  }
}

// ========================================================
// 🌐 WebGL GLSL 실시간 GPU 수면·굴절·윤슬 셰이더 엔진
// ========================================================
let gl = null;
let glCanvas = null;
let glProgram = null;
let glUniforms = {};

const VS_SRC = `
  attribute vec2 a_pos;
  void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }
`;

const FS_SRC = `
  precision mediump float;
  uniform vec2 u_res;
  uniform float u_time;
  uniform float u_waterline;
  uniform float u_fever;
  uniform float u_storm;

  void main() {
    vec2 uv = gl_FragCoord.xy / u_res;
    float yTop = 1.0 - uv.y;
    if (yTop < u_waterline) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float depth = (yTop - u_waterline) / (1.0 - u_waterline);
    float freq = mix(18.0, 32.0, u_storm);
    float spd = mix(1.6, 3.4, u_storm);

    // 다중 파동 간섭을 이용한 수면 굴절 & 윤슬(Caustics)
    float w1 = sin(uv.x * freq + u_time * spd + depth * 12.0);
    float w2 = cos(uv.x * (freq * 1.6) - u_time * (spd * 1.3) + depth * 18.0);
    float w3 = sin((uv.x + depth * 0.5) * 28.0 + u_time * 2.1);
    float caustic = smoothstep(0.55, 0.98, (w1 + w2 + w3) / 3.0 * 0.5 + 0.5);

    // 수평선 림라이트 반짝임
    float rim = exp(-depth * 24.0) * 0.45;
    vec3 glintCol = u_fever > 0.5 ? vec3(1.0, 0.88, 0.35) : vec3(0.72, 0.94, 1.0);
    vec3 baseTint = mix(vec3(0.12, 0.55, 0.85), vec3(0.04, 0.12, 0.28), depth);

    float alpha = (0.14 + depth * 0.26) + caustic * (0.24 * (1.0 - depth * 0.55)) + rim;
    vec3 finalCol = mix(baseTint, glintCol, clamp(caustic * 0.75 + rim, 0.0, 1.0));
    gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.65));
  }
`;

function initWebGLWaterShader() {
  glCanvas = document.getElementById('fishing-shader-canvas');
  if (!glCanvas || typeof glCanvas.getContext !== 'function') return;

  gl = glCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  if (!gl) return;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) return null;
    return s;
  };

  const vs = compile(gl.VERTEX_SHADER, VS_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FS_SRC);
  if (!vs || !fs) { gl = null; return; }

  glProgram = gl.createProgram();
  gl.attachShader(glProgram, vs);
  gl.attachShader(glProgram, fs);
  gl.linkProgram(glProgram);
  if (!gl.getProgramParameter(glProgram, gl.LINK_STATUS)) { gl = null; return; }

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(glProgram, 'a_pos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  glUniforms = {
    res: gl.getUniformLocation(glProgram, 'u_res'),
    time: gl.getUniformLocation(glProgram, 'u_time'),
    waterline: gl.getUniformLocation(glProgram, 'u_waterline'),
    fever: gl.getUniformLocation(glProgram, 'u_fever'),
    storm: gl.getUniformLocation(glProgram, 'u_storm'),
  };
}

function renderWebGLWater() {
  if (!gl || !glCanvas || !glProgram) return;
  const w = Math.max(1, Math.round(envWidth));
  const h = Math.max(1, Math.round(envHeight));
  if (glCanvas.width !== w || glCanvas.height !== h) {
    glCanvas.width = w;
    glCanvas.height = h;
  }

  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(glProgram);
  gl.uniform2f(glUniforms.res, w, h);
  gl.uniform1f(glUniforms.time, elapsedSec);
  gl.uniform1f(glUniforms.waterline, WATERLINE_RATIO);
  gl.uniform1f(glUniforms.fever, state.isFeverActive ? 1.0 : 0.0);
  gl.uniform1f(glUniforms.storm, currentWeather === WeatherType.RAINY ? 1.0 : 0.0);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
