// 전 어종(180종+히든40종+돌연변이101종+보스5종) 및 선박/낚싯대 고화질 인라인 SVG 벡터 생성기

const FISH_SPECS = {
  // 1. 잔잔한 호수 (lake)
  minnow: { shape: 'streamline', c1: '#94a3b8', c2: '#cbd5e1', fin: '#f1f5f9', eye: '#0f172a', pattern: 'dots', patColor: '#64748b' },
  crucian: { shape: 'deep_body', c1: '#854d0e', c2: '#ca8a04', fin: '#a16207', eye: '#422006', pattern: 'scales', patColor: '#713f12' },
  mudfish: { shape: 'eel', c1: '#57534e', c2: '#a8a29e', fin: '#78716c', eye: '#1c1917', pattern: 'spots', patColor: '#44403c' },
  bluegill: { shape: 'deep_body', c1: '#0284c7', c2: '#38bdf8', fin: '#f59e0b', eye: '#0369a1', pattern: 'stripes', patColor: '#075985' },
  carp: { shape: 'deep_body', c1: '#d97706', c2: '#fbbf24', fin: '#b45309', eye: '#78350f', pattern: 'scales', patColor: '#92400e' },
  bass: { shape: 'streamline', c1: '#15803d', c2: '#4ade80', fin: '#166534', eye: '#14532d', pattern: 'stripes', patColor: '#14532d' },
  eel: { shape: 'eel', c1: '#334155', c2: '#64748b', fin: '#475569', eye: '#0f172a' },
  catfish: { shape: 'deep_body', c1: '#1e293b', c2: '#475569', fin: '#334155', eye: '#0f172a', whiskers: true, pattern: 'spots', patColor: '#0f172a' },
  snakehead: { shape: 'streamline', c1: '#3f6212', c2: '#84cc16', fin: '#4d7c0f', eye: '#365314', pattern: 'spots', patColor: '#1a2e05' },
  golden_carp: { shape: 'deep_body', c1: '#eab308', c2: '#fef08a', fin: '#f59e0b', eye: '#713f12', glow: '#fef08a', pattern: 'scales', patColor: '#ca8a04' },

  // 2. 맑은 강 (river)
  dace: { shape: 'streamline', c1: '#38bdf8', c2: '#f0f9ff', fin: '#f97316', eye: '#0369a1', pattern: 'stripes', patColor: '#f97316' },
  kkeokji: { shape: 'deep_body', c1: '#78716c', c2: '#d6d3d1', fin: '#57534e', eye: '#292524', pattern: 'spots', patColor: '#44403c' },
  pale_chub: { shape: 'streamline', c1: '#06b6d4', c2: '#ec4899', fin: '#f43f5e', eye: '#0891b2', pattern: 'rainbow' },
  shiner: { shape: 'streamline', c1: '#0284c7', c2: '#e0f2fe', fin: '#38bdf8', eye: '#0369a1', pattern: 'stripes', patColor: '#0ea5e9' },
  mandarin_fish: { shape: 'deep_body', c1: '#d97706', c2: '#fef3c7', fin: '#b45309', eye: '#78350f', pattern: 'spots', patColor: '#451a03' },
  trout: { shape: 'streamline', c1: '#059669', c2: '#f472b6', fin: '#10b981', eye: '#065f46', pattern: 'dots', patColor: '#be185d' },
  char: { shape: 'streamline', c1: '#b91c1c', c2: '#fca5a5', fin: '#ef4444', eye: '#7f1d1d', pattern: 'spots', patColor: '#991b1b' },
  salmon: { shape: 'streamline', c1: '#ea580c', c2: '#fdba74', fin: '#c2410c', eye: '#9a3412', pattern: 'stripes', patColor: '#7c2d12' },
  sweetfish: { shape: 'streamline', c1: '#eab308', c2: '#fef9c3', fin: '#facc15', eye: '#854d0e', glow: '#fef08a' },
  sturgeon: { shape: 'shark', c1: '#475569', c2: '#94a3b8', fin: '#334155', eye: '#0f172a', pattern: 'armor', patColor: '#1e293b' },

  // 3. 푸른 바다 (sea)
  mackerel: { shape: 'streamline', c1: '#0369a1', c2: '#e0f2fe', fin: '#0284c7', eye: '#0c4a6e', pattern: 'stripes', patColor: '#075985' },
  horse_mackerel: { shape: 'streamline', c1: '#64748b', c2: '#f1f5f9', fin: '#eab308', eye: '#1e293b' },
  sardine: { shape: 'streamline', c1: '#0284c7', c2: '#f8fafc', fin: '#38bdf8', eye: '#0f172a', pattern: 'dots', patColor: '#0369a1' },
  anchovy_king: { shape: 'streamline', c1: '#38bdf8', c2: '#e2e8f0', fin: '#f59e0b', eye: '#0f172a' },
  sea_bream: { shape: 'deep_body', c1: '#f43f5e', c2: '#ffe4e6', fin: '#fb7185', eye: '#881337', pattern: 'scales', patColor: '#e11d48' },
  flounder: { shape: 'flat', c1: '#78716c', c2: '#d6d3d1', fin: '#57534e', eye: '#292524', pattern: 'spots', patColor: '#44403c' },
  rockfish: { shape: 'deep_body', c1: '#374151', c2: '#6b7280', fin: '#1f2937', eye: '#111827' },
  tuna: { shape: 'streamline', c1: '#1e3a8a', c2: '#93c5fd', fin: '#eab308', eye: '#172554' },
  yellowtail: { shape: 'streamline', c1: '#047857', c2: '#f0fdf4', fin: '#eab308', eye: '#064e3b' },
  marlin: { shape: 'streamline', c1: '#1e40af', c2: '#60a5fa', fin: '#3b82f6', eye: '#1e1b4b', sword: true, pattern: 'stripes', patColor: '#93c5fd' },

  // 4. 심해 협곡 (abyss)
  monkfish: { shape: 'deep_body', c1: '#475569', c2: '#64748b', fin: '#334155', eye: '#0f172a', anglerLight: true },
  squid: { shape: 'cephalopod', c1: '#cbd5e1', c2: '#f8fafc', fin: '#94a3b8', eye: '#0284c7' },
  cutlass: { shape: 'eel', c1: '#94a3b8', c2: '#f8fafc', fin: '#e2e8f0', eye: '#0f172a' },
  blobfish: { shape: 'deep_body', c1: '#f472b6', c2: '#fbcfe8', fin: '#f9a8d4', eye: '#4a044e' },
  giant_octopus: { shape: 'cephalopod', c1: '#991b1b', c2: '#f87171', fin: '#b91c1c', eye: '#450a0a' },
  vampire_squid: { shape: 'cephalopod', c1: '#831843', c2: '#db2777', fin: '#9d174d', eye: '#38bdf8', glow: '#38bdf8' },
  gulper_eel: { shape: 'eel', c1: '#0f172a', c2: '#334155', fin: '#1e293b', eye: '#22d3ee', glow: '#06b6d4' },
  anglerfish: { shape: 'deep_body', c1: '#1e1b4b', c2: '#4338ca', fin: '#312e81', eye: '#facc15', anglerLight: true, glow: '#fde047' },
  coelacanth: { shape: 'deep_body', c1: '#1e293b', c2: '#475569', fin: '#0ea5e9', eye: '#38bdf8', pattern: 'spots', patColor: '#38bdf8' },
  whale_shark: { shape: 'whale', c1: '#0c4a6e', c2: '#0284c7', fin: '#075985', eye: '#e0f2fe', pattern: 'stars', patColor: '#f8fafc' },

  // 5. 극지 빙하 (glacier)
  icefish: { shape: 'streamline', c1: '#e0f2fe', c2: '#ffffff', fin: '#bae6fd', eye: '#0284c7' },
  polar_cod: { shape: 'streamline', c1: '#64748b', c2: '#e2e8f0', fin: '#94a3b8', eye: '#0f172a', pattern: 'dots', patColor: '#475569' },
  arctic_smelt: { shape: 'streamline', c1: '#38bdf8', c2: '#ffffff', fin: '#7dd3fc', eye: '#0369a1', glow: '#bae6fd' },
  glacier_crab: { shape: 'crustacean', c1: '#38bdf8', c2: '#e0f2fe', fin: '#0284c7', eye: '#082f49' },
  king_icefish: { shape: 'deep_body', c1: '#0284c7', c2: '#7dd3fc', fin: '#38bdf8', eye: '#facc15', glow: '#38bdf8', crown: true },
  greenland_shark: { shape: 'shark', c1: '#475569', c2: '#64748b', fin: '#334155', eye: '#94a3b8' },
  narwhal: { shape: 'whale', c1: '#334155', c2: '#94a3b8', fin: '#1e293b', eye: '#0f172a', sword: true },
  leopard_seal: { shape: 'streamline', c1: '#475569', c2: '#cbd5e1', fin: '#334155', eye: '#0f172a', pattern: 'spots', patColor: '#1e293b' },
  aurora_whale: { shape: 'whale', c1: '#06b6d4', c2: '#a855f7', fin: '#ec4899', eye: '#fef08a', glow: '#a855f7', pattern: 'rainbow' },
  white_whale: { shape: 'whale', c1: '#f8fafc', c2: '#e2e8f0', fin: '#cbd5e1', eye: '#0284c7', glow: '#ffffff' },

  // 6. 신비한 용궁 (palace)
  seahorse: { shape: 'eel', c1: '#f59e0b', c2: '#fde68a', fin: '#fbbf24', eye: '#78350f', crown: true },
  pearl_clam: { shape: 'flat', c1: '#f43f5e', c2: '#fecdd3', fin: '#fb7185', eye: '#ffffff', pearl: true },
  coral_fish: { shape: 'deep_body', c1: '#f97316', c2: '#fef08a', fin: '#ec4899', eye: '#431407', pattern: 'stripes', patColor: '#ffffff' },
  lantern_crab: { shape: 'crustacean', c1: '#eab308', c2: '#fef08a', fin: '#ca8a04', eye: '#713f12', glow: '#fde047' },
  palace_carp: { shape: 'deep_body', c1: '#ef4444', c2: '#ffffff', fin: '#f59e0b', eye: '#1e1b4b', pattern: 'spots', patColor: '#1e293b' },
  mantis_shrimp: { shape: 'crustacean', c1: '#10b981', c2: '#38bdf8', fin: '#f43f5e', eye: '#facc15', pattern: 'rainbow' },
  goldfish_princess: { shape: 'deep_body', c1: '#f97316', c2: '#fda4af', fin: '#fb7185', eye: '#1e1b4b', crown: true, glow: '#fed7aa' },
  palace_turtle: { shape: 'flat', c1: '#059669', c2: '#34d399', fin: '#047857', eye: '#fef08a', pattern: 'armor', patColor: '#065f46' },
  king_crab_general: { shape: 'crustacean', c1: '#dc2626', c2: '#f59e0b', fin: '#b91c1c', eye: '#facc15', horns: true, crown: true },
  blue_dragon: { shape: 'dragon', c1: '#0284c7', c2: '#38bdf8', fin: '#e0f2fe', eye: '#fde047', glow: '#38bdf8', dragonBeard: true },

  // 7. 우주 성운 해구 (nebula)
  star_fish: { shape: 'deep_body', c1: '#eab308', c2: '#fef08a', fin: '#facc15', eye: '#451a03', glow: '#facc15', pattern: 'stars', patColor: '#ffffff' },
  plasma_jelly: { shape: 'jellyfish', c1: '#8b5cf6', c2: '#c084fc', fin: '#a855f7', eye: '#22d3ee', glow: '#c084fc' },
  cosmic_shrimp: { shape: 'crustacean', c1: '#ec4899', c2: '#f472b6', fin: '#db2777', eye: '#22d3ee', glow: '#f472b6' },
  starlight_squid: { shape: 'cephalopod', c1: '#6366f1', c2: '#a5b4fc', fin: '#818cf8', eye: '#facc15', glow: '#818cf8', pattern: 'stars', patColor: '#ffffff' },
  meteor_ray: { shape: 'ray', c1: '#f97316', c2: '#fde047', fin: '#ea580c', eye: '#ffffff', glow: '#f97316' },
  supernova_fish: { shape: 'deep_body', c1: '#ec4899', c2: '#fde047', fin: '#38bdf8', eye: '#ffffff', glow: '#ffffff', pattern: 'stars', patColor: '#fef08a' },
  blackhole_eel: { shape: 'eel', c1: '#09090b', c2: '#3f3f46', fin: '#8b5cf6', eye: '#ec4899', glow: '#a855f7' },
  galaxy_whale: { shape: 'whale', c1: '#1e1b4b', c2: '#4338ca', fin: '#818cf8', eye: '#fde047', glow: '#818cf8', pattern: 'stars', patColor: '#ffffff' },
  pulsar_beast: { shape: 'dragon', c1: '#7c3aed', c2: '#c084fc', fin: '#22d3ee', eye: '#f43f5e', glow: '#c084fc' },
  cosmic_leviathan: { shape: 'dragon', c1: '#4c1d95', c2: '#06b6d4', fin: '#ec4899', eye: '#facc15', glow: '#06b6d4', cosmicAura: true, dragonBeard: true },

  // 8. 용암 분화호 (volcano)
  magma_guppy: { shape: 'streamline', c1: '#ea580c', c2: '#facc15', fin: '#dc2626', eye: '#ffffff', glow: '#f97316' },
  ember_crab: { shape: 'crustacean', c1: '#b91c1c', c2: '#f97316', fin: '#991b1b', eye: '#fef08a', glow: '#f97316' },
  lava_eel: { shape: 'eel', c1: '#dc2626', c2: '#f97316', fin: '#facc15', eye: '#ffffff', glow: '#ef4444' },
  ash_puffer: { shape: 'deep_body', c1: '#44403c', c2: '#78716c', fin: '#ea580c', eye: '#f97316', pattern: 'spots', patColor: '#f97316' },
  obsidian_carp: { shape: 'deep_body', c1: '#18181b', c2: '#27272a', fin: '#dc2626', eye: '#f43f5e', pattern: 'cracks', patColor: '#ef4444' },
  flame_tuna: { shape: 'streamline', c1: '#dc2626', c2: '#fb923c', fin: '#facc15', eye: '#ffffff', glow: '#f97316' },
  inferno_octopus: { shape: 'cephalopod', c1: '#7f1d1d', c2: '#dc2626', fin: '#ea580c', eye: '#fef08a', glow: '#f97316' },
  magma_shark: { shape: 'shark', c1: '#450a0a', c2: '#dc2626', fin: '#f97316', eye: '#fde047', glow: '#ea580c', pattern: 'cracks', patColor: '#fbbf24' },
  salamander_king: { shape: 'streamline', c1: '#ea580c', c2: '#facc15', fin: '#991b1b', eye: '#ffffff', horns: true, glow: '#f97316' },
  phoenix_leviathan: { shape: 'dragon', c1: '#b91c1c', c2: '#facc15', fin: '#ea580c', eye: '#ffffff', glow: '#fbbf24', phoenixWings: true },

  // 9. 시간의 틈새 해저 (timewarp)
  clockwork_fish: { shape: 'deep_body', c1: '#b45309', c2: '#fde68a', fin: '#78350f', eye: '#38bdf8', gears: true },
  past_dunkle: { shape: 'shark', c1: '#52525b', c2: '#a1a1aa', fin: '#3f3f46', eye: '#18181b', pattern: 'armor', patColor: '#27272a' },
  future_drone_fish: { shape: 'streamline', c1: '#0284c7', c2: '#e0f2fe', fin: '#06b6d4', eye: '#ef4444', cyberVisor: true },
  chrono_squid: { shape: 'cephalopod', c1: '#7c3aed', c2: '#c4b5fd', fin: '#6d28d9', eye: '#22d3ee', glow: '#8b5cf6', timeHalo: true },
  hourglass_ray: { shape: 'ray', c1: '#d97706', c2: '#fef3c7', fin: '#b45309', eye: '#38bdf8', timeHalo: true },
  paradox_jelly: { shape: 'jellyfish', c1: '#ec4899', c2: '#38bdf8', fin: '#a855f7', eye: '#ffffff', glow: '#ec4899' },
  dimension_eel: { shape: 'eel', c1: '#3b0764', c2: '#9333ea', fin: '#c084fc', eye: '#4ade80', glow: '#a855f7' },
  ancient_mosasaur: { shape: 'shark', c1: '#1e3a8a', c2: '#3b82f6', fin: '#172554', eye: '#facc15', pattern: 'armor', patColor: '#1e1b4b' },
  future_mecha_whale: { shape: 'whale', c1: '#334155', c2: '#94a3b8', fin: '#06b6d4', eye: '#22d3ee', cyberVisor: true, glow: '#06b6d4' },
  chronos_dragon: { shape: 'dragon', c1: '#4c1d95', c2: '#fbbf24', fin: '#ec4899', eye: '#38bdf8', glow: '#fbbf24', timeHalo: true },

  // 10. 천상 유원지 (sky_ocean)
  cloud_guppy: { shape: 'streamline', c1: '#e0f2fe', c2: '#ffffff', fin: '#bae6fd', eye: '#0284c7', angelWings: true },
  rainbow_tetra: { shape: 'streamline', c1: '#ef4444', c2: '#facc15', fin: '#3b82f6', eye: '#10b981', pattern: 'rainbow' },
  feather_fish: { shape: 'deep_body', c1: '#f8fafc', c2: '#fef08a', fin: '#ffffff', eye: '#0284c7', angelWings: true },
  sunlight_ray: { shape: 'ray', c1: '#eab308', c2: '#ffffff', fin: '#fde047', eye: '#ea580c', glow: '#fef08a' },
  valkyrie_salmon: { shape: 'streamline', c1: '#38bdf8', c2: '#ffffff', fin: '#fbbf24', eye: '#1e3a8a', angelWings: true },
  pegasus_seahorse: { shape: 'eel', c1: '#e0e7ff', c2: '#ffffff', fin: '#818cf8', eye: '#38bdf8', angelWings: true, crown: true },
  seraphim_jelly: { shape: 'jellyfish', c1: '#fde047', c2: '#ffffff', fin: '#fbbf24', eye: '#38bdf8', angelWings: true, glow: '#fef08a' },
  eden_serpent: { shape: 'eel', c1: '#10b981', c2: '#fde047', fin: '#059669', eye: '#dc2626', glow: '#34d399', crown: true },
  heavenly_phoenix: { shape: 'dragon', c1: '#f59e0b', c2: '#ef4444', fin: '#fbbf24', eye: '#ffffff', glow: '#fde047', phoenixWings: true },
  celestial_yggdrasil: { shape: 'dragon', c1: '#6366f1', c2: '#f43f5e', fin: '#facc15', eye: '#22d3ee', glow: '#ffffff', godCrown: true, angelWings: true },

  // 11. 차원 왜곡 균열 (rift)
  glitch_minnow: { shape: 'streamline', c1: '#a855f7', c2: '#22d3ee', fin: '#ec4899', eye: '#ffffff', glow: '#a855f7', cyberVisor: true },
  pixel_plankton: { shape: 'deep_body', c1: '#10b981', c2: '#38bdf8', fin: '#f43f5e', eye: '#09090b', pattern: 'armor', patColor: '#059669' },
  parallel_carp: { shape: 'deep_body', c1: '#7c3aed', c2: '#f472b6', fin: '#38bdf8', eye: '#fde047', glow: '#c084fc' },
  quantum_tetra: { shape: 'streamline', c1: '#06b6d4', c2: '#e0f2fe', fin: '#8b5cf6', eye: '#22d3ee', glow: '#22d3ee', cosmicAura: true },
  rift_manta: { shape: 'ray', c1: '#6d28d9', c2: '#38bdf8', fin: '#c084fc', eye: '#f43f5e', glow: '#a855f7' },
  gravity_invert_fish: { shape: 'eel', c1: '#4c1d95', c2: '#06b6d4', fin: '#ec4899', eye: '#ffffff', glow: '#06b6d4' },
  void_puffer: { shape: 'deep_body', c1: '#09090b', c2: '#4c1d95', fin: '#a855f7', eye: '#22d3ee', glow: '#8b5cf6' },
  mobius_eel: { shape: 'eel', c1: '#ec4899', c2: '#06b6d4', fin: '#fde047', eye: '#ffffff', timeHalo: true, glow: '#ec4899' },
  hyperspace_whale: { shape: 'whale', c1: '#3b0764', c2: '#8b5cf6', fin: '#22d3ee', eye: '#fde047', glow: '#a855f7', pattern: 'stars', patColor: '#22d3ee' },
  rift_nebula_dragon: { shape: 'dragon', c1: '#7e22ce', c2: '#ec4899', fin: '#06b6d4', eye: '#fde047', glow: '#c084fc', cosmicAura: true, horns: true },

  // 12. 사건의 지평선 (horizon)
  dark_matter_smelt: { shape: 'streamline', c1: '#09090b', c2: '#312e81', fin: '#6366f1', eye: '#a855f7', glow: '#6366f1' },
  gamma_anchovy: { shape: 'streamline', c1: '#f59e0b', c2: '#fef08a', fin: '#ef4444', eye: '#ffffff', glow: '#fbbf24' },
  tachyon_sardine: { shape: 'streamline', c1: '#38bdf8', c2: '#f472b6', fin: '#ffffff', eye: '#fde047', glow: '#38bdf8' },
  graviton_octopus: { shape: 'cephalopod', c1: '#1e1b4b', c2: '#4338ca', fin: '#8b5cf6', eye: '#f59e0b', glow: '#6366f1' },
  accretion_angler: { shape: 'deep_body', c1: '#020617', c2: '#b45309', fin: '#f59e0b', eye: '#fef08a', anglerLight: true, glow: '#f59e0b' },
  antimatter_jelly: { shape: 'jellyfish', c1: '#ef4444', c2: '#3b82f6', fin: '#ffffff', eye: '#fde047', glow: '#ec4899' },
  quasar_ray: { shape: 'ray', c1: '#f59e0b', c2: '#ffffff', fin: '#38bdf8', eye: '#ef4444', glow: '#fde047' },
  whitehole_shark: { shape: 'shark', c1: '#f8fafc', c2: '#bae6fd', fin: '#38bdf8', eye: '#0284c7', glow: '#ffffff' },
  singularity_serpent: { shape: 'eel', c1: '#09090b', c2: '#f59e0b', fin: '#dc2626', eye: '#fde047', glow: '#f59e0b', timeHalo: true },
  blackhole_leviathan: { shape: 'dragon', c1: '#020617', c2: '#4c1d95', fin: '#f59e0b', eye: '#ef4444', glow: '#f59e0b', cosmicAura: true, godCrown: true },

  // 13. 아틀란티스 신전 (atlantis)
  ancient_gear_fish: { shape: 'deep_body', c1: '#d97706', c2: '#fde047', fin: '#0d9488', eye: '#2dd4bf', gears: true },
  orichalcum_tetra: { shape: 'streamline', c1: '#eab308', c2: '#fef08a', fin: '#f59e0b', eye: '#0f766e', glow: '#fde047', pattern: 'scales', patColor: '#b45309' },
  temple_stone_carp: { shape: 'deep_body', c1: '#64748b', c2: '#cbd5e1', fin: '#2dd4bf', eye: '#14b8a6', pattern: 'cracks', patColor: '#2dd4bf' },
  hydro_crystal_puffer: { shape: 'deep_body', c1: '#2dd4bf', c2: '#e0f2fe', fin: '#0d9488', eye: '#ffffff', glow: '#5eead4' },
  poseidon_trout: { shape: 'streamline', c1: '#0d9488', c2: '#99f6e4', fin: '#f59e0b', eye: '#fef08a', crown: true },
  sentinel_crab: { shape: 'crustacean', c1: '#b45309', c2: '#fbbf24', fin: '#14b8a6', eye: '#22d3ee', gears: true },
  trident_swordfish: { shape: 'streamline', c1: '#0f766e', c2: '#5eead4', fin: '#f59e0b', eye: '#fde047', sword: true, crown: true },
  colossus_sea_turtle: { shape: 'flat', c1: '#0d9488', c2: '#f59e0b', fin: '#0f766e', eye: '#fde047', pattern: 'armor', patColor: '#d97706' },
  mecha_kraken_core: { shape: 'cephalopod', c1: '#1e293b', c2: '#2dd4bf', fin: '#f59e0b', eye: '#ef4444', cyberVisor: true, glow: '#2dd4bf' },
  atlantis_god_emperor: { shape: 'dragon', c1: '#0d9488', c2: '#fde047', fin: '#f59e0b', eye: '#ffffff', glow: '#2dd4bf', godCrown: true, dragonBeard: true },

  // 14. 시간의 태엽 나선 (chronos)
  triassic_coelacanth: { shape: 'deep_body', c1: '#3f6212', c2: '#a3e635', fin: '#365314', eye: '#fde047', pattern: 'armor', patColor: '#1a2e05' },
  amber_dunkle: { shape: 'shark', c1: '#b45309', c2: '#fbbf24', fin: '#78350f', eye: '#451a03', pattern: 'armor', patColor: '#92400e' },
  gear_jellyfish: { shape: 'jellyfish', c1: '#a855f7', c2: '#fde047', fin: '#d97706', eye: '#38bdf8', gears: true },
  paradox_salmon: { shape: 'streamline', c1: '#ec4899', c2: '#fbbf24', fin: '#8b5cf6', eye: '#ffffff', timeHalo: true },
  pleiosaur_ray: { shape: 'ray', c1: '#1d4ed8', c2: '#60a5fa', fin: '#1e3a8a', eye: '#fde047' },
  time_capsule_eel: { shape: 'eel', c1: '#94a3b8', c2: '#e2e8f0', fin: '#38bdf8', eye: '#ef4444', cyberVisor: true },
  infinite_spiral_nautilus: { shape: 'flat', c1: '#eab308', c2: '#f472b6', fin: '#a855f7', eye: '#ffffff', timeHalo: true, glow: '#f472b6' },
  mecha_megalodon_x: { shape: 'shark', c1: '#334155', c2: '#e2e8f0', fin: '#ec4899', eye: '#ef4444', cyberVisor: true, glow: '#ec4899' },
  chrono_titan_whale: { shape: 'whale', c1: '#4c1d95', c2: '#e2e8f0', fin: '#f59e0b', eye: '#38bdf8', timeHalo: true, glow: '#c084fc' },
  primordial_chronos_god: { shape: 'dragon', c1: '#701a75', c2: '#fde047', fin: '#ec4899', eye: '#22d3ee', glow: '#fde047', timeHalo: true, godCrown: true },

  // 15. 창세의 에테르 성소 (genesis)
  primordial_amoeba: { shape: 'streamline', c1: '#fef08a', c2: '#ffffff', fin: '#38bdf8', eye: '#0284c7', glow: '#fef08a' },
  life_spark_tetra: { shape: 'streamline', c1: '#38bdf8', c2: '#fef08a', fin: '#f472b6', eye: '#ffffff', pattern: 'stars', patColor: '#ffffff', glow: '#38bdf8' },
  holy_light_guppy: { shape: 'streamline', c1: '#ffffff', c2: '#fef9c3', fin: '#fde047', eye: '#0284c7', angelWings: true, glow: '#ffffff' },
  aether_butterfly_fish: { shape: 'deep_body', c1: '#f472b6', c2: '#fef08a', fin: '#38bdf8', eye: '#ffffff', angelWings: true, glow: '#f472b6' },
  celestial_phoenix_carp: { shape: 'deep_body', c1: '#f59e0b', c2: '#fef08a', fin: '#ef4444', eye: '#ffffff', phoenixWings: true, glow: '#fde047' },
  sanctuary_archon_ray: { shape: 'ray', c1: '#38bdf8', c2: '#ffffff', fin: '#fde047', eye: '#0284c7', angelWings: true, glow: '#bae6fd' },
  eden_golden_salmon: { shape: 'streamline', c1: '#eab308', c2: '#fef9c3', fin: '#f59e0b', eye: '#ffffff', crown: true, glow: '#fef08a' },
  world_tree_leviathan: { shape: 'dragon', c1: '#059669', c2: '#a7f3d0', fin: '#fde047', eye: '#ffffff', glow: '#34d399', horns: true },
  seraphim_omega_whale: { shape: 'whale', c1: '#fef9c3', c2: '#38bdf8', fin: '#ffffff', eye: '#eab308', angelWings: true, glow: '#ffffff' },
  genesis_supreme_ouroboros: { shape: 'dragon', c1: '#fde047', c2: '#38bdf8', fin: '#ec4899', eye: '#ffffff', glow: '#ffffff', godCrown: true, cosmicAura: true, timeHalo: true },

  // 16. 네온 사이버 시티 (cyberpunk)
  cyber_guppy: { shape: 'streamline', c1: '#090d16', c2: '#22d3ee', fin: '#ec4899', eye: '#22d3ee', cyberVisor: true, glow: '#22d3ee' },
  neon_tetra: { shape: 'streamline', c1: '#ec4899', c2: '#22d3ee', fin: '#a855f7', eye: '#ffffff', pattern: 'rainbow', glow: '#ec4899' },
  glitch_dace: { shape: 'streamline', c1: '#1e1b4b', c2: '#4ade80', fin: '#f43f5e', eye: '#4ade80', cyberVisor: true },
  fiber_optic_eel: { shape: 'eel', c1: '#0284c7', c2: '#22d3ee', fin: '#ec4899', eye: '#ffffff', glow: '#22d3ee' },
  laser_mandarin: { shape: 'deep_body', c1: '#1e1b4b', c2: '#ef4444', fin: '#22d3ee', eye: '#ef4444', cyberVisor: true, glow: '#ef4444' },
  circuit_board_catfish: { shape: 'deep_body', c1: '#064e3b', c2: '#10b981', fin: '#facc15', eye: '#22d3ee', whiskers: true, cyberVisor: true },
  cyber_plasma_swordfish: { shape: 'streamline', c1: '#0f172a', c2: '#06b6d4', fin: '#ec4899', eye: '#22d3ee', sword: true, glow: '#06b6d4' },
  quantum_cpu_tuna: { shape: 'streamline', c1: '#1e293b', c2: '#38bdf8', fin: '#a855f7', eye: '#22d3ee', cyberVisor: true, glow: '#38bdf8' },
  matrix_server_whale: { shape: 'whale', c1: '#090d16', c2: '#059669', fin: '#22d3ee', eye: '#4ade80', cyberVisor: true, glow: '#10b981' },
  ai_overlord_megalodon: { shape: 'shark', c1: '#090d16', c2: '#ec4899', fin: '#22d3ee', eye: '#ef4444', cyberVisor: true, glow: '#ec4899', godCrown: true },

  // 17. 정령의 요정 숲 (fairy_forest)
  dew_drop_minnow: { shape: 'streamline', c1: '#a7f3d0', c2: '#e0f2fe', fin: '#6ee7b7', eye: '#065f46', glow: '#a7f3d0' },
  fairy_winged_shiner: { shape: 'streamline', c1: '#fbcfe8', c2: '#ffffff', fin: '#4ade80', eye: '#be185d', angelWings: true, glow: '#fbcfe8' },
  moss_pebble_loach: { shape: 'eel', c1: '#15803d', c2: '#86efac', fin: '#4d7c0f', eye: '#052e16', pattern: 'spots', patColor: '#14532d' },
  rainbow_prism_trout: { shape: 'streamline', c1: '#f472b6', c2: '#a7f3d0', fin: '#38bdf8', eye: '#ffffff', pattern: 'rainbow', glow: '#a7f3d0' },
  moonlight_spirit_carp: { shape: 'deep_body', c1: '#38bdf8', c2: '#fef9c3', fin: '#a5f3fc', eye: '#ffffff', glow: '#bae6fd' },
  sweet_nectar_sweetfish: { shape: 'streamline', c1: '#f59e0b', c2: '#fef08a', fin: '#4ade80', eye: '#78350f', glow: '#fde047' },
  aurora_borealis_salmon: { shape: 'streamline', c1: '#10b981', c2: '#a855f7', fin: '#38bdf8', eye: '#ffffff', glow: '#34d399', pattern: 'rainbow' },
  unicorn_sacred_koi: { shape: 'deep_body', c1: '#ffffff', c2: '#fbcfe8', fin: '#f472b6', eye: '#38bdf8', sword: true, glow: '#ffffff' },
  yggdrasil_ancient_guardian: { shape: 'dragon', c1: '#065f46', c2: '#4ade80', fin: '#fbbf24', eye: '#fef08a', glow: '#4ade80', horns: true },
  fairy_queen_butterfly_goddess: { shape: 'deep_body', c1: '#ec4899', c2: '#a7f3d0', fin: '#fde047', eye: '#ffffff', angelWings: true, godCrown: true, glow: '#fbcfe8' },

  // 18. 무(無)의 공허 성역 (void_abyss)
  null_point_fry: { shape: 'streamline', c1: '#020617', c2: '#312e81', fin: '#818cf8', eye: '#ffffff', glow: '#6366f1' },
  dark_matter_minnow: { shape: 'streamline', c1: '#000000', c2: '#1e1b4b', fin: '#4c1d95', eye: '#a855f7', glow: '#4c1d95' },
  shadow_abyss_shiner: { shape: 'streamline', c1: '#09090b', c2: '#475569', fin: '#1e293b', eye: '#ef4444' },
  antimatter_squid: { shape: 'cephalopod', c1: '#09090b', c2: '#7c3aed', fin: '#ec4899', eye: '#22d3ee', glow: '#a855f7' },
  singularity_gravity_ray: { shape: 'ray', c1: '#020617', c2: '#4f46e5', fin: '#c084fc', eye: '#fde047', cosmicAura: true, glow: '#818cf8' },
  void_lantern_angler: { shape: 'deep_body', c1: '#000000', c2: '#1e1b4b', fin: '#6366f1', eye: '#ef4444', anglerLight: true, glow: '#a855f7' },
  blackhole_event_marlin: { shape: 'streamline', c1: '#09090b', c2: '#6366f1', fin: '#f59e0b', eye: '#ffffff', sword: true, glow: '#818cf8' },
  cosmic_abyss_behemoth: { shape: 'whale', c1: '#020617', c2: '#312e81', fin: '#7c3aed', eye: '#ef4444', horns: true, glow: '#6366f1' },
  absolute_void_leviathan: { shape: 'dragon', c1: '#000000', c2: '#4c1d95', fin: '#ec4899', eye: '#ffffff', glow: '#a855f7', cosmicAura: true, dragonBeard: true },
  ouroboros_eternity_god: { shape: 'dragon', c1: '#09090b', c2: '#f59e0b', fin: '#a855f7', eye: '#22d3ee', glow: '#fde047', godCrown: true, timeHalo: true, cosmicAura: true },

  // 보스 5종
  boss_kraken: { shape: 'cephalopod', c1: '#4c1d95', c2: '#ef4444', fin: '#7f1d1d', eye: '#fde047', glow: '#ef4444', horns: true },
  boss_dragon_god: { shape: 'dragon', c1: '#09090b', c2: '#0284c7', fin: '#f59e0b', eye: '#ef4444', glow: '#38bdf8', godCrown: true, dragonBeard: true },
  boss_star_eater: { shape: 'dragon', c1: '#312e81', c2: '#ec4899', fin: '#22d3ee', eye: '#fde047', glow: '#c084fc', cosmicAura: true },
  boss_chronos: { shape: 'dragon', c1: '#581c87', c2: '#f59e0b', fin: '#22d3ee', eye: '#ffffff', glow: '#fbbf24', timeHalo: true, godCrown: true },
  boss_genesis_titan: { shape: 'dragon', c1: '#eab308', c2: '#ffffff', fin: '#38bdf8', eye: '#ef4444', glow: '#fef08a', godCrown: true, angelWings: true },

  // 🤫 비밀 히든 물고기 40종
  hf_thunder_catfish: { shape: 'deep_body', c1: '#eab308', c2: '#fde047', fin: '#ca8a04', eye: '#ffffff', glow: '#fde047', whiskers: true },
  hf_phantom_ray: { shape: 'ray', c1: '#94a3b8', c2: '#e2e8f0', fin: '#cbd5e1', eye: '#38bdf8', glow: '#38bdf8' },
  hf_lunar_jellyfish: { shape: 'jellyfish', c1: '#06b6d4', c2: '#38bdf8', fin: '#a5f3fc', eye: '#ffffff', glow: '#06b6d4' },
  hf_sun_dragon: { shape: 'dragon', c1: '#ea580c', c2: '#facc15', fin: '#dc2626', eye: '#ffffff', glow: '#f97316' },
  hf_ancient_turtle: { shape: 'flat', c1: '#78716c', c2: '#a8a29e', fin: '#57534e', eye: '#1c1917', pattern: 'armor', patColor: '#44403c' },
  hf_speed_sailfish: { shape: 'streamline', c1: '#0284c7', c2: '#38bdf8', fin: '#f97316', eye: '#0369a1', sword: true },
  hf_cruise_leviathan: { shape: 'whale', c1: '#eab308', c2: '#fef08a', fin: '#ca8a04', eye: '#78350f', glow: '#fde047', crown: true },
  hf_hover_alien_manta: { shape: 'ray', c1: '#06b6d4', c2: '#a855f7', fin: '#22d3ee', eye: '#4ade80', glow: '#22d3ee', cyberVisor: true },
  hf_mothership_star_whale: { shape: 'whale', c1: '#1e1b4b', c2: '#38bdf8', fin: '#fbbf24', eye: '#ffffff', glow: '#38bdf8', pattern: 'stars', patColor: '#ffffff' },
  hf_bamboo_spirit: { shape: 'streamline', c1: '#16a34a', c2: '#86efac', fin: '#15803d', eye: '#14532d', glow: '#4ade80' },
  hf_fever_phoenix: { shape: 'dragon', c1: '#dc2626', c2: '#f97316', fin: '#facc15', eye: '#ffffff', glow: '#ef4444', phoenixWings: true },
  hf_sniper_barracuda: { shape: 'streamline', c1: '#dc2626', c2: '#ffffff', fin: '#991b1b', eye: '#000000', sword: true },
  hf_golden_koi_king: { shape: 'deep_body', c1: '#f59e0b', c2: '#fde047', fin: '#d97706', eye: '#78350f', crown: true, glow: '#fde047' },
  hf_rainbow_hydra: { shape: 'dragon', c1: '#ec4899', c2: '#38bdf8', fin: '#facc15', eye: '#ffffff', glow: '#a855f7', pattern: 'rainbow' },
  hf_lucky_seven_dolphin: { shape: 'whale', c1: '#f59e0b', c2: '#ec4899', fin: '#38bdf8', eye: '#ffffff', glow: '#fde047', crown: true },
  hf_cosmic_stardust: { shape: 'deep_body', c1: '#a855f7', c2: '#f472b6', fin: '#facc15', eye: '#ffffff', glow: '#c084fc', angelWings: true },
  hf_quantum_ghost: { shape: 'streamline', c1: '#06b6d4', c2: '#8b5cf6', fin: '#ec4899', eye: '#ffffff', glow: '#06b6d4', cyberVisor: true },
  hf_magma_behemoth: { shape: 'shark', c1: '#450a0a', c2: '#ef4444', fin: '#f97316', eye: '#fde047', glow: '#dc2626', horns: true },
  hf_ice_crystal_queen: { shape: 'deep_body', c1: '#cffafe', c2: '#ffffff', fin: '#38bdf8', eye: '#0284c7', crown: true, glow: '#a5f3fc' },
  hf_abyss_kraken: { shape: 'cephalopod', c1: '#4c1d95', c2: '#db2777', fin: '#701a75', eye: '#facc15', glow: '#a21caf' },
  hf_dragon_palace_emperor: { shape: 'dragon', c1: '#eab308', c2: '#f59e0b', fin: '#dc2626', eye: '#fde047', godCrown: true, glow: '#fef08a', dragonBeard: true },
  hf_seraph_archangel: { shape: 'deep_body', c1: '#ffffff', c2: '#fef08a', fin: '#fde047', eye: '#0284c7', glow: '#ffffff', angelWings: true },
  hf_lake_nessie: { shape: 'dragon', c1: '#047857', c2: '#34d399', fin: '#065f46', eye: '#fde047' },
  hf_river_golden_otter: { shape: 'streamline', c1: '#b45309', c2: '#fde047', fin: '#f59e0b', eye: '#451a03', glow: '#fbbf24' },
  hf_sea_megalodon_ghost: { shape: 'shark', c1: '#0284c7', c2: '#e0f2fe', fin: '#38bdf8', eye: '#ffffff', glow: '#38bdf8' },
  hf_rift_glitch_dragon: { shape: 'dragon', c1: '#6d28d9', c2: '#22d3ee', fin: '#ec4899', eye: '#ffffff', cyberVisor: true, glow: '#a855f7' },
  hf_rift_hypercube: { shape: 'deep_body', c1: '#38bdf8', c2: '#a855f7', fin: '#22d3ee', eye: '#ffffff', glow: '#38bdf8', pattern: 'armor', patColor: '#ffffff' },
  hf_horizon_hawking_rad: { shape: 'streamline', c1: '#f59e0b', c2: '#ffffff', fin: '#ef4444', eye: '#fde047', glow: '#fef08a' },
  hf_horizon_dark_titan: { shape: 'shark', c1: '#020617', c2: '#4c1d95', fin: '#f59e0b', eye: '#ef4444', glow: '#7c3aed', horns: true },
  hf_atlantis_orichalcum_dragon: { shape: 'dragon', c1: '#d97706', c2: '#fef08a', fin: '#2dd4bf', eye: '#22d3ee', gears: true, godCrown: true, glow: '#fbbf24' },
  hf_atlantis_chronos_nautilus: { shape: 'flat', c1: '#eab308', c2: '#2dd4bf', fin: '#f59e0b', eye: '#ffffff', timeHalo: true, glow: '#2dd4bf' },
  hf_chronos_time_rewinder: { shape: 'shark', c1: '#4c1d95', c2: '#fbbf24', fin: '#ec4899', eye: '#22d3ee', timeHalo: true, glow: '#fbbf24' },
  hf_chronos_paradox_butterfly: { shape: 'deep_body', c1: '#ec4899', c2: '#38bdf8', fin: '#fbbf24', eye: '#ffffff', angelWings: true, glow: '#ec4899' },
  hf_genesis_aether_god: { shape: 'dragon', c1: '#fef08a', c2: '#ffffff', fin: '#38bdf8', eye: '#eab308', godCrown: true, angelWings: true, glow: '#ffffff' },
  hf_genesis_ouroboros: { shape: 'dragon', c1: '#312e81', c2: '#ec4899', fin: '#06b6d4', eye: '#fde047', glow: '#c084fc', godCrown: true, timeHalo: true },
  hf_chimera_beast: { shape: 'dragon', c1: '#059669', c2: '#ef4444', fin: '#a855f7', eye: '#fde047', horns: true, glow: '#10b981' },
  hf_salvage_treasure_shark: { shape: 'shark', c1: '#eab308', c2: '#fef08a', fin: '#b45309', eye: '#ffffff', crown: true, glow: '#fde047' },
  hf_boss_baby_leviathan: { shape: 'dragon', c1: '#0284c7', c2: '#a855f7', fin: '#38bdf8', eye: '#fde047', glow: '#38bdf8' },
  hf_siamese_twin_koi: { shape: 'deep_body', c1: '#f59e0b', c2: '#ffffff', fin: '#ef4444', eye: '#0f172a', crown: true, glow: '#fde047' },
  hf_god_angler_trophy: { shape: 'deep_body', c1: '#eab308', c2: '#ffffff', fin: '#f59e0b', eye: '#0f172a', godCrown: true, anglerLight: true, glow: '#fde047' },
};

// 돌연변이/미등록 ID용 스마트 SVG 스펙 추론기
function inferFishSpec(fishId = '') {
  const id = String(fishId).toLowerCase();
  if (id === 'mut_failed_slime') {
    return { shape: 'deep_body', c1: '#65a30d', c2: '#bef264', fin: '#4d7c0f', eye: '#1a2e05', pattern: 'spots', patColor: '#365314' };
  }

  let shape = 'streamline';
  if (id.includes('dragon') || id.includes('leviathan') || id.includes('hydra') || id.includes('chimaera') || id.includes('ouroboros')) shape = 'dragon';
  else if (id.includes('shark') || id.includes('megalodon') || id.includes('sturgeon') || id.includes('dunkle')) shape = 'shark';
  else if (id.includes('whale')) shape = 'whale';
  else if (id.includes('squid') || id.includes('octopus') || id.includes('kraken')) shape = 'cephalopod';
  else if (id.includes('crab') || id.includes('shrimp')) shape = 'crustacean';
  else if (id.includes('jelly')) shape = 'jellyfish';
  else if (id.includes('ray') || id.includes('manta')) shape = 'ray';
  else if (id.includes('eel') || id.includes('seahorse') || id.includes('snake')) shape = 'eel';
  else if (id.includes('flounder') || id.includes('turtle') || id.includes('nautilus')) shape = 'flat';
  else if (id.includes('carp') || id.includes('koi') || id.includes('bream') || id.includes('puffer') || id.includes('catfish') || id.includes('crucian')) shape = 'deep_body';

  let c1 = '#0284c7';
  let c2 = '#e0f2fe';
  let fin = '#38bdf8';
  let glow = null;

  if (id.includes('magma') || id.includes('inferno') || id.includes('flame') || id.includes('volcano') || id.includes('solar') || id.includes('phoenix')) {
    c1 = '#dc2626'; c2 = '#facc15'; fin = '#f97316'; glow = '#f97316';
  } else if (id.includes('frost') || id.includes('ice') || id.includes('crystal') || id.includes('diamond')) {
    c1 = '#06b6d4'; c2 = '#ffffff'; fin = '#bae6fd'; glow = '#a5f3fc';
  } else if (id.includes('gold') || id.includes('midas') || id.includes('orichalcum') || id.includes('seraph')) {
    c1 = '#d97706'; c2 = '#fef08a'; fin = '#f59e0b'; glow = '#fde047';
  } else if (id.includes('cyber') || id.includes('mecha') || id.includes('quantum') || id.includes('laser')) {
    c1 = '#0f172a'; c2 = '#22d3ee'; fin = '#ec4899'; glow = '#22d3ee';
  } else if (id.includes('shadow') || id.includes('blackhole') || id.includes('void') || id.includes('abyss') || id.includes('apocalypse')) {
    c1 = '#09090b'; c2 = '#6d28d9'; fin = '#a855f7'; glow = '#8b5cf6';
  } else if (id.includes('emerald') || id.includes('moss') || id.includes('toxic') || id.includes('eden')) {
    c1 = '#059669'; c2 = '#a7f3d0'; fin = '#34d399'; glow = '#10b981';
  } else if (id.includes('nebula') || id.includes('cosmic') || id.includes('aurora') || id.includes('prism') || id.includes('chrono')) {
    c1 = '#7c3aed'; c2 = '#f472b6'; fin = '#38bdf8'; glow = '#c084fc';
  } else if (id.includes('ruby')) {
    c1 = '#be123c'; c2 = '#fda4af'; fin = '#f43f5e'; glow = '#fb7185';
  } else if (id.includes('volt') || id.includes('thunder') || id.includes('plasma') || id.includes('storm')) {
    c1 = '#eab308'; c2 = '#38bdf8'; fin = '#fef08a'; glow = '#38bdf8';
  }

  return {
    shape,
    c1,
    c2,
    fin,
    eye: glow ? '#ffffff' : '#0f172a',
    glow,
    cyberVisor: id.includes('cyber') || id.includes('mecha'),
    phoenixWings: id.includes('phoenix'),
    angelWings: id.includes('angel') || id.includes('feather') || id.includes('seraph') || id.includes('pegasus'),
    timeHalo: id.includes('chrono') || id.includes('time') || id.includes('paradox'),
    gears: id.includes('clock'),
    crown: id.includes('god') || id.includes('king') || id.includes('leviathan') || id.includes('emperor'),
    whiskers: id.includes('catfish'),
    sword: id.includes('swordfish') || id.includes('marlin') || id.includes('barracuda'),
    anglerLight: id.includes('angler'),
    pattern: id.includes('prism') || id.includes('aurora') ? 'rainbow' : id.includes('cosmic') || id.includes('star') ? 'stars' : null,
    patColor: '#ffffff',
  };
}

let svgUidSeq = 0;

function renderBodyShape(spec, gId) {
  switch (spec.shape) {
    case 'deep_body':
      return `
        <polygon points="12,32 2,17 6,32 2,47" fill="${spec.fin}" />
        <path d="M22,18 Q32,6 42,14" fill="${spec.fin}" />
        <path d="M24,46 Q34,58 40,50" fill="${spec.fin}" />
        <path d="M12,32 Q20,11 44,14 Q60,20 62,32 Q60,44 44,50 Q20,53 12,32 Z" fill="url(#${gId})" />
        <path d="M20,20 Q38,14 54,23" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M46,24 Q42,32 46,40" stroke="${spec.fin}" stroke-width="2" fill="none" opacity="0.65" />
        <circle cx="53" cy="27" r="3.6" fill="#ffffff" />
        <circle cx="54" cy="27" r="2" fill="${spec.eye}" />
        <circle cx="54.7" cy="26.2" r="0.7" fill="#ffffff" />
        <ellipse cx="36" cy="36" rx="7" ry="4" fill="${spec.fin}" transform="rotate(-15 36 36)" opacity="0.85" />
      `;
    case 'flat':
      return `
        <polygon points="10,32 2,22 5,32 2,42" fill="${spec.fin}" />
        <ellipse cx="34" cy="32" rx="26" ry="18" fill="url(#${gId})" />
        <path d="M16,22 Q34,15 52,24" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M12,32 Q34,10 56,32" stroke="${spec.fin}" stroke-width="2.5" fill="none" opacity="0.7" />
        <circle cx="48" cy="25" r="3" fill="#ffffff" />
        <circle cx="49" cy="25" r="1.8" fill="${spec.eye}" />
        <circle cx="44" cy="23" r="2.8" fill="#ffffff" />
        <circle cx="45" cy="23" r="1.6" fill="${spec.eye}" />
      `;
    case 'eel':
      return `
        <path d="M4,32 Q14,20 28,34 Q42,48 58,32" stroke="url(#${gId})" stroke-width="9" stroke-linecap="round" fill="none" />
        <path d="M6,30 Q15,20 28,32 Q41,44 56,30" stroke="rgba(255,255,255,0.3)" stroke-width="2" stroke-linecap="round" fill="none" />
        <ellipse cx="58" cy="32" rx="5.5" ry="4.5" fill="${spec.c1}" />
        <circle cx="59" cy="30" r="1.8" fill="#ffffff" />
        <circle cx="59.4" cy="30" r="1.1" fill="${spec.eye}" />
      `;
    case 'shark':
      return `
        <polygon points="10,32 2,11 7,30 3,49" fill="${spec.fin}" />
        <polygon points="33,16 38,2 46,18" fill="${spec.fin}" />
        <polygon points="40,46 44,56 47,44" fill="${spec.fin}" />
        <path d="M8,32 Q20,15 48,18 L63,32 Q48,46 16,42 Z" fill="url(#${gId})" />
        <path d="M22,20 Q38,17 54,26" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-linecap="round" fill="none" />
        <line x1="41" y1="26" x2="41" y2="36" stroke="${spec.eye}" stroke-width="1.2" opacity="0.45" />
        <line x1="44" y1="27" x2="44" y2="35" stroke="${spec.eye}" stroke-width="1.2" opacity="0.45" />
        <circle cx="54" cy="27" r="2.2" fill="${spec.eye}" />
        <circle cx="54.6" cy="26.4" r="0.7" fill="#ffffff" />
      `;
    case 'whale':
      return `
        <path d="M12,32 Q6,14 2,10 Q6,30 12,32 Q6,34 2,54 Q6,50 12,32 Z" fill="${spec.fin}" />
        <path d="M12,32 Q24,11 48,14 Q62,18 62,34 Q62,48 44,50 Q24,48 12,32 Z" fill="url(#${gId})" />
        <path d="M20,20 Q40,14 55,22" stroke="rgba(255,255,255,0.4)" stroke-width="2.5" stroke-linecap="round" fill="none" />
        <path d="M40,46 Q54,44 60,36" stroke="${spec.fin}" stroke-width="2" fill="none" opacity="0.6" />
        <circle cx="52" cy="26" r="2.6" fill="#ffffff" />
        <circle cx="52.4" cy="26" r="1.6" fill="${spec.eye}" />
        <ellipse cx="34" cy="39" rx="10" ry="5" fill="${spec.fin}" transform="rotate(25 34 39)" />
      `;
    case 'cephalopod':
      return `
        <ellipse cx="44" cy="32" rx="16" ry="12" fill="url(#${gId})" />
        <polygon points="56,32 63,19 63,45" fill="${spec.fin}" />
        <path d="M35,23 Q46,20 55,26" stroke="rgba(255,255,255,0.4)" stroke-width="2" stroke-linecap="round" fill="none" />
        <circle cx="36" cy="28" r="3.6" fill="#ffffff" />
        <circle cx="35" cy="28" r="2" fill="${spec.eye}" />
        <path d="M28,25 Q16,20 6,23" stroke="${spec.fin}" stroke-width="3" stroke-linecap="round" fill="none" />
        <path d="M28,30 Q14,30 4,32" stroke="${spec.fin}" stroke-width="3.5" stroke-linecap="round" fill="none" />
        <path d="M28,35 Q16,40 6,41" stroke="${spec.fin}" stroke-width="3" stroke-linecap="round" fill="none" />
      `;
    case 'crustacean':
      return `
        <ellipse cx="32" cy="32" rx="16" ry="12" fill="url(#${gId})" />
        <path d="M22,24 Q32,20 42,24" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M42,24 Q54,13 59,22" stroke="${spec.fin}" stroke-width="4" stroke-linecap="round" fill="none" />
        <path d="M42,40 Q54,51 59,42" stroke="${spec.fin}" stroke-width="4" stroke-linecap="round" fill="none" />
        <line x1="24" y1="20" x2="16" y2="12" stroke="${spec.c1}" stroke-width="2.5" stroke-linecap="round" />
        <line x1="28" y1="20" x2="24" y2="10" stroke="${spec.c1}" stroke-width="2.5" stroke-linecap="round" />
        <line x1="24" y1="44" x2="16" y2="52" stroke="${spec.c1}" stroke-width="2.5" stroke-linecap="round" />
        <line x1="28" y1="44" x2="24" y2="54" stroke="${spec.c1}" stroke-width="2.5" stroke-linecap="round" />
        <circle cx="44" cy="29" r="2.2" fill="${spec.eye}" />
        <circle cx="44" cy="35" r="2.2" fill="${spec.eye}" />
      `;
    case 'jellyfish':
      return `
        <path d="M22,32 C22,12 58,12 58,32 C58,38 22,38 22,32 Z" fill="url(#${gId})" />
        <path d="M28,22 Q40,15 52,22" stroke="rgba(255,255,255,0.55)" stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M30,36 Q26,48 28,60" stroke="${spec.fin}" stroke-width="2" fill="none" opacity="0.85" />
        <path d="M38,36 Q36,52 38,62" stroke="${spec.fin}" stroke-width="2.5" fill="none" />
        <path d="M46,36 Q48,50 46,60" stroke="${spec.fin}" stroke-width="2" fill="none" opacity="0.85" />
        <circle cx="36" cy="26" r="2.5" fill="${spec.eye}" />
        <circle cx="44" cy="26" r="2.5" fill="${spec.eye}" />
      `;
    case 'ray':
      return `
        <polygon points="18,32 36,11 58,32 36,53" fill="url(#${gId})" />
        <path d="M28,24 L36,16 L48,27" stroke="rgba(255,255,255,0.4)" stroke-width="1.8" fill="none" />
        <line x1="18" y1="32" x2="2" y2="32" stroke="${spec.fin}" stroke-width="3" stroke-linecap="round" />
        <circle cx="48" cy="27" r="2.2" fill="${spec.eye}" />
        <circle cx="48" cy="37" r="2.2" fill="${spec.eye}" />
      `;
    case 'dragon':
      return `
        <path d="M4,32 Q16,14 32,32 Q48,50 58,26" stroke="url(#${gId})" stroke-width="11" stroke-linecap="round" fill="none" />
        <polygon points="20,18 24,8 28,18" fill="${spec.fin}" />
        <polygon points="34,26 38,16 42,26" fill="${spec.fin}" />
        <polygon points="46,34 50,24 54,34" fill="${spec.fin}" />
        <path d="M56,22 Q62,10 60,4" stroke="${spec.fin}" stroke-width="3" stroke-linecap="round" fill="none" />
        <circle cx="56" cy="24" r="3.2" fill="#ffffff" />
        <circle cx="57" cy="24" r="2" fill="${spec.eye}" />
      `;
    case 'streamline':
    default:
      return `
        <polygon points="10,32 2,16 6,32 2,48" fill="${spec.fin}" />
        <path d="M26,18 Q36,8 44,16" fill="${spec.fin}" />
        <path d="M26,46 Q36,56 42,48" fill="${spec.fin}" />
        <path d="M10,32 Q22,14 46,16 Q62,24 62,32 Q62,40 46,48 Q22,50 10,32 Z" fill="url(#${gId})" />
        <path d="M20,21 Q38,16 54,24" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-linecap="round" fill="none" />
        <path d="M46,22 Q40,32 46,42" stroke="${spec.fin}" stroke-width="2" fill="none" opacity="0.6" />
        <circle cx="53" cy="27" r="3.5" fill="#ffffff" />
        <circle cx="54" cy="27" r="2" fill="${spec.eye}" />
        <circle cx="54.7" cy="26.2" r="0.7" fill="#ffffff" />
        <ellipse cx="36" cy="35" rx="8" ry="4" fill="${spec.fin}" transform="rotate(-10 36 35)" opacity="0.85" />
      `;
  }
}

function renderPatterns(spec) {
  const col = spec.patColor || 'rgba(255,255,255,0.5)';
  switch (spec.pattern) {
    case 'stripes':
      return `<g stroke="${col}" stroke-width="2" opacity="0.45" stroke-linecap="round"><line x1="25" y1="22" x2="25" y2="42"/><line x1="32" y1="20" x2="32" y2="44"/><line x1="39" y1="21" x2="39" y2="43"/></g>`;
    case 'scales':
      return `<g stroke="${col}" stroke-width="1.2" fill="none" opacity="0.4"><path d="M26,28 Q30,32 26,36"/><path d="M32,26 Q36,30 32,34"/><path d="M32,34 Q36,38 32,42"/><path d="M38,28 Q42,32 38,36"/></g>`;
    case 'spots':
    case 'dots':
      return `<g fill="${col}" opacity="0.55"><circle cx="24" cy="28" r="2"/><circle cx="32" cy="25" r="2.2"/><circle cx="38" cy="34" r="1.8"/><circle cx="28" cy="37" r="2"/></g>`;
    case 'stars':
      return `<g fill="${col}" opacity="0.85"><circle cx="25" cy="26" r="1.4"/><circle cx="34" cy="22" r="1.8"/><circle cx="40" cy="33" r="1.3"/><circle cx="29" cy="38" r="1.5"/></g>`;
    case 'rainbow':
      return `<path d="M18,32 Q36,24 50,32" stroke="url(#grad_rainbow_pat)" stroke-width="3" fill="none" opacity="0.75" stroke-linecap="round" />`;
    case 'cracks':
      return `<path d="M22,26 L30,32 L26,38 M34,22 L40,30 L46,35" stroke="${col}" stroke-width="1.5" fill="none" opacity="0.85" />`;
    case 'armor':
      return `<path d="M22,24 L30,22 L38,24 L42,32 L38,40 L30,42 L22,40 Z" stroke="${col}" stroke-width="1.4" fill="none" opacity="0.5" />`;
    default:
      return '';
  }
}

function renderDecorations(spec) {
  let out = '';
  if (spec.cosmicAura || spec.timeHalo) {
    const auraCol = spec.timeHalo ? '#fbbf24' : '#38bdf8';
    out += `<ellipse cx="36" cy="32" rx="31" ry="20" stroke="${auraCol}" stroke-width="1.4" stroke-dasharray="4 3" fill="none" opacity="0.7" />`;
  }
  if (spec.angelWings || spec.phoenixWings) {
    const wCol = spec.phoenixWings ? '#fb923c' : '#f8fafc';
    out += `<path d="M36,24 Q24,4 12,12 Q24,20 34,26 Z" fill="${wCol}" opacity="0.9" />`;
  }
  if (spec.crown || spec.godCrown) {
    const cCol = spec.godCrown ? '#fef08a' : '#facc15';
    out += `<polygon points="48,14 51,6 55,11 59,6 62,14" fill="${cCol}" stroke="#b45309" stroke-width="0.9" />`;
  }
  if (spec.horns) {
    out += `<path d="M50,18 Q54,8 60,6" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round" fill="none" />`;
  }
  if (spec.whiskers || spec.dragonBeard) {
    const wCol = spec.dragonBeard ? '#38bdf8' : '#cbd5e1';
    out += `<path d="M58,36 Q66,42 70,38 M55,38 Q62,46 66,44" stroke="${wCol}" stroke-width="1.5" stroke-linecap="round" fill="none" />`;
  }
  if (spec.cyberVisor) {
    out += `<rect x="49" y="23" width="10" height="5" rx="2" fill="#22d3ee" opacity="0.9" />`;
  }
  if (spec.gears) {
    out += `<circle cx="32" cy="32" r="5" stroke="#fde047" stroke-width="1.8" stroke-dasharray="2 2" fill="none" />`;
  }
  if (spec.pearl) {
    out += `<circle cx="34" cy="32" r="4.5" fill="#ffffff" stroke="#fda4af" stroke-width="1" />`;
  }
  if (spec.sword) {
    out += `<line x1="61" y1="31" x2="73" y2="29" stroke="#e2e8f0" stroke-width="2.2" stroke-linecap="round" />`;
  }
  if (spec.anglerLight) {
    out += `<path d="M48,14 Q53,2 60,8" stroke="#38bdf8" stroke-width="1.5" fill="none" /><circle cx="60" cy="8" r="2.8" fill="#fef08a" />`;
  }
  return out;
}

// SVG 그래픽 렌더러 (isSilhouette=true 시 미발견 어종 신비 실루엣 모드)
export function getFishSvg(fishId, size = 64, isSilhouette = false) {
  const spec = FISH_SPECS[fishId] || inferFishSpec(fishId);
  svgUidSeq = (svgUidSeq + 1) % 1000000;
  const gId = `fg_${svgUidSeq}`;
  const filterId = `fl_${svgUidSeq}`;

  if (isSilhouette) {
    const silSpec = { ...spec, c1: '#0f172a', c2: '#1e293b', fin: '#090d16', eye: '#38bdf8' };
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 74 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="fish-vector-svg is-silhouette">
        <defs>
          <linearGradient id="${gId}" x1="0%" y1="0%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="#090d16" />
            <stop offset="100%" stop-color="#1e293b" />
          </linearGradient>
        </defs>
        <g opacity="0.9">
          ${renderBodyShape(silSpec, gId)}
        </g>
      </svg>
    `;
  }

  const rainbowDef = spec.pattern === 'rainbow'
    ? `<linearGradient id="grad_rainbow_pat" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#ef4444"/><stop offset="33%" stop-color="#facc15"/><stop offset="66%" stop-color="#22d3ee"/><stop offset="100%" stop-color="#a855f7"/></linearGradient>`
    : '';

  const glowFilter = spec.glow
    ? `<filter id="${filterId}" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="2.2" result="blur"/><feComposite in="SourceGraphic" in2="blur" operator="over"/></filter>`
    : '';

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 74 64" fill="none" xmlns="http://www.w3.org/2000/svg" class="fish-vector-svg">
      <defs>
        <linearGradient id="${gId}" x1="0%" y1="0%" x2="100%" y2="60%">
          <stop offset="0%" stop-color="${spec.c1}" />
          <stop offset="100%" stop-color="${spec.c2}" />
        </linearGradient>
        ${rainbowDef}
        ${glowFilter}
      </defs>
      <g ${spec.glow ? `filter="url(#${filterId})"` : ''}>
        ${renderBodyShape(spec, gId)}
        ${renderPatterns(spec)}
        ${renderDecorations(spec)}
      </g>
    </svg>
  `;
}

// ⛵ 8단계 선박 전용 고디테일 SVG 벡터 생성기 (갑판 위 낚시꾼 포함)
export function getBoatSvg(boatId = 'wood_raft') {
  const angler = `
    <g class="boat-angler">
      <rect x="64" y="25" width="9" height="13" rx="3" fill="#0f172a"/>
      <circle cx="68.5" cy="21" r="4.5" fill="#fde68a"/>
      <path d="M62,19 Q68.5,13 76,19 Z" fill="#f97316"/>
      <line x1="62" y1="19" x2="77" y2="19" stroke="#ea580c" stroke-width="1.5" stroke-linecap="round"/>
      <path d="M72,29 L82,25" stroke="#fde68a" stroke-width="2.5" stroke-linecap="round"/>
    </g>
  `;

  switch (boatId) {
    case 'quantum_mothership':
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="b_qm" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="50%" stop-color="#06b6d4"/><stop offset="100%" stop-color="#ec4899"/></linearGradient></defs>
        <ellipse cx="60" cy="54" rx="46" ry="7" fill="rgba(6,182,212,0.35)"/>
        ${angler}
        <path d="M12,44 L34,28 L88,28 L112,42 L94,50 L26,50 Z" fill="url(#b_qm)" stroke="#e0f2fe" stroke-width="1.5"/>
        <ellipse cx="62" cy="28" rx="22" ry="9" fill="#0f172a" stroke="#22d3ee" stroke-width="1.5" opacity="0.75"/>
        <circle cx="48" cy="40" r="2.5" fill="#fde047"/><circle cx="62" cy="40" r="2.5" fill="#22d3ee"/><circle cx="76" cy="40" r="2.5" fill="#ec4899"/>
      </svg>`;
    case 'dimension_ark':
    case 'hyperion_mothership':
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        ${angler}
        <path d="M10,44 L32,30 L92,30 L114,40 L94,50 L24,50 Z" fill="#1e293b" stroke="#38bdf8" stroke-width="1.5"/>
        <path d="M40,30 L52,18 L76,18 L84,30 Z" fill="#0284c7" stroke="#bae6fd" stroke-width="1.2" opacity="0.85"/>
        <rect x="18" y="38" width="12" height="5" rx="2" fill="#f97316"/>
        <line x1="36" y1="40" x2="98" y2="40" stroke="#38bdf8" stroke-width="2" stroke-dasharray="6 3"/>
      </svg>`;
    case 'hover_craft':
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        ${angler}
        <ellipse cx="60" cy="48" rx="44" ry="8" fill="#0f172a" stroke="#22d3ee" stroke-width="2"/>
        <path d="M24,42 Q60,22 96,42 Z" fill="#334155" stroke="#94a3b8" stroke-width="1.5" opacity="0.85"/>
        <ellipse cx="60" cy="31" rx="16" ry="7" fill="#38bdf8" opacity="0.75"/>
      </svg>`;
    case 'luxury_yacht':
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(14, 3)">${angler}</g>
        <path d="M12,42 L106,42 L94,54 L22,54 Z" fill="#f8fafc" stroke="#eab308" stroke-width="1.8"/>
        <path d="M28,42 L38,26 L78,26 L86,42 Z" fill="#e2e8f0"/>
        <rect x="44" y="30" width="28" height="6" rx="2" fill="#0284c7"/>
        <line x1="20" y1="47" x2="96" y2="47" stroke="#eab308" stroke-width="2"/>
      </svg>`;
    case 'speed_boat':
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(-14, 4)">${angler}</g>
        <path d="M16,42 L104,38 L92,52 L22,52 Z" fill="#dc2626" stroke="#f8fafc" stroke-width="1.5"/>
        <polygon points="48,40 62,28 74,40" fill="#bae6fd" stroke="#0f172a" stroke-width="1.2"/>
        <rect x="14" y="38" width="8" height="10" rx="2" fill="#1e293b"/>
      </svg>`;
    case 'fishing_boat':
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(8, 4)">${angler}</g>
        <path d="M18,42 L98,42 L88,54 L26,54 Z" fill="#0284c7" stroke="#f8fafc" stroke-width="1.5"/>
        <rect x="38" y="28" width="24" height="14" rx="2" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>
        <rect x="44" y="31" width="12" height="6" fill="#38bdf8"/>
      </svg>`;
    case 'wood_raft':
    default:
      return `<svg viewBox="0 0 120 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <g transform="translate(-8, 6)">${angler}</g>
        <rect x="18" y="42" width="76" height="7" rx="3.5" fill="#92400e" stroke="#451a03" stroke-width="1.2"/>
        <rect x="24" y="47" width="66" height="6" rx="3" fill="#b45309" stroke="#451a03" stroke-width="1.2"/>
        <line x1="36" y1="40" x2="36" y2="54" stroke="#78350f" stroke-width="3"/>
        <line x1="76" y1="40" x2="76" y2="54" stroke="#78350f" stroke-width="3"/>
      </svg>`;
  }
}

// 🎣 낚싯대 등급별 외형 색상 & 오라 티어 반환
export function getRodVisualStyle(rodId = 'bamboo') {
  const styles = {
    bamboo: { tier: 'common', c1: '#713f12', c2: '#a16207', tip: '#84cc16' },
    carbon: { tier: 'common', c1: '#0f172a', c2: '#475569', tip: '#e2e8f0' },
    pro: { tier: 'rare', c1: '#0369a1', c2: '#38bdf8', tip: '#7dd3fc' },
    legend: { tier: 'rare', c1: '#b45309', c2: '#fbbf24', tip: '#fef08a' },
    titanium: { tier: 'epic', c1: '#1e3a8a', c2: '#22d3ee', tip: '#67e8f9' },
    dragon: { tier: 'epic', c1: '#991b1b', c2: '#f59e0b', tip: '#fde047' },
    cosmic: { tier: 'epic', c1: '#4c1d95', c2: '#c084fc', tip: '#22d3ee' },
    magma: { tier: 'legendary', c1: '#7f1d1d', c2: '#f97316', tip: '#fef08a' },
    timewarp_rod: { tier: 'legendary', c1: '#581c87', c2: '#ec4899', tip: '#38bdf8' },
    celestial_god: { tier: 'legendary', c1: '#b45309', c2: '#fef08a', tip: '#ffffff' },
    rift_quantum: { tier: 'mythic', c1: '#312e81', c2: '#22d3ee', tip: '#ec4899' },
    dark_matter_rod: { tier: 'mythic', c1: '#020617', c2: '#7c3aed', tip: '#f59e0b' },
    atlantis_ancient_rod: { tier: 'mythic', c1: '#0f766e', c2: '#fde047', tip: '#2dd4bf' },
    chronos_rewind_rod: { tier: 'mythic', c1: '#701a75', c2: '#fbbf24', tip: '#22d3ee' },
    genesis_infinity_rod: { tier: 'mythic', c1: '#38bdf8', c2: '#fef08a', tip: '#ffffff' },
    cyber_singularity_rod: { tier: 'mythic', c1: '#090d16', c2: '#ec4899', tip: '#22d3ee' },
    yggdrasil_blessing_rod: { tier: 'mythic', c1: '#065f46', c2: '#a7f3d0', tip: '#fde047' },
    ouroboros_genesis_rod: { tier: 'mythic', c1: '#09090b', c2: '#f59e0b', tip: '#a855f7' },
  };
  return styles[rodId] || styles.bamboo;
}
