import { START, FISH, REGIONS, RODS, BAITS, BAG_UPGRADES, BAIT_MAX, MESSAGES, TRASH_ITEMS, ECO_SHOP, LOTTERY_TIERS, BOATS, BOAT_ORDER, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES, MUTATION_REWARDS, BOSS_REWARDS, AQUARIUM_THEMES, AQUARIUM_DECORS, PETS, RUNES, TITLES, GUNS, BIRDS, BIRD_MILESTONES, ATTENDANCE_REWARDS, FISHING_PASS_TIERS, FISHING_PASS_XP_PER_LEVEL, PEARL_SHOP_ITEMS } from './data.js';
import { updateTopbar, showToast } from './ui.js';
import { getFishMeta } from './utils.js';

const STORAGE_KEY_BASE = 'mulgyeol-fishing-save';
const ACTIVE_SLOT_KEY = 'mulgyeol-active-slot';
const BROKEN_STORAGE_KEY = 'mulgyeol-fishing-save-broken';
const SAVE_SLOT_COUNT = 3;

let activeSlot = 1;
if (typeof localStorage !== 'undefined') {
  try {
    const savedSlot = Number(localStorage.getItem(ACTIVE_SLOT_KEY));
    if (savedSlot >= 1 && savedSlot <= SAVE_SLOT_COUNT) activeSlot = savedSlot;
  } catch (e) {}
}

function getSlotStorageKey(slot = activeSlot) {
  return slot === 1 ? STORAGE_KEY_BASE : `${STORAGE_KEY_BASE}-slot${slot}`;
}

export function getActiveSlot() {
  return activeSlot;
}

export function setActiveSlot(slot) {
  const num = Math.min(SAVE_SLOT_COUNT, Math.max(1, Number(slot) || 1));
  activeSlot = num;
  if (typeof localStorage !== 'undefined') {
    try { localStorage.setItem(ACTIVE_SLOT_KEY, String(num)); } catch (e) {}
  }
}

export function getAllSaveSlots() {
  const slots = [];
  for (let i = 1; i <= SAVE_SLOT_COUNT; i++) {
    let exists = false;
    let regionName = '';
    let gold = 0;
    let dexCount = 0;
    if (typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem(getSlotStorageKey(i));
        if (raw) {
          const parsed = JSON.parse(raw);
          exists = true;
          regionName = REGIONS.find((r) => r.id === parsed.currentRegion)?.name || '잔잔한 호수';
          gold = Number(parsed.gold) || 0;
          dexCount = parsed.collection ? Object.keys(parsed.collection).length : 0;
        }
      } catch (e) {}
    }
    slots.push({ slot: i, exists, regionName, gold, dexCount });
  }
  return slots;
}

export function deleteSaveSlot(slot) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(getSlotStorageKey(slot));
  } catch (e) {}
}

let isStorageAvailable = true;
let lastSaveErrorTime = 0;

export function createNewState() {
  return {
    version: 1,
    gold: START.gold,
    currentRegion: START.region,
    unlockedRegions: [START.region],
    ownedRods: [START.rod],
    equippedRod: START.rod,
    rodEnhancements: {}, // { bamboo: 0, carbon: 3, ... }
    rodRunes: {}, // { rodId: [runeId1, runeId2] }
    ownedRunes: {}, // { runeId: count }
    droneBattery: 0, // 드론 잔여 자동 낚시 횟수
    equippedTitle: 'title_novice',
    unlockedTitles: ['title_novice'],
    baits: {
      worm: 0,
      shiny: 0,
      golden: 0,
      rainbow: 0,
      cosmic_bait: 0,
      phoenix: 0,
      celestial_star: 0,
    },
    selectedBait: START.bait,
    bagCapacity: START.bagCapacity,
    bag: [],
    collection: {},
    claimedRegionRewards: [],
    claimedMutationRewards: [], // 수령한 돌연변이 마일스톤 [10, 25, 50, 75, 100]
    claimedBossRewards: [], // 수령한 보스 마일스톤 [1, 3, 5]
    kingAchieved: false,
    specialItems: {
      charm_luck: 0,
      hourglass_time: 0,
      magnet_gold: false,
      potion_zone: 0,
    },
    // 신규 확장 기능 상태
    aquarium: [], // 수족관에 넣은 물고기 목록 [{ id, fishId, name, emoji, size, rarity, addedAt }]
    aquariumLastCollectedAt: Date.now(),
    feverGauge: 0, // 0 ~ 100 피버 게이지
    speedMode: false, // 스피드 파밍 모드 (결과창 자동 닫기)
    ecoPoints: 0, // 해양 쓰레기 정화 마일리지 포인트
    hasEcoRod: false, // 에코 낚싯대 보유 여부
    fisherName: '도시 어부', // 랭킹에 표시될 플레이어 닉네임
    rankingCompetitors: [], // 친구 및 타 유저 랭킹 프로필 목록
    equippedBoat: 'wood_raft', // 보유 중인 낚싯배
    ownedBoats: ['wood_raft'], // 소유한 낚싯배 목록
    equippedGun: 'slingshot', // 하늘 사냥터 장착 총기
    ownedGuns: ['slingshot'], // 소유한 총기 목록
    birdCollection: {}, // 조류 도감 { bird_sparrow: { count: 1, firstCaughtAt: ... } }
    claimedBirdMilestones: [], // 수령한 조류 도감 낚시 보상 ID 목록
    huntingEnergy: 30,
    huntingEnergyUpdatedAt: Date.now(),
    tutorialDone: false,
    attendance: { streak: 0, lastClaimDate: null },
    lastActiveAt: Date.now(),
    pearls: 30, // 프리미엄 재화 (진주)
    passXp: 0,
    passPremium: false,
    passClaimedFree: [],
    passClaimedPremium: [],
    dailyAdRewards: { date: null, pearlCount: 0, energyCount: 0 },
    defeatedBosses: {}, // { boss_kraken: { count: 1, firstDefeatedAt: ... }, ... }
    // 일일 의뢰 (데일리 퀘스트) - 기본 보상 (지역 해금 단계에 비례해 지급)
    dailyQuests: [
      { id: 'q1', title: '물고기 5마리 낚기', current: 0, target: 5, reward: 500, completed: false },
      { id: 'q2', title: '점프 스매시 2회 성공', current: 0, target: 2, reward: 800, completed: false },
      { id: 'q3', title: '희귀 이상 물고기 1마리 낚기', current: 0, target: 1, reward: 1200, completed: false },
    ],
    stats: {
      totalCaught: 0,
      totalCasts: 0,
      totalEarned: 0,
      chestsFound: 0,
      crownCount: 0,
    },
    // 비영속 런타임 상태
    activeTab: 'fishing',
    isFishingActive: false,
    isFeverActive: false,
    feverTimeLeft: 0,
  };
}

export let state = createNewState();

export function setActiveTab(tabId) {
  state.activeTab = tabId;
}

export function setFishingActive(active) {
  state.isFishingActive = active;
}

// ==========================================
// 저장 코드 내보내기 및 다른 기기에서 가져오기 (Cloudless Sync)
// ==========================================

export function exportSaveCode() {
  saveGame();
  const raw = localStorage.getItem(getSlotStorageKey());
  if (!raw) return '';
  // Base64 인코딩으로 안전하게 변환
  try {
    return btoa(encodeURIComponent(raw));
  } catch (e) {
    return '';
  }
}

export function importSaveCode(code) {
  if (!code || typeof code !== 'string') {
    return { ok: false, error: '유효하지 않은 저장 코드입니다.' };
  }
  try {
    const raw = decodeURIComponent(atob(code.trim()));
    const parsed = JSON.parse(raw);
    if (!validateSavedData(parsed)) {
      return { ok: false, error: '저장 코드 데이터가 손상되었거나 올바르지 않습니다.' };
    }
    sanitizeSavedData(parsed);
    localStorage.setItem(getSlotStorageKey(), JSON.stringify(parsed));
    Object.assign(state, createNewState(), parsed, {
      activeTab: 'fishing',
      isFishingActive: false,
    });
    updateTopbar();
    return { ok: true };
  } catch (err) {
    return { ok: false, error: '저장 코드를 해석할 수 없습니다. 복사한 코드를 다시 확인해 주세요.' };
  }
}
// ==========================================

export function hasSavedGame() {
  if (typeof localStorage === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(getSlotStorageKey()));
  } catch (e) {
    return false;
  }
}

export function checkStorageAvailability() {
  if (typeof localStorage === 'undefined') {
    isStorageAvailable = false;
    return false;
  }
  try {
    const testKey = '__test_storage__';
    localStorage.setItem(testKey, '1');
    localStorage.removeItem(testKey);
    isStorageAvailable = true;
    return true;
  } catch (e) {
    isStorageAvailable = false;
    return false;
  }
}

export function saveGame() {
  if (!isStorageAvailable) return;
  if (typeof localStorage === 'undefined') return;

  const dataToSave = {
    version: 1,
    gold: state.gold,
    currentRegion: state.currentRegion,
    unlockedRegions: state.unlockedRegions,
    ownedRods: state.ownedRods,
    equippedRod: state.equippedRod,
    rodEnhancements: state.rodEnhancements || {},
    baits: state.baits,
    selectedBait: state.selectedBait,
    bagCapacity: state.bagCapacity,
    bag: state.bag,
    collection: state.collection,
    claimedRegionRewards: state.claimedRegionRewards,
    kingAchieved: state.kingAchieved,
    specialItems: state.specialItems,
    aquarium: state.aquarium || [],
    aquariumLastCollectedAt: state.aquariumLastCollectedAt || Date.now(),
    feverGauge: state.feverGauge || 0,
    speedMode: state.speedMode || false,
    ecoPoints: state.ecoPoints || 0,
    hasEcoRod: state.hasEcoRod || false,
    fisherName: state.fisherName || '도시 어부',
    rankingCompetitors: state.rankingCompetitors || [],
    equippedBoat: state.equippedBoat || 'wood_raft',
    ownedBoats: state.ownedBoats || ['wood_raft'],
    equippedGun: state.equippedGun || 'slingshot',
    ownedGuns: state.ownedGuns || ['slingshot'],
    birdCollection: state.birdCollection || {},
    claimedBirdMilestones: state.claimedBirdMilestones || [],
    huntingEnergy: typeof state.huntingEnergy === 'number' ? state.huntingEnergy : 30,
    huntingEnergyUpdatedAt: state.huntingEnergyUpdatedAt || Date.now(),
    tutorialDone: Boolean(state.tutorialDone),
    attendance: state.attendance || { streak: 0, lastClaimDate: null },
    lastActiveAt: Date.now(),
    pearls: typeof state.pearls === 'number' ? state.pearls : 30,
    passXp: state.passXp || 0,
    passPremium: Boolean(state.passPremium),
    passClaimedFree: state.passClaimedFree || [],
    passClaimedPremium: state.passClaimedPremium || [],
    dailyAdRewards: state.dailyAdRewards || { date: null, pearlCount: 0, energyCount: 0 },
    defeatedBosses: state.defeatedBosses || {},
    dailyQuests: state.dailyQuests || [],
    stats: state.stats,
  };

  try {
    localStorage.setItem(getSlotStorageKey(), JSON.stringify(dataToSave));
  } catch (err) {
    const now = Date.now();
    // 1분에 1번만 E11 표시
    if (now - lastSaveErrorTime > 60000) {
      lastSaveErrorTime = now;
      showToast(MESSAGES.E11);
    }
  }
}

export function loadGame() {
  const canUse = checkStorageAvailability();
  if (!canUse) {
    showStorageBanner();
    state = createNewState();
    return;
  }

  const raw = localStorage.getItem(getSlotStorageKey());
  if (!raw) {
    // 새 게임 시작
    state = createNewState();
    return;
  }

  let parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    handleBrokenSave(raw);
    return;
  }

  // 무결성 검증
  if (!validateSavedData(parsed)) {
    handleBrokenSave(raw);
    return;
  }

  // 알 수 없는 항목 필터링 및 복원
  sanitizeSavedData(parsed);

  Object.assign(state, createNewState(), parsed, {
    activeTab: 'fishing',
    isFishingActive: false,
  });
}

function validateSavedData(d) {
  if (!d || typeof d !== 'object') return false;
  if (d.version !== 1) return false;

  // 필수 키 검사
  const requiredKeys = [
    'gold',
    'currentRegion',
    'unlockedRegions',
    'ownedRods',
    'equippedRod',
    'baits',
    'selectedBait',
    'bagCapacity',
    'bag',
    'collection',
    'claimedRegionRewards',
    'kingAchieved',
    'stats',
  ];
  for (const k of requiredKeys) {
    if (!(k in d)) return false;
  }

  if (typeof d.gold !== 'number' || d.gold < 0) return false;
  if (typeof d.bagCapacity !== 'number' || d.bagCapacity < 0) return false;
  if (!Array.isArray(d.unlockedRegions)) return false;
  if (!Array.isArray(d.ownedRods)) return false;
  if (!Array.isArray(d.bag)) return false;
  if (!Array.isArray(d.claimedRegionRewards)) return false;
  if (typeof d.collection !== 'object' || d.collection === null) return false;
  if (typeof d.baits !== 'object' || d.baits === null) return false;
  if (typeof d.stats !== 'object' || d.stats === null) return false;

  if (!d.unlockedRegions.includes(d.currentRegion)) return false;
  if (!d.ownedRods.includes(d.equippedRod)) return false;

  return true;
}

function sanitizeSavedData(d) {
  const defaults = createNewState();

  // 알 수 없는 물고기/지역/낚싯대 제거
  const validRegionIds = REGIONS.map((r) => r.id);
  d.unlockedRegions = d.unlockedRegions.filter((id) => validRegionIds.includes(id));
  if (d.unlockedRegions.length === 0) d.unlockedRegions = ['lake'];
  if (!d.unlockedRegions.includes(d.currentRegion)) {
    d.currentRegion = d.unlockedRegions[0];
  }

  const validRodIds = Object.keys(RODS);
  d.ownedRods = d.ownedRods.filter((id) => validRodIds.includes(id));
  if (d.ownedRods.length === 0) d.ownedRods = ['bamboo'];
  if (!d.ownedRods.includes(d.equippedRod)) {
    d.equippedRod = d.ownedRods[0];
  }

  const validFishIds = [
    ...FISH.map((f) => f.id),
    ...HIDDEN_FISH.map((f) => f.id),
    ...HYBRID_FISH.map((f) => f.id),
    ...VORTEX_BOSSES.map((f) => f.id),
  ];
  d.bag = d.bag.filter((item) => item && validFishIds.includes(item.fishId));
  for (const fid of Object.keys(d.collection)) {
    if (!validFishIds.includes(fid)) {
      delete d.collection[fid];
    }
  }

  // 구버전 세이브의 누락/null 중첩 객체 및 배열 안전 병합
  d.baits = { ...defaults.baits, ...(d.baits || {}) };
  d.specialItems = { ...defaults.specialItems, ...(d.specialItems || {}) };
  d.stats = { ...defaults.stats, ...(d.stats || {}) };
  if (!d.rodRunes || typeof d.rodRunes !== 'object') d.rodRunes = {};
  if (!d.ownedRunes || typeof d.ownedRunes !== 'object') d.ownedRunes = {};
  if (!Array.isArray(d.unlockedTitles) || d.unlockedTitles.length === 0) {
    d.unlockedTitles = [...defaults.unlockedTitles];
  }
  if (!d.equippedTitle) d.equippedTitle = defaults.equippedTitle;
  if (typeof d.droneBattery !== 'number') d.droneBattery = 0;
  if (!Array.isArray(d.ownedBoats) || d.ownedBoats.length === 0) d.ownedBoats = ['wood_raft'];
  if (!d.equippedBoat || !BOATS[d.equippedBoat]) d.equippedBoat = 'wood_raft';
  if (!Array.isArray(d.ownedGuns) || d.ownedGuns.length === 0) d.ownedGuns = ['slingshot'];
  if (!d.equippedGun || !GUNS[d.equippedGun]) d.equippedGun = 'slingshot';
  if (!d.birdCollection || typeof d.birdCollection !== 'object') d.birdCollection = {};
  if (!Array.isArray(d.claimedBirdMilestones)) d.claimedBirdMilestones = [];
  if (typeof d.huntingEnergy !== 'number') d.huntingEnergy = 30;
  if (typeof d.huntingEnergyUpdatedAt !== 'number') d.huntingEnergyUpdatedAt = Date.now();
  if (typeof d.tutorialDone !== 'boolean') d.tutorialDone = true; // 기존 세이브 유저는 튜토리얼 스킵
  if (!d.attendance || typeof d.attendance !== 'object') d.attendance = { streak: 0, lastClaimDate: null };
  if (typeof d.lastActiveAt !== 'number') d.lastActiveAt = Date.now();
  if (typeof d.pearls !== 'number') d.pearls = 30;
  if (typeof d.passXp !== 'number') d.passXp = 0;
  if (typeof d.passPremium !== 'boolean') d.passPremium = false;
  if (!Array.isArray(d.passClaimedFree)) d.passClaimedFree = [];
  if (!Array.isArray(d.passClaimedPremium)) d.passClaimedPremium = [];
  if (!d.dailyAdRewards || typeof d.dailyAdRewards !== 'object') d.dailyAdRewards = { date: null, pearlCount: 0, energyCount: 0 };
}

function handleBrokenSave(raw) {
  try {
    localStorage.setItem(BROKEN_STORAGE_KEY, raw);
    localStorage.removeItem(getSlotStorageKey());
  } catch (e) { }

  Object.assign(state, createNewState());
  showE10Modal();
}

function showStorageBanner() {
  if (typeof document === 'undefined') return;
  const existing = document.getElementById('storage-banner');
  if (existing) return;

  const banner = document.createElement('div');
  banner.id = 'storage-banner';
  banner.className = 'storage-banner';
  banner.textContent = MESSAGES.E09;

  const app = document.getElementById('app');
  if (app) {
    app.insertBefore(banner, app.firstChild);
  }
}

function showE10Modal() {
  if (typeof document === 'undefined') return;
  const modalRoot = document.getElementById('modal-root');
  if (!modalRoot) return;

  modalRoot.innerHTML = `
    <div class="modal-scrim" id="modal-e10-scrim">
      <div class="modal-dialog">
        <div class="modal-content" style="padding: var(--space-xl) var(--space-lg); text-align: center;">
          <div class="t-headline" style="margin-bottom: var(--space-sm);">기록 불러오기 오류</div>
          <div class="t-body" style="margin-bottom: var(--space-lg);">${MESSAGES.E10}</div>
          <button id="btn-e10-confirm" class="btn-primary modal-action-btn">확인</button>
        </div>
      </div>
    </div>
  `;

  const btnConfirm = document.getElementById('btn-e10-confirm');
  btnConfirm.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
}

export function resetGame() {
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(getSlotStorageKey());
    } catch (e) { }
  }

  Object.assign(state, createNewState());
  updateTopbar();
  showToast(MESSAGES.RESET_GAME);
}

// ==========================================
// 3단계 상태 변경 함수들 (docs/05 3장)
// ==========================================

export function addFishToBag(item) {
  state.bag.unshift(item);
  state.stats.totalCaught = (state.stats.totalCaught || 0) + 1;
  addHuntingEnergy(3);
  addPassXp(10);
  saveGame();
  updateTopbar();
}

export function toggleFishLock(uid) {
  const fish = state.bag.find((item) => item.uid === uid);
  if (!fish) return false;
  fish.isLocked = !fish.isLocked;
  saveGame();
  return fish.isLocked;
}

export function sellFish(uid) {
  const index = state.bag.findIndex((item) => item.uid === uid);
  if (index === -1) return 0;
  if (state.bag[index].isLocked) return -1; // 잠금된 물고기는 판매 불가

  const [fish] = state.bag.splice(index, 1);
  let basePrice = fish.price || 0;
  const mult = getSellPriceMultiplier();
  const amount = Math.round(basePrice * mult);

  state.gold += amount;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + amount;

  // 누적 골드 달성 시 칭호 해금 체크
  checkTitleUnlocks();

  saveGame();
  updateTopbar();
  return amount;
}

export function sellAllFish(rarityFilter = 'all') {
  const isTarget = (item) => {
    if (item.isLocked) return false;
    if (rarityFilter === 'all') return true;
    const meta = getFishMeta(item.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES);
    return meta && meta.rarity === rarityFilter;
  };
  const sellableFish = state.bag.filter(isTarget);
  const count = sellableFish.length;
  if (count === 0) return { count: 0, total: 0 };

  const mult = getSellPriceMultiplier();
  const total = sellableFish.reduce((sum, item) => {
    let price = item.price || 0;
    return sum + Math.round(price * mult);
  }, 0);

  state.bag = state.bag.filter((item) => !isTarget(item));
  state.gold += total;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + total;

  checkTitleUnlocks();

  saveGame();
  updateTopbar();
  return { count, total };
}

export function spendGold(amount) {
  if (state.gold < amount) {
    return false;
  }
  state.gold -= amount;
  saveGame();
  updateTopbar();
  return true;
}

export function addGold(amount) {
  state.gold += amount;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + amount;
  saveGame();
  updateTopbar();
}

export function updateDailyQuestProgress(type, amount = 1) {
  if (!state.dailyQuests) return;
  state.dailyQuests.forEach((q) => {
    if (q.completed) return;
    if (type === 'catch' && q.id === 'q1') {
      q.current = Math.min(q.target, q.current + amount);
    } else if (type === 'smash' && q.id === 'q2') {
      q.current = Math.min(q.target, q.current + amount);
    } else if (type === 'rare_catch' && q.id === 'q3') {
      q.current = Math.min(q.target, q.current + amount);
    }
    if (q.current >= q.target && !q.completed) {
      q.completed = true;
      const regionScaleTable = [1, 2, 4, 9, 20, 45, 100, 220, 500, 1100, 2500, 5500, 12000, 26000, 55000, 120000, 260000, 550000];
      const unlockedIdx = Math.min(regionScaleTable.length - 1, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
      const scaledReward = Math.round(q.reward * regionScaleTable[unlockedIdx]);
      state.gold += scaledReward;
      state.stats.totalEarned = (state.stats.totalEarned || 0) + scaledReward;
      showToast(`📜 의뢰 완료: [${q.title}] 달성! (+${scaledReward.toLocaleString()}G)`);
      updateTopbar();
    }
  });
  saveGame();
}

// ==========================================
// 4단계 도감 상태 함수들 (docs/06)
// ==========================================

export function recordCatch(fishId, size) {
  if (!state.collection) {
    state.collection = {};
  }

  const existing = state.collection[fishId];
  let isNew = false;
  let isRecord = false;

  const fishDef = FISH.find((f) => f.id === fishId);
  // 최대 크기의 95% 이상이면 황금 왕관(Crown) 부여!
  const crownThreshold = fishDef ? fishDef.minSize + (fishDef.maxSize - fishDef.minSize) * 0.95 : 999999;
  const isCrown = size >= crownThreshold;

  if (!existing) {
    isNew = true;
    state.collection[fishId] = {
      count: 1,
      maxSize: size,
      crown: isCrown,
      firstCaughtAt: new Date().toISOString(),
    };
    if (isCrown) {
      state.stats.crownCount = (state.stats.crownCount || 0) + 1;
    }
  } else {
    existing.count += 1;
    if (isCrown && !existing.crown) {
      existing.crown = true;
      state.stats.crownCount = (state.stats.crownCount || 0) + 1;
    }
    if (size > existing.maxSize) {
      existing.maxSize = size;
      isRecord = true;
    }
  }

  saveGame();
  updateTopbar();
  return { isNew, isRecord, isCrown };
}

// ==========================================
// 수족관 (Aquarium) 상태 관리 함수
// ==========================================

export function addFishToAquarium(bagIndex) {
  if (!state.aquarium) state.aquarium = [];
  if (state.aquarium.length >= 20) {
    return { ok: false, error: '수족관이 가득 찼습니다! (최대 20마리)' };
  }

  if (bagIndex < 0 || bagIndex >= state.bag.length) {
    return { ok: false, error: '존재하지 않는 물고기입니다.' };
  }

  const item = state.bag[bagIndex];
  state.bag.splice(bagIndex, 1);

  const fishMeta = getFishMeta(item.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || { name: '물고기', rarity: 'common' };

  state.aquarium.push({
    id: `aq_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    fishId: item.fishId,
    name: fishMeta.name,
    emoji: fishMeta.emoji,
    size: item.size,
    rarity: fishMeta.rarity,
    price: item.price,
    addedAt: Date.now(),
  });

  saveGame();
  updateTopbar();
  return { ok: true, fish: { ...item, name: fishMeta.name } };
}

// 가방에서 최고 등급 물고기들 수족관에 한 번에 일괄 입주
export function autoAddBestFishToAquarium() {
  if (!state.aquarium) state.aquarium = [];
  const availableSlots = 20 - state.aquarium.length;
  if (availableSlots <= 0) {
    return { ok: false, error: '수족관이 이미 가득 찼습니다! (최대 20마리)' };
  }
  if (!state.bag || state.bag.length === 0) {
    return { ok: false, error: '가방에 물고기가 없습니다.' };
  }

  const rarityRank = { mythic: 5, legendary: 4, epic: 3, rare: 2, common: 1 };

  // 가방 물고기들을 희귀도 및 가격 순으로 정렬
  const sortedBag = [...state.bag].sort((a, b) => {
    const metaA = getFishMeta(a.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || { rarity: 'common', basePrice: 0 };
    const metaB = getFishMeta(b.fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES) || { rarity: 'common', basePrice: 0 };
    const rankDiff = (rarityRank[metaB.rarity] || 1) - (rarityRank[metaA.rarity] || 1);
    if (rankDiff !== 0) return rankDiff;
    return (b.price || 0) - (a.price || 0);
  });

  const toAdd = sortedBag.slice(0, availableSlots);
  let addedCount = 0;

  toAdd.forEach((item) => {
    const bagIdx = state.bag.findIndex((b) => b.uid === item.uid);
    if (bagIdx !== -1) {
      addFishToAquarium(bagIdx);
      addedCount++;
    }
  });

  return { ok: true, count: addedCount };
}

export function releaseFishFromAquarium(aquariumId) {
  if (!state.aquarium) return false;
  const idx = state.aquarium.findIndex((f) => f.id === aquariumId);
  if (idx === -1) return false;

  const releasedFish = state.aquarium.splice(idx, 1)[0];
  saveGame();
  return releasedFish;
}

// 수족관 물고기 즉시 판매
export function sellFishFromAquarium(aquariumId) {
  if (!state.aquarium) return { ok: false, error: '수족관이 비어있습니다.' };
  const idx = state.aquarium.findIndex((f) => f.id === aquariumId);
  if (idx === -1) return { ok: false, error: '물고기를 찾을 수 없습니다.' };

  const fish = state.aquarium.splice(idx, 1)[0];
  const sellPrice = fish.price || 10;

  state.gold += sellPrice;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + sellPrice;

  saveGame();
  updateTopbar();
  return { ok: true, fish, price: sellPrice };
}

// 수족관 관람료(방치 수익) 계산 공통 헬퍼
function calculateAquariumPendingGold() {
  if (!state.aquarium || state.aquarium.length === 0) return 0;
  const now = Date.now();
  const lastTime = state.aquariumLastCollectedAt || now;
  const elapsedSec = Math.max(0, Math.floor((now - lastTime) / 1000));

  const rarityPerMinute = {
    common: 1,
    rare: 3,
    epic: 10,
    legendary: 30,
    mythic: 100,
  };

  let goldPerSec = 0;
  state.aquarium.forEach((f) => {
    const rate = rarityPerMinute[f.rarity] || 1;
    const priceBonusPerSec = (f.price || 0) * 0.0005 / 60;
    goldPerSec += rate / 60 + priceBonusPerSec;
  });

  const { boostMultiplier, maxLimit } = getAquariumDecorBoost();
  const total = Math.floor(goldPerSec * elapsedSec * boostMultiplier);
  return Math.min(maxLimit, total);
}

// 수족관 관람료(방치 수익) 수령
export function collectAquariumRevenue() {
  const totalGold = calculateAquariumPendingGold();
  state.aquariumLastCollectedAt = Date.now();
  if (totalGold > 0) {
    state.gold += totalGold;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + totalGold;
    saveGame();
    updateTopbar();
  }
  return totalGold;
}

export function getAquariumDecorBoost() {
  const decors = state.aquariumDecors || [];
  let boostPct = 0;
  let maxLimit = 100000;

  decors.forEach((id) => {
    const d = AQUARIUM_DECORS.find((item) => item.id === id);
    if (d) {
      boostPct += d.boostPct || 0;
      maxLimit += d.maxLimitBoost || 0;
    }
  });

  return { boostMultiplier: 1 + boostPct / 100, maxLimit };
}

export function getAquariumPendingGold() {
  return calculateAquariumPendingGold();
}

export function buyAquariumDecor(decorId) {
  const decor = AQUARIUM_DECORS.find((d) => d.id === decorId);
  if (!decor) return { ok: false, error: '존재하지 않는 소품입니다.' };
  if (!state.ownedAquariumDecors) state.ownedAquariumDecors = [];
  if (state.ownedAquariumDecors.includes(decorId)) return { ok: false, error: '이미 보유 중인 소품입니다.' };
  if (state.gold < decor.price) return { ok: false, error: '골드가 부족합니다.' };

  state.gold -= decor.price;
  state.ownedAquariumDecors.push(decorId);
  if (!state.aquariumDecors) state.aquariumDecors = [];
  state.aquariumDecors.push(decorId);
  saveGame();
  updateTopbar();
  return { ok: true, decor };
}

export function toggleAquariumDecor(decorId) {
  if (!state.ownedAquariumDecors || !state.ownedAquariumDecors.includes(decorId)) {
    return { ok: false, error: '보유하지 않은 소품입니다.' };
  }
  if (!state.aquariumDecors) state.aquariumDecors = [];
  const idx = state.aquariumDecors.indexOf(decorId);
  if (idx !== -1) {
    state.aquariumDecors.splice(idx, 1);
  } else {
    state.aquariumDecors.push(decorId);
  }
  saveGame();
  return { ok: true, isPlaced: idx === -1 };
}

export function setAquariumTheme(themeId) {
  const theme = AQUARIUM_THEMES.find((t) => t.id === themeId);
  if (!theme) return { ok: false, error: '존재하지 않는 테마입니다.' };
  if (!state.ownedAquariumThemes) state.ownedAquariumThemes = ['default'];
  if (!state.ownedAquariumThemes.includes(themeId)) {
    if (state.gold < theme.price) return { ok: false, error: '골드가 부족합니다.' };
    state.gold -= theme.price;
    state.ownedAquariumThemes.push(themeId);
    updateTopbar();
  }
  state.aquariumTheme = themeId;
  saveGame();
  return { ok: true, theme };
}

// 피버 게이지 충전
export function addFeverGauge(amount) {
  state.feverGauge = Math.min(100, (state.feverGauge || 0) + amount);
  if (state.feverGauge >= 100 && !state.isFeverActive) {
    activateFever();
  }
  return state.feverGauge;
}

export function activateFever() {
  state.isFeverActive = true;
  state.feverTimeLeft = 18; // 18초 피버 지속
  state.feverGauge = 100;
}

export function deactivateFever() {
  state.isFeverActive = false;
  state.feverTimeLeft = 0;
  state.feverGauge = 0;
}

export function checkRegionCompletion() {
  const completedUnclaimed = [];
  REGIONS.forEach((region) => {
    if (state.claimedRegionRewards.includes(region.id)) {
      return;
    }
    const regionFish = FISH.filter((f) => f.region === region.id);
    const allCaught = regionFish.every((f) => state.collection && state.collection[f.id]);
    if (allCaught) {
      completedUnclaimed.push(region);
    }
  });

  return completedUnclaimed;
}

export function claimRegionReward(regionId) {
  const region = REGIONS.find((r) => r.id === regionId);
  if (!region || state.claimedRegionRewards.includes(regionId)) {
    return null;
  }

  // 10마리 모두 잡았는지 체크
  const regionFish = FISH.filter((f) => f.region === regionId);
  const allCaught = regionFish.every((f) => state.collection && state.collection[f.id]);
  if (!allCaught) {
    return null;
  }

  // 복권 당첨 추첨 (1등 1%, 2등 9%, 3등 30%, 4등 60%)
  const rand = Math.random() * 100;
  let lotteryReward = LOTTERY_TIERS[3]; // 기본 4등
  if (rand < 1) {
    lotteryReward = LOTTERY_TIERS[0]; // 1등
  } else if (rand < 10) {
    lotteryReward = LOTTERY_TIERS[1]; // 2등
  } else if (rand < 40) {
    lotteryReward = LOTTERY_TIERS[2]; // 3등
  }

  state.claimedRegionRewards.push(regionId);
  const regionIdx = Math.max(0, REGIONS.findIndex((r) => r.id === regionId));
  const lotteryScale = [1, 2, 4, 8, 16, 32, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000][regionIdx] || 1;
  const scaledLotteryGold = Math.round(lotteryReward.gold * lotteryScale);
  const totalGoldReward = region.completeReward + scaledLotteryGold;
  state.gold += totalGoldReward;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + totalGoldReward;

  // 복권 보너스 미끼 지급
  if (lotteryReward.baitType) {
    state.baits[lotteryReward.baitType] = (state.baits[lotteryReward.baitType] || 0) + lotteryReward.baitCount;
  }

  saveGame();
  updateTopbar();

  return {
    regionName: region.name,
    baseGold: region.completeReward,
    lottery: { ...lotteryReward, gold: scaledLotteryGold },
    totalGold: totalGoldReward,
  };
}

export function checkKingAchievement() {
  const totalCollected = Object.keys(state.collection || {}).length;
  if (totalCollected >= 100 && !state.kingAchieved) {
    state.kingAchieved = true;
    saveGame();
    updateTopbar();
    return true;
  }
  return false;
}

// 🧬 돌연변이 도감 마일스톤 보상 수령
export function claimMutationReward(targetCount) {
  if (!state.claimedMutationRewards) state.claimedMutationRewards = [];
  if (state.claimedMutationRewards.includes(targetCount)) {
    return { ok: false, error: 'ALREADY_CLAIMED' };
  }

  const milestone = MUTATION_REWARDS.find((m) => m.count === targetCount);
  if (!milestone) return { ok: false, error: 'INVALID_MILESTONE' };

  const discoveredCount = Object.keys(state.mutationCollection || {}).length;
  if (discoveredCount < targetCount) {
    return { ok: false, error: 'NOT_ENOUGH_MUTATIONS' };
  }

  state.claimedMutationRewards.push(targetCount);
  state.gold += milestone.gold;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + milestone.gold;

  saveGame();
  updateTopbar();

  return { ok: true, milestone };
}

// 🌀 보스 레이드 도감 마일스톤 보상 수령
export function claimBossReward(targetCount) {
  if (!state.claimedBossRewards) state.claimedBossRewards = [];
  if (state.claimedBossRewards.includes(targetCount)) {
    return { ok: false, error: 'ALREADY_CLAIMED' };
  }

  const milestone = BOSS_REWARDS.find((b) => b.count === targetCount);
  if (!milestone) return { ok: false, error: 'INVALID_MILESTONE' };

  const defeatedCount = Object.keys(state.defeatedBosses || {}).length;
  if (defeatedCount < targetCount) {
    return { ok: false, error: 'NOT_ENOUGH_BOSSES' };
  }

  state.claimedBossRewards.push(targetCount);
  state.gold += milestone.gold;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + milestone.gold;

  saveGame();
  updateTopbar();

  return { ok: true, milestone };
}

export function getSpecialItemPrice(itemId) {
  const basePrices = { charm_luck: 3000, hourglass_time: 5000, magnet_gold: 50000, potion_zone: 8000, drone_battery: 15000 };
  const base = basePrices[itemId] || 0;
  if (itemId === 'magnet_gold') return base;
  const unlockedIdx = Math.min(17, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
  const scaleTable = [1, 1.5, 2.5, 4, 8, 15, 30, 60, 120, 250, 500, 1000, 2000, 4000, 8000, 15000, 30000, 60000];
  return Math.round(base * (scaleTable[unlockedIdx] || 1));
}

export function buySpecialItem(itemId) {
  if (!state.specialItems) {
    state.specialItems = { charm_luck: 0, hourglass_time: 0, magnet_gold: false, potion_zone: 0 };
  }
  const price = getSpecialItemPrice(itemId);

  if (state.gold < price) {
    return { ok: false, error: 'E02' };
  }

  if (itemId === 'magnet_gold' && state.specialItems.magnet_gold) {
    return { ok: false, error: 'ALREADY_OWNED' };
  }

  state.gold -= price;
  if (itemId === 'magnet_gold') {
    state.specialItems.magnet_gold = true;
  } else {
    state.specialItems[itemId] = (state.specialItems[itemId] || 0) + 5; // 5회 충전
  }

  saveGame();
  updateTopbar();
  return { ok: true };
}

// ==========================================
// 5단계 상점 상태 함수들 (docs/05 2장, 3장)
// ==========================================

export function buyRod(rodId) {
  const rod = RODS[rodId];
  if (!rod) return { ok: false, error: 'E00' };

  if (state.gold < rod.price) {
    return { ok: false, error: 'E02' };
  }

  state.gold -= rod.price;
  if (!state.ownedRods.includes(rodId)) {
    state.ownedRods.push(rodId);
  }
  state.equippedRod = rodId;

  saveGame();
  updateTopbar();
  return { ok: true };
}

export function equipRod(rodId) {
  if (state.ownedRods.includes(rodId)) {
    state.equippedRod = rodId;
    saveGame();
    updateTopbar();
  }
}

// ==========================================
// 낚싯대 강화 시스템 (+1 ~ +10강)
// ==========================================

export function getRodEnhanceLevel(rodId) {
  if (!state.rodEnhancements) state.rodEnhancements = {};
  return state.rodEnhancements[rodId] || 0;
}

export function getRodEnhanceCost(rodId) {
  const rod = RODS[rodId] || RODS.bamboo;
  const currentLevel = getRodEnhanceLevel(rodId);
  if (currentLevel >= 10) return 0; // 최대 강화
  const baseCost = Math.max(100, Math.round(rod.price * 0.25));
  return Math.round(baseCost * Math.pow(1.5, currentLevel));
}

export function enhanceRod(rodId) {
  if (!state.ownedRods.includes(rodId)) {
    return { ok: false, error: '보유하지 않은 낚싯대입니다.' };
  }
  const currentLevel = getRodEnhanceLevel(rodId);
  if (currentLevel >= 10) {
    return { ok: false, error: '이미 최고 강화 단계(+10강)입니다!' };
  }
  const cost = getRodEnhanceCost(rodId);
  if (state.gold < cost) {
    return { ok: false, error: '골드가 부족합니다!' };
  }

  state.gold -= cost;
  if (!state.rodEnhancements) state.rodEnhancements = {};
  state.rodEnhancements[rodId] = currentLevel + 1;

  saveGame();
  updateTopbar();
  return { ok: true, newLevel: currentLevel + 1, cost };
}

export function buyBait(baitId, qty) {
  const bait = BAITS[baitId];
  if (!bait || bait.infinite) return { ok: false, error: 'E00' };

  const currentCount = state.baits[baitId] || 0;
  if (currentCount + qty > BAIT_MAX) {
    return { ok: false, error: 'BAIT_MAX_LIMIT' };
  }

  const totalPrice = bait.price * qty;
  if (state.gold < totalPrice) {
    return { ok: false, error: 'E02' };
  }

  state.gold -= totalPrice;
  state.baits[baitId] = currentCount + qty;

  saveGame();
  updateTopbar();
  return { ok: true };
}

export function buyBagUpgrade() {
  const currentCap = state.bagCapacity;
  const upgrade = BAG_UPGRADES.find((u) => u.from === currentCap);
  if (!upgrade) return { ok: false, error: 'E00' };

  if (state.gold < upgrade.price) {
    return { ok: false, error: 'E02' };
  }

  state.gold -= upgrade.price;
  state.bagCapacity = upgrade.to;

  saveGame();
  updateTopbar();
  return { ok: true, newCapacity: upgrade.to };
}

// ==========================================
// 6단계 지역 상태 함수들 (docs/07)
// ==========================================

export function canUnlockRegion(regionId) {
  if (state.currentRegion === regionId) {
    return 'current';
  }

  if (state.unlockedRegions.includes(regionId)) {
    return 'unlocked';
  }

  const regionIndex = REGIONS.findIndex((r) => r.id === regionId);
  const region = REGIONS[regionIndex];
  if (!region) return 'needPrevious';

  const totalCollected = Object.keys(state.collection || {}).length;
  if (region.requiredCollection > totalCollected) {
    return 'needCollection';
  }

  if (regionIndex > 0) {
    const prevRegion = REGIONS[regionIndex - 1];
    if (!state.unlockedRegions.includes(prevRegion.id)) {
      return 'needPrevious';
    }
  }

  return 'available';
}

export function unlockRegion(regionId) {
  const status = canUnlockRegion(regionId);
  if (status !== 'available') {
    return { ok: false, error: status };
  }

  const region = REGIONS.find((r) => r.id === regionId);
  if (!region) return { ok: false, error: 'E00' };

  if (state.gold < region.unlockPrice) {
    return { ok: false, error: 'E02' };
  }

  state.gold -= region.unlockPrice;
  state.unlockedRegions.push(regionId);

  saveGame();
  updateTopbar();
  return { ok: true };
}

export function moveRegion(regionId) {
  if (state.unlockedRegions.includes(regionId)) {
    state.currentRegion = regionId;
    saveGame();
    updateTopbar();
  }
}

// 스피드 모드 토글 (결과창 자동 닫기)
export function toggleSpeedMode() {
  state.speedMode = !state.speedMode;
  saveGame();
  return state.speedMode;
}

// 에코 포인트 추가
export function addEcoPoints(pts) {
  state.ecoPoints = (state.ecoPoints || 0) + pts;
  saveGame();
  return state.ecoPoints;
}

// 에코 상점 교환
export function exchangeEcoReward(rewardId) {
  const item = ECO_SHOP[rewardId];
  if (!item) return { ok: false, error: '존재하지 않는 상품입니다.' };
  if ((state.ecoPoints || 0) < item.reqPoint) {
    return { ok: false, error: `에코 포인트가 부족합니다. (보유: ${state.ecoPoints || 0}P / 필요: ${item.reqPoint}P)` };
  }

  state.ecoPoints -= item.reqPoint;
  if (rewardId === 'eco_rod') {
    // 낚싯대 조준각 보너스 영구 추가
    state.hasEcoRod = true;
  } else if (rewardId === 'eco_bait') {
    // 고급 미끼 +20개 지급
    state.baits.worm = (state.baits.worm || 0) + 20;
  }

  saveGame();
  return { ok: true, name: item.name };
}

// ==========================================
// 🏆 랭킹 명함 코드 내보내기 & 친구 등록 시스템
// ==========================================

export function setFisherName(name) {
  if (!name || !name.trim()) return;
  state.fisherName = name.trim().substring(0, 12);
  saveGame();
  updateTopbar();
}

// 내 랭킹 전용 명함 코드 생성 (세이브 전체가 아닌 랭킹 스펙만 압축)
export function exportRankingCardCode() {
  const collectionCount = Object.keys(state.collection || {}).length;
  let maxFishSize = 0;
  let maxFishName = '없음';

  Object.entries(state.collection || {}).forEach(([fishId, record]) => {
    if (record.maxSize > maxFishSize) {
      maxFishSize = record.maxSize;
      const meta = getFishMeta(fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES);
      maxFishName = meta ? meta.name : fishId;
    }
  });

  const profile = {
    type: 'MG_RANK_V1',
    name: state.fisherName || '도시 어부',
    collectionCount,
    maxFishSize: Number(maxFishSize.toFixed(1)),
    maxFishName,
    crownCount: state.stats ? state.stats.crownCount || 0 : 0,
    totalEarned: state.stats ? state.stats.totalEarned || 0 : 0,
    equippedRod: state.equippedRod || 'bamboo',
    unlockedRegionsCount: (state.unlockedRegions || []).length,
    timestamp: Date.now(),
  };

  try {
    return 'FISHER-' + btoa(encodeURIComponent(JSON.stringify(profile)));
  } catch (e) {
    return '';
  }
}

// 친구 및 경쟁자 랭킹 코드 등록
export function importRankingCardCode(codeStr) {
  if (!codeStr || typeof codeStr !== 'string') {
    return { ok: false, error: '올바른 랭킹 코드가 아닙니다.' };
  }

  const clean = codeStr.trim().replace(/^FISHER-/, '');
  try {
    const raw = decodeURIComponent(atob(clean));
    const data = JSON.parse(raw);

    if (data.type !== 'MG_RANK_V1' || !data.name) {
      return { ok: false, error: '어부 랭킹 카드 규격이 올바르지 않습니다.' };
    }

    if (!state.rankingCompetitors) {
      state.rankingCompetitors = [];
    }

    // 이미 등록된 유저인지 확인 (닉네임 기준 갱신)
    const existingIdx = state.rankingCompetitors.findIndex((c) => c.name === data.name);
    if (existingIdx !== -1) {
      state.rankingCompetitors[existingIdx] = data;
    } else {
      state.rankingCompetitors.push(data);
    }

    saveGame();
    return { ok: true, name: data.name };
  } catch (err) {
    return { ok: false, error: '랭킹 코드를 해독할 수 없습니다. 복사한 코드를 확인해 주세요.' };
  }
}

// 랭킹 리스트 가져오기 (나 + 등록된 경쟁자들 종합)
export function getRankingBoard(sortBy = 'score') {
  const collectionCount = Object.keys(state.collection || {}).length;
  let maxFishSize = 0;
  let maxFishName = '없음';

  Object.entries(state.collection || {}).forEach(([fishId, record]) => {
    if (record.maxSize > maxFishSize) {
      maxFishSize = record.maxSize;
      const meta = getFishMeta(fishId, FISH, HIDDEN_FISH, HYBRID_FISH, VORTEX_BOSSES);
      maxFishName = meta ? meta.name : fishId;
    }
  });

  const myProfile = {
    isMe: true,
    name: state.fisherName || '도시 어부',
    collectionCount,
    maxFishSize: Number(maxFishSize.toFixed(1)),
    maxFishName,
    crownCount: state.stats ? state.stats.crownCount || 0 : 0,
    totalEarned: state.stats ? state.stats.totalEarned || 0 : 0,
    equippedRod: state.equippedRod || 'bamboo',
    unlockedRegionsCount: (state.unlockedRegions || []).length,
  };

  const list = [myProfile, ...(state.rankingCompetitors || []).map((c) => ({ ...c, isMe: false }))];

  // 종합 종합 어부 전투력 점수 계산:
  // (도감 수 × 1000) + (최대어cm × 10) + (황금 왕관 × 500) + (총 골드 / 1000)
  list.forEach((item) => {
    item.score = Math.floor(
      (item.collectionCount || 0) * 1000 +
      (item.maxFishSize || 0) * 10 +
      (item.crownCount || 0) * 500 +
      (item.totalEarned || 0) / 1000
    );
  });

  if (sortBy === 'collection') {
    list.sort((a, b) => b.collectionCount - a.collectionCount || b.score - a.score);
  } else if (sortBy === 'size') {
    list.sort((a, b) => b.maxFishSize - a.maxFishSize || b.score - a.score);
  } else if (sortBy === 'gold') {
    list.sort((a, b) => b.totalEarned - a.totalEarned || b.score - a.score);
  } else {
    list.sort((a, b) => b.score - a.score);
  }

  return list;
}

// ⛵ 낚싯배 구매 및 장착
export function buyBoat(boatId) {
  const boat = BOATS[boatId];
  if (!boat) return { ok: false, error: '존재하지 않는 배입니다.' };
  if (!state.ownedBoats) state.ownedBoats = ['wood_raft'];
  if (state.ownedBoats.includes(boatId)) return { ok: false, error: '이미 보유 중인 배입니다.' };

  if (state.gold < boat.price) {
    return { ok: false, error: `골드가 부족합니다. (필요: ${formatGold(boat.price)}G)` };
  }

  state.gold -= boat.price;
  state.ownedBoats.push(boatId);
  state.equippedBoat = boatId;
  saveGame();
  updateTopbar();
  return { ok: true, boat };
}

export function equipBoat(boatId) {
  if (!state.ownedBoats || !state.ownedBoats.includes(boatId)) {
    return { ok: false, error: '보유하지 않은 배입니다.' };
  }
  state.equippedBoat = boatId;
  saveGame();
  return { ok: true };
}

// ⛵ 보트 업그레이드로 인한 추가 가방 용량 계산
export function getEffectiveBagCapacity() {
  const baseCap = state.bagCapacity || 20;
  const currentBoat = BOATS[state.equippedBoat] || BOATS.wood_raft;
  return baseCap + (currentBoat.bagBonus || 0);
}

// 🎰 배팅 금액별 행운의 슬롯머신 돌리기
export function playSlotMachine(betAmount = 10000) {
  const COST = Math.max(1000, Math.floor(Number(betAmount) || 10000));
  if (state.gold < COST) {
    return { ok: false, error: `골드가 부족합니다! (필요: ${COST.toLocaleString()}G)` };
  }

  state.gold -= COST;

  // 확률 가중치: 💣 24%, 🐟 32%, 🌟 22%, 👑 14%, 7️⃣ 8%
  const symbolPool = [
    { s: '💣', w: 24 },
    { s: '🐟', w: 32 },
    { s: '🌟', w: 22 },
    { s: '👑', w: 14 },
    { s: '7️⃣', w: 8 },
  ];
  const pickWeightedSymbol = () => {
    const roll = Math.random() * 100;
    let acc = 0;
    for (const item of symbolPool) {
      acc += item.w;
      if (roll < acc) return item.s;
    }
    return '💣';
  };
  const r1 = pickWeightedSymbol();
  const r2 = pickWeightedSymbol();
  const r3 = pickWeightedSymbol();

  let prizeType = 'none';
  let prizeName = '아쉬워요, 다음 기회에!';
  let rewardGold = 0;
  let rewardBait = null;

  if (r1 === '7️⃣' && r2 === '7️⃣' && r3 === '7️⃣') {
    prizeType = 'jackpot';
    rewardGold = COST * 60;
    prizeName = `🔥 [초대박 777 잭팟] ${rewardGold.toLocaleString()}G!`;
  } else if (r1 === '👑' && r2 === '👑' && r3 === '👑') {
    prizeType = 'crown';
    rewardGold = COST * 25;
    prizeName = `👑 [황금 왕관 트리플] ${rewardGold.toLocaleString()}G!`;
  } else if (r1 === '🌟' && r2 === '🌟' && r3 === '🌟') {
    prizeType = 'star';
    rewardGold = COST * 12;
    const baitCnt = COST >= 100000 ? 15 : 5;
    rewardBait = { type: 'golden', count: baitCnt };
    prizeName = `🌟 [행운의 별 트리플] ${rewardGold.toLocaleString()}G + 황금 미끼 ${baitCnt}개!`;
  } else if (r1 === '🐟' && r2 === '🐟' && r3 === '🐟') {
    prizeType = 'fish';
    rewardGold = COST * 6;
    const baitCnt = COST >= 100000 ? 15 : 5;
    rewardBait = { type: 'shiny', count: baitCnt };
    prizeName = `🐟 [풍어 트리플] ${rewardGold.toLocaleString()}G + 반짝이 미끼 ${baitCnt}개!`;
  } else if (r1 === '💣' && r2 === '💣' && r3 === '💣') {
    prizeType = 'none';
    prizeName = '💣 [폭탄 3개] 콰광! 배팅금을 모두 잃었습니다!';
  } else {
    let matchedPair = null;
    if (r1 === r2 && r1 !== '💣') matchedPair = r1;
    else if (r2 === r3 && r2 !== '💣') matchedPair = r2;
    else if (r1 === r3 && r1 !== '💣') matchedPair = r1;

    if (matchedPair === '7️⃣') {
      prizeType = 'pair';
      rewardGold = Math.round(COST * 2.0);
      prizeName = `✨ [럭키 77 페어] ${rewardGold.toLocaleString()}G (2배)!`;
    } else if (matchedPair === '👑') {
      prizeType = 'pair';
      rewardGold = Math.round(COST * 1.5);
      prizeName = `👑 [왕관 페어] ${rewardGold.toLocaleString()}G (1.5배)!`;
    } else if (matchedPair === '🌟') {
      prizeType = 'pair';
      rewardGold = Math.round(COST * 1.1);
      prizeName = `🌟 [별 페어] ${rewardGold.toLocaleString()}G (1.1배)!`;
    } else if (matchedPair === '🐟') {
      prizeType = 'pair';
      rewardGold = Math.round(COST * 0.7);
      prizeName = `🐟 [물고기 페어] ${rewardGold.toLocaleString()}G (70% 페이백)!`;
    }
  }

  if (rewardGold > 0) {
    state.gold += rewardGold;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + rewardGold;
  }
  if (rewardBait) {
    state.baits[rewardBait.type] = (state.baits[rewardBait.type] || 0) + rewardBait.count;
  }

  saveGame();
  updateTopbar();

  return {
    ok: true,
    reels: [r1, r2, r3],
    cost: COST,
    prizeType,
    prizeName,
    rewardGold,
    rewardBait,
  };
}

// 🐾 펫 관리 함수들
export function buyPet(petId) {
  const pet = PETS.find((p) => p.id === petId);
  if (!pet) return { ok: false, error: '존재하지 않는 펫입니다.' };
  if (!state.ownedPets) state.ownedPets = [];
  if (state.ownedPets.includes(petId)) return { ok: false, error: '이미 입양한 펫입니다.' };
  if (state.gold < pet.price) return { ok: false, error: '골드가 부족합니다.' };

  state.gold -= pet.price;
  state.ownedPets.push(petId);
  state.equippedPet = petId;
  if (!state.petLevels) state.petLevels = {};
  state.petLevels[petId] = 1;
  if (!state.petExp) state.petExp = {};
  state.petExp[petId] = 0;

  saveGame();
  updateTopbar();
  return { ok: true, pet };
}

export function equipPet(petId) {
  if (!state.ownedPets || !state.ownedPets.includes(petId)) {
    return { ok: false, error: '보유하지 않은 펫입니다.' };
  }
  state.equippedPet = petId;
  saveGame();
  return { ok: true };
}

export function feedPet(fishUid) {
  if (!state.equippedPet) return { ok: false, error: '동행 중인 펫이 없습니다.' };
  const pet = PETS.find((p) => p.id === state.equippedPet);
  if (!pet) return { ok: false, error: '펫 정보가 없습니다.' };

  const fishIdx = state.bag.findIndex((item) => item.uid === fishUid);
  if (fishIdx === -1) return { ok: false, error: '물고기를 찾을 수 없습니다.' };
  const [fish] = state.bag.splice(fishIdx, 1);

  if (!state.petLevels) state.petLevels = {};
  if (!state.petExp) state.petExp = {};
  const currentLevel = state.petLevels[pet.id] || 1;
  const currentExp = state.petExp[pet.id] || 0;

  const gainExp = Math.max(10, Math.round((fish.price || 10) * 0.1));
  const newExp = currentExp + gainExp;
  const nextLevelExp = currentLevel * 100;

  let leveledUp = false;
  if (newExp >= nextLevelExp && currentLevel < 10) {
    state.petLevels[pet.id] = currentLevel + 1;
    state.petExp[pet.id] = newExp - nextLevelExp;
    leveledUp = true;
  } else {
    state.petExp[pet.id] = newExp;
  }

  saveGame();
  updateTopbar();
  return { ok: true, pet, fish, leveledUp, currentLevel: state.petLevels[pet.id] };
}

export function getPetBonus() {
  if (!state.equippedPet) return null;
  const pet = PETS.find((p) => p.id === state.equippedPet);
  if (!pet) return null;

  const level = (state.petLevels && state.petLevels[pet.id]) || 1;
  const levelMult = 1 + (level - 1) * 0.1;

  return {
    pet,
    level,
    skillType: pet.skillType,
    skillValue: pet.skillValue * levelMult,
  };
}

// ==========================================
// 🪙 판매 골드 배율 통합 계산 함수
// ==========================================
export function getSellPriceMultiplier() {
  let mult = 1.0;
  // 1. 황금 자석 부적 (+30%)
  if (state.specialItems && state.specialItems.magnet_gold) {
    mult += 0.3;
  }
  // 2. 낚싯대 마법 룬 (미다스의 황금 룬)
  const runeBonus = getRodRuneBonuses(state.equippedRod);
  if (runeBonus && runeBonus.goldBoost) {
    mult += runeBonus.goldBoost;
  }
  // 3. 칭호 보너스
  const titleBonus = getActiveTitleBonus();
  if (titleBonus && titleBonus.sellMultiplier) {
    mult += titleBonus.sellMultiplier;
  }
  // 4. 펫 보너스 (아기 천룡)
  const petBonus = getPetBonus();
  if (petBonus && petBonus.skillType === 'dragon_blessing') {
    mult += petBonus.skillValue;
  }
  // 5. 조류 도감 마일스톤 낚시 보너스
  const birdBonus = getBirdFishingBonuses();
  if (birdBonus.sellBonus > 0) {
    mult += birdBonus.sellBonus;
  }
  return mult;
}

// ==========================================
// 🛸 3. 자동 낚시 드론 상태 함수
// ==========================================
export function chargeDroneBattery(amount = 30) {
  state.droneBattery = (state.droneBattery || 0) + amount;
  saveGame();
  updateTopbar();
  return state.droneBattery;
}

export function useDroneBattery() {
  if (!state.droneBattery || state.droneBattery <= 0) {
    return false;
  }
  state.droneBattery -= 1;
  saveGame();
  updateTopbar();
  return true;
}

// ==========================================
// 🔮 4. 낚싯대 마법 룬 인챈트 각인 시스템 함수
// ==========================================
export function buyRune(runeId) {
  const rune = RUNES[runeId];
  if (!rune) return { ok: false, error: '존재하지 않는 룬입니다.' };
  if (state.gold < rune.price) return { ok: false, error: '골드가 부족합니다.' };

  state.gold -= rune.price;
  if (!state.ownedRunes) state.ownedRunes = {};
  state.ownedRunes[runeId] = (state.ownedRunes[runeId] || 0) + 1;

  saveGame();
  updateTopbar();
  return { ok: true, rune };
}

export function equipRune(rodId, slotIndex, runeId) {
  const rune = RUNES[runeId];
  if (!rune) return { ok: false, error: '존재하지 않는 룬입니다.' };
  if (!state.ownedRunes || !state.ownedRunes[runeId] || state.ownedRunes[runeId] <= 0) {
    return { ok: false, error: '보유 중인 룬이 없습니다.' };
  }

  if (!state.rodRunes) state.rodRunes = {};
  if (!state.rodRunes[rodId]) state.rodRunes[rodId] = [null, null, null];

  // 기존 슬롯에 룬이 장착되어 있다면 회수
  const oldRuneId = state.rodRunes[rodId][slotIndex];
  if (oldRuneId) {
    state.ownedRunes[oldRuneId] = (state.ownedRunes[oldRuneId] || 0) + 1;
  }

  // 신규 룬 장착 및 보유 수량 차감
  state.ownedRunes[runeId] -= 1;
  state.rodRunes[rodId][slotIndex] = runeId;

  saveGame();
  return { ok: true, rune };
}

export function unequipRune(rodId, slotIndex) {
  if (!state.rodRunes || !state.rodRunes[rodId]) {
    return { ok: false, error: '장착된 룬이 없습니다.' };
  }
  const runeId = state.rodRunes[rodId][slotIndex];
  if (!runeId) return { ok: false, error: '슬롯이 이미 비어있습니다.' };

  state.rodRunes[rodId][slotIndex] = null;
  if (!state.ownedRunes) state.ownedRunes = {};
  state.ownedRunes[runeId] = (state.ownedRunes[runeId] || 0) + 1;

  saveGame();
  return { ok: true, runeId };
}

export function getRodRuneBonuses(rodId) {
  const result = {
    reelPower: 0,
    goldBoost: 0,
    zoneWidth: 0,
    hiddenLuck: 1.0,
    fishSlow: 0,
    instantCatchRate: 0,
  };
  if (!state.rodRunes || !state.rodRunes[rodId]) return result;

  const runes = state.rodRunes[rodId];
  runes.forEach((rId) => {
    if (!rId || !RUNES[rId]) return;
    const r = RUNES[rId];
    if (r.type === 'reel_power') result.reelPower += r.value;
    else if (r.type === 'gold_boost') result.goldBoost += r.value;
    else if (r.type === 'zone_width') result.zoneWidth += r.value;
    else if (r.type === 'hidden_luck') result.hiddenLuck *= r.value;
    else if (r.type === 'fish_slow') result.fishSlow += r.value;
    else if (r.type === 'instant_catch') result.instantCatchRate += r.value;
  });

  return result;
}

// ==========================================
// 👑 5. 명예 칭호 & 마일스톤 업적 함수
// ==========================================
export function checkTitleUnlocks() {
  if (!state.unlockedTitles) state.unlockedTitles = ['title_novice'];

  const earned = state.stats?.totalEarned || 0;
  const collectionCount = state.collection ? Object.keys(state.collection).length : 0;
  const isVoidUnlocked = state.unlockedRegions?.includes('void_abyss');

  TITLES.forEach((t) => {
    if (state.unlockedTitles.includes(t.id)) return;
    let unlocked = false;

    if (t.id === 'title_gold_millionaire' && earned >= 1000000) unlocked = true;
    else if (t.id === 'title_master_collector' && collectionCount >= 100) unlocked = true;
    else if (t.id === 'title_void_walker' && isVoidUnlocked) unlocked = true;

    if (unlocked) {
      unlockTitle(t.id);
    }
  });
}

export function unlockTitle(titleId) {
  if (!state.unlockedTitles) state.unlockedTitles = ['title_novice'];
  if (state.unlockedTitles.includes(titleId)) return false;

  const title = TITLES.find((t) => t.id === titleId);
  if (!title) return false;

  state.unlockedTitles.push(titleId);
  saveGame();
  showToast(`👑 새로운 칭호 획득: [${title.emoji} ${title.name}]!`);
  return true;
}

export function equipTitle(titleId) {
  if (!state.unlockedTitles || !state.unlockedTitles.includes(titleId)) {
    return { ok: false, error: '해금되지 않은 칭호입니다.' };
  }
  const title = TITLES.find((t) => t.id === titleId);
  if (!title) return { ok: false, error: '존재하지 않는 칭호입니다.' };

  state.equippedTitle = titleId;
  saveGame();
  updateTopbar();
  return { ok: true, title };
}

export function getActiveTitleBonus() {
  if (!state.equippedTitle) return null;
  const title = TITLES.find((t) => t.id === state.equippedTitle);
  if (!title || title.effectType === 'none') return null;

  return {
    title,
    sellMultiplier: title.effectType === 'sell_bonus' ? title.effectValue : (title.effectType === 'god_transcend' ? title.effectValue : 0),
    sizeMultiplier: title.effectType === 'size_bonus' ? title.effectValue : 0,
    bossSlayer: title.effectType === 'boss_slayer' ? title.effectValue : 0,
    rareRate: title.effectType === 'rare_rate' ? title.effectValue : 0,
    godTranscend: title.effectType === 'god_transcend',
  };
}

// ==========================================
// 🦅 하늘 사냥터 (총기 & 조류 도감)
// ==========================================

export function buyGun(gunId) {
  const gun = GUNS[gunId];
  if (!gun) return { ok: false, error: '존재하지 않는 총기입니다.' };
  if (!state.ownedGuns) state.ownedGuns = ['slingshot'];
  if (state.ownedGuns.includes(gunId)) return { ok: false, error: '이미 보유한 총기입니다.' };
  if (state.gold < gun.price) return { ok: false, error: `골드가 부족합니다! (필요: ${gun.price.toLocaleString()}G)` };

  state.gold -= gun.price;
  state.ownedGuns.push(gunId);
  state.equippedGun = gunId;
  saveGame();
  updateTopbar();
  return { ok: true, gun };
}

export function equipGun(gunId) {
  if (!state.ownedGuns || !state.ownedGuns.includes(gunId)) {
    return { ok: false, error: '보유하지 않은 총기입니다.' };
  }
  const gun = GUNS[gunId];
  if (!gun) return { ok: false, error: '존재하지 않는 총기입니다.' };
  state.equippedGun = gunId;
  saveGame();
  return { ok: true, gun };
}

export function recordBirdCatch(birdId) {
  const bird = BIRDS.find((b) => b.id === birdId);
  if (!bird) return { isNew: false };
  if (!state.birdCollection) state.birdCollection = {};
  const isNew = !state.birdCollection[birdId];
  if (isNew) {
    state.birdCollection[birdId] = { count: 1, firstCaughtAt: new Date().toISOString() };
  } else {
    state.birdCollection[birdId].count += 1;
  }
  saveGame();
  return { isNew, totalCaught: Object.keys(state.birdCollection).length };
}

export function getBirdFishingBonuses() {
  const claimed = state.claimedBirdMilestones || [];
  let trackingBonus = 0;
  let sellBonus = 0;
  let reelBonus = 0;
  for (const ms of BIRD_MILESTONES) {
    if (claimed.includes(ms.id)) {
      trackingBonus += ms.trackingBonus || 0;
      sellBonus += ms.sellBonus || 0;
      reelBonus += ms.reelBonus || 0;
    }
  }
  return { trackingBonus, sellBonus, reelBonus };
}

export function claimBirdMilestone(milestoneId) {
  const ms = BIRD_MILESTONES.find((m) => m.id === milestoneId);
  if (!ms) return { ok: false, error: '존재하지 않는 보상입니다.' };
  if (!state.claimedBirdMilestones) state.claimedBirdMilestones = [];
  if (state.claimedBirdMilestones.includes(milestoneId)) return { ok: false, error: '이미 수령한 보상입니다.' };

  const caughtCount = Object.keys(state.birdCollection || {}).length;
  if (caughtCount < ms.reqCount) {
    return { ok: false, error: `조류 도감 ${ms.reqCount}종을 먼저 달성해 주세요! (현재 ${caughtCount}종)` };
  }

  state.claimedBirdMilestones.push(milestoneId);
  if (ms.baits) {
    for (const [baitId, cnt] of Object.entries(ms.baits)) {
      state.baits[baitId] = Math.min(BAIT_MAX, (state.baits[baitId] || 0) + cnt);
    }
  }
  if (ms.gold > 0) {
    state.gold += ms.gold;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + ms.gold;
  }

  saveGame();
  updateTopbar();
  return { ok: true, milestone: ms };
}

// ==========================================
// 📅 7일 출석 체크 · 오프라인 보상 · 튜토리얼
// ==========================================

export function markTutorialDone() {
  if (state.tutorialDone) return;
  state.tutorialDone = true;
  saveGame();
}

function getLocalDateKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function canClaimAttendanceToday() {
  const today = getLocalDateKey();
  return state.attendance?.lastClaimDate !== today;
}

export function claimDailyAttendance() {
  const today = getLocalDateKey();
  if (!state.attendance) state.attendance = { streak: 0, lastClaimDate: null };
  if (state.attendance.lastClaimDate === today) {
    return { ok: false, error: '오늘 출석 보상은 이미 받았습니다!' };
  }

  const nextDayIdx = (state.attendance.streak || 0) % ATTENDANCE_REWARDS.length;
  const reward = ATTENDANCE_REWARDS[nextDayIdx];
  const unlockedIdx = Math.min(17, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
  const regionScale = [1, 2, 4, 8, 16, 32, 65, 130, 260, 520, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000][unlockedIdx] || 1;
  const scaledGold = Math.round((reward.gold || 0) * regionScale);

  state.attendance.streak = nextDayIdx + 1;
  state.attendance.lastClaimDate = today;

  if (scaledGold > 0) {
    state.gold += scaledGold;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + scaledGold;
  }
  if (reward.baits) {
    for (const [bId, cnt] of Object.entries(reward.baits)) {
      state.baits[bId] = Math.min(BAIT_MAX, (state.baits[bId] || 0) + cnt);
    }
  }
  if (reward.specialItems) {
    if (!state.specialItems) state.specialItems = {};
    for (const [itemId, cnt] of Object.entries(reward.specialItems)) {
      state.specialItems[itemId] = Math.min(99, (state.specialItems[itemId] || 0) + cnt);
    }
  }

  saveGame();
  updateTopbar();
  return { ok: true, reward, scaledGold, streak: state.attendance.streak };
}

export function getOfflineRewardInfo() {
  const now = Date.now();
  const last = state.lastActiveAt || now;
  const elapsedMin = Math.floor((now - last) / 60000);
  if (elapsedMin < 5) return null;

  const cappedMin = Math.min(720, elapsedMin); // 최대 12시간
  const unlockedIdx = Math.min(17, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
  const perMinTable = [15, 35, 80, 180, 400, 900, 2000, 4500, 10000, 22000, 50000, 110000, 250000, 550000, 1200000, 2500000, 5500000, 12000000];
  const perMin = perMinTable[unlockedIdx] || 15;
  const gold = cappedMin * perMin;
  return { elapsedMin: cappedMin, gold };
}

export function claimOfflineReward(goldAmount) {
  if (goldAmount > 0) {
    state.gold += goldAmount;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + goldAmount;
  }
  state.lastActiveAt = Date.now();
  saveGame();
  updateTopbar();
}

export const HUNTING_ENERGY_MAX = 30;

export function getHuntingEnergy() {
  const now = Date.now();
  if (typeof state.huntingEnergy !== 'number') state.huntingEnergy = HUNTING_ENERGY_MAX;
  const last = state.huntingEnergyUpdatedAt || now;
  const regen = Math.floor((now - last) / 60000);
  if (regen > 0) {
    state.huntingEnergy = Math.min(HUNTING_ENERGY_MAX, state.huntingEnergy + regen);
    state.huntingEnergyUpdatedAt = now;
  }
  return state.huntingEnergy;
}

export function useHuntingEnergy() {
  const cur = getHuntingEnergy();
  if (cur <= 0) return false;
  state.huntingEnergy = cur - 1;
  state.huntingEnergyUpdatedAt = Date.now();
  saveGame();
  return true;
}

export function addHuntingEnergy(amount = 3) {
  const cur = getHuntingEnergy();
  state.huntingEnergy = Math.min(HUNTING_ENERGY_MAX, cur + amount);
  state.huntingEnergyUpdatedAt = Date.now();
}

// ==========================================
// 💎 프리미엄 재화(진주) · 낚시 패스 · 광고 슬롯
// ==========================================

export function addPearls(amount) {
  state.pearls = (state.pearls || 0) + amount;
  saveGame();
  updateTopbar();
}

export function addPassXp(amount = 10) {
  const maxXp = FISHING_PASS_TIERS.length * FISHING_PASS_XP_PER_LEVEL;
  state.passXp = Math.min(maxXp, (state.passXp || 0) + amount);
}

export function getPassLevel() {
  return Math.min(FISHING_PASS_TIERS.length, Math.floor((state.passXp || 0) / FISHING_PASS_XP_PER_LEVEL));
}

export function unlockPremiumPass() {
  if (state.passPremium) return { ok: false, error: '이미 프리미엄 낚시 패스가 활성화되어 있습니다.' };
  const COST = 150;
  if ((state.pearls || 0) < COST) {
    return { ok: false, error: `진주가 부족합니다! (필요: 💎 ${COST})` };
  }
  state.pearls -= COST;
  state.passPremium = true;
  saveGame();
  updateTopbar();
  return { ok: true };
}

export function claimPassReward(level, isPremium = false) {
  const tier = FISHING_PASS_TIERS.find((t) => t.level === level);
  if (!tier) return { ok: false, error: '존재하지 않는 패스 단계입니다.' };
  if (getPassLevel() < level) return { ok: false, error: `패스 Lv.${level} 달성 후 수령할 수 있습니다.` };

  if (isPremium) {
    if (!state.passPremium) return { ok: false, error: '프리미엄 패스 활성화 후 수령할 수 있습니다.' };
    if (!state.passClaimedPremium) state.passClaimedPremium = [];
    if (state.passClaimedPremium.includes(level)) return { ok: false, error: '이미 수령한 보상입니다.' };
    state.passClaimedPremium.push(level);
  } else {
    if (!state.passClaimedFree) state.passClaimedFree = [];
    if (state.passClaimedFree.includes(level)) return { ok: false, error: '이미 수령한 보상입니다.' };
    state.passClaimedFree.push(level);
  }

  const reward = isPremium ? tier.premium : tier.free;
  const unlockedIdx = Math.min(17, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
  const regionScale = [1, 2, 4, 8, 16, 32, 65, 130, 260, 520, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000][unlockedIdx] || 1;
  let grantedLabel = reward.label;

  if (reward.type === 'gold') {
    const scaled = Math.round(reward.amount * regionScale);
    state.gold += scaled;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + scaled;
    grantedLabel = `${scaled.toLocaleString()}G`;
  } else if (reward.type === 'pearls') {
    state.pearls = (state.pearls || 0) + reward.amount;
  } else if (reward.type === 'bait') {
    state.baits[reward.baitId] = Math.min(BAIT_MAX, (state.baits[reward.baitId] || 0) + reward.amount);
  }

  saveGame();
  updateTopbar();
  return { ok: true, grantedLabel };
}

export function buyPearlShopItem(itemId) {
  const item = PEARL_SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, error: '존재하지 않는 상품입니다.' };
  if ((state.pearls || 0) < item.pearlCost) {
    return { ok: false, error: `진주가 부족합니다! (필요: 💎 ${item.pearlCost})` };
  }

  state.pearls -= item.pearlCost;
  const unlockedIdx = Math.min(17, Math.max(0, (state.unlockedRegions?.length || 1) - 1));
  const regionScale = [1, 2, 4, 8, 16, 32, 65, 130, 260, 520, 1000, 2000, 4000, 8000, 16000, 32000, 64000, 128000][unlockedIdx] || 1;
  let msg = `${item.name} 구매 완료!`;

  if (itemId === 'pearl_gold_chest') {
    const goldGain = 5000 * regionScale;
    state.gold += goldGain;
    state.stats.totalEarned = (state.stats.totalEarned || 0) + goldGain;
    msg = `🪙 보물 상자에서 +${goldGain.toLocaleString()}G를 획득했습니다!`;
  } else if (itemId === 'pearl_energy_pack') {
    state.huntingEnergy = HUNTING_ENERGY_MAX;
    state.droneBattery = (state.droneBattery || 0) + 30;
    msg = '⚡ 사냥 에너지 완충 & 드론 배터리 +30회!';
  } else if (itemId === 'pearl_celestial_pack') {
    state.baits.celestial_star = Math.min(BAIT_MAX, (state.baits.celestial_star || 0) + 15);
    msg = '💫 천상의 별조각 미끼 15개를 획득했습니다!';
  } else if (itemId === 'pearl_luck_pack') {
    if (!state.specialItems) state.specialItems = { charm_luck: 0, hourglass_time: 0, magnet_gold: false, potion_zone: 0 };
    state.specialItems.charm_luck = Math.min(99, (state.specialItems.charm_luck || 0) + 10);
    state.specialItems.hourglass_time = Math.min(99, (state.specialItems.hourglass_time || 0) + 10);
    msg = '🍀 행운의 부적 +10회 & 모래시계 +10회 획득!';
  }

  saveGame();
  updateTopbar();
  return { ok: true, msg };
}

export function claimDailyAdReward(kind) {
  const today = getLocalDateKey();
  if (!state.dailyAdRewards || state.dailyAdRewards.date !== today) {
    state.dailyAdRewards = { date: today, pearlCount: 0, energyCount: 0 };
  }
  if (kind === 'pearl') {
    if (state.dailyAdRewards.pearlCount >= 3) return { ok: false, error: '오늘 무료 진주 보상을 모두 받았습니다! (3/3)' };
    state.dailyAdRewards.pearlCount += 1;
    state.pearls = (state.pearls || 0) + 10;
    saveGame();
    updateTopbar();
    return { ok: true, msg: '📺 보너스 진주 +💎 10 획득!' };
  }
  if (kind === 'energy') {
    if (state.dailyAdRewards.energyCount >= 3) return { ok: false, error: '오늘 무료 에너지 충전을 모두 받았습니다! (3/3)' };
    state.dailyAdRewards.energyCount += 1;
    addHuntingEnergy(15);
    saveGame();
    return { ok: true, msg: '📺 사냥 에너지 +15 무료 충전 완료!' };
  }
  return { ok: false, error: '알 수 없는 보상입니다.' };
}



