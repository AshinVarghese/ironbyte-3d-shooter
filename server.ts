import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ALL_WEAPON_IDS,
  ARENA_HALF_SIZE,
  BIOMES,
  DEFAULT_LOADOUT,
  DEFAULT_TACTICAL_PERK,
  DEFAULT_UNLOCKED_PERKS,
  GUARD_SPECS,
  HAZARD_SPECS,
  MISSION_CATALOG,
  PERMANENT_SKILLS,
  PERMANENT_SKILL_IDS,
  STORY_CHAPTERS,
  TACTICAL_PERKS,
  TACTICAL_PERK_IDS,
  UPGRADES,
  UPGRADE_IDS,
  WEAPONS,
  WEAPON_SKINS,
  WEAPON_SKIN_IDS,
  WEATHER_SPECS,
  DEFAULT_WEATHER_STATE,
  generateArenaLayout,
  getActiveSynergies,
  getDailyChallenge,
  getEvolutionForWave,
  getRankFromRp,
  getStoryChapter,
  normalizeCallsign,
} from './shared/protocol.ts';
import type {
  ArenaLayout,
  BiomeId,
  BlockMaterialType,
  ClientMessage,
  DailyChallengeDef,
  DailyLeaderboardEntry,
  DestructibleBlockDef,
  DestructibleBlockState,
  EnvironmentalHazard,
  GuardKind,
  HazardKind,
  HitClaim,
  KillFeedItem,
  MatchHistoryRecord,
  MatchPhase,
  NetworkMonster,
  NetworkPlayer,
  NetworkScrapShard,
  NetworkTurret,
  PermanentSkillId,
  WeatherKind,
  WeatherState,
  PickupItem,
  PickupKind,
  PlayerProfileStats,
  PlayerUpgradeStacks,
  ScoreboardEntry,
  ServerMessage,
  SpawnPoint,
  SupplyBeaconState,
  SynergyId,
  TacticalPerkId,
  UpgradeId,
  WeaponId,
  WeaponSkinId,
} from './shared/protocol.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// --- PERSISTENT SURVIVOR RANKING, ARMORY & DAILY CHALLENGE STORE ---
interface RankingsStore {
  profiles: Record<string, PlayerProfileStats>;
  matches: MatchHistoryRecord[];
  dailyRuns: DailyLeaderboardEntry[];
}

const DATA_DIR = path.join(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'rankings.json');

const SEED_PROFILES: PlayerProfileStats[] = [
  {
    callsign: 'KESTREL',
    rp: 2340,
    tier: 'DIAMOND',
    ironCredits: 420,
    unlockedWeapons: [...DEFAULT_LOADOUT, 'plasma', 'sawedoff'],
    loadout: ['plasma', 'sawedoff', 'marksman', 'pistol'],
    skills: { combat_boots: 2, field_engineer: 2, tactical_reroll: 1, reinforced_plating: 2 },
    matches: 22,
    wins: 14,
    kills: 842,
    deaths: 31,
    headshots: 314,
    shotsFired: 5120,
    shotsHit: 2560,
    blocksDestroyed: 312,
    bestStreak: 48,
    highestWave: 9,
    lastPlayed: Date.now() - 1000 * 60 * 38,
  },
  {
    callsign: 'VULCAN',
    rp: 1920,
    tier: 'PLATINUM',
    ironCredits: 310,
    unlockedWeapons: [...DEFAULT_LOADOUT, 'minigun'],
    loadout: ['carbine', 'shotgun', 'minigun', 'pistol'],
    skills: { combat_boots: 1, field_engineer: 2, tactical_reroll: 1, reinforced_plating: 1 },
    matches: 18,
    wins: 10,
    kills: 618,
    deaths: 28,
    headshots: 192,
    shotsFired: 4380,
    shotsHit: 1862,
    blocksDestroyed: 486,
    bestStreak: 36,
    highestWave: 7,
    lastPlayed: Date.now() - 1000 * 60 * 95,
  },
  {
    callsign: 'COBALT',
    rp: 1580,
    tier: 'GOLD',
    ironCredits: 195,
    unlockedWeapons: [...DEFAULT_LOADOUT, 'sawedoff'],
    loadout: ['carbine', 'sawedoff', 'marksman', 'pistol'],
    skills: { combat_boots: 1, field_engineer: 1 },
    matches: 14,
    wins: 7,
    kills: 414,
    deaths: 24,
    headshots: 136,
    shotsFired: 3140,
    shotsHit: 1290,
    blocksDestroyed: 214,
    bestStreak: 27,
    highestWave: 6,
    lastPlayed: Date.now() - 1000 * 60 * 180,
  },
  {
    callsign: 'BRICKWORK',
    rp: 1210,
    tier: 'SILVER',
    ironCredits: 140,
    unlockedWeapons: [...DEFAULT_LOADOUT],
    loadout: [...DEFAULT_LOADOUT],
    skills: { reinforced_plating: 1 },
    matches: 11,
    wins: 4,
    kills: 266,
    deaths: 19,
    headshots: 71,
    shotsFired: 2220,
    shotsHit: 814,
    blocksDestroyed: 390,
    bestStreak: 19,
    highestWave: 4,
    lastPlayed: Date.now() - 1000 * 60 * 420,
  },
];

function hydrateProfile(raw: Partial<PlayerProfileStats>, callsign: string): PlayerProfileStats {
  const unlocked: WeaponId[] = Array.isArray(raw.unlockedWeapons) && raw.unlockedWeapons.length >= 4
    ? Array.from(new Set([...DEFAULT_LOADOUT, ...raw.unlockedWeapons.filter((w): w is WeaponId => ALL_WEAPON_IDS.includes(w))]))
    : [...DEFAULT_LOADOUT];
  const loadout: WeaponId[] = Array.isArray(raw.loadout) && raw.loadout.length === 4
    ? raw.loadout.map((w, i) => (unlocked.includes(w) ? w : DEFAULT_LOADOUT[i]))
    : [...DEFAULT_LOADOUT];
  const unlockedSkins: WeaponSkinId[] = Array.isArray(raw.unlockedSkins)
    ? Array.from(
        new Set<WeaponSkinId>([
          'standard',
          ...raw.unlockedSkins.filter((s): s is WeaponSkinId => WEAPON_SKIN_IDS.includes(s)),
        ])
      )
    : ['standard'];
  const equippedSkins: Partial<Record<WeaponId, WeaponSkinId>> = {};
  if (raw.equippedSkins && typeof raw.equippedSkins === 'object') {
    for (const wid of ALL_WEAPON_IDS) {
      const sk = raw.equippedSkins[wid];
      if (sk && unlockedSkins.includes(sk)) {
        equippedSkins[wid] = sk;
      }
    }
  }
  const unlockedPerks: TacticalPerkId[] = Array.isArray(raw.unlockedPerks)
    ? Array.from(
        new Set<TacticalPerkId>([
          ...DEFAULT_UNLOCKED_PERKS,
          ...raw.unlockedPerks.filter((p): p is TacticalPerkId => TACTICAL_PERK_IDS.includes(p)),
        ])
      )
    : [...DEFAULT_UNLOCKED_PERKS];
  const equippedPerk: TacticalPerkId =
    raw.equippedPerk && unlockedPerks.includes(raw.equippedPerk)
      ? raw.equippedPerk
      : DEFAULT_TACTICAL_PERK;
  const cleanSkills: Partial<Record<PermanentSkillId, number>> = {};
  if (raw.skills && typeof raw.skills === 'object') {
    for (const sid of PERMANENT_SKILL_IDS) {
      const lv = Number(raw.skills[sid] || 0);
      if (Number.isFinite(lv) && lv > 0) {
        cleanSkills[sid] = Math.min(PERMANENT_SKILLS[sid].maxLevel, Math.floor(lv));
      }
    }
  }
  const completedChapters: number[] = Array.isArray(raw.completedChapters)
    ? Array.from(
        new Set(
          raw.completedChapters
            .map((n) => Math.floor(Number(n)))
            .filter((n) => Number.isFinite(n) && n >= 1 && n <= STORY_CHAPTERS.length)
        )
      ).sort((a, b) => a - b)
    : [];
  return {
    callsign,
    rp: typeof raw.rp === 'number' ? raw.rp : 1000,
    tier: getRankFromRp(typeof raw.rp === 'number' ? raw.rp : 1000).tier,
    ironCredits: typeof raw.ironCredits === 'number' ? Math.max(0, Math.floor(raw.ironCredits)) : 150,
    unlockedWeapons: unlocked,
    loadout,
    unlockedSkins,
    equippedSkins,
    unlockedPerks,
    equippedPerk,
    skills: cleanSkills,
    completedChapters,
    matches: raw.matches || 0,
    wins: raw.wins || 0,
    kills: raw.kills || 0,
    deaths: raw.deaths || 0,
    headshots: raw.headshots || 0,
    shotsFired: raw.shotsFired || 0,
    shotsHit: raw.shotsHit || 0,
    blocksDestroyed: raw.blocksDestroyed || 0,
    bestStreak: raw.bestStreak || 0,
    highestWave: raw.highestWave || 1,
    dailyBestWave: raw.dailyBestWave || 0,
    dailyDateKey: raw.dailyDateKey,
    lastPlayed: raw.lastPlayed || Date.now(),
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : raw.lastPlayed || 0,
  };
}

function loadStore(): RankingsStore {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as Partial<RankingsStore>;
      if (parsed && typeof parsed.profiles === 'object' && Array.isArray(parsed.matches)) {
        const profiles: Record<string, PlayerProfileStats> = {};
        for (const [k, v] of Object.entries(parsed.profiles)) {
          profiles[k] = hydrateProfile(v, k);
        }
        return {
          profiles,
          matches: parsed.matches,
          dailyRuns: Array.isArray(parsed.dailyRuns) ? parsed.dailyRuns : [],
        };
      }
    }
  } catch (err) {
    console.warn('Could not load rankings.json, initializing fresh store:', err);
  }
  const profiles: Record<string, PlayerProfileStats> = {};
  for (const p of SEED_PROFILES) {
    profiles[p.callsign] = hydrateProfile(p, p.callsign);
  }
  const today = getDailyChallenge().dateKey;
  const seedMatch: MatchHistoryRecord = {
    id: 'm_seed_1',
    timestamp: Date.now() - 1000 * 60 * 38,
    roomId: 'CITADEL-1',
    biome: 'dust',
    winnerCallsign: 'KESTREL',
    waveReached: 8,
    durationSec: 420,
    participants: [
      { callsign: 'KESTREL', isBot: false, kills: 112, deaths: 1, headshots: 44, blocksDestroyed: 18, accuracy: 51, placement: 1, rpDelta: 46 },
      { callsign: 'VULCAN', isBot: false, kills: 94, deaths: 2, headshots: 28, blocksDestroyed: 32, accuracy: 43, placement: 2, rpDelta: 36 },
    ],
  };
  const seedDaily: DailyLeaderboardEntry[] = [
    { callsign: 'KESTREL', tier: 'DIAMOND', waveReached: 7, kills: 138, dateKey: today, timestamp: Date.now() - 3600_000 },
    { callsign: 'VULCAN', tier: 'PLATINUM', waveReached: 5, kills: 96, dateKey: today, timestamp: Date.now() - 7200_000 },
  ];
  return { profiles, matches: [seedMatch], dailyRuns: seedDaily };
}

const store: RankingsStore = loadStore();

function saveStore() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tmpFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DATA_FILE);
  } catch (err) {
    console.warn('Failed to persist rankings.json:', err);
  }
}

function sanitizeCallsign(raw: string): string {
  const cleaned = normalizeCallsign(raw);
  return cleaned === 'OPERATIVE' && String(raw || '').trim().length < 2
    ? `OPERATIVE_${Math.floor(100 + Math.random() * 900)}`
    : cleaned;
}

function getOrCreateProfile(callsign: string): PlayerProfileStats {
  const clean = sanitizeCallsign(callsign);
  if (!store.profiles[clean]) {
    store.profiles[clean] = hydrateProfile({ ironCredits: 150, updatedAt: 0 }, clean);
    saveStore();
  }
  return store.profiles[clean];
}

function countSkillPoints(skills?: Partial<Record<PermanentSkillId, number>>): number {
  if (!skills) return 0;
  let total = 0;
  for (const sid of PERMANENT_SKILL_IDS) total += Math.max(0, Math.floor(Number(skills[sid] || 0)));
  return total;
}

function isFreshDefaultProfile(p: PlayerProfileStats): boolean {
  const totalSkills = countSkillPoints(p.skills);
  const defaultLoadoutMatch = p.loadout.every((w, i) => w === DEFAULT_LOADOUT[i]);
  const hasCustomSkin = Object.values(p.equippedSkins || {}).some((s) => s && s !== 'standard');
  return (
    p.matches === 0 &&
    p.kills === 0 &&
    p.rp === 1000 &&
    p.ironCredits === 150 &&
    totalSkills === 0 &&
    p.unlockedWeapons.length <= DEFAULT_LOADOUT.length &&
    (p.unlockedSkins?.length || 1) <= 1 &&
    (p.unlockedPerks?.length || DEFAULT_UNLOCKED_PERKS.length) <= DEFAULT_UNLOCKED_PERKS.length &&
    defaultLoadoutMatch &&
    !hasCustomSkin &&
    (p.completedChapters?.length || 0) === 0 &&
    (p.equippedPerk || DEFAULT_TACTICAL_PERK) === DEFAULT_TACTICAL_PERK
  );
}

/**
 * Monotonically merges a client-persisted profile backup into the server profile so
 * permanent skills, unlocked weapons, skins, perks, loadouts, and earned credits NEVER reset
 * even across container restarts, scale-to-zero, or fresh deploys.
 */
function mergeClientProfile(
  serverProf: PlayerProfileStats,
  incomingRaw?: Partial<PlayerProfileStats> | null
): PlayerProfileStats {
  if (!incomingRaw || typeof incomingRaw !== 'object') return serverProf;
  const incoming = hydrateProfile(incomingRaw, serverProf.callsign);
  const serverFresh = isFreshDefaultProfile(serverProf);
  const clientHasProgress = !isFreshDefaultProfile(incoming);

  if (serverFresh && clientHasProgress) {
    const restored = hydrateProfile(
      {
        ...incoming,
        callsign: serverProf.callsign,
        updatedAt: Math.max(incoming.updatedAt || 0, Date.now()),
      },
      serverProf.callsign
    );
    store.profiles[serverProf.callsign] = restored;
    saveStore();
    return restored;
  }

  let changed = false;

  // Monotonically preserve permanent skill levels (never drop below saved level)
  for (const sid of PERMANENT_SKILL_IDS) {
    const sLv = serverProf.skills[sid] || 0;
    const cLv = incoming.skills[sid] || 0;
    if (cLv > sLv) {
      serverProf.skills[sid] = Math.min(PERMANENT_SKILLS[sid].maxLevel, cLv);
      changed = true;
    }
  }

  // Monotonically union unlocked weapons, skins, and perks
  for (const w of incoming.unlockedWeapons) {
    if (!serverProf.unlockedWeapons.includes(w)) {
      serverProf.unlockedWeapons.push(w);
      changed = true;
    }
  }
  if (!Array.isArray(serverProf.unlockedSkins)) serverProf.unlockedSkins = ['standard'];
  for (const sk of incoming.unlockedSkins || []) {
    if (!serverProf.unlockedSkins.includes(sk)) {
      serverProf.unlockedSkins.push(sk);
      changed = true;
    }
  }
  if (!Array.isArray(serverProf.unlockedPerks)) serverProf.unlockedPerks = [...DEFAULT_UNLOCKED_PERKS];
  for (const pk of incoming.unlockedPerks || []) {
    if (!serverProf.unlockedPerks.includes(pk)) {
      serverProf.unlockedPerks.push(pk);
      changed = true;
    }
  }
  if (!Array.isArray(serverProf.completedChapters)) serverProf.completedChapters = [];
  for (const ch of incoming.completedChapters || []) {
    if (!serverProf.completedChapters.includes(ch)) {
      serverProf.completedChapters.push(ch);
      serverProf.completedChapters.sort((a, b) => a - b);
      changed = true;
    }
  }

  // Preserve higher lifetime stats
  const statKeys: Array<keyof PlayerProfileStats> = [
    'matches',
    'wins',
    'kills',
    'deaths',
    'headshots',
    'shotsFired',
    'shotsHit',
    'blocksDestroyed',
    'bestStreak',
    'highestWave',
  ];
  for (const key of statKeys) {
    const sv = Number(serverProf[key] || 0);
    const cv = Number(incoming[key] || 0);
    if (cv > sv) {
      (serverProf as unknown as Record<string, number>)[key] = cv;
      changed = true;
    }
  }

  // If client snapshot is strictly newer (e.g. server disk restarted mid-session), restore mutable choices & credits
  const serverUpdated = serverProf.updatedAt || 0;
  const clientUpdated = incoming.updatedAt || 0;
  if (clientUpdated > serverUpdated && clientHasProgress) {
    serverProf.ironCredits = incoming.ironCredits;
    serverProf.rp = Math.max(serverProf.rp, incoming.rp);
    serverProf.tier = getRankFromRp(serverProf.rp).tier;
    serverProf.loadout = incoming.loadout.map((w, i) =>
      serverProf.unlockedWeapons.includes(w) ? w : DEFAULT_LOADOUT[i]
    );
    if (incoming.equippedSkins) {
      serverProf.equippedSkins = { ...(serverProf.equippedSkins || {}), ...incoming.equippedSkins };
    }
    if (incoming.equippedPerk && serverProf.unlockedPerks.includes(incoming.equippedPerk)) {
      serverProf.equippedPerk = incoming.equippedPerk;
    }
    serverProf.updatedAt = clientUpdated;
    changed = true;
  }

  if (changed) saveStore();
  return serverProf;
}

const OPERATOR_COLORS = ['#38BDF8', '#58B368', '#F59E0B', '#A855F7', '#FB7185', '#2DD4BF'];
const ALLY_CALLSIGNS = ['WARDEN', 'BASTION', 'SENTINEL', 'AEGIS'];

interface AllyBotBrain {
  targetX: number;
  targetZ: number;
  retargetTimer: number;
  strafeDir: number;
  strafeTimer: number;
  fireCooldown: number;
}

interface RoomPickup extends PickupItem {
  isPad: boolean;
  respawnTimer: number;
  despawnTimer: number;
}

interface RoomPlayer extends NetworkPlayer {
  ws?: WebSocket;
  respawnTimer: number;
  spawnShieldTimer: number;
  lastDamagedTs: number;
  lastKillTs: number;
  multiKillCount: number;
  draftChoices: UpgradeId[];
  overdriveTimer: number;
  paused: boolean;
  deadeyeLv: number;
  claimedMissions: Set<string>;
  bot?: AllyBotBrain;
}

interface RoomMonster extends NetworkMonster {
  speed: number;
  meleeDamage: number;
  attackCooldown: number;
  attackAnimTimer: number;
  spitCooldown: number;
  breachCooldown: number;
  slamCooldown: number;
  slamChargeTimer: number;
  cryoTimer: number;
  canBreachCover: boolean;
  canSpitPlasma: boolean;
  volatileBurst: boolean;
  wanderAngle: number;
  stuckTimer: number;
  lastX: number;
  lastZ: number;
}

interface RoomTurret extends NetworkTurret {
  fireCooldown: number;
  pulseCooldown: number;
}

interface RoomScrapShard extends NetworkScrapShard {
  ttl: number;
}

interface RoomHazard extends EnvironmentalHazard {
  tickCooldown: number;
}

interface GameRoom {
  id: string;
  biome: BiomeId;
  isDaily: boolean;
  dailyDef: DailyChallengeDef | null;
  storyChapterId: number | null;
  storyTargetWaves: number;
  storyMidCommSent: boolean;
  arena: ArenaLayout;
  blockDefMap: Map<string, DestructibleBlockDef>;
  gravityMult: number;
  shotgunDmgMult: number;
  extraBarrels: boolean;
  botsEnabled: boolean;
  players: Map<string, RoomPlayer>;
  monsters: Map<string, RoomMonster>;
  turrets: Map<string, RoomTurret>;
  blocks: Map<string, DestructibleBlockState>;
  pickups: Map<string, RoomPickup>;
  scrapShards: Map<string, RoomScrapShard>;
  hazards: Map<string, RoomHazard>;
  hazardSpawnTimer: number;
  supplyBeacon: SupplyBeaconState;
  beaconSpawnedThisWave: boolean;
  activeGates: string[];
  telegraphTimer: number;
  matchPhase: MatchPhase;
  wave: number;
  monstersToSpawn: number;
  monstersTotal: number;
  spawnCooldown: number;
  bossSpawnedThisWave: boolean;
  draftTimeLeft: number;
  resetTimer: number;
  matchStartTs: number;
  nextEntityId: number;
  paused: boolean;
  weather: WeatherState;
  acidTickTimer: number;
}

const rooms = new Map<string, GameRoom>();

function sendTo(ws: WebSocket | undefined, msg: ServerMessage) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: GameRoom, msg: ServerMessage, excludeId?: string) {
  const payload = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (p.id === excludeId) continue;
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(payload);
    }
  }
}

function createInitialBlocks(arena: ArenaLayout): Map<string, DestructibleBlockState> {
  const map = new Map<string, DestructibleBlockState>();
  for (const b of arena.destructibles) {
    map.set(b.id, {
      id: b.id,
      hp: b.maxHp,
      maxHp: b.maxHp,
      material: b.material,
      destroyed: false,
    });
  }
  return map;
}

const BEACON_SPOTS: [number, number][] = [
  [0, -24],
  [0, 24],
  [-24, 0],
  [24, 0],
  [-125, -125],
  [125, -125],
  [-125, 125],
  [125, 125],
  [0, -225],
  [0, 225],
  [-225, 0],
  [225, 0],
];

function computeMapSeed(isDaily: boolean, dailyDef: DailyChallengeDef | null): number {
  if (isDaily && dailyDef) {
    let h = 2166136261;
    for (let i = 0; i < dailyDef.dateKey.length; i++) {
      h ^= dailyDef.dateKey.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (Math.abs(h) % 1_900_000_000) + 100;
  }
  return Math.floor(Math.random() * 2_000_000_000) + 1;
}

function createInitialPickups(arena: ArenaLayout): Map<string, RoomPickup> {
  const map = new Map<string, RoomPickup>();
  for (const pad of arena.pickupPads) {
    map.set(pad.id, {
      ...pad,
      active: true,
      isPad: true,
      respawnTimer: 0,
      despawnTimer: 0,
    });
  }
  return map;
}

function getFloorHeightAt(room: GameRoom, x: number, z: number, curY = 0.8): number {
  let maxY = 0;
  for (const s of room.arena.solids) {
    if (
      Math.abs(x - s.x) <= s.w / 2 + 0.35 &&
      Math.abs(z - s.z) <= s.d / 2 + 0.35
    ) {
      const top = s.y + s.h / 2;
      if (top <= curY + 0.65 && top > maxY) {
        maxY = top;
      }
    }
  }
  return maxY;
}

function findBlockingBlock(
  room: GameRoom,
  x: number,
  z: number,
  radius: number
): DestructibleBlockDef | null {
  for (const b of room.arena.destructibles) {
    const st = room.blocks.get(b.id);
    if (!st || st.destroyed) continue;
    if (b.y - b.h / 2 > 1.35) continue;
    if (Math.abs(x - b.x) < b.w / 2 + radius && Math.abs(z - b.z) < b.d / 2 + radius) {
      return b;
    }
  }
  return null;
}

function collidesWorld(room: GameRoom, x: number, z: number, radius: number, currentY = 0): boolean {
  if (Math.abs(x) > ARENA_HALF_SIZE - radius || Math.abs(z) > ARENA_HALF_SIZE - radius) {
    return true;
  }
  for (const s of room.arena.solids) {
    const top = s.y + s.h / 2;
    const bot = s.y - s.h / 2;
    if (top <= currentY + 0.52) continue;
    if (bot > currentY + 1.8) continue;
    if (Math.abs(x - s.x) < s.w / 2 + radius && Math.abs(z - s.z) < s.d / 2 + radius) {
      return true;
    }
  }
  for (const b of room.arena.destructibles) {
    const st = room.blocks.get(b.id);
    if (!st || st.destroyed) continue;
    const top = b.y + b.h / 2;
    if (top <= currentY + 0.45) continue;
    if (b.y - b.h / 2 > currentY + 1.8) continue;
    if (Math.abs(x - b.x) < b.w / 2 + radius && Math.abs(z - b.z) < b.d / 2 + radius) {
      return true;
    }
  }
  return false;
}

function hasLineOfSight(
  room: GameRoom,
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number
): boolean {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dz = z2 - z1;
  const dist = Math.hypot(dx, dy, dz);
  const steps = Math.max(4, Math.ceil(dist / 0.8));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = x1 + dx * t;
    const py = y1 + dy * t;
    const pz = z1 + dz * t;
    for (const s of room.arena.solids) {
      if (
        Math.abs(px - s.x) < s.w / 2 &&
        Math.abs(py - s.y) < s.h / 2 &&
        Math.abs(pz - s.z) < s.d / 2
      ) {
        return false;
      }
    }
    for (const b of room.arena.destructibles) {
      const st = room.blocks.get(b.id);
      if (!st || st.destroyed) continue;
      if (
        Math.abs(px - b.x) < b.w / 2 &&
        Math.abs(py - b.y) < b.h / 2 &&
        Math.abs(pz - b.z) < b.d / 2
      ) {
        return false;
      }
    }
  }
  return true;
}

function chooseSafeSpawn(room: GameRoom): SpawnPoint {
  let best = room.arena.spawns[0];
  let bestScore = -Infinity;
  for (const sp of room.arena.spawns) {
    let minMonsterDist = 999;
    for (const m of room.monsters.values()) {
      const d = Math.hypot(m.x - sp.x, m.z - sp.z);
      if (d < minMonsterDist) minMonsterDist = d;
    }
    const score = minMonsterDist + Math.random() * 4;
    if (score > bestScore) {
      bestScore = score;
      best = sp;
    }
  }
  return best;
}

function rollUpgradeChoices(player: RoomPlayer): UpgradeId[] {
  const eligible = UPGRADE_IDS.filter((id) => {
    const cur = player.upgrades[id] || 0;
    return cur < UPGRADES[id].maxStacks;
  });
  const pool = eligible.length >= 3 ? [...eligible] : [...UPGRADE_IDS];
  const weaponPool = pool.filter((id) => UPGRADES[id].category === 'weapon');
  const guardOrGear = pool.filter((id) => UPGRADES[id].category !== 'weapon');

  const picks: UpgradeId[] = [];
  const pickRandom = (arr: UpgradeId[]) => {
    if (arr.length === 0) return;
    const idx = Math.floor(Math.random() * arr.length);
    const chosen = arr.splice(idx, 1)[0];
    if (!picks.includes(chosen)) picks.push(chosen);
  };

  pickRandom(weaponPool);
  pickRandom(guardOrGear);
  const rest = pool.filter((id) => !picks.includes(id));
  while (picks.length < 3 && rest.length > 0) {
    pickRandom(rest);
  }
  return picks;
}

function pickActiveGatesForWave(room: GameRoom, wave: number): string[] {
  const maxGates = wave === 1 ? 12 : Math.min(room.arena.breachGates.length, 10 + wave * 3);
  const pool = room.arena.breachGates.slice(0, maxGates).map((g) => g.id);
  const count = Math.min(pool.length, Math.min(16, 8 + wave * 2));
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function getOrCreateRoom(
  roomId: string,
  botsEnabled: boolean,
  biome: BiomeId = 'dust',
  isDaily = false,
  storyChapterId: number | null = null
): GameRoom {
  const cleanId =
    String(roomId || 'CITADEL-1')
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '')
      .slice(0, 18) || 'CITADEL-1';

  let room = rooms.get(cleanId);
  if (!room) {
    const storyChapter = storyChapterId ? getStoryChapter(storyChapterId) : null;
    const dailyDef = !storyChapter && isDaily ? getDailyChallenge() : null;
    const effectiveBiome: BiomeId = storyChapter
      ? storyChapter.biome
      : dailyDef
      ? dailyDef.biome
      : BIOMES[biome]
      ? biome
      : 'dust';
    const extraBarrels = dailyDef ? dailyDef.extraBarrels : effectiveBiome === 'magma';
    const mapSeed = computeMapSeed(Boolean(dailyDef), dailyDef);
    const arena = generateArenaLayout(effectiveBiome, extraBarrels, mapSeed);
    const blockDefMap = new Map<string, DestructibleBlockDef>();
    for (const b of arena.destructibles) blockDefMap.set(b.id, b);

    const startWaveNum = storyChapter ? storyChapter.startWave : 1;
    const initTotal = 9 + startWaveNum * 4;

    room = {
      id: cleanId,
      biome: effectiveBiome,
      isDaily: Boolean(dailyDef),
      dailyDef,
      storyChapterId: storyChapter ? storyChapter.id : null,
      storyTargetWaves: storyChapter ? storyChapter.targetWaves : 0,
      storyMidCommSent: false,
      arena,
      blockDefMap,
      gravityMult: dailyDef ? dailyDef.gravityMult : 1.0,
      shotgunDmgMult: dailyDef ? dailyDef.shotgunDmgMult : 1.0,
      extraBarrels,
      botsEnabled,
      players: new Map(),
      monsters: new Map(),
      turrets: new Map(),
      blocks: createInitialBlocks(arena),
      pickups: createInitialPickups(arena),
      scrapShards: new Map(),
      hazards: new Map(),
      hazardSpawnTimer: 10.5,
      supplyBeacon: { active: false, x: 0, z: -14.5, progress: 0, timeLeft: 0 },
      beaconSpawnedThisWave: false,
      activeGates: arena.breachGates.slice(0, 4).map((g) => g.id),
      telegraphTimer: 2.5,
      matchPhase: 'playing',
      wave: startWaveNum,
      monstersToSpawn: initTotal,
      monstersTotal: initTotal,
      spawnCooldown: 2.6,
      bossSpawnedThisWave: false,
      draftTimeLeft: 0,
      resetTimer: 0,
      matchStartTs: Date.now(),
      nextEntityId: 1,
      paused: false,
      weather: { ...DEFAULT_WEATHER_STATE, timeLeft: 24 + Math.random() * 10 },
      acidTickTimer: 2.0,
    };
    rooms.set(cleanId, room);
  }
  return room;
}

const BIOME_WEATHER_POOLS: Record<BiomeId, WeatherKind[]> = {
  dust: ['sandstorm', 'sandstorm', 'acid_rain', 'ash_storm'],
  frozen: ['blizzard', 'blizzard', 'ion_storm', 'acid_rain'],
  reactor: ['ion_storm', 'acid_rain', 'acid_rain', 'ash_storm'],
  magma: ['ash_storm', 'ash_storm', 'sandstorm', 'acid_rain'],
  jungle: ['acid_rain', 'acid_rain', 'ion_storm', 'sandstorm'],
  cyber: ['acid_rain', 'ion_storm', 'ion_storm', 'blizzard'],
};

function pickNextWeatherKind(biome: BiomeId, current: WeatherKind): WeatherKind {
  if (current !== 'clear') {
    // 72% chance to clear briefly between storms, 28% chance to shift directly into a different storm
    if (Math.random() < 0.72) return 'clear';
  }
  const pool = BIOME_WEATHER_POOLS[biome] || BIOME_WEATHER_POOLS.dust;
  const filtered = pool.filter((k) => k !== current);
  const src = filtered.length > 0 ? filtered : pool;
  return src[Math.floor(Math.random() * src.length)];
}

function isPositionShelteredFromRain(room: GameRoom, x: number, y: number, z: number): boolean {
  for (const s of room.arena.solids) {
    const bottom = s.y - s.h / 2;
    if (bottom < y + 1.5 || bottom > y + 18) continue;
    if (
      x >= s.x - s.w / 2 - 0.35 &&
      x <= s.x + s.w / 2 + 0.35 &&
      z >= s.z - s.d / 2 - 0.35 &&
      z <= s.z + s.d / 2 + 0.35
    ) {
      return true;
    }
  }
  return false;
}

function tickWeather(room: GameRoom, dt: number) {
  const w = room.weather;
  const targetIntensity = w.kind === 'clear' ? 0 : 1;
  const rampRate = w.kind === 'clear' ? 0.32 : 0.22;
  if (w.intensity < targetIntensity) {
    w.intensity = Math.min(targetIntensity, w.intensity + dt * rampRate);
  } else if (w.intensity > targetIntensity) {
    w.intensity = Math.max(targetIntensity, w.intensity - dt * rampRate);
  }

  w.timeLeft = Math.max(0, w.timeLeft - dt);
  if (w.timeLeft <= 0) {
    const nextKind = pickNextWeatherKind(room.biome, w.kind);
    const angle = Math.random() * Math.PI * 2;
    room.weather = {
      kind: nextKind,
      intensity: nextKind === 'clear' ? Math.min(w.intensity, 0.5) : 0.12,
      timeLeft: nextKind === 'clear' ? 22 + Math.random() * 12 : 34 + Math.random() * 14,
      windX: Number(Math.cos(angle).toFixed(2)),
      windZ: Number(Math.sin(angle).toFixed(2)),
    };
    room.acidTickTimer = 2.2;
    broadcast(room, {
      type: 'weather_change',
      weather: { ...room.weather },
    });
    return;
  }

  // Acid Rain survival pressure: light shield/HP corrosion if standing in open sky (sheltered under roofs/viaducts!)
  if (w.kind === 'acid_rain' && w.intensity >= 0.55 && WEATHER_SPECS.acid_rain.corrosive) {
    room.acidTickTimer -= dt;
    if (room.acidTickTimer <= 0) {
      room.acidTickTimer = 2.1;
      for (const p of room.players.values()) {
        if (p.isBot || !p.alive || p.downed || p.spawnShieldTimer > 0) continue;
        if (isPositionShelteredFromRain(room, p.x, p.y, p.z)) continue;
        if (p.shield > 0) {
          p.shield = Math.max(0, p.shield - 3);
        } else if (p.hp > 12) {
          p.hp = Math.max(12, p.hp - 2);
        } else {
          continue;
        }
        p.lastDamagedTs = Date.now();
        sendTo(p.ws, {
          type: 'damaged',
          amount: 2,
          fromX: p.x,
          fromZ: p.z,
          attackerName: 'ACID RAIN',
          hp: Math.round(p.hp),
          shield: Math.round(p.shield),
          shieldBroken: false,
          killed: false,
          downed: false,
        });
      }
    }
  }
}

function getSquadCount(room: GameRoom): number {
  return Math.max(1, room.players.size);
}

function startWave(room: GameRoom, waveNum: number) {
  room.wave = waveNum;
  room.matchPhase = 'playing';
  const evo = getEvolutionForWave(waveNum);
  const squadScale = 1 + Math.max(0, getSquadCount(room) - 1) * 0.42;
  const total = Math.round((9 + waveNum * 4) * squadScale);
  room.monstersTotal = total;
  room.monstersToSpawn = total;
  room.bossSpawnedThisWave = false;
  room.beaconSpawnedThisWave = false;
  room.supplyBeacon.active = false;
  room.supplyBeacon.progress = 0;
  room.hazards.clear();
  room.hazardSpawnTimer = Math.max(6.5, 11.5 - waveNum * 1.1);

  // 3-second Breach Gate Sky-Beam Telegraph before monsters pour out!
  room.activeGates = pickActiveGatesForWave(room, waveNum);
  room.telegraphTimer = 3.0;
  room.spawnCooldown = 3.0;

  // Record highest encountered wave immediately for the Evolution Bestiary
  let bestiaryUpdated = false;
  for (const p of room.players.values()) {
    if (p.isBot) continue;
    const prof = store.profiles[p.callsign];
    if (prof && waveNum > (prof.highestWave || 1)) {
      prof.highestWave = waveNum;
      bestiaryUpdated = true;
    }
  }
  if (bestiaryUpdated) saveStore();

  // Repair barrels & some cover between waves
  const repairedBlocks: DestructibleBlockState[] = [];
  if (waveNum > 1) {
    let repairedCover = 0;
    for (const [bid, st] of room.blocks.entries()) {
      const def = room.blockDefMap.get(bid);
      if (!def || !st.destroyed) continue;
      if (def.material === 'barrel') {
        st.destroyed = false;
        st.hp = def.maxHp;
        st.maxHp = def.maxHp;
        st.material = def.material;
        repairedBlocks.push({ ...st });
      } else if (repairedCover < 10) {
        st.destroyed = false;
        st.hp = def.maxHp;
        st.maxHp = def.maxHp;
        st.material = def.material;
        repairedBlocks.push({ ...st });
        repairedCover++;
      }
    }
  }

  for (const p of room.players.values()) {
    p.upgradePicked = false;
    if (!p.alive || p.downed) {
      const sp = chooseSafeSpawn(room);
      p.alive = true;
      p.downed = false;
      p.downedTimer = 0;
      p.reviveProgress = 0;
      p.hp = p.maxHp;
      p.shield = p.maxShield;
      p.x = sp.x;
      p.y = sp.y;
      p.z = sp.z;
      p.yaw = sp.yaw;
      p.spawnShieldTimer = 2.0;
      sendTo(p.ws, { type: 'respawn', spawn: sp, hp: p.hp, shield: p.shield });
    } else {
      p.hp = Math.min(p.maxHp, p.hp + 25);
      p.shield = p.maxShield;
    }
  }

  broadcast(room, {
    type: 'breach_telegraph',
    gateIds: room.activeGates,
    seconds: 3.0,
  });

  room.storyMidCommSent = false;
  broadcast(room, {
    type: 'wave_start',
    wave: waveNum,
    evolutionName: evo.name,
    evolutionSubtitle: evo.subtitle,
    monstersTotal: total,
    activeGates: room.activeGates,
    blocks: repairedBlocks.length > 0 ? repairedBlocks : undefined,
  });

  if (room.storyChapterId) {
    const ch = getStoryChapter(room.storyChapterId);
    if (ch) {
      const waveIndex = waveNum - ch.startWave + 1;
      const isFinalWave = waveIndex >= ch.targetWaves;
      const comm = isFinalWave
        ? ch.bossComm
        : waveIndex === 1
        ? ch.introComm
        : {
            speaker: ch.introComm.speaker,
            text: `Wave ${waveIndex} of ${ch.targetWaves} incoming — ${evo.name} signatures detected! Hold the sector.`,
          };
      broadcast(room, {
        type: 'story_comm',
        chapterId: ch.id,
        speaker: comm.speaker,
        text: comm.text,
        accent: ch.accent,
        mood: isFinalWave ? 'urgent' : 'info',
      });
    }
  }
}

function beginUpgradeDraft(room: GameRoom) {
  room.matchPhase = 'upgrade_draft';
  room.draftTimeLeft = 18;
  room.supplyBeacon.active = false;
  room.hazards.clear();
  const nextWave = room.wave + 1;
  const nextEvo = getEvolutionForWave(nextWave);

  for (const p of room.players.values()) {
    p.upgradePicked = false;
    p.draftChoices = rollUpgradeChoices(p);
    if (p.isBot) {
      const choice = p.draftChoices[Math.floor(Math.random() * p.draftChoices.length)];
      if (choice) applyUpgradeToPlayer(room, p, choice);
      p.upgradePicked = true;
    } else {
      sendTo(p.ws, {
        type: 'upgrade_draft',
        waveCleared: room.wave,
        nextWave,
        nextEvolutionName: nextEvo.name,
        nextEvolutionSubtitle: nextEvo.subtitle,
        choices: p.draftChoices,
        draftTimeLeft: room.draftTimeLeft,
        rerollsLeft: p.rerollsLeft,
      });
    }
  }
}

function applyUpgradeToPlayer(room: GameRoom, player: RoomPlayer, upgradeId: UpgradeId) {
  const def = UPGRADES[upgradeId];
  if (!def) return;
  const prevSynergies = new Set(getActiveSynergies(player.upgrades));
  const cur = player.upgrades[upgradeId] || 0;
  player.upgrades[upgradeId] = Math.min(def.maxStacks, cur + 1);
  player.upgradePicked = true;

  const newSynergies = getActiveSynergies(player.upgrades);
  let synergyUnlocked: SynergyId | undefined;
  for (const s of newSynergies) {
    if (!prevSynergies.has(s)) {
      synergyUnlocked = s;
      break;
    }
  }

  let bonusGrenades = 0;
  let refillAmmo = false;

  if (upgradeId === 'aegis_shield') {
    player.maxHp += 25;
    player.hp = Math.min(player.maxHp, player.hp + 35);
    player.maxShield += 45;
    player.shield = player.maxShield;
  } else if (upgradeId === 'blast_armor') {
    player.maxHp += 20;
    player.hp = Math.min(player.maxHp, player.hp + 25);
  } else if (upgradeId === 'drum_mag' || upgradeId === 'quick_hands') {
    refillAmmo = true;
  } else if (upgradeId === 'frag_belt') {
    bonusGrenades = 2;
  } else if (upgradeId === 'turret') {
    deployOrUpgradeTurret(room, player, 'sentry', player.x + 1.5, player.y, player.z + 1.5, player.yaw);
  }

  for (const t of room.turrets.values()) {
    if (t.ownerId === player.id && t.kind === 'sentry') {
      t.level = player.upgrades.turret || 1;
      t.maxHp = 180 + t.level * 60;
      t.hp = t.maxHp;
    }
  }

  broadcast(room, {
    type: 'upgrade_applied',
    playerId: player.id,
    upgradeId,
    upgrades: { ...player.upgrades },
    hp: player.hp,
    maxHp: player.maxHp,
    shield: player.shield,
    maxShield: player.maxShield,
    bonusGrenades,
    refillAmmo,
    synergyUnlocked,
  });

  if (room.matchPhase === 'upgrade_draft') {
    const allHumansPicked = Array.from(room.players.values())
      .filter((p) => !p.isBot)
      .every((p) => p.upgradePicked);
    if (allHumansPicked) {
      room.draftTimeLeft = Math.min(room.draftTimeLeft, 1.2);
    }
  }
}

function deployOrUpgradeTurret(
  room: GameRoom,
  player: RoomPlayer,
  kind: GuardKind,
  x: number,
  y: number,
  z: number,
  yaw = 0
) {
  const spec = GUARD_SPECS[kind] || GUARD_SPECS.sentry;
  const turretUpgradeLv = player.upgrades.turret || 0;

  if (kind === 'sentry') {
    const maxSentries = Math.max(turretUpgradeLv, 0);
    if (maxSentries <= 0) {
      // Allow buying an emergency sentry for 60 scrap if player didn't draft turret upgrade yet!
      if (player.scrap < 60) return;
      player.scrap -= 60;
    }
    const owned = Array.from(room.turrets.values()).filter(
      (t) => t.ownerId === player.id && t.kind === 'sentry'
    );
    const cap = Math.max(1, maxSentries);
    if (owned.length >= cap) {
      room.turrets.delete(owned[0].id);
    }
  } else {
    if (player.scrap < spec.scrapCost) return;
    player.scrap -= spec.scrapCost;
    const cap = kind === 'drone' ? 1 : 2;
    const owned = Array.from(room.turrets.values()).filter(
      (t) => t.ownerId === player.id && t.kind === kind
    );
    if (owned.length >= cap) {
      room.turrets.delete(owned[0].id);
    }
  }

  const cx = Math.max(-ARENA_HALF_SIZE + 3, Math.min(ARENA_HALF_SIZE - 3, x));
  const cz = Math.max(-ARENA_HALF_SIZE + 3, Math.min(ARENA_HALF_SIZE - 3, z));
  const cy = Math.max(0, Math.min(2.6, y));
  const id = `t_${room.nextEntityId++}`;
  const lv = Math.max(1, turretUpgradeLv);
  const maxHp = kind === 'barrier' ? 260 : 180 + lv * 60;

  room.turrets.set(id, {
    id,
    kind,
    ownerId: player.id,
    ownerName: player.callsign,
    level: lv,
    x: cx,
    y: cy,
    z: cz,
    yaw,
    hp: maxHp,
    maxHp,
    fireCooldown: 0.25,
    pulseCooldown: 0.6,
  });
}

function ensureAllyBots(room: GameRoom) {
  if (!room.botsEnabled) {
    for (const [id, p] of room.players.entries()) {
      if (p.isBot) room.players.delete(id);
    }
    return;
  }
  const desiredSquadSize = 3;
  let botIdx = 0;
  while (room.players.size < desiredSquadSize && botIdx < ALLY_CALLSIGNS.length) {
    const cs = ALLY_CALLSIGNS[botIdx++];
    const exists = Array.from(room.players.values()).some((p) => p.callsign === cs);
    if (exists) continue;
    const sp = chooseSafeSpawn(room);
    const id = `ally_${room.nextEntityId++}`;
    room.players.set(id, {
      id,
      callsign: cs,
      isBot: true,
      x: sp.x,
      y: sp.y,
      z: sp.z,
      yaw: sp.yaw,
      pitch: 0,
      crouch: false,
      weapon: botIdx % 2 === 0 ? 'shotgun' : 'carbine',
      hp: 120,
      maxHp: 120,
      shield: 40,
      maxShield: 40,
      alive: true,
      downed: false,
      downedTimer: 0,
      reviveProgress: 0,
      scrap: 0,
      overdriveCharge: 0,
      overdriveActive: false,
      overdriveTimer: 0,
      rerollsLeft: 0,
      kills: 0,
      deaths: 0,
      headshots: 0,
      blocksDestroyed: 0,
      shotsFired: 0,
      shotsHit: 0,
      streak: 0,
      bestStreak: 0,
      color: OPERATOR_COLORS[room.players.size % OPERATOR_COLORS.length],
      rp: 1350,
      tier: 'SILVER',
      upgrades: {},
      upgradePicked: true,
      respawnTimer: 0,
      spawnShieldTimer: 2,
      lastDamagedTs: 0,
      lastKillTs: 0,
      multiKillCount: 0,
      draftChoices: [],
      paused: false,
      deadeyeLv: 0,
      claimedMissions: new Set<string>(),
      bot: {
        targetX: sp.x,
        targetZ: sp.z,
        retargetTimer: 0.6,
        strafeDir: 1,
        strafeTimer: 1.4,
        fireCooldown: 0.4,
      },
    });
  }
}

function buildScoreboard(room: GameRoom): ScoreboardEntry[] {
  return Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      callsign: p.callsign,
      isBot: p.isBot,
      kills: p.kills,
      deaths: p.deaths,
      headshots: p.headshots,
      blocksDestroyed: p.blocksDestroyed,
      accuracy: p.shotsFired > 0 ? Math.min(100, Math.round((p.shotsHit / p.shotsFired) * 100)) : 0,
      rp: p.rp,
      tier: p.tier,
    }))
    .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
}

function spawnScrapShard(room: GameRoom, x: number, y: number, z: number, value: number, isRelic = false) {
  if (room.scrapShards.size > 46) {
    const oldest = room.scrapShards.keys().next().value;
    if (oldest) room.scrapShards.delete(oldest);
  }
  const id = `sc_${room.nextEntityId++}`;
  room.scrapShards.set(id, {
    id,
    x: x + (Math.random() - 0.5) * 0.6,
    y: Math.max(0.25, y + 0.35),
    z: z + (Math.random() - 0.5) * 0.6,
    value,
    isRelic,
    ttl: isRelic ? 45 : 28,
  });
}

function spawnMonsterFromGate(room: GameRoom) {
  if (room.monstersToSpawn <= 0) return;
  const evo = getEvolutionForWave(room.wave);
  const activeGateDefs = room.arena.breachGates.filter((g) => room.activeGates.includes(g.id));
  const candidateGates = activeGateDefs.length > 0 ? activeGateDefs : room.arena.breachGates;

  // Across the 1000x1000m multiplayer world, pick a living player anchor each spawn so every squad sector gets hunted!
  const living = Array.from(room.players.values()).filter((p) => p.alive && !p.downed);
  const humans = living.filter((p) => !p.isBot);
  const anchors = humans.length > 0 ? humans : living;
  let gate = candidateGates[Math.floor(Math.random() * candidateGates.length)];
  if (anchors.length > 0) {
    const focus = anchors[Math.floor(Math.random() * anchors.length)];
    const scored = candidateGates
      .map((g) => ({ g, dist: Math.hypot(g.x - focus.x, g.z - focus.z) }))
      .sort((a, b) => a.dist - b.dist);
    const safePool = scored.filter((s) => s.dist >= 22);
    const pool = (safePool.length > 0 ? safePool : scored).slice(0, Math.min(4, scored.length));
    gate = pool[Math.floor(Math.random() * pool.length)].g;
  }

  const isBoss =
    room.wave >= 3 && !room.bossSpawnedThisWave && room.monstersToSpawn <= Math.max(2, Math.floor(room.monstersTotal * 0.38));
  if (isBoss) room.bossSpawnedThisWave = true;

  const squadHpScale = 1 + Math.max(0, getSquadCount(room) - 1) * 0.16;
  const maxHp = Math.round(evo.baseHp * squadHpScale * (isBoss ? 3.5 : 1.0));
  const jitterX = (Math.random() - 0.5) * 3.0;
  const jitterZ = (Math.random() - 0.5) * 3.0;
  const sx = Math.max(-ARENA_HALF_SIZE + 2, Math.min(ARENA_HALF_SIZE - 2, gate.x + jitterX));
  const sz = Math.max(-ARENA_HALF_SIZE + 2, Math.min(ARENA_HALF_SIZE - 2, gate.z + jitterZ));
  const dailySpeed = room.dailyDef ? room.dailyDef.monsterSpeedMult : 1.0;

  const id = `m_${room.nextEntityId++}`;
  room.monsters.set(id, {
    id,
    evolutionTier: room.wave,
    x: sx,
    y: 0,
    z: sz,
    yaw: Math.atan2(gate.dirX, gate.dirZ),
    hp: maxHp,
    maxHp,
    attacking: false,
    isBoss,
    slowed: false,
    weakpointsLeft: isBoss ? 3 : 0,
    slamCharging: false,
    slamChargeProgress: 0,
    speed: evo.speed * dailySpeed * (isBoss ? 0.88 : 0.94 + Math.random() * 0.14),
    meleeDamage: Math.round(evo.meleeDamage * (isBoss ? 1.45 : 1.0)),
    attackCooldown: 0.4,
    attackAnimTimer: 0,
    spitCooldown: 2.2 + Math.random() * 2.0,
    breachCooldown: 0.5,
    slamCooldown: 5.5,
    slamChargeTimer: 0,
    cryoTimer: 0,
    canBreachCover: evo.canBreachCover || isBoss,
    canSpitPlasma: evo.canSpitPlasma || (isBoss && room.wave >= 4),
    volatileBurst: evo.volatileBurst,
    wanderAngle: (Math.random() - 0.5) * 0.6,
    stuckTimer: 0,
    lastX: sx,
    lastZ: sz,
  });
  room.monstersToSpawn -= 1;
}

function dropFieldPickup(room: GameRoom, x: number, y: number, z: number, forceKind?: PickupKind) {
  const dropCount = Array.from(room.pickups.values()).filter((pk) => !pk.isPad).length;
  if (dropCount >= 14) return;
  const r = Math.random();
  const kind: PickupKind = forceKind || (r < 0.42 ? 'medkit' : r < 0.8 ? 'ammo' : 'overcharge');
  const id = `drop_${room.nextEntityId++}`;
  room.pickups.set(id, {
    id,
    kind,
    x,
    y: Math.max(0, y),
    z,
    active: true,
    isPad: false,
    respawnTimer: 0,
    despawnTimer: 26,
  });
}

function applyDamageToPlayer(
  room: GameRoom,
  victim: RoomPlayer,
  amount: number,
  fromX: number,
  fromZ: number,
  attackerName: string
) {
  if (!victim.alive || victim.downed || victim.spawnShieldTimer > 0 || room.matchPhase !== 'playing') return;

  const blastArmorLv = victim.upgrades.blast_armor || 0;
  const hasJuggernaut = getActiveSynergies(victim.upgrades).includes('juggernaut_core');
  const drMult = Math.max(0.35, 1 - blastArmorLv * 0.18 - (hasJuggernaut ? 0.18 : 0));

  let remaining = Math.max(1, Math.round(amount * drMult));
  let shieldBroken = false;
  if (victim.shield > 0) {
    const absorbed = Math.min(victim.shield, remaining);
    victim.shield -= absorbed;
    remaining -= absorbed;
    if (victim.shield === 0 && absorbed > 0) shieldBroken = true;
  }
  victim.hp = Math.max(0, victim.hp - remaining);
  victim.lastDamagedTs = Date.now();

  const lethal = victim.hp <= 0;
  let enteredDowned = false;
  let killed = false;

  if (lethal) {
    // Check if another squadmate is standing to enable Co-Op Last Stand Revive!
    const otherStanding = Array.from(room.players.values()).some(
      (o) => o.id !== victim.id && o.alive && !o.downed
    );
    if (otherStanding && !victim.isBot) {
      enteredDowned = true;
      victim.downed = true;
      victim.downedTimer = 15.0;
      victim.reviveProgress = 0;
      victim.hp = 1;
    } else {
      killed = true;
      victim.alive = false;
      victim.downed = false;
      victim.deaths += 1;
      victim.streak = 0;
      victim.respawnTimer = 8.0;
      const kf: KillFeedItem = {
        id: `kf_${room.nextEntityId++}`,
        killerId: 'horde',
        killerName: attackerName,
        victimId: victim.id,
        victimName: victim.callsign,
        weapon: 'monster',
        headshot: false,
        timestamp: Date.now(),
      };
      broadcast(room, { type: 'kill_feed', item: kf });
    }
  }

  sendTo(victim.ws, {
    type: 'damaged',
    amount: Math.round(amount),
    fromX,
    fromZ,
    attackerName,
    hp: victim.hp,
    shield: victim.shield,
    shieldBroken,
    killed,
    downed: enteredDowned,
  });

  if (killed) {
    checkSquadWipe(room);
  }
}

function checkSquadWipe(room: GameRoom) {
  if (room.matchPhase !== 'playing') return;
  const anyStanding = Array.from(room.players.values()).some((p) => p.alive && !p.downed);
  if (!anyStanding && room.players.size > 0) {
    // Finish any downed players immediately
    for (const p of room.players.values()) {
      if (p.downed) {
        p.downed = false;
        p.alive = false;
      }
    }
    finishRun(room);
  }
}

function damageMonster(
  room: GameRoom,
  monster: RoomMonster,
  rawDamage: number,
  attacker: RoomPlayer | null,
  weapon: WeaponId | 'grenade' | 'barrel' | 'turret' | 'tesla' | 'barrier',
  headshot: boolean,
  weakpoint: boolean,
  hitPos?: [number, number, number],
  splashHit = false,
  sourcePos?: [number, number]
): boolean {
  if (!room.monsters.has(monster.id)) return false;

  let dmg = Math.max(1, Math.round(rawDamage));
  let brokeCrystal = false;
  if (weakpoint && monster.isBoss && (monster.weakpointsLeft || 0) > 0) {
    monster.weakpointsLeft = (monster.weakpointsLeft || 1) - 1;
    dmg = Math.round(dmg * 2.4);
    brokeCrystal = true;
  }

  monster.hp = Math.max(0, monster.hp - dmg);
  const killed = monster.hp <= 0;
  const evo = getEvolutionForWave(monster.evolutionTier);
  const targetLabel = monster.isBoss ? `ALPHA ${evo.name}` : evo.name;
  const dismember = killed;

  const gibBurst: 'standard' | 'headpop' | 'obliterate' | undefined = !killed
    ? undefined
    : monster.isBoss ||
      weapon === 'shotgun' ||
      weapon === 'sawedoff' ||
      weapon === 'grenade' ||
      weapon === 'barrel' ||
      weapon === 'tesla'
    ? 'obliterate'
    : headshot || weakpoint
    ? 'headpop'
    : 'obliterate';

  if (attacker) {
    if (killed) {
      attacker.kills += 1;
      attacker.streak += 1;
      if (attacker.streak > attacker.bestStreak) attacker.bestStreak = attacker.streak;
      if (headshot || brokeCrystal) attacker.headshots += 1;

      // Charge Overdrive Ultimate! (Overdrive Core Perk +35%, Scrap Overlord +25%/stack)
      if (!attacker.overdriveActive) {
        const baseGain = monster.isBoss ? 40 : headshot || brokeCrystal ? 18 : 12;
        const perkMult = attacker.tacticalPerk === 'overclock_core' ? 1.35 : 1.0;
        const overlordMult = 1 + (attacker.upgrades.scrap_overlord || 0) * 0.25;
        const gain = Math.round(baseGain * perkMult * overlordMult);
        attacker.overdriveCharge = Math.min(100, attacker.overdriveCharge + gain);
      }

      const vampLv = attacker.upgrades.vampiric || 0;
      if (vampLv > 0 && attacker.alive && !attacker.downed) {
        const mult = headshot ? 2 : 1;
        attacker.hp = Math.min(attacker.maxHp + 30, attacker.hp + 10 * vampLv * mult);
        if (attacker.maxShield > 0) {
          attacker.shield = Math.min(attacker.maxShield, attacker.shield + 8 * vampLv * mult);
        }
      }

      // JUGGERNAUT CORE SYNERGY: Instant shield recharge trigger on every kill!
      if (getActiveSynergies(attacker.upgrades).includes('juggernaut_core')) {
        attacker.lastDamagedTs = 0;
        if (attacker.maxShield > 0) {
          attacker.shield = Math.min(attacker.maxShield, attacker.shield + 10);
        }
      }

      const now = Date.now();
      if (now - attacker.lastKillTs <= 4000) {
        attacker.multiKillCount += 1;
      } else {
        attacker.multiKillCount = 1;
      }
      attacker.lastKillTs = now;
    }

    sendTo(attacker.ws, {
      type: 'hit_confirm',
      targetId: monster.id,
      damage: dmg,
      headshot: headshot || brokeCrystal,
      weakpoint: brokeCrystal,
      killed,
      targetName: targetLabel,
      multiKill: killed ? attacker.multiKillCount : 0,
      streak: attacker.streak,
      hitPos: hitPos || [monster.x, monster.y + 1.2, monster.z],
      victimColor: evo.accentColor,
      splashHit,
      dismember,
      gibBurst,
    });
  }

  if (killed) {
    room.monsters.delete(monster.id);

    // Directional kinetic impulse vector from shot/blast toward monster for visceral ragdoll gib launch!
    const srcX = sourcePos ? sourcePos[0] : attacker ? attacker.x : monster.x;
    const srcZ = sourcePos ? sourcePos[1] : attacker ? attacker.z : monster.z;
    const rawDx = monster.x - srcX;
    const rawDz = monster.z - srcZ;
    const rawLen = Math.hypot(rawDx, rawDz);
    const dirX = rawLen > 0.05 ? Number((rawDx / rawLen).toFixed(3)) : 0;
    const dirZ = rawLen > 0.05 ? Number((rawDz / rawLen).toFixed(3)) : 0;

    broadcast(room, {
      type: 'monster_gib',
      x: monster.x,
      y: monster.y,
      z: monster.z,
      scale: evo.scale * (monster.isBoss ? 1.38 : 1.0),
      kind: gibBurst || 'obliterate',
      isBoss: Boolean(monster.isBoss),
      killerId: attacker ? attacker.id : '',
      accentColor: evo.accentColor,
      bodyColor: evo.bodyColor,
      evolutionTier: monster.evolutionTier,
      dirX,
      dirZ,
    });

    // Kinetic violent blast shockwave knocks back nearby Stalkers on EVERY kill!
    {
      const pushRadius = monster.isBoss ? 8.8 : gibBurst === 'obliterate' ? 6.4 : 4.8;
      const pushStrength = monster.isBoss ? 3.4 : gibBurst === 'obliterate' ? 2.2 : 1.45;
      for (const other of room.monsters.values()) {
        const odx = other.x - monster.x;
        const odz = other.z - monster.z;
        const od = Math.hypot(odx, odz);
        if (od > 0.05 && od < pushRadius) {
          const factor = (1 - od / pushRadius) * pushStrength;
          const nx = other.x + (odx / od) * factor;
          const nz = other.z + (odz / od) * factor;
          if (!collidesWorld(room, nx, nz, other.isBoss ? 0.65 : 0.45, other.y)) {
            other.x = nx;
            other.z = nz;
            other.y = getFloorHeightAt(room, other.x, other.z, other.y);
          }
        }
      }
    }

    // Drop glowing magnetic Scrap Shard (or Golden Boss Relic!) boosted by Scrap Overlord
    const scrapOverlordLv = attacker?.upgrades.scrap_overlord || 0;
    const baseScrap = monster.isBoss ? 120 : 12 + Math.min(14, room.wave * 2);
    const scrapValue = Math.round(baseScrap * (1 + scrapOverlordLv * 0.5));
    spawnScrapShard(room, monster.x, monster.y, monster.z, scrapValue, Boolean(monster.isBoss));

    // SHATTER NOVA SYNERGY: Chilled Stalkers explode in a 5.5m Frost-Fire Shockwave!
    if (
      !splashHit &&
      attacker &&
      monster.cryoTimer > 0 &&
      getActiveSynergies(attacker.upgrades).includes('shatter_nova')
    ) {
      broadcast(room, {
        type: 'explosion',
        x: monster.x,
        y: monster.y + 1.0,
        z: monster.z,
        radius: 5.5,
        causeId: attacker.id,
        destroyedBlocks: [],
        color: '#38BDF8',
      });
      for (const other of Array.from(room.monsters.values())) {
        const d = Math.hypot(other.x - monster.x, other.z - monster.z);
        if (d <= 5.5) {
          other.cryoTimer = Math.max(other.cryoTimer, 3.0);
          damageMonster(
            room,
            other,
            Math.round(95 * (1 - d / 6.5)),
            attacker,
            'grenade',
            false,
            false,
            [other.x, other.y + 1.0, other.z],
            true,
            [monster.x, monster.z]
          );
        }
      }
    }

    if (monster.isBoss && attacker && !attacker.isBot) {
      const prof = getOrCreateProfile(attacker.callsign);
      prof.ironCredits += 25;
      prof.updatedAt = Date.now();
      saveStore();
    }

    // Volatile death eruption on Tier 4+
    if (monster.volatileBurst) {
      broadcast(room, {
        type: 'explosion',
        x: monster.x,
        y: monster.y + 0.9,
        z: monster.z,
        radius: 3.4,
        causeId: monster.id,
        destroyedBlocks: [],
        color: evo.eyeColor,
      });
      for (const p of room.players.values()) {
        if (!p.alive || p.downed) continue;
        const dist = Math.hypot(p.x - monster.x, p.z - monster.z);
        if (dist < 3.4) {
          applyDamageToPlayer(room, p, Math.round(16 * (1 - dist / 3.8)), monster.x, monster.z, `${evo.name} BURST`);
        }
      }
    }

    const hasScavenger = attacker?.tacticalPerk === 'scavenger';
    const dropChance = hasScavenger ? 0.38 : 0.16;
    if (monster.isBoss || Math.random() < dropChance) {
      const forcedKind: PickupKind | undefined = monster.isBoss
        ? 'overcharge'
        : hasScavenger && Math.random() < 0.72
        ? 'ammo'
        : undefined;
      dropFieldPickup(room, monster.x, monster.y, monster.z, forcedKind);
    }

    if (monster.isBoss || weapon === 'grenade' || weapon === 'barrel' || weapon === 'tesla' || Math.random() < 0.35) {
      const kf: KillFeedItem = {
        id: `kf_${room.nextEntityId++}`,
        killerId: attacker ? attacker.id : 'guard',
        killerName: attacker ? attacker.callsign : 'CITADEL',
        victimId: monster.id,
        victimName: targetLabel,
        weapon,
        headshot: headshot || brokeCrystal,
        timestamp: Date.now(),
      };
      broadcast(room, { type: 'kill_feed', item: kf });
    }
  }

  return killed;
}

function applyBlockDamage(
  room: GameRoom,
  blockId: string,
  damage: number,
  byId: string,
  chainDepth = 0
): boolean {
  const state = room.blocks.get(blockId);
  const def = room.blockDefMap.get(blockId);
  if (!state || !def || state.destroyed) return false;

  state.hp = Math.max(0, state.hp - Math.round(damage));
  if (state.hp <= 0) {
    state.destroyed = true;
    const actor = room.players.get(byId);
    if (actor) actor.blocksDestroyed += 1;

    broadcast(room, {
      type: 'block_update',
      id: blockId,
      hp: 0,
      maxHp: state.maxHp || def.maxHp,
      material: state.material || def.material,
      destroyed: true,
      byId,
    });

    if (def.material === 'barrel' && chainDepth < 4) {
      triggerExplosion(room, def.x, def.y, def.z, 7.6, 175, byId, 'barrel', chainDepth + 1);
    }
    return true;
  }

  broadcast(room, {
    type: 'block_update',
    id: blockId,
    hp: state.hp,
    maxHp: state.maxHp || def.maxHp,
    material: state.material || def.material,
    destroyed: false,
    byId,
  });
  return false;
}

function triggerExplosion(
  room: GameRoom,
  x: number,
  y: number,
  z: number,
  radius: number,
  maxDamage: number,
  causeId: string,
  causeWeapon: 'grenade' | 'barrel' | 'turret',
  chainDepth = 0
) {
  const destroyedBlocks: string[] = [];

  for (const def of room.arena.destructibles) {
    const st = room.blocks.get(def.id);
    if (!st || st.destroyed) continue;
    const dist = Math.hypot(def.x - x, def.y - y, def.z - z);
    if (dist <= radius + 0.8) {
      const falloff = Math.max(0.25, 1 - dist / (radius + 1.2));
      const broke = applyBlockDamage(room, def.id, maxDamage * 1.45 * falloff, causeId, chainDepth);
      if (broke) destroyedBlocks.push(def.id);
    }
  }

  const attacker = room.players.get(causeId) || null;
  for (const m of Array.from(room.monsters.values())) {
    const dist = Math.hypot(m.x - x, m.y + 0.9 - y, m.z - z);
    if (dist <= radius) {
      const falloff = Math.max(0.32, 1 - dist / (radius + 0.8));
      damageMonster(
        room,
        m,
        maxDamage * falloff,
        attacker,
        causeWeapon,
        false,
        false,
        [m.x, m.y + 1.0, m.z],
        true,
        [x, z]
      );
    }
  }

  broadcast(room, {
    type: 'explosion',
    x,
    y,
    z,
    radius,
    causeId,
    destroyedBlocks,
  });
}

function finishRun(room: GameRoom, storyVictory = false) {
  if (room.matchPhase === 'game_over') return;
  room.matchPhase = 'game_over';
  room.resetTimer = storyVictory ? 25.0 : 11.0;

  const storyChapter = room.storyChapterId ? getStoryChapter(room.storyChapterId) : null;
  const nextChapterId =
    storyVictory && storyChapter && storyChapter.id < STORY_CHAPTERS.length
      ? storyChapter.id + 1
      : null;

  const board = buildScoreboard(room);
  const mvp = board[0]?.callsign || 'SQUAD';
  const durationSec = Math.max(10, Math.round((Date.now() - room.matchStartTs) / 1000));
  const waveReached = room.wave;
  const creditMult = room.dailyDef ? room.dailyDef.creditMult : 1.0;
  const storyBonusCredits = storyVictory && storyChapter ? storyChapter.rewardCredits : 0;

  const participants = board.map((row, idx) => {
    const rpDelta = Math.round(
      (waveReached - 1) * 14 +
        Math.min(24, Math.floor(row.kills / 5)) +
        (storyVictory ? 45 : 0) -
        (waveReached <= 1 && !storyVictory ? 8 : 0)
    );
    const creditsEarned = Math.round((waveReached * 22 + row.kills * 1.4) * creditMult) + storyBonusCredits;
    row.rpDelta = rpDelta;
    row.creditsEarned = creditsEarned;
    return {
      callsign: row.callsign,
      isBot: row.isBot,
      kills: row.kills,
      deaths: row.deaths,
      headshots: row.headshots,
      blocksDestroyed: row.blocksDestroyed,
      accuracy: row.accuracy,
      placement: idx + 1,
      rpDelta,
      creditsEarned,
    };
  });

  const humanUpdates = new Map<string, { rpDelta: number; creditsEarned: number; newRp: number; newCredits: number; newTier: PlayerProfileStats['tier'] }>();
  for (const p of room.players.values()) {
    if (p.isBot) continue;
    const part = participants.find((x) => x.callsign === p.callsign);
    const rpDelta = part ? part.rpDelta : 0;
    const creditsEarned = part ? part.creditsEarned : 20;
    const prof = getOrCreateProfile(p.callsign);
    prof.rp = Math.max(100, prof.rp + rpDelta);
    prof.tier = getRankFromRp(prof.rp).tier;
    prof.ironCredits = (prof.ironCredits || 0) + creditsEarned;
    prof.matches += 1;
    if (waveReached >= 4 || storyVictory) prof.wins += 1;
    if (storyVictory && storyChapter) {
      if (!Array.isArray(prof.completedChapters)) prof.completedChapters = [];
      if (!prof.completedChapters.includes(storyChapter.id)) {
        prof.completedChapters.push(storyChapter.id);
        prof.completedChapters.sort((a, b) => a - b);
      }
    }
    prof.kills += p.kills;
    prof.deaths += p.deaths;
    prof.headshots += p.headshots;
    prof.shotsFired += p.shotsFired;
    prof.shotsHit += p.shotsHit;
    prof.blocksDestroyed += p.blocksDestroyed;
    prof.bestStreak = Math.max(prof.bestStreak, p.bestStreak);
    prof.highestWave = Math.max(prof.highestWave || 1, waveReached);
    prof.lastPlayed = Date.now();
    prof.updatedAt = Date.now();

    // Daily Challenge Leaderboard tracking
    if (room.isDaily && room.dailyDef) {
      const dKey = room.dailyDef.dateKey;
      if (prof.dailyDateKey !== dKey || waveReached > (prof.dailyBestWave || 0)) {
        prof.dailyDateKey = dKey;
        prof.dailyBestWave = waveReached;
      }
      store.dailyRuns.push({
        callsign: prof.callsign,
        tier: prof.tier,
        waveReached,
        kills: p.kills,
        dateKey: dKey,
        timestamp: Date.now(),
      });
      store.dailyRuns = store.dailyRuns.slice(-120);
    }

    p.rp = prof.rp;
    p.tier = prof.tier;
    humanUpdates.set(p.id, {
      rpDelta,
      creditsEarned,
      newRp: prof.rp,
      newCredits: prof.ironCredits,
      newTier: prof.tier,
    });
  }

  store.matches.unshift({
    id: `m_${Date.now()}_${Math.floor(Math.random() * 999)}`,
    timestamp: Date.now(),
    roomId: room.id,
    biome: room.biome,
    isDaily: room.isDaily,
    winnerCallsign: mvp,
    waveReached,
    durationSec,
    participants: participants.map(({ creditsEarned: _ce, ...rest }) => rest),
  });
  store.matches = store.matches.slice(0, 40);
  saveStore();

  for (const p of room.players.values()) {
    if (p.isBot) continue;
    const upd = humanUpdates.get(p.id);
    sendTo(p.ws, {
      type: 'match_end',
      winnerName: mvp,
      waveReached,
      scoreboard: board,
      yourRpDelta: upd ? upd.rpDelta : 0,
      yourCreditsEarned: upd ? upd.creditsEarned : 20,
      newRp: upd ? upd.newRp : p.rp,
      newCredits: upd ? upd.newCredits : 0,
      newTier: upd ? upd.newTier : p.tier,
      nextRoundIn: room.resetTimer,
      storyVictory,
      storyChapterId: room.storyChapterId ?? undefined,
      nextChapterId: nextChapterId ?? undefined,
    });
  }
}

function resetRoomForNewRun(room: GameRoom) {
  // Dynamically shuffle a fresh procedural map layout on every match reset!
  const nextSeed = computeMapSeed(room.isDaily, room.dailyDef);
  room.arena = generateArenaLayout(room.biome, room.extraBarrels, nextSeed);
  room.blockDefMap = new Map<string, DestructibleBlockDef>();
  for (const b of room.arena.destructibles) room.blockDefMap.set(b.id, b);

  room.blocks = createInitialBlocks(room.arena);
  room.pickups = createInitialPickups(room.arena);
  room.monsters.clear();
  room.turrets.clear();
  room.scrapShards.clear();
  room.hazards.clear();
  room.hazardSpawnTimer = 10.5;
  room.weather = { ...DEFAULT_WEATHER_STATE, timeLeft: 24 + Math.random() * 10 };
  room.acidTickTimer = 2.0;
  room.supplyBeacon = { active: false, x: 0, z: -14.5, progress: 0, timeLeft: 0 };
  room.matchStartTs = Date.now();
  const blockArray = Array.from(room.blocks.values());
  const pickupArray = Array.from(room.pickups.values());

  for (const p of room.players.values()) {
    const sp = chooseSafeSpawn(room);
    const prof = p.isBot ? null : getOrCreateProfile(p.callsign);
    const plateLv = prof?.skills.reinforced_plating || 0;
    const engLv = prof?.skills.field_engineer || 0;
    const rerollLv = prof?.skills.tactical_reroll || 0;
    const perk: TacticalPerkId = prof?.equippedPerk || DEFAULT_TACTICAL_PERK;
    const fortifiedBonus = !p.isBot && perk === 'fortified' ? 35 : 0;

    p.kills = 0;
    p.deaths = 0;
    p.headshots = 0;
    p.blocksDestroyed = 0;
    p.shotsFired = 0;
    p.shotsHit = 0;
    p.streak = 0;
    p.upgrades = engLv > 0 ? { turret: 1 } : {};
    p.upgradePicked = false;
    p.tacticalPerk = p.isBot ? undefined : perk;
    p.maxHp = p.isBot ? 120 : 100 + plateLv * 15;
    p.hp = p.maxHp;
    p.maxShield = p.isBot ? 40 : plateLv * 12 + fortifiedBonus;
    p.shield = p.maxShield;
    p.scrap = p.isBot ? 0 : engLv * 45;
    p.overdriveCharge = 0;
    p.overdriveActive = false;
    p.overdriveTimer = 0;
    p.rerollsLeft = rerollLv;
    p.alive = true;
    p.downed = false;
    p.downedTimer = 0;
    p.reviveProgress = 0;
    p.spawnShieldTimer = 2.0;
    p.x = sp.x;
    p.y = sp.y;
    p.z = sp.z;
    p.yaw = sp.yaw;

    const storyStartWave = room.storyChapterId ? getStoryChapter(room.storyChapterId)?.startWave || 1 : 1;
    p.deadeyeLv = prof?.skills.deadeye_optics || 0;
    p.claimedMissions.clear();
    if (!p.isBot) {
      sendTo(p.ws, {
        type: 'match_reset',
        mapSeed: room.arena.seed,
        mapLayoutName: room.arena.layoutName,
        blocks: blockArray,
        pickups: pickupArray,
        wave: storyStartWave,
        spawn: sp,
        permanentSkills: prof ? { ...prof.skills } : {},
        upgrades: { ...p.upgrades },
        scrap: p.scrap,
        hp: p.hp,
        maxHp: p.maxHp,
        shield: p.shield,
        maxShield: p.maxShield,
        rerollsLeft: p.rerollsLeft,
      });
    }
  }

  const startW = room.storyChapterId ? getStoryChapter(room.storyChapterId)?.startWave || 1 : 1;
  startWave(room, startW);
}

// --- EVOLVING STALKER HORDE AI (30Hz) ---
function tickMonsters(room: GameRoom, dt: number) {
  const monstersArr = Array.from(room.monsters.values());
  const targets = Array.from(room.players.values()).filter((p) => p.alive && !p.downed);

  // Collect active Frost Pylons & Laser Barriers
  const frostPylons = Array.from(room.turrets.values()).filter((t) => t.kind === 'frost');
  const barriers = Array.from(room.turrets.values()).filter((t) => t.kind === 'barrier');

  for (const m of monstersArr) {
    if (!room.monsters.has(m.id)) continue;

    m.attackCooldown = Math.max(0, m.attackCooldown - dt);
    m.attackAnimTimer = Math.max(0, m.attackAnimTimer - dt);
    m.spitCooldown = Math.max(0, m.spitCooldown - dt);
    m.breachCooldown = Math.max(0, m.breachCooldown - dt);
    m.slamCooldown = Math.max(0, m.slamCooldown - dt);
    m.cryoTimer = Math.max(0, (m.cryoTimer || 0) - dt);
    m.attacking = m.attackAnimTimer > 0;

    // Check Frost Pylon Slow Field & Cryo Rounds Chill
    let slowed = m.cryoTimer > 0;
    if (!slowed) {
      for (const fp of frostPylons) {
        if (Math.hypot(m.x - fp.x, m.z - fp.z) <= 7.5) {
          slowed = true;
          break;
        }
      }
    }
    m.slowed = slowed;

    if (targets.length === 0) continue;

    let target = targets[0];
    let bestDist = Infinity;
    for (const p of targets) {
      const d = Math.hypot(p.x - m.x, p.z - m.z);
      if (d < bestDist) {
        bestDist = d;
        target = p;
      }
    }

    const dx = target.x - m.x;
    const dz = target.z - m.z;
    const dist = Math.max(0.01, Math.hypot(dx, dz));
    const desiredYaw = Math.atan2(dx, dz);
    m.yaw = desiredYaw;

    // --- BOSS TELEGRAPHED GROUND-SLAM SHOCKWAVE ---
    if (m.isBoss) {
      if (m.slamCharging) {
        m.slamChargeTimer -= dt;
        m.slamChargeProgress = Math.min(1, Math.max(0, 1 - m.slamChargeTimer / 1.25));
        if (m.slamChargeTimer <= 0) {
          m.slamCharging = false;
          m.slamChargeProgress = 0;
          m.slamCooldown = 8.0;
          const slamRadius = 8.5;
          broadcast(room, {
            type: 'boss_slam',
            x: m.x,
            y: m.y,
            z: m.z,
            radius: slamRadius,
          });
          // Players who jump above 0.72m cleanly dodge the ground shockwave!
          for (const p of targets) {
            const pDist = Math.hypot(p.x - m.x, p.z - m.z);
            if (pDist <= slamRadius && p.y < 0.72) {
              const dmg = Math.round(36 * (1 - pDist / (slamRadius + 2.5)));
              applyDamageToPlayer(room, p, dmg, m.x, m.z, 'DREADLORD SLAM');
            }
          }
        }
        continue; // Boss pauses while charging slam so players can shoot crystals & jump!
      } else if (m.slamCooldown <= 0 && dist < 13.5 && dist > 2.2) {
        m.slamCharging = true;
        m.slamChargeTimer = 1.25;
        m.slamChargeProgress = 0;
        continue;
      }
    }

    // Swarm separation
    let sepX = 0;
    let sepZ = 0;
    for (const other of monstersArr) {
      if (other.id === m.id) continue;
      const ox = m.x - other.x;
      const oz = m.z - other.z;
      const od = Math.hypot(ox, oz);
      if (od > 0.01 && od < 1.35) {
        sepX += (ox / od) * (1.35 - od);
        sepZ += (oz / od) * (1.35 - od);
      }
    }

    const dirX = dx / dist;
    const dirZ = dz / dist;
    const moveSpeed = m.speed * (slowed ? 0.5 : 1.0);
    const step = moveSpeed * dt;
    let vx = dirX + sepX * 0.6;
    let vz = dirZ + sepZ * 0.6;
    const vLen = Math.hypot(vx, vz) || 1;
    vx /= vLen;
    vz /= vLen;

    const meleeRange = m.isBoss ? 2.45 : 1.85;
    if (dist > meleeRange - 0.25) {
      const nx = m.x + vx * step;
      const nz = m.z + vz * step;
      const radius = m.isBoss ? 0.65 : 0.45;

      // Check Laser Barrier collision & zap!
      let blockedByBarrier = false;
      for (const bar of barriers) {
        const bd = Math.hypot(nx - bar.x, nz - bar.z);
        if (bd < 1.85) {
          blockedByBarrier = true;
          if (m.breachCooldown <= 0) {
            m.breachCooldown = 0.7;
            bar.hp = Math.max(0, bar.hp - m.meleeDamage * 0.65);
            if (bar.hp <= 0) room.turrets.delete(bar.id);
            const owner = room.players.get(bar.ownerId) || null;
            damageMonster(room, m, 16, owner, 'barrier', false, false, [m.x, m.y + 1.0, m.z]);
          }
          break;
        }
      }

      if (!blockedByBarrier) {
        if (!collidesWorld(room, nx, nz, radius, m.y)) {
          m.x = nx;
          m.z = nz;
        } else {
          if (m.canBreachCover && m.breachCooldown <= 0) {
            const blocker = findBlockingBlock(room, nx, nz, radius + 0.35);
            if (blocker) {
              m.breachCooldown = 0.85;
              m.attackAnimTimer = 0.28;
              applyBlockDamage(room, blocker.id, m.meleeDamage * 1.45, m.id);
            }
          }
          const slideAngles = [Math.PI / 2.6, -Math.PI / 2.6, Math.PI / 1.8, -Math.PI / 1.8];
          for (const ang of slideAngles) {
            const ca = Math.cos(ang);
            const sa = Math.sin(ang);
            const sx = m.x + (vx * ca - vz * sa) * step;
            const sz = m.z + (vx * sa + vz * ca) * step;
            if (!collidesWorld(room, sx, sz, radius, m.y)) {
              m.x = sx;
              m.z = sz;
              break;
            }
          }
        }
      }
      m.y = getFloorHeightAt(room, m.x, m.z, m.y);
    }

    // Melee lunge attack
    if (dist <= meleeRange && Math.abs(target.y - m.y) < 1.8 && m.attackCooldown <= 0) {
      m.attackCooldown = m.isBoss ? 1.15 : 1.0;
      m.attackAnimTimer = 0.32;
      const evo = getEvolutionForWave(m.evolutionTier);
      applyDamageToPlayer(room, target, m.meleeDamage, m.x, m.z, m.isBoss ? `ALPHA ${evo.name}` : evo.name);
    }

    // Ranged Plasma Spit on Evolution 4+
    if (m.canSpitPlasma && m.spitCooldown <= 0 && dist > 6.5 && dist < 34) {
      const originY = m.y + (m.isBoss ? 2.0 : 1.45);
      const targetY = target.y + 1.25;
      if (hasLineOfSight(room, m.x, originY, m.z, target.x, targetY, target.z)) {
        m.spitCooldown = m.isBoss ? 2.4 : 3.6 + Math.random() * 1.8;
        m.attackAnimTimer = 0.25;
        const spread = 0.75;
        const aimX = target.x + (Math.random() - 0.5) * spread;
        const aimZ = target.z + (Math.random() - 0.5) * spread;
        broadcast(room, {
          type: 'shot',
          shooterId: m.id,
          weapon: 'plasma',
          origin: [m.x, originY, m.z],
          endPoint: [aimX, targetY, aimZ],
        });
        if (Math.hypot(aimX - target.x, aimZ - target.z) < 0.72) {
          const evo = getEvolutionForWave(m.evolutionTier);
          applyDamageToPlayer(room, target, Math.round(m.meleeDamage * 0.62), m.x, m.z, `${evo.name} PLASMA`);
        }
      }
    }
  }
}

// --- DEPLOYABLE GUARDS TICK (SENTRY, FROST, MED DRONE, BARRIER) ---
function tickTurrets(room: GameRoom, dt: number) {
  const monsters = Array.from(room.monsters.values());

  for (const t of room.turrets.values()) {
    t.fireCooldown = Math.max(0, t.fireCooldown - dt);
    t.pulseCooldown = Math.max(0, t.pulseCooldown - dt);

    if (t.kind === 'drone') {
      // Medic & Ammo Drone hovers and heals nearby squadmates!
      t.yaw += dt * 1.4;
      if (t.pulseCooldown <= 0) {
        t.pulseCooldown = 2.5;
        for (const p of room.players.values()) {
          if (!p.alive || p.downed) continue;
          if (Math.hypot(p.x - t.x, p.z - t.z) <= 6.5) {
            p.hp = Math.min(p.maxHp, p.hp + 12);
            if (p.maxShield > 0) p.shield = Math.min(p.maxShield, p.shield + 10);
          }
        }
      }
      continue;
    }

    if (t.kind === 'frost') {
      t.yaw += dt * 1.8;
      continue;
    }

    if (t.kind === 'barrier') {
      continue;
    }

    // Auto-Sentry Turret targeting
    if (t.fireCooldown > 0 || monsters.length === 0) continue;

    let best: RoomMonster | null = null;
    let bestDist = 28 + t.level * 3;
    for (const m of monsters) {
      if (!room.monsters.has(m.id)) continue;
      const d = Math.hypot(m.x - t.x, m.z - t.z);
      if (d < bestDist && hasLineOfSight(room, t.x, t.y + 1.0, t.z, m.x, m.y + 1.1, m.z)) {
        bestDist = d;
        best = m;
      }
    }

    if (best) {
      const owner = room.players.get(t.ownerId) || null;
      const hasNapalm = owner ? getActiveSynergies(owner.upgrades).includes('napalm_guard') : false;
      t.yaw = Math.atan2(best.x - t.x, best.z - t.z);
      t.fireCooldown = Math.max(0.14, 0.34 - t.level * 0.055);
      const dmg = (17 + t.level * 8) * (hasNapalm ? 1.25 : 1.0);
      broadcast(room, {
        type: 'shot',
        shooterId: t.id,
        weapon: 'turret',
        origin: [t.x, t.y + 1.0, t.z],
        endPoint: [best.x, best.y + 1.15, best.z],
        napalm: hasNapalm,
      });
      damageMonster(room, best, dmg, owner, 'turret', false, false, [best.x, best.y + 1.15, best.z]);

      // NAPALM GUARD SYNERGY: Explosive splash around target!
      if (hasNapalm) {
        const bx = best.x;
        const by = best.y + 0.9;
        const bz = best.z;
        broadcast(room, {
          type: 'explosion',
          x: bx,
          y: by,
          z: bz,
          radius: 3.2,
          causeId: t.ownerId,
          destroyedBlocks: [],
          color: '#F97316',
        });
        for (const other of Array.from(room.monsters.values())) {
          if (other.id === best.id) continue;
          if (Math.hypot(other.x - bx, other.z - bz) <= 3.2) {
            damageMonster(room, other, dmg * 0.6, owner, 'turret', false, false, [other.x, other.y + 1, other.z], true);
          }
        }
      }
    }
  }
}

// --- ALLY CO-OP AI SQUAD GUARDS (INCLUDING AUTO-REVIVING DOWNED PLAYERS!) ---
function tickAllyBots(room: GameRoom, dt: number) {
  const monsters = Array.from(room.monsters.values());
  const downedAllies = Array.from(room.players.values()).filter((p) => p.downed);

  for (const bot of room.players.values()) {
    if (!bot.isBot || !bot.bot || !bot.alive) continue;
    const brain = bot.bot;
    brain.retargetTimer -= dt;
    brain.strafeTimer -= dt;
    brain.fireCooldown -= dt;

    // Priority 1: Rush to revive downed human squadmate!
    if (downedAllies.length > 0) {
      const fallen = downedAllies[0];
      const d = Math.hypot(fallen.x - bot.x, fallen.z - bot.z);
      if (d <= 2.6) {
        fallen.reviveProgress = Math.min(1, (fallen.reviveProgress || 0) + dt * 0.55);
        if (fallen.reviveProgress >= 1) {
          revivePlayer(room, fallen, bot.callsign);
        }
      } else {
        const speed = 6.2 * dt;
        const nx = bot.x + ((fallen.x - bot.x) / d) * speed;
        const nz = bot.z + ((fallen.z - bot.z) / d) * speed;
        if (!collidesWorld(room, nx, nz, 0.45, bot.y)) {
          bot.x = nx;
          bot.z = nz;
          bot.y = getFloorHeightAt(room, bot.x, bot.z, bot.y);
        }
      }
    }

    let nearest: RoomMonster | null = null;
    let nearestDist = Infinity;
    for (const m of monsters) {
      if (!room.monsters.has(m.id)) continue;
      const d = Math.hypot(m.x - bot.x, m.z - bot.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = m;
      }
    }

    if (brain.retargetTimer <= 0) {
      brain.retargetTimer = 2.0 + Math.random() * 1.5;
      const anchor = room.arena.spawns[Math.floor(Math.random() * room.arena.spawns.length)];
      brain.targetX = anchor.x + (Math.random() - 0.5) * 14;
      brain.targetZ = anchor.z + (Math.random() - 0.5) * 14;
    }
    if (brain.strafeTimer <= 0) {
      brain.strafeTimer = 1.0 + Math.random() * 1.0;
      brain.strafeDir = Math.random() < 0.5 ? -1 : 1;
    }

    let mx = brain.targetX - bot.x;
    let mz = brain.targetZ - bot.z;
    if (nearest && nearestDist < 8.5 && downedAllies.length === 0) {
      mx = bot.x - nearest.x;
      mz = bot.z - nearest.z;
    }
    const len = Math.hypot(mx, mz) || 1;
    const dirX = mx / len;
    const dirZ = mz / len;
    const speed = 5.4 * dt;
    const sx = -dirZ * brain.strafeDir * 0.45;
    const sz = dirX * brain.strafeDir * 0.45;
    const nx = bot.x + (dirX + sx) * speed;
    const nz = bot.z + (dirZ + sz) * speed;
    if (!collidesWorld(room, nx, nz, 0.45, bot.y)) {
      bot.x = nx;
      bot.z = nz;
      bot.y = getFloorHeightAt(room, bot.x, bot.z, bot.y);
    }

    if (nearest && nearestDist < 36) {
      bot.yaw = Math.atan2(nearest.x - bot.x, nearest.z - bot.z);
      if (brain.fireCooldown <= 0 && hasLineOfSight(room, bot.x, bot.y + 1.5, bot.z, nearest.x, nearest.y + 1.15, nearest.z)) {
        const spec = WEAPONS[bot.weapon];
        brain.fireCooldown = bot.weapon === 'shotgun' ? 0.72 : 0.24;
        bot.shotsFired += 1;
        broadcast(room, {
          type: 'shot',
          shooterId: bot.id,
          weapon: bot.weapon,
          origin: [bot.x, bot.y + 1.48, bot.z],
          endPoint: [nearest.x, nearest.y + 1.15, nearest.z],
        });
        if (Math.random() < 0.72) {
          bot.shotsHit += 1;
          const hs = Math.random() < 0.24;
          const dmg = spec.damage * (hs ? 1.8 : 1.0) * (bot.weapon === 'shotgun' ? 3.0 : 1.0);
          damageMonster(room, nearest, dmg, bot, bot.weapon, hs, false, [nearest.x, nearest.y + 1.15, nearest.z]);
        }
      }
    }
  }
}

function revivePlayer(room: GameRoom, target: RoomPlayer, reviverName: string) {
  target.downed = false;
  target.downedTimer = 0;
  target.reviveProgress = 0;
  target.alive = true;
  target.hp = Math.round(target.maxHp * 0.65);
  target.shield = target.maxShield;
  target.spawnShieldTimer = 2.5;
  sendTo(target.ws, {
    type: 'respawn',
    spawn: { x: target.x, y: target.y, z: target.z, yaw: target.yaw },
    hp: target.hp,
    shield: target.shield,
    revivedBy: reviverName,
  });
}

function tickPickupsScrapAndBeacon(room: GameRoom, dt: number) {
  const livingHumansAndBots = Array.from(room.players.values()).filter((p) => p.alive && !p.downed);

  // 1. Field Pickups
  for (const [id, pk] of room.pickups.entries()) {
    if (!pk.active) {
      if (pk.isPad) {
        pk.respawnTimer -= dt;
        if (pk.respawnTimer <= 0) pk.active = true;
      }
      continue;
    }
    if (!pk.isPad) {
      pk.despawnTimer -= dt;
      if (pk.despawnTimer <= 0) {
        room.pickups.delete(id);
        continue;
      }
    }

    for (const p of livingHumansAndBots) {
      const dist = Math.hypot(p.x - pk.x, p.z - pk.z);
      if (dist <= 1.85 && Math.abs(p.y - pk.y) <= 2.2) {
        if (pk.kind === 'medkit' && p.hp >= p.maxHp && p.shield >= p.maxShield) continue;
        let bonusGrenade = false;
        if (pk.kind === 'medkit') {
          p.hp = Math.min(p.maxHp, p.hp + 45);
          if (p.maxShield > 0) p.shield = Math.min(p.maxShield, p.shield + 30);
        } else if (pk.kind === 'overcharge') {
          p.hp = Math.min(p.maxHp + 35, Math.max(p.hp, p.maxHp) + 35);
          p.shield = p.maxShield;
          bonusGrenade = true;
        } else {
          bonusGrenade = Math.random() < 0.45;
        }

        if (pk.isPad) {
          pk.active = false;
          pk.respawnTimer = 20;
        } else {
          room.pickups.delete(id);
        }

        broadcast(room, {
          type: 'pickup_collected',
          pickupId: pk.id,
          kind: pk.kind,
          playerId: p.id,
          newHp: p.hp,
          newShield: p.shield,
          bonusGrenade,
        });
        break;
      }
    }
  }

  // 2. Magnetic Scrap Shards
  for (const [sid, shard] of room.scrapShards.entries()) {
    shard.ttl -= dt;
    if (shard.ttl <= 0) {
      room.scrapShards.delete(sid);
      continue;
    }
    for (const p of livingHumansAndBots) {
      if (p.isBot) continue;
      const dist = Math.hypot(p.x - shard.x, p.z - shard.z);
      const magnetRadius = p.tacticalPerk === 'scrap_magnet' ? 10.5 : 5.2;
      if (dist <= magnetRadius) {
        const gained =
          p.tacticalPerk === 'scrap_magnet' ? Math.round(shard.value * 1.3) : shard.value;
        p.scrap += gained;
        if (shard.isRelic) {
          p.hp = Math.min(p.maxHp + 35, p.hp + 50);
          p.shield = p.maxShield;
        }
        room.scrapShards.delete(sid);
        broadcast(room, {
          type: 'scrap_collected',
          shardId: sid,
          playerId: p.id,
          amount: gained,
          newScrap: p.scrap,
          isRelic: shard.isRelic,
        });
        break;
      }
    }
  }

  // 3. Mid-Wave Supply Drop Beacon Event
  if (
    room.matchPhase === 'playing' &&
    room.wave >= 2 &&
    !room.beaconSpawnedThisWave &&
    room.monstersToSpawn <= Math.floor(room.monstersTotal * 0.55) &&
    room.monsters.size > 0
  ) {
    room.beaconSpawnedThisWave = true;
    const [bx, bz] = BEACON_SPOTS[Math.floor(Math.random() * BEACON_SPOTS.length)];
    room.supplyBeacon = {
      active: true,
      x: bx,
      z: bz,
      progress: 0,
      timeLeft: 32,
    };
    broadcast(room, { type: 'beacon_event', status: 'spawned', x: bx, z: bz });
  }

  if (room.supplyBeacon.active && room.matchPhase === 'playing') {
    room.supplyBeacon.timeLeft -= dt;
    const insideCount = livingHumansAndBots.filter(
      (p) => Math.hypot(p.x - room.supplyBeacon.x, p.z - room.supplyBeacon.z) <= 5.5
    ).length;
    if (insideCount > 0) {
      room.supplyBeacon.progress = Math.min(1, room.supplyBeacon.progress + dt * (0.115 * insideCount));
    }
    if (room.supplyBeacon.progress >= 1) {
      room.supplyBeacon.active = false;
      const repairedBlocks: DestructibleBlockState[] = [];
      let repaired = 0;
      for (const [bid, st] of room.blocks.entries()) {
        const def = room.blockDefMap.get(bid);
        if (!def || !st.destroyed) continue;
        if (repaired < 15) {
          st.destroyed = false;
          st.hp = def.maxHp;
          st.maxHp = def.maxHp;
          st.material = def.material;
          repairedBlocks.push({ ...st });
          repaired++;
        }
      }
      for (const p of room.players.values()) {
        if (!p.alive || p.downed) continue;
        p.hp = p.maxHp;
        p.shield = p.maxShield;
        p.scrap += p.tacticalPerk === 'scrap_magnet' ? 130 : 100;
        p.rerollsLeft += 1;
      }
      broadcast(room, {
        type: 'beacon_event',
        status: 'captured',
        x: room.supplyBeacon.x,
        z: room.supplyBeacon.z,
        repairedBlocks,
      });
    } else if (room.supplyBeacon.timeLeft <= 0) {
      room.supplyBeacon.active = false;
    }
  }

  // 4. Periodic Environmental Hazards across the 1000x1000m Open World
  if (room.arena.halfSize >= 32 && room.matchPhase === 'playing') {
    const maxConcurrent = room.wave >= 3 ? 4 : 2;
    room.hazardSpawnTimer -= dt;
    if (room.hazardSpawnTimer <= 0 && room.hazards.size < maxConcurrent) {
      const kinds: HazardKind[] = ['radiation', 'gravity_shift', 'ion_surge'];
      const activeKinds = new Set(Array.from(room.hazards.values()).map((h) => h.kind));
      const candidateKinds = kinds.filter((k) => !activeKinds.has(k));
      const kind =
        candidateKinds[Math.floor(Math.random() * candidateKinds.length)] ||
        kinds[Math.floor(Math.random() * kinds.length)];
      const spec = HAZARD_SPECS[kind];

      // 75% target near an active player's position across the 1000m world; 25% landmark POIs
      const bound = room.arena.halfSize - spec.radius - 4.0;
      let hx = 0;
      let hz = 0;
      const humans = livingHumansAndBots.filter((p) => !p.isBot);
      const targets = humans.length > 0 ? humans : livingHumansAndBots;

      let placed = false;
      for (let attempt = 0; attempt < 6; attempt++) {
        if (targets.length > 0 && Math.random() < 0.75) {
          const t = targets[Math.floor(Math.random() * targets.length)];
          const ang = Math.random() * Math.PI * 2;
          const dist = 5.5 + Math.random() * 16.0;
          hx = Math.max(-bound, Math.min(bound, t.x + Math.cos(ang) * dist));
          hz = Math.max(-bound, Math.min(bound, t.z + Math.sin(ang) * dist));
        } else {
          const spots: [number, number][] = [
            [0, 0],
            [-145, -145],
            [145, -145],
            [-145, 145],
            [145, 145],
            [0, -255],
            [0, 255],
            [-255, 0],
            [255, 0],
            [-360, -340],
            [360, 340],
          ];
          const [sx, sz] = spots[Math.floor(Math.random() * spots.length)];
          hx = sx;
          hz = sz;
        }
        const overlapsExisting = Array.from(room.hazards.values()).some(
          (other) => Math.hypot(other.x - hx, other.z - hz) < other.radius + spec.radius * 0.65
        );
        if (!overlapsExisting) {
          placed = true;
          break;
        }
      }

      if (placed) {
        const id = `hz_${room.nextEntityId++}`;
        const hazard: RoomHazard = {
          id,
          kind,
          x: Number(hx.toFixed(2)),
          z: Number(hz.toFixed(2)),
          radius: spec.radius,
          phase: 'warning',
          timeLeft: spec.warningDuration,
          duration: spec.warningDuration,
          gravityMult: kind === 'gravity_shift' ? 0.38 : undefined,
          tickCooldown: 0.4,
        };
        room.hazards.set(id, hazard);
        const { tickCooldown: _tc, ...netHazard } = hazard;
        broadcast(room, { type: 'hazard_event', status: 'warning', hazard: netHazard });
      }
      room.hazardSpawnTimer = Math.max(9.5, 16.5 - room.wave * 1.1) + Math.random() * 4.5;
    }

    for (const [hid, h] of Array.from(room.hazards.entries())) {
      h.timeLeft -= dt;
      if (h.phase === 'warning') {
        if (h.timeLeft <= 0) {
          const spec = HAZARD_SPECS[h.kind];
          h.phase = 'active';
          h.timeLeft = spec.activeDuration;
          h.duration = spec.activeDuration;
          h.tickCooldown = h.kind === 'ion_surge' ? 1.1 : 0.45;
          const { tickCooldown: _tc, ...netHazard } = h;
          broadcast(room, { type: 'hazard_event', status: 'active', hazard: netHazard });
        }
        continue;
      }

      if (h.timeLeft <= 0) {
        room.hazards.delete(hid);
        const { tickCooldown: _tc, ...netHazard } = h;
        broadcast(room, { type: 'hazard_event', status: 'ended', hazard: netHazard });
        continue;
      }

      // Active hazard gameplay effects
      if (h.kind === 'radiation') {
        h.tickCooldown -= dt;
        if (h.tickCooldown <= 0) {
          h.tickCooldown = 0.65;
          for (const p of livingHumansAndBots) {
            if (Math.hypot(p.x - h.x, p.z - h.z) <= h.radius) {
              applyDamageToPlayer(room, p, 7, h.x, h.z, 'RADIATION ZONE');
            }
          }
          for (const m of Array.from(room.monsters.values())) {
            if (Math.hypot(m.x - h.x, m.z - h.z) <= h.radius) {
              m.hp = Math.max(1, m.hp - 7);
            }
          }
        }
      } else if (h.kind === 'gravity_shift') {
        // Lightly slow Stalkers inside low-G flux field so players can outmaneuver vertically
        for (const m of room.monsters.values()) {
          if (Math.hypot(m.x - h.x, m.z - h.z) <= h.radius) {
            m.slowed = true;
          }
        }
      } else if (h.kind === 'ion_surge') {
        h.tickCooldown -= dt;
        if (h.tickCooldown <= 0) {
          h.tickCooldown = 2.35;
          const { tickCooldown: _tc, ...netHazard } = h;
          broadcast(room, { type: 'hazard_event', status: 'pulse', hazard: netHazard });
          for (const p of livingHumansAndBots) {
            if (Math.hypot(p.x - h.x, p.z - h.z) <= h.radius) {
              applyDamageToPlayer(room, p, 18, h.x, h.z, 'ION SURGE');
            }
          }
          for (const m of Array.from(room.monsters.values())) {
            if (Math.hypot(m.x - h.x, m.z - h.z) <= h.radius) {
              m.hp = Math.max(1, m.hp - 30);
            }
          }
        }
      }
    }
  }
}

// --- MAIN 30Hz SIMULATION LOOP ---
const TICK_RATE = 30;
let tickCounter = 0;

setInterval(() => {
  const dt = 1 / TICK_RATE;
  tickCounter++;
  const now = Date.now();

  for (const [roomId, room] of rooms.entries()) {
    const humans = Array.from(room.players.values()).filter((p) => !p.isBot);
    const humanCount = humans.length;
    if (humanCount === 0) {
      rooms.delete(roomId);
      continue;
    }

    ensureAllyBots(room);

    room.paused = humans.every((p) => p.paused);

    if (room.paused) {
      // Simulation frozen while solo player (or entire squad) is paused
    } else if (room.matchPhase === 'game_over') {
      room.resetTimer -= dt;
      if (room.resetTimer <= 0) {
        resetRoomForNewRun(room);
      }
    } else if (room.matchPhase === 'upgrade_draft') {
      room.draftTimeLeft = Math.max(0, room.draftTimeLeft - dt);
      if (room.draftTimeLeft <= 0) {
        for (const p of room.players.values()) {
          if (!p.isBot && !p.upgradePicked && p.draftChoices.length > 0) {
            applyUpgradeToPlayer(room, p, p.draftChoices[0]);
          }
        }
        startWave(room, room.wave + 1);
      }
    } else {
      // Combat Phase
      room.telegraphTimer = Math.max(0, room.telegraphTimer - dt);

      const maxConcurrent = Math.min(28, 8 + room.wave * 3 + getSquadCount(room) * 2);
      room.spawnCooldown -= dt;
      if (room.monstersToSpawn > 0 && room.monsters.size < maxConcurrent && room.spawnCooldown <= 0) {
        spawnMonsterFromGate(room);
        room.spawnCooldown = Math.max(0.38, 1.35 - room.wave * 0.11);
      }

      // Player timers: Shield regen, Overdrive duration, Last Stand Bleedout, Respawns
      for (const p of room.players.values()) {
        if (p.spawnShieldTimer > 0) p.spawnShieldTimer = Math.max(0, p.spawnShieldTimer - dt);

        if (p.overdriveActive) {
          p.overdriveTimer -= dt;
          if (p.overdriveTimer <= 0) {
            p.overdriveActive = false;
            p.overdriveCharge = 0;
            broadcast(room, { type: 'overdrive_state', playerId: p.id, active: false, duration: 0 });
          }
        }

        if (p.downed) {
          p.downedTimer = Math.max(0, (p.downedTimer || 0) - dt);
          if (p.downedTimer <= 0) {
            p.downed = false;
            p.alive = false;
            p.deaths += 1;
            p.streak = 0;
            p.respawnTimer = 8.0;
            sendTo(p.ws, {
              type: 'damaged',
              amount: 0,
              fromX: p.x,
              fromZ: p.z,
              attackerName: 'BLED OUT',
              hp: 0,
              shield: 0,
              shieldBroken: false,
              killed: true,
              downed: false,
            });
            checkSquadWipe(room);
          }
        } else if (p.alive && p.maxShield > 0 && p.shield < p.maxShield) {
          const regenDelayMs = p.tacticalPerk === 'fortified' ? 2100 : 3500;
          const regenRate = p.tacticalPerk === 'fortified' ? 26 : 18;
          if (now - p.lastDamagedTs > regenDelayMs) {
            p.shield = Math.min(p.maxShield, p.shield + regenRate * dt);
          }
        }

        if (!p.alive && !p.downed) {
          p.respawnTimer -= dt;
          const anyStanding = Array.from(room.players.values()).some((o) => o.alive && !o.downed);
          if (p.respawnTimer <= 0 && anyStanding) {
            const sp = chooseSafeSpawn(room);
            p.alive = true;
            p.hp = p.maxHp;
            p.shield = p.maxShield;
            p.x = sp.x;
            p.y = sp.y;
            p.z = sp.z;
            p.yaw = sp.yaw;
            p.spawnShieldTimer = 2.5;
            if (!p.isBot) {
              sendTo(p.ws, { type: 'respawn', spawn: sp, hp: p.hp, shield: p.shield });
            }
          }
        }
      }

      tickMonsters(room, dt);
      tickTurrets(room, dt);
      tickAllyBots(room, dt);
      tickPickupsScrapAndBeacon(room, dt);
      tickWeather(room, dt);

      // Mid-wave Story Mode Comms radio transmission
      if (
        room.storyChapterId &&
        !room.storyMidCommSent &&
        room.monstersToSpawn <= Math.floor(room.monstersTotal * 0.45) &&
        room.monsters.size > 0
      ) {
        room.storyMidCommSent = true;
        const ch = getStoryChapter(room.storyChapterId);
        if (ch && room.wave === ch.startWave) {
          broadcast(room, {
            type: 'story_comm',
            chapterId: ch.id,
            speaker: ch.midComm.speaker,
            text: ch.midComm.text,
            accent: ch.accent,
            mood: 'urgent',
          });
        }
      }

      if (room.monstersToSpawn === 0 && room.monsters.size === 0 && room.matchPhase === 'playing') {
        const ch = room.storyChapterId ? getStoryChapter(room.storyChapterId) : null;
        if (ch && room.wave >= ch.startWave + ch.targetWaves - 1) {
          broadcast(room, {
            type: 'story_comm',
            chapterId: ch.id,
            speaker: ch.victoryComm.speaker,
            text: ch.victoryComm.text,
            accent: ch.accent,
            mood: 'victory',
          });
          finishRun(room, true);
        } else {
          beginUpgradeDraft(room);
        }
      }
    }

    if (!room.paused || tickCounter % 6 === 0) {
      const players: NetworkPlayer[] = Array.from(room.players.values()).map((p) => ({
        id: p.id,
        callsign: p.callsign,
        isBot: p.isBot,
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: p.yaw,
        pitch: p.pitch,
        crouch: p.crouch,
        weapon: p.weapon,
        hp: Math.round(p.hp),
        maxHp: p.maxHp,
        shield: Math.round(p.shield),
        maxShield: p.maxShield,
        alive: p.alive,
        downed: p.downed,
        downedTimer: p.downedTimer,
        reviveProgress: p.reviveProgress,
        scrap: p.scrap,
        overdriveCharge: Math.round(p.overdriveCharge),
        overdriveActive: p.overdriveActive,
        rerollsLeft: p.rerollsLeft,
        kills: p.kills,
        deaths: p.deaths,
        headshots: p.headshots,
        blocksDestroyed: p.blocksDestroyed,
        shotsFired: p.shotsFired,
        shotsHit: p.shotsHit,
        streak: p.streak,
        bestStreak: p.bestStreak,
        color: p.color,
        rp: p.rp,
        tier: p.tier,
        upgrades: p.upgrades,
        upgradePicked: p.upgradePicked,
        tacticalPerk: p.tacticalPerk,
      }));

      const monsters: NetworkMonster[] = Array.from(room.monsters.values()).map((m) => ({
        id: m.id,
        evolutionTier: m.evolutionTier,
        x: m.x,
        y: m.y,
        z: m.z,
        yaw: m.yaw,
        hp: Math.round(m.hp),
        maxHp: m.maxHp,
        attacking: m.attacking,
        isBoss: m.isBoss,
        slowed: m.slowed,
        weakpointsLeft: m.weakpointsLeft,
        slamCharging: m.slamCharging,
        slamChargeProgress: m.slamChargeProgress,
      }));

      const turrets: NetworkTurret[] = Array.from(room.turrets.values()).map((t) => ({
        id: t.id,
        kind: t.kind,
        ownerId: t.ownerId,
        ownerName: t.ownerName,
        level: t.level,
        x: t.x,
        y: t.y,
        z: t.z,
        yaw: t.yaw,
        hp: Math.round(t.hp),
        maxHp: t.maxHp,
      }));

      const pickups: PickupItem[] = Array.from(room.pickups.values()).map((pk) => ({
        id: pk.id,
        kind: pk.kind,
        x: pk.x,
        y: pk.y,
        z: pk.z,
        active: pk.active,
      }));

      const scrapShards: NetworkScrapShard[] = Array.from(room.scrapShards.values()).map((s) => ({
        id: s.id,
        x: s.x,
        y: s.y,
        z: s.z,
        value: s.value,
        isRelic: s.isRelic,
      }));

      const hazards: EnvironmentalHazard[] = Array.from(room.hazards.values()).map(
        ({ tickCooldown: _tc, ...net }) => ({
          ...net,
          timeLeft: Number(Math.max(0, net.timeLeft).toFixed(1)),
        })
      );

      broadcast(room, {
        type: 'snapshot',
        players,
        monsters,
        turrets,
        pickups,
        scrapShards,
        supplyBeacon: { ...room.supplyBeacon },
        hazards,
        activeGates: room.telegraphTimer > 0 ? room.activeGates : [],
        wave: room.wave,
        monstersRemaining: room.monsters.size + room.monstersToSpawn,
        monstersTotal: room.monstersTotal,
        matchPhase: room.matchPhase,
        draftTimeLeft: Math.ceil(room.draftTimeLeft),
        onlineCount: humanCount,
        paused: room.paused,
        weather: {
          ...room.weather,
          intensity: Number(room.weather.intensity.toFixed(2)),
          timeLeft: Math.ceil(room.weather.timeLeft),
        },
      });
    }
  }
}, 1000 / TICK_RATE);

// --- EXPRESS + VITE + WEBSOCKET BOOTSTRAP ---
async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/leaderboard', (_req, res) => {
    const list = Object.values(store.profiles)
      .sort((a, b) => b.rp - a.rp || (b.highestWave || 1) - (a.highestWave || 1))
      .slice(0, 50);
    res.json({ leaderboard: list });
  });

  app.get('/api/daily', (_req, res) => {
    const daily = getDailyChallenge();
    const todayEntries = store.dailyRuns
      .filter((r) => r.dateKey === daily.dateKey)
      .sort((a, b) => b.waveReached - a.waveReached || b.kills - a.kills);
    // Deduplicate by callsign keeping best run
    const seen = new Set<string>();
    const leaderboard: DailyLeaderboardEntry[] = [];
    for (const e of todayEntries) {
      if (!seen.has(e.callsign)) {
        seen.add(e.callsign);
        leaderboard.push(e);
      }
    }
    res.json({ daily, leaderboard: leaderboard.slice(0, 25) });
  });

  app.get('/api/profile/:callsign', (req, res) => {
    const prof = getOrCreateProfile(req.params.callsign);
    res.json({ profile: prof });
  });

  app.post('/api/profile/sync', (req, res) => {
    const { callsign, profile: incoming } = req.body as {
      callsign?: string;
      profile?: Partial<PlayerProfileStats>;
    };
    const prof = getOrCreateProfile(callsign || 'OPERATIVE');
    const merged = mergeClientProfile(prof, incoming);
    res.json({ profile: merged });
  });

  app.post('/api/armory/unlock-weapon', (req, res) => {
    const { callsign, weaponId, savedProfile } = req.body as {
      callsign?: string;
      weaponId?: WeaponId;
      savedProfile?: Partial<PlayerProfileStats>;
    };
    if (!weaponId || !WEAPONS[weaponId]) {
      res.status(400).json({ error: 'Invalid weapon' });
      return;
    }
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    if (prof.unlockedWeapons.includes(weaponId)) {
      res.json({ profile: prof });
      return;
    }
    const cost = WEAPONS[weaponId].unlockCost;
    if (prof.ironCredits < cost) {
      res.status(400).json({ error: 'Not enough Iron Credits' });
      return;
    }
    prof.ironCredits -= cost;
    prof.unlockedWeapons.push(weaponId);
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.post('/api/armory/equip-loadout', (req, res) => {
    const { callsign, loadout, savedProfile } = req.body as {
      callsign?: string;
      loadout?: WeaponId[];
      savedProfile?: Partial<PlayerProfileStats>;
    };
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    if (!Array.isArray(loadout) || loadout.length !== 4) {
      res.status(400).json({ error: 'Loadout must contain 4 weapons' });
      return;
    }
    const valid = loadout.every((w) => ALL_WEAPON_IDS.includes(w) && prof.unlockedWeapons.includes(w));
    if (!valid) {
      res.status(400).json({ error: 'One or more weapons are locked' });
      return;
    }
    prof.loadout = [...loadout];
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.post('/api/armory/upgrade-skill', (req, res) => {
    const { callsign, skillId, savedProfile } = req.body as {
      callsign?: string;
      skillId?: PermanentSkillId;
      savedProfile?: Partial<PlayerProfileStats>;
    };
    if (!skillId || !PERMANENT_SKILLS[skillId]) {
      res.status(400).json({ error: 'Invalid skill' });
      return;
    }
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    const def = PERMANENT_SKILLS[skillId];
    const cur = prof.skills[skillId] || 0;
    if (cur >= def.maxLevel) {
      res.status(400).json({ error: 'Skill already maxed' });
      return;
    }
    const cost = def.baseCost + cur * def.costStep;
    if (prof.ironCredits < cost) {
      res.status(400).json({ error: 'Not enough Iron Credits' });
      return;
    }
    prof.ironCredits -= cost;
    prof.skills[skillId] = cur + 1;
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.post('/api/armory/unlock-skin', (req, res) => {
    const { callsign, skinId, savedProfile } = req.body as {
      callsign?: string;
      skinId?: WeaponSkinId;
      savedProfile?: Partial<PlayerProfileStats>;
    };
    if (!skinId || !WEAPON_SKINS[skinId]) {
      res.status(400).json({ error: 'Invalid weapon skin' });
      return;
    }
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    if (!Array.isArray(prof.unlockedSkins)) prof.unlockedSkins = ['standard'];
    if (prof.unlockedSkins.includes(skinId)) {
      res.json({ profile: prof });
      return;
    }
    const cost = WEAPON_SKINS[skinId].cost;
    if (prof.ironCredits < cost) {
      res.status(400).json({ error: 'Not enough Iron Credits' });
      return;
    }
    prof.ironCredits -= cost;
    prof.unlockedSkins.push(skinId);
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.post('/api/armory/equip-skin', (req, res) => {
    const { callsign, weaponId, skinId, applyAll, savedProfile } = req.body as {
      callsign?: string;
      weaponId?: WeaponId;
      skinId?: WeaponSkinId;
      applyAll?: boolean;
      savedProfile?: Partial<PlayerProfileStats>;
    };
    if (!skinId || !WEAPON_SKINS[skinId]) {
      res.status(400).json({ error: 'Invalid weapon skin' });
      return;
    }
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    const owned = Array.isArray(prof.unlockedSkins) ? prof.unlockedSkins : ['standard'];
    if (!owned.includes(skinId)) {
      res.status(400).json({ error: 'Skin is locked' });
      return;
    }
    if (!prof.equippedSkins || typeof prof.equippedSkins !== 'object') {
      prof.equippedSkins = {};
    }
    if (applyAll) {
      for (const wid of ALL_WEAPON_IDS) {
        prof.equippedSkins[wid] = skinId;
      }
    } else {
      if (!weaponId || !WEAPONS[weaponId]) {
        res.status(400).json({ error: 'Invalid weapon' });
        return;
      }
      prof.equippedSkins[weaponId] = skinId;
    }
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.post('/api/armory/unlock-perk', (req, res) => {
    const { callsign, perkId, savedProfile } = req.body as {
      callsign?: string;
      perkId?: TacticalPerkId;
      savedProfile?: Partial<PlayerProfileStats>;
    };
    if (!perkId || !TACTICAL_PERKS[perkId]) {
      res.status(400).json({ error: 'Invalid tactical perk' });
      return;
    }
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    if (!Array.isArray(prof.unlockedPerks)) prof.unlockedPerks = [...DEFAULT_UNLOCKED_PERKS];
    if (prof.unlockedPerks.includes(perkId)) {
      res.json({ profile: prof });
      return;
    }
    const cost = TACTICAL_PERKS[perkId].cost;
    if (prof.ironCredits < cost) {
      res.status(400).json({ error: 'Not enough Iron Credits' });
      return;
    }
    prof.ironCredits -= cost;
    prof.unlockedPerks.push(perkId);
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.post('/api/armory/equip-perk', (req, res) => {
    const { callsign, perkId, savedProfile } = req.body as {
      callsign?: string;
      perkId?: TacticalPerkId;
      savedProfile?: Partial<PlayerProfileStats>;
    };
    if (!perkId || !TACTICAL_PERKS[perkId]) {
      res.status(400).json({ error: 'Invalid tactical perk' });
      return;
    }
    const prof = mergeClientProfile(getOrCreateProfile(callsign || 'OPERATIVE'), savedProfile);
    const owned = Array.isArray(prof.unlockedPerks) ? prof.unlockedPerks : [...DEFAULT_UNLOCKED_PERKS];
    if (!owned.includes(perkId)) {
      res.status(400).json({ error: 'Tactical perk is locked' });
      return;
    }
    prof.equippedPerk = perkId;
    prof.updatedAt = Date.now();
    saveStore();
    res.json({ profile: prof });
  });

  app.get('/api/matches', (_req, res) => {
    res.json({ matches: store.matches.slice(0, 25) });
  });

  app.get('/api/rooms', (_req, res) => {
    const active = Array.from(rooms.values()).map((r) => ({
      id: r.id,
      biome: r.biome,
      isDaily: r.isDaily,
      humans: Array.from(r.players.values()).filter((p) => !p.isBot).length,
      total: r.players.size,
      botsEnabled: r.botsEnabled,
      wave: r.wave,
    }));
    res.json({ rooms: active });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let currentRoom: GameRoom | null = null;
    let playerId = '';

    ws.on('message', (raw) => {
      let msg: ClientMessage;
      try {
        msg = JSON.parse(raw.toString()) as ClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'ping') {
        sendTo(ws, { type: 'pong', t: msg.t });
        return;
      }

      if (msg.type === 'join') {
        const callsign = sanitizeCallsign(msg.callsign);
        const profile = mergeClientProfile(getOrCreateProfile(callsign), msg.savedProfile);
        const storyChapterId =
          typeof msg.storyChapterId === 'number' && getStoryChapter(msg.storyChapterId)
            ? msg.storyChapterId
            : null;
        const isDaily = !storyChapterId && Boolean(msg.isDaily);
        const targetRoomId = isDaily ? `DAILY-${getDailyChallenge().dateKey.slice(5)}` : msg.roomId;
        const room = getOrCreateRoom(
          targetRoomId,
          Boolean(msg.botsEnabled),
          msg.biome || 'dust',
          isDaily,
          storyChapterId
        );
        if (room.wave > (profile.highestWave || 1)) {
          profile.highestWave = room.wave;
          saveStore();
        }
        currentRoom = room;
        playerId = `p_${room.nextEntityId++}`;

        const sp = chooseSafeSpawn(room);
        const plateLv = profile.skills.reinforced_plating || 0;
        const engLv = profile.skills.field_engineer || 0;
        const rerollLv = profile.skills.tactical_reroll || 0;
        const deadeyeLv = profile.skills.deadeye_optics || 0;
        const ownedPerks = Array.isArray(profile.unlockedPerks)
          ? profile.unlockedPerks
          : [...DEFAULT_UNLOCKED_PERKS];
        const equippedPerk: TacticalPerkId =
          msg.tacticalPerk && ownedPerks.includes(msg.tacticalPerk)
            ? msg.tacticalPerk
            : profile.equippedPerk && ownedPerks.includes(profile.equippedPerk)
            ? profile.equippedPerk
            : DEFAULT_TACTICAL_PERK;
        const fortifiedBonus = equippedPerk === 'fortified' ? 35 : 0;
        const initLoadout = Array.isArray(msg.loadout) && msg.loadout.length > 0 ? msg.loadout : profile.loadout;
        const firstWeapon = initLoadout[0] && WEAPONS[initLoadout[0]] ? initLoadout[0] : 'carbine';

        const player: RoomPlayer = {
          id: playerId,
          callsign: profile.callsign,
          isBot: false,
          ws,
          x: sp.x,
          y: sp.y,
          z: sp.z,
          yaw: sp.yaw,
          pitch: 0,
          crouch: false,
          weapon: firstWeapon,
          hp: 100 + plateLv * 15,
          maxHp: 100 + plateLv * 15,
          shield: plateLv * 12 + fortifiedBonus,
          maxShield: plateLv * 12 + fortifiedBonus,
          alive: true,
          downed: false,
          downedTimer: 0,
          reviveProgress: 0,
          scrap: engLv * 45,
          overdriveCharge: 0,
          overdriveActive: false,
          overdriveTimer: 0,
          rerollsLeft: rerollLv,
          kills: 0,
          deaths: 0,
          headshots: 0,
          blocksDestroyed: 0,
          shotsFired: 0,
          shotsHit: 0,
          streak: 0,
          bestStreak: 0,
          color: OPERATOR_COLORS[room.players.size % OPERATOR_COLORS.length],
          rp: profile.rp,
          tier: profile.tier,
          upgrades: engLv > 0 ? { turret: 1 } : {},
          upgradePicked: false,
          tacticalPerk: equippedPerk,
          respawnTimer: 0,
          spawnShieldTimer: 2.0,
          lastDamagedTs: 0,
          lastKillTs: 0,
          multiKillCount: 0,
          draftChoices: [],
          paused: false,
          deadeyeLv,
          claimedMissions: new Set<string>(),
        };

        room.players.set(playerId, player);
        ensureAllyBots(room);

        if (room.matchPhase === 'upgrade_draft') {
          player.draftChoices = rollUpgradeChoices(player);
        }

        sendTo(ws, {
          type: 'welcome',
          playerId,
          roomId: room.id,
          biome: room.biome,
          mapSeed: room.arena.seed,
          mapLayoutName: room.arena.layoutName,
          isDaily: room.isDaily,
          dailyTitle: room.dailyDef?.title,
          dailySubtitle: room.dailyDef?.subtitle,
          storyChapterId: room.storyChapterId ?? undefined,
          storyTargetWaves: room.storyTargetWaves,
          gravityMult: room.gravityMult,
          shotgunDmgMult: room.shotgunDmgMult,
          extraBarrels: room.extraBarrels,
          wave: room.wave,
          monstersRemaining: room.monsters.size + room.monstersToSpawn,
          monstersTotal: room.monstersTotal,
          matchPhase: room.matchPhase,
          draftTimeLeft: Math.ceil(room.draftTimeLeft),
          draftChoices: player.draftChoices,
          blocks: Array.from(room.blocks.values()),
          players: Array.from(room.players.values()).map(({ ws: _w, bot: _b, claimedMissions: _cm, deadeyeLv: _dl, ...net }) => net),
          monsters: Array.from(room.monsters.values()).map((m) => ({
            id: m.id,
            evolutionTier: m.evolutionTier,
            x: m.x,
            y: m.y,
            z: m.z,
            yaw: m.yaw,
            hp: Math.round(m.hp),
            maxHp: m.maxHp,
            attacking: m.attacking,
            isBoss: m.isBoss,
            slowed: m.slowed,
            weakpointsLeft: m.weakpointsLeft,
            slamCharging: m.slamCharging,
            slamChargeProgress: m.slamChargeProgress,
          })),
          turrets: Array.from(room.turrets.values()).map(({ fireCooldown: _fc, pulseCooldown: _pc, ...net }) => net),
          pickups: Array.from(room.pickups.values()).map(({ isPad: _ip, respawnTimer: _rt, despawnTimer: _dt, ...net }) => net),
          scrapShards: Array.from(room.scrapShards.values()).map(({ ttl: _t, ...net }) => net),
          supplyBeacon: { ...room.supplyBeacon },
          hazards: Array.from(room.hazards.values()).map(({ tickCooldown: _tc, ...net }) => ({
            ...net,
            timeLeft: Number(Math.max(0, net.timeLeft).toFixed(1)),
          })),
          activeGates: room.telegraphTimer > 0 ? room.activeGates : [],
          spawn: sp,
          permanentSkills: { ...profile.skills },
          weather: {
            ...room.weather,
            intensity: Number(room.weather.intensity.toFixed(2)),
            timeLeft: Math.ceil(room.weather.timeLeft),
          },
        });

        if (room.storyChapterId) {
          const ch = getStoryChapter(room.storyChapterId);
          if (ch) {
            sendTo(ws, {
              type: 'story_comm',
              chapterId: ch.id,
              speaker: ch.introComm.speaker,
              text: ch.introComm.text,
              accent: ch.accent,
              mood: 'info',
            });
          }
        }
        return;
      }

      if (!currentRoom || !playerId) return;
      const player = currentRoom.players.get(playerId);
      if (!player) return;

      if (msg.type === 'state') {
        if (!player.alive) return;
        player.x = Math.max(-ARENA_HALF_SIZE + 0.5, Math.min(ARENA_HALF_SIZE - 0.5, msg.x));
        player.y = Math.max(0, Math.min(18, msg.y));
        player.z = Math.max(-ARENA_HALF_SIZE + 0.5, Math.min(ARENA_HALF_SIZE - 0.5, msg.z));
        player.yaw = msg.yaw;
        player.pitch = msg.pitch;
        player.crouch = Boolean(msg.crouch);
        if (WEAPONS[msg.weapon]) player.weapon = msg.weapon;
        return;
      }

      if (msg.type === 'choose_upgrade') {
        if (currentRoom.matchPhase !== 'upgrade_draft' || player.upgradePicked) return;
        if (UPGRADES[msg.upgradeId]) {
          applyUpgradeToPlayer(currentRoom, player, msg.upgradeId);
        }
        return;
      }

      if (msg.type === 'reroll_draft') {
        if (currentRoom.matchPhase !== 'upgrade_draft' || player.upgradePicked || player.rerollsLeft <= 0) return;
        player.rerollsLeft -= 1;
        player.draftChoices = rollUpgradeChoices(player);
        const nextWave = currentRoom.wave + 1;
        const nextEvo = getEvolutionForWave(nextWave);
        sendTo(player.ws, {
          type: 'upgrade_draft',
          waveCleared: currentRoom.wave,
          nextWave,
          nextEvolutionName: nextEvo.name,
          nextEvolutionSubtitle: nextEvo.subtitle,
          choices: player.draftChoices,
          draftTimeLeft: Math.ceil(currentRoom.draftTimeLeft),
          rerollsLeft: player.rerollsLeft,
        });
        return;
      }

      if (msg.type === 'activate_overdrive') {
        if (!player.alive || player.downed || player.overdriveActive || player.overdriveCharge < 100) return;
        player.overdriveActive = true;
        player.overdriveTimer = 6.5;
        broadcast(currentRoom, {
          type: 'overdrive_state',
          playerId: player.id,
          active: true,
          duration: 6.5,
        });
        return;
      }

      if (msg.type === 'deploy_turret') {
        if (!player.alive || player.downed) return;
        deployOrUpgradeTurret(currentRoom, player, msg.kind || 'sentry', msg.x, msg.y, msg.z, msg.yaw || player.yaw);
        return;
      }

      if (msg.type === 'fortify_block') {
        if (!player.alive || player.downed) return;
        const st = currentRoom.blocks.get(msg.blockId);
        const def = currentRoom.blockDefMap.get(msg.blockId);
        if (!st || !def || def.material === 'barrel') return;
        if (Math.hypot(player.x - def.x, player.z - def.z) > 7.5) return;

        const curMat: BlockMaterialType = st.material || def.material;
        const curMax = st.maxHp || def.maxHp;

        if (st.destroyed) {
          if (player.scrap < 25) return;
          player.scrap -= 25;
          st.destroyed = false;
          st.material = curMat;
          st.maxHp = curMax;
          st.hp = curMax;
        } else if (st.hp < curMax) {
          if (player.scrap < 20) return;
          player.scrap -= 20;
          st.hp = curMax;
        } else if (curMat !== 'reinforced_steel') {
          if (player.scrap < 40) return;
          player.scrap -= 40;
          const nextMat: BlockMaterialType = curMat === 'wood' ? 'brick' : 'reinforced_steel';
          const nextMax = nextMat === 'brick' ? 140 : 340;
          st.material = nextMat;
          st.maxHp = nextMax;
          st.hp = nextMax;
        } else {
          return;
        }

        broadcast(currentRoom, {
          type: 'block_update',
          id: msg.blockId,
          hp: st.hp,
          maxHp: st.maxHp,
          material: st.material,
          destroyed: false,
          byId: player.id,
          fortified: true,
        });
        return;
      }

      if (msg.type === 'revive_ally') {
        if (!player.alive || player.downed) return;
        const target = currentRoom.players.get(msg.targetId);
        if (!target || !target.downed) return;
        if (Math.hypot(player.x - target.x, player.z - target.z) > 4.0) return;
        target.reviveProgress = Math.min(1, (target.reviveProgress || 0) + 0.14);
        if (target.reviveProgress >= 1) {
          revivePlayer(currentRoom, target, player.callsign);
        }
        return;
      }

      if (msg.type === 'ping_location') {
        broadcast(currentRoom, {
          type: 'ping_broadcast',
          ping: {
            id: `ping_${currentRoom.nextEntityId++}`,
            byName: player.callsign,
            label: String(msg.label || 'ALERT').slice(0, 18),
            x: msg.x,
            y: msg.y,
            z: msg.z,
            color: player.color,
            ttl: 6.5,
          },
        });
        return;
      }

      if (msg.type === 'slide_pulse') {
        const exoLv = player.upgrades.exo_boots || 0;
        if (!player.alive || player.downed) return;
        if (exoLv > 0) {
          const radius = 3.2 + exoLv * 0.7;
          for (const m of Array.from(currentRoom.monsters.values())) {
            const dx = m.x - msg.x;
            const dz = m.z - msg.z;
            const d = Math.hypot(dx, dz);
            if (d < radius && d > 0.01) {
              const push = 2.6 + exoLv * 0.6;
              const nx = m.x + (dx / d) * push;
              const nz = m.z + (dz / d) * push;
              if (!collidesWorld(currentRoom, nx, nz, 0.45, m.y)) {
                m.x = nx;
                m.z = nz;
              }
              damageMonster(currentRoom, m, 18 + exoLv * 12, player, 'grenade', false, false, [m.x, m.y + 1, m.z]);
            }
          }
        }
        // SLIDE CLUSTER SYNERGY: Drop a live micro-cluster frag on sprint slide!
        if (getActiveSynergies(player.upgrades).includes('slide_cluster')) {
          triggerExplosion(currentRoom, msg.x, msg.y + 0.5, msg.z, 5.2, 95, player.id, 'grenade');
        }
        return;
      }

      if (msg.type === 'respawn_request') {
        if (!player.alive && !player.downed && currentRoom.matchPhase === 'playing') {
          const anyStanding = Array.from(currentRoom.players.values()).some((o) => o.alive && !o.downed);
          if (anyStanding && player.respawnTimer <= 5.5) {
            const sp = chooseSafeSpawn(currentRoom);
            player.alive = true;
            player.hp = player.maxHp;
            player.shield = player.maxShield;
            player.x = sp.x;
            player.y = sp.y;
            player.z = sp.z;
            player.yaw = sp.yaw;
            player.spawnShieldTimer = 2.5;
            sendTo(ws, { type: 'respawn', spawn: sp, hp: player.hp, shield: player.shield });
          }
        }
        return;
      }

      if (msg.type === 'pause_state') {
        player.paused = Boolean(msg.paused);
        const humans = Array.from(currentRoom.players.values()).filter((p) => !p.isBot);
        currentRoom.paused = humans.length > 0 && humans.every((p) => p.paused);
        return;
      }

      if (msg.type === 'mission_claim') {
        const missionDef = MISSION_CATALOG.find((m) => m.id === msg.missionId);
        if (!missionDef || player.claimedMissions.has(missionDef.id)) return;
        player.claimedMissions.add(missionDef.id);
        player.scrap += missionDef.rewardScrap;
        const prof = getOrCreateProfile(player.callsign);
        prof.ironCredits = (prof.ironCredits || 0) + missionDef.rewardCredits;
        prof.updatedAt = Date.now();
        saveStore();
        sendTo(ws, {
          type: 'mission_rewarded',
          missionId: missionDef.id,
          creditsEarned: missionDef.rewardCredits,
          scrapEarned: missionDef.rewardScrap,
          newCredits: prof.ironCredits,
          newScrap: player.scrap,
        });
        return;
      }

      if (msg.type === 'fire') {
        if (!player.alive || player.paused || currentRoom.paused || currentRoom.matchPhase !== 'playing') return;
        const spec = WEAPONS[msg.weapon] || WEAPONS.carbine;
        player.shotsFired += 1;

        const overclockLv = player.upgrades.overclock || 0;
        const pierceLv = player.upgrades.pierce || 0;
        const incendiaryLv = player.upgrades.incendiary || 0;
        const hollowPointLv = player.upgrades.hollow_point || 0;
        const cryoLv = player.upgrades.cryo_rounds || 0;
        const overdriveBoost = player.overdriveActive ? 1.35 : 1.0;
        const shotgunDailyBoost =
          (msg.weapon === 'shotgun' || msg.weapon === 'sawedoff') ? currentRoom.shotgunDmgMult : 1.0;
        const acidVulnBoost =
          currentRoom.weather.kind === 'acid_rain' && currentRoom.weather.intensity >= 0.4 ? 1.12 : 1.0;
        const dmgMult = (1 + overclockLv * 0.22) * overdriveBoost * shotgunDailyBoost * acidVulnBoost;
        const critMult = 1 + pierceLv * 0.35 + (player.deadeyeLv || 0) * 0.1;
        const hasTesla = getActiveSynergies(player.upgrades).includes('tesla_rail');

        broadcast(
          currentRoom,
          {
            type: 'shot',
            shooterId: player.id,
            weapon: msg.weapon,
            origin: msg.origin,
            endPoint: msg.endPoint,
          },
          player.id
        );

        let landedHit = false;
        const hits: HitClaim[] = Array.isArray(msg.hits) ? msg.hits.slice(0, 18) : [];
        let teslaFiredThisShot = false;

        for (const h of hits) {
          if (h.kind === 'monster') {
            const m = currentRoom.monsters.get(h.id);
            if (!m) continue;
            // Hollow Point executioner bonus vs wounded (<50% HP) & Alpha Bosses
            let hollowMult = 1.0;
            if (hollowPointLv > 0) {
              if (m.hp < m.maxHp * 0.5) hollowMult += 0.45 * hollowPointLv;
              if (m.isBoss) hollowMult += 0.25 * hollowPointLv;
            }
            const maxAllowed =
              spec.damage * (h.headshot ? spec.headshotMult * critMult : 1.0) * dmgMult * hollowMult * 1.2;
            const dmg = Math.min(Math.max(1, h.damage * hollowMult * (h.headshot ? 1 + (player.deadeyeLv || 0) * 0.1 : 1)), maxAllowed);
            landedHit = true;
            const mx = m.x;
            const my = m.y + 1.1;
            const mz = m.z;
            if (cryoLv > 0) {
              m.cryoTimer = Math.max(m.cryoTimer || 0, 3.5 + cryoLv * 0.8);
              m.slowed = true;
            }
            damageMonster(currentRoom, m, dmg, player, msg.weapon, Boolean(h.headshot), Boolean(h.weakpoint), h.point);

            // Incendiary Rounds Splash
            if (incendiaryLv > 0) {
              const splashRadius = 2.4 + incendiaryLv * 0.7;
              const splashDmg = Math.round(dmg * (0.28 + incendiaryLv * 0.14));
              for (const other of Array.from(currentRoom.monsters.values())) {
                if (other.id === m.id) continue;
                if (Math.hypot(other.x - mx, other.z - mz) <= splashRadius) {
                  damageMonster(
                    currentRoom,
                    other,
                    splashDmg,
                    player,
                    msg.weapon,
                    false,
                    false,
                    [other.x, other.y + 1.0, other.z],
                    true
                  );
                }
              }
            }

            // TESLA RAIL SYNERGY: Chain lightning arcs to up to 2 nearby Stalkers!
            if (hasTesla && !teslaFiredThisShot) {
              teslaFiredThisShot = true;
              const arcPoints: [number, number, number][] = [[mx, my, mz]];
              let prevX = mx;
              let prevZ = mz;
              const hitIds = new Set<string>([m.id]);
              for (let hop = 0; hop < 2; hop++) {
                let nextM: RoomMonster | null = null;
                let bestD = 8.5;
                for (const cand of currentRoom.monsters.values()) {
                  if (hitIds.has(cand.id)) continue;
                  const cd = Math.hypot(cand.x - prevX, cand.z - prevZ);
                  if (cd < bestD) {
                    bestD = cd;
                    nextM = cand;
                  }
                }
                if (!nextM) break;
                hitIds.add(nextM.id);
                arcPoints.push([nextM.x, nextM.y + 1.15, nextM.z]);
                prevX = nextM.x;
                prevZ = nextM.z;
                damageMonster(
                  currentRoom,
                  nextM,
                  Math.round(dmg * 0.48),
                  player,
                  'tesla',
                  false,
                  false,
                  [nextM.x, nextM.y + 1.15, nextM.z],
                  true
                );
              }
              if (arcPoints.length > 1) {
                broadcast(currentRoom, { type: 'tesla_arc', points: arcPoints });
              }
            }
          } else if (h.kind === 'block') {
            const clamped = Math.min(Math.max(1, h.damage), spec.blockDamage * dmgMult * 1.45);
            applyBlockDamage(currentRoom, h.id, clamped, player.id);
          }
        }
        if (landedHit) player.shotsHit += 1;
        return;
      }

      if (msg.type === 'grenade_explode') {
        if (!player.alive || currentRoom.matchPhase !== 'playing') return;
        const fragLv = player.upgrades.frag_belt || 0;
        const radius = (msg.cluster ? 4.8 : 6.4) * (1 + fragLv * 0.2);
        const dmg = (msg.cluster ? 105 : 155) * (1 + fragLv * 0.35);
        triggerExplosion(currentRoom, msg.x, msg.y, msg.z, radius, dmg, player.id, 'grenade');
        return;
      }
    });

    ws.on('close', () => {
      if (currentRoom && playerId) {
        currentRoom.players.delete(playerId);
        for (const [tid, t] of currentRoom.turrets.entries()) {
          if (t.ownerId === playerId) currentRoom.turrets.delete(tid);
        }
      }
    });
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`IRONBYTE Co-Op Survivor Deluxe server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
