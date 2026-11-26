export type WeaponId =
  | 'carbine'
  | 'shotgun'
  | 'marksman'
  | 'pistol'
  | 'sawedoff'
  | 'plasma'
  | 'minigun';

export type BlockMaterialType = 'brick' | 'wood' | 'concrete' | 'barrel' | 'reinforced_steel';

export type BiomeId = 'dust' | 'frozen' | 'reactor' | 'magma' | 'jungle' | 'cyber';

export type GuardKind = 'sentry' | 'frost' | 'drone' | 'barrier';

export type RankTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND' | 'ACE';

export interface WeaponSpec {
  id: WeaponId;
  name: string;
  shortName: string;
  slot: number;
  auto: boolean;
  rpm: number;
  magSize: number;
  reserveMax: number;
  reloadTime: number;
  tacticalReloadTime: number;
  shellByShell: boolean;
  pellets: number;
  damage: number;
  headshotMult: number;
  blockDamage: number;
  hipSpread: number;
  adsSpread: number;
  moveSpreadBonus: number;
  crouchSpreadMult: number;
  recoilPitch: number;
  recoilYaw: number;
  recoilRecovery: number;
  adsFov: number;
  range: number;
  penetration: number;
  tracerColor: number;
  unlockCost: number;
  description: string;
  burstCount?: number;
}

export const WEAPONS: Record<WeaponId, WeaponSpec> = {
  carbine: {
    id: 'carbine',
    name: 'MK-47 CARBINE',
    shortName: 'MK-47',
    slot: 1,
    auto: true,
    rpm: 640,
    magSize: 32,
    reserveMax: 192,
    reloadTime: 2.15,
    tacticalReloadTime: 1.7,
    shellByShell: false,
    pellets: 1,
    damage: 26,
    headshotMult: 2.25,
    blockDamage: 24,
    hipSpread: 0.022,
    adsSpread: 0.004,
    moveSpreadBonus: 0.015,
    crouchSpreadMult: 0.62,
    recoilPitch: 0.017,
    recoilYaw: 0.007,
    recoilRecovery: 10.5,
    adsFov: 56,
    range: 360,
    penetration: 0.45,
    tracerColor: 0xffd166,
    unlockCost: 0,
    description: 'Balanced full-auto tactical carbine. Reliable at every range.',
  },
  shotgun: {
    id: 'shotgun',
    name: 'M870 BREACHER',
    shortName: 'M870',
    slot: 2,
    auto: false,
    rpm: 84,
    magSize: 8,
    reserveMax: 48,
    reloadTime: 0.46,
    tacticalReloadTime: 0.46,
    shellByShell: true,
    pellets: 8,
    damage: 17,
    headshotMult: 1.75,
    blockDamage: 18,
    hipSpread: 0.068,
    adsSpread: 0.04,
    moveSpreadBonus: 0.014,
    crouchSpreadMult: 0.78,
    recoilPitch: 0.062,
    recoilYaw: 0.016,
    recoilRecovery: 7.8,
    adsFov: 64,
    range: 46,
    penetration: 0.25,
    tracerColor: 0xff9f43,
    unlockCost: 0,
    description: 'Pump-action 12-gauge breacher with shell-by-shell reload.',
  },
  marksman: {
    id: 'marksman',
    name: 'K98 MARKSMAN',
    shortName: 'K98',
    slot: 3,
    auto: false,
    rpm: 62,
    magSize: 6,
    reserveMax: 42,
    reloadTime: 2.35,
    tacticalReloadTime: 1.9,
    shellByShell: false,
    pellets: 1,
    damage: 88,
    headshotMult: 2.4,
    blockDamage: 72,
    hipSpread: 0.048,
    adsSpread: 0.0008,
    moveSpreadBonus: 0.028,
    crouchSpreadMult: 0.55,
    recoilPitch: 0.072,
    recoilYaw: 0.01,
    recoilRecovery: 7.0,
    adsFov: 18,
    range: 720,
    penetration: 0.9,
    tracerColor: 0xfff3b0,
    unlockCost: 0,
    description: 'High-caliber scoped rifle built to shatter Boss weakpoints.',
  },
  pistol: {
    id: 'pistol',
    name: 'P22 SIDEARM',
    shortName: 'P22',
    slot: 4,
    auto: false,
    rpm: 440,
    magSize: 15,
    reserveMax: 90,
    reloadTime: 1.35,
    tacticalReloadTime: 1.05,
    shellByShell: false,
    pellets: 1,
    damage: 28,
    headshotMult: 2.25,
    blockDamage: 20,
    hipSpread: 0.016,
    adsSpread: 0.0045,
    moveSpreadBonus: 0.008,
    crouchSpreadMult: 0.7,
    recoilPitch: 0.02,
    recoilYaw: 0.006,
    recoilRecovery: 13.5,
    adsFov: 64,
    range: 210,
    penetration: 0.25,
    tracerColor: 0xffdf85,
    unlockCost: 0,
    description: 'Crisp semi-auto backup pistol. Usable during Co-Op Last Stand.',
  },
  sawedoff: {
    id: 'sawedoff',
    name: 'DB-12 SAWED-OFF',
    shortName: 'DB-12',
    slot: 2,
    auto: false,
    rpm: 210,
    magSize: 2,
    reserveMax: 44,
    reloadTime: 1.25,
    tacticalReloadTime: 1.15,
    shellByShell: false,
    pellets: 12,
    damage: 21,
    headshotMult: 1.85,
    blockDamage: 26,
    hipSpread: 0.095,
    adsSpread: 0.062,
    moveSpreadBonus: 0.012,
    crouchSpreadMult: 0.85,
    recoilPitch: 0.088,
    recoilYaw: 0.022,
    recoilRecovery: 9.0,
    adsFov: 66,
    range: 34,
    penetration: 0.35,
    tracerColor: 0xff7b2e,
    unlockCost: 120,
    description: 'Twin-barrel close-quarters shredder. Massive voxel dismemberment.',
  },
  plasma: {
    id: 'plasma',
    name: 'XR-9 PULSE RIFLE',
    shortName: 'XR-9',
    slot: 1,
    auto: true,
    rpm: 490,
    magSize: 36,
    reserveMax: 216,
    reloadTime: 1.85,
    tacticalReloadTime: 1.45,
    shellByShell: false,
    pellets: 1,
    damage: 34,
    headshotMult: 2.35,
    blockDamage: 32,
    hipSpread: 0.014,
    adsSpread: 0.0022,
    moveSpreadBonus: 0.009,
    crouchSpreadMult: 0.65,
    recoilPitch: 0.013,
    recoilYaw: 0.004,
    recoilRecovery: 13.0,
    adsFov: 52,
    range: 460,
    penetration: 0.8,
    tracerColor: 0x38bdf8,
    unlockCost: 180,
    description: 'High-velocity cyan plasma carbine with piercing energy bolts.',
  },
  minigun: {
    id: 'minigun',
    name: 'M-600 VULCAN',
    shortName: 'VULCAN',
    slot: 3,
    auto: true,
    rpm: 960,
    magSize: 100,
    reserveMax: 400,
    reloadTime: 3.0,
    tacticalReloadTime: 2.5,
    shellByShell: false,
    pellets: 1,
    damage: 21,
    headshotMult: 1.9,
    blockDamage: 20,
    hipSpread: 0.038,
    adsSpread: 0.02,
    moveSpreadBonus: 0.018,
    crouchSpreadMult: 0.68,
    recoilPitch: 0.013,
    recoilYaw: 0.011,
    recoilRecovery: 12.0,
    adsFov: 60,
    range: 170,
    penetration: 0.55,
    tracerColor: 0xfbbf24,
    unlockCost: 260,
    description: '6-barrel rotary bullet hose with a 100-round drum for mowing swarms.',
  },
};

export const ALL_WEAPON_IDS: WeaponId[] = [
  'carbine',
  'shotgun',
  'marksman',
  'pistol',
  'sawedoff',
  'plasma',
  'minigun',
];

export const DEFAULT_LOADOUT: WeaponId[] = ['carbine', 'shotgun', 'marksman', 'pistol'];
export const WEAPON_ORDER: WeaponId[] = DEFAULT_LOADOUT;

// --- PIXEL-ART WEAPON SKINS (ARMORY CUSTOMIZATION) ---
export type WeaponSkinId =
  | 'standard'
  | 'crimson_slayer'
  | 'hazard_stripe'
  | 'arctic_digital'
  | 'toxic_bio'
  | 'cyber_neon'
  | 'magma_forge'
  | 'gilded_ace';

export interface WeaponSkinDef {
  id: WeaponSkinId;
  name: string;
  tagline: string;
  cost: number;
  primary: string;
  secondary: string;
  accent: string;
  emissive?: string;
  emissiveIntensity?: number;
  metalness: number;
  roughness: number;
}

export const WEAPON_SKINS: Record<WeaponSkinId, WeaponSkinDef> = {
  standard: {
    id: 'standard',
    name: 'FACTORY ISSUE',
    tagline: 'Matte tactical gunmetal & polymer stock.',
    cost: 0,
    primary: '#303742',
    secondary: '#1D232C',
    accent: '#94A3B8',
    metalness: 0.78,
    roughness: 0.36,
  },
  crimson_slayer: {
    id: 'crimson_slayer',
    name: 'CRIMSON SLAYER',
    tagline: 'Obsidian chassis drenched in arterial pixel stripes.',
    cost: 60,
    primary: '#1E151B',
    secondary: '#7F1D1D',
    accent: '#EF4444',
    emissive: '#7F1D1D',
    emissiveIntensity: 0.25,
    metalness: 0.62,
    roughness: 0.3,
  },
  hazard_stripe: {
    id: 'hazard_stripe',
    name: 'HAZARD INDUSTRIAL',
    tagline: 'Heavy foundry steel with diagonal yellow caution bands.',
    cost: 85,
    primary: '#23262E',
    secondary: '#F59E0B',
    accent: '#FACC15',
    metalness: 0.72,
    roughness: 0.38,
  },
  arctic_digital: {
    id: 'arctic_digital',
    name: 'ARCTIC DIGI-CAMO',
    tagline: 'Glacial white, slate & frost-cyan pixel camouflage.',
    cost: 95,
    primary: '#DCE8F2',
    secondary: '#64748B',
    accent: '#38BDF8',
    metalness: 0.35,
    roughness: 0.56,
  },
  toxic_bio: {
    id: 'toxic_bio',
    name: 'BIO-HAZARD VENOM',
    tagline: 'Radioactive lime circuit hexes over dark carbon.',
    cost: 120,
    primary: '#161D17',
    secondary: '#4D7C0F',
    accent: '#84CC16',
    emissive: '#65A30D',
    emissiveIntensity: 0.35,
    metalness: 0.52,
    roughness: 0.36,
  },
  cyber_neon: {
    id: 'cyber_neon',
    name: 'CYBER SYNTH',
    tagline: 'Retro-arcade indigo chassis with cyan & magenta scan-grid.',
    cost: 150,
    primary: '#1E1538',
    secondary: '#EC4899',
    accent: '#38BDF8',
    emissive: '#7E22CE',
    emissiveIntensity: 0.42,
    metalness: 0.68,
    roughness: 0.28,
  },
  magma_forge: {
    id: 'magma_forge',
    name: 'MAGMA CORE',
    tagline: 'Scorched volcanic basalt veined with molten lava.',
    cost: 175,
    primary: '#1C1616',
    secondary: '#C2410C',
    accent: '#FACC15',
    emissive: '#EA580C',
    emissiveIntensity: 0.55,
    metalness: 0.45,
    roughness: 0.48,
  },
  gilded_ace: {
    id: 'gilded_ace',
    name: 'GILDED ROYAL',
    tagline: 'Engraved 24-karat brushed gold plate & obsidian trim.',
    cost: 240,
    primary: '#EAB308',
    secondary: '#854D0E',
    accent: '#FEF08A',
    emissive: '#A16207',
    emissiveIntensity: 0.22,
    metalness: 0.94,
    roughness: 0.2,
  },
};

export const WEAPON_SKIN_IDS: WeaponSkinId[] = [
  'standard',
  'crimson_slayer',
  'hazard_stripe',
  'arctic_digital',
  'toxic_bio',
  'cyber_neon',
  'magma_forge',
  'gilded_ace',
];

// --- BIOMES / MAPS ---
export interface BiomeDef {
  id: BiomeId;
  name: string;
  subtitle: string;
  accent: string;
  frictionMult: number;
  hasJumpPads: boolean;
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  fogColor: string;
}

export const BIOMES: Record<BiomeId, BiomeDef> = {
  dust: {
    id: 'dust',
    name: 'DUST CITADEL',
    subtitle: 'Sunlit sandstone fortress · Classic balanced sightlines',
    accent: '#F59E0B',
    frictionMult: 1.0,
    hasJumpPads: false,
    skyTop: '#1B2A4A',
    skyMid: '#8C5F52',
    skyHorizon: '#D98E54',
    fogColor: '#A97553',
  },
  frozen: {
    id: 'frozen',
    name: 'FROZEN OUTPOST',
    subtitle: 'Glacial research fort · Slicker slides & crisp blizzard visibility',
    accent: '#38BDF8',
    frictionMult: 0.58,
    hasJumpPads: false,
    skyTop: '#10243C',
    skyMid: '#3C6282',
    skyHorizon: '#9CC4DC',
    fogColor: '#698DA6',
  },
  reactor: {
    id: 'reactor',
    name: 'NEON REACTOR',
    subtitle: 'Obsidian industrial core · 4 Launch Jump Pads to high catwalks',
    accent: '#A855F7',
    frictionMult: 1.0,
    hasJumpPads: true,
    skyTop: '#140E24',
    skyMid: '#2D1D48',
    skyHorizon: '#7C3AED',
    fogColor: '#311E4D',
  },
  magma: {
    id: 'magma',
    name: 'VOLCANIC CALDERA',
    subtitle: 'Scorched basalt stronghold · Rising embers, lava vents & extra barrels',
    accent: '#EF4444',
    frictionMult: 1.0,
    hasJumpPads: true,
    skyTop: '#1A0808',
    skyMid: '#4A1410',
    skyHorizon: '#D9480F',
    fogColor: '#5C1F14',
  },
  jungle: {
    id: 'jungle',
    name: 'BIO-OVERGROWTH',
    subtitle: 'Moss-covered quarantine ruins · Emerald mist & sniper canopy ledges',
    accent: '#22C55E',
    frictionMult: 0.92,
    hasJumpPads: false,
    skyTop: '#0B1F16',
    skyMid: '#1C4430',
    skyHorizon: '#4D8A62',
    fogColor: '#284C37',
  },
  cyber: {
    id: 'cyber',
    name: 'MIDNIGHT BLACKSITE',
    subtitle: 'Rain-slicked covert missile base · Slick wet slides & neon sniper towers',
    accent: '#06B6D4',
    frictionMult: 0.76,
    hasJumpPads: true,
    skyTop: '#060B16',
    skyMid: '#0F223A',
    skyHorizon: '#0E7490',
    fogColor: '#0F2538',
  },
};

export const BIOME_LIST: BiomeId[] = ['dust', 'frozen', 'reactor', 'magma', 'jungle', 'cyber'];

// --- DAILY CHALLENGE SYSTEM ---
export type DailyModifierId = 'barrel_frenzy' | 'low_gravity' | 'shotgun_blitz' | 'hyper_swarm';

export interface DailyChallengeDef {
  dateKey: string;
  title: string;
  subtitle: string;
  biome: BiomeId;
  modifier: DailyModifierId;
  creditMult: number;
  gravityMult: number;
  monsterSpeedMult: number;
  shotgunDmgMult: number;
  extraBarrels: boolean;
}

const DAILY_ROTATION: Omit<DailyChallengeDef, 'dateKey'>[] = [
  {
    title: 'HYPER SWARM BLITZ',
    subtitle: 'Faster Stalkers · Extra Explosive Barrels · 2x Iron Credits',
    biome: 'dust',
    modifier: 'hyper_swarm',
    creditMult: 2.0,
    gravityMult: 1.0,
    monsterSpeedMult: 1.2,
    shotgunDmgMult: 1.0,
    extraBarrels: true,
  },
  {
    title: 'ZERO-G REACTOR SIEGE',
    subtitle: 'Low Gravity Moon Jumps · Jump Pads Active · 2x Iron Credits',
    biome: 'reactor',
    modifier: 'low_gravity',
    creditMult: 2.0,
    gravityMult: 0.56,
    monsterSpeedMult: 1.08,
    shotgunDmgMult: 1.0,
    extraBarrels: false,
  },
  {
    title: 'GLACIAL SHOTGUN FRENZY',
    subtitle: '+65% Shotgun Pellet Damage · Frozen Outpost · 2x Iron Credits',
    biome: 'frozen',
    modifier: 'shotgun_blitz',
    creditMult: 2.0,
    gravityMult: 1.0,
    monsterSpeedMult: 1.12,
    shotgunDmgMult: 1.65,
    extraBarrels: true,
  },
  {
    title: 'POWDER KEG CITADEL',
    subtitle: 'Volatile Barrels Everywhere · +15% Monster Speed · 2x Credits',
    biome: 'dust',
    modifier: 'barrel_frenzy',
    creditMult: 2.0,
    gravityMult: 0.92,
    monsterSpeedMult: 1.15,
    shotgunDmgMult: 1.15,
    extraBarrels: true,
  },
];

export function getDailyChallenge(date = new Date()): DailyChallengeDef {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  const dayNum = Math.floor(Date.UTC(y, date.getUTCMonth(), date.getUTCDate()) / 86400000);
  const pick = DAILY_ROTATION[Math.abs(dayNum) % DAILY_ROTATION.length];
  return { dateKey, ...pick };
}

// --- PERMANENT CAREER SKILL TREE (IRON CREDITS) ---
export type PermanentSkillId =
  | 'combat_boots'
  | 'field_engineer'
  | 'tactical_reroll'
  | 'reinforced_plating'
  | 'deadeye_optics'
  | 'munition_mastery';

export interface PermanentSkillDef {
  id: PermanentSkillId;
  name: string;
  shortTag: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costStep: number;
  accent: string;
}

export const PERMANENT_SKILLS: Record<PermanentSkillId, PermanentSkillDef> = {
  combat_boots: {
    id: 'combat_boots',
    name: 'Combat Stride',
    shortTag: '+6% SPEED / LV',
    description: 'Permanent +6% base movement & sprint speed on every survival run.',
    maxLevel: 3,
    baseCost: 70,
    costStep: 55,
    accent: '#58B368',
  },
  field_engineer: {
    id: 'field_engineer',
    name: 'Field Engineer',
    shortTag: '+1 SENTRY & +45 SCRAP',
    description: 'Start every run with +45 Scrap and +1 free Auto-Sentry Guard charge (Lv 1+).',
    maxLevel: 3,
    baseCost: 90,
    costStep: 75,
    accent: '#38BDF8',
  },
  tactical_reroll: {
    id: 'tactical_reroll',
    name: 'Supply Reroll',
    shortTag: '+1 DRAFT REROLL / LV',
    description: 'Grants +1 Reroll token per run to refresh between-wave upgrade drafts.',
    maxLevel: 3,
    baseCost: 65,
    costStep: 50,
    accent: '#F59E0B',
  },
  reinforced_plating: {
    id: 'reinforced_plating',
    name: 'Titan Plating',
    shortTag: '+15 HP & +12 SHIELD',
    description: 'Start every run with permanent +15 Max HP and +12 regenerating Aegis Shield.',
    maxLevel: 3,
    baseCost: 85,
    costStep: 65,
    accent: '#A855F7',
  },
  deadeye_optics: {
    id: 'deadeye_optics',
    name: 'Deadeye Training',
    shortTag: '+10% CRIT & HEADSHOT / LV',
    description: 'Permanent +10% headshot & boss weakpoint damage on every single weapon.',
    maxLevel: 3,
    baseCost: 95,
    costStep: 80,
    accent: '#EF4444',
  },
  munition_mastery: {
    id: 'munition_mastery',
    name: 'Munition Mastery',
    shortTag: '+15% AMMO & +1 FRAG (LV2)',
    description: 'Permanent +15% magazine & reserve capacity per level, plus +1 starting Frag at Lv 2+.',
    maxLevel: 3,
    baseCost: 80,
    costStep: 65,
    accent: '#F97316',
  },
};

export const PERMANENT_SKILL_IDS: PermanentSkillId[] = [
  'combat_boots',
  'field_engineer',
  'tactical_reroll',
  'reinforced_plating',
  'deadeye_optics',
  'munition_mastery',
];

export type PermanentSkillLevels = Partial<Record<PermanentSkillId, number>>;

// --- TACTICAL PERKS LOADOUT SYSTEM (ONE ACTIVE PASSIVE PERK PERSISTING ACROSS WAVES) ---
export type TacticalPerkId =
  | 'scavenger'
  | 'adrenaline'
  | 'fortified'
  | 'scrap_magnet'
  | 'overclock_core';

export interface TacticalPerkDef {
  id: TacticalPerkId;
  name: string;
  shortTag: string;
  statSummary: string;
  description: string;
  cost: number;
  accent: string;
}

export const TACTICAL_PERKS: Record<TacticalPerkId, TacticalPerkDef> = {
  scavenger: {
    id: 'scavenger',
    name: 'Scavenger',
    shortTag: '+AMMO DROPS & RESUPPLY',
    statSummary: '+22% Ammo Drops · +50% Crate Reserve · +25% Wave Ammo',
    description:
      'Stalker kills drop bonus ammo crates, ammo pickups grant 3 full mags instead of 2, and every new wave restores 25% reserve ammo across your entire loadout.',
    cost: 0,
    accent: '#F59E0B',
  },
  adrenaline: {
    id: 'adrenaline',
    name: 'Adrenaline',
    shortTag: '+22% SPRINT & RELOAD',
    statSummary: '+22% Sprint · -18% Reload Time · 2.5s Kill Surge',
    description:
      'Boosts sprint speed by 22%, trims reload and slide cooldowns by 18%, and triggers a 2.5s speed surge after every Stalker elimination.',
    cost: 0,
    accent: '#58B368',
  },
  fortified: {
    id: 'fortified',
    name: 'Fortified',
    shortTag: '+35 AEGIS SHIELD',
    statSummary: '+35 Max Shield · 40% Faster Recharge',
    description:
      'Deploys with +35 permanent Aegis Shield capacity every run and wave, and cuts shield recharge delay & recovery time by 40%.',
    cost: 75,
    accent: '#38BDF8',
  },
  scrap_magnet: {
    id: 'scrap_magnet',
    name: 'Salvager',
    shortTag: '2x MAGNET & +30% SCRAP',
    statSummary: '10.5m Magnet Pull · +30% Scrap & Beacon Yield',
    description:
      'Doubles magnetic Scrap Shard pickup range to 10.5m and increases Scrap earned from shards and Supply Beacons by 30% for rapid fortifications & guards.',
    cost: 90,
    accent: '#FBBF24',
  },
  overclock_core: {
    id: 'overclock_core',
    name: 'Overdrive Core',
    shortTag: '+35% ULTIMATE & +1 FRAG',
    statSummary: '+35% Overdrive Charge · +1 Frag Capacity & Refill',
    description:
      'Accelerates Overdrive Ultimate charge on kills by 35% and adds +1 Frag Grenade capacity with an extra frag refilled every wave.',
    cost: 110,
    accent: '#A855F7',
  },
};

export const TACTICAL_PERK_IDS: TacticalPerkId[] = [
  'scavenger',
  'adrenaline',
  'fortified',
  'scrap_magnet',
  'overclock_core',
];

export const DEFAULT_UNLOCKED_PERKS: TacticalPerkId[] = ['scavenger', 'adrenaline'];
export const DEFAULT_TACTICAL_PERK: TacticalPerkId = 'scavenger';

// --- SINGLE EVOLVING MONSTER SPECIES ("THE STALKER") ---
export interface MonsterEvolutionStage {
  tier: number;
  name: string;
  subtitle: string;
  scale: number;
  baseHp: number;
  speed: number;
  meleeDamage: number;
  canBreachCover: boolean;
  canSpitPlasma: boolean;
  volatileBurst: boolean;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
}

export const MONSTER_EVOLUTIONS: MonsterEvolutionStage[] = [
  {
    tier: 1,
    name: 'FERAL STALKER',
    subtitle: 'Gaunt flayed pack nightmare · Exposed bloody ribs, unhinging maw & razor bone talons',
    scale: 1.05,
    baseHp: 68,
    speed: 4.8,
    meleeDamage: 14,
    canBreachCover: false,
    canSpitPlasma: false,
    volatileBurst: false,
    bodyColor: '#2B1920',
    accentColor: '#C81E1E',
    eyeColor: '#FF2A2A',
  },
  {
    tier: 2,
    name: 'RAZOR MANTIS',
    subtitle: 'Venomous armored carapace · Serrated dorsal fin-crest & giant curved mantis scythes',
    scale: 1.18,
    baseHp: 112,
    speed: 5.4,
    meleeDamage: 19,
    canBreachCover: false,
    canSpitPlasma: false,
    volatileBurst: false,
    bodyColor: '#162721',
    accentColor: '#10B981',
    eyeColor: '#FACC15',
  },
  {
    tier: 3,
    name: 'HORNED BREACHER',
    subtitle: 'Swept demon ram-horns, spiked siege gauntlets & bone tail · Smashes cover & Boss spawns',
    scale: 1.3,
    baseHp: 170,
    speed: 5.65,
    meleeDamage: 24,
    canBreachCover: true,
    canSpitPlasma: false,
    volatileBurst: false,
    bodyColor: '#2A1613',
    accentColor: '#EA580C',
    eyeColor: '#FDE047',
  },
  {
    tier: 4,
    name: 'BLIGHT WEAVER',
    subtitle: 'Four-armed necrotic horror · 6 tentacles, quad mandibles & explosive radioactive sacs',
    scale: 1.4,
    baseHp: 238,
    speed: 5.95,
    meleeDamage: 29,
    canBreachCover: true,
    canSpitPlasma: true,
    volatileBurst: true,
    bodyColor: '#1B1030',
    accentColor: '#C026D3',
    eyeColor: '#22D3EE',
  },
  {
    tier: 5,
    name: 'APEX DREADLORD',
    subtitle: 'Winged Blood-Moon overlord · Skeletal bat-wings, bone halo crown, 4 scythe arms & slams',
    scale: 1.54,
    baseHp: 335,
    speed: 6.3,
    meleeDamage: 35,
    canBreachCover: true,
    canSpitPlasma: true,
    volatileBurst: true,
    bodyColor: '#0B060F',
    accentColor: '#EF4444',
    eyeColor: '#FF1744',
  },
];

export function getEvolutionForWave(wave: number): MonsterEvolutionStage {
  const safeWave = Math.max(1, Math.floor(wave));
  if (safeWave <= MONSTER_EVOLUTIONS.length) {
    return MONSTER_EVOLUTIONS[safeWave - 1];
  }
  const apex = MONSTER_EVOLUTIONS[MONSTER_EVOLUTIONS.length - 1];
  const extra = safeWave - MONSTER_EVOLUTIONS.length;
  return {
    ...apex,
    tier: safeWave,
    name: `APEX DREADLORD MK.${extra + 1}`,
    subtitle: `Hyper-evolved Wave ${safeWave} strain · +${extra * 28}% vitality & fury`,
    scale: Math.min(1.68, apex.scale + extra * 0.05),
    baseHp: Math.round(apex.baseHp * (1 + extra * 0.28)),
    speed: Math.min(7.1, apex.speed + extra * 0.16),
    meleeDamage: Math.round(apex.meleeDamage + extra * 4),
  };
}

// --- BETWEEN-WAVE WEAPON, GUARD & GEAR UPGRADES ---
export type UpgradeId =
  | 'overclock'
  | 'pierce'
  | 'drum_mag'
  | 'incendiary'
  | 'stabilizer'
  | 'aegis_shield'
  | 'turret'
  | 'frag_belt'
  | 'exo_boots'
  | 'vampiric'
  | 'hollow_point'
  | 'cryo_rounds'
  | 'blast_armor'
  | 'scrap_overlord'
  | 'quick_hands'
  | 'adrenaline_injector';

export type UpgradeCategory = 'weapon' | 'guard' | 'gear';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  category: UpgradeCategory;
  shortTag: string;
  description: string;
  maxStacks: number;
  accent: string;
}

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  overclock: {
    id: 'overclock',
    name: 'Overclocked Receiver',
    category: 'weapon',
    shortTag: '+22% DMG · +15% RPM',
    description: 'Boosts all weapon bullet damage by 22% and fire rate by 15%. Pair with Tungsten for TESLA RAIL.',
    maxStacks: 5,
    accent: '#F59E0B',
  },
  pierce: {
    id: 'pierce',
    name: 'Tungsten Penetrators',
    category: 'weapon',
    shortTag: '+35% CRIT · PIERCE',
    description: 'Headshots & crystal crits deal +35% damage and bullets pierce multiple Stalkers.',
    maxStacks: 4,
    accent: '#FBBF24',
  },
  drum_mag: {
    id: 'drum_mag',
    name: 'Extended Drum Mags',
    category: 'weapon',
    shortTag: '+40% MAG · FAST RELOAD',
    description: 'Increases magazine & reserve capacity by 40%, reloads 25% faster, and refills all ammo.',
    maxStacks: 4,
    accent: '#D97706',
  },
  incendiary: {
    id: 'incendiary',
    name: 'Incendiary Rounds',
    category: 'weapon',
    shortTag: 'EXPLOSIVE SPLASH HITS',
    description: 'Bullets ignite Stalkers with fiery AoE splash. Pair with Sentry or Cryo-Shatter for Synergies.',
    maxStacks: 3,
    accent: '#EF4444',
  },
  stabilizer: {
    id: 'stabilizer',
    name: 'Gyro Compensator',
    category: 'weapon',
    shortTag: '-30% RECOIL · +2 PELLETS',
    description: 'Cuts recoil & bloom by 30% and adds +2 shotgun pellets per blast.',
    maxStacks: 3,
    accent: '#FB923C',
  },
  hollow_point: {
    id: 'hollow_point',
    name: 'Executioner Hollow-Points',
    category: 'weapon',
    shortTag: '+45% EXECUTE · +25% BOSS',
    description: 'Deals +45% bonus damage against wounded Stalkers below 50% HP and +25% to Alpha Bosses.',
    maxStacks: 3,
    accent: '#F43F5E',
  },
  cryo_rounds: {
    id: 'cryo_rounds',
    name: 'Cryo-Shatter Rounds',
    category: 'weapon',
    shortTag: 'CHILL SLOW · FROST BURST',
    description: 'Bullets chill Stalkers, cutting their speed by 35%. Pair with Incendiary for SHATTER NOVA.',
    maxStacks: 3,
    accent: '#22D3EE',
  },
  quick_hands: {
    id: 'quick_hands',
    name: 'Sleight of Hand',
    category: 'weapon',
    shortTag: '+32% RELOAD · FAST ADS',
    description: 'Accelerates reload speed by 32%, speeds up ADS movement, and refills your reserve ammo.',
    maxStacks: 3,
    accent: '#FACC15',
  },
  aegis_shield: {
    id: 'aegis_shield',
    name: 'Aegis Guard Shield',
    category: 'guard',
    shortTag: '+45 SHIELD · +25 MAX HP',
    description: 'Equips a regenerating kinetic Aegis Guard Shield (+45) and fortifies Max HP by +25.',
    maxStacks: 4,
    accent: '#38BDF8',
  },
  turret: {
    id: 'turret',
    name: 'Auto-Sentry Guard',
    category: 'guard',
    shortTag: 'DEPLOY GUARD [F] · +1 MAX',
    description: 'Deploys an autonomous rotating Sentry Turret (press F; cycle Frost/Drone/Barrier with V).',
    maxStacks: 3,
    accent: '#2DD4BF',
  },
  blast_armor: {
    id: 'blast_armor',
    name: 'Reactive Blast Plating',
    category: 'guard',
    shortTag: '-18% DMG TAKEN · +20 HP',
    description: 'Cuts incoming monster & blast damage by 18% per stack. Pair with Bio-Siphon for JUGGERNAUT CORE.',
    maxStacks: 3,
    accent: '#60A5FA',
  },
  vampiric: {
    id: 'vampiric',
    name: 'Bio-Siphon Nanites',
    category: 'guard',
    shortTag: '+10 HP & SHIELD / KILL',
    description: 'Every monster kill restores +10 HP & +8 Shield (doubled on headshots).',
    maxStacks: 3,
    accent: '#A855F7',
  },
  frag_belt: {
    id: 'frag_belt',
    name: 'Demolition Frag Belt',
    category: 'gear',
    shortTag: '+2 FRAGS · +35% BLAST',
    description: 'Restocks +2 frags every wave with larger blasts. Pair with Exo-Boots for SLIDE CLUSTER.',
    maxStacks: 4,
    accent: '#F97316',
  },
  exo_boots: {
    id: 'exo_boots',
    name: 'Exo-Thruster Boots',
    category: 'gear',
    shortTag: '+14% SPEED · SLIDE PULSE',
    description: 'Boosts move speed, jump height, and sprint-slide knockback shockwave.',
    maxStacks: 3,
    accent: '#58B368',
  },
  scrap_overlord: {
    id: 'scrap_overlord',
    name: 'Salvage Overclock',
    category: 'gear',
    shortTag: '+50% SCRAP · +25% OVERDRIVE',
    description: 'Increases Scrap shard & beacon yield by 50% and accelerates Overdrive charge by 25%.',
    maxStacks: 3,
    accent: '#FBBF24',
  },
  adrenaline_injector: {
    id: 'adrenaline_injector',
    name: 'Combat Stim Injector',
    category: 'gear',
    shortTag: 'KILL RUSH: +20% RPM & SPD',
    description: 'Every Stalker kill injects a 3s combat stim granting +20% fire rate & +16% sprint speed.',
    maxStacks: 3,
    accent: '#34D399',
  },
};

export const UPGRADE_IDS = Object.keys(UPGRADES) as UpgradeId[];

export type PlayerUpgradeStacks = Partial<Record<UpgradeId, number>>;

// --- OVERCLOCK SYNERGIES (AUTO-UNLOCK WHEN PAIRING 2 UPGRADES) ---
export type SynergyId =
  | 'napalm_guard'
  | 'tesla_rail'
  | 'slide_cluster'
  | 'shatter_nova'
  | 'juggernaut_core';

export interface SynergyDef {
  id: SynergyId;
  name: string;
  requires: [UpgradeId, UpgradeId];
  description: string;
  accent: string;
}

export const SYNERGIES: Record<SynergyId, SynergyDef> = {
  napalm_guard: {
    id: 'napalm_guard',
    name: 'NAPALM GUARD',
    requires: ['incendiary', 'turret'],
    description: 'Auto-Sentry Turrets fire explosive incendiary rounds with AoE blast damage!',
    accent: '#F97316',
  },
  tesla_rail: {
    id: 'tesla_rail',
    name: 'TESLA RAIL',
    requires: ['pierce', 'overclock'],
    description: 'Weapon hits arc chain-lightning to 2 nearby Stalkers for bonus shock damage!',
    accent: '#38BDF8',
  },
  slide_cluster: {
    id: 'slide_cluster',
    name: 'SLIDE CLUSTER',
    requires: ['exo_boots', 'frag_belt'],
    description: 'Sprint-sliding drops a live micro-cluster frag that blasts pursuing packs!',
    accent: '#FACC15',
  },
  shatter_nova: {
    id: 'shatter_nova',
    name: 'SHATTER NOVA',
    requires: ['cryo_rounds', 'incendiary'],
    description: 'Thermal shock! Killing chilled Stalkers detonates a huge 5.5m frost-fire blast!',
    accent: '#22D3EE',
  },
  juggernaut_core: {
    id: 'juggernaut_core',
    name: 'JUGGERNAUT CORE',
    requires: ['blast_armor', 'vampiric'],
    description: 'Kills instantly jumpstart Aegis Shield recovery and add +18% extra armor reduction!',
    accent: '#A855F7',
  },
};

export const SYNERGY_IDS: SynergyId[] = [
  'napalm_guard',
  'tesla_rail',
  'slide_cluster',
  'shatter_nova',
  'juggernaut_core',
];

// --- STORY MODE CAMPAIGN: OPERATION IRON DAWN (5 PLAYABLE CHAPTERS, SOLO OR CO-OP) ---
export interface StoryChapterDef {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  biome: BiomeId;
  targetWaves: number;
  startWave: number;
  rewardCredits: number;
  briefing: string;
  objectiveSummary: string;
  introComm: { speaker: string; text: string };
  midComm: { speaker: string; text: string };
  bossComm: { speaker: string; text: string };
  victoryComm: { speaker: string; text: string };
  accent: string;
}

export const STORY_CHAPTERS: StoryChapterDef[] = [
  {
    id: 1,
    code: 'CH. 01',
    title: 'Fall of Dust Citadel',
    subtitle: 'First Contact · Perimeter Breach',
    biome: 'dust',
    targetWaves: 3,
    startWave: 1,
    rewardCredits: 120,
    briefing:
      'Sensors at Sector 01 went dark at 0400 hours. Feral Stalkers have chewed through the outer sandstone bastion. Hold the frontier for 3 escalating waves, recover tactical intel, and secure the sniper watchtowers.',
    objectiveSummary: 'Survive 3 Waves in Dust Citadel & repel the Razor Mantis vanguard',
    introComm: {
      speaker: 'CMDR. VANCE',
      text: 'Operative, Dust Citadel perimeter is breached! Climb the sniper towers or fortify the courtyard — hold off 3 waves until extraction locks on.',
    },
    midComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Warning — DNA scans show rapid mid-combat mutation! They are growing chitin scythes. Aim for the skull and use explosive barrels!',
    },
    bossComm: {
      speaker: 'CMDR. VANCE',
      text: 'Final wave inbound! Horned Breachers detected breaking the walls — blow them sky high and clear the sector!',
    },
    victoryComm: {
      speaker: 'CMDR. VANCE',
      text: 'Dust Citadel is ours! Telemetry points north toward the Frozen Research Outpost — regroup and prepare for Chapter 2.',
    },
    accent: '#F59E0B',
  },
  {
    id: 2,
    code: 'CH. 02',
    title: 'Sub-Zero Blackout',
    subtitle: 'Glacial Outpost · Containment Lost',
    biome: 'frozen',
    targetWaves: 3,
    startWave: 2,
    rewardCredits: 165,
    briefing:
      'Dr. Lin’s arctic cryo-lab was studying the Stalker genome before power failed. Deploy into the blizzard, fight across slick glacial ridges, and purge the mutated Razor Mantis and Breacher packs.',
    objectiveSummary: 'Survive 3 Intensive Waves in Frozen Outpost (Starts at Tier 2 Evolution)',
    introComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'The cryo-vaults blew open! The ice gives you longer tactical slides — use the viaduct and concealed breach vaults for cover.',
    },
    midComm: {
      speaker: 'CMDR. VANCE',
      text: 'Heavy seismic spikes beneath the ice! Horned Breachers are smashing through our concrete barricades — fortify with [E]!',
    },
    bossComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Alert! A crystal-armored Alpha Specimen just broke containment! Shatter its orbiting blue crystals to crack its hide!',
    },
    victoryComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Cryo-cores recovered! The hive signal is broadcasting from the Bio-Overgrowth quarantine zone. Moving to Chapter 3.',
    },
    accent: '#38BDF8',
  },
  {
    id: 3,
    code: 'CH. 03',
    title: 'Overgrowth Quarantine',
    subtitle: 'Bio-Overgrowth · Hive Spore Nest',
    biome: 'jungle',
    targetWaves: 4,
    startWave: 2,
    rewardCredits: 225,
    briefing:
      'Stalker spores have transformed Sector 09 into a toxic overgrown ruin. Sweep the misty compounds, survive 4 relentless waves including a massive Alpha Boss, and burn the nest out.',
    objectiveSummary: 'Clear 4 Waves in Bio-Overgrowth & eliminate the Sector 09 Alpha Boss',
    introComm: {
      speaker: 'CMDR. VANCE',
      text: 'Welcome to Bio-Overgrowth. Visibility is tight in the emerald mist — check your radar and claim the sniper blinds on the flanks.',
    },
    midComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Four-armed Blight Weavers are entering the field! Keep moving — they spit caustic plasma and erupt violently on death!',
    },
    bossComm: {
      speaker: 'CMDR. VANCE',
      text: 'Alpha Boss on the field! Focus fire on the orbiting weakpoint crystals and unleash Overdrive [Q]!',
    },
    victoryComm: {
      speaker: 'CMDR. VANCE',
      text: 'Bio-Overgrowth purged! Thermal satellites just caught a massive subterranean breach inside the Volcanic Caldera.',
    },
    accent: '#22C55E',
  },
  {
    id: 4,
    code: 'CH. 04',
    title: 'Caldera Meltdown',
    subtitle: 'Volcanic Caldera · Forge of Horrors',
    biome: 'magma',
    targetWaves: 4,
    startWave: 3,
    rewardCredits: 290,
    briefing:
      'Deep in the Volcanic Caldera, the Stalker swarm is using geothermal vents to incubate winged Apex Dreadlords. Use launch jump pads and explosive barrels to survive 4 brutal waves.',
    objectiveSummary: 'Survive 4 High-Tier Waves in Volcanic Caldera (Starts at Tier 3 Evolution)',
    introComm: {
      speaker: 'CMDR. VANCE',
      text: 'The Caldera is cooking at 600 degrees! Use the jump pads to stay elevated and chain explosive barrels into oncoming packs.',
    },
    midComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Blight Weavers and winged Dreadlord prototypes detected! Watch the sky-bridges and keep your Aegis Shield topped up!',
    },
    bossComm: {
      speaker: 'CMDR. VANCE',
      text: 'Volcanic Alpha inbound! Deploy Sentry and Frost guards — obliterate that monster before the caldera blows!',
    },
    victoryComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Thermal vents sealed! Only one source remains: the covert Midnight Blacksite where the Dreadlord Queen awoke.',
    },
    accent: '#EF4444',
  },
  {
    id: 5,
    code: 'CH. 05 · FINALE',
    title: 'Operation Iron Dawn',
    subtitle: 'Midnight Blacksite · Final Reckoning',
    biome: 'cyber',
    targetWaves: 5,
    startWave: 3,
    rewardCredits: 500,
    briefing:
      'This is the final battle for Earth. Assault the rain-slicked Midnight Blacksite, survive 5 escalating nightmare waves culminating in the winged Apex Dreadlord Alpha, and end the Stalker extinction event forever.',
    objectiveSummary: 'Survive 5 Final Waves in Midnight Blacksite & slay the Apex Dreadlord Alpha',
    introComm: {
      speaker: 'CMDR. VANCE',
      text: 'All squads, this is Operation Iron Dawn. No retreat, no mercy. Wipe the Midnight Blacksite clean!',
    },
    midComm: {
      speaker: 'DR. LIN (BIO-LAB)',
      text: 'Apex Dreadlords are airborne! Their bone halos are spiking off the charts — stack your Overclock Synergies!',
    },
    bossComm: {
      speaker: 'CMDR. VANCE',
      text: 'THE FINAL APEX DREADLORD ALPHA HAS ARRIVED! Give it everything you have — blow it into dust!',
    },
    victoryComm: {
      speaker: 'CMDR. VANCE',
      text: 'MISSION ACCOMPLISHED! The Dreadlord hive is dead and humanity endures. Outstanding work, Operative — Ashin Varghese salutes you!',
    },
    accent: '#06B6D4',
  },
];

export function getStoryChapter(id?: number): StoryChapterDef | undefined {
  if (!id) return undefined;
  return STORY_CHAPTERS.find((c) => c.id === id);
}

// --- ROTATING FIELD MISSIONS / TACTICAL CONTRACTS (GRANT REAL IRON CREDITS + SCRAP!) ---
export interface MissionTemplate {
  id: string;
  label: string;
  target: number;
  rewardCredits: number;
  rewardScrap: number;
  rewardRp: number;
}

export const MISSION_CATALOG: MissionTemplate[] = [
  { id: 'm_kills', label: 'Obliterate 15 Stalkers', target: 15, rewardCredits: 30, rewardScrap: 55, rewardRp: 12 },
  { id: 'm_hs', label: 'Skull Pop 6 Headshots', target: 6, rewardCredits: 35, rewardScrap: 65, rewardRp: 14 },
  { id: 'm_breach', label: 'Detonate / Breach 8 Blocks', target: 8, rewardCredits: 25, rewardScrap: 50, rewardRp: 10 },
  { id: 'm_streak', label: '10-Kill Carnage Streak', target: 10, rewardCredits: 40, rewardScrap: 70, rewardRp: 16 },
  { id: 'm_sniper', label: 'Longshot 4 Kills (40m+)', target: 4, rewardCredits: 45, rewardScrap: 80, rewardRp: 18 },
  { id: 'm_multi', label: 'Score 3 Multi-Kills', target: 3, rewardCredits: 40, rewardScrap: 75, rewardRp: 15 },
  { id: 'm_guard', label: 'Deploy 2 Tactical Guards', target: 2, rewardCredits: 30, rewardScrap: 60, rewardRp: 12 },
  { id: 'm_overdrive', label: 'Trigger Overdrive Surge', target: 1, rewardCredits: 35, rewardScrap: 75, rewardRp: 14 },
  { id: 'm_beacon', label: 'Capture a Supply Beacon', target: 1, rewardCredits: 50, rewardScrap: 100, rewardRp: 20 },
  { id: 'm_boss', label: 'Slay an Alpha Boss', target: 1, rewardCredits: 75, rewardScrap: 140, rewardRp: 30 },
];

export function getActiveSynergies(upgrades: PlayerUpgradeStacks): SynergyId[] {
  const active: SynergyId[] = [];
  for (const id of SYNERGY_IDS) {
    const [a, b] = SYNERGIES[id].requires;
    if ((upgrades[a] || 0) > 0 && (upgrades[b] || 0) > 0) {
      active.push(id);
    }
  }
  return active;
}

// --- DEPLOYABLE GUARD COSTS & INFO ---
export interface GuardDeploySpec {
  kind: GuardKind;
  name: string;
  shortName: string;
  scrapCost: number;
  accent: string;
  description: string;
}

export const GUARD_SPECS: Record<GuardKind, GuardDeploySpec> = {
  sentry: {
    kind: 'sentry',
    name: 'Auto-Sentry Turret',
    shortName: 'SENTRY',
    scrapCost: 0, // Uses turret slot (or 60 scrap if deploying extra without turret upgrade)
    accent: '#2DD4BF',
    description: 'Autonomous gun turret that tracks & shreds Stalkers.',
  },
  frost: {
    kind: 'frost',
    name: 'Frost Slow Pylon',
    shortName: 'FROST PYLON',
    scrapCost: 45,
    accent: '#38BDF8',
    description: 'Emits a 7.5m cryo field slowing all Stalkers by 50%.',
  },
  drone: {
    kind: 'drone',
    name: 'Medic & Ammo Drone',
    shortName: 'MED DRONE',
    scrapCost: 55,
    accent: '#58B368',
    description: 'Pulses +12 HP, +10 Shield & reserve ammo to nearby squad.',
  },
  barrier: {
    kind: 'barrier',
    name: 'Laser Shock Barrier',
    shortName: 'LASER WALL',
    scrapCost: 35,
    accent: '#F59E0B',
    description: 'Blocks & zaps Stalkers while letting your bullets pass right through.',
  },
};

export const GUARD_ORDER: GuardKind[] = ['sentry', 'frost', 'drone', 'barrier'];

// --- EXPANSIVE 240x240m OPEN-WORLD FRONTIER (WITH 4 OUTPOSTS, LANDMARKS & BIOME VARIATIONS) ---
export interface SolidBoxDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind: 'concrete' | 'steel' | 'sandstone' | 'ramp_platform';
}

export interface DestructibleBlockDef {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  material: BlockMaterialType;
  maxHp: number;
}

export interface DestructibleBlockState {
  id: string;
  hp: number;
  maxHp?: number;
  material?: BlockMaterialType;
  destroyed: boolean;
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface BreachGateDef {
  id: string;
  label: string;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
}

export interface JumpPadDef {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  boostY: number;
  boostX: number;
  boostZ: number;
}

export interface PickupPadDef {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
}

export interface ArenaLayout {
  biome: BiomeId;
  seed: number;
  layoutName: string;
  halfSize: number;
  solids: SolidBoxDef[];
  destructibles: DestructibleBlockDef[];
  spawns: SpawnPoint[];
  breachGates: BreachGateDef[];
  jumpPads: JumpPadDef[];
  pickupPads: PickupPadDef[];
}

export const ARENA_HALF_SIZE = 500;
export const TARGET_WAVES_RANK_BONUS = 5;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateArenaLayout(
  biome: BiomeId = 'dust',
  extraBarrels = false,
  mapSeed = 1337
): ArenaLayout {
  const safeSeed = Math.max(1, Math.floor(Math.abs(mapSeed)) % 2147483640 || 1337);
  const biomeSeedSalt =
    biome === 'frozen'
      ? 0x51a7
      : biome === 'reactor'
      ? 0x9e37
      : biome === 'magma'
      ? 0x7f4a
      : biome === 'jungle'
      ? 0x3c8b
      : biome === 'cyber'
      ? 0xc1e5
      : 0x1337;
  const rng = mulberry32(safeSeed ^ biomeSeedSalt);
  const randRange = (min: number, max: number) => min + rng() * (max - min);
  const randInt = (min: number, max: number) => Math.floor(randRange(min, max + 1));

  // Global orientation shuffle (0, 90, 180, 270 deg + optional mirror) so every match plays fresh!
  const rotSteps = randInt(0, 3);
  const mirrorX = rng() < 0.5 ? -1 : 1;
  const tx = (x: number, z: number): [number, number] => {
    const mx = x * mirrorX;
    if (rotSteps === 1) return [-z, mx];
    if (rotSteps === 2) return [-mx, -z];
    if (rotSteps === 3) return [z, -mx];
    return [mx, z];
  };
  const twd = (w: number, d: number): [number, number] => (rotSteps % 2 === 1 ? [d, w] : [w, d]);

  const archetypes = [
    'CITADEL CORE',
    'CROSSFIRE TRENCH',
    'FORTRESS RINGS',
    'SHATTERED LABYRINTH',
    'OBELISK ARENA',
  ] as const;
  const archetypeIdx = Math.abs(safeSeed) % archetypes.length;
  const layoutName = archetypes[archetypeIdx];

  const solids: SolidBoxDef[] = [];
  const destructibles: DestructibleBlockDef[] = [];
  const jumpPads: JumpPadDef[] = [];
  let solidIdx = 0;
  let blockIdx = 0;

  const overlapsAnyBox = (x: number, z: number, w: number, d: number, pad = 0.65): boolean => {
    // Keep player central spawn zone clear (radius ~5.5m)
    if (Math.hypot(x, z) < 4.8 && w < 8 && d < 8) return true;
    // Keep outer perimeter clear for breach gates
    if (Math.abs(x) + w / 2 > ARENA_HALF_SIZE - 5.2 || Math.abs(z) + d / 2 > ARENA_HALF_SIZE - 5.2) {
      return true;
    }
    for (const s of solids) {
      if (s.y - s.h / 2 > 1.8) continue; // Ignore overhead beams
      if (Math.abs(x - s.x) < (w + s.w) / 2 + pad && Math.abs(z - s.z) < (d + s.d) / 2 + pad) {
        return true;
      }
    }
    for (const b of destructibles) {
      if (Math.abs(x - b.x) < (w + b.w) / 2 + pad * 0.5 && Math.abs(z - b.z) < (d + b.d) / 2 + pad * 0.5) {
        return true;
      }
    }
    return false;
  };

  const addSolid = (
    lx: number,
    y: number,
    lz: number,
    lw: number,
    h: number,
    ld: number,
    kind: SolidBoxDef['kind']
  ) => {
    const [x, z] = tx(lx, lz);
    const [w, d] = twd(lw, ld);
    solids.push({ id: `s_${solidIdx++}`, x, y, z, w, h, d, kind });
  };

  const addBlock = (
    lx: number,
    y: number,
    lz: number,
    lw: number,
    h: number,
    ld: number,
    material: BlockMaterialType,
    checkOverlap = false
  ) => {
    const [x, z] = tx(lx, lz);
    const [w, d] = twd(lw, ld);
    if (checkOverlap && overlapsAnyBox(x, z, w, d, 0.55)) return;
    const maxHp =
      material === 'barrel'
        ? 32
        : material === 'wood'
        ? 60
        : material === 'brick'
        ? 110
        : material === 'reinforced_steel'
        ? 340
        : 185;
    destructibles.push({
      id: `b_${blockIdx++}`,
      x,
      y,
      z,
      w,
      h,
      d,
      material,
      maxHp,
    });
  };

  const addBrickWall = (
    cx: number,
    cz: number,
    cols: number,
    rows: number,
    axis: 'x' | 'z',
    baseY = 0
  ) => {
    const segLen = 1.8;
    const segH = 1.35;
    const thick = 0.6;
    const totalLen = cols * segLen;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const offset = -totalLen / 2 + segLen / 2 + c * segLen;
        const x = axis === 'x' ? cx + offset : cx;
        const z = axis === 'z' ? cz + offset : cz;
        const w = axis === 'x' ? segLen - 0.04 : thick;
        const d = axis === 'z' ? segLen - 0.04 : thick;
        addBlock(x, baseY + segH / 2 + r * segH, z, w, segH - 0.03, d, 'brick');
      }
    }
  };

  const addJumpPad = (lx: number, lz: number, lbx: number, lbz: number, boostY = 12.8) => {
    const [x, z] = tx(lx, lz);
    const [bx, bz] = tx(lbx, lbz);
    jumpPads.push({
      id: `jp_${jumpPads.length}`,
      x,
      y: 0.08,
      z,
      radius: 1.45,
      boostY,
      boostX: bx,
      boostZ: bz,
    });
  };

  const addBastion = (bx: number, bz: number, sx: number, sz: number, addWall = true) => {
    addSolid(bx, 0.6, bz, 8.2, 1.2, 8.2, 'concrete');
    addSolid(bx + sx * 5.0, 0.42, bz, 1.9, 0.84, 3.4, 'concrete');
    addSolid(bx + sx * 6.8, 0.21, bz, 1.9, 0.42, 3.4, 'concrete');
    addSolid(bx - sx * 3.2, 2.75, bz - sz * 3.2, 0.85, 3.1, 0.85, 'steel');
    if (addWall) {
      addBrickWall(bx, bz + sz * 3.7, 3, 1, 'x', 1.2);
    }
    addBlock(bx + sx * 5.8, 0.65, bz + sz * 3.2, 0.82, 1.32, 0.82, 'barrel');
    addBlock(bx - sx * 2.0, 1.2 + 0.6, bz - sz * 1.6, 1.2, 1.2, 1.2, 'wood');
  };

  // Central spawn plinth (safe anchor across all layouts)
  addSolid(0, 0.24, 0, 6.2, 0.48, 6.2, 'concrete');

  // --- ARCHETYPE-SPECIFIC SHUFFLED ARCHITECTURE ---
  if (archetypeIdx === 0) {
    // 1. CITADEL CORE (Shifted Gantry + 4 Shuffled Corner Bastions)
    const pOff = randRange(7.8, 9.6);
    addSolid(-pOff, 2.3, -pOff, 1.2, 4.6, 1.2, 'steel');
    addSolid(pOff, 2.3, -pOff, 1.2, 4.6, 1.2, 'steel');
    addSolid(-pOff, 2.3, pOff, 1.2, 4.6, 1.2, 'steel');
    addSolid(pOff, 2.3, pOff, 1.2, 4.6, 1.2, 'steel');
    addSolid(0, 4.7, -pOff, pOff * 2 + 1.2, 0.6, 1.0, 'steel');
    addSolid(0, 4.7, pOff, pOff * 2 + 1.2, 0.6, 1.0, 'steel');
    addSolid(-pOff, 4.7, 0, 1.0, 0.6, pOff * 2 - 0.8, 'steel');
    addSolid(pOff, 4.7, 0, 1.0, 0.6, pOff * 2 - 0.8, 'steel');

    const bxOff = randRange(20, 25);
    const bzOff = randRange(18, 23);
    addBastion(-bxOff, -bzOff, 1, 1);
    addBastion(bxOff, -bzOff, -1, 1);
    addBastion(-bxOff, bzOff, 1, -1);
    addBastion(bxOff, bzOff, -1, -1);

    // Shuffled inner & outer brick walls
    for (const s of [-1, 1]) {
      addBrickWall(s * 4.2, -pOff, 2, 2, 'x');
      addBrickWall(s * 4.2, pOff, 2, 2, 'x');
      addBrickWall(-pOff, s * 4.2, 2, 2, 'z');
      addBrickWall(pOff, s * 4.2, 2, 2, 'z');
    }
    const bunkD = randRange(24.5, 28);
    addSolid(0, 1.5, -bunkD, 5.4, 3.0, 1.2, 'concrete');
    addSolid(0, 1.5, bunkD, 5.4, 3.0, 1.2, 'concrete');
    addSolid(-bunkD, 1.5, 0, 1.2, 3.0, 5.4, 'concrete');
    addSolid(bunkD, 1.5, 0, 1.2, 3.0, 5.4, 'concrete');
  } else if (archetypeIdx === 1) {
    // 2. CROSSFIRE TRENCH (Twin Elevated Sniper Ridges + Shuffled Mid Bunkers)
    const ridgeX = randRange(16, 20);
    for (const side of [-1, 1]) {
      addSolid(side * ridgeX, 0.6, 0, 6.2, 1.2, 26.0, 'concrete');
      // North & South stepped access ramps onto each ridge
      addSolid(side * (ridgeX - 4.1), 0.42, -9.5, 2.0, 0.84, 3.6, 'concrete');
      addSolid(side * (ridgeX - 6.0), 0.21, -9.5, 2.0, 0.42, 3.6, 'concrete');
      addSolid(side * (ridgeX - 4.1), 0.42, 9.5, 2.0, 0.84, 3.6, 'concrete');
      addSolid(side * (ridgeX - 6.0), 0.21, 9.5, 2.0, 0.42, 3.6, 'concrete');
      // Overhead steel gantry ribs
      addSolid(side * (ridgeX + 2.4), 2.8, -10, 0.9, 3.2, 0.9, 'steel');
      addSolid(side * (ridgeX + 2.4), 2.8, 10, 0.9, 3.2, 0.9, 'steel');
      addSolid(side * (ridgeX + 2.4), 4.5, 0, 0.9, 0.6, 21.0, 'steel');
      // Ridge breastworks
      addBrickWall(side * (ridgeX - 2.6), -3.6, 3, 1, 'z', 1.2);
      addBrickWall(side * (ridgeX - 2.6), 3.6, 3, 1, 'z', 1.2);
    }
    // End-lane bunkers
    addSolid(0, 1.5, -24, 9.0, 3.0, 1.4, 'concrete');
    addSolid(0, 1.5, 24, 9.0, 3.0, 1.4, 'concrete');
    addBrickWall(-7.5, -16, 2, 2, 'x');
    addBrickWall(7.5, -16, 2, 2, 'x');
    addBrickWall(-7.5, 16, 2, 2, 'x');
    addBrickWall(7.5, 16, 2, 2, 'x');
    addJumpPad(0, -10.5, 0, -5.5, 12.2);
    addJumpPad(0, 10.5, 0, 5.5, 12.2);
  } else if (archetypeIdx === 2) {
    // 3. FORTRESS RINGS (Cardinal Elevated Watchtowers + Concentric Destructible Rings)
    const towerDist = randRange(21, 25);
    addBastion(0, -towerDist, 1, 1, true);
    addBastion(0, towerDist, -1, -1, true);
    addBastion(-towerDist, 0, 1, -1, false);
    addBastion(towerDist, 0, -1, 1, false);

    // Diagonal steel monolith pillars forming an octagon arena
    const octR = randRange(12.5, 15.0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addSolid(sx * octR, 2.2, sz * octR, 1.8, 4.4, 1.8, 'steel');
        addBrickWall(sx * (octR - 2.2), sz * (octR + 2.6), 3, 2, 'x');
        addBrickWall(sx * (octR + 2.6), sz * (octR - 2.2), 2, 2, 'z');
      }
    }
    // Inner octagonal ring barriers
    addBrickWall(0, -10.5, 3, 1, 'x');
    addBrickWall(0, 10.5, 3, 1, 'x');
    addBrickWall(-10.5, 0, 3, 1, 'z');
    addBrickWall(10.5, 0, 3, 1, 'z');
  } else if (archetypeIdx === 3) {
    // 4. SHATTERED LABYRINTH (Asymmetric Staggered Bunkers + Raised Mid-Decks)
    const deckShift = randRange(-3.5, 3.5);
    addBastion(-17, -14 + deckShift, 1, 1, true);
    addBastion(17, 14 - deckShift, -1, -1, true);

    // Staggered heavy bunker partitions creating rich flanking corridors
    const bunkerCoords: [number, number, number, number][] = [
      [-11, 12, 7.2, 1.4],
      [11, -12, 7.2, 1.4],
      [-26, 12, 1.4, 8.2],
      [26, -12, 1.4, 8.2],
      [-9, -25, 7.8, 1.4],
      [9, 25, 7.8, 1.4],
      [22, -23, 5.4, 1.4],
      [-22, 23, 5.4, 1.4],
    ];
    for (const [bx, bz, bw, bd] of bunkerCoords) {
      const jx = randRange(-1.8, 1.8);
      const jz = randRange(-1.8, 1.8);
      addSolid(bx + jx, 1.55, bz + jz, bw, 3.1, bd, rng() < 0.35 ? 'steel' : 'concrete');
    }

    // Destructible breach walls connecting corridors
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 + rng() * 0.4;
      const r = randRange(10, 26);
      const axis = rng() < 0.5 ? 'x' : 'z';
      addBrickWall(Math.cos(ang) * r, Math.sin(ang) * r, 2, randInt(1, 2), axis);
    }
    addJumpPad(-11.5, 4.5, -5.0, -5.0, 12.6);
    addJumpPad(11.5, -4.5, 5.0, 5.0, 12.6);
  } else {
    // 5. OBELISK ARENA (Elevated Outer Ring Bridges + Central High Pillars & Radial Walls)
    for (const [cx, cz] of [
      [-6.5, -6.5],
      [6.5, -6.5],
      [-6.5, 6.5],
      [6.5, 6.5],
    ]) {
      addSolid(cx, 3.0, cz, 1.5, 6.0, 1.5, 'steel');
    }
    // 4 elevated mid-ring catwalk platforms with ramps
    const catDist = randRange(16.5, 19.5);
    addSolid(0, 0.6, -catDist, 12.0, 1.2, 5.2, 'concrete');
    addSolid(-7.0, 0.42, -catDist, 2.0, 0.84, 3.2, 'concrete');
    addSolid(-9.0, 0.21, -catDist, 2.0, 0.42, 3.2, 'concrete');

    addSolid(0, 0.6, catDist, 12.0, 1.2, 5.2, 'concrete');
    addSolid(7.0, 0.42, catDist, 2.0, 0.84, 3.2, 'concrete');
    addSolid(9.0, 0.21, catDist, 2.0, 0.42, 3.2, 'concrete');

    addSolid(-catDist, 0.6, 0, 5.2, 1.2, 12.0, 'concrete');
    addSolid(-catDist, 0.42, 7.0, 3.2, 0.84, 2.0, 'concrete');
    addSolid(-catDist, 0.21, 9.0, 3.2, 0.42, 2.0, 'concrete');

    addSolid(catDist, 0.6, 0, 5.2, 1.2, 12.0, 'concrete');
    addSolid(catDist, 0.42, -7.0, 3.2, 0.84, 2.0, 'concrete');
    addSolid(catDist, 0.21, -9.0, 3.2, 0.42, 2.0, 'concrete');

    // Corner outer bunkers + radial destructible walls
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        addSolid(sx * 26.5, 1.6, sz * 26.5, 4.4, 3.2, 4.4, 'concrete');
        addBrickWall(sx * 14, sz * 14, 3, 2, rng() < 0.5 ? 'x' : 'z');
      }
    }
    addJumpPad(0, -10.2, 0, -5.8, 12.8);
    addJumpPad(0, 10.2, 0, 5.8, 12.8);
  }

  // Reactor, Magma & Cyber biomes always add elevated high-altitude steel catwalks & 4 launch jump pads!
  if (biome === 'reactor' || biome === 'magma' || biome === 'cyber') {
    const catR = randRange(16.0, 18.5);
    addSolid(0, 2.35, -catR, 12.0, 0.5, 3.2, 'steel');
    addSolid(0, 2.35, catR, 12.0, 0.5, 3.2, 'steel');
    addSolid(-catR, 2.35, 0, 3.2, 0.5, 12.0, 'steel');
    addSolid(catR, 2.35, 0, 3.2, 0.5, 12.0, 'steel');
    jumpPads.length = 0;
    addJumpPad(0, -12.0, 0, -5.5, 12.8);
    addJumpPad(0, 12.0, 0, 5.5, 12.8);
    addJumpPad(-12.0, 0, -5.5, 0, 12.8);
    addJumpPad(12.0, 0, 5.5, 0, 12.8);
  } else if (jumpPads.length === 0 && rng() < 0.65) {
    // Dynamic tactical jump pads also appear randomly on Dust/Frozen/Jungle layouts!
    const jpR = randRange(11.5, 14.5);
    addJumpPad(-jpR, 0, -5.2, 0, 12.2);
    addJumpPad(jpR, 0, 5.2, 0, 12.2);
  }

  // --- 1000m x 1000m OPEN-WORLD FRONTIER: SNIPER WATCHTOWERS, COMPOUNDS, SNIPER BLINDS & SECRET VAULTS ---
  const explicitPads: PickupPadDef[] = [];

  // Helper: Build a smooth climbable concrete/steel stair-ramp (each step <= 0.45m rise so players can sprint up!)
  const addStairRamp = (
    startX: number,
    startZ: number,
    dirX: number,
    dirZ: number,
    steps: number,
    stepRise: number,
    stepRun: number,
    width: number,
    baseY = 0,
    kind: SolidBoxDef['kind'] = 'concrete'
  ) => {
    const alongX = Math.abs(dirX) >= Math.abs(dirZ);
    for (let i = 0; i < steps; i++) {
      const topY = baseY + (i + 1) * stepRise;
      const sx = startX + dirX * (i + 0.5) * stepRun;
      const sz = startZ + dirZ * (i + 0.5) * stepRun;
      const w = alongX ? stepRun + 0.12 : width;
      const d = alongX ? width : stepRun + 0.12;
      addSolid(sx, topY / 2, sz, w, topY, d, kind);
    }
  };

  // 1. FOUR TOWERING CLIMBABLE SNIPER WATCHTOWERS (9.0m Crow's Nests at ±145m, ±145m!)
  const addSniperWatchtower = (wx: number, wz: number, inwardX: number, inwardZ: number, tag: string) => {
    // Ground-floor fortified base + hollow sniper stash shelter underneath
    addSolid(wx - inwardX * 5.2, 2.2, wz, 1.4, 4.4, 12.0, 'concrete');
    addSolid(wx, 2.2, wz - inwardZ * 5.2, 12.0, 4.4, 1.4, 'concrete');
    // 4 heavy steel corner support columns rising to 9.0m crow's nest
    for (const cx of [-4.8, 4.8]) {
      for (const cz of [-4.8, 4.8]) {
        addSolid(wx + cx, 4.5, wz + cz, 1.3, 9.0, 1.3, 'steel');
      }
    }
    // Mid-level landing deck at y = 4.5m + switchback climbable ramps!
    addSolid(wx, 4.25, wz + inwardZ * 7.8, 12.6, 0.5, 4.6, 'steel');
    // Lower stair flight: Ground (0m) -> Mid landing (4.5m) along X (10 steps x 0.45m)
    addStairRamp(wx - inwardX * 11.2, wz + inwardZ * 7.8, inwardX, 0, 10, 0.45, 1.25, 3.6, 0, 'concrete');
    // Upper stair flight: Mid landing (4.5m) -> Crow's Nest (9.0m) along Z (10 steps x 0.45m)
    addStairRamp(wx + inwardX * 6.8, wz + inwardZ * 5.4, 0, -inwardZ, 10, 0.45, 1.25, 3.4, 4.5, 'steel');

    // Crow's Nest Sniper Deck at y = 9.0m (12m x 12m panoramic vantage platform!)
    addSolid(wx, 8.7, wz, 12.0, 0.6, 12.0, 'steel');
    // Crenellated Sniper Parapets with narrow peek/snipe gaps on all 4 sides (crouch = invisible, stand = 500m view!)
    addSolid(wx - 3.6, 9.65, wz + inwardZ * 5.6, 4.2, 1.3, 0.7, 'concrete');
    addSolid(wx + 3.6, 9.65, wz + inwardZ * 5.6, 4.2, 1.3, 0.7, 'concrete');
    addSolid(wx - 3.6, 9.65, wz - inwardZ * 5.6, 4.2, 1.3, 0.7, 'concrete');
    addSolid(wx + 3.6, 9.65, wz - inwardZ * 5.6, 4.2, 1.3, 0.7, 'concrete');
    addSolid(wx + inwardX * 5.6, 9.65, wz - 3.6, 0.7, 1.3, 4.2, 'concrete');
    addSolid(wx - inwardX * 5.6, 9.65, wz - 3.6, 0.7, 1.3, 4.2, 'concrete');
    addSolid(wx - inwardX * 5.6, 9.65, wz + 3.6, 0.7, 1.3, 4.2, 'concrete');
    // Tall landmark beacon antenna spire visible from 600m away!
    addSolid(wx - inwardX * 4.8, 14.5, wz - inwardZ * 4.8, 0.9, 11.0, 0.9, 'steel');

    // Destructible sniper sandbag/brick blinds & stair defense barrels
    addBrickWall(wx, wz + inwardZ * 5.2, 2, 1, 'x', 9.0);
    addBlock(wx + inwardX * 2.4, 9.6, wz - inwardZ * 2.4, 1.2, 1.2, 1.2, 'wood');
    addBlock(wx - inwardX * 2.8, 0.66, wz + inwardZ * 10.6, 0.84, 1.32, 0.84, 'barrel');

    // Top-deck Sniper Ammo & Overcharge supply caches!
    const [px1, pz1] = tx(wx - inwardX * 2.2, wz - inwardZ * 2.0);
    const [px2, pz2] = tx(wx + inwardX * 2.2, wz + inwardZ * 2.0);
    explicitPads.push({ id: `pad_tower_${tag}_ammo`, kind: 'ammo', x: px1, y: 9.0, z: pz1 });
    explicitPads.push({ id: `pad_tower_${tag}_oc`, kind: 'overcharge', x: px2, y: 9.0, z: pz2 });

    // Sniper Escape / Fast-Travel Jump Pad next to tower base launching back toward Citadel!
    addJumpPad(wx + inwardX * 14.5, wz + inwardZ * 14.5, inwardX * 22, inwardZ * 22, 18.5);
  };

  const wtDist = randRange(138, 156);
  addSniperWatchtower(-wtDist, -wtDist, 1, 1, 'nw');
  addSniperWatchtower(wtDist, -wtDist, -1, 1, 'ne');
  addSniperWatchtower(-wtDist, wtDist, 1, -1, 'sw');
  addSniperWatchtower(wtDist, wtDist, -1, -1, 'se');

  // 2. FOUR MASSIVE CARDINAL FRONTIER COMPOUNDS (~255m from Citadel!)
  const compD = randRange(248, 272);

  // NORTH: Shattered Highway Viaduct & Elevated Sniper Overpass (76m wide, 4.5m high) + Secret Under-Bridge Bunker!
  addSolid(0, 4.2, -compD, 76.0, 0.8, 12.0, 'concrete');
  for (const px of [-32, -16, 0, 16, 32]) {
    addSolid(px, 2.1, -compD - 4.4, 2.4, 4.2, 2.4, 'concrete');
    addSolid(px, 2.1, -compD + 4.4, 2.4, 4.2, 2.4, 'concrete');
  }
  // Climbable rubble ramps at East & West viaduct ends
  addStairRamp(-48, -compD, 1, 0, 10, 0.45, 1.3, 6.2, 0, 'concrete');
  addStairRamp(48, -compD, -1, 0, 10, 0.45, 1.3, 6.2, 0, 'concrete');
  // Sniper barricade slabs on top of the viaduct bridge
  for (const bx of [-24, -8, 8, 24]) {
    addSolid(bx, 5.2, -compD + 4.6, 5.5, 1.2, 0.9, 'concrete');
    addSolid(bx, 5.2, -compD - 4.6, 5.5, 1.2, 0.9, 'concrete');
  }
  // Hidden under-bridge bunker between central piers (behind destructible brick wall!)
  addSolid(-7.5, 1.9, -compD, 1.1, 3.8, 9.0, 'concrete');
  addSolid(7.5, 1.9, -compD, 1.1, 3.8, 9.0, 'concrete');
  addBrickWall(0, -compD + 4.2, 4, 2, 'x', 0);
  const [nvx, nvz] = tx(0, -compD);
  explicitPads.push({ id: 'pad_north_underbridge', kind: 'overcharge', x: nvx, y: 0, z: nvz });
  const [nax, naz] = tx(12, -compD);
  explicitPads.push({ id: 'pad_north_viaduct_top', kind: 'ammo', x: nax, y: 4.6, z: naz });

  // SOUTH: Fortified Trench & Command Fortress (multi-room bunker + elevated sniper roof)
  addSolid(0, 3.3, compD, 30.0, 0.6, 18.0, 'concrete');
  addSolid(-14.5, 1.65, compD, 1.2, 3.3, 18.0, 'concrete');
  addSolid(14.5, 1.65, compD, 1.2, 3.3, 18.0, 'concrete');
  addSolid(-8.5, 1.65, compD - 8.5, 11.0, 3.3, 1.2, 'concrete');
  addSolid(8.5, 1.65, compD - 8.5, 11.0, 3.3, 1.2, 'concrete');
  addSolid(0, 1.65, compD + 8.5, 22.0, 3.3, 1.2, 'concrete');
  addStairRamp(0, compD + 19.0, 0, -1, 8, 0.45, 1.25, 4.6, 0, 'concrete');
  // Roof sniper battlements
  addSolid(-9, 4.2, compD - 8.4, 8.0, 1.2, 0.8, 'steel');
  addSolid(9, 4.2, compD - 8.4, 8.0, 1.2, 0.8, 'steel');
  addBrickWall(0, compD - 8.5, 3, 2, 'x', 0);
  const [scx, scz] = tx(0, compD);
  explicitPads.push({ id: 'pad_south_bunker', kind: 'medkit', x: scx, y: 0, z: scz });
  const [srx, srz] = tx(-6, compD - 2);
  explicitPads.push({ id: 'pad_south_roof', kind: 'ammo', x: srx, y: 3.6, z: srz });

  // WEST: Canyon Radar Complex & Sniper Catwalk Gallery
  addSolid(-compD, 10.5, 0, 3.6, 21.0, 3.6, 'steel'); // Giant 21m Radar Spire
  addSolid(-compD, 21.6, 0, 11.0, 1.2, 3.2, 'steel'); // Radar dish crossbar
  addSolid(-compD + 8.5, 4.2, 0, 6.2, 0.6, 34.0, 'steel'); // 34m Elevated Sniper Catwalk!
  addSolid(-compD + 8.5, 2.1, -15, 1.4, 4.2, 1.4, 'steel');
  addSolid(-compD + 8.5, 2.1, 15, 1.4, 4.2, 1.4, 'steel');
  addStairRamp(-compD + 8.5, 28.5, 0, -1, 10, 0.45, 1.2, 4.0, 0, 'concrete');
  addSolid(-compD + 11.2, 5.1, -9, 0.8, 1.2, 10.0, 'concrete');
  addSolid(-compD + 11.2, 5.1, 9, 0.8, 1.2, 10.0, 'concrete');
  const [wcx, wcz] = tx(-compD + 8.5, 0);
  explicitPads.push({ id: 'pad_west_catwalk', kind: 'ammo', x: wcx, y: 4.5, z: wcz });

  // EAST: Twin Cooling Monoliths & High-Altitude Sniper Sky-Bridge (6.3m up!)
  addSolid(compD, 8.0, -16, 9.0, 16.0, 9.0, 'steel');
  addSolid(compD, 8.0, 16, 9.0, 16.0, 9.0, 'steel');
  addSolid(compD, 6.0, 0, 6.5, 0.7, 26.0, 'steel'); // Sniper Sky-Bridge connecting both monoliths!
  addSolid(compD - 3.0, 6.95, -6, 0.7, 1.2, 8.5, 'concrete');
  addSolid(compD - 3.0, 6.95, 6, 0.7, 1.2, 8.5, 'concrete');
  addStairRamp(compD + 18.5, 0, -1, 0, 14, 0.45, 1.15, 4.2, 0, 'steel');
  const [ecx, ecz] = tx(compD, 0);
  explicitPads.push({ id: 'pad_east_skybridge', kind: 'overcharge', x: ecx, y: 6.35, z: ecz });

  // 3. SIX SECRET HIDEOUTS & CONCEALED BREACH-VAULTS IN REMOTE FRONTIER SECTORS (±340m to ±445m!)
  const secretCoords: [number, number, number, number, string][] = [
    [-392, -362, 1, 1, 'nw_vault'],
    [388, -378, -1, 1, 'ne_vault'],
    [-374, 392, 1, -1, 'sw_vault'],
    [396, 368, -1, -1, 'se_vault'],
    [-118, -428, 0, 1, 'north_cave'],
    [426, 96, -1, 0, 'east_stash'],
  ];
  for (const [vx, vz, fx, fz, tag] of secretCoords) {
    // Camouflaged enclosed concrete vault (11m x 11m, 4.2m roof, climbable rear rooftop sniper hideout!)
    addSolid(vx, 4.0, vz, 11.4, 0.7, 11.4, 'concrete'); // Roof (also usable as hidden sniper perch!)
    addSolid(vx - 5.2, 2.0, vz, 1.0, 4.0, 11.0, 'concrete');
    addSolid(vx + 5.2, 2.0, vz, 1.0, 4.0, 11.0, 'concrete');
    if (fz !== 0) {
      addSolid(vx, 2.0, vz - fz * 5.2, 11.0, 4.0, 1.0, 'concrete');
      // Concealed breachable false brick wall hiding the secret vault interior!
      addBrickWall(vx, vz + fz * 5.1, 4, 2, 'x', 0);
      addStairRamp(vx - 7.0, vz - fz * 11.0, 0, fz, 9, 0.45, 1.15, 2.6, 0, 'concrete');
    } else {
      addSolid(vx - fx * 5.2, 2.0, vz, 1.0, 4.0, 11.0, 'concrete');
      addBrickWall(vx + fx * 5.1, vz, 4, 2, 'z', 0);
      addStairRamp(vx - fx * 11.0, vz - 7.0, fx, 0, 9, 0.45, 1.15, 2.6, 0, 'concrete');
    }
    // Hidden high-tier stash inside the secret vault (Overcharge + Medkit + Ammo!)
    const [sx1, sz1] = tx(vx, vz);
    const [sx2, sz2] = tx(vx + 2.2, vz - 1.8);
    explicitPads.push({ id: `pad_secret_${tag}_oc`, kind: 'overcharge', x: sx1, y: 0, z: sz1 });
    explicitPads.push({ id: `pad_secret_${tag}_med`, kind: 'medkit', x: sx2, y: 0, z: sz2 });
    addBlock(vx - 2.4, 0.6, vz + 1.8, 1.25, 1.2, 1.25, 'wood');
    addBlock(vx + 2.4, 0.66, vz + 2.2, 0.84, 1.32, 0.84, 'barrel');
  }

  // 4. TEN CAMOUFLAGED SNIPER BLINDS & RUINED PILLBOX HIDEOUTS ACROSS THE 1000x1000m PLAINS
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + randRange(-0.12, 0.12);
    const dist = i % 2 === 0 ? randRange(168, 225) : randRange(310, 395);
    const bx = Math.cos(ang) * dist;
    const bz = Math.sin(ang) * dist;
    const [wx, wz] = tx(bx, bz);
    if (!overlapsAnyBox(wx, wz, 10, 10, 4.0)) {
      // Hollow pillbox sniper blind: side walls + low front firing slit + roof + open rear escape!
      addSolid(bx - 3.6, 1.5, bz, 0.9, 3.0, 7.0, 'concrete');
      addSolid(bx + 3.6, 1.5, bz, 0.9, 3.0, 7.0, 'concrete');
      addSolid(bx, 0.58, bz - 3.1, 6.4, 1.16, 0.85, 'concrete'); // Chest-high front sniper ledge
      addSolid(bx, 2.55, bz - 3.1, 6.4, 0.9, 0.85, 'concrete');  // Upper visor creating a dark sniper slit!
      addSolid(bx, 3.2, bz, 8.2, 0.55, 7.4, i % 3 === 0 ? 'steel' : 'concrete');
      addBlock(bx + 4.8, 0.66, bz - 2.0, 0.84, 1.32, 0.84, 'barrel', true);
    }
  }

  // 5. OPEN-WORLD RUINED OUTPOST WALLS & TACTICAL SNIPER COVER SLABS (24 scattered landmarks)
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2 + randRange(-0.1, 0.1);
    const dist = randRange(75, 455);
    const rx = Math.cos(ang) * dist;
    const rz = Math.sin(ang) * dist;
    const rw = randRange(4.5, 11.5);
    const rd = randRange(2.2, 5.8);
    const rh = randRange(2.6, 7.2);
    const [wx, wz] = tx(rx, rz);
    const [ww, wd] = twd(rw, rd);
    if (!overlapsAnyBox(wx, wz, ww, wd, 3.5)) {
      addSolid(rx, rh / 2, rz, rw, rh, rd, i % 3 === 0 ? 'steel' : 'concrete');
    }
  }

  // 6. HIGH-VELOCITY 16-PAD OPEN-WORLD FAST-TRAVEL JUMP PAD NETWORK!
  // Citadel outbound launchers toward the 4 Cardinal Compounds
  addJumpPad(0, -40, 0, -26.0, 18.5);
  addJumpPad(0, 40, 0, 26.0, 18.5);
  addJumpPad(-40, 0, -26.0, 0, 18.5);
  addJumpPad(40, 0, 26.0, 0, 18.5);
  // Mid-highway relay boosters (chain straight to 255m Compounds & back!)
  addJumpPad(0, -145, 0, -24.0, 18.0);
  addJumpPad(0, 145, 0, 24.0, 18.0);
  addJumpPad(-145, 0, -24.0, 0, 18.0);
  addJumpPad(145, 0, 24.0, 0, 18.0);
  // Return express pads at the 4 Cardinal Compounds launching toward Citadel
  addJumpPad(18, -compD + 16, 0, 25.0, 18.5);
  addJumpPad(-18, compD - 16, 0, -25.0, 18.5);
  addJumpPad(-compD + 22, -16, 25.0, 0, 18.5);
  addJumpPad(compD - 22, 16, -25.0, 0, 18.5);

  // --- DYNAMICALLY SHUFFLED BARRIERS, CRATES & BARRELS ACROSS THE 1000x1000m WORLD ---
  const barrierTarget = randInt(28, 36);
  for (let i = 0; i < barrierTarget * 3 && destructibles.length < 185; i++) {
    const span = i < 16 ? 48 : i < 42 ? 220 : 440;
    const bx = randRange(-span, span);
    const bz = randRange(-span, span);
    const horiz = rng() < 0.5;
    addBlock(bx, 0.62, bz, horiz ? 3.2 : 0.85, 1.24, horiz ? 0.85 : 3.2, 'concrete', true);
  }

  const crateClusters = randInt(28, 36);
  for (let i = 0; i < crateClusters; i++) {
    const span = i < 10 ? 48 : i < 22 ? 240 : 440;
    const cx = randRange(-span, span);
    const cz = randRange(-span, span);
    const [wx, wz] = tx(cx, cz);
    if (!overlapsAnyBox(wx, wz, 1.4, 1.4, 0.9)) {
      addBlock(cx, 0.6, cz, 1.25, 1.2, 1.25, 'wood', false);
      if (rng() < 0.4) {
        addBlock(cx, 1.8, cz, 1.2, 1.2, 1.2, 'wood', false);
      }
    }
  }

  const barrelCount = extraBarrels ? 52 : randInt(34, 42);
  let placedBarrels = 0;
  for (let attempts = 0; attempts < 180 && placedBarrels < barrelCount; attempts++) {
    const span = placedBarrels < 14 ? 52 : placedBarrels < 26 ? 240 : 440;
    const bx = randRange(-span, span);
    const bz = randRange(-span, span);
    const [wx, wz] = tx(bx, bz);
    if (Math.hypot(wx, wz) > 8.0 && !overlapsAnyBox(wx, wz, 1.1, 1.1, 0.9)) {
      addBlock(bx, 0.66, bz, 0.82, 1.32, 0.82, 'barrel', false);
      placedBarrels++;
    }
  }

  const spawns: SpawnPoint[] = [
    { x: 0, y: 0.48, z: 2.2, yaw: 0 },
    { x: -2.2, y: 0.48, z: 0, yaw: Math.PI / 2 },
    { x: 2.2, y: 0.48, z: 0, yaw: -Math.PI / 2 },
    { x: 0, y: 0.48, z: -2.2, yaw: Math.PI },
    { x: -2.0, y: 0.48, z: 2.0, yaw: -Math.PI * 0.25 },
    { x: 2.0, y: 0.48, z: -2.0, yaw: Math.PI * 0.75 },
  ];

  // 20 Open-World Breach Gates: 4 inner rifts (64m) + 8 mid-frontier rifts (195m) + 8 deep-frontier gates (430m)
  const gOff = randRange(-10.0, 10.0);
  const breachGates: BreachGateDef[] = [
    // Inner ring rifts (immediate pressure at Citadel)
    { id: 'gate_in_n', label: 'INNER NORTH RIFT', x: gOff, z: -64, dirX: 0, dirZ: 1 },
    { id: 'gate_in_s', label: 'INNER SOUTH RIFT', x: -gOff, z: 64, dirX: 0, dirZ: -1 },
    { id: 'gate_in_w', label: 'INNER WEST RIFT', x: -64, z: -gOff, dirX: 1, dirZ: 0 },
    { id: 'gate_in_e', label: 'INNER EAST RIFT', x: 64, z: gOff, dirX: -1, dirZ: 0 },
    // Mid-frontier rifts (surround Watchtowers & Compounds)
    { id: 'gate_mid_n', label: 'VIADUCT RIFT', x: gOff, z: -195, dirX: 0, dirZ: 1 },
    { id: 'gate_mid_s', label: 'TRENCH RIFT', x: -gOff, z: 195, dirX: 0, dirZ: -1 },
    { id: 'gate_mid_w', label: 'RADAR RIFT', x: -195, z: -gOff, dirX: 1, dirZ: 0 },
    { id: 'gate_mid_e', label: 'REACTOR RIFT', x: 195, z: gOff, dirX: -1, dirZ: 0 },
    { id: 'gate_mid_nw', label: 'NW TOWER RIFT', x: -198, z: -198, dirX: 0.7, dirZ: 0.7 },
    { id: 'gate_mid_ne', label: 'NE TOWER RIFT', x: 198, z: -198, dirX: -0.7, dirZ: 0.7 },
    { id: 'gate_mid_sw', label: 'SW TOWER RIFT', x: -198, z: 198, dirX: 0.7, dirZ: -0.7 },
    { id: 'gate_mid_se', label: 'SE TOWER RIFT', x: 198, z: 198, dirX: -0.7, dirZ: -0.7 },
    // Deep-frontier horizon breach monoliths (outer 430m wilds)
    { id: 'gate_n', label: 'NORTH FRONTIER', x: gOff, z: -435, dirX: 0, dirZ: 1 },
    { id: 'gate_s', label: 'SOUTH FRONTIER', x: -gOff, z: 435, dirX: 0, dirZ: -1 },
    { id: 'gate_w', label: 'WEST FRONTIER', x: -435, z: -gOff, dirX: 1, dirZ: 0 },
    { id: 'gate_e', label: 'EAST FRONTIER', x: 435, z: gOff, dirX: -1, dirZ: 0 },
    { id: 'gate_nw', label: 'NW DEEP WASTES', x: -345, z: -345, dirX: 0.7, dirZ: 0.7 },
    { id: 'gate_ne', label: 'NE DEEP WASTES', x: 345, z: -345, dirX: -0.7, dirZ: 0.7 },
    { id: 'gate_sw', label: 'SW DEEP WASTES', x: -345, z: 345, dirX: 0.7, dirZ: -0.7 },
    { id: 'gate_se', label: 'SE DEEP WASTES', x: 345, z: 345, dirX: -0.7, dirZ: -0.7 },
  ];

  const floorHeightForPad = (x: number, z: number): number => {
    let maxY = 0;
    for (const s of solids) {
      if (Math.abs(x - s.x) <= s.w / 2 && Math.abs(z - s.z) <= s.d / 2) {
        const top = s.y + s.h / 2;
        if (top <= 1.6 && top > maxY) maxY = top;
      }
    }
    return maxY;
  };
  const isBlockedTall = (x: number, z: number): boolean => {
    for (const s of solids) {
      if (s.y + s.h / 2 > 1.6 && s.y - s.h / 2 < 2.4 && Math.abs(x - s.x) <= s.w / 2 + 0.9 && Math.abs(z - s.z) <= s.d / 2 + 0.9) {
        return true;
      }
    }
    for (const b of destructibles) {
      if (Math.abs(x - b.x) <= b.w / 2 + 0.8 && Math.abs(z - b.z) <= b.d / 2 + 0.8) {
        return true;
      }
    }
    return false;
  };

  const pickupPads: PickupPadDef[] = [
    { id: 'pad_center', kind: 'overcharge', x: 0, y: 0.48, z: 0 },
    ...explicitPads,
  ];
  const padSpecs: { kind: PickupKind; minR: number; maxR: number }[] = [
    // Inner citadel ring
    { kind: 'medkit', minR: 16, maxR: 34 },
    { kind: 'ammo', minR: 16, maxR: 34 },
    { kind: 'medkit', minR: 16, maxR: 34 },
    { kind: 'ammo', minR: 16, maxR: 34 },
    // Mid-frontier open plains
    { kind: 'ammo', minR: 85, maxR: 190 },
    { kind: 'medkit', minR: 85, maxR: 190 },
    { kind: 'ammo', minR: 85, maxR: 190 },
    { kind: 'medkit', minR: 85, maxR: 190 },
    // Outer wilderness exploration pads
    { kind: 'ammo', minR: 260, maxR: 420 },
    { kind: 'medkit', minR: 260, maxR: 420 },
    { kind: 'ammo', minR: 260, maxR: 420 },
    { kind: 'medkit', minR: 260, maxR: 420 },
  ];
  for (let i = 0; i < padSpecs.length; i++) {
    const ps = padSpecs[i];
    const baseAng = (i / padSpecs.length) * Math.PI * 2 + rng() * 0.35;
    let placed = false;
    for (let tryR = 0; tryR < 8 && !placed; tryR++) {
      const r = randRange(ps.minR, ps.maxR);
      const px = Math.round(Math.cos(baseAng + tryR * 0.22) * r * 10) / 10;
      const pz = Math.round(Math.sin(baseAng + tryR * 0.22) * r * 10) / 10;
      if (!isBlockedTall(px, pz)) {
        pickupPads.push({
          id: `pad_${i}`,
          kind: ps.kind,
          x: px,
          y: floorHeightForPad(px, pz),
          z: pz,
        });
        placed = true;
      }
    }
  }

  return {
    biome,
    seed: safeSeed,
    layoutName,
    halfSize: ARENA_HALF_SIZE,
    solids,
    destructibles,
    spawns,
    breachGates,
    jumpPads,
    pickupPads,
  };
}

// --- RANKING MATH ---
export interface RankInfo {
  tier: RankTier;
  color: string;
  minRp: number;
  nextRp: number;
  progress: number;
}

const RANK_THRESHOLDS: { tier: RankTier; minRp: number; nextRp: number; color: string }[] = [
  { tier: 'BRONZE', minRp: 0, nextRp: 1000, color: '#CD7F32' },
  { tier: 'SILVER', minRp: 1000, nextRp: 1400, color: '#CBD5E1' },
  { tier: 'GOLD', minRp: 1400, nextRp: 1800, color: '#F59E0B' },
  { tier: 'PLATINUM', minRp: 1800, nextRp: 2200, color: '#38BDF8' },
  { tier: 'DIAMOND', minRp: 2200, nextRp: 2600, color: '#818CF8' },
  { tier: 'ACE', minRp: 2600, nextRp: 3200, color: '#F43F5E' },
];

export function getRankFromRp(rp: number): RankInfo {
  const safeRp = Math.max(0, Math.round(rp));
  for (let i = RANK_THRESHOLDS.length - 1; i >= 0; i--) {
    const t = RANK_THRESHOLDS[i];
    if (safeRp >= t.minRp) {
      const span = Math.max(1, t.nextRp - t.minRp);
      const progress = Math.min(1, Math.max(0, (safeRp - t.minRp) / span));
      return {
        tier: t.tier,
        color: t.color,
        minRp: t.minRp,
        nextRp: t.nextRp,
        progress,
      };
    }
  }
  return { ...RANK_THRESHOLDS[0], progress: 0 };
}

// --- NETWORK ENTITIES ---
export interface NetworkPlayer {
  id: string;
  callsign: string;
  isBot: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  crouch: boolean;
  weapon: WeaponId;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  alive: boolean;
  downed?: boolean;
  downedTimer?: number;
  reviveProgress?: number;
  scrap: number;
  overdriveCharge: number; // 0..100
  overdriveActive: boolean;
  rerollsLeft: number;
  kills: number;
  deaths: number;
  headshots: number;
  blocksDestroyed: number;
  shotsFired: number;
  shotsHit: number;
  streak: number;
  bestStreak: number;
  color: string;
  rp: number;
  tier: RankTier;
  upgrades: PlayerUpgradeStacks;
  upgradePicked: boolean;
  tacticalPerk?: TacticalPerkId;
}

export interface NetworkMonster {
  id: string;
  evolutionTier: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
  attacking: boolean;
  isBoss?: boolean;
  slowed?: boolean;
  weakpointsLeft?: number;
  slamCharging?: boolean;
  slamChargeProgress?: number; // 0..1
}

export interface NetworkTurret {
  id: string;
  kind: GuardKind;
  ownerId: string;
  ownerName: string;
  level: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  hp: number;
  maxHp: number;
}

export interface NetworkScrapShard {
  id: string;
  x: number;
  y: number;
  z: number;
  value: number;
  isRelic?: boolean;
}

export interface SupplyBeaconState {
  active: boolean;
  x: number;
  z: number;
  progress: number; // 0..1
  timeLeft: number;
}

export interface TacticalPing {
  id: string;
  byName: string;
  label: string;
  x: number;
  y: number;
  z: number;
  color: string;
  ttl: number;
}

export type PickupKind = 'medkit' | 'ammo' | 'overcharge';

export interface PickupItem {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  z: number;
  active: boolean;
}

export interface HitClaim {
  kind: 'monster' | 'block';
  id: string;
  headshot?: boolean;
  weakpoint?: boolean;
  damage: number;
  point: [number, number, number];
}

export interface KillFeedItem {
  id: string;
  killerId: string;
  killerName: string;
  victimId: string;
  victimName: string;
  weapon: WeaponId | 'grenade' | 'barrel' | 'turret' | 'monster' | 'tesla' | 'barrier';
  headshot: boolean;
  timestamp: number;
}

export interface ScoreboardEntry {
  id: string;
  callsign: string;
  isBot: boolean;
  kills: number;
  deaths: number;
  headshots: number;
  blocksDestroyed: number;
  accuracy: number;
  rp: number;
  tier: RankTier;
  rpDelta?: number;
  creditsEarned?: number;
}

export interface PlayerProfileStats {
  callsign: string;
  rp: number;
  tier: RankTier;
  ironCredits: number;
  unlockedWeapons: WeaponId[];
  loadout: WeaponId[];
  unlockedSkins?: WeaponSkinId[];
  equippedSkins?: Partial<Record<WeaponId, WeaponSkinId>>;
  unlockedPerks?: TacticalPerkId[];
  equippedPerk?: TacticalPerkId;
  skills: PermanentSkillLevels;
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
  shotsFired: number;
  shotsHit: number;
  blocksDestroyed: number;
  bestStreak: number;
  highestWave?: number;
  dailyBestWave?: number;
  dailyDateKey?: string;
  completedChapters?: number[];
  lastPlayed: number;
  updatedAt?: number;
}

export function normalizeCallsign(raw: string): string {
  const cleaned = String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 14);
  return cleaned.length >= 2 ? cleaned : 'OPERATIVE';
}

export interface DailyLeaderboardEntry {
  callsign: string;
  tier: RankTier;
  waveReached: number;
  kills: number;
  dateKey: string;
  timestamp: number;
}

export interface MatchHistoryRecord {
  id: string;
  timestamp: number;
  roomId: string;
  biome?: BiomeId;
  isDaily?: boolean;
  winnerCallsign: string;
  waveReached?: number;
  durationSec: number;
  participants: {
    callsign: string;
    isBot: boolean;
    kills: number;
    deaths: number;
    headshots: number;
    blocksDestroyed: number;
    accuracy: number;
    placement: number;
    rpDelta: number;
  }[];
}

export type MatchPhase = 'playing' | 'upgrade_draft' | 'game_over';

export type HazardKind = 'radiation' | 'gravity_shift' | 'ion_surge';

export interface EnvironmentalHazard {
  id: string;
  kind: HazardKind;
  x: number;
  z: number;
  radius: number;
  phase: 'warning' | 'active';
  timeLeft: number;
  duration: number;
  gravityMult?: number;
}

export interface HazardSpec {
  kind: HazardKind;
  name: string;
  shortName: string;
  warningText: string;
  activeText: string;
  accent: string;
  radius: number;
  warningDuration: number;
  activeDuration: number;
}

export const HAZARD_SPECS: Record<HazardKind, HazardSpec> = {
  radiation: {
    kind: 'radiation',
    name: 'RADIATION ZONE',
    shortName: 'RADIATION',
    warningText: 'RADIATION FALLOUT DETECTED — RELOCATE!',
    activeText: 'TOXIC RADIATION — LEAVE ZONE TO AVOID BURN',
    accent: '#84CC16',
    radius: 8.5,
    warningDuration: 3.0,
    activeDuration: 16.0,
  },
  gravity_shift: {
    kind: 'gravity_shift',
    name: 'GRAVITY SHIFT',
    shortName: 'LOW-G FLUX',
    warningText: 'GRAVITIC ANOMALY FORMING — BRACE FOR LOW-G!',
    activeText: 'LOW-G FLUX FIELD — HIGH JUMPS & AIR CONTROL',
    accent: '#A855F7',
    radius: 14.5,
    warningDuration: 2.6,
    activeDuration: 15.0,
  },
  ion_surge: {
    kind: 'ion_surge',
    name: 'ION SURGE',
    shortName: 'ION SURGE',
    warningText: 'ION STORM TARGETING SECTOR — CLEAR AREA!',
    activeText: 'PERIODIC LIGHTNING DISCHARGES — KEEP MOVING',
    accent: '#38BDF8',
    radius: 7.5,
    warningDuration: 3.0,
    activeDuration: 12.5,
  },
};

// --- DYNAMIC PERIODIC WEATHER SYSTEM (VISIBILITY, MOVEMENT SPEED & SURVIVAL DEPTH) ---
export type WeatherKind =
  | 'clear'
  | 'sandstorm'
  | 'acid_rain'
  | 'blizzard'
  | 'ash_storm'
  | 'ion_storm';

export interface WeatherState {
  kind: WeatherKind;
  intensity: number; // 0..1 smooth ramp
  timeLeft: number; // seconds remaining in current weather phase
  windX: number; // normalized wind direction X (-1..1)
  windZ: number; // normalized wind direction Z (-1..1)
}

export interface WeatherSpec {
  kind: WeatherKind;
  name: string;
  shortName: string;
  alertText: string;
  effectLabel: string;
  accent: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  speedMult: number;
  frictionMult: number;
  sunIntensityMult: number;
  particleColor: string;
  precipitation: 'none' | 'rain' | 'storm';
  corrosive: boolean;
}

export const WEATHER_SPECS: Record<WeatherKind, WeatherSpec> = {
  clear: {
    kind: 'clear',
    name: 'CLEAR SKIES',
    shortName: 'CLEAR',
    alertText: 'SKIES CLEARING — FULL VISIBILITY & NORMAL FOOTING',
    effectLabel: '100% VIS · 100% SPD',
    accent: '#94A3B8',
    fogColor: '#A97553',
    fogNear: 115,
    fogFar: 580,
    speedMult: 1.0,
    frictionMult: 1.0,
    sunIntensityMult: 1.0,
    particleColor: '#FFCF70',
    precipitation: 'none',
    corrosive: false,
  },
  sandstorm: {
    kind: 'sandstorm',
    name: 'SANDSTORM',
    shortName: 'SANDSTORM',
    alertText: 'SEVERE SANDSTORM ROLLING IN — LOW VISIBILITY & HEAVY WIND DRAG!',
    effectLabel: 'LOW VIS · -20% SPD',
    accent: '#F59E0B',
    fogColor: '#9A6332',
    fogNear: 14,
    fogFar: 88,
    speedMult: 0.8,
    frictionMult: 0.92,
    sunIntensityMult: 0.68,
    particleColor: '#E8A85A',
    precipitation: 'storm',
    corrosive: false,
  },
  acid_rain: {
    kind: 'acid_rain',
    name: 'ACID RAIN',
    shortName: 'ACID RAIN',
    alertText: 'CORROSIVE ACID RAIN — SEEK OVERHEAD COVER! STALKERS +12% VULNERABLE!',
    effectLabel: 'ACID · -14% SPD · +12% DMG',
    accent: '#84CC16',
    fogColor: '#2B4828',
    fogNear: 24,
    fogFar: 132,
    speedMult: 0.86,
    frictionMult: 0.84,
    sunIntensityMult: 0.62,
    particleColor: '#A3E635',
    precipitation: 'rain',
    corrosive: true,
  },
  blizzard: {
    kind: 'blizzard',
    name: 'CRYO BLIZZARD',
    shortName: 'BLIZZARD',
    alertText: 'WHITEOUT BLIZZARD — SEVERE FOG, ICY SLIDES & CHILLED MOVEMENT!',
    effectLabel: 'WHITEOUT · -22% SPD · ICE',
    accent: '#38BDF8',
    fogColor: '#7EA5BF',
    fogNear: 18,
    fogFar: 98,
    speedMult: 0.78,
    frictionMult: 0.62,
    sunIntensityMult: 0.72,
    particleColor: '#E0F2FE',
    precipitation: 'storm',
    corrosive: false,
  },
  ash_storm: {
    kind: 'ash_storm',
    name: 'VOLCANIC ASHFALL',
    shortName: 'ASHFALL',
    alertText: 'VOLCANIC ASH STORM — THICK SOOT HAZE & HEAVY FOOTING!',
    effectLabel: 'ASH HAZE · -16% SPD',
    accent: '#F97316',
    fogColor: '#4A241B',
    fogNear: 22,
    fogFar: 118,
    speedMult: 0.84,
    frictionMult: 0.9,
    sunIntensityMult: 0.58,
    particleColor: '#FB923C',
    precipitation: 'storm',
    corrosive: false,
  },
  ion_storm: {
    kind: 'ion_storm',
    name: 'ION SQUALL',
    shortName: 'ION STORM',
    alertText: 'ELECTROMAGNETIC ION SQUALL — OVERCHARGED +14% SPRINT SPEED!',
    effectLabel: 'SQUALL · +14% SPD',
    accent: '#22D3EE',
    fogColor: '#16314A',
    fogNear: 28,
    fogFar: 145,
    speedMult: 1.14,
    frictionMult: 1.06,
    sunIntensityMult: 0.66,
    particleColor: '#67E8F9',
    precipitation: 'rain',
    corrosive: false,
  },
};

export const DEFAULT_WEATHER_STATE: WeatherState = {
  kind: 'clear',
  intensity: 0,
  timeLeft: 32,
  windX: 0.75,
  windZ: 0.45,
};

export type ClientMessage =
  | {
      type: 'join';
      callsign: string;
      roomId: string;
      botsEnabled: boolean;
      biome?: BiomeId;
      isDaily?: boolean;
      loadout?: WeaponId[];
      tacticalPerk?: TacticalPerkId;
      storyChapterId?: number;
      savedProfile?: Partial<PlayerProfileStats>;
    }
  | {
      type: 'mission_claim';
      missionId: string;
      rewardCredits?: number;
      rewardScrap?: number;
    }
  | {
      type: 'state';
      x: number;
      y: number;
      z: number;
      yaw: number;
      pitch: number;
      crouch: boolean;
      weapon: WeaponId;
    }
  | {
      type: 'fire';
      weapon: WeaponId;
      origin: [number, number, number];
      endPoint: [number, number, number];
      hits: HitClaim[];
    }
  | {
      type: 'grenade_explode';
      x: number;
      y: number;
      z: number;
      cluster?: boolean;
    }
  | {
      type: 'choose_upgrade';
      upgradeId: UpgradeId;
    }
  | { type: 'reroll_draft' }
  | {
      type: 'deploy_turret';
      kind: GuardKind;
      x: number;
      y: number;
      z: number;
      yaw?: number;
    }
  | {
      type: 'fortify_block';
      blockId: string;
    }
  | { type: 'activate_overdrive' }
  | {
      type: 'ping_location';
      x: number;
      y: number;
      z: number;
      label: string;
    }
  | {
      type: 'revive_ally';
      targetId: string;
    }
  | { type: 'slide_pulse'; x: number; y: number; z: number }
  | { type: 'respawn_request' }
  | { type: 'pause_state'; paused: boolean }
  | { type: 'ping'; t: number };

export type ServerMessage =
  | {
      type: 'welcome';
      playerId: string;
      roomId: string;
      biome: BiomeId;
      mapSeed: number;
      mapLayoutName: string;
      isDaily: boolean;
      dailyTitle?: string;
      dailySubtitle?: string;
      gravityMult: number;
      shotgunDmgMult: number;
      extraBarrels: boolean;
      wave: number;
      monstersRemaining: number;
      monstersTotal: number;
      matchPhase: MatchPhase;
      draftTimeLeft: number;
      draftChoices: UpgradeId[];
      blocks: DestructibleBlockState[];
      players: NetworkPlayer[];
      monsters: NetworkMonster[];
      turrets: NetworkTurret[];
      pickups: PickupItem[];
      scrapShards: NetworkScrapShard[];
      supplyBeacon: SupplyBeaconState;
      hazards: EnvironmentalHazard[];
      activeGates: string[];
      spawn: SpawnPoint;
      permanentSkills?: PermanentSkillLevels;
      storyChapterId?: number;
      storyTargetWaves?: number;
      weather?: WeatherState;
    }
  | {
      type: 'snapshot';
      players: NetworkPlayer[];
      monsters: NetworkMonster[];
      turrets: NetworkTurret[];
      pickups: PickupItem[];
      scrapShards: NetworkScrapShard[];
      supplyBeacon: SupplyBeaconState;
      hazards: EnvironmentalHazard[];
      activeGates: string[];
      wave: number;
      monstersRemaining: number;
      monstersTotal: number;
      matchPhase: MatchPhase;
      draftTimeLeft: number;
      onlineCount: number;
      paused?: boolean;
      weather?: WeatherState;
    }
  | {
      type: 'weather_change';
      weather: WeatherState;
    }
  | {
      type: 'wave_start';
      wave: number;
      evolutionName: string;
      evolutionSubtitle: string;
      monstersTotal: number;
      activeGates: string[];
      blocks?: DestructibleBlockState[];
    }
  | {
      type: 'breach_telegraph';
      gateIds: string[];
      seconds: number;
    }
  | {
      type: 'upgrade_draft';
      waveCleared: number;
      nextWave: number;
      nextEvolutionName: string;
      nextEvolutionSubtitle: string;
      choices: UpgradeId[];
      draftTimeLeft: number;
      rerollsLeft: number;
    }
  | {
      type: 'upgrade_applied';
      playerId: string;
      upgradeId: UpgradeId;
      upgrades: PlayerUpgradeStacks;
      hp: number;
      maxHp: number;
      shield: number;
      maxShield: number;
      bonusGrenades: number;
      refillAmmo: boolean;
      synergyUnlocked?: SynergyId;
    }
  | {
      type: 'shot';
      shooterId: string;
      weapon: WeaponId | 'turret' | 'plasma';
      origin: [number, number, number];
      endPoint: [number, number, number];
      napalm?: boolean;
    }
  | {
      type: 'tesla_arc';
      points: [number, number, number][];
    }
  | {
      type: 'boss_slam';
      x: number;
      y: number;
      z: number;
      radius: number;
    }
  | {
      type: 'block_update';
      id: string;
      hp: number;
      maxHp?: number;
      material?: BlockMaterialType;
      destroyed: boolean;
      byId: string;
      fortified?: boolean;
    }
  | {
      type: 'explosion';
      x: number;
      y: number;
      z: number;
      radius: number;
      causeId: string;
      destroyedBlocks: string[];
      color?: string;
    }
  | {
      type: 'hit_confirm';
      targetId: string;
      damage: number;
      headshot: boolean;
      weakpoint?: boolean;
      killed: boolean;
      targetName: string;
      multiKill: number;
      streak: number;
      hitPos?: [number, number, number];
      victimColor?: string;
      splashHit?: boolean;
      dismember?: boolean;
      gibBurst?: 'standard' | 'headpop' | 'obliterate';
    }
  | {
      type: 'monster_gib';
      x: number;
      y: number;
      z: number;
      scale: number;
      kind: 'standard' | 'headpop' | 'obliterate';
      isBoss: boolean;
      killerId: string;
      accentColor: string;
      bodyColor?: string;
      evolutionTier?: number;
      dirX?: number;
      dirZ?: number;
    }
  | {
      type: 'scrap_collected';
      shardId: string;
      playerId: string;
      amount: number;
      newScrap: number;
      isRelic?: boolean;
    }
  | {
      type: 'beacon_event';
      status: 'spawned' | 'captured';
      x: number;
      z: number;
      repairedBlocks?: DestructibleBlockState[];
    }
  | {
      type: 'hazard_event';
      status: 'warning' | 'active' | 'ended' | 'pulse';
      hazard: EnvironmentalHazard;
    }
  | {
      type: 'ping_broadcast';
      ping: TacticalPing;
    }
  | {
      type: 'overdrive_state';
      playerId: string;
      active: boolean;
      duration: number;
    }
  | {
      type: 'pickup_collected';
      pickupId: string;
      kind: PickupKind;
      playerId: string;
      newHp: number;
      newShield: number;
      bonusGrenade: boolean;
    }
  | {
      type: 'damaged';
      amount: number;
      fromX: number;
      fromZ: number;
      attackerName: string;
      hp: number;
      shield: number;
      shieldBroken: boolean;
      killed: boolean;
      downed?: boolean;
    }
  | {
      type: 'respawn';
      spawn: SpawnPoint;
      hp: number;
      shield: number;
      revivedBy?: string;
    }
  | {
      type: 'kill_feed';
      item: KillFeedItem;
    }
  | {
      type: 'match_end';
      winnerName: string;
      waveReached: number;
      scoreboard: ScoreboardEntry[];
      yourRpDelta: number;
      yourCreditsEarned: number;
      newRp: number;
      newCredits: number;
      newTier: RankTier;
      nextRoundIn: number;
      storyVictory?: boolean;
      storyChapterId?: number;
      nextChapterId?: number;
    }
  | {
      type: 'story_comm';
      speaker: string;
      text: string;
      accent?: string;
      mood?: 'info' | 'urgent' | 'victory';
      chapterId: number;
    }
  | {
      type: 'mission_rewarded';
      missionId: string;
      creditsEarned: number;
      scrapEarned: number;
      newCredits: number;
      newScrap: number;
    }
  | {
      type: 'match_reset';
      mapSeed: number;
      mapLayoutName: string;
      blocks: DestructibleBlockState[];
      pickups: PickupItem[];
      wave: number;
      spawn: SpawnPoint;
      permanentSkills?: PermanentSkillLevels;
      upgrades?: PlayerUpgradeStacks;
      scrap?: number;
      hp?: number;
      maxHp?: number;
      shield?: number;
      maxShield?: number;
      rerollsLeft?: number;
    }
  | { type: 'pong'; t: number };
