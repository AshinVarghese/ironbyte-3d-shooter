import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ALL_WEAPON_IDS,
  ARENA_HALF_SIZE,
  BIOMES,
  DEFAULT_LOADOUT,
  DEFAULT_TACTICAL_PERK,
  GUARD_ORDER,
  GUARD_SPECS,
  HAZARD_SPECS,
  MISSION_CATALOG,
  SYNERGIES,
  TACTICAL_PERKS,
  UPGRADES,
  WEAPONS,
  WEAPON_SKINS,
  WEATHER_SPECS,
  DEFAULT_WEATHER_STATE,
  generateArenaLayout,
  getActiveSynergies,
  getEvolutionForWave,
  getStoryChapter,
} from '../../shared/protocol';
import type {
  ArenaLayout,
  BiomeId,
  BlockMaterialType,
  ClientMessage,
  DestructibleBlockDef,
  DestructibleBlockState,
  EnvironmentalHazard,
  GuardKind,
  HazardKind,
  HitClaim,
  KillFeedItem,
  MatchPhase,
  NetworkMonster,
  NetworkPlayer,
  NetworkScrapShard,
  NetworkTurret,
  PermanentSkillLevels,
  PickupItem,
  PickupKind,
  PlayerProfileStats,
  PlayerUpgradeStacks,
  RankTier,
  ScoreboardEntry,
  ServerMessage,
  SpawnPoint,
  SupplyBeaconState,
  SynergyId,
  TacticalPerkId,
  TacticalPing,
  UpgradeId,
  WeaponId,
  WeaponSkinId,
  WeatherState,
} from '../../shared/protocol';
import { audio } from './audio';
import {
  buildMonsterModel,
  buildOperatorModel,
  buildTurretModel,
  buildViewmodel,
} from './models';
import type {
  MonsterVisual,
  OperatorVisual,
  TurretVisual,
  ViewmodelRig,
} from './models';
import { createPixelTextures, createWeaponSkinTexture } from './textures';
import type { PixelTextureLibrary } from './textures';

export type PixelQuality = 'retro' | 'arcade' | 'crisp' | 'ultra';
export type GoreLevel = 'extreme' | 'reduced';

export interface DamagePopup {
  id: string;
  x: number;
  y: number;
  text: string;
  kind: 'body' | 'head' | 'kill' | 'pickup' | 'crystal';
  alpha: number;
}

export interface TacticalBounty {
  id: string;
  label: string;
  current: number;
  target: number;
  rewardRp: number;
  rewardCredits: number;
  rewardScrap: number;
  done: boolean;
}

export interface StoryCommBanner {
  speaker: string;
  text: string;
  mood: 'info' | 'urgent' | 'victory';
  alpha: number;
}

export interface SquadMemberStatus {
  id: string;
  callsign: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  alive: boolean;
  downed: boolean;
  isBot: boolean;
  kills: number;
}

export interface UpgradeDraftState {
  active: boolean;
  waveCleared: number;
  nextWave: number;
  nextEvolutionName: string;
  nextEvolutionSubtitle: string;
  choices: UpgradeId[];
  timeLeft: number;
  picked: boolean;
  rerollsLeft: number;
}

export interface ActiveBossHud {
  name: string;
  hp: number;
  maxHp: number;
  weakpointsLeft: number;
  slamCharging: boolean;
}

export interface RadarSnapshot {
  px: number;
  pz: number;
  yaw: number;
  monsters: { x: number; z: number; isBoss: boolean }[];
  allies: { x: number; z: number; downed: boolean }[];
  guards: { x: number; z: number; kind: GuardKind }[];
  beacon: { active: boolean; x: number; z: number };
  hazards: { x: number; z: number; radius: number; kind: HazardKind; phase: 'warning' | 'active' }[];
  pings: { x: number; z: number; color: string }[];
  activeGates: { x: number; z: number }[];
}

export interface HudSnapshot {
  connected: boolean;
  roomId: string;
  biome: BiomeId;
  mapLayoutName: string;
  isDaily: boolean;
  dailyTitle: string;
  storyChapterId: number | null;
  storyTargetWaves: number;
  storyComm: StoryCommBanner | null;
  pingMs: number;
  onlineCount: number;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  alive: boolean;
  downed: boolean;
  downedTimer: number;
  reviveProgress: number;
  respawnEta: number;
  canQuickRespawn: boolean;
  weapon: WeaponId;
  loadout: WeaponId[];
  equippedSkins: Partial<Record<WeaponId, WeaponSkinId>>;
  weaponMk: number;
  mag: number;
  magSize: number;
  reserve: number;
  reloading: boolean;
  reloadProgress: number;
  grenades: number;
  scrap: number;
  overdriveCharge: number;
  overdriveActive: boolean;
  overdriveTimeLeft: number;
  selectedGuard: GuardKind;
  interactPrompt: string;
  synergies: SynergyId[];
  ads: boolean;
  adsScope: boolean;
  crouching: boolean;
  sprinting: boolean;
  sliding: boolean;
  inspecting: boolean;
  inspectProgress: number;
  crosshairSpread: number;
  hitmarkerType: 'none' | 'body' | 'head' | 'kill';
  hitmarkerAlpha: number;
  damageAngle: number | null;
  damageAlpha: number;
  bloodVisorAlpha: number;
  bloodVisorSeed: number;
  killFlashAlpha: number;
  pickupFlashColor: string | null;
  pickupFlashAlpha: number;
  wave: number;
  evolutionName: string;
  evolutionSubtitle: string;
  monstersRemaining: number;
  monstersTotal: number;
  matchPhase: MatchPhase;
  activeBoss: ActiveBossHud | null;
  supplyBeacon: SupplyBeaconState;
  hazards: EnvironmentalHazard[];
  insideHazard: HazardKind | null;
  insideHazardAlpha: number;
  kills: number;
  deaths: number;
  streak: number;
  activePerk: string;
  tacticalPerk: TacticalPerkId;
  comboLabel: string;
  comboAlpha: number;
  blocksDestroyed: number;
  turretCount: number;
  maxTurrets: number;
  turretCooldown: number;
  upgrades: PlayerUpgradeStacks;
  squad: SquadMemberStatus[];
  upgradeDraft: UpgradeDraftState;
  killFeed: KillFeedItem[];
  scoreboard: ScoreboardEntry[];
  radar: RadarSnapshot;
  pointerLocked: boolean;
  serverPaused: boolean;
  fps: number;
  lastKiller: string;
  bannerText: string;
  damagePopups: DamagePopup[];
  bounties: TacticalBounty[];
  weather: WeatherState;
  weatherSheltered: boolean;
}

export interface KillcamFrame {
  relTime: number;
  killerPos: [number, number, number];
  killerYaw: number;
  killerAttacking: boolean;
  playerPos: [number, number, number];
  playerYaw: number;
  playerCrouch: boolean;
  playerDowned: boolean;
}

export interface KillcamRecording {
  killerName: string;
  killerTier: number;
  killerIsBoss: boolean;
  evolutionLabel: string;
  damageAmount: number;
  distanceMeters: number;
  wave: number;
  biome: BiomeId;
  duration: number;
  impactTime: number;
  isRangedStrike: boolean;
  frames: KillcamFrame[];
}

export interface KillcamPlaybackState {
  available: boolean;
  playing: boolean;
  time: number;
  duration: number;
  impactTime: number;
  speed: 1 | 0.5;
  impactFlash: number;
  inSlowMo: boolean;
}

export interface MatchEndPayload {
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
  storyChapterId?: number | null;
  nextChapterId?: number | null;
  killcam?: KillcamRecording | null;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onMatchEnd: (payload: MatchEndPayload) => void;
  onMatchReset: () => void;
  onPauseToggle: () => void;
  onCreditsUpdated?: () => void;
}

interface WeaponAmmoState {
  mag: number;
  reserve: number;
}

interface TracerItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface DebrisParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

type GibPartKind = 'head' | 'torso' | 'spine' | 'limb' | 'claw' | 'organ' | 'chunk';

interface GoreBlastCore {
  group: THREE.Group;
  outerMesh: THREE.Mesh;
  innerMesh: THREE.Mesh;
  outerMat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxRadius: number;
  active: boolean;
}

interface GibChunk {
  group: THREE.Group;
  kind: GibPartKind;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
  bounces: number;
  trailAccum: number;
  baseScale: number;
  active: boolean;
}

interface BloodDroplet {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  stainChance: number;
  active: boolean;
}

interface FloorBloodDecal {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  age: number;
  startScale: number;
  targetScale: number;
  active: boolean;
  isPool: boolean;
}

type WallBloodVariant = 'spray' | 'drip' | 'smear';

interface WallBloodDecal {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  blockId: string | null;
  variant: WallBloodVariant;
  age: number;
  baseScaleX: number;
  baseScaleY: number;
  dripStretch: number;
  baseY: number;
  active: boolean;
}

interface ShellCasing {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  bounced: boolean;
  active: boolean;
}

interface SmokePuff {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  active: boolean;
}

interface ShockwaveRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
  active: boolean;
}

interface ActiveGrenade {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  bounces: number;
  cluster?: boolean;
}

interface WorldPopup {
  id: string;
  worldPos: THREE.Vector3;
  text: string;
  kind: 'body' | 'head' | 'kill' | 'pickup' | 'crystal';
  life: number;
  maxLife: number;
}

interface SparkParticle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  active: boolean;
}

interface CombatLightSlot {
  light: THREE.PointLight;
  life: number;
  maxLife: number;
  peakIntensity: number;
  active: boolean;
}

interface RemotePlayerEntry {
  id: string;
  visual: OperatorVisual;
  buf: { t: number; x: number; y: number; z: number; yaw: number; pitch: number }[];
  curPos: THREE.Vector3;
  curYaw: number;
  alive: boolean;
  downed: boolean;
  crouch: boolean;
  callsign: string;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  isBot: boolean;
  kills: number;
}

interface RemoteMonsterEntry {
  id: string;
  evolutionTier: number;
  isBoss: boolean;
  visual: MonsterVisual;
  buf: { t: number; x: number; y: number; z: number; yaw: number }[];
  curPos: THREE.Vector3;
  curYaw: number;
  hp: number;
  maxHp: number;
  attacking: boolean;
  slowed: boolean;
  weakpointsLeft: number;
  slamCharging: boolean;
  slamChargeProgress: number;
}

interface RemoteTurretEntry {
  id: string;
  kind: GuardKind;
  ownerId: string;
  level: number;
  visual: TurretVisual;
  targetYaw: number;
  curYaw: number;
  x: number;
  z: number;
}

interface PickupVisual {
  id: string;
  kind: PickupKind;
  root: THREE.Group;
  baseY: number;
  active: boolean;
}

interface ScrapVisual {
  id: string;
  mesh: THREE.Mesh;
  basePos: THREE.Vector3;
  curPos: THREE.Vector3;
  isRelic: boolean;
}

interface PingVisual {
  id: string;
  root: THREE.Group;
  x: number;
  z: number;
  color: string;
  ttl: number;
}

interface KillcamHistoryMonster {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  tier: number;
  isBoss: boolean;
  attacking: boolean;
}

interface KillcamHistorySample {
  t: number;
  playerPos: [number, number, number];
  playerYaw: number;
  playerCrouch: boolean;
  playerDowned: boolean;
  monsters: KillcamHistoryMonster[];
}

const INTERP_DELAY_MS = 65;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _kcKillerPos = new THREE.Vector3();
const _kcPlayerPos = new THREE.Vector3();
const _kcLookTarget = new THREE.Vector3();
const _kcRayOrigin = new THREE.Vector3();
const _bOrigin = new THREE.Vector3();
const _bDir = new THREE.Vector3();
const _bNormal = new THREE.Vector3();
const _bTarget = new THREE.Vector3();
const _bBox = new THREE.Box3();
const _bSize = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _cTmp = new THREE.Color();
const _cBgTarget = new THREE.Color();
const _cFogTarget = new THREE.Color();
const _cSunTarget = new THREE.Color();
const _cHemiSkyTarget = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function detectTouchDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)')?.matches ?? false;
  const noHover = window.matchMedia?.('(hover: none)')?.matches ?? false;
  const touchPts = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  return coarse || (noHover && touchPts) || (touchPts && window.innerWidth <= 1024);
}

export class IronbyteEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: PixelTextureLibrary;
  private isSoftwareGl: boolean;
  private isMobileDevice: boolean = detectTouchDevice();
  private touchControlsActive: boolean = this.isMobileDevice;
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchSprint = false;
  private touchCrouch = false;
  private touchInteractHeld = false;
  private disposed = false;
  private frameId = 0;

  // Dynamic Lighting references for Wave Weather + Lightning!
  private skyMesh: THREE.Mesh | null = null;
  private hemiLight!: THREE.HemisphereLight;
  private sunLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private lightningTimer = 8.0;
  private lightningFlash = 0;

  // Settings
  private pixelQuality: PixelQuality = 'crisp';
  private sensitivity = 1.0;

  // Screen mode & pause / pointer-lock stability
  private mode: 'title' | 'playing' | 'paused' | 'matchend' = 'title';
  private serverPaused = false;
  private lastPointerLockExitAt = 0;
  private lastPauseToggleAt = 0;
  private titleOrbitAngle = 0.4;

  // Biome & World Group (hot-swappable for Dust / Frozen / Reactor + shuffled layouts!)
  private biome: BiomeId = 'dust';
  private mapSeed = 1337;
  private mapLayoutName = 'CITADEL CORE';
  private extraBarrels = false;
  private isDaily = false;
  private dailyTitle = '';
  private storyChapterId: number | null = null;
  private storyTargetWaves = 0;
  private storyComm: StoryCommBanner | null = null;
  private storyCommTimer = 0;
  private gravityMult = 1.0;
  private shotgunDmgMult = 1.0;
  private worldGroup = new THREE.Group();
  private arena: ArenaLayout = generateArenaLayout('dust', false, 1337);
  private weaponSkinTextures = new Map<WeaponId, THREE.CanvasTexture>();
  private blockMeshes = new Map<string, THREE.Mesh>();
  private blockDefs = new Map<string, DestructibleBlockDef>();
  private blockStates = new Map<string, DestructibleBlockState>();
  private solidMeshes: THREE.Mesh[] = [];
  private raycastEnvMeshes: THREE.Object3D[] = [];
  private dustMotes: THREE.Points | null = null;
  private weatherRainLines: THREE.LineSegments | null = null;
  private weatherStormPoints: THREE.Points | null = null;
  private weather: WeatherState = { ...DEFAULT_WEATHER_STATE };
  private weatherVisualIntensity = 0;
  private weatherGustTimer = 4.0;
  private weatherSheltered = false;
  private gateBeacons = new Map<string, { crystal: THREE.Mesh; skyBeam: THREE.Mesh }>();
  private jumpPadCooldown = 0;
  private monsterVocalCooldown = 1.8;

  // Supply Drop Beacon 3D Visual
  private beaconGroup = new THREE.Group();
  private beaconRingMesh!: THREE.Mesh;
  private beaconCrateMesh!: THREE.Mesh;
  private supplyBeacon: SupplyBeaconState = { active: false, x: 0, z: -14.5, progress: 0, timeLeft: 0 };
  private activeGates: string[] = [];

  // Periodic Environmental Hazards (Radiation Zones, Gravity Shifts, Ion Surges)
  private activeHazards: EnvironmentalHazard[] = [];
  private hazardVisuals = new Map<
    string,
    {
      root: THREE.Group;
      disc: THREE.Mesh;
      ring: THREE.Mesh;
      column: THREE.Mesh;
      motes: THREE.Mesh[];
      kind: HazardKind;
      radius: number;
      phase: 'warning' | 'active';
    }
  >();
  private insideHazard: HazardKind | null = null;
  private insideHazardAlpha = 0;
  private geigerTimer = 0;

  // Viewmodels (All 7 weapons!)
  private viewmodels: Record<WeaponId, ViewmodelRig>;
  private loadout: WeaponId[] = [...DEFAULT_LOADOUT];
  private equippedSkins: Partial<Record<WeaponId, WeaponSkinId>> = {};
  private activeWeapon: WeaponId = 'carbine';
  private permanentSkills: PermanentSkillLevels = {};
  private tacticalPerk: TacticalPerkId = DEFAULT_TACTICAL_PERK;
  private adrenalineSurgeTimer = 0;
  private adrenalineInjectorTimer = 0;
  private muzzlePointLight: THREE.PointLight;
  private inspectPointLight: THREE.PointLight;
  private muzzleLightTimer = 0;
  private muzzleFlashTimer = 0;
  private weaponKickZ = 0;
  private weaponKickPitch = 0;
  private viewBobPhase = 0;
  private swayX = 0;
  private swayY = 0;
  private pumpAnimTimer = 0;
  private gunHeat = 0;
  private barrelSmokeAccum = 0;
  private weaponEquipDip = 0;
  private landingDip = 0;
  private shakePhase = 0;
  private inspecting = false;
  private inspectTimer = 0;
  private readonly inspectDuration = 4.2;
  private inspectBlend = 0;
  private inspectSoundStage = 0;

  // Local player physics & state
  private pos = new THREE.Vector3(0, 0.48, 2.2);
  private visualEyeY = 2.08;
  private vel = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private recoilPitch = 0;
  private recoilYaw = 0;
  private cameraShake = 0;
  private cameraRoll = 0;
  private fovPulse = 0;
  private onGround = true;
  private crouching = false;
  private sprinting = false;
  private sliding = false;
  private slideTimer = 0;
  private slideCooldown = 0;
  private slideDir = new THREE.Vector3();
  private ads = false;
  private adsBlend = 0;
  private currentFov = 76;
  private stepTimer = 0;
  private hp = 100;
  private maxHp = 100;
  private shield = 0;
  private maxShield = 0;
  private alive = true;
  private downed = false;
  private downedTimer = 0;
  private reviveProgress = 0;
  private respawnEta = 0;
  private grenades = 2;
  private scrap = 0;
  private scrapCombo = 0;
  private scrapComboTimer = 0;
  private overdriveCharge = 0;
  private overdriveActive = false;
  private overdriveTimeLeft = 0;
  private selectedGuard: GuardKind = 'sentry';
  private turretCooldown = 0;
  private reviveSendTimer = 0;
  private interactPrompt = '';
  private interactTargetBlockId: string | null = null;
  private interactReviveTargetId: string | null = null;
  private kills = 0;
  private deaths = 0;
  private streak = 0;
  private blocksDestroyed = 0;
  private lastKiller = '';
  private bannerText = '';
  private bannerTimer = 0;
  private upgrades: PlayerUpgradeStacks = {};

  // Weapon ammo & firing state
  private ammo: Record<WeaponId, WeaponAmmoState>;
  private fireCooldown = 0;
  private mouseDown = false;
  private reloading = false;
  private reloadTimer = 0;
  private reloadDuration = 1;
  private reloadStageSoundPlayed = 0;
  private dynamicSpread = 0;

  // Combat feedback state
  private hitmarkerType: 'none' | 'body' | 'head' | 'kill' = 'none';
  private hitmarkerAlpha = 0;
  private damageAngle: number | null = null;
  private damageAlpha = 0;
  private bloodVisorAlpha = 0;
  private bloodVisorSeed = 1;
  private goreLevel: GoreLevel = 'extreme';
  private killFlashAlpha = 0;
  private pickupFlashColor: string | null = null;
  private pickupFlashAlpha = 0;
  private comboLabel = '';
  private comboAlpha = 0;
  private popups: WorldPopup[] = [];
  private popupSeq = 0;
  private bounties: TacticalBounty[] = [];
  private completedMissionIds = new Set<string>();
  private missionPoolCursor = 0;

  // Input state
  private keys = new Set<string>();
  private pointerLocked = false;
  private raycaster = new THREE.Raycaster();

  // FX Pools
  private tracers: TracerItem[] = [];
  private debrisPool: DebrisParticle[] = [];
  private debrisCursor = 0;
  private bloodPool: BloodDroplet[] = [];
  private bloodCursor = 0;
  private gibPool: GibChunk[] = [];
  private gibCursor = 0;
  private goreBlastPool: GoreBlastCore[] = [];
  private goreBlastCursor = 0;
  private shellPool: ShellCasing[] = [];
  private shellCursor = 0;
  private smokePool: SmokePuff[] = [];
  private smokeCursor = 0;
  private shockwavePool: ShockwaveRing[] = [];
  private shockwaveCursor = 0;
  private decalPool: THREE.Mesh[] = [];
  private decalCursor = 0;
  private ichorPool: FloorBloodDecal[] = [];
  private ichorCursor = 0;
  private wallBloodPool: WallBloodDecal[] = [];
  private wallBloodCursor = 0;
  private sparkPool: SparkParticle[] = [];
  private sparkCursor = 0;
  private combatLightPool: CombatLightSlot[] = [];
  private combatLightCursor = 0;
  private bloodRaycaster = new THREE.Raycaster();
  private activeGrenades: ActiveGrenade[] = [];

  // Multiplayer & Horde state
  private ws: WebSocket | null = null;
  private connected = false;
  private localPlayerId = '';
  private localCallsign = 'OPERATIVE';
  private roomId = 'CITADEL-1';
  private pingMs = 0;
  private onlineCount = 1;
  private wave = 1;
  private monstersRemaining = 0;
  private monstersTotal = 0;
  private matchPhase: MatchPhase = 'playing';
  private stateSendAccum = 0;
  private pingIntervalId = 0;
  private remotePlayers = new Map<string, RemotePlayerEntry>();
  private remoteMonsters = new Map<string, RemoteMonsterEntry>();
  private remoteTurrets = new Map<string, RemoteTurretEntry>();
  private pickups = new Map<string, PickupVisual>();
  private scrapVisuals = new Map<string, ScrapVisual>();
  private activePings: PingVisual[] = [];
  private killFeed: KillFeedItem[] = [];
  private scoreboard: ScoreboardEntry[] = [];
  private upgradeDraft: UpgradeDraftState = {
    active: false,
    waveCleared: 0,
    nextWave: 2,
    nextEvolutionName: '',
    nextEvolutionSubtitle: '',
    choices: [],
    timeLeft: 0,
    picked: false,
    rerollsLeft: 0,
  };

  private lastFrameMs = performance.now();
  private hudEmitAccum = 0;
  private fpsSamples = 60;

  // 3D Enemy-POV Killcam Recorder & Playback Rig
  private killcamHistory: KillcamHistorySample[] = [];
  private killcamSampleAccum = 0;
  private lastKillcam: KillcamRecording | null = null;
  private killcamActive = false;
  private killcamPlaying = false;
  private killcamAutoLoop = true;
  private killcamTime = 0;
  private killcamEndHold = 0;
  private killcamSpeed: 1 | 0.5 = 1;
  private killcamImpactTriggered = false;
  private killcamRangedShotTriggered = false;
  private killcamImpactFlash = 0;
  private killcamEmitAccum = 0;
  private killcamPreviewCanvas: HTMLCanvasElement | null = null;
  private killcamListeners = new Set<(state: KillcamPlaybackState) => void>();
  private killcamClawsGroup!: THREE.Group;
  private killcamLeftClaw!: THREE.Group;
  private killcamRightClaw!: THREE.Group;
  private killcamAccentMat!: THREE.MeshStandardMaterial;
  private killcamVictimVisual: OperatorVisual | null = null;
  private killcamTargetMarker: THREE.Mesh | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    this.ammo = this.createInitialAmmo();
    this.bounties = this.createFreshBounties();

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = this.isMobileDevice ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.imageRendering = 'pixelated';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BIOMES.dust.fogColor);
    this.scene.fog = new THREE.Fog(BIOMES.dust.fogColor, 115, 580);
    this.scene.add(this.worldGroup);

    this.camera = new THREE.PerspectiveCamera(76, 16 / 9, 0.035, 1450);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    this.muzzlePointLight = new THREE.PointLight(0xffb347, 0, 14, 1.8);
    this.muzzlePointLight.position.set(0.18, -0.1, -0.95);
    this.camera.add(this.muzzlePointLight);

    this.inspectPointLight = new THREE.PointLight(0xfff4e0, 0, 2.4, 2.0);
    this.inspectPointLight.position.set(0.24, 0.24, -0.18);
    this.camera.add(this.inspectPointLight);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const rawAniso = this.renderer.capabilities.getMaxAnisotropy();
    const maxAniso = this.isMobileDevice ? Math.min(4, rawAniso) : rawAniso;
    this.textures = createPixelTextures(maxAniso, this.biome);

    this.setupLightingAndSky();
    this.initSupplyBeaconVisual();
    this.initKillcamRig();
    this.buildArenaGeometry();
    this.initPools();

    // Build all 7 first-person weapon viewmodels
    const vms = {} as Record<WeaponId, ViewmodelRig>;
    for (const wid of ALL_WEAPON_IDS) {
      const rig = buildViewmodel(wid);
      rig.root.position.copy(rig.hipPos);
      rig.root.visible = wid === this.activeWeapon;
      this.camera.add(rig.root);
      vms[wid] = rig;
    }
    this.viewmodels = vms;
    this.applyWeaponSkins();

    this.handleResize();
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.startLoop();
  }

  private getEffectiveMagSize(w: WeaponId): number {
    const drumLvl = this.upgrades.drum_mag || 0;
    const munitionLvl = this.permanentSkills.munition_mastery || 0;
    return Math.round(WEAPONS[w].magSize * (1 + drumLvl * 0.4 + munitionLvl * 0.15));
  }

  private getEffectiveReserveMax(w: WeaponId): number {
    const drumLvl = this.upgrades.drum_mag || 0;
    const munitionLvl = this.permanentSkills.munition_mastery || 0;
    return Math.round(WEAPONS[w].reserveMax * (1 + drumLvl * 0.4 + munitionLvl * 0.15));
  }

  private getMaxGrenades(): number {
    const munitionFrag = (this.permanentSkills.munition_mastery || 0) >= 2 ? 1 : 0;
    return (
      2 +
      (this.upgrades.frag_belt || 0) * 2 +
      (this.tacticalPerk === 'overclock_core' ? 1 : 0) +
      munitionFrag
    );
  }

  private getWeaponUpgradeTier(): number {
    return (
      (this.upgrades.overclock || 0) +
      (this.upgrades.pierce || 0) +
      (this.upgrades.incendiary || 0) +
      (this.upgrades.drum_mag || 0) +
      (this.upgrades.hollow_point || 0) +
      (this.upgrades.cryo_rounds || 0) +
      (this.upgrades.quick_hands || 0)
    );
  }

  private createInitialAmmo(): Record<WeaponId, WeaponAmmoState> {
    const map = {} as Record<WeaponId, WeaponAmmoState>;
    for (const wid of ALL_WEAPON_IDS) {
      map[wid] = {
        mag: this.getEffectiveMagSize(wid),
        reserve: this.getEffectiveReserveMax(wid),
      };
    }
    return map;
  }

  private createFreshBounties(): TacticalBounty[] {
    this.completedMissionIds.clear();
    const initial = MISSION_CATALOG.slice(0, 4);
    this.missionPoolCursor = initial.length;
    return initial.map((m) => ({
      id: m.id,
      label: m.label,
      current: 0,
      target: m.target,
      rewardRp: Math.round(m.rewardCredits * 0.45),
      rewardCredits: m.rewardCredits,
      rewardScrap: m.rewardScrap,
      done: false,
    }));
  }

  private advanceBounty(id: string, amount: number, isAbsolute = false) {
    for (let i = 0; i < this.bounties.length; i++) {
      const b = this.bounties[i];
      if (b.id !== id || b.done) continue;
      b.current = isAbsolute ? Math.max(b.current, amount) : b.current + amount;
      if (b.current >= b.target) {
        b.current = b.target;
        b.done = true;
        this.completedMissionIds.add(b.id);
        audio.playBountyComplete();
        this.showBanner(
          `CONTRACT COMPLETE: ${b.label} (+${b.rewardCredits} CR · +${b.rewardScrap} SCRAP)`,
          3.0
        );
        this.sendWs({ type: 'mission_claim', missionId: b.id });

        // Rotate in the next available contract from the 10-mission catalog!
        while (this.missionPoolCursor < MISSION_CATALOG.length) {
          const nextDef = MISSION_CATALOG[this.missionPoolCursor++];
          if (!this.completedMissionIds.has(nextDef.id) && !this.bounties.some((x) => x.id === nextDef.id)) {
            this.bounties[i] = {
              id: nextDef.id,
              label: nextDef.label,
              current: 0,
              target: nextDef.target,
              rewardRp: Math.round(nextDef.rewardCredits * 0.45),
              rewardCredits: nextDef.rewardCredits,
              rewardScrap: nextDef.rewardScrap,
              done: false,
            };
            break;
          }
        }
      }
    }
  }

  // Physically evolve weapon viewmodels & muzzle/tracer tints as upgrades stack (MK.1 -> MK.5+)
  private updateViewmodelUpgradeVisuals() {
    const tier = this.getWeaponUpgradeTier();
    const incendiary = (this.upgrades.incendiary || 0) > 0;
    const hasTesla = getActiveSynergies(this.upgrades).includes('tesla_rail');

    for (const wid of ALL_WEAPON_IDS) {
      const rig = this.viewmodels[wid];
      rig.mk2Group.visible = tier >= 1;
      rig.mk3Group.visible = tier >= 2 || (this.upgrades.drum_mag || 0) > 0;
      rig.mk4Group.visible = tier >= 4;

      const mat = rig.upgradeMat;
      if (tier === 0) {
        mat.color.setHex(0x3b4452);
        mat.emissive.setHex(0x000000);
        mat.emissiveIntensity = 0;
        rig.muzzleOuterMat.color.setHex(wid === 'plasma' ? 0x38bdf8 : 0xffa62b);
      } else if (hasTesla) {
        mat.color.setHex(0x38bdf8);
        mat.emissive.setHex(0x0ea5e9);
        mat.emissiveIntensity = 1.25;
        rig.muzzleOuterMat.color.setHex(0x38bdf8);
      } else if (incendiary) {
        mat.color.setHex(0xf97316);
        mat.emissive.setHex(0xef4444);
        mat.emissiveIntensity = 0.85 + Math.min(0.6, tier * 0.14);
        rig.muzzleOuterMat.color.setHex(0xff5a1f);
      } else if (tier >= 4) {
        mat.color.setHex(0xfacc15);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 1.15;
        rig.muzzleOuterMat.color.setHex(0xfde047);
      } else {
        mat.color.setHex(0xf59e0b);
        mat.emissive.setHex(0xd97706);
        mat.emissiveIntensity = 0.6 + tier * 0.14;
        rig.muzzleOuterMat.color.setHex(wid === 'plasma' ? 0x38bdf8 : 0xffb347);
      }
    }
  }

  private setupLightingAndSky() {
    this.skyMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1250, 22, 14),
      new THREE.MeshBasicMaterial({ map: this.textures.skyBackdrop, side: THREE.BackSide, fog: false })
    );
    this.scene.add(this.skyMesh);

    this.hemiLight = new THREE.HemisphereLight(0x7ca2d6, 0x6b4e3c, 0.92);
    this.hemiLight.position.set(0, 80, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xffd49e, 1.85);
    this.sunLight.position.set(44, 62, 30);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      const shadowSize = this.isMobileDevice ? 512 : 1024;
      this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
      const d = 56;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = 10;
      this.sunLight.shadow.camera.far = 185;
      this.sunLight.shadow.bias = -0.0006;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x6e9bd8, 0.55);
    this.rimLight.position.set(-42, 26, -34);
    this.scene.add(this.rimLight);
  }

  private initSupplyBeaconVisual() {
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.45, 36, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 18;
    this.beaconGroup.add(beam);

    this.beaconCrateMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 1.1, 1.1),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xd97706,
        emissiveIntensity: 0.65,
        roughness: 0.35,
        metalness: 0.55,
      })
    );
    this.beaconCrateMesh.position.y = 0.85;
    this.beaconGroup.add(this.beaconCrateMesh);

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(5.15, 5.5, 32),
      new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.07;
    this.beaconGroup.add(outerRing);

    this.beaconRingMesh = new THREE.Mesh(
      new THREE.CircleGeometry(5.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0x58b368,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.beaconRingMesh.rotation.x = -Math.PI / 2;
    this.beaconRingMesh.position.y = 0.06;
    this.beaconRingMesh.scale.setScalar(0.01);
    this.beaconGroup.add(this.beaconRingMesh);

    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);
  }

  public setPreviewBiome(nextBiome: BiomeId) {
    if (this.mode !== 'title') return;
    if (nextBiome === this.biome) return;
    this.rebuildWorld(nextBiome, false, this.mapSeed);
  }

  public applyWeaponSkins(equipped?: Partial<Record<WeaponId, WeaponSkinId>>) {
    this.equippedSkins = equipped ? { ...equipped } : {};
    for (const wid of ALL_WEAPON_IDS) {
      const rig = this.viewmodels[wid];
      if (!rig) continue;
      const rawSkin = equipped?.[wid] || 'standard';
      const skinId: WeaponSkinId = WEAPON_SKINS[rawSkin] ? rawSkin : 'standard';
      const skin = WEAPON_SKINS[skinId];

      const prevTex = this.weaponSkinTextures.get(wid);
      if (prevTex) prevTex.dispose();

      const tex = createWeaponSkinTexture(skinId);
      this.weaponSkinTextures.set(wid, tex);

      const emissiveIntensity = skin.emissiveIntensity ?? 0;

      rig.skinBodyMat.map = tex;
      rig.skinBodyMat.color.setHex(0xffffff);
      rig.skinBodyMat.metalness = skin.metalness;
      rig.skinBodyMat.roughness = skin.roughness;
      if (skin.emissive) {
        rig.skinBodyMat.emissive.set(skin.emissive);
      } else {
        rig.skinBodyMat.emissive.setHex(0x000000);
      }
      rig.skinBodyMat.emissiveIntensity = emissiveIntensity;
      rig.skinBodyMat.needsUpdate = true;

      rig.skinSecondaryMat.color.set(skin.secondary);
      rig.skinSecondaryMat.metalness = Math.min(0.95, skin.metalness + 0.08);
      rig.skinSecondaryMat.roughness = Math.max(0.18, skin.roughness - 0.04);
      if (emissiveIntensity > 0 && skin.emissive) {
        rig.skinSecondaryMat.emissive.set(skin.emissive);
      } else {
        rig.skinSecondaryMat.emissive.setHex(0x000000);
      }
      rig.skinSecondaryMat.emissiveIntensity = emissiveIntensity * 0.45;
      rig.skinSecondaryMat.needsUpdate = true;
    }
  }

  private rebuildWorld(nextBiome: BiomeId, extraBarrels: boolean, mapSeed?: number) {
    this.biome = nextBiome;
    this.extraBarrels = extraBarrels;
    const seed = typeof mapSeed === 'number' && mapSeed > 0 ? mapSeed : this.mapSeed;
    this.mapSeed = seed;
    this.arena = generateArenaLayout(nextBiome, extraBarrels, seed);
    this.mapLayoutName = this.arena.layoutName;

    // Clear old world group children
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    this.blockMeshes.clear();
    this.blockDefs.clear();
    this.blockStates.clear();
    this.solidMeshes = [];
    this.gateBeacons.clear();
    this.dustMotes = null;
    this.weatherRainLines = null;
    this.weatherStormPoints = null;

    // Regenerate biome textures
    this.textures.dispose();
    this.textures = createPixelTextures(this.renderer.capabilities.getMaxAnisotropy(), nextBiome);

    for (const d of this.decalPool) {
      const m = d.material as THREE.MeshBasicMaterial;
      m.map = this.textures.scorchDecal;
      m.needsUpdate = true;
    }
    for (let i = 0; i < this.ichorPool.length; i++) {
      const dec = this.ichorPool[i];
      dec.mat.map = dec.isPool ? this.textures.bloodPoolDecal : this.textures.ichorDecal;
      dec.mat.needsUpdate = true;
    }
    for (const wd of this.wallBloodPool) {
      wd.mat.map =
        wd.variant === 'drip'
          ? this.textures.wallBloodDrip
          : wd.variant === 'smear'
          ? this.textures.bloodSmearDecal
          : this.textures.wallBloodSpray;
      wd.mat.needsUpdate = true;
    }
    this.clearBloodDecals();

    if (this.skyMesh) {
      const mat = this.skyMesh.material as THREE.MeshBasicMaterial;
      mat.map = this.textures.skyBackdrop;
      mat.needsUpdate = true;
    }

    const bDef = BIOMES[nextBiome];
    this.scene.background = new THREE.Color(bDef.fogColor);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(bDef.fogColor);
    }

    this.buildArenaGeometry();
  }

  private buildArenaGeometry() {
    const floorMat = new THREE.MeshStandardMaterial({
      map: this.textures.floor,
      roughness: this.biome === 'frozen' || this.biome === 'cyber' ? 0.42 : this.biome === 'jungle' ? 0.78 : 0.88,
      metalness: this.biome === 'reactor' || this.biome === 'cyber' ? 0.3 : this.biome === 'magma' ? 0.14 : 0.05,
    });
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(ARENA_HALF_SIZE * 2, ARENA_HALF_SIZE * 2),
      floorMat
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.worldGroup.add(floor);
    this.solidMeshes.push(floor);

    const desertMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone,
      roughness: 0.94,
      metalness: 0.02,
    });
    const outerGround = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), desertMat);
    outerGround.rotation.x = -Math.PI / 2;
    outerGround.position.y = -0.25;
    outerGround.receiveShadow = true;
    this.worldGroup.add(outerGround);

    // Monumental 1000x1000m Open-World Horizon Mountain Ranges & Canyon Ridges (520m - 740m perimeter)
    const cliffDefs: [number, number, number, number, number][] = [
      // Outer canyon walls framing the 1000x1000m frontier
      [-260, -528, 520, 38, 42],
      [260, -528, 520, 42, 42],
      [-260, 528, 520, 40, 42],
      [260, 528, 520, 36, 42],
      [-528, -260, 42, 42, 520],
      [-528, 260, 42, 38, 520],
      [528, -260, 42, 40, 520],
      [528, 260, 42, 44, 520],
      // Towering distant horizon mountain mesas rising into the fog
      [-620, -610, 240, 140, 210],
      [630, -595, 250, 155, 200],
      [-625, 615, 235, 130, 220],
      [620, 625, 245, 148, 215],
      [0, -680, 420, 165, 150],
      [0, 685, 410, 150, 145],
      [-685, 10, 150, 158, 400],
      [685, -10, 150, 152, 395],
      [-340, -640, 200, 115, 120],
      [350, -635, 205, 122, 125],
      [-345, 645, 195, 112, 120],
      [345, 640, 210, 118, 125],
    ];
    for (const [cx, cz, cw, ch, cd] of cliffDefs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), desertMat);
      m.position.set(cx, ch / 2 - 0.8, cz);
      m.receiveShadow = true;
      this.worldGroup.add(m);
    }

    // InstancedMesh Layer 1: Perimeter Jagged Frontier Mountain Spires (515m - 710m ring)
    const rockCount = this.isMobileDevice ? 80 : 140;
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const rockMat = new THREE.MeshStandardMaterial({
      map: this.textures.sandstone,
      roughness: this.biome === 'frozen' || this.biome === 'cyber' ? 0.52 : 0.9,
      metalness: this.biome === 'reactor' || this.biome === 'cyber' ? 0.28 : 0.04,
    });
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    const tmpCol = new THREE.Color();
    let seed = (this.arena.seed || this.mapSeed || 1337) ^ 0x5f3759df;
    const nextRand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2 + (nextRand() - 0.5) * 0.14;
      const dist = 515 + nextRand() * 190;
      const rx = Math.cos(angle) * dist;
      const rz = Math.sin(angle) * dist;
      const sx = 9.0 + nextRand() * 24.0;
      const sy = 12.0 + nextRand() * 48.0;
      const sz = 9.0 + nextRand() * 24.0;
      dummy.position.set(rx, sy * 0.42 - 1.0, rz);
      dummy.rotation.set((nextRand() - 0.5) * 0.35, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.35);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
      const shade = 0.72 + nextRand() * 0.36;
      tmpCol.setRGB(shade, shade * (this.biome === 'frozen' ? 1.04 : 0.96), shade * (this.biome === 'reactor' ? 1.08 : 0.92));
      rockInst.setColorAt(i, tmpCol);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    this.worldGroup.add(rockInst);

    // InstancedMesh Layer 2: Interior 1000x1000m Open-World Boulder Outcrops & Camouflage Stones (1 draw call!)
    const fieldRockCount = this.isMobileDevice ? 110 : 210;
    const fieldRockInst = new THREE.InstancedMesh(rockGeo, rockMat, fieldRockCount);
    let placedField = 0;
    for (let tries = 0; tries < fieldRockCount * 3 && placedField < fieldRockCount; tries++) {
      const rx = (nextRand() - 0.5) * 940;
      const rz = (nextRand() - 0.5) * 940;
      if (Math.hypot(rx, rz) < 58) continue;
      // Keep major cardinal road lanes mostly clear
      if (Math.abs(rx) < 16 || Math.abs(rz) < 16) continue;
      const sx = 1.6 + nextRand() * 4.2;
      const sy = 1.1 + nextRand() * 3.4;
      const sz = 1.6 + nextRand() * 4.2;
      dummy.position.set(rx, sy * 0.36 - 0.3, rz);
      dummy.rotation.set((nextRand() - 0.5) * 0.4, nextRand() * Math.PI * 2, (nextRand() - 0.5) * 0.4);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      fieldRockInst.setMatrixAt(placedField, dummy.matrix);
      const shade = 0.68 + nextRand() * 0.4;
      tmpCol.setRGB(shade, shade * (this.biome === 'frozen' ? 1.05 : 0.96), shade * (this.biome === 'reactor' ? 1.08 : 0.9));
      fieldRockInst.setColorAt(placedField, tmpCol);
      placedField++;
    }
    fieldRockInst.count = placedField;
    fieldRockInst.instanceMatrix.needsUpdate = true;
    if (fieldRockInst.instanceColor) fieldRockInst.instanceColor.needsUpdate = true;
    fieldRockInst.computeBoundingSphere();
    this.worldGroup.add(fieldRockInst);

    // 8 Monster Breach Gate Monoliths + 3-second Warning Sky-Beams!
    const monolithMat = new THREE.MeshStandardMaterial({
      map: this.textures.breachMonolith,
      roughness: 0.65,
      metalness: 0.25,
    });
    for (const gate of this.arena.breachGates) {
      const gGroup = new THREE.Group();
      gGroup.position.set(gate.x, 0, gate.z);
      gGroup.rotation.y = Math.atan2(gate.dirX, gate.dirZ);

      const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), monolithMat);
      leftPillar.position.set(-2.0, 2.2, 0);
      leftPillar.castShadow = true;
      const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.4, 1.1), monolithMat);
      rightPillar.position.set(2.0, 2.2, 0);
      rightPillar.castShadow = true;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.9, 1.2), monolithMat);
      lintel.position.set(0, 4.65, 0);
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      crystal.position.set(0, 5.55, 0);

      // Tall Diegetic Breach Warning Sky-Beam (lights up 3s before monsters pour from this gate!)
      const skyBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.9, 34, 6, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      skyBeam.position.set(0, 17, 0);
      skyBeam.visible = false;

      gGroup.add(leftPillar, rightPillar, lintel, crystal, skyBeam);
      this.worldGroup.add(gGroup);
      this.gateBeacons.set(gate.id, { crystal, skyBeam });
    }

    // Reactor Launch Jump Pads!
    if (this.arena.jumpPads.length > 0) {
      const padMat = new THREE.MeshStandardMaterial({
        map: this.textures.jumpPad,
        emissive: 0x6d28d9,
        emissiveIntensity: 0.7,
        roughness: 0.3,
        metalness: 0.6,
      });
      for (const jp of this.arena.jumpPads) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(jp.radius * 1.9, 0.18, jp.radius * 1.9), padMat);
        pad.position.set(jp.x, jp.y, jp.z);
        this.worldGroup.add(pad);
        const glow = new THREE.Mesh(
          new THREE.RingGeometry(jp.radius * 0.75, jp.radius * 1.05, 16),
          new THREE.MeshBasicMaterial({
            color: 0x38bdf8,
            transparent: true,
            opacity: 0.68,
            side: THREE.DoubleSide,
            depthWrite: false,
          })
        );
        glow.rotation.x = -Math.PI / 2;
        glow.position.set(jp.x, jp.y + 0.12, jp.z);
        this.worldGroup.add(glow);
      }
    }

    // Solid Citadel / Bunker Geometry
    const concreteMat = new THREE.MeshStandardMaterial({
      map: this.textures.solidConcrete,
      roughness: 0.84,
      metalness: 0.08,
    });
    const steelMat = new THREE.MeshStandardMaterial({
      map: this.textures.steel,
      roughness: 0.44,
      metalness: 0.68,
    });

    for (const s of this.arena.solids) {
      const mat = s.kind === 'steel' ? steelMat : concreteMat;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), mat);
      mesh.position.set(s.x, s.y, s.z);
      mesh.castShadow = !this.isSoftwareGl;
      mesh.receiveShadow = true;
      this.worldGroup.add(mesh);
      this.solidMeshes.push(mesh);
    }

    // Destructible Blocks
    for (const b of this.arena.destructibles) {
      this.blockDefs.set(b.id, b);
      this.blockStates.set(b.id, {
        id: b.id,
        hp: b.maxHp,
        maxHp: b.maxHp,
        material: b.material,
        destroyed: false,
      });

      const mat = new THREE.MeshStandardMaterial({
        map: this.getBlockTexture(b.material, 1),
        roughness: b.material === 'barrel' ? 0.36 : b.material === 'wood' ? 0.8 : 0.85,
        metalness: b.material === 'barrel' ? 0.52 : 0.08,
      });
      const geo =
        b.material === 'barrel'
          ? new THREE.CylinderGeometry(b.w * 0.5, b.w * 0.5, b.h, 8)
          : new THREE.BoxGeometry(b.w, b.h, b.d);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(b.x, b.y, b.z);
      mesh.castShadow = !this.isSoftwareGl;
      mesh.receiveShadow = true;
      mesh.userData = { hitKind: 'block', blockId: b.id };
      this.worldGroup.add(mesh);
      this.blockMeshes.set(b.id, mesh);
    }

    // Floating Atmospheric Dust / Snow / Reactor Sparks (drifting bubble following player across open world)
    const moteCount = this.isMobileDevice ? 190 : 300;
    const motePos = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      motePos[i * 3] = (Math.random() - 0.5) * 116;
      motePos[i * 3 + 1] = 0.5 + Math.random() * 16.5;
      motePos[i * 3 + 2] = (Math.random() - 0.5) * 116;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteColor =
      this.biome === 'frozen'
        ? 0xe0f2fe
        : this.biome === 'reactor'
        ? 0x67e8f9
        : this.biome === 'magma'
        ? 0xf97316
        : this.biome === 'jungle'
        ? 0x4ade80
        : this.biome === 'cyber'
        ? 0x22d3ee
        : 0xffcf70;
    const moteMat = new THREE.PointsMaterial({
      color: moteColor,
      size: this.biome === 'frozen' || this.biome === 'magma' ? 0.24 : 0.19,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.dustMotes = new THREE.Points(moteGeo, moteMat);
    this.worldGroup.add(this.dustMotes);

    // Dynamic Weather Precipitation Layer A: Fast Diagonal Rain Streaks (Acid Rain / Ion Storm)
    const rainCount = this.isMobileDevice ? 190 : 380;
    const rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = (Math.random() - 0.5) * 58;
      const ry = 0.5 + Math.random() * 24;
      const rz = (Math.random() - 0.5) * 58;
      rainPos[i * 6] = rx;
      rainPos[i * 6 + 1] = ry;
      rainPos[i * 6 + 2] = rz;
      rainPos[i * 6 + 3] = rx + 0.35;
      rainPos[i * 6 + 4] = ry - 1.35;
      rainPos[i * 6 + 5] = rz + 0.2;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xa3e635,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.weatherRainLines = new THREE.LineSegments(rainGeo, rainMat);
    this.weatherRainLines.visible = false;
    this.weatherRainLines.frustumCulled = false;
    this.worldGroup.add(this.weatherRainLines);

    // Dynamic Weather Precipitation Layer B: Dense Wind-Driven Storm Particles (Sandstorm / Blizzard / Ashfall)
    const stormCount = this.isMobileDevice ? 240 : 480;
    const stormPos = new Float32Array(stormCount * 3);
    for (let i = 0; i < stormCount; i++) {
      stormPos[i * 3] = (Math.random() - 0.5) * 62;
      stormPos[i * 3 + 1] = 0.3 + Math.random() * 18;
      stormPos[i * 3 + 2] = (Math.random() - 0.5) * 62;
    }
    const stormGeo = new THREE.BufferGeometry();
    stormGeo.setAttribute('position', new THREE.BufferAttribute(stormPos, 3));
    const stormMat = new THREE.PointsMaterial({
      color: 0xe8a85a,
      size: 0.34,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.weatherStormPoints = new THREE.Points(stormGeo, stormMat);
    this.weatherStormPoints.visible = false;
    this.weatherStormPoints.frustumCulled = false;
    this.worldGroup.add(this.weatherStormPoints);

    this.rebuildEnvRaycastList();
  }

  private getBlockTexture(material: BlockMaterialType, hpRatio: number): THREE.CanvasTexture {
    if (material === 'reinforced_steel') return this.textures.reinforcedSteel;
    if (material === 'barrel') return this.textures.barrel;
    if (material === 'brick') {
      if (hpRatio > 0.66) return this.textures.brick[0];
      if (hpRatio > 0.33) return this.textures.brick[1];
      return this.textures.brick[2];
    }
    if (material === 'wood') {
      return hpRatio > 0.5 ? this.textures.wood[0] : this.textures.wood[1];
    }
    return hpRatio > 0.5 ? this.textures.barrier[0] : this.textures.barrier[1];
  }

  private rebuildEnvRaycastList() {
    this.raycastEnvMeshes = [...this.solidMeshes];
    for (const [id, mesh] of this.blockMeshes.entries()) {
      const st = this.blockStates.get(id);
      if (st && !st.destroyed) {
        this.raycastEnvMeshes.push(mesh);
      }
    }
  }

  private initPools() {
    const debrisGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    for (let i = 0; i < 160; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xb06040, roughness: 0.78 });
      const mesh = new THREE.Mesh(debrisGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.debrisPool.push({
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
        active: false,
      });
    }

    const shellGeo = new THREE.BoxGeometry(0.025, 0.025, 0.068);
    for (let i = 0; i < 36; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0xd9a83a, roughness: 0.25, metalness: 0.85 });
      const mesh = new THREE.Mesh(shellGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shellPool.push({
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        bounced: false,
        active: false,
      });
    }

    const smokeGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
    for (let i = 0; i < 84; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xd4cec2,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.smokePool.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.6,
        startScale: 0.5,
        endScale: 2.2,
        active: false,
      });
    }

    const ringGeo = new THREE.RingGeometry(0.72, 1.0, 24);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffb347,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockwavePool.push({ mesh, mat, life: 0, maxLife: 0.4, maxScale: 6, active: false });
    }

    // Pooled Violent Gore Explosion Fireballs (16 expanding jagged crimson + ember blast cores!)
    const blastOuterGeo = new THREE.IcosahedronGeometry(0.65, 1);
    const blastInnerGeo = new THREE.OctahedronGeometry(0.45, 0);
    for (let i = 0; i < 16; i++) {
      const group = new THREE.Group();
      const outerMat = new THREE.MeshBasicMaterial({
        color: 0xdc2626,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const outerMesh = new THREE.Mesh(blastOuterGeo, outerMat);
      const innerMesh = new THREE.Mesh(blastInnerGeo, innerMat);
      group.add(outerMesh, innerMesh);
      group.visible = false;
      this.scene.add(group);
      this.goreBlastPool.push({
        group,
        outerMesh,
        innerMesh,
        outerMat,
        innerMat,
        life: 0,
        maxLife: 0.36,
        maxRadius: 2.8,
        active: false,
      });
    }

    const decalGeo = new THREE.PlaneGeometry(0.28, 0.28);
    for (let i = 0; i < 56; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: this.textures.scorchDecal,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const mesh = new THREE.Mesh(decalGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.decalPool.push(mesh);
    }

    // Pooled Cumulative Floor Arterial Blood Splatter & Coagulating Blood Pools (180 persistent decals!)
    const ichorGeo = new THREE.PlaneGeometry(1.38, 1.38);
    for (let i = 0; i < 180; i++) {
      const isPool = i % 3 === 0;
      const mat = new THREE.MeshBasicMaterial({
        map: isPool ? this.textures.bloodPoolDecal : this.textures.ichorDecal,
        transparent: true,
        opacity: isPool ? 0.94 : 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1 - (i % 4),
        polygonOffsetUnits: -1,
      });
      const mesh = new THREE.Mesh(ichorGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.renderOrder = 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.ichorPool.push({
        mesh,
        mat,
        age: 0,
        startScale: 0.6,
        targetScale: 1.0,
        active: false,
        isPool,
      });
    }

    // Pooled Cumulative Wall & Cover Blood Spatter / Dripping Streaks / Gib Smears (160 persistent wall decals!)
    const wallBloodGeo = new THREE.PlaneGeometry(1.22, 1.22);
    const wallVariants: WallBloodVariant[] = ['spray', 'drip', 'smear'];
    for (let i = 0; i < 160; i++) {
      const variant = wallVariants[i % 3];
      const mat = new THREE.MeshBasicMaterial({
        map:
          variant === 'drip'
            ? this.textures.wallBloodDrip
            : variant === 'smear'
            ? this.textures.bloodSmearDecal
            : this.textures.wallBloodSpray,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2 - (i % 4),
        polygonOffsetUnits: -2,
      });
      const mesh = new THREE.Mesh(wallBloodGeo, mat);
      mesh.renderOrder = 3;
      mesh.visible = false;
      this.scene.add(mesh);
      this.wallBloodPool.push({
        mesh,
        mat,
        blockId: null,
        variant,
        age: 0,
        baseScaleX: 1,
        baseScaleY: 1,
        dripStretch: 0,
        baseY: 0,
        active: false,
      });
    }

    // Pooled Glowing Velocity-Stretched Impact Sparks (96 hot additive spark streaks)
    const sparkGeo = new THREE.BoxGeometry(0.04, 0.04, 0.34);
    for (let i = 0; i < 96; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd166,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.sparkPool.push({
        mesh,
        mat,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.32,
        active: false,
      });
    }

    // Pooled Dynamic Combat Point Lights (6 reusable explosion / gore detonation / crit flashes)
    for (let i = 0; i < 6; i++) {
      const light = new THREE.PointLight(0xff8c2b, 0, 22, 1.7);
      light.visible = false;
      this.scene.add(light);
      this.combatLightPool.push({
        light,
        life: 0,
        maxLife: 0.28,
        peakIntensity: 8,
        active: false,
      });
    }

    // Dedicated Arterial Blood Droplet Pool (240 fast-arcing crimson voxel droplets)
    const bloodGeo = new THREE.BoxGeometry(0.095, 0.095, 0.095);
    const bloodMats = [
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.2, metalness: 0.1 }),
      new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.26, metalness: 0.08 }),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.16, metalness: 0.14 }),
      new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.3, metalness: 0.08 }),
    ];
    for (let i = 0; i < 240; i++) {
      const mesh = new THREE.Mesh(bloodGeo, bloodMats[i % bloodMats.length]);
      mesh.visible = false;
      this.scene.add(mesh);
      this.bloodPool.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 0.95,
        stainChance: 0.3,
        active: false,
      });
    }

    // Dedicated Extreme Anatomical Voxel Gib Pool (112 detailed severed heads, ribcages, spines, limbs, scythe claws, wet organs & bone-meat chunks!)
    const gibSkinMat = new THREE.MeshStandardMaterial({ color: 0x24171f, roughness: 0.7, metalness: 0.2 });
    const gibFleshMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.18, metalness: 0.14 });
    const gibDarkMeatMat = new THREE.MeshStandardMaterial({ color: 0x5c0a0e, roughness: 0.28, metalness: 0.1 });
    const gibOrganMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, emissive: 0x3b0508, emissiveIntensity: 0.45, roughness: 0.14, metalness: 0.18 });
    const gibBrainMat = new THREE.MeshStandardMaterial({ color: 0xe8798a, roughness: 0.22, metalness: 0.08 });
    const gibBoneMat = new THREE.MeshStandardMaterial({ color: 0xede5d6, roughness: 0.44, metalness: 0.08 });
    const gibChitinMat = new THREE.MeshStandardMaterial({ color: 0x1a2e22, roughness: 0.38, metalness: 0.35 });
    const gibEyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a2a });

    const headSkullGeo = new THREE.BoxGeometry(0.38, 0.34, 0.42);
    const headBrainGeo = new THREE.BoxGeometry(0.28, 0.16, 0.28);
    const headStumpGeo = new THREE.BoxGeometry(0.24, 0.14, 0.24);
    const headJawGeo = new THREE.BoxGeometry(0.3, 0.1, 0.26);
    const headEyeGeo = new THREE.BoxGeometry(0.08, 0.06, 0.06);
    const headHornGeo = new THREE.BoxGeometry(0.08, 0.24, 0.08);

    const torsoCoreGeo = new THREE.BoxGeometry(0.46, 0.42, 0.34);
    const torsoMeatGeo = new THREE.BoxGeometry(0.42, 0.18, 0.3);
    const torsoRibGeo = new THREE.BoxGeometry(0.52, 0.06, 0.38);
    const torsoHeartGeo = new THREE.BoxGeometry(0.18, 0.2, 0.16);

    const spineSegGeo = new THREE.BoxGeometry(0.14, 0.12, 0.14);
    const spineFinGeo = new THREE.BoxGeometry(0.06, 0.08, 0.18);

    const limbShaftGeo = new THREE.BoxGeometry(0.18, 0.5, 0.19);
    const limbClawGeo = new THREE.BoxGeometry(0.15, 0.11, 0.3);
    const limbStumpGeo = new THREE.BoxGeometry(0.21, 0.14, 0.22);
    const limbBoneGeo = new THREE.BoxGeometry(0.07, 0.2, 0.07);

    const scytheBladeGeo = new THREE.BoxGeometry(0.07, 0.58, 0.22);
    const scytheEdgeGeo = new THREE.BoxGeometry(0.04, 0.44, 0.12);

    const organMainGeo = new THREE.BoxGeometry(0.26, 0.22, 0.24);
    const organTubeGeo = new THREE.BoxGeometry(0.1, 0.34, 0.1);

    const chunkMainGeo = new THREE.BoxGeometry(0.24, 0.2, 0.22);
    const chunkBoneGeo = new THREE.BoxGeometry(0.08, 0.28, 0.08);

    const buildGibVisual = (kind: GibPartKind): THREE.Group => {
      const g = new THREE.Group();
      if (kind === 'head') {
        const skull = new THREE.Mesh(headSkullGeo, gibBoneMat);
        const cap = new THREE.Mesh(headBrainGeo, gibBrainMat);
        cap.position.set(0, 0.18, 0.02);
        const stump = new THREE.Mesh(headStumpGeo, gibFleshMat);
        stump.position.y = -0.2;
        const jaw = new THREE.Mesh(headJawGeo, gibBoneMat);
        jaw.position.set(0, -0.17, -0.12);
        jaw.rotation.x = 0.38;
        const lEye = new THREE.Mesh(headEyeGeo, gibEyeMat);
        lEye.position.set(-0.1, 0.03, -0.2);
        const rEye = new THREE.Mesh(headEyeGeo, gibEyeMat);
        rEye.position.set(0.1, 0.03, -0.2);
        const horn = new THREE.Mesh(headHornGeo, gibSkinMat);
        horn.position.set(0.17, 0.2, 0.04);
        horn.rotation.z = -0.35;
        g.add(skull, cap, stump, jaw, lEye, rEye, horn);
      } else if (kind === 'torso') {
        const core = new THREE.Mesh(torsoCoreGeo, gibDarkMeatMat);
        const rawTop = new THREE.Mesh(torsoMeatGeo, gibFleshMat);
        rawTop.position.y = 0.18;
        const heart = new THREE.Mesh(torsoHeartGeo, gibOrganMat);
        heart.position.set(0.04, 0.04, -0.15);
        const rib1 = new THREE.Mesh(torsoRibGeo, gibBoneMat);
        rib1.position.y = 0.1;
        const rib2 = new THREE.Mesh(torsoRibGeo, gibBoneMat);
        rib2.position.y = -0.02;
        const rib3 = new THREE.Mesh(torsoRibGeo, gibBoneMat);
        rib3.position.y = -0.14;
        g.add(core, rawTop, heart, rib1, rib2, rib3);
      } else if (kind === 'spine') {
        for (let s = 0; s < 4; s++) {
          const seg = new THREE.Mesh(spineSegGeo, gibBoneMat);
          seg.position.set(Math.sin(s * 0.7) * 0.05, (s - 1.5) * 0.16, 0);
          const meat = new THREE.Mesh(spineFinGeo, gibFleshMat);
          meat.position.set(0, (s - 1.5) * 0.16, 0.08);
          g.add(seg, meat);
        }
      } else if (kind === 'limb') {
        const shaft = new THREE.Mesh(limbShaftGeo, gibSkinMat);
        const claw = new THREE.Mesh(limbClawGeo, gibBoneMat);
        claw.position.set(0, -0.25, -0.14);
        const stump = new THREE.Mesh(limbStumpGeo, gibFleshMat);
        stump.position.y = 0.24;
        const snappedBone = new THREE.Mesh(limbBoneGeo, gibBoneMat);
        snappedBone.position.set(0.02, 0.34, 0);
        snappedBone.rotation.z = 0.22;
        g.add(shaft, claw, stump, snappedBone);
      } else if (kind === 'claw') {
        const blade = new THREE.Mesh(scytheBladeGeo, gibChitinMat);
        const edge = new THREE.Mesh(scytheEdgeGeo, gibBoneMat);
        edge.position.set(0, -0.05, -0.12);
        const stump = new THREE.Mesh(limbStumpGeo, gibFleshMat);
        stump.position.y = 0.28;
        g.add(blade, edge, stump);
      } else if (kind === 'organ') {
        const sac = new THREE.Mesh(organMainGeo, gibOrganMat);
        const gut1 = new THREE.Mesh(organTubeGeo, gibFleshMat);
        gut1.position.set(0.11, -0.08, 0.05);
        gut1.rotation.z = 0.65;
        const gut2 = new THREE.Mesh(organTubeGeo, gibDarkMeatMat);
        gut2.position.set(-0.1, 0.06, -0.04);
        gut2.rotation.x = 0.72;
        g.add(sac, gut1, gut2);
      } else {
        const meat = new THREE.Mesh(chunkMainGeo, gibFleshMat);
        const dark = new THREE.Mesh(headStumpGeo, gibDarkMeatMat);
        dark.position.set(0.07, -0.05, 0.04);
        const bone = new THREE.Mesh(chunkBoneGeo, gibBoneMat);
        bone.position.set(-0.05, 0.07, 0);
        bone.rotation.z = 0.48;
        g.add(meat, dark, bone);
      }
      g.visible = false;
      this.scene.add(g);
      return g;
    };

    const gibLayout: GibPartKind[] = [
      ...Array(12).fill('head'),
      ...Array(12).fill('torso'),
      ...Array(12).fill('spine'),
      ...Array(24).fill('limb'),
      ...Array(14).fill('claw'),
      ...Array(18).fill('organ'),
      ...Array(20).fill('chunk'),
    ];
    for (const kind of gibLayout) {
      this.gibPool.push({
        group: buildGibVisual(kind),
        kind,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        maxLife: 11,
        bounces: 0,
        trailAccum: 0,
        baseScale: 1,
        active: false,
      });
    }
  }

  private spawnBulletDecal(point: THREE.Vector3, normal: THREE.Vector3) {
    const mesh = this.decalPool[this.decalCursor++ % this.decalPool.length];
    mesh.position.copy(point).addScaledVector(normal, 0.018);
    _v1.copy(mesh.position).add(normal);
    mesh.lookAt(_v1);
    mesh.rotateZ(Math.random() * Math.PI * 2);
    const s = 0.75 + Math.random() * 0.55;
    mesh.scale.set(s, s, 1);
    mesh.visible = true;
  }

  private clearBloodDecals() {
    for (const d of this.ichorPool) {
      d.active = false;
      d.mesh.visible = false;
    }
    for (const w of this.wallBloodPool) {
      w.active = false;
      w.blockId = null;
      w.mesh.visible = false;
    }
  }

  private clearBlockBloodDecals(blockId: string) {
    for (const w of this.wallBloodPool) {
      if (w.active && w.blockId === blockId) {
        w.active = false;
        w.blockId = null;
        w.mesh.visible = false;
      }
    }
  }

  private spawnIchorSplatter(x: number, y: number, z: number, _colorHex?: string, scaleMult = 1.0) {
    const slot = this.ichorCursor++;
    const dec = this.ichorPool[slot % this.ichorPool.length];
    const clampedScale = this.goreLevel === 'reduced' ? scaleMult * 0.65 : scaleMult;
    dec.mesh.position.set(x, y + 0.022 + (slot % 12) * 0.0018, z);
    dec.mesh.rotation.set(-Math.PI / 2, 0, Math.random() * Math.PI * 2);
    const target = (0.76 + Math.random() * 0.92) * clampedScale;
    dec.targetScale = target;
    dec.startScale = target * (dec.isPool ? 0.42 : 0.72);
    dec.mesh.scale.set(dec.startScale, dec.startScale, 1);
    dec.age = 0;
    // Fresh bright arterial crimson that subtly darkens/coagulates over time
    dec.mat.color.setHex(Math.random() > 0.35 ? 0xffffff : 0xf0b2b2);
    dec.mat.opacity = dec.isPool ? 0.94 : 0.9;
    dec.active = true;
    dec.mesh.visible = true;
  }

  private spawnWallBloodDecal(
    point: THREE.Vector3,
    normal: THREE.Vector3,
    scaleMult = 1.0,
    variant: WallBloodVariant = 'spray',
    blockId: string | null = null,
    maxSpanX = 2.4,
    maxSpanY = 2.4
  ) {
    // Horizontal floor/top faces route cleanly to creeping floor blood pools!
    if (Math.abs(normal.y) >= 0.58) {
      if (normal.y > 0) {
        this.spawnIchorSplatter(point.x, point.y, point.z, undefined, scaleMult * 0.92);
      }
      return;
    }

    const slot = this.wallBloodCursor++;
    const dec = this.wallBloodPool[slot % this.wallBloodPool.length];
    const goreScale = this.goreLevel === 'reduced' ? scaleMult * 0.62 : scaleMult;

    dec.variant = variant;
    dec.mat.map =
      variant === 'drip'
        ? this.textures.wallBloodDrip
        : variant === 'smear'
        ? this.textures.bloodSmearDecal
        : this.textures.wallBloodSpray;
    dec.mat.needsUpdate = true;

    // Layer offset along wall normal so cumulative overlapping wall splatters never Z-fight
    const normalPush = 0.018 + (slot % 10) * 0.0015;
    dec.mesh.position.copy(point).addScaledVector(normal, normalPush);
    _bTarget.copy(dec.mesh.position).add(normal);
    dec.mesh.up.set(0, 1, 0);
    dec.mesh.lookAt(_bTarget);

    // Preserve gravity-down orientation on drips; allow organic spin on spray/smear impacts
    if (variant === 'drip') {
      dec.mesh.rotateZ((Math.random() - 0.5) * 0.14);
    } else if (variant === 'smear') {
      dec.mesh.rotateZ((Math.random() - 0.5) * 1.15);
    } else {
      dec.mesh.rotateZ(Math.random() * Math.PI * 2);
    }

    const rawW = (0.72 + Math.random() * 0.78) * goreScale;
    const rawH =
      variant === 'drip'
        ? (0.9 + Math.random() * 0.85) * goreScale
        : (0.7 + Math.random() * 0.76) * goreScale;
    const w = Math.min(maxSpanX / 1.22, Math.max(0.32, rawW));
    const h = Math.min(maxSpanY / 1.22, Math.max(0.32, rawH));

    dec.baseScaleX = w;
    dec.baseScaleY = h;
    dec.dripStretch = variant === 'drip' ? Math.min(0.38, 0.18 + Math.random() * 0.18) : variant === 'smear' ? 0.1 : 0;
    dec.baseY = dec.mesh.position.y;
    dec.mesh.scale.set(w, h, 1);
    dec.mat.color.setHex(Math.random() > 0.35 ? 0xffffff : 0xebb0b0);
    dec.mat.opacity = 0.92;
    dec.blockId = blockId;
    dec.age = 0;
    dec.active = true;
    dec.mesh.visible = true;
  }

  private spawnDirectionalBloodSpatter(
    originX: number,
    originY: number,
    originZ: number,
    dirX: number,
    dirZ: number,
    rayCount: number,
    maxDist = 7.2,
    scaleMult = 1.0,
    preferDrip = false,
    radial = false
  ) {
    const count = this.goreLevel === 'reduced' ? Math.max(1, Math.round(rayCount * 0.45)) : rayCount;
    const baseLen = Math.hypot(dirX, dirZ);
    const nx = baseLen > 0.05 ? dirX / baseLen : 0;
    const nz = baseLen > 0.05 ? dirZ / baseLen : 1;

    this.bloodRaycaster.near = 0.12;
    this.bloodRaycaster.far = maxDist;

    for (let i = 0; i < count; i++) {
      _bOrigin.set(
        originX + (Math.random() - 0.5) * 0.24,
        Math.max(0.25, originY + (Math.random() - 0.5) * 0.3),
        originZ + (Math.random() - 0.5) * 0.24
      );

      if (radial) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
        const elev = -0.35 + Math.random() * 0.55;
        _bDir.set(Math.cos(ang), elev, Math.sin(ang)).normalize();
      } else {
        const spread = (Math.random() - 0.5) * 0.92;
        const cosS = Math.cos(spread);
        const sinS = Math.sin(spread);
        const rx = nx * cosS - nz * sinS;
        const rz = nx * sinS + nz * cosS;
        const elev = -0.32 + Math.random() * 0.42;
        _bDir.set(rx, elev, rz).normalize();
      }

      this.bloodRaycaster.set(_bOrigin, _bDir);
      const hits = this.bloodRaycaster.intersectObjects(this.raycastEnvMeshes, false);
      if (hits.length === 0) continue;

      const hit = hits[0];
      if (!hit.face) continue;

      _bNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).normalize();
      const distAtten = Math.max(0.55, 1.12 - (hit.distance / maxDist) * 0.52);
      const blockId =
        typeof hit.object.userData?.blockId === 'string' ? hit.object.userData.blockId : null;

      let maxSpanX = 2.6;
      let maxSpanY = 2.6;
      if (blockId) {
        _bBox.setFromObject(hit.object);
        _bBox.getSize(_bSize);
        maxSpanX = Math.max(0.55, Math.min(_bSize.x, _bSize.z) * 0.92);
        maxSpanY = Math.max(0.55, _bSize.y * 0.88);
      }

      const roll = Math.random();
      const variant: WallBloodVariant =
        preferDrip && roll < 0.65 ? 'drip' : roll < 0.42 ? 'drip' : roll < 0.82 ? 'spray' : 'smear';

      this.spawnWallBloodDecal(
        hit.point,
        _bNormal,
        scaleMult * distAtten,
        variant,
        blockId,
        maxSpanX,
        maxSpanY
      );
    }
  }

  private triggerBloodVisor(amount: number) {
    if (this.goreLevel === 'reduced') return;
    this.bloodVisorAlpha = Math.min(1.0, Math.max(this.bloodVisorAlpha, amount));
    this.bloodVisorSeed = (this.bloodVisorSeed + 1) % 6 + 1;
  }

  private spawnBloodBurst(
    pos: THREE.Vector3,
    count: number,
    speed = 6.2,
    upwardBoost = 2.6,
    stainChance = 0.25,
    dirBias?: THREE.Vector3
  ) {
    const effectiveCount = this.goreLevel === 'reduced' ? Math.max(2, Math.round(count * 0.25)) : count;
    for (let i = 0; i < effectiveCount; i++) {
      const b = this.bloodPool[this.bloodCursor++ % this.bloodPool.length];
      b.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.32,
        pos.y + (Math.random() - 0.5) * 0.32,
        pos.z + (Math.random() - 0.5) * 0.32
      );
      const s = 0.65 + Math.random() * 1.15;
      b.mesh.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
      b.vel.set(
        (Math.random() - 0.5) * speed * 1.6 + (dirBias ? dirBias.x * speed * 0.55 : 0),
        upwardBoost + Math.random() * speed * 0.95,
        (Math.random() - 0.5) * speed * 1.6 + (dirBias ? dirBias.z * speed * 0.55 : 0)
      );
      b.maxLife = 0.48 + Math.random() * 0.58;
      b.life = b.maxLife;
      b.stainChance = this.goreLevel === 'reduced' ? 0.05 : stainChance;
      b.active = true;
      b.mesh.visible = true;
    }
  }

  private spawnGibPart(
    kind: GibPartKind,
    pos: THREE.Vector3,
    velX: number,
    velY: number,
    velZ: number,
    scale = 1.0
  ) {
    // Pick the next pooled gib of matching anatomical kind
    let chosen: GibChunk | null = null;
    for (let i = 0; i < this.gibPool.length; i++) {
      const idx = (this.gibCursor + i) % this.gibPool.length;
      if (this.gibPool[idx].kind === kind) {
        chosen = this.gibPool[idx];
        this.gibCursor = (idx + 1) % this.gibPool.length;
        break;
      }
    }
    if (!chosen) return;
    chosen.group.position.copy(pos);
    chosen.group.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    chosen.baseScale = scale;
    chosen.group.scale.setScalar(scale);
    chosen.vel.set(velX, velY, velZ);
    chosen.rotVel.set(
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 18,
      (Math.random() - 0.5) * 18
    );
    chosen.bounces = 0;
    chosen.trailAccum = 0;
    chosen.maxLife = 9.0 + Math.random() * 4.5;
    chosen.life = chosen.maxLife;
    chosen.active = true;
    chosen.group.visible = true;
  }

  private spawnGoreBlastCore(
    pos: THREE.Vector3,
    maxRadius: number,
    outerHex = 0xdc2626,
    innerHex = 0xfef08a
  ) {
    const b = this.goreBlastPool[this.goreBlastCursor++ % this.goreBlastPool.length];
    b.group.position.copy(pos);
    b.group.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    b.group.scale.setScalar(0.35);
    b.outerMat.color.setHex(outerHex);
    b.innerMat.color.setHex(innerHex);
    b.outerMat.opacity = 0.96;
    b.innerMat.opacity = 1.0;
    b.maxRadius = maxRadius;
    b.maxLife = 0.34;
    b.life = b.maxLife;
    b.active = true;
    b.group.visible = true;
  }

  private spawnGibExplosion(
    x: number,
    y: number,
    z: number,
    scale: number,
    kind: 'standard' | 'headpop' | 'obliterate',
    isBoss: boolean,
    dirX = 0,
    dirZ = 0,
    accentHex = 0xef4444,
    killedByLocal = false
  ) {
    const dist = Math.hypot(x - this.pos.x, z - this.pos.z);
    // Keep satisfying explosion audio audible even on long sniper kills when YOU scored the kill!
    const atten = killedByLocal ? Math.max(0.45, 1 - dist / 95) : Math.max(0.12, 1 - dist / 65);
    const floorY = this.getFloorHeightAt(x, z, y + 0.8);
    const extreme = this.goreLevel === 'extreme';
    const hasDir = Math.hypot(dirX, dirZ) > 0.1;
    const kickPower = isBoss ? 12.2 : kind === 'obliterate' ? 10.6 : kind === 'headpop' ? 8.8 : 7.8;
    const impX = hasDir ? dirX * kickPower : 0;
    const impZ = hasDir ? dirZ * kickPower : 0;

    if (kind === 'headpop') {
      audio.playHeadPop(atten);
    } else {
      audio.playGibExplosion('obliterate', atten);
    }

    // 1. VIOLENT DETONATION FIREBALL CORE + DOUBLE SHOCKWAVE BLAST RINGS!
    _v1.set(x, y + 1.12 * scale, z);
    this.spawnGoreBlastCore(
      _v1,
      (isBoss ? 4.8 : kind === 'obliterate' ? 3.25 : 2.65) * scale,
      isBoss ? 0xf97316 : 0xdc2626,
      isBoss ? 0xffffff : 0xfef08a
    );
    if (extreme) {
      // Secondary jagged dark-crimson blood-burst shell slightly offset for layered explosion volume
      this.spawnGoreBlastCore(
        _v1.set(x + (Math.random() - 0.5) * 0.35, y + 1.35 * scale, z + (Math.random() - 0.5) * 0.35),
        (isBoss ? 3.8 : 2.55) * scale,
        accentHex,
        0xff4d4d
      );
    }

    // Double concentric violent pressure shockwaves across the floor!
    this.spawnShockwave(
      _v1.set(x, floorY + 0.12, z),
      isBoss ? 8.4 : kind === 'obliterate' ? 5.6 : 4.2,
      0xef4444
    );
    this.spawnShockwave(
      _v1.set(x, floorY + 0.22, z),
      isBoss ? 5.2 : kind === 'obliterate' ? 3.4 : 2.5,
      0xfef08a
    );

    // 2. MASSIVE ARTERIAL BLOOD ERUPTION + EXIT-WOUND JET + HEADPOP GEYSER!
    _v1.set(x, y + 1.15 * scale, z);
    const bloodCount = !extreme ? 12 : isBoss ? 72 : kind === 'obliterate' ? 54 : 44;
    this.spawnBloodBurst(
      _v1,
      bloodCount,
      isBoss ? 12.2 : 10.6,
      kind === 'headpop' ? 7.6 : 5.4,
      0.38,
      hasDir ? _v2.set(dirX, 0.3, dirZ) : undefined
    );

    if (extreme && hasDir) {
      this.spawnBloodBurst(
        _v1.set(x + dirX * 0.25, y + 1.2 * scale, z + dirZ * 0.25),
        isBoss ? 28 : 22,
        13.2,
        3.2,
        0.44,
        _v2.set(dirX, 0.22, dirZ)
      );
    }

    if (extreme && kind === 'headpop') {
      this.spawnBloodBurst(_v1.set(x, y + 1.62 * scale, z), 26, 3.2, 10.5, 0.42);
    }

    // 3. SHATTERED BONE SPLINTERS + INCENDIARY HOT EXPLOSION SPARKS + CRIMSON BLAST SMOKE!
    this.spawnDebrisBurst(
      _v1.set(x, y + 1.08 * scale, z),
      isBoss ? 26 : 18,
      0xede5d6,
      isBoss ? 12.2 : 10.4,
      0.85 * scale
    );
    this.spawnDebrisBurst(
      _v1.set(x, y + 1.0 * scale, z),
      isBoss ? 18 : 12,
      0x991b1b,
      isBoss ? 11.4 : 9.6,
      0.78 * scale
    );
    this.spawnSparkBurst(
      _v1.set(x, y + 1.1 * scale, z),
      null,
      isBoss ? 28 : 18,
      0xffb347,
      isBoss ? 15.5 : 12.8
    );

    // Billowing crimson gore-vapor + dark scorched blast smoke cloud!
    this.spawnSmokePuffs(
      _v1.set(x, y + 1.1 * scale, z),
      extreme ? (isBoss ? 10 : 7) : 2,
      0x88131a,
      (isBoss ? 2.15 : 1.65) * scale
    );
    this.spawnSmokePuffs(
      _v1.set(x, y + 1.3 * scale, z),
      extreme ? (isBoss ? 6 : 4) : 1,
      0x2b1114,
      (isBoss ? 1.85 : 1.35) * scale
    );

    // 4. CUMULATIVE FLOOR BLOOD POOLS & WALL EXIT-WOUND SPATTER!
    const poolCount = !extreme ? 2 : isBoss ? 8 : 6;
    for (let i = 0; i < poolCount; i++) {
      const forwardBias = hasDir && i > 0 ? 1.05 * i : 0;
      const ox = i === 0 ? 0 : dirX * forwardBias + (Math.random() - 0.5) * 2.6 * scale;
      const oz = i === 0 ? 0 : dirZ * forwardBias + (Math.random() - 0.5) * 2.6 * scale;
      this.spawnIchorSplatter(x + ox, floorY, z + oz, undefined, (i === 0 ? 1.55 : 1.05) * scale);
    }

    if (hasDir) {
      this.spawnDirectionalBloodSpatter(
        x,
        y + 1.15 * scale,
        z,
        dirX,
        dirZ,
        isBoss ? 6 : 5,
        isBoss ? 12.0 : 9.6,
        (isBoss ? 1.65 : 1.4) * scale,
        true,
        false
      );
    }
    this.spawnDirectionalBloodSpatter(
      x,
      y + 1.05 * scale,
      z,
      0,
      1,
      isBoss ? 7 : 5,
      isBoss ? 10.5 : 7.8,
      (isBoss ? 1.5 : 1.18) * scale,
      true,
      true
    );

    // 5. FULL-BODY VIOLENT DISMEMBERMENT — EVERY MONSTER PART BLOWS APART!
    if (extreme) {
      const power = isBoss ? 12.5 : 10.4;
      // Severed Skull/Head rockets high & spins furiously!
      this.spawnGibPart(
        'head',
        _v1.set(x, y + 1.62 * scale, z),
        impX * 0.95 + (Math.random() - 0.5) * power * 1.15,
        (kind === 'headpop' ? 11.8 : 8.6) + Math.random() * 4.2,
        impZ * 0.95 + (Math.random() - 0.5) * power * 1.15,
        scale * 1.08
      );

      // Blown-open Ribcage Torso blasts violently backward!
      this.spawnGibPart(
        'torso',
        _v1.set(x, y + 1.08 * scale, z),
        impX * 0.85 + (Math.random() - 0.5) * power * 1.0,
        6.2 + Math.random() * 3.6,
        impZ * 0.85 + (Math.random() - 0.5) * power * 1.0,
        scale * (isBoss ? 1.25 : 1.04)
      );

      // Torn Bloody Vertebral Spine erupts out the opposite flank!
      this.spawnGibPart(
        'spine',
        _v1.set(x, y + 1.0 * scale, z),
        -impX * 0.35 + (Math.random() - 0.5) * power * 1.15,
        7.2 + Math.random() * 3.8,
        -impZ * 0.35 + (Math.random() - 0.5) * power * 1.15,
        scale * 1.05
      );

      // Severed Clawed Limbs & Torn Scythe Blades blow 360° outward like shrapnel!
      const limbCount = isBoss ? 6 : 4;
      for (let i = 0; i < limbCount; i++) {
        const ang = (i / limbCount) * Math.PI * 2 + Math.random() * 0.65;
        const spd = power * (0.78 + Math.random() * 0.72);
        this.spawnGibPart(
          i % 3 === 0 ? 'claw' : 'limb',
          _v1.set(x + Math.cos(ang) * 0.28, y + 0.98 * scale, z + Math.sin(ang) * 0.28),
          impX * 0.62 + Math.cos(ang) * spd,
          5.8 + Math.random() * 4.8,
          impZ * 0.62 + Math.sin(ang) * spd,
          scale * (0.95 + Math.random() * 0.22)
        );
      }

      // Ruptured Wet Viscera Organs (hearts, entrails) erupting everywhere!
      const organCount = isBoss ? 6 : 3;
      for (let i = 0; i < organCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = power * (0.55 + Math.random() * 0.95);
        this.spawnGibPart(
          'organ',
          _v1.set(x, y + (0.85 + Math.random() * 0.6) * scale, z),
          impX * 0.75 + Math.cos(ang) * spd,
          5.2 + Math.random() * 5.6,
          impZ * 0.75 + Math.sin(ang) * spd,
          (0.9 + Math.random() * 0.4) * scale
        );
      }

      // Jagged Bone-and-Meat Flesh Shrapnel Chunks!
      const chunkCount = isBoss ? 10 : 6;
      for (let i = 0; i < chunkCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = power * (0.68 + Math.random() * 1.05);
        this.spawnGibPart(
          'chunk',
          _v1.set(x, y + (0.7 + Math.random() * 0.85) * scale, z),
          impX * 0.72 + Math.cos(ang) * spd,
          5.4 + Math.random() * 6.0,
          impZ * 0.72 + Math.sin(ang) * spd,
          (0.82 + Math.random() * 0.55) * scale
        );
      }

      // 6. VISCERAL IMPACT PUNCH — BLOOD VISOR SPLAT + CAMERA SHAKE + ROLL KICK!
      if (this.alive) {
        if (dist < 13.5) {
          const proximity = 1 - dist / 13.5;
          if (dist < 11.0) {
            this.triggerBloodVisor(0.48 + (1 - dist / 11.0) * 0.52);
          }
          this.cameraShake = Math.min(0.68, this.cameraShake + proximity * (isBoss ? 0.52 : 0.34));
          this.cameraRoll += (Math.random() < 0.5 ? -1 : 1) * proximity * (isBoss ? 0.065 : 0.042);
        } else if (killedByLocal) {
          // Even from sniper distance, give a crisp visceral kill-detonation punch!
          this.cameraShake = Math.min(0.45, this.cameraShake + (isBoss ? 0.24 : 0.12));
          this.cameraRoll += (Math.random() < 0.5 ? -1 : 1) * 0.018;
        }
      }
    }
  }

  private spawnShellCasing(weapon: WeaponId) {
    if (weapon === 'plasma') return; // Energy rifle doesn't eject brass
    const c = this.shellPool[this.shellCursor++ % this.shellPool.length];
    const rig = this.viewmodels[weapon];
    rig.muzzle.getWorldPosition(_v1);
    this.camera.getWorldDirection(_forward);
    _right.crossVectors(_forward, _up).normalize();
    c.mesh.position.copy(_v1).addScaledVector(_forward, -0.3).addScaledVector(_right, 0.08);
    const mat = c.mesh.material as THREE.MeshStandardMaterial;
    mat.color.setHex(weapon === 'shotgun' || weapon === 'sawedoff' ? 0xc53030 : 0xd9a83a);
    c.vel
      .copy(_right)
      .multiplyScalar(1.8 + Math.random() * 1.1)
      .addScaledVector(_up, 1.5 + Math.random() * 0.7)
      .addScaledVector(_forward, -0.4);
    c.rotVel.set(Math.random() * 14, Math.random() * 14, Math.random() * 14);
    c.life = 1.4;
    c.bounced = false;
    c.active = true;
    c.mesh.visible = true;
  }

  private spawnSmokePuffs(pos: THREE.Vector3, count: number, colorHex: number, scale = 1.0) {
    for (let i = 0; i < count; i++) {
      const p = this.smokePool[this.smokeCursor++ % this.smokePool.length];
      p.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.35 * scale,
        pos.y + (Math.random() - 0.5) * 0.25 * scale,
        pos.z + (Math.random() - 0.5) * 0.35 * scale
      );
      p.vel.set(
        (Math.random() - 0.5) * 1.3 * scale,
        0.9 + Math.random() * 1.3 * scale,
        (Math.random() - 0.5) * 1.3 * scale
      );
      p.mat.color.setHex(colorHex);
      p.mat.opacity = 0.55;
      p.startScale = 0.45 * scale;
      p.endScale = 2.0 * scale;
      p.maxLife = 0.42 + Math.random() * 0.32;
      p.life = p.maxLife;
      p.active = true;
      p.mesh.visible = true;
    }
  }

  private spawnShockwave(pos: THREE.Vector3, maxScale: number, colorHex = 0xffb347) {
    const r = this.shockwavePool[this.shockwaveCursor++ % this.shockwavePool.length];
    r.mesh.position.set(pos.x, Math.max(0.08, pos.y), pos.z);
    r.mesh.scale.setScalar(0.35);
    r.mat.color.setHex(colorHex);
    r.mat.opacity = 0.92;
    r.maxScale = maxScale;
    r.maxLife = 0.42;
    r.life = r.maxLife;
    r.active = true;
    r.mesh.visible = true;
  }

  private spawnWorldPopup(
    x: number,
    y: number,
    z: number,
    text: string,
    kind: 'body' | 'head' | 'kill' | 'pickup' | 'crystal'
  ) {
    if (this.popups.length > 22) this.popups.shift();
    this.popups.push({
      id: `pop_${++this.popupSeq}`,
      worldPos: new THREE.Vector3(x + (Math.random() - 0.5) * 0.28, y + 0.12, z + (Math.random() - 0.5) * 0.28),
      text,
      kind,
      life: kind === 'kill' || kind === 'crystal' ? 1.05 : 0.78,
      maxLife: kind === 'kill' || kind === 'crystal' ? 1.05 : 0.78,
    });
  }

  private spawnDebrisBurst(pos: THREE.Vector3, count: number, colorHex: number, speed = 5.5, scale = 1.0) {
    for (let i = 0; i < count; i++) {
      const p = this.debrisPool[this.debrisCursor++ % this.debrisPool.length];
      p.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.35,
        pos.y + (Math.random() - 0.5) * 0.35,
        pos.z + (Math.random() - 0.5) * 0.35
      );
      const s = (0.55 + Math.random() * 0.95) * scale;
      p.mesh.scale.setScalar(s);
      (p.mesh.material as THREE.MeshStandardMaterial).color.setHex(colorHex);
      p.vel.set(
        (Math.random() - 0.5) * speed * 1.4,
        1.5 + Math.random() * speed,
        (Math.random() - 0.5) * speed * 1.4
      );
      p.rotVel.set(Math.random() * 10, Math.random() * 10, Math.random() * 10);
      p.maxLife = 0.55 + Math.random() * 0.55;
      p.life = p.maxLife;
      p.active = true;
      p.mesh.visible = true;
    }
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, colorHex: number, thickness = 0.036, duration = 0.095) {
    const dist = from.distanceTo(to);
    if (dist < 0.2) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const geo = new THREE.BoxGeometry(thickness, thickness, dist);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.lookAt(to);
    this.scene.add(mesh);
    this.tracers.push({ mesh, mat, life: duration, maxLife: duration });
  }

  private spawnSparkBurst(
    pos: THREE.Vector3,
    normal: THREE.Vector3 | null,
    count: number,
    colorHex = 0xffd166,
    speed = 8.5
  ) {
    for (let i = 0; i < count; i++) {
      const sp = this.sparkPool[this.sparkCursor++ % this.sparkPool.length];
      sp.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.14,
        pos.y + (Math.random() - 0.5) * 0.14,
        pos.z + (Math.random() - 0.5) * 0.14
      );
      const nx = normal ? normal.x : 0;
      const ny = normal ? normal.y : 0.45;
      const nz = normal ? normal.z : 0;
      const spd = speed * (0.55 + Math.random() * 0.85);
      sp.vel.set(
        (nx * 0.75 + (Math.random() - 0.5) * 1.45) * spd,
        (ny * 0.65 + 0.25 + Math.random() * 0.95) * spd,
        (nz * 0.75 + (Math.random() - 0.5) * 1.45) * spd
      );
      sp.mat.color.setHex(colorHex);
      sp.mat.opacity = 1.0;
      sp.maxLife = 0.22 + Math.random() * 0.28;
      sp.life = sp.maxLife;
      sp.active = true;
      sp.mesh.scale.set(1, 1, 0.8 + Math.random() * 0.9);
      sp.mesh.visible = true;
    }
  }

  private spawnCombatLight(
    pos: THREE.Vector3,
    colorHex: number,
    intensity = 8.5,
    distance = 18,
    duration = 0.26
  ) {
    if (this.isSoftwareGl) return;
    const slot = this.combatLightPool[this.combatLightCursor++ % this.combatLightPool.length];
    slot.light.position.set(pos.x, Math.max(0.5, pos.y + 0.35), pos.z);
    slot.light.color.setHex(colorHex);
    slot.light.distance = distance;
    slot.light.intensity = intensity;
    slot.peakIntensity = intensity;
    slot.maxLife = duration;
    slot.life = duration;
    slot.active = true;
    slot.light.visible = true;
  }

  private showBanner(text: string, duration = 2.0) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  // --- PUBLIC CONTROLS ---
  public setPixelQuality(q: PixelQuality) {
    this.pixelQuality = q;
    this.handleResize();
  }

  public setSensitivity(val: number) {
    this.sensitivity = Math.max(0.2, Math.min(3.0, val));
  }

  public setGoreLevel(level: GoreLevel) {
    this.goreLevel = level;
    if (level === 'reduced') {
      this.bloodVisorAlpha = 0;
    }
  }

  public setMode(nextMode: 'title' | 'playing' | 'paused' | 'matchend') {
    const prevMode = this.mode;
    this.mode = nextMode;
    if (nextMode !== 'playing') {
      this.mouseDown = false;
      this.ads = false;
      this.keys.clear();
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.touchCrouch = false;
      this.touchInteractHeld = false;
      if (nextMode === 'title' || nextMode === 'matchend') {
        this.cancelWeaponInspect();
        this.inspectBlend = 0;
        this.inspectPointLight.intensity = 0;
      }
      if (nextMode !== 'matchend') {
        this.stopKillcamPlayback();
      }
      if (document.pointerLockElement === this.renderer.domElement) {
        try {
          document.exitPointerLock?.();
        } catch {
          // ignore
        }
      }
    } else {
      this.stopKillcamPlayback();
      if (prevMode === 'paused') {
        this.lastFrameMs = performance.now();
      }
    }

    if (this.connected) {
      if (nextMode === 'paused') {
        this.sendWs({ type: 'pause_state', paused: true });
      } else if (prevMode === 'paused' && nextMode === 'playing') {
        this.sendWs({ type: 'pause_state', paused: false });
      }
    }
    this.emitHudSnapshot();
  }

  // --- 3D ENEMY-PERSPECTIVE KILLCAM SYSTEM ---
  private initKillcamRig() {
    this.killcamClawsGroup = new THREE.Group();
    this.killcamClawsGroup.visible = false;

    const chitinMat = new THREE.MeshStandardMaterial({
      color: 0x1e1416,
      roughness: 0.72,
      metalness: 0.22,
    });
    const talonMat = new THREE.MeshStandardMaterial({
      color: 0xd9cbb8,
      roughness: 0.28,
      metalness: 0.35,
    });
    this.killcamAccentMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.45,
      roughness: 0.35,
      metalness: 0.15,
    });

    const buildClawArm = (side: -1 | 1): THREE.Group => {
      const arm = new THREE.Group();
      // Forearm carapace
      const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.42), chitinMat);
      forearm.position.set(0, -0.02, 0.08);
      forearm.rotation.y = side * -0.18;
      arm.add(forearm);

      // Glowing bio-vein ridge along forearm
      const vein = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.34), this.killcamAccentMat);
      vein.position.set(side * -0.04, 0.035, 0.05);
      arm.add(vein);

      // 3 Curved Razor Talons fanning forward
      for (let i = -1; i <= 1; i++) {
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.24, 5), talonMat);
        claw.rotation.x = -Math.PI * 0.44;
        claw.rotation.z = side * (0.2 + i * 0.16);
        claw.position.set(i * 0.038, 0.03 - Math.abs(i) * 0.014, -0.2);
        arm.add(claw);
      }

      // Lower flanking jaw mandible
      const mandible = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.19, 4), talonMat);
      mandible.rotation.x = -Math.PI * 0.48;
      mandible.rotation.z = side * 0.46;
      mandible.position.set(side * -0.08, -0.075, -0.14);
      arm.add(mandible);

      arm.position.set(side * 0.34, -0.24, -0.52);
      return arm;
    };

    this.killcamLeftClaw = buildClawArm(-1);
    this.killcamRightClaw = buildClawArm(1);
    this.killcamClawsGroup.add(this.killcamLeftClaw, this.killcamRightClaw);
    this.camera.add(this.killcamClawsGroup);
  }

  private recordKillcamSample(dt: number) {
    if (this.mode !== 'playing' || !this.alive) return;
    this.killcamSampleAccum += dt;
    if (this.killcamSampleAccum < 0.05) return;
    this.killcamSampleAccum = 0;

    const monsters: KillcamHistoryMonster[] = [];
    for (const rm of this.remoteMonsters.values()) {
      const dx = rm.curPos.x - this.pos.x;
      const dz = rm.curPos.z - this.pos.z;
      if (dx * dx + dz * dz > 95 * 95) continue;
      monsters.push({
        id: rm.id,
        x: rm.curPos.x,
        y: rm.curPos.y,
        z: rm.curPos.z,
        yaw: rm.curYaw,
        tier: rm.evolutionTier,
        isBoss: rm.isBoss,
        attacking: rm.attacking || rm.slamCharging,
      });
      if (monsters.length >= 24) break;
    }

    this.killcamHistory.push({
      t: performance.now(),
      playerPos: [this.pos.x, this.pos.y, this.pos.z],
      playerYaw: this.yaw,
      playerCrouch: this.crouching,
      playerDowned: this.downed,
      monsters,
    });
    if (this.killcamHistory.length > 96) {
      this.killcamHistory.shift();
    }
  }

  private captureKillcam(attackerName: string, fromX: number, fromZ: number, damageAmount: number) {
    const now = performance.now();
    // Locate the killer monster closest to (fromX, fromZ)
    let killerId: string | null = null;
    let killerTier = Math.max(1, Math.min(5, Math.ceil(this.wave / 2)));
    let killerIsBoss = attackerName.toUpperCase().includes('ALPHA') || attackerName.toUpperCase().includes('TITAN');
    let bestDistSq = 12 * 12;
    let fallbackKillerPos: [number, number, number] = [
      fromX,
      this.getFloorHeightAt(fromX, fromZ, this.pos.y),
      fromZ,
    ];

    for (const rm of this.remoteMonsters.values()) {
      const dx = rm.curPos.x - fromX;
      const dz = rm.curPos.z - fromZ;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        killerId = rm.id;
        killerTier = rm.evolutionTier;
        killerIsBoss = rm.isBoss;
        fallbackKillerPos = [rm.curPos.x, rm.curPos.y, rm.curPos.z];
      }
    }

    if (!killerId && this.killcamHistory.length > 0) {
      const recent = this.killcamHistory[this.killcamHistory.length - 1];
      for (const m of recent.monsters) {
        const dx = m.x - fromX;
        const dz = m.z - fromZ;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          killerId = m.id;
          killerTier = m.tier;
          killerIsBoss = m.isBoss;
          fallbackKillerPos = [m.x, m.y, m.z];
        }
      }
    }

    // Pull up to last 3.4s of combat history
    const windowMs = 3400;
    const recentSamples = this.killcamHistory.filter((s) => now - s.t <= windowMs);
    const frames: KillcamFrame[] = [];

    const dxFinal = this.pos.x - fallbackKillerPos[0];
    const dzFinal = this.pos.z - fallbackKillerPos[2];
    const finalDist = Math.hypot(dxFinal, dzFinal);
    const finalYaw = Math.atan2(dxFinal, dzFinal);

    // If history is too short (< 0.8s), synthesize a 2.4s predator approach lead-in
    if (recentSamples.length < 6) {
      const leadDuration = 2.4;
      const steps = 16;
      const dirX = finalDist > 0.2 ? dxFinal / finalDist : 0;
      const dirZ = finalDist > 0.2 ? dzFinal / finalDist : 1;
      for (let i = 0; i <= steps; i++) {
        const f = i / steps;
        const pullback = (1 - f) * (finalDist > 5 ? 3.5 : 8.5);
        const kx = fallbackKillerPos[0] - dirX * pullback;
        const kz = fallbackKillerPos[2] - dirZ * pullback;
        const ky = this.getFloorHeightAt(kx, kz, fallbackKillerPos[1]);
        frames.push({
          relTime: f * leadDuration,
          killerPos: [kx, ky, kz],
          killerYaw: finalYaw,
          killerAttacking: f > 0.85,
          playerPos: [this.pos.x, this.pos.y, this.pos.z],
          playerYaw: this.yaw,
          playerCrouch: this.crouching,
          playerDowned: this.downed,
        });
      }
    } else {
      const t0 = recentSamples[0].t;
      for (const s of recentSamples) {
        const relTime = Math.max(0, (s.t - t0) / 1000);
        const matched = killerId ? s.monsters.find((m) => m.id === killerId) : undefined;
        let kPos: [number, number, number];
        let kYaw: number;
        let kAtk = false;
        if (matched) {
          kPos = [matched.x, matched.y, matched.z];
          kYaw = matched.yaw;
          kAtk = matched.attacking;
        } else {
          const frac = Math.min(1, relTime / Math.max(0.5, (now - t0) / 1000));
          const dirX = finalDist > 0.2 ? dxFinal / finalDist : 0;
          const dirZ = finalDist > 0.2 ? dzFinal / finalDist : 1;
          const pullback = (1 - frac) * 5.2;
          const kx = fallbackKillerPos[0] - dirX * pullback;
          const kz = fallbackKillerPos[2] - dirZ * pullback;
          kPos = [kx, this.getFloorHeightAt(kx, kz, fallbackKillerPos[1]), kz];
          kYaw = Math.atan2(s.playerPos[0] - kx, s.playerPos[2] - kz);
        }
        frames.push({
          relTime,
          killerPos: kPos,
          killerYaw: kYaw,
          killerAttacking: kAtk,
          playerPos: [...s.playerPos],
          playerYaw: s.playerYaw,
          playerCrouch: s.playerCrouch,
          playerDowned: s.playerDowned,
        });
      }
    }

    const lastRel = frames.length > 0 ? frames[frames.length - 1].relTime : 2.2;
    const impactTime = lastRel + 0.08;
    // Append exact impact moment
    frames.push({
      relTime: impactTime,
      killerPos: [...fallbackKillerPos],
      killerYaw: finalYaw,
      killerAttacking: true,
      playerPos: [this.pos.x, this.pos.y, this.pos.z],
      playerYaw: this.yaw,
      playerCrouch: this.crouching,
      playerDowned: true,
    });
    // Append dramatic 0.78s post-impact follow-through (victim collapses, predator looms)
    const duration = impactTime + 0.78;
    frames.push({
      relTime: duration,
      killerPos: [
        fallbackKillerPos[0] + Math.sin(finalYaw) * 0.32,
        fallbackKillerPos[1],
        fallbackKillerPos[2] + Math.cos(finalYaw) * 0.32,
      ],
      killerYaw: finalYaw,
      killerAttacking: false,
      playerPos: [this.pos.x, this.pos.y, this.pos.z],
      playerYaw: this.yaw,
      playerCrouch: true,
      playerDowned: true,
    });

    const evo = getEvolutionForWave(this.wave);
    this.lastKillcam = {
      killerName: attackerName || evo.name,
      killerTier,
      killerIsBoss,
      evolutionLabel: killerIsBoss ? 'ALPHA BOSS' : `TIER ${killerTier} · ${evo.name}`,
      damageAmount: Math.max(1, Math.round(damageAmount)),
      distanceMeters: Math.round(Math.max(0.8, finalDist) * 10) / 10,
      wave: this.wave,
      biome: this.biome,
      duration,
      impactTime,
      isRangedStrike: finalDist > 5.0,
      frames,
    };
  }

  public startKillcamPlayback(autoLoop = true) {
    if (!this.lastKillcam) return;
    this.killcamActive = true;
    this.killcamPlaying = true;
    this.killcamAutoLoop = autoLoop;
    this.killcamTime = 0;
    this.killcamEndHold = 0;
    this.killcamImpactTriggered = false;
    this.killcamRangedShotTriggered = false;
    this.killcamImpactFlash = 0;

    // Color monster POV claws to match killer evolution tier
    const accentHex = this.lastKillcam.killerIsBoss
      ? 0xfacc15
      : this.lastKillcam.killerTier === 2
      ? 0x10b981
      : this.lastKillcam.killerTier === 3
      ? 0xf97316
      : this.lastKillcam.killerTier === 4
      ? 0xa855f7
      : 0xef4444;
    this.killcamAccentMat.color.setHex(accentHex);
    this.killcamAccentMat.emissive.setHex(accentHex);
    this.killcamClawsGroup.visible = true;

    // Hide live arena entities during replay so only the recorded kill plays cleanly
    for (const m of this.remoteMonsters.values()) m.visual.root.visible = false;
    for (const p of this.remotePlayers.values()) p.visual.root.visible = false;
    for (const wid of ALL_WEAPON_IDS) this.viewmodels[wid].root.visible = false;

    // Build victim replay actor representing the local player
    if (this.killcamVictimVisual) {
      this.scene.remove(this.killcamVictimVisual.root);
      this.killcamVictimVisual = null;
    }
    const victimVisual = buildOperatorModel(
      'killcam_victim',
      this.localCallsign || 'OPERATIVE',
      '#F59E0B'
    );
    victimVisual.downedBeacon.visible = false;
    this.scene.add(victimVisual.root);
    this.killcamVictimVisual = victimVisual;

    if (!this.killcamTargetMarker) {
      this.killcamTargetMarker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.26, 0),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      this.scene.add(this.killcamTargetMarker);
    }
    this.killcamTargetMarker.visible = true;

    this.emitKillcamState();
  }

  public stopKillcamPlayback() {
    const wasActive = this.killcamActive;
    this.killcamActive = false;
    this.killcamPlaying = false;
    this.killcamImpactFlash = 0;
    if (this.killcamClawsGroup) {
      this.killcamClawsGroup.visible = false;
    }
    if (this.killcamVictimVisual) {
      this.scene.remove(this.killcamVictimVisual.root);
      this.killcamVictimVisual = null;
    }
    if (this.killcamTargetMarker) {
      this.killcamTargetMarker.visible = false;
    }
    if (wasActive) {
      for (const m of this.remoteMonsters.values()) m.visual.root.visible = true;
      for (const p of this.remotePlayers.values()) {
        p.visual.root.visible = p.alive || p.downed;
      }
      this.camera.fov = 76;
      this.camera.updateProjectionMatrix();
      this.emitKillcamState();
    }
  }

  public setKillcamPlaying(playing: boolean) {
    if (!this.lastKillcam) return;
    if (!this.killcamActive && playing) {
      this.startKillcamPlayback(this.killcamAutoLoop);
      return;
    }
    if (playing && this.killcamTime >= this.lastKillcam.duration - 0.02) {
      this.killcamTime = 0;
      this.killcamEndHold = 0;
      this.killcamImpactTriggered = false;
      this.killcamRangedShotTriggered = false;
    }
    this.killcamPlaying = playing;
    this.emitKillcamState();
  }

  public replayKillcam() {
    if (!this.lastKillcam) return;
    if (!this.killcamActive) {
      this.startKillcamPlayback(this.killcamAutoLoop);
      return;
    }
    this.killcamTime = 0;
    this.killcamEndHold = 0;
    this.killcamPlaying = true;
    this.killcamImpactTriggered = false;
    this.killcamRangedShotTriggered = false;
    this.killcamImpactFlash = 0;
    this.emitKillcamState();
  }

  public seekKillcam(timeSec: number) {
    if (!this.lastKillcam) return;
    if (!this.killcamActive) {
      this.startKillcamPlayback(this.killcamAutoLoop);
    }
    this.killcamTime = Math.max(0, Math.min(this.lastKillcam.duration, timeSec));
    this.killcamEndHold = 0;
    if (this.killcamTime < this.lastKillcam.impactTime) {
      this.killcamImpactTriggered = false;
    }
    if (this.killcamTime < this.lastKillcam.impactTime - 0.14) {
      this.killcamRangedShotTriggered = false;
    }
    this.emitKillcamState();
  }

  public setKillcamSpeed(speed: 1 | 0.5) {
    this.killcamSpeed = speed;
    this.emitKillcamState();
  }

  public attachKillcamPreviewCanvas(canvas: HTMLCanvasElement | null) {
    this.killcamPreviewCanvas = canvas;
  }

  public subscribeKillcam(listener: (state: KillcamPlaybackState) => void): () => void {
    this.killcamListeners.add(listener);
    listener(this.getKillcamState());
    return () => {
      this.killcamListeners.delete(listener);
    };
  }

  public getKillcamState(): KillcamPlaybackState {
    const rec = this.lastKillcam;
    const inSlowMo = Boolean(
      rec &&
        this.killcamActive &&
        this.killcamTime >= rec.impactTime - 0.16 &&
        this.killcamTime <= rec.impactTime + 0.45
    );
    return {
      available: Boolean(rec),
      playing: this.killcamPlaying,
      time: this.killcamTime,
      duration: rec ? rec.duration : 0,
      impactTime: rec ? rec.impactTime : 0,
      speed: this.killcamSpeed,
      impactFlash: this.killcamImpactFlash,
      inSlowMo,
    };
  }

  private emitKillcamState() {
    if (this.killcamListeners.size === 0) return;
    const st = this.getKillcamState();
    for (const cb of this.killcamListeners) cb(st);
  }

  private updateKillcamPlayback(dt: number, elapsedSec: number) {
    const rec = this.lastKillcam;
    if (!rec || rec.frames.length === 0) return;

    const inSlowWindow =
      this.killcamTime >= rec.impactTime - 0.16 && this.killcamTime <= rec.impactTime + 0.45;
    const effectiveRate = this.killcamSpeed * (inSlowWindow ? 0.4 : 1.0);

    if (this.killcamPlaying) {
      if (this.killcamTime < rec.duration) {
        this.killcamTime = Math.min(rec.duration, this.killcamTime + dt * effectiveRate);
      } else if (this.killcamAutoLoop) {
        this.killcamEndHold += dt;
        if (this.killcamEndHold >= 1.15) {
          this.killcamTime = 0;
          this.killcamEndHold = 0;
          this.killcamImpactTriggered = false;
          this.killcamRangedShotTriggered = false;
        }
      } else {
        this.killcamPlaying = false;
      }
    }

    if (this.killcamImpactFlash > 0) {
      this.killcamImpactFlash = Math.max(0, this.killcamImpactFlash - dt * 2.6);
    }

    // Interpolate current frame
    const frames = rec.frames;
    let idx = 0;
    while (idx < frames.length - 2 && frames[idx + 1].relTime < this.killcamTime) {
      idx++;
    }
    const a = frames[idx];
    const b = frames[Math.min(frames.length - 1, idx + 1)];
    const span = Math.max(0.0001, b.relTime - a.relTime);
    const f = Math.max(0, Math.min(1, (this.killcamTime - a.relTime) / span));

    _kcKillerPos.set(
      THREE.MathUtils.lerp(a.killerPos[0], b.killerPos[0], f),
      THREE.MathUtils.lerp(a.killerPos[1], b.killerPos[1], f),
      THREE.MathUtils.lerp(a.killerPos[2], b.killerPos[2], f)
    );
    _kcPlayerPos.set(
      THREE.MathUtils.lerp(a.playerPos[0], b.playerPos[0], f),
      THREE.MathUtils.lerp(a.playerPos[1], b.playerPos[1], f),
      THREE.MathUtils.lerp(a.playerPos[2], b.playerPos[2], f)
    );

    const yawDiff = Math.atan2(
      Math.sin(b.playerYaw - a.playerYaw),
      Math.cos(b.playerYaw - a.playerYaw)
    );
    const victimYaw = a.playerYaw + yawDiff * f;
    const isPostImpact = this.killcamTime >= rec.impactTime;
    const postProgress = isPostImpact
      ? Math.min(1, (this.killcamTime - rec.impactTime) / 0.35)
      : 0;

    // Position & animate victim replay actor (the local player!)
    if (this.killcamVictimVisual) {
      const vv = this.killcamVictimVisual;
      vv.root.visible = true;
      vv.root.position.copy(_kcPlayerPos);
      vv.bodyGroup.rotation.y = victimYaw + Math.PI;
      const crouchY = a.playerCrouch || b.playerCrouch ? -0.32 : 0;
      const fallY = isPostImpact ? THREE.MathUtils.lerp(crouchY, -0.78, postProgress) : crouchY;
      vv.bodyGroup.position.y = fallY;
      vv.bodyGroup.rotation.x = isPostImpact ? -0.95 * postProgress : 0;

      const moved = Math.hypot(
        b.playerPos[0] - a.playerPos[0],
        b.playerPos[2] - a.playerPos[2]
      );
      if (moved > 0.015 && !isPostImpact) {
        vv.walkPhase += dt * 11 * effectiveRate;
        vv.leftLeg.rotation.x = Math.sin(vv.walkPhase) * 0.55;
        vv.rightLeg.rotation.x = -Math.sin(vv.walkPhase) * 0.55;
      } else {
        vv.leftLeg.rotation.x = 0;
        vv.rightLeg.rotation.x = 0;
      }
      vv.muzzleFlash.visible = false;
    }

    if (this.killcamTargetMarker) {
      this.killcamTargetMarker.position.set(
        _kcPlayerPos.x,
        _kcPlayerPos.y + (isPostImpact ? 1.45 : 2.25) + Math.sin(elapsedSec * 5) * 0.08,
        _kcPlayerPos.z
      );
      this.killcamTargetMarker.rotation.y = elapsedSec * 3.2;
    }

    // Fire ranged plasma projectile visual right before impact if killer struck from range
    if (
      rec.isRangedStrike &&
      !this.killcamRangedShotTriggered &&
      this.killcamPlaying &&
      this.killcamTime >= rec.impactTime - 0.14
    ) {
      this.killcamRangedShotTriggered = true;
      const eyeH = rec.killerIsBoss ? 2.55 : 1.48 + rec.killerTier * 0.12;
      _kcRayOrigin.set(_kcKillerPos.x, _kcKillerPos.y + eyeH - 0.18, _kcKillerPos.z);
      _v2.set(_kcPlayerPos.x, _kcPlayerPos.y + 1.15, _kcPlayerPos.z);
      this.spawnTracer(_kcRayOrigin, _v2, rec.killerIsBoss ? 0xf59e0b : 0xc084fc, 0.11, 0.28);
      audio.playPlasmaSpit(0.7);
    }

    // Trigger fatal impact beat (audio, blood spray, crimson flash, camera punch)
    if (!this.killcamImpactTriggered && this.killcamPlaying && this.killcamTime >= rec.impactTime) {
      this.killcamImpactTriggered = true;
      this.killcamImpactFlash = 1.0;
      this.cameraShake = 0.28;
      _v2.set(_kcPlayerPos.x, _kcPlayerPos.y + 1.05, _kcPlayerPos.z);
      this.spawnBloodBurst(_v2, 16, 5.8, 2.4, 0.28);
      audio.playMonsterAttack(rec.killerTier, 0.78);
    }

    // Position camera at the killer's predator eye perspective looking at victim
    const killerEyeY = rec.killerIsBoss ? 2.55 : 1.45 + rec.killerTier * 0.12;
    const killerMoved = Math.hypot(
      b.killerPos[0] - a.killerPos[0],
      b.killerPos[2] - a.killerPos[2]
    );
    const stalkBob = !isPostImpact && killerMoved > 0.01 ? Math.sin(this.killcamTime * 11.5) * 0.085 : 0;
    const shakeAmp = this.cameraShake * this.cameraShake * 0.2;
    const shakeX = Math.sin(elapsedSec * 52) * shakeAmp;
    const shakeY = Math.cos(elapsedSec * 61) * shakeAmp;
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 8, dt);

    // Ensure minimum clearance from victim so camera never clips inside player head
    const dxToVictim = _kcPlayerPos.x - _kcKillerPos.x;
    const dzToVictim = _kcPlayerPos.z - _kcKillerPos.z;
    const distToVictim = Math.hypot(dxToVictim, dzToVictim);
    let camX = _kcKillerPos.x;
    let camZ = _kcKillerPos.z;
    if (distToVictim < 1.35 && distToVictim > 0.001) {
      const pull = 1.35 - distToVictim;
      camX -= (dxToVictim / distToVictim) * pull;
      camZ -= (dzToVictim / distToVictim) * pull;
    }

    this.camera.position.set(camX + shakeX, _kcKillerPos.y + killerEyeY + stalkBob + shakeY, camZ);
    const targetLookY = isPostImpact
      ? THREE.MathUtils.lerp(1.18, 0.45, postProgress)
      : a.playerCrouch
      ? 0.92
      : 1.28;
    _kcLookTarget.set(_kcPlayerPos.x, _kcPlayerPos.y + targetLookY, _kcPlayerPos.z);
    this.camera.lookAt(_kcLookTarget);

    // Predator FOV lunge zoom around impact
    const targetFov = inSlowWindow ? 65 : 78;
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    // Animate first-person monster claws framing the enemy POV
    if (this.killcamClawsGroup.visible) {
      const slashDist = Math.abs(this.killcamTime - rec.impactTime);
      const slashWave = slashDist < 0.24 ? Math.cos((slashDist / 0.24) * (Math.PI * 0.5)) : 0;
      const sway = Math.sin(this.killcamTime * 9.5) * 0.025;
      this.killcamLeftClaw.position.set(
        -0.34 + slashWave * 0.16,
        -0.24 + sway + slashWave * 0.09,
        -0.52 - slashWave * 0.14
      );
      this.killcamLeftClaw.rotation.set(slashWave * 0.35, slashWave * -0.42, slashWave * -0.35);

      this.killcamRightClaw.position.set(
        0.34 - slashWave * 0.16,
        -0.24 - sway + slashWave * 0.09,
        -0.52 - slashWave * 0.14
      );
      this.killcamRightClaw.rotation.set(slashWave * 0.35, slashWave * 0.42, slashWave * 0.35);
    }

    // Throttle React timeline updates (~20 Hz)
    this.killcamEmitAccum += dt;
    if (this.killcamEmitAccum >= 0.05) {
      this.killcamEmitAccum = 0;
      this.emitKillcamState();
    }
  }

  private blitKillcamPreview() {
    if (!this.killcamPreviewCanvas || !this.killcamActive || this.mode !== 'matchend') return;
    const src = this.renderer.domElement;
    if (src.width <= 0 || src.height <= 0) return;
    const dst = this.killcamPreviewCanvas;
    const ctx = dst.getContext('2d');
    if (!ctx) return;

    // Aspect-correct center crop so preview never stretches on ultrawide or mobile portrait screens
    const srcAspect = src.width / src.height;
    const dstAspect = dst.width / dst.height;
    let sx = 0;
    let sy = 0;
    let sw = src.width;
    let sh = src.height;
    if (srcAspect > dstAspect) {
      sw = Math.round(src.height * dstAspect);
      sx = Math.round((src.width - sw) * 0.5);
    } else if (srcAspect < dstAspect) {
      sh = Math.round(src.width / dstAspect);
      sy = Math.round((src.height - sh) * 0.5);
    }
    ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dst.width, dst.height);
  }

  public setTouchControlsEnabled(enabled: boolean) {
    this.touchControlsActive = enabled;
    if (!enabled) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      this.touchSprint = false;
      this.touchCrouch = false;
      this.touchInteractHeld = false;
    } else if (document.pointerLockElement === this.renderer.domElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // ignore
      }
    }
    this.emitHudSnapshot();
  }

  public setTouchMove(x: number, y: number, sprint: boolean) {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveY = Math.max(-1, Math.min(1, y));
    this.touchSprint = sprint;
    if (sprint && this.touchCrouch) {
      this.touchCrouch = false;
    }
  }

  public applyTouchLook(dx: number, dy: number) {
    if (this.mode !== 'playing' || this.upgradeDraft.active) return;
    const clampedDx = Math.max(-140, Math.min(140, dx));
    const clampedDy = Math.max(-140, Math.min(140, dy));
    const adsScale = this.ads ? (this.activeWeapon === 'marksman' ? 0.42 : 0.66) : 1.0;

    // Gentle mobile aim-assist: slightly slows rotation & softly guides reticle when sweeping over a nearby threat
    let assistSlowdown = 1.0;
    let assistYaw = 0;
    let assistPitch = 0;
    if (this.alive && this.remoteMonsters.size > 0) {
      this.camera.getWorldDirection(_dir);
      let bestDot = 0.992; // ~7.2 deg cone
      let bestTargetDirX = 0;
      let bestTargetDirY = 0;
      let bestTargetDirZ = 0;
      let found = false;

      for (const m of this.remoteMonsters.values()) {
        if (m.hp <= 0) continue;
        const aimY = m.curPos.y + (m.isBoss ? 1.85 : 1.18);
        const tx = m.curPos.x - this.camera.position.x;
        const ty = aimY - this.camera.position.y;
        const tz = m.curPos.z - this.camera.position.z;
        const dist = Math.hypot(tx, ty, tz);
        if (dist < 1.2 || dist > 48) continue;
        const inv = 1 / dist;
        const nx = tx * inv;
        const ny = ty * inv;
        const nz = tz * inv;
        const dot = nx * _dir.x + ny * _dir.y + nz * _dir.z;
        if (dot > bestDot) {
          bestDot = dot;
          bestTargetDirX = nx;
          bestTargetDirY = ny;
          bestTargetDirZ = nz;
          found = true;
        }
      }

      if (found) {
        assistSlowdown = this.ads ? 0.62 : 0.78;
        const targetYaw = Math.atan2(-bestTargetDirX, -bestTargetDirZ);
        const targetPitch = Math.asin(Math.max(-0.98, Math.min(0.98, bestTargetDirY)));
        let yawDiff = targetYaw - this.yaw;
        while (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        while (yawDiff < -Math.PI) yawDiff += Math.PI * 2;
        const pitchDiff = targetPitch - this.pitch;
        const pull = (this.mouseDown || this.ads ? 0.14 : 0.06) * Math.min(1, (Math.abs(clampedDx) + Math.abs(clampedDy)) / 10);
        assistYaw = yawDiff * pull;
        assistPitch = pitchDiff * pull;
      }
    }

    const sens = 0.0052 * this.sensitivity * adsScale * assistSlowdown;
    this.yaw = this.yaw - clampedDx * sens + assistYaw;
    this.pitch = Math.max(-1.44, Math.min(1.44, this.pitch - clampedDy * sens + assistPitch));
    this.swayX = Math.max(-0.042, Math.min(0.042, this.swayX - clampedDx * 0.00024));
    this.swayY = Math.max(-0.032, Math.min(0.032, this.swayY + clampedDy * 0.00024));
  }

  public setTouchFire(active: boolean) {
    if (this.mode !== 'playing' || this.upgradeDraft.active) {
      this.mouseDown = false;
      return;
    }
    audio.unlock();
    this.mouseDown = active;
    if (active) {
      this.tryFire();
    }
  }

  public toggleTouchAds() {
    if (this.mode !== 'playing' || !this.alive || this.upgradeDraft.active) return;
    audio.unlock();
    this.ads = !this.ads;
    audio.playAdsToggle(this.activeWeapon, this.ads);
    if (this.ads) {
      this.cancelWeaponInspect();
    }
    this.emitHudSnapshot();
  }

  public triggerTouchJump() {
    if (this.mode !== 'playing' || this.upgradeDraft.active) return;
    audio.unlock();
    if (!this.alive) {
      if (this.respawnEta <= 5.5) {
        this.sendWs({ type: 'respawn_request' });
      }
      return;
    }
    if (this.onGround && !this.downed) {
      const exoLv = this.upgrades.exo_boots || 0;
      const localGrav = this.getLocalGravityMultAt(this.pos.x, this.pos.z);
      const lowGBoost = localGrav < 0.65 ? 1.24 : localGrav < 0.8 ? 1.1 : 1.0;
      this.vel.y = (7.9 + exoLv * 0.65) * lowGBoost;
      this.onGround = false;
      this.sliding = false;
      this.touchCrouch = false;
      audio.playJump(exoLv > 0);
    }
  }

  public triggerTouchSlideOrCrouch() {
    if (this.mode !== 'playing' || !this.alive || this.downed || this.upgradeDraft.active) return;
    audio.unlock();
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.sprinting && this.onGround && !this.sliding && this.slideCooldown <= 0 && horizSpeed > 4.2) {
      this.sliding = true;
      this.slideTimer = this.biome === 'frozen' || this.biome === 'cyber' ? 0.85 : 0.56;
      this.slideCooldown = this.tacticalPerk === 'adrenaline' ? 0.82 : 1.0;
      this.slideDir.set(this.vel.x / horizSpeed, 0, this.vel.z / horizSpeed);
      audio.playSlide();
      this.fovPulse = Math.max(this.fovPulse, 4.5);
      this.cameraRoll = (Math.random() < 0.5 ? -1 : 1) * 0.055;
      if ((this.upgrades.exo_boots || 0) > 0 || getActiveSynergies(this.upgrades).includes('slide_cluster')) {
        this.sendWs({ type: 'slide_pulse', x: this.pos.x, y: this.pos.y, z: this.pos.z });
        this.spawnShockwave(_v1.set(this.pos.x, this.pos.y + 0.12, this.pos.z), 4.0, 0x58b368);
      }
      return;
    }
    this.touchCrouch = !this.touchCrouch;
    this.emitHudSnapshot();
  }

  public triggerTouchReload() {
    if (this.mode !== 'playing' || !this.alive || this.upgradeDraft.active) return;
    audio.unlock();
    this.startReload();
  }

  public triggerTouchGrenade() {
    if (this.mode !== 'playing' || !this.alive || this.downed || this.upgradeDraft.active) return;
    audio.unlock();
    this.throwGrenade();
  }

  public triggerTouchDeployGuard() {
    if (this.mode !== 'playing' || !this.alive || this.downed || this.upgradeDraft.active) return;
    audio.unlock();
    this.tryDeployGuard();
  }

  public triggerTouchCycleGuard() {
    if (this.mode !== 'playing' || !this.alive || this.downed || this.upgradeDraft.active) return;
    audio.unlock();
    const idx = GUARD_ORDER.indexOf(this.selectedGuard);
    this.selectedGuard = GUARD_ORDER[(idx + 1) % GUARD_ORDER.length];
    const spec = GUARD_SPECS[this.selectedGuard];
    audio.playUiClick();
    this.showBanner(`GUARD SELECTED: ${spec.name} (${spec.scrapCost > 0 ? `${spec.scrapCost} SCRAP` : 'SLOT / 60 SCRAP'})`, 1.8);
    this.emitHudSnapshot();
  }

  public triggerTouchOverdrive() {
    if (this.mode !== 'playing' || !this.alive || this.downed || this.upgradeDraft.active) return;
    audio.unlock();
    if (this.overdriveCharge >= 100 && !this.overdriveActive) {
      this.sendWs({ type: 'activate_overdrive' });
    }
  }

  public setTouchInteract(holding: boolean) {
    this.touchInteractHeld = holding;
    if (holding && this.mode === 'playing' && this.alive && !this.downed && !this.upgradeDraft.active) {
      audio.unlock();
      if (this.interactTargetBlockId) {
        this.sendWs({ type: 'fortify_block', blockId: this.interactTargetBlockId });
      }
    }
  }

  public triggerTouchInspect() {
    if (this.mode !== 'playing' || this.upgradeDraft.active) return;
    audio.unlock();
    this.toggleWeaponInspect();
  }

  public triggerTouchRespawn() {
    if (this.mode !== 'playing' || this.alive) return;
    audio.unlock();
    if (this.respawnEta <= 5.5) {
      this.sendWs({ type: 'respawn_request' });
    }
  }

  public selectWeaponSlot(slotIndex: number) {
    if (this.mode !== 'playing' || !this.alive || this.downed || this.upgradeDraft.active) return;
    const wid = this.loadout[slotIndex];
    if (!wid) return;
    audio.unlock();
    this.switchWeapon(wid);
  }

  public requestPointerLock() {
    if (this.mode !== 'playing' || this.upgradeDraft.active) return;
    audio.unlock();
    if (this.touchControlsActive) return;
    if (document.pointerLockElement === this.renderer.domElement) {
      this.pointerLocked = true;
      return;
    }
    // Respect Chromium's mandatory ~1.25s post-ESC pointer lock cooldown so the browser never throws SecurityError
    if (performance.now() - this.lastPointerLockExitAt < 1300) {
      return;
    }
    try {
      const result = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Safely ignore transient browser pointer-lock rejections (e.g., cooldown or iframe focus)
        });
      }
    } catch {
      // ignore synchronous browser errors
    }
  }

  public chooseUpgrade(upgradeId: UpgradeId) {
    if (!this.upgradeDraft.active || this.upgradeDraft.picked) return;
    this.upgradeDraft.picked = true;
    audio.playUpgradePick();
    this.sendWs({ type: 'choose_upgrade', upgradeId });
    this.emitHudSnapshot();
  }

  public rerollDraft() {
    if (!this.upgradeDraft.active || this.upgradeDraft.picked || this.upgradeDraft.rerollsLeft <= 0) return;
    audio.playUiClick();
    this.sendWs({ type: 'reroll_draft' });
  }

  public syncPermanentSkills(skills?: PermanentSkillLevels) {
    if (!skills) return;
    this.permanentSkills = { ...skills };
  }

  public joinMatch(
    callsign: string,
    roomId: string,
    botsEnabled: boolean,
    biome: BiomeId = 'dust',
    isDaily = false,
    loadout: WeaponId[] = DEFAULT_LOADOUT,
    skills: PermanentSkillLevels = {},
    equippedSkins?: Partial<Record<WeaponId, WeaponSkinId>>,
    tacticalPerk: TacticalPerkId = DEFAULT_TACTICAL_PERK,
    savedProfile?: Partial<PlayerProfileStats>,
    storyChapterId: number | null = null
  ) {
    this.disconnect();
    this.localCallsign = callsign;
    this.roomId = roomId;
    this.storyChapterId = storyChapterId;
    this.storyTargetWaves = storyChapterId ? getStoryChapter(storyChapterId)?.targetWaves || 0 : 0;
    this.storyComm = null;
    this.storyCommTimer = 0;
    this.loadout = loadout.length === 4 ? [...loadout] : [...DEFAULT_LOADOUT];
    this.permanentSkills = { ...skills };
    this.tacticalPerk = TACTICAL_PERKS[tacticalPerk] ? tacticalPerk : DEFAULT_TACTICAL_PERK;
    this.adrenalineSurgeTimer = 0;
    this.adrenalineInjectorTimer = 0;
    this.activeWeapon = this.loadout[0];
    this.mode = 'playing';
    this.upgrades = {};
    this.ammo = this.createInitialAmmo();
    this.bounties = this.createFreshBounties();
    this.grenades = this.getMaxGrenades();
    this.scrap = 0;
    this.overdriveCharge = 0;
    this.overdriveActive = false;
    this.overdriveTimeLeft = 0;
    this.downed = false;
    this.downedTimer = 0;
    this.reviveProgress = 0;
    this.selectedGuard = 'sentry';
    this.killFeed = [];
    this.popups = [];
    this.comboLabel = '';
    this.comboAlpha = 0;
    this.upgradeDraft.active = false;
    this.applyWeaponSkins(equippedSkins);
    this.switchWeapon(this.loadout[0]);
    this.updateViewmodelUpgradeVisuals();

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.sendWs({
        type: 'join',
        callsign,
        roomId,
        botsEnabled,
        biome,
        isDaily,
        storyChapterId: storyChapterId ?? undefined,
        loadout: this.loadout,
        tacticalPerk: this.tacticalPerk,
        savedProfile,
      });
      this.pingIntervalId = window.setInterval(() => {
        this.sendWs({ type: 'ping', t: performance.now() });
      }, 2500);
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data as string) as ServerMessage;
        this.handleServerMessage(msg);
      } catch {
        // ignore malformed frame
      }
    };

    ws.onclose = () => {
      this.connected = false;
      window.clearInterval(this.pingIntervalId);
    };

    this.requestPointerLock();
  }

  public disconnect() {
    this.stopKillcamPlayback();
    this.killcamHistory = [];
    this.lastKillcam = null;
    window.clearInterval(this.pingIntervalId);
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
    for (const r of this.remotePlayers.values()) this.scene.remove(r.visual.root);
    this.remotePlayers.clear();
    for (const m of this.remoteMonsters.values()) this.scene.remove(m.visual.root);
    this.remoteMonsters.clear();
    for (const t of this.remoteTurrets.values()) this.scene.remove(t.visual.root);
    this.remoteTurrets.clear();
    for (const pk of this.pickups.values()) this.scene.remove(pk.root);
    this.pickups.clear();
    for (const s of this.scrapVisuals.values()) this.scene.remove(s.mesh);
    this.scrapVisuals.clear();
    for (const p of this.activePings) this.scene.remove(p.root);
    this.activePings = [];
    this.beaconGroup.visible = false;
    this.clearHazards();
    this.bloodVisorAlpha = 0;
    for (const g of this.gibPool) {
      g.active = false;
      g.group.visible = false;
    }
    for (const b of this.goreBlastPool) {
      b.active = false;
      b.group.visible = false;
    }
    for (const b of this.bloodPool) {
      b.active = false;
      b.mesh.visible = false;
    }
    this.clearBloodDecals();
  }

  private sendWs(msg: ClientMessage) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private handleServerMessage(msg: ServerMessage) {
    if (msg.type === 'pong') {
      this.pingMs = Math.max(1, Math.round(performance.now() - msg.t));
      return;
    }

    if (msg.type === 'welcome') {
      this.localPlayerId = msg.playerId;
      this.roomId = msg.roomId;
      this.isDaily = msg.isDaily;
      this.dailyTitle = msg.dailyTitle || '';
      this.storyChapterId = msg.storyChapterId ?? null;
      this.storyTargetWaves = msg.storyTargetWaves || 0;
      this.gravityMult = msg.gravityMult || 1.0;
      this.shotgunDmgMult = msg.shotgunDmgMult || 1.0;

      if (
        msg.biome !== this.biome ||
        msg.extraBarrels !== this.extraBarrels ||
        msg.mapSeed !== this.mapSeed
      ) {
        this.rebuildWorld(msg.biome, msg.extraBarrels, msg.mapSeed);
      }
      if (msg.mapLayoutName) {
        this.mapLayoutName = msg.mapLayoutName;
      }

      this.wave = msg.wave;
      this.monstersRemaining = msg.monstersRemaining;
      this.monstersTotal = msg.monstersTotal;
      this.matchPhase = msg.matchPhase;
      this.activeGates = msg.activeGates || [];
      this.supplyBeacon = msg.supplyBeacon;

      if (msg.permanentSkills) {
        this.permanentSkills = { ...msg.permanentSkills };
      }

      const me = msg.players.find((p) => p.id === msg.playerId);
      if (me) {
        this.upgrades = { ...me.upgrades };
        this.maxHp = me.maxHp;
        this.hp = me.hp;
        this.maxShield = me.maxShield;
        this.shield = me.shield;
        this.scrap = me.scrap;
        this.overdriveCharge = me.overdriveCharge;
        this.overdriveActive = me.overdriveActive;
        this.upgradeDraft.rerollsLeft = me.rerollsLeft;
        if (me.tacticalPerk && TACTICAL_PERKS[me.tacticalPerk]) {
          this.tacticalPerk = me.tacticalPerk;
        }
      }

      this.applySpawn(msg.spawn, this.hp, this.shield);
      this.syncAllBlocks(msg.blocks);
      this.syncRemotePlayers(msg.players);
      this.syncRemoteMonsters(msg.monsters);
      this.syncRemoteTurrets(msg.turrets);
      this.syncPickups(msg.pickups);
      this.syncScrapShards(msg.scrapShards || []);
      this.syncHazards(msg.hazards || []);
      if (msg.weather) {
        this.weather = { ...msg.weather };
        this.weatherVisualIntensity = msg.weather.intensity;
      } else {
        this.weather = { ...DEFAULT_WEATHER_STATE };
        this.weatherVisualIntensity = 0;
      }
      this.updateScoreboardFromPlayers(msg.players);
      this.updateViewmodelUpgradeVisuals();

      if (msg.matchPhase === 'upgrade_draft' && msg.draftChoices.length > 0) {
        const nextEvo = getEvolutionForWave(msg.wave + 1);
        this.upgradeDraft = {
          active: true,
          waveCleared: msg.wave,
          nextWave: msg.wave + 1,
          nextEvolutionName: nextEvo.name,
          nextEvolutionSubtitle: nextEvo.subtitle,
          choices: msg.draftChoices,
          timeLeft: msg.draftTimeLeft,
          picked: false,
          rerollsLeft: me?.rerollsLeft || 0,
        };
        if (document.pointerLockElement === this.renderer.domElement) {
          document.exitPointerLock?.();
        }
      } else {
        const evo = getEvolutionForWave(msg.wave);
        const storyCh = msg.storyChapterId ? getStoryChapter(msg.storyChapterId) : null;
        const prefix = storyCh
          ? `CH.${storyCh.id}: ${storyCh.title.toUpperCase()} · `
          : msg.isDaily
          ? `DAILY: ${msg.dailyTitle} · `
          : `${this.mapLayoutName} · `;
        this.showBanner(`${prefix}WAVE ${msg.wave}: ${evo.name}`, 3.8);
        audio.playWaveStart(msg.wave);
      }
      return;
    }

    if (msg.type === 'story_comm') {
      this.storyComm = {
        speaker: msg.speaker,
        text: msg.text,
        mood: msg.mood ?? 'info',
        alpha: 1,
      };
      this.storyCommTimer = 7.2;
      audio.playStoryComm(msg.mood ?? 'info');
      return;
    }

    if (msg.type === 'mission_rewarded') {
      this.scrap = msg.newScrap;
      this.pickupFlashColor = '#F59E0B';
      this.pickupFlashAlpha = 0.65;
      this.callbacks.onCreditsUpdated?.();
      return;
    }

    if (msg.type === 'weather_change') {
      this.weather = { ...msg.weather };
      const wSpec = WEATHER_SPECS[msg.weather.kind];
      if (wSpec) {
        this.showBanner(`WEATHER SHIFT · ${wSpec.name}: ${wSpec.alertText}`, 4.2);
        audio.playWeatherShift(msg.weather.kind);
      }
      return;
    }

    if (msg.type === 'snapshot') {
      this.wave = msg.wave;
      this.monstersRemaining = msg.monstersRemaining;
      this.monstersTotal = msg.monstersTotal;
      this.matchPhase = msg.matchPhase;
      this.onlineCount = msg.onlineCount;
      this.serverPaused = Boolean(msg.paused);
      this.supplyBeacon = msg.supplyBeacon;
      this.activeGates = msg.activeGates || [];
      if (msg.weather) {
        this.weather = { ...msg.weather };
      }
      if (this.upgradeDraft.active) {
        this.upgradeDraft.timeLeft = msg.draftTimeLeft;
      }

      const me = msg.players.find((p) => p.id === this.localPlayerId);
      if (me) {
        this.hp = me.hp;
        this.maxHp = me.maxHp;
        this.shield = me.shield;
        this.maxShield = me.maxShield;
        this.alive = me.alive;
        this.downed = Boolean(me.downed);
        this.downedTimer = me.downedTimer || 0;
        this.reviveProgress = me.reviveProgress || 0;
        this.scrap = me.scrap;
        this.overdriveCharge = me.overdriveCharge;
        this.overdriveActive = me.overdriveActive;
        this.upgradeDraft.rerollsLeft = me.rerollsLeft;
        this.kills = me.kills;
        this.deaths = me.deaths;
        this.streak = me.streak;
        this.blocksDestroyed = me.blocksDestroyed;
        this.upgrades = { ...me.upgrades };
        if (me.tacticalPerk && TACTICAL_PERKS[me.tacticalPerk]) {
          this.tacticalPerk = me.tacticalPerk;
        }
      }

      this.syncRemotePlayers(msg.players);
      this.syncRemoteMonsters(msg.monsters);
      this.syncRemoteTurrets(msg.turrets);
      this.syncPickups(msg.pickups);
      this.syncScrapShards(msg.scrapShards || []);
      this.syncHazards(msg.hazards || []);
      this.updateScoreboardFromPlayers(msg.players);
      return;
    }

    if (msg.type === 'breach_telegraph') {
      this.activeGates = msg.gateIds;
      this.showBanner(`BREACH ALERT: ${msg.gateIds.length} GATES OPENING IN ${Math.round(msg.seconds)}s!`, 2.8);
      return;
    }

    if (msg.type === 'wave_start') {
      this.wave = msg.wave;
      this.monstersTotal = msg.monstersTotal;
      this.monstersRemaining = msg.monstersTotal;
      this.matchPhase = 'playing';
      this.activeGates = msg.activeGates || [];
      this.upgradeDraft.active = false;
      this.upgradeDraft.picked = false;
      if (msg.blocks) {
        for (const b of msg.blocks) {
          this.updateSingleBlock(b.id, b.hp, b.destroyed, false, b.material, b.maxHp);
        }
      }
      const fragCap = this.getMaxGrenades();
      const baseWaveFrags =
        (this.tacticalPerk === 'overclock_core' ? 3 : 2) + (this.upgrades.frag_belt || 0);
      this.grenades = Math.min(fragCap, Math.max(this.grenades, baseWaveFrags));
      if (this.tacticalPerk === 'scavenger' && msg.wave > 1) {
        for (const wid of this.loadout) {
          const maxRes = this.getEffectiveReserveMax(wid);
          this.ammo[wid].reserve = Math.min(
            maxRes,
            this.ammo[wid].reserve + Math.ceil(maxRes * 0.25)
          );
        }
      }
      audio.playWaveStart(msg.wave);
      this.comboLabel = `WAVE ${msg.wave} · ${msg.evolutionName}`;
      this.comboAlpha = 1.65;
      this.showBanner(msg.evolutionSubtitle, 3.6);
      return;
    }

    if (msg.type === 'upgrade_draft') {
      this.matchPhase = 'upgrade_draft';
      this.upgradeDraft = {
        active: true,
        waveCleared: msg.waveCleared,
        nextWave: msg.nextWave,
        nextEvolutionName: msg.nextEvolutionName,
        nextEvolutionSubtitle: msg.nextEvolutionSubtitle,
        choices: msg.choices,
        timeLeft: msg.draftTimeLeft,
        picked: false,
        rerollsLeft: msg.rerollsLeft,
      };
      this.mouseDown = false;
      this.ads = false;
      this.keys.clear();
      audio.playWaveClear();
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
      this.emitHudSnapshot();
      return;
    }

    if (msg.type === 'upgrade_applied') {
      if (msg.playerId === this.localPlayerId) {
        this.upgrades = { ...msg.upgrades };
        this.hp = msg.hp;
        this.maxHp = msg.maxHp;
        this.shield = msg.shield;
        this.maxShield = msg.maxShield;
        if (msg.bonusGrenades > 0) {
          this.grenades = Math.min(this.getMaxGrenades(), this.grenades + msg.bonusGrenades);
        }
        if (msg.refillAmmo) {
          for (const wid of ALL_WEAPON_IDS) {
            this.ammo[wid].mag = this.getEffectiveMagSize(wid);
            this.ammo[wid].reserve = this.getEffectiveReserveMax(wid);
          }
        }
        this.updateViewmodelUpgradeVisuals();
        this.pickupFlashColor = UPGRADES[msg.upgradeId].accent;
        this.pickupFlashAlpha = 0.8;

        if (msg.synergyUnlocked) {
          const syn = SYNERGIES[msg.synergyUnlocked];
          audio.playSynergyUnlock();
          this.comboLabel = `SYNERGY UNLOCKED: ${syn.name}`;
          this.comboAlpha = 2.1;
          this.showBanner(syn.description, 4.2);
        } else {
          this.showBanner(`EQUIPPED: ${UPGRADES[msg.upgradeId].name}`, 2.5);
        }
      }
      return;
    }

    if (msg.type === 'overdrive_state') {
      if (msg.playerId === this.localPlayerId) {
        this.overdriveActive = msg.active;
        this.overdriveTimeLeft = msg.duration;
        if (msg.active) {
          audio.playOverdriveActivate();
          this.fovPulse = 7.5;
          this.pickupFlashColor = '#FACC15';
          this.pickupFlashAlpha = 0.9;
          this.comboLabel = 'OVERDRIVE ENGAGED';
          this.comboAlpha = 1.6;
          this.showBanner('INFINITE AMMO · ZERO RECOIL · WEAKSPOTS HIGHLIGHTED', 3.0);
          this.advanceBounty('m_overdrive', 1);
        }
      }
      return;
    }

    if (msg.type === 'tesla_arc') {
      audio.playTeslaArc();
      for (let i = 0; i < msg.points.length - 1; i++) {
        _v1.set(...msg.points[i]);
        _v2.set(...msg.points[i + 1]);
        this.spawnTracer(_v1, _v2, 0x38bdf8, 0.085, 0.22);
        this.spawnDebrisBurst(_v2, 6, 0x7dd3fc, 5.5, 0.65);
        this.spawnSparkBurst(_v2, null, 7, 0x7dd3fc, 9.5);
        if (i === 0) this.spawnCombatLight(_v2, 0x38bdf8, 7.5, 16, 0.22);
      }
      return;
    }

    if (msg.type === 'boss_slam') {
      const dist = Math.hypot(this.pos.x - msg.x, this.pos.z - msg.z);
      audio.playBossSlamBoom();
      this.spawnShockwave(_v1.set(msg.x, msg.y + 0.14, msg.z), msg.radius * 1.15, 0xef4444);
      this.spawnShockwave(_v1.set(msg.x, msg.y + 0.18, msg.z), msg.radius * 0.72, 0xfbbf24);
      this.spawnDebrisBurst(_v1.set(msg.x, msg.y + 0.6, msg.z), 20, 0xf97316, 8.5, 1.3);
      this.spawnSparkBurst(_v1, null, 18, 0xfb923c, 12.5);
      this.spawnCombatLight(_v1, 0xf97316, 12.0, 24, 0.36);
      if (dist < 22) {
        this.cameraShake = Math.min(0.65, this.cameraShake + (1 - dist / 22) * 0.48);
      }
      return;
    }

    if (msg.type === 'hazard_event') {
      const h = msg.hazard;
      const spec = HAZARD_SPECS[h.kind];
      if (msg.status === 'warning') {
        audio.playHazardWarning(h.kind);
        this.showBanner(`HAZARD ALERT: ${spec.warningText}`, 3.1);
      } else if (msg.status === 'active') {
        if (h.kind === 'gravity_shift') {
          audio.playGravityShiftActivate();
        } else if (h.kind === 'ion_surge') {
          audio.playIonStrike();
        }
        this.showBanner(`${spec.name} ACTIVE — ${spec.activeText}`, 3.0);
      } else if (msg.status === 'pulse' && h.kind === 'ion_surge') {
        const dist = Math.hypot(this.pos.x - h.x, this.pos.z - h.z);
        audio.playIonStrike();
        _v1.set(h.x + (Math.random() - 0.5) * 3.5, 22, h.z + (Math.random() - 0.5) * 3.5);
        _v2.set(h.x, 0.25, h.z);
        this.spawnTracer(_v1, _v2, 0x38bdf8, 0.16, 0.26);
        this.spawnShockwave(_v2, h.radius * 0.95, 0x38bdf8);
        this.spawnDebrisBurst(_v2, 12, 0x7dd3fc, 7.2, 0.85);
        this.spawnSparkBurst(_v2, null, 16, 0x67e8f9, 11.0);
        this.spawnCombatLight(_v2, 0x38bdf8, 11.0, 22, 0.3);
        if (dist < 22) {
          this.cameraShake = Math.min(0.45, this.cameraShake + (1 - dist / 22) * 0.28);
        }
      }
      return;
    }

    if (msg.type === 'scrap_collected') {
      const sv = this.scrapVisuals.get(msg.shardId);
      if (sv) {
        this.scene.remove(sv.mesh);
        this.scrapVisuals.delete(msg.shardId);
      }
      if (msg.playerId === this.localPlayerId) {
        this.scrap = msg.newScrap;
        this.scrapCombo = Math.min(8, this.scrapCombo + 1);
        this.scrapComboTimer = 1.4;
        audio.playScrapPickup(this.scrapCombo);
        if (msg.isRelic) {
          this.pickupFlashColor = '#FACC15';
          this.pickupFlashAlpha = 0.85;
          this.showBanner(`BOSS RELIC COLLECTED! +${msg.amount} SCRAP & +25 CREDITS`, 3.2);
          for (const wid of this.loadout) {
            this.ammo[wid].reserve = this.getEffectiveReserveMax(wid);
          }
          this.callbacks.onCreditsUpdated?.();
        }
      }
      return;
    }

    if (msg.type === 'beacon_event') {
      if (msg.status === 'spawned') {
        audio.playPingSonar();
        this.showBanner('SUPPLY DROP BEACON LANDED! HOLD RING FOR COVER REPAIR & +100 SCRAP', 3.6);
      } else {
        audio.playBeaconCapture();
        this.pickupFlashColor = '#58B368';
        this.pickupFlashAlpha = 0.85;
        this.showBanner('SUPPLY BEACON CAPTURED! COVER REPAIRED · +100 SCRAP · +1 REROLL', 3.6);
        this.advanceBounty('m_beacon', 1);
        if (msg.repairedBlocks) {
          for (const b of msg.repairedBlocks) {
            this.updateSingleBlock(b.id, b.hp, b.destroyed, false, b.material, b.maxHp);
          }
        }
        for (const wid of this.loadout) {
          this.ammo[wid].reserve = this.getEffectiveReserveMax(wid);
        }
      }
      return;
    }

    if (msg.type === 'ping_broadcast') {
      audio.playPingSonar();
      this.spawnPingVisual(msg.ping);
      this.showBanner(`PING [${msg.ping.byName}]: ${msg.ping.label}`, 2.2);
      return;
    }

    if (msg.type === 'shot') {
      _v1.set(msg.origin[0], msg.origin[1], msg.origin[2]);
      _v2.set(msg.endPoint[0], msg.endPoint[1], msg.endPoint[2]);

      if (msg.weapon === 'turret') {
        this.spawnTracer(_v1, _v2, msg.napalm ? 0xf97316 : 0x38bdf8, msg.napalm ? 0.065 : 0.045, 0.11);
        const t = this.remoteTurrets.get(msg.shooterId);
        if (t) t.visual.muzzleTimer = 0.07;
        const dist = _v1.distanceTo(this.pos);
        audio.playTurretShot(Math.max(0.08, 1 - dist / 48));
      } else if (msg.weapon === 'plasma') {
        this.spawnTracer(_v1, _v2, 0xc084fc, 0.095, 0.22);
        this.spawnSmokePuffs(_v2, 2, 0xa855f7, 0.75);
        const dist = _v1.distanceTo(this.pos);
        audio.playPlasmaSpit(Math.max(0.1, 1 - dist / 52));
      } else {
        const spec = WEAPONS[msg.weapon] || WEAPONS.carbine;
        this.spawnTracer(_v1, _v2, spec.tracerColor, 0.04, 0.1);
        const rp = this.remotePlayers.get(msg.shooterId);
        if (rp) rp.visual.muzzleTimer = 0.06;
        const dist = _v1.distanceTo(this.pos);
        audio.playGunshot(msg.weapon, Math.max(0, 1 - dist / 55));
      }
      return;
    }

    if (msg.type === 'block_update') {
      this.updateSingleBlock(
        msg.id,
        msg.hp,
        msg.destroyed,
        msg.byId === this.localPlayerId,
        msg.material,
        msg.maxHp,
        msg.fortified
      );
      return;
    }

    if (msg.type === 'explosion') {
      _v1.set(msg.x, msg.y, msg.z);
      const dist = _v1.distanceTo(this.pos);
      const atten = Math.max(0.12, 1 - dist / 55);
      audio.playExplosion(atten);
      const col = msg.color ? parseInt(msg.color.replace('#', ''), 16) : 0xff7b2e;
      this.spawnDebrisBurst(_v1, 22, col, 9.5, 1.25);
      this.spawnDebrisBurst(_v1, 12, 0x3b3532, 7.5, 1.45);
      this.spawnSparkBurst(_v1, null, 20, 0xfef08a, 13.0);
      this.spawnSmokePuffs(_v1, 7, 0x36322f, 2.0);
      this.spawnShockwave(_v1, msg.radius * 1.15, col);
      this.spawnShockwave(_v1, msg.radius * 0.68, 0xfef08a);
      this.spawnCombatLight(_v1, col, 13.5, 26, 0.38);
      if (dist < 18) {
        this.cameraShake = Math.min(0.6, this.cameraShake + (1 - dist / 18) * 0.42);
      }
      return;
    }

    if (msg.type === 'monster_gib') {
      const accentHex = msg.accentColor ? new THREE.Color(msg.accentColor).getHex() : 0xef4444;
      const killedByLocal = Boolean(msg.killerId && msg.killerId === this.localPlayerId);
      this.spawnGibExplosion(
        msg.x,
        msg.y,
        msg.z,
        msg.scale,
        msg.kind,
        msg.isBoss,
        msg.dirX ?? 0,
        msg.dirZ ?? 0,
        accentHex,
        killedByLocal
      );
      _v1.set(msg.x, msg.y + 1.05, msg.z);
      const gibDist = _v1.distanceTo(this.pos);
      const deathAtten = Math.max(0.14, 1 - gibDist / 48);
      audio.playMonsterDeath(msg.evolutionTier ?? 1, Boolean(msg.isBoss), deathAtten);
      this.spawnCombatLight(
        _v1,
        msg.isBoss ? 0xf59e0b : 0xef4444,
        msg.isBoss ? 18.0 : 11.5,
        msg.isBoss ? 26 : 19,
        0.3
      );
      return;
    }

    if (msg.type === 'hit_confirm') {
      this.hitmarkerType = msg.killed ? 'kill' : msg.headshot ? 'head' : 'body';
      this.hitmarkerAlpha = 1.0;
      if (msg.weakpoint) {
        audio.playCrystalShatter();
      } else {
        audio.playHitmarker(msg.headshot, msg.killed);
        if (!msg.killed && this.goreLevel === 'extreme') {
          audio.playBloodHit(msg.headshot);
        }
      }
      if (msg.hitPos) {
        const [hx, hy, hz] = msg.hitPos;
        _v1.set(hx, hy, hz);
        // Directional blood spray pushing away from shooter's line of fire
        _v2.set(hx - this.pos.x, 0, hz - this.pos.z);
        if (_v2.lengthSq() > 0.001) _v2.normalize();

        if (msg.weakpoint) {
          this.spawnDebrisBurst(_v1, 14, 0x38bdf8, 8.2, 1.05);
          this.spawnSparkBurst(_v1, null, 14, 0x7dd3fc, 10.5);
          this.spawnCombatLight(_v1, 0x38bdf8, 8.0, 16, 0.24);
          this.spawnBloodBurst(_v1, 12, 6.4, 3.2, 0.28, _v2);
          this.spawnDirectionalBloodSpatter(hx, hy, hz, _v2.x, _v2.z, 2, 7.2, 1.1, true, false);
        } else if (!msg.killed) {
          // Visceral arterial blood jet + persistent wall/floor spatter on every enemy damage hit!
          const dropCount = msg.headshot ? 14 : 8;
          this.spawnBloodBurst(_v1, dropCount, msg.headshot ? 6.8 : 4.8, msg.headshot ? 3.2 : 1.8, 0.26, _v2);
          if (msg.headshot) {
            this.spawnSparkBurst(_v1, null, 8, 0xfef08a, 8.2);
            this.spawnCombatLight(_v1, 0xf59e0b, 4.8, 11, 0.16);
          }
          this.spawnDirectionalBloodSpatter(
            hx,
            hy,
            hz,
            _v2.x,
            _v2.z,
            msg.headshot ? 2 : 1,
            msg.headshot ? 7.4 : 6.2,
            msg.headshot ? 1.05 : 0.78,
            msg.headshot,
            false
          );
          if (msg.headshot || Math.random() < 0.65) {
            this.spawnIchorSplatter(
              hx + _v2.x * 0.45,
              this.getFloorHeightAt(hx, hz, hy),
              hz + _v2.z * 0.45,
              undefined,
              msg.headshot ? 0.85 : 0.62
            );
          }
          if (this.goreLevel === 'extreme' && Math.hypot(hx - this.pos.x, hz - this.pos.z) < 4.5) {
            this.triggerBloodVisor(0.32);
          }
        }

        const killCallouts = ['OBLITERATED', 'EVISCERATED', 'GIB BLAST', 'RIPPED APART'];
        const pickCallout = killCallouts[Math.floor(Math.random() * killCallouts.length)];
        const label = msg.weakpoint
          ? `CRYSTAL SHATTER -${msg.damage}!`
          : msg.killed
          ? msg.gibBurst === 'headpop' || msg.headshot
            ? `SKULL POP -${msg.damage}!`
            : `${pickCallout} -${msg.damage}!`
          : msg.splashHit
          ? `+${msg.damage}`
          : msg.headshot
          ? `CRIT ${msg.damage}!`
          : `${msg.damage}`;
        this.spawnWorldPopup(
          hx,
          hy,
          hz,
          label,
          msg.weakpoint ? 'crystal' : msg.killed ? 'kill' : msg.headshot ? 'head' : 'body'
        );
      }
      if (msg.killed) {
        this.killFlashAlpha = 0.94;
        this.fovPulse = Math.max(this.fovPulse, msg.gibBurst === 'obliterate' ? 6.4 : msg.headshot ? 5.6 : 4.2);
        if (this.tacticalPerk === 'adrenaline') {
          this.adrenalineSurgeTimer = 2.5;
        }
        if ((this.upgrades.adrenaline_injector || 0) > 0) {
          this.adrenalineInjectorTimer = 3.0;
        }
        this.advanceBounty('m_kills', 1);
        if (msg.headshot) this.advanceBounty('m_hs', 1);
        this.advanceBounty('m_streak', msg.streak, true);
        if (msg.hitPos) {
          const distToKill = Math.hypot(msg.hitPos[0] - this.pos.x, msg.hitPos[2] - this.pos.z);
          if (distToKill >= 40) this.advanceBounty('m_sniper', 1);
        }
        if (msg.targetName.startsWith('ALPHA')) {
          this.advanceBounty('m_boss', 1);
        }
        if (msg.multiKill >= 2) {
          audio.playMultiKill(msg.multiKill);
          const labels = ['', '', 'DOUBLE SLAIN', 'TRIPLE SLAIN', 'BLOODBATH', 'CARNAGE'];
          this.comboLabel = labels[Math.min(5, msg.multiKill)] || `MASSACRE x${msg.multiKill}`;
          this.comboAlpha = 1.25;
          if (msg.multiKill >= 3) this.advanceBounty('m_multi', 1);
        }
      }
      return;
    }

    if (msg.type === 'pickup_collected') {
      const pv = this.pickups.get(msg.pickupId);
      if (pv) {
        pv.active = false;
        pv.root.visible = false;
      }
      if (msg.playerId === this.localPlayerId) {
        this.hp = msg.newHp;
        this.shield = msg.newShield;
        audio.playPickup(msg.kind);
        if (msg.kind === 'ammo') {
          const magsToAdd = this.tacticalPerk === 'scavenger' ? 3 : 2;
          for (const wid of this.loadout) {
            this.ammo[wid].reserve = Math.min(
              this.getEffectiveReserveMax(wid),
              this.ammo[wid].reserve + this.getEffectiveMagSize(wid) * magsToAdd
            );
          }
          if (msg.bonusGrenade) this.grenades = Math.min(this.getMaxGrenades(), this.grenades + 1);
          this.pickupFlashColor = '#F59E0B';
          this.showBanner(
            this.tacticalPerk === 'scavenger'
              ? msg.bonusGrenade
                ? 'SCAVENGER RESUPPLY + FRAG (+50% AMMO)'
                : 'SCAVENGER AMMO RESUPPLY (+50%)'
              : msg.bonusGrenade
              ? 'AMMO CRATE + FRAG RESUPPLY'
              : 'AMMO RESUPPLIED',
            1.8
          );
        } else if (msg.kind === 'overcharge') {
          if (msg.bonusGrenade) this.grenades = Math.min(this.getMaxGrenades(), this.grenades + 1);
          this.pickupFlashColor = '#38BDF8';
          this.showBanner('OVERCHARGE + SHIELD RESTORED', 2.0);
        } else {
          this.pickupFlashColor = '#58B368';
          this.showBanner('MEDKIT +45 HP', 1.6);
        }
        this.pickupFlashAlpha = 0.72;
      }
      return;
    }

    if (msg.type === 'damaged') {
      const hadShield = this.shield > 0;
      this.hp = msg.hp;
      this.shield = msg.shield;
      this.damageAlpha = 1.0;
      const worldAngle = Math.atan2(msg.fromX - this.pos.x, msg.fromZ - this.pos.z);
      this.damageAngle = worldAngle - this.yaw;
      this.cameraShake = Math.min(0.45, this.cameraShake + 0.22);
      if (!hadShield || msg.shield <= 0) {
        this.triggerBloodVisor(Math.min(1.0, 0.55 + msg.amount * 0.015));
      }

      if (msg.shieldBroken) {
        audio.playShieldBreak();
        this.showBanner('AEGIS SHIELD SHATTERED!', 1.8);
      } else {
        audio.playPlayerHurt(hadShield);
      }

      if (msg.downed) {
        this.downed = true;
        this.downedTimer = 15.0;
        this.ads = false;
        this.switchWeapon('pistol');
        audio.playPlayerDowned();
        this.captureKillcam(msg.attackerName, msg.fromX, msg.fromZ, msg.amount);
        this.showBanner('LAST STAND! CRAWL & DEFEND · SQUAD CAN REVIVE [E]', 3.4);
      } else if (msg.killed) {
        this.alive = false;
        this.downed = false;
        this.respawnEta = 8.0;
        this.lastKiller = msg.attackerName;
        this.mouseDown = false;
        this.ads = false;
        if (msg.attackerName !== 'BLED OUT' || !this.lastKillcam) {
          this.captureKillcam(msg.attackerName, msg.fromX, msg.fromZ, msg.amount);
        }
      }
      return;
    }

    if (msg.type === 'respawn') {
      this.applySpawn(msg.spawn, msg.hp, msg.shield);
      if (msg.revivedBy) {
        audio.playRevive();
        this.pickupFlashColor = '#58B368';
        this.pickupFlashAlpha = 0.85;
        this.showBanner(`REVIVED BY ${msg.revivedBy}!`, 2.4);
      }
      return;
    }

    if (msg.type === 'kill_feed') {
      this.killFeed = [msg.item, ...this.killFeed].slice(0, 5);
      return;
    }

    if (msg.type === 'match_end') {
      this.matchPhase = 'game_over';
      this.upgradeDraft.active = false;
      this.setMode('matchend');
      audio.playMatchEnd(Boolean(msg.storyVictory) || msg.waveReached >= 4);
      this.callbacks.onCreditsUpdated?.();
      this.callbacks.onMatchEnd({
        winnerName: msg.winnerName,
        waveReached: msg.waveReached,
        scoreboard: msg.scoreboard,
        yourRpDelta: msg.yourRpDelta,
        yourCreditsEarned: msg.yourCreditsEarned,
        newRp: msg.newRp,
        newCredits: msg.newCredits,
        newTier: msg.newTier,
        nextRoundIn: msg.nextRoundIn,
        storyVictory: msg.storyVictory,
        storyChapterId: msg.storyChapterId,
        nextChapterId: msg.nextChapterId,
        killcam: this.lastKillcam,
      });
      return;
    }

    if (msg.type === 'match_reset') {
      if (msg.mapSeed !== this.mapSeed) {
        this.rebuildWorld(this.biome, this.extraBarrels, msg.mapSeed);
      }
      if (msg.mapLayoutName) {
        this.mapLayoutName = msg.mapLayoutName;
      }
      if (msg.permanentSkills) {
        this.permanentSkills = { ...msg.permanentSkills };
      }
      this.matchPhase = 'playing';
      this.wave = msg.wave;
      this.mode = 'playing';
      this.stopKillcamPlayback();
      this.killcamHistory = [];
      this.lastKillcam = null;
      this.upgrades = msg.upgrades ? { ...msg.upgrades } : {};
      this.ammo = this.createInitialAmmo();
      this.bounties = this.createFreshBounties();
      this.grenades = this.getMaxGrenades();
      this.adrenalineSurgeTimer = 0;
      this.adrenalineInjectorTimer = 0;
      this.scrap = typeof msg.scrap === 'number' ? msg.scrap : 0;
      if (typeof msg.maxHp === 'number') this.maxHp = msg.maxHp;
      if (typeof msg.maxShield === 'number') this.maxShield = msg.maxShield;
      if (typeof msg.rerollsLeft === 'number') this.upgradeDraft.rerollsLeft = msg.rerollsLeft;
      this.overdriveCharge = 0;
      this.overdriveActive = false;
      this.downed = false;
      this.killFeed = [];
      this.popups = [];
      this.upgradeDraft.active = false;
      this.bloodVisorAlpha = 0;
      for (const g of this.gibPool) {
        g.active = false;
        g.group.visible = false;
      }
      for (const b of this.goreBlastPool) {
        b.active = false;
        b.group.visible = false;
      }
      for (const b of this.bloodPool) {
        b.active = false;
        b.mesh.visible = false;
      }
      this.clearBloodDecals();
      this.syncAllBlocks(msg.blocks);
      this.syncPickups(msg.pickups);
      this.applySpawn(
        msg.spawn,
        typeof msg.hp === 'number' ? msg.hp : this.maxHp,
        typeof msg.shield === 'number' ? msg.shield : this.maxShield
      );
      this.updateViewmodelUpgradeVisuals();
      this.showBanner(`NEW SECTOR SHUFFLED: ${this.mapLayoutName}`, 3.6);
      this.callbacks.onMatchReset();
      return;
    }
  }

  private applySpawn(sp: SpawnPoint, hp: number, shield: number) {
    this.pos.set(sp.x, sp.y, sp.z);
    this.visualEyeY = sp.y + 1.6;
    this.vel.set(0, 0, 0);
    this.yaw = sp.yaw;
    this.pitch = 0;
    this.hp = hp;
    this.shield = shield;
    this.alive = true;
    this.downed = false;
    this.downedTimer = 0;
    this.reviveProgress = 0;
    this.respawnEta = 0;
    this.reloading = false;
    this.sliding = false;
    this.slideTimer = 0;
    this.damageAlpha = 0;
  }

  private syncAllBlocks(blocks: DestructibleBlockState[]) {
    for (const b of blocks) {
      const st = this.blockStates.get(b.id);
      const def = this.blockDefs.get(b.id);
      const mesh = this.blockMeshes.get(b.id);
      if (!st || !def || !mesh) continue;
      st.hp = b.hp;
      st.maxHp = b.maxHp || def.maxHp;
      st.material = b.material || def.material;
      st.destroyed = b.destroyed;
      mesh.visible = !b.destroyed;
      if (!b.destroyed) {
        const mat = mesh.material as THREE.MeshStandardMaterial;
        mat.map = this.getBlockTexture(st.material, b.hp / st.maxHp);
        mat.needsUpdate = true;
      }
    }
    this.rebuildEnvRaycastList();
  }

  private updateSingleBlock(
    id: string,
    hp: number,
    destroyed: boolean,
    isLocalCause: boolean,
    material?: BlockMaterialType,
    maxHp?: number,
    fortified?: boolean
  ) {
    const st = this.blockStates.get(id);
    const def = this.blockDefs.get(id);
    const mesh = this.blockMeshes.get(id);
    if (!st || !def || !mesh) return;

    const wasDestroyed = st.destroyed;
    st.hp = hp;
    if (material) st.material = material;
    if (maxHp) st.maxHp = maxHp;
    st.destroyed = destroyed;
    mesh.visible = !destroyed;

    const curMat = st.material || def.material;
    const curMax = st.maxHp || def.maxHp;
    const dist = mesh.position.distanceTo(this.pos);
    const atten = Math.max(0.08, 1 - dist / 50);

    if (fortified) {
      audio.playFortify();
      const m = mesh.material as THREE.MeshStandardMaterial;
      m.map = this.getBlockTexture(curMat, st.hp / curMax);
      m.needsUpdate = true;
      this.spawnDebrisBurst(mesh.position, 8, 0x38bdf8, 4.2, 0.75);
      this.rebuildEnvRaycastList();
      return;
    }

    if (destroyed && !wasDestroyed) {
      if (isLocalCause) this.advanceBounty('m_breach', 1);
      this.clearBlockBloodDecals(id);
      audio.playBlockImpact(curMat, true, atten);
      const col =
        curMat === 'brick'
          ? 0xa8553b
          : curMat === 'wood'
          ? 0x9c6d3d
          : curMat === 'barrel'
          ? 0xd6362e
          : curMat === 'reinforced_steel'
          ? 0x38bdf8
          : 0x8f8c84;
      this.spawnDebrisBurst(mesh.position, 14, col, 6.5, 1.15);
      this.spawnSmokePuffs(mesh.position, 4, 0xbfb5a6, 1.1);
      this.rebuildEnvRaycastList();
    } else if (!destroyed) {
      const m = mesh.material as THREE.MeshStandardMaterial;
      m.map = this.getBlockTexture(curMat, st.hp / curMax);
      m.needsUpdate = true;
      if (wasDestroyed) {
        this.rebuildEnvRaycastList();
      } else {
        audio.playBlockImpact(curMat, false, atten);
        const col = curMat === 'brick' ? 0xb45c42 : curMat === 'wood' ? 0x9e7142 : 0x9c9890;
        this.spawnDebrisBurst(mesh.position, 4, col, 3.8, 0.65);
      }
    }
  }

  private createPickupVisual(pk: PickupItem): PickupVisual {
    const root = new THREE.Group();
    const colorHex = pk.kind === 'medkit' ? 0x58b368 : pk.kind === 'overcharge' ? 0x38bdf8 : 0xf59e0b;
    const glowMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.58, 16), glowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    root.add(ring);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 0.35,
      roughness: 0.4,
      metalness: 0.4,
    });
    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.54), bodyMat);
    crate.position.y = 0.52;
    root.add(crate);

    root.position.set(pk.x, pk.y, pk.z);
    root.visible = pk.active;
    this.scene.add(root);
    return { id: pk.id, kind: pk.kind, root, baseY: pk.y, active: pk.active };
  }

  private syncPickups(list: PickupItem[]) {
    const seen = new Set<string>();
    for (const pk of list) {
      seen.add(pk.id);
      let vis = this.pickups.get(pk.id);
      if (!vis) {
        vis = this.createPickupVisual(pk);
        this.pickups.set(pk.id, vis);
      }
      vis.active = pk.active;
      vis.root.visible = pk.active;
    }
    for (const [id, vis] of this.pickups.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(vis.root);
        this.pickups.delete(id);
      }
    }
  }

  private syncScrapShards(list: NetworkScrapShard[]) {
    const seen = new Set<string>();
    for (const s of list) {
      seen.add(s.id);
      if (!this.scrapVisuals.has(s.id)) {
        const size = s.isRelic ? 0.44 : 0.22;
        const mat = new THREE.MeshStandardMaterial({
          color: s.isRelic ? 0xfacc15 : 0xf59e0b,
          emissive: s.isRelic ? 0xf59e0b : 0xb45309,
          emissiveIntensity: s.isRelic ? 1.2 : 0.75,
          roughness: 0.2,
          metalness: 0.7,
        });
        const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(size, 0), mat);
        mesh.position.set(s.x, s.y, s.z);
        this.scene.add(mesh);
        this.scrapVisuals.set(s.id, {
          id: s.id,
          mesh,
          basePos: new THREE.Vector3(s.x, s.y, s.z),
          curPos: new THREE.Vector3(s.x, s.y, s.z),
          isRelic: Boolean(s.isRelic),
        });
      }
    }
    for (const [id, sv] of this.scrapVisuals.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(sv.mesh);
        this.scrapVisuals.delete(id);
      }
    }
  }

  private spawnPingVisual(ping: TacticalPing) {
    const root = new THREE.Group();
    const col = new THREE.Color(ping.color || '#F59E0B');
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.18, 22, 6, 1, true),
      new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    beam.position.y = 11;
    const diamond = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshBasicMaterial({ color: col })
    );
    diamond.position.y = 2.4;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.7, 1.0, 16),
      new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(beam, diamond, ring);
    root.position.set(ping.x, Math.max(0, ping.y), ping.z);
    this.scene.add(root);
    this.activePings.push({
      id: ping.id,
      root,
      x: ping.x,
      z: ping.z,
      color: ping.color,
      ttl: ping.ttl,
    });
  }

  private syncRemotePlayers(players: NetworkPlayer[]) {
    const now = performance.now();
    const seen = new Set<string>();
    for (const p of players) {
      if (p.id === this.localPlayerId) continue;
      seen.add(p.id);
      let entry = this.remotePlayers.get(p.id);
      if (!entry) {
        const visual = buildOperatorModel(p.id, p.callsign, p.color);
        visual.root.position.set(p.x, p.y, p.z);
        this.scene.add(visual.root);
        entry = {
          id: p.id,
          visual,
          buf: [{ t: now, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch }],
          curPos: new THREE.Vector3(p.x, p.y, p.z),
          curYaw: p.yaw,
          alive: p.alive,
          downed: Boolean(p.downed),
          crouch: p.crouch,
          callsign: p.callsign,
          hp: p.hp,
          maxHp: p.maxHp,
          shield: p.shield,
          maxShield: p.maxShield,
          isBot: p.isBot,
          kills: p.kills,
        };
        this.remotePlayers.set(p.id, entry);
      } else {
        entry.buf.push({ t: now, x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch });
        if (entry.buf.length > 10) entry.buf.shift();
        entry.alive = p.alive;
        entry.downed = Boolean(p.downed);
        entry.crouch = p.crouch;
        entry.hp = p.hp;
        entry.maxHp = p.maxHp;
        entry.shield = p.shield;
        entry.maxShield = p.maxShield;
        entry.kills = p.kills;
      }
      entry.visual.root.visible = p.alive || Boolean(p.downed);
      entry.visual.downedBeacon.visible = Boolean(p.downed);
    }
    for (const [id, entry] of this.remotePlayers.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(entry.visual.root);
        this.remotePlayers.delete(id);
      }
    }
  }

  private syncRemoteMonsters(monsters: NetworkMonster[]) {
    const now = performance.now();
    const seen = new Set<string>();
    for (const m of monsters) {
      seen.add(m.id);
      let entry = this.remoteMonsters.get(m.id);
      if (!entry) {
        const visual = buildMonsterModel(m.id, m.evolutionTier, Boolean(m.isBoss));
        visual.root.position.set(m.x, m.y, m.z);
        this.scene.add(visual.root);
        entry = {
          id: m.id,
          evolutionTier: m.evolutionTier,
          isBoss: Boolean(m.isBoss),
          visual,
          buf: [{ t: now, x: m.x, y: m.y, z: m.z, yaw: m.yaw }],
          curPos: new THREE.Vector3(m.x, m.y, m.z),
          curYaw: m.yaw,
          hp: m.hp,
          maxHp: m.maxHp,
          attacking: m.attacking,
          slowed: Boolean(m.slowed),
          weakpointsLeft: m.weakpointsLeft || 0,
          slamCharging: Boolean(m.slamCharging),
          slamChargeProgress: m.slamChargeProgress || 0,
        };
        this.remoteMonsters.set(m.id, entry);
        if (m.isBoss && this.mode === 'playing') {
          audio.playMonsterGrowl(m.evolutionTier, 0.85, true);
        }
      } else {
        if (m.hp < entry.hp) {
          entry.visual.hitFlashTimer = 0.09;
        }
        if (m.slamCharging && !entry.slamCharging) {
          audio.playBossSlamCharge();
        }
        if (m.attacking && !entry.attacking && this.mode === 'playing') {
          const mDist = Math.hypot(m.x - this.pos.x, m.z - this.pos.z);
          if (mDist < 26) {
            audio.playMonsterAttack(m.evolutionTier, Math.max(0.14, 1 - mDist / 26));
          }
        }
        entry.buf.push({ t: now, x: m.x, y: m.y, z: m.z, yaw: m.yaw });
        if (entry.buf.length > 10) entry.buf.shift();
        entry.hp = m.hp;
        entry.maxHp = m.maxHp;
        entry.attacking = m.attacking;
        entry.slowed = Boolean(m.slowed);
        entry.weakpointsLeft = m.weakpointsLeft || 0;
        entry.slamCharging = Boolean(m.slamCharging);
        entry.slamChargeProgress = m.slamChargeProgress || 0;
      }

      const ratio = Math.max(0.01, Math.min(1, m.hp / Math.max(1, m.maxHp)));
      entry.visual.hpBarFill.scale.x = ratio;
      entry.visual.hpBarGroup.visible = entry.isBoss || m.hp < m.maxHp;

      // Toggle boss crystal weakpoints based on weakpointsLeft!
      const wpMeshes = entry.visual.weakpointMeshes;
      for (let i = 0; i < wpMeshes.length; i++) {
        wpMeshes[i].visible = i < entry.weakpointsLeft;
      }
    }

    for (const [id, entry] of this.remoteMonsters.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(entry.visual.root);
        this.remoteMonsters.delete(id);
      }
    }
  }

  private syncRemoteTurrets(turrets: NetworkTurret[]) {
    const seen = new Set<string>();
    for (const t of turrets) {
      seen.add(t.id);
      let entry = this.remoteTurrets.get(t.id);
      if (!entry || entry.level !== t.level || entry.kind !== t.kind) {
        if (entry) this.scene.remove(entry.visual.root);
        const visual = buildTurretModel(t.level, t.kind);
        visual.root.position.set(t.x, t.y, t.z);
        if (t.kind === 'barrier') visual.root.rotation.y = t.yaw;
        this.scene.add(visual.root);
        entry = {
          id: t.id,
          kind: t.kind,
          ownerId: t.ownerId,
          level: t.level,
          visual,
          targetYaw: t.yaw,
          curYaw: t.yaw,
          x: t.x,
          z: t.z,
        };
        this.remoteTurrets.set(t.id, entry);
      } else {
        entry.visual.root.position.set(t.x, t.y, t.z);
        entry.targetYaw = t.yaw;
        entry.x = t.x;
        entry.z = t.z;
      }
    }
    for (const [id, entry] of this.remoteTurrets.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(entry.visual.root);
        this.remoteTurrets.delete(id);
      }
    }
  }

  private updateScoreboardFromPlayers(players: NetworkPlayer[]) {
    this.scoreboard = players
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

  // --- EVENTS & INPUT ---
  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    window.addEventListener('contextmenu', this.onContextMenu);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
  }

  private onResize = () => this.handleResize();
  private onKeyDown = (e: KeyboardEvent) => this.handleKeyDown(e);
  private onKeyUp = (e: KeyboardEvent) => this.handleKeyUp(e);
  private onMouseDown = (e: MouseEvent) => this.handleMouseDown(e);
  private onMouseUp = (e: MouseEvent) => this.handleMouseUp(e);
  private onMouseMove = (e: MouseEvent) => this.handleMouseMove(e);
  private onWheel = (e: WheelEvent) => this.handleWheel(e);
  private onContextMenu = (e: MouseEvent) => {
    if (this.mode === 'playing') e.preventDefault();
  };
  private onPointerLockChange = () => this.handlePointerLockChange();
  private onPointerLockError = () => {
    // Browser denied pointer lock (typically during post-ESC cooldown); stay cleanly unlocked without throwing
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHudSnapshot();
  };

  private handleResize() {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dpr = Math.min(window.devicePixelRatio || 1, this.isMobileDevice ? 1.5 : 2);

    let rw: number;
    let rh: number;
    if (this.pixelQuality === 'ultra') {
      const effectiveDpr = this.isSoftwareGl ? Math.min(dpr, 0.85) : dpr;
      rw = Math.max(360, Math.round(w * effectiveDpr));
      rh = Math.max(240, Math.round(h * effectiveDpr));
      this.renderer.domElement.style.imageRendering = 'auto';
    } else {
      const targetH = this.isMobileDevice
        ? this.pixelQuality === 'retro'
          ? 360
          : this.pixelQuality === 'arcade'
          ? 540
          : 720
        : this.pixelQuality === 'retro'
        ? 480
        : this.pixelQuality === 'arcade'
        ? 720
        : 1080;
      const maxScale = this.isSoftwareGl
        ? 0.65
        : this.pixelQuality === 'crisp'
        ? Math.min(dpr, this.isMobileDevice ? 1.25 : 1.5)
        : 1.0;
      const scale = Math.min(maxScale, targetH / Math.max(1, Math.min(w, h) < 520 ? Math.min(w, h) : h));
      rw = Math.max(360, Math.round(w * scale));
      rh = Math.max(240, Math.round(h * scale));
      this.renderer.domElement.style.imageRendering =
        this.pixelQuality === 'crisp' ? 'auto' : 'pixelated';
    }

    this.renderer.setPixelRatio(1);
    this.renderer.setSize(rw, rh, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  private handlePointerLockChange() {
    const wasLocked = this.pointerLocked;
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    if (!this.pointerLocked) {
      if (wasLocked) {
        this.lastPointerLockExitAt = performance.now();
      }
      if (!this.touchControlsActive) {
        this.mouseDown = false;
        this.ads = false;
        this.keys.clear();
        if (this.mode === 'playing' && !this.upgradeDraft.active) {
          const now = performance.now();
          if (now - this.lastPauseToggleAt > 180) {
            this.lastPauseToggleAt = now;
            this.callbacks.onPauseToggle();
          }
        }
      }
    }
    this.emitHudSnapshot();
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.mode !== 'playing') return;

    if (this.upgradeDraft.active && !this.upgradeDraft.picked) {
      if (e.code === 'Digit1' && this.upgradeDraft.choices[0]) {
        this.chooseUpgrade(this.upgradeDraft.choices[0]);
        return;
      }
      if (e.code === 'Digit2' && this.upgradeDraft.choices[1]) {
        this.chooseUpgrade(this.upgradeDraft.choices[1]);
        return;
      }
      if (e.code === 'Digit3' && this.upgradeDraft.choices[2]) {
        this.chooseUpgrade(this.upgradeDraft.choices[2]);
        return;
      }
      if (e.code === 'KeyR' && this.upgradeDraft.rerollsLeft > 0) {
        this.rerollDraft();
        return;
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      const now = performance.now();
      if (now - this.lastPauseToggleAt > 180) {
        this.lastPauseToggleAt = now;
        e.preventDefault();
        this.callbacks.onPauseToggle();
      }
      return;
    }

    this.keys.add(e.code);

    if (!this.alive) {
      if (e.code === 'Space' && this.respawnEta <= 5.5) {
        this.sendWs({ type: 'respawn_request' });
      }
      return;
    }

    // Weapons (locked to pistol while in Last Stand)
    if (!this.downed) {
      if (e.code === 'Digit1') this.switchWeapon(this.loadout[0]);
      if (e.code === 'Digit2') this.switchWeapon(this.loadout[1]);
      if (e.code === 'Digit3') this.switchWeapon(this.loadout[2]);
      if (e.code === 'Digit4') this.switchWeapon(this.loadout[3]);
    }
    if (e.code === 'KeyR') this.startReload();
    if (e.code === 'KeyG' && !this.downed) this.throwGrenade();
    if (e.code === 'KeyF' && !this.downed) this.tryDeployGuard();
    if (e.code === 'KeyV' && !this.downed) {
      const idx = GUARD_ORDER.indexOf(this.selectedGuard);
      this.selectedGuard = GUARD_ORDER[(idx + 1) % GUARD_ORDER.length];
      const spec = GUARD_SPECS[this.selectedGuard];
      audio.playUiClick();
      this.showBanner(`GUARD SELECTED: ${spec.name} (${spec.scrapCost > 0 ? `${spec.scrapCost} SCRAP` : 'SLOT / 60 SCRAP'})`, 1.8);
    }
    if (e.code === 'KeyQ' && !this.downed) {
      if (this.overdriveCharge >= 100 && !this.overdriveActive) {
        this.sendWs({ type: 'activate_overdrive' });
      }
    }
    if (e.code === 'KeyE' && !this.downed) {
      if (this.interactTargetBlockId) {
        this.sendWs({ type: 'fortify_block', blockId: this.interactTargetBlockId });
      }
    }
    if (e.code === 'KeyT') {
      this.trySendTacticalPing();
    }
    if ((e.code === 'KeyI' || e.code === 'KeyX') && !this.downed && !e.repeat) {
      this.toggleWeaponInspect();
    }

    // Tactical Slide
    if (
      (e.code === 'KeyC' || e.code === 'ControlLeft') &&
      !this.downed &&
      this.sprinting &&
      this.onGround &&
      !this.sliding &&
      this.slideCooldown <= 0
    ) {
      const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
      if (horizSpeed > 4.2) {
        this.sliding = true;
        this.slideTimer = this.biome === 'frozen' || this.biome === 'cyber' ? 0.85 : 0.56;
        this.slideCooldown = this.tacticalPerk === 'adrenaline' ? 0.82 : 1.0;
        this.slideDir.set(this.vel.x / horizSpeed, 0, this.vel.z / horizSpeed);
        audio.playSlide();
        this.fovPulse = Math.max(this.fovPulse, 4.5);
        this.cameraRoll = (Math.random() < 0.5 ? -1 : 1) * 0.055;
        if ((this.upgrades.exo_boots || 0) > 0 || getActiveSynergies(this.upgrades).includes('slide_cluster')) {
          this.sendWs({ type: 'slide_pulse', x: this.pos.x, y: this.pos.y, z: this.pos.z });
          this.spawnShockwave(_v1.set(this.pos.x, this.pos.y + 0.12, this.pos.z), 4.0, 0x58b368);
        }
      }
    }

    const exoLv = this.upgrades.exo_boots || 0;
    if (e.code === 'Space' && this.onGround && !this.downed) {
      const localGrav = this.getLocalGravityMultAt(this.pos.x, this.pos.z);
      const lowGBoost = localGrav < 0.65 ? 1.24 : localGrav < 0.8 ? 1.1 : 1.0;
      this.vel.y = (7.9 + exoLv * 0.65) * lowGBoost;
      this.onGround = false;
      this.sliding = false;
      audio.playJump(exoLv > 0);
    }
  }

  private handleKeyUp(e: KeyboardEvent) {
    this.keys.delete(e.code);
  }

  private handleMouseDown(e: MouseEvent) {
    if (this.mode !== 'playing' || this.upgradeDraft.active || this.touchControlsActive) return;
    if (!this.pointerLocked) {
      if (e.target === this.renderer.domElement) {
        this.requestPointerLock();
      }
      return;
    }
    audio.unlock();
    if (e.button === 0) {
      this.mouseDown = true;
      this.tryFire();
    } else if (e.button === 1) {
      e.preventDefault();
      this.trySendTacticalPing();
    } else if (e.button === 2) {
      if (!this.ads) {
        this.ads = true;
        audio.playAdsToggle(this.activeWeapon, true);
      }
      this.cancelWeaponInspect();
    }
  }

  private handleMouseUp(e: MouseEvent) {
    if (this.touchControlsActive) return;
    if (e.button === 0) this.mouseDown = false;
    if (e.button === 2 && this.ads) {
      this.ads = false;
      audio.playAdsToggle(this.activeWeapon, false);
    }
  }

  private handleMouseMove(e: MouseEvent) {
    if (!this.pointerLocked || this.mode !== 'playing') return;
    // Clamp abnormal single-frame browser pointer-lock acquisition spikes so aim stays silky smooth
    const mx = Math.max(-160, Math.min(160, e.movementX));
    const my = Math.max(-160, Math.min(160, e.movementY));
    const adsScale = this.ads ? (this.activeWeapon === 'marksman' ? 0.42 : 0.68) : 1.0;
    const sens = 0.0021 * this.sensitivity * adsScale;
    this.yaw -= mx * sens;
    this.pitch = Math.max(-1.44, Math.min(1.44, this.pitch - my * sens));
    this.swayX = Math.max(-0.042, Math.min(0.042, this.swayX - mx * 0.00018));
    this.swayY = Math.max(-0.032, Math.min(0.032, this.swayY + my * 0.00018));
  }

  private handleWheel(e: WheelEvent) {
    if (!this.pointerLocked || this.mode !== 'playing' || !this.alive || this.downed) return;
    const idx = this.loadout.indexOf(this.activeWeapon);
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = this.loadout[(Math.max(0, idx) + dir + this.loadout.length) % this.loadout.length];
    this.switchWeapon(next);
  }

  private toggleWeaponInspect() {
    if (!this.alive || this.downed || this.reloading || this.ads || this.upgradeDraft.active) return;
    if (this.inspecting) {
      this.cancelWeaponInspect();
      audio.playInspectStage('settle');
      return;
    }
    this.inspecting = true;
    this.inspectTimer = 0;
    this.inspectSoundStage = 0;
    audio.playInspectStage('raise');
    this.emitHudSnapshot();
  }

  private cancelWeaponInspect() {
    if (!this.inspecting) return;
    this.inspecting = false;
    this.inspectTimer = 0;
    this.inspectSoundStage = 0;
  }

  private switchWeapon(next: WeaponId) {
    if (next === this.activeWeapon) return;
    this.cancelWeaponInspect();
    this.activeWeapon = next;
    this.reloading = false;
    this.ads = false;
    this.adsBlend = 0;
    this.weaponKickZ = 0;
    for (const wid of ALL_WEAPON_IDS) {
      const rig = this.viewmodels[wid];
      rig.root.visible = wid === next;
      if (wid === next) {
        rig.root.position.copy(rig.hipPos);
        rig.root.rotation.set(0, 0, 0);
      }
    }
    this.weaponKickPitch = -0.13;
    this.weaponEquipDip = 0.11;
    audio.playWeaponEquip(next);
  }

  private tryDeployGuard() {
    if (this.turretCooldown > 0) return;
    const kind = this.selectedGuard;
    const spec = GUARD_SPECS[kind];
    const turretLv = this.upgrades.turret || 0;

    if (kind === 'sentry' && turretLv <= 0 && this.scrap < 60) {
      this.showBanner('NEED AUTO-SENTRY UPGRADE OR 60 SCRAP TO DEPLOY SENTRY!', 2.2);
      return;
    }
    if (kind !== 'sentry' && this.scrap < spec.scrapCost) {
      this.showBanner(`NEED ${spec.scrapCost} SCRAP FOR ${spec.name.toUpperCase()} (HAVE ${this.scrap})`, 2.0);
      return;
    }

    this.camera.getWorldDirection(_forward);
    _forward.y = 0;
    if (_forward.lengthSq() < 0.001) _forward.set(0, 0, -1);
    _forward.normalize();
    const tx = this.pos.x + _forward.x * 2.5;
    const tz = this.pos.z + _forward.z * 2.5;
    const ty = this.getFloorHeightAt(tx, tz, this.pos.y);
    this.sendWs({ type: 'deploy_turret', kind, x: tx, y: ty, z: tz, yaw: this.yaw });
    this.turretCooldown = 2.0;
    audio.playFortify();
    this.advanceBounty('m_guard', 1);
    this.showBanner(`${spec.name.toUpperCase()} DEPLOYED!`, 1.8);
  }

  private trySendTacticalPing() {
    this.camera.getWorldDirection(_dir);
    this.raycaster.set(this.camera.position, _dir);
    this.raycaster.far = 90;

    // Check if aiming at a Boss / Monster
    const monsterMeshes: THREE.Object3D[] = [];
    for (const m of this.remoteMonsters.values()) monsterMeshes.push(m.visual.bodyGroup);
    const mHits = this.raycaster.intersectObjects(monsterMeshes, true);
    if (mHits.length > 0) {
      const mId = mHits[0].object.userData?.monsterId as string | undefined;
      const entry = mId ? this.remoteMonsters.get(mId) : undefined;
      this.sendWs({
        type: 'ping_location',
        x: mHits[0].point.x,
        y: mHits[0].point.y,
        z: mHits[0].point.z,
        label: entry?.isBoss ? 'BOSS TARGET!' : 'HOSTILE PACK!',
      });
      return;
    }

    const envHits = this.raycaster.intersectObjects(this.raycastEnvMeshes, false);
    if (envHits.length > 0) {
      this.sendWs({
        type: 'ping_location',
        x: envHits[0].point.x,
        y: envHits[0].point.y,
        z: envHits[0].point.z,
        label: 'DEFEND HERE',
      });
    }
  }

  private startReload() {
    if (this.reloading || !this.alive) return;
    const spec = WEAPONS[this.activeWeapon];
    const st = this.ammo[this.activeWeapon];
    const maxMag = this.getEffectiveMagSize(this.activeWeapon);
    if (st.mag >= maxMag || st.reserve <= 0) return;

    this.cancelWeaponInspect();
    const drumLvl = this.upgrades.drum_mag || 0;
    const quickHandsLvl = this.upgrades.quick_hands || 0;
    const perkReloadMult = this.tacticalPerk === 'adrenaline' ? 0.82 : 1.0;
    const reloadMult = Math.max(0.32, (1 - drumLvl * 0.22 - quickHandsLvl * 0.28) * perkReloadMult);
    this.reloading = true;
    this.ads = false;
    this.reloadStageSoundPlayed = 0;
    this.reloadDuration =
      (spec.shellByShell ? spec.reloadTime : st.mag > 0 ? spec.tacticalReloadTime : spec.reloadTime) *
      reloadMult;
    this.reloadTimer = this.reloadDuration;
    audio.playReloadStep(spec.shellByShell ? 'shell' : 'mag_out', this.activeWeapon);
  }

  private throwGrenade() {
    if (this.grenades <= 0 || !this.alive) return;
    this.cancelWeaponInspect();
    this.grenades -= 1;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.22, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x3f5e3b, roughness: 0.7, metalness: 0.3 })
    );
    this.camera.getWorldDirection(_dir);
    const startPos = this.camera.position.clone().addScaledVector(_dir, 0.65);
    mesh.position.copy(startPos);
    this.scene.add(mesh);
    const throwVel = _dir.clone().multiplyScalar(15.5).add(new THREE.Vector3(0, 4.4, 0));
    this.activeGrenades.push({ mesh, pos: startPos, vel: throwVel, fuse: 1.55, bounces: 0 });
    audio.playGrenadeThrow();
  }

  private tryFire() {
    if (!this.alive || this.fireCooldown > 0 || this.upgradeDraft.active) return;
    this.cancelWeaponInspect();
    const spec = WEAPONS[this.activeWeapon];
    const st = this.ammo[this.activeWeapon];

    if (this.reloading) {
      if (spec.shellByShell && st.mag > 0) this.reloading = false;
      else return;
    }

    if (st.mag <= 0 && !this.overdriveActive) {
      audio.playDryFire();
      this.fireCooldown = 0.24;
      this.startReload();
      return;
    }

    const overclockLvl = this.upgrades.overclock || 0;
    const stabLvl = this.upgrades.stabilizer || 0;
    const pierceLvl = this.upgrades.pierce || 0;
    const injLvl = this.upgrades.adrenaline_injector || 0;
    const injRpmBoost = this.adrenalineInjectorTimer > 0 ? 1 + injLvl * 0.2 : 1.0;
    const rpmMult = (1 + overclockLvl * 0.15) * (this.overdriveActive ? 1.25 : 1.0) * injRpmBoost;
    const dmgMult =
      (1 + overclockLvl * 0.22) *
      (this.overdriveActive ? 1.35 : 1.0) *
      (this.activeWeapon === 'shotgun' || this.activeWeapon === 'sawedoff' ? this.shotgunDmgMult : 1.0);
    const critMult = 1 + pierceLvl * 0.35 + (this.permanentSkills.deadeye_optics || 0) * 0.1;
    const recoilMult = this.overdriveActive ? 0.12 : Math.max(0.25, 1 - stabLvl * 0.3);

    if (!this.overdriveActive) {
      st.mag -= 1;
    }
    this.fireCooldown = 60 / (spec.rpm * rpmMult);
    this.muzzleFlashTimer = 0.055;
    this.muzzleLightTimer = 0.065;
    this.muzzlePointLight.intensity = spec.pellets > 1 ? 6.5 : 4.2;
    this.muzzlePointLight.color.setHex(
      this.overdriveActive
        ? 0xfacc15
        : this.activeWeapon === 'plasma' || getActiveSynergies(this.upgrades).includes('tesla_rail')
        ? 0x38bdf8
        : 0xffb347
    );
    this.pumpAnimTimer = this.activeWeapon === 'shotgun' ? 0.35 : this.activeWeapon === 'marksman' ? 0.48 : 0.11;
    this.gunHeat = Math.min(1, this.gunHeat + 0.18);

    audio.playGunshot(this.activeWeapon, 1.0, this.getWeaponUpgradeTier());
    this.spawnShellCasing(this.activeWeapon);

    const rig = this.viewmodels[this.activeWeapon];
    rig.muzzle.getWorldPosition(_v3);
    this.spawnSmokePuffs(_v3, spec.pellets > 1 ? 3 : 1, 0xe8e0d4, spec.pellets > 1 ? 0.65 : 0.38);

    const adsMult = this.ads ? 0.52 : 1.0;
    const crouchMult = this.crouching ? 0.72 : 1.0;
    this.recoilPitch += spec.recoilPitch * adsMult * crouchMult * recoilMult;
    this.recoilYaw += (Math.random() - 0.5) * 2 * spec.recoilYaw * adsMult * recoilMult;
    this.weaponKickZ = Math.min(0.14, this.weaponKickZ + (spec.pellets > 1 ? 0.11 : 0.05));
    this.weaponKickPitch = Math.min(0.28, this.weaponKickPitch + (spec.pellets > 1 ? 0.18 : 0.065));
    this.cameraShake = Math.min(0.28, this.cameraShake + (spec.pellets > 1 ? 0.11 : 0.032));
    this.fovPulse = Math.max(this.fovPulse, spec.pellets > 1 ? 3.2 : 1.15);

    const monsterHitMeshes: THREE.Object3D[] = [];
    for (const m of this.remoteMonsters.values()) {
      monsterHitMeshes.push(m.visual.bodyGroup);
    }

    const hitsToReport: HitClaim[] = [];
    const baseSpread = this.computeCurrentSpread() * recoilMult;
    const pelletCount = spec.pellets > 1 ? spec.pellets + stabLvl * 2 : 1;
    let mainEndPoint: [number, number, number] = [0, 0, 0];

    const tier = this.getWeaponUpgradeTier();
    const hasTesla = getActiveSynergies(this.upgrades).includes('tesla_rail');
    const tracerCol = this.overdriveActive
      ? 0xfacc15
      : hasTesla
      ? 0x38bdf8
      : (this.upgrades.incendiary || 0) > 0
      ? 0xf97316
      : tier >= 4
      ? 0xfde047
      : spec.tracerColor;

    for (let p = 0; p < pelletCount; p++) {
      this.camera.getWorldDirection(_dir);
      const spreadX = (Math.random() - 0.5) * 2 * baseSpread;
      const spreadY = (Math.random() - 0.5) * 2 * baseSpread;
      _right.crossVectors(_dir, _up).normalize();
      _v1.crossVectors(_right, _dir).normalize();
      _dir.addScaledVector(_right, spreadX).addScaledVector(_v1, spreadY).normalize();

      this.raycaster.set(this.camera.position, _dir);
      this.raycaster.far = spec.range;

      const envHits = this.raycaster.intersectObjects(this.raycastEnvMeshes, false);
      const envHit = envHits[0];
      const envDist = envHit ? envHit.distance : spec.range;

      const mHits = this.raycaster.intersectObjects(monsterHitMeshes, true);
      const maxPierce = 1 + pierceLvl + (this.activeWeapon === 'marksman' || this.activeWeapon === 'plasma' ? 1 : 0);
      const hitMonsterIds = new Set<string>();
      let hitCount = 0;
      let hitEndDist = envDist;

      for (const mh of mHits) {
        if (mh.distance >= envDist) break;
        const mId = mh.object.userData?.monsterId as string | undefined;
        if (!mId || hitMonsterIds.has(mId)) continue;
        hitMonsterIds.add(mId);
        const zone = mh.object.userData?.hitZone as 'head' | 'body' | 'weakpoint' | undefined;
        const isWeakpoint = zone === 'weakpoint';
        const isHead = zone === 'head' || isWeakpoint;
        const falloff = Math.max(0.55, 1 - (mh.distance / spec.range) * 0.45);
        const dmg = Math.round(
          spec.damage * (isHead ? spec.headshotMult * critMult : 1.0) * dmgMult * falloff
        );
        hitsToReport.push({
          kind: 'monster',
          id: mId,
          headshot: isHead,
          weakpoint: isWeakpoint,
          damage: dmg,
          point: [mh.point.x, mh.point.y, mh.point.z],
        });
        hitEndDist = mh.distance;
        hitCount++;
        if (hitCount >= maxPierce) break;
      }

      if (hitCount === 0 && envHit) {
        const blockId = envHit.object.userData?.blockId as string | undefined;
        if (blockId) {
          hitsToReport.push({
            kind: 'block',
            id: blockId,
            damage: Math.round(spec.blockDamage * dmgMult),
            point: [envHit.point.x, envHit.point.y, envHit.point.z],
          });
        } else {
          this.spawnDebrisBurst(envHit.point, 3, 0xb8ad9c, 3.2, 0.5);
        }
        if (envHit.face) {
          _v2.copy(envHit.face.normal).transformDirection(envHit.object.matrixWorld).normalize();
          this.spawnBulletDecal(envHit.point, _v2);
          const sparkCol = this.activeWeapon === 'plasma' || hasTesla ? 0x38bdf8 : 0xffd166;
          this.spawnSparkBurst(envHit.point, _v2, spec.pellets > 1 ? 2 : 5, sparkCol, 7.6);
          if (this.activeWeapon === 'plasma' || p === 0) {
            this.spawnCombatLight(envHit.point, sparkCol, 3.2, 8.5, 0.1);
          }
        }
      }

      const endPoint = this.camera.position.clone().addScaledVector(_dir, hitEndDist);
      if (p === 0) mainEndPoint = [endPoint.x, endPoint.y, endPoint.z];

      if (p < 4 || pelletCount === 1) {
        this.spawnTracer(_v3, endPoint, tracerCol, spec.pellets > 1 ? 0.028 : 0.044, 0.095);
      }
    }

    this.dynamicSpread = Math.min(0.085, this.dynamicSpread + (spec.pellets > 1 ? 0.03 : 0.011) * recoilMult);

    this.sendWs({
      type: 'fire',
      weapon: this.activeWeapon,
      origin: [_v3.x, _v3.y, _v3.z],
      endPoint: mainEndPoint,
      hits: hitsToReport,
    });

    if (st.mag === 0 && st.reserve > 0 && !this.overdriveActive) {
      this.startReload();
    }
  }

  private computeCurrentSpread(): number {
    const spec = WEAPONS[this.activeWeapon];
    const base = THREE.MathUtils.lerp(spec.hipSpread, spec.adsSpread, this.adsBlend);
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const moveAdd = Math.min(1, speed / 7) * spec.moveSpreadBonus;
    const crouchMult = this.crouching ? spec.crouchSpreadMult : 1.0;
    const airAdd = this.onGround ? 0 : 0.026;
    return (base + moveAdd + airAdd + this.dynamicSpread) * crouchMult;
  }

  // --- COLLISION & PHYSICS ---
  private getFloorHeightAt(x: number, z: number, curY: number): number {
    let maxY = 0;
    for (const s of this.arena.solids) {
      if (Math.abs(x - s.x) <= s.w / 2 + 0.34 && Math.abs(z - s.z) <= s.d / 2 + 0.34) {
        const top = s.y + s.h / 2;
        if (top <= curY + 0.58 && top > maxY) {
          maxY = top;
        }
      }
    }
    return maxY;
  }

  private resolveHorizontalCollisions(nx: number, nz: number, radius = 0.44): [number, number] {
    let x = Math.max(-ARENA_HALF_SIZE + radius, Math.min(ARENA_HALF_SIZE - radius, nx));
    let z = Math.max(-ARENA_HALF_SIZE + radius, Math.min(ARENA_HALF_SIZE - radius, nz));
    const curY = this.pos.y;
    const headY = curY + (this.crouching || this.downed ? 1.15 : 1.75);

    const pushBox = (bx: number, by: number, bz: number, bw: number, bh: number, bd: number) => {
      const top = by + bh / 2;
      const bot = by - bh / 2;
      if (top <= curY + 0.52 || bot >= headY) return;
      const halfW = bw / 2 + radius;
      const halfD = bd / 2 + radius;
      const dx = x - bx;
      const dz = z - bz;
      if (Math.abs(dx) < halfW && Math.abs(dz) < halfD) {
        const penX = halfW - Math.abs(dx);
        const penZ = halfD - Math.abs(dz);
        if (penX < penZ) x += dx >= 0 ? penX : -penX;
        else z += dz >= 0 ? penZ : -penZ;
      }
    };

    for (const s of this.arena.solids) pushBox(s.x, s.y, s.z, s.w, s.h, s.d);
    for (const b of this.arena.destructibles) {
      const st = this.blockStates.get(b.id);
      if (!st || st.destroyed) continue;
      pushBox(b.x, b.y, b.z, b.w, b.h, b.d);
    }
    return [x, z];
  }

  // --- MAIN RENDER LOOP ---
  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const now = performance.now();
      const rawDt = (now - this.lastFrameMs) / 1000;
      this.lastFrameMs = now;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      if (rawDt > 0.001) {
        this.fpsSamples = this.fpsSamples * 0.9 + (1 / rawDt) * 0.1;
      }

      this.update(dt, now / 1000);
      this.renderer.render(this.scene, this.camera);
      this.blitKillcamPreview();

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) this.afterDraw(tick);
    else this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } catch {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private updateDynamicWaveAtmosphere(dt: number, elapsedSec: number) {
    const bDef = BIOMES[this.biome];
    _cFogTarget.set(bDef.fogColor);
    _cBgTarget.set(bDef.fogColor);
    _cSunTarget.setHex(
      this.biome === 'frozen'
        ? 0xdbeafe
        : this.biome === 'reactor'
        ? 0xe9d5ff
        : this.biome === 'magma'
        ? 0xfb923c
        : this.biome === 'jungle'
        ? 0xbbf7d0
        : this.biome === 'cyber'
        ? 0x67e8f9
        : 0xffd49e
    );
    _cHemiSkyTarget.setHex(
      this.biome === 'frozen'
        ? 0xbae6fd
        : this.biome === 'reactor'
        ? 0x9333ea
        : this.biome === 'magma'
        ? 0xea580c
        : this.biome === 'jungle'
        ? 0x22c55e
        : this.biome === 'cyber'
        ? 0x06b6d4
        : 0x7ca2d6
    );

    // Wave 3-4: Deeper twilight siege dusk; Wave 5+: Crimson Blood-Moon Storm!
    if (this.mode === 'playing' && this.wave >= 5) {
      _cFogTarget.lerp(_cTmp.setHex(0x3a121e), 0.78);
      _cBgTarget.lerp(_cTmp.setHex(0x280c16), 0.78);
      _cSunTarget.lerp(_cTmp.setHex(0xfb7185), 0.65);
      _cHemiSkyTarget.lerp(_cTmp.setHex(0x881337), 0.65);

      // Periodic Pixel Lightning Flashes during Blood-Moon waves!
      this.lightningTimer -= dt;
      if (this.lightningTimer <= 0) {
        this.lightningTimer = 9 + Math.random() * 7;
        this.lightningFlash = 1.0;
        audio.playThunder();
      }
    } else if (this.mode === 'playing' && this.wave >= 3) {
      _cFogTarget.lerp(_cTmp.setHex(0x523134), 0.45);
      _cBgTarget.lerp(_cTmp.setHex(0x472a2e), 0.45);
      _cSunTarget.lerp(_cTmp.setHex(0xf59e0b), 0.35);
    }

    // Dynamic Periodic Weather Atmosphere (Fog Distance, Tint, Lighting & Storm Lightning)
    const wSpec = WEATHER_SPECS[this.weather.kind] || WEATHER_SPECS.clear;
    const targetWeatherVis = this.mode === 'playing' && this.weather.kind !== 'clear' ? Math.max(0.25, this.weather.intensity) : 0;
    this.weatherVisualIntensity = THREE.MathUtils.damp(this.weatherVisualIntensity, targetWeatherVis, 1.35, dt);
    const wInt = this.weatherVisualIntensity;

    if (wInt > 0.02 && this.weather.kind !== 'clear') {
      _cFogTarget.lerp(_cTmp.set(wSpec.fogColor), wInt * 0.85);
      _cBgTarget.lerp(_cTmp.set(wSpec.fogColor), wInt * 0.82);

      // Periodic storm gusts & ion-storm / ash-storm lightning flashes
      this.weatherGustTimer -= dt;
      if (this.weatherGustTimer <= 0) {
        this.weatherGustTimer = 3.2 + Math.random() * 3.8;
        audio.playWeatherGust(this.weather.kind);
        if (this.weather.kind === 'ion_storm' || this.weather.kind === 'ash_storm') {
          if (Math.random() < 0.55) {
            this.lightningFlash = 0.85;
            audio.playThunder();
          }
        }
      }
    }

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
      const flashCol = this.weather.kind === 'ion_storm' ? 0xcffafe : 0xfef2f2;
      _cFogTarget.lerp(_cTmp.setHex(flashCol), this.lightningFlash * 0.75);
      _cSunTarget.lerp(_cTmp.setHex(0xffffff), this.lightningFlash * 0.9);
    }

    const rate = Math.min(1, dt * 1.4);
    if (this.scene.background instanceof THREE.Color) {
      this.scene.background.lerp(_cBgTarget, rate);
    }
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.lerp(_cFogTarget, rate);
      const targetNear = THREE.MathUtils.lerp(115, wSpec.fogNear, wInt);
      const targetFar = THREE.MathUtils.lerp(580, wSpec.fogFar, wInt);
      this.scene.fog.near = THREE.MathUtils.damp(this.scene.fog.near, targetNear, 1.6, dt);
      this.scene.fog.far = THREE.MathUtils.damp(this.scene.fog.far, targetFar, 1.6, dt);
    }
    this.sunLight.color.lerp(_cSunTarget, rate);
    const sunWeatherMult = THREE.MathUtils.lerp(1.0, wSpec.sunIntensityMult, wInt);
    this.sunLight.intensity = 1.85 * sunWeatherMult + this.lightningFlash * 2.2;
    this.hemiLight.color.lerp(_cHemiSkyTarget, rate);

    // Animate Breach Gate Monolith Crystals & 3s Sky-Beams
    for (const [gid, gb] of this.gateBeacons.entries()) {
      gb.crystal.rotation.y = elapsedSec * 1.8;
      const active = this.activeGates.includes(gid);
      gb.skyBeam.visible = active;
      if (active) {
        gb.crystal.scale.setScalar(1.15 + Math.sin(elapsedSec * 12) * 0.25);
        (gb.skyBeam.material as THREE.MeshBasicMaterial).opacity = 0.25 + Math.abs(Math.sin(elapsedSec * 9)) * 0.32;
      } else {
        gb.crystal.scale.setScalar(0.95);
      }
    }
  }

  private updateWeatherPrecipitation(dt: number, focusX: number, focusZ: number) {
    const wSpec = WEATHER_SPECS[this.weather.kind] || WEATHER_SPECS.clear;
    const wInt = this.weatherVisualIntensity;
    const wx = this.weather.windX || 0.7;
    const wz = this.weather.windZ || 0.4;

    if (this.weatherRainLines) {
      const showRain = wInt > 0.04 && wSpec.precipitation === 'rain';
      this.weatherRainLines.visible = showRain;
      if (showRain) {
        this.weatherRainLines.position.set(focusX, 0, focusZ);
        const mat = this.weatherRainLines.material as THREE.LineBasicMaterial;
        mat.color.set(wSpec.particleColor);
        mat.opacity = Math.min(0.75, wInt * 0.72);
        const posAttr = this.weatherRainLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        const fallSpeed = this.weather.kind === 'ion_storm' ? 32 : 25;
        const windSpeed = this.weather.kind === 'ion_storm' ? 14 : 7.5;
        const streakLenY = 1.35;
        const streakLenX = wx * 0.45;
        const streakLenZ = wz * 0.45;
        const count = posAttr.count / 2;
        for (let i = 0; i < count; i++) {
          const i0 = i * 2;
          let x = posAttr.getX(i0) + wx * windSpeed * dt;
          let y = posAttr.getY(i0) - fallSpeed * dt;
          let z = posAttr.getZ(i0) + wz * windSpeed * dt;
          if (y < 0.2) {
            y = 22 + Math.random() * 5;
            x = (Math.random() - 0.5) * 58;
            z = (Math.random() - 0.5) * 58;
          }
          if (x > 29) x -= 58;
          else if (x < -29) x += 58;
          if (z > 29) z -= 58;
          else if (z < -29) z += 58;
          posAttr.setXYZ(i0, x, y, z);
          posAttr.setXYZ(i0 + 1, x + streakLenX, y - streakLenY, z + streakLenZ);
        }
        posAttr.needsUpdate = true;
      }
    }

    if (this.weatherStormPoints) {
      const showStorm = wInt > 0.04 && wSpec.precipitation === 'storm';
      this.weatherStormPoints.visible = showStorm;
      if (showStorm) {
        this.weatherStormPoints.position.set(focusX, 0, focusZ);
        const mat = this.weatherStormPoints.material as THREE.PointsMaterial;
        mat.color.set(wSpec.particleColor);
        mat.size = this.weather.kind === 'sandstorm' ? 0.48 : this.weather.kind === 'blizzard' ? 0.34 : 0.3;
        mat.opacity = Math.min(0.84, wInt * 0.82);
        const posAttr = this.weatherStormPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const windSpeed = this.weather.kind === 'sandstorm' ? 24 : this.weather.kind === 'blizzard' ? 19 : 11;
        const fallSpeed = this.weather.kind === 'sandstorm' ? 1.8 : this.weather.kind === 'blizzard' ? 8.2 : 4.2;
        for (let i = 0; i < posAttr.count; i++) {
          let x = posAttr.getX(i) + wx * windSpeed * dt;
          let y = posAttr.getY(i) - fallSpeed * dt;
          let z = posAttr.getZ(i) + wz * windSpeed * dt;
          if (y < 0.2) y = 17.5 + Math.random() * 2;
          if (x > 31) x -= 62;
          else if (x < -31) x += 62;
          if (z > 31) z -= 62;
          else if (z < -31) z += 62;
          posAttr.setXYZ(i, x, y, z);
        }
        posAttr.needsUpdate = true;
      }
    }
  }

  private checkWeatherSheltered(): boolean {
    for (const s of this.arena.solids) {
      const bottom = s.y - s.h / 2;
      if (bottom < this.pos.y + 1.5 || bottom > this.pos.y + 18) continue;
      if (
        this.pos.x >= s.x - s.w / 2 - 0.35 &&
        this.pos.x <= s.x + s.w / 2 + 0.35 &&
        this.pos.z >= s.z - s.d / 2 - 0.35 &&
        this.pos.z <= s.z + s.d / 2 + 0.35
      ) {
        return true;
      }
    }
    return false;
  }

  private update(dt: number, elapsedSec: number) {
    // Completely freeze local + visual simulation when match is paused in solo / all-paused mode
    if (this.mode === 'paused' && (this.serverPaused || this.onlineCount <= 1)) {
      this.hudEmitAccum += dt;
      if (this.hudEmitAccum >= 0.12) {
        this.hudEmitAccum = 0;
        this.emitHudSnapshot();
      }
      return;
    }

    this.updateDynamicWaveAtmosphere(dt, elapsedSec);

    // Quantize sun shadow box around player (2m texel snap prevents shimmer across 240x240m open world)
    const focusX = this.mode === 'title' ? 0 : Math.round(this.pos.x / 2) * 2;
    const focusZ = this.mode === 'title' ? 0 : Math.round(this.pos.z / 2) * 2;
    this.sunLight.target.position.set(focusX, 0, focusZ);
    this.sunLight.position.set(focusX + 44, 62, focusZ + 30);
    this.updateWeatherPrecipitation(dt, focusX, focusZ);

    if (this.dustMotes) {
      this.dustMotes.position.x = focusX;
      this.dustMotes.position.z = focusZ;
      this.dustMotes.rotation.y = elapsedSec * 0.018;
      this.dustMotes.position.y = Math.sin(elapsedSec * 0.7) * 0.42;
      const posAttr = this.dustMotes.geometry.getAttribute('position') as THREE.BufferAttribute;
      const driftY =
        this.biome === 'frozen' || this.biome === 'cyber'
          ? -1.15
          : this.biome === 'magma'
          ? 1.15
          : this.biome === 'reactor'
          ? 0.72
          : this.biome === 'jungle'
          ? 0.25
          : 0.34;
      for (let i = 0; i < posAttr.count; i++) {
        let ny = posAttr.getY(i) + driftY * dt;
        if (ny > 17.0) ny = 0.5;
        else if (ny < 0.4) ny = 16.8;
        posAttr.setY(i, ny);
      }
      posAttr.needsUpdate = true;
    }

    // Update Supply Drop Beacon visual
    this.beaconGroup.visible = this.supplyBeacon.active;
    if (this.supplyBeacon.active) {
      this.beaconGroup.position.set(this.supplyBeacon.x, 0, this.supplyBeacon.z);
      this.beaconCrateMesh.rotation.y = elapsedSec * 1.4;
      this.beaconCrateMesh.position.y = 0.85 + Math.sin(elapsedSec * 3.5) * 0.16;
      const prog = Math.max(0.02, Math.min(1, this.supplyBeacon.progress));
      this.beaconRingMesh.scale.setScalar(prog);
    }

    if (this.mode === 'title') {
      this.titleOrbitAngle += dt * 0.11;
      const radius = 44;
      this.camera.position.set(
        Math.cos(this.titleOrbitAngle) * radius,
        16.5 + Math.sin(this.titleOrbitAngle * 1.3) * 2.6,
        Math.sin(this.titleOrbitAngle) * radius
      );
      this.camera.lookAt(0, 2.4, 0);
      for (const wid of ALL_WEAPON_IDS) this.viewmodels[wid].root.visible = false;
      return;
    }

    if (this.mode === 'matchend' && this.killcamActive) {
      for (const wid of ALL_WEAPON_IDS) this.viewmodels[wid].root.visible = false;
      this.updateKillcamPlayback(dt, elapsedSec);
      this.updateParticles(dt);
      return;
    }

    const marksmanScoped = this.ads && this.activeWeapon === 'marksman' && this.adsBlend > 0.55;
    for (const wid of ALL_WEAPON_IDS) {
      const isActive = wid === this.activeWeapon && this.alive && !marksmanScoped;
      this.viewmodels[wid].root.visible = isActive;
    }

    if (this.mode === 'playing') {
      this.updatePlayerMovement(dt);
      this.updateWeaponAndCombat(dt);
      this.updateInteractables(dt);
      this.recordKillcamSample(dt);
    }

    this.updateRemotePlayers(dt);
    this.updateRemoteMonsters(dt, elapsedSec);
    this.updateRemoteTurrets(dt, elapsedSec);
    this.updatePickups(dt, elapsedSec);
    this.updateScrapVisuals(dt, elapsedSec);
    this.updateHazards(dt, elapsedSec);
    this.updatePings(dt);
    this.updateGrenades(dt);
    this.updateParticles(dt);

    if (this.hitmarkerAlpha > 0) this.hitmarkerAlpha = Math.max(0, this.hitmarkerAlpha - dt * 4.5);
    if (this.damageAlpha > 0) this.damageAlpha = Math.max(0, this.damageAlpha - dt * 2.1);
    if (this.bloodVisorAlpha > 0) this.bloodVisorAlpha = Math.max(0, this.bloodVisorAlpha - dt * 0.34);
    if (this.killFlashAlpha > 0) this.killFlashAlpha = Math.max(0, this.killFlashAlpha - dt * 3.2);
    if (this.pickupFlashAlpha > 0) this.pickupFlashAlpha = Math.max(0, this.pickupFlashAlpha - dt * 2.4);
    if (this.comboAlpha > 0) this.comboAlpha = Math.max(0, this.comboAlpha - dt * 0.9);
    if (this.fovPulse > 0) this.fovPulse = Math.max(0, this.fovPulse - dt * 16);
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = '';
    }
    if (this.turretCooldown > 0) this.turretCooldown = Math.max(0, this.turretCooldown - dt);
    if (this.jumpPadCooldown > 0) this.jumpPadCooldown = Math.max(0, this.jumpPadCooldown - dt);
    if (this.scrapComboTimer > 0) {
      this.scrapComboTimer -= dt;
      if (this.scrapComboTimer <= 0) this.scrapCombo = 0;
    }
    if (this.overdriveActive && this.overdriveTimeLeft > 0) {
      this.overdriveTimeLeft = Math.max(0, this.overdriveTimeLeft - dt);
    }
    if (!this.alive && !this.downed && this.respawnEta > 0) {
      this.respawnEta = Math.max(0, this.respawnEta - dt);
    }

    this.stateSendAccum += dt;
    if (this.connected && this.mode === 'playing' && this.stateSendAccum >= 1 / 30) {
      this.stateSendAccum = 0;
      this.sendWs({
        type: 'state',
        x: this.pos.x,
        y: this.pos.y,
        z: this.pos.z,
        yaw: this.yaw,
        pitch: this.pitch,
        crouch: this.crouching || this.downed,
        weapon: this.activeWeapon,
      });
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHudSnapshot();
    }
  }

  private updateInteractables(dt: number) {
    this.interactPrompt = '';
    this.interactTargetBlockId = null;
    this.interactReviveTargetId = null;
    if (!this.alive || this.downed) return;

    // 1. Check nearby downed teammate for Co-Op Revive!
    for (const rp of this.remotePlayers.values()) {
      if (!rp.downed) continue;
      if (rp.curPos.distanceTo(this.pos) <= 3.8) {
        this.interactReviveTargetId = rp.id;
        this.interactPrompt = `[HOLD E] REVIVE ${rp.callsign}`;
        if (this.keys.has('KeyE') || this.touchInteractHeld) {
          this.reviveSendTimer -= dt;
          if (this.reviveSendTimer <= 0) {
            this.reviveSendTimer = 0.14;
            this.sendWs({ type: 'revive_ally', targetId: rp.id });
          }
        }
        return;
      }
    }

    // 2. Check cover block under crosshair or nearby destroyed footprint for Fortify / Rebuild [E]!
    this.camera.getWorldDirection(_dir);
    let bestId: string | null = null;
    let bestScore = 999;

    for (const b of this.arena.destructibles) {
      if (b.material === 'barrel') continue;
      const st = this.blockStates.get(b.id);
      if (!st) continue;
      const curMat = st.material || b.material;
      const curMax = st.maxHp || b.maxHp;
      if (!st.destroyed && st.hp >= curMax && curMat === 'reinforced_steel') continue;

      const dist = Math.hypot(b.x - this.pos.x, b.z - this.pos.z);
      if (dist > 6.5) continue;

      _v1.set(b.x - this.camera.position.x, b.y - this.camera.position.y, b.z - this.camera.position.z).normalize();
      const dot = _v1.dot(_dir);
      if (dot > 0.84) {
        const score = dist * (1.2 - dot);
        if (score < bestScore) {
          bestScore = score;
          bestId = b.id;
        }
      }
    }

    if (bestId) {
      const st = this.blockStates.get(bestId)!;
      const def = this.blockDefs.get(bestId)!;
      const curMat = st.material || def.material;
      const curMax = st.maxHp || def.maxHp;
      this.interactTargetBlockId = bestId;
      if (st.destroyed) {
        this.interactPrompt = `[E] REBUILD COVER (25 SCRAP)`;
      } else if (st.hp < curMax) {
        this.interactPrompt = `[E] REPAIR COVER (20 SCRAP)`;
      } else {
        const nextName = curMat === 'wood' ? 'BRICK' : 'REINFORCED STEEL';
        this.interactPrompt = `[E] FORTIFY TO ${nextName} (40 SCRAP)`;
      }
    }
  }

  private updatePlayerMovement(dt: number) {
    if (!this.alive) return;

    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.adrenalineSurgeTimer = Math.max(0, this.adrenalineSurgeTimer - dt);
    this.adrenalineInjectorTimer = Math.max(0, this.adrenalineInjectorTimer - dt);
    if (this.storyComm && this.storyCommTimer > 0) {
      this.storyCommTimer = Math.max(0, this.storyCommTimer - dt);
      this.storyComm.alpha = Math.min(1, this.storyCommTimer / 0.8);
      if (this.storyCommTimer <= 0) this.storyComm = null;
    }
    const wantsCrouch = this.keys.has('KeyC') || this.keys.has('ControlLeft') || this.touchCrouch;
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0 || !this.onGround) this.sliding = false;
    }

    this.crouching = this.downed || wantsCrouch || this.sliding;
    const keyFwd = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const keyStrafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const forwardInput = Math.max(-1, Math.min(1, keyFwd + this.touchMoveY));
    const strafeInput = Math.max(-1, Math.min(1, keyStrafe + this.touchMoveX));
    this.sprinting =
      !this.downed &&
      (this.keys.has('ShiftLeft') || this.touchSprint) &&
      forwardInput > 0.25 &&
      !this.crouching &&
      !this.ads &&
      !this.reloading;

    const exoLv = this.upgrades.exo_boots || 0;
    const skillBootsLv = this.permanentSkills.combat_boots || 0;
    const quickHandsLv = this.upgrades.quick_hands || 0;
    const injLv = this.upgrades.adrenaline_injector || 0;
    const surgeBoost =
      (this.adrenalineSurgeTimer > 0 ? 1.14 : 1.0) *
      (this.adrenalineInjectorTimer > 0 ? 1 + injLv * 0.16 : 1.0);
    const wSpec = WEATHER_SPECS[this.weather.kind] || WEATHER_SPECS.clear;
    const weatherSpeedBase = THREE.MathUtils.lerp(1.0, wSpec.speedMult, this.weatherVisualIntensity);
    const weatherFrictionMult = THREE.MathUtils.lerp(1.0, wSpec.frictionMult, this.weatherVisualIntensity);
    this.weatherSheltered = this.weather.kind === 'acid_rain' ? this.checkWeatherSheltered() : false;

    const speedMult =
      (1 + exoLv * 0.14 + skillBootsLv * 0.06) *
      (this.overdriveActive ? 1.12 : 1.0) *
      surgeBoost *
      weatherSpeedBase;
    const sprintBase = this.tacticalPerk === 'adrenaline' ? 8.3 * 1.22 : 8.3;
    const adsBase = 4.4 * (1 + quickHandsLv * 0.22);
    let maxSpeed = this.downed
      ? 2.2
      : (this.crouching ? 3.5 : this.ads ? adsBase : this.sprinting ? sprintBase : 6.1) * speedMult;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const analogScale = Math.min(1, Math.hypot(forwardInput, strafeInput));
    _v1.set(0, 0, 0).addScaledVector(_forward, forwardInput).addScaledVector(_right, strafeInput);
    if (_v1.lengthSq() > 0.001) {
      _v1.normalize().multiplyScalar(analogScale);
      // Directional headwind drag / tailwind push during Sandstorms & Blizzards
      if (
        this.weatherVisualIntensity > 0.15 &&
        (this.weather.kind === 'sandstorm' || this.weather.kind === 'blizzard')
      ) {
        const windDot = _v1.x * this.weather.windX + _v1.z * this.weather.windZ;
        maxSpeed *= 1 + windDot * 0.065 * this.weatherVisualIntensity;
      }
    }

    const localGravMult = this.getLocalGravityMultAt(this.pos.x, this.pos.z);
    const inLowG = localGravMult < 0.65;
    const biomeFriction = BIOMES[this.biome].frictionMult * weatherFrictionMult;
    if (this.sliding) {
      const slideSpd = THREE.MathUtils.lerp(5.2, 11.8 * speedMult, Math.max(0, this.slideTimer / 0.56));
      this.vel.x = this.slideDir.x * slideSpd;
      this.vel.z = this.slideDir.z * slideSpd;
    } else {
      const accel = (this.onGround ? 14 : inLowG ? 7.6 : 4.2) * biomeFriction;
      const damp = 1 - Math.exp(-accel * dt);
      this.vel.x = THREE.MathUtils.lerp(this.vel.x, _v1.x * maxSpeed, damp);
      this.vel.z = THREE.MathUtils.lerp(this.vel.z, _v1.z * maxSpeed, damp);
    }

    const gravity = 20.5 * localGravMult;
    this.vel.y -= gravity * dt;

    const nextX = this.pos.x + this.vel.x * dt;
    const nextZ = this.pos.z + this.vel.z * dt;
    const [rx, rz] = this.resolveHorizontalCollisions(nextX, nextZ, 0.44);
    if (Math.abs(rx - nextX) > 0.001) this.vel.x = 0;
    if (Math.abs(rz - nextZ) > 0.001) this.vel.z = 0;
    this.pos.x = rx;
    this.pos.z = rz;

    const wasGrounded = this.onGround;
    this.pos.y += this.vel.y * dt;
    const floorY = this.getFloorHeightAt(this.pos.x, this.pos.z, this.pos.y);
    if (this.pos.y <= floorY) {
      if (!wasGrounded && this.vel.y < -4.2) {
        this.landingDip = Math.min(0.24, Math.abs(this.vel.y) * 0.016);
        if (this.vel.y < -6.5) audio.playLand();
      }
      this.pos.y = floorY;
      this.vel.y = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }

    // Reactor Launch Jump Pads!
    if (this.arena.jumpPads.length > 0 && this.jumpPadCooldown <= 0 && !this.downed) {
      for (const jp of this.arena.jumpPads) {
        if (Math.hypot(this.pos.x - jp.x, this.pos.z - jp.z) <= jp.radius && this.pos.y <= jp.y + 0.65) {
          this.vel.y = jp.boostY;
          this.vel.x += jp.boostX;
          this.vel.z += jp.boostZ;
          this.onGround = false;
          this.jumpPadCooldown = 0.65;
          this.fovPulse = 6.5;
          audio.playJumpPad();
          this.spawnShockwave(_v1.set(jp.x, jp.y + 0.14, jp.z), 3.6, 0x38bdf8);
          this.spawnSparkBurst(_v1, _up, 12, 0x38bdf8, 8.5);
          break;
        }
      }
    }

    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && horizSpeed > 1.2 && !this.sliding && !this.downed) {
      this.stepTimer -= dt * (this.sprinting ? 1.45 : 1.0);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.42;
        audio.playFootstep(this.sprinting, this.biome);
      }
      this.viewBobPhase += dt * (this.sprinting ? 12.2 : 8.6);
    } else {
      this.stepTimer = 0.14;
    }

    const targetRoll = this.sliding ? this.cameraRoll : -strafeInput * 0.024;
    this.cameraRoll = THREE.MathUtils.damp(this.cameraRoll, targetRoll, 12, dt);
    this.landingDip = THREE.MathUtils.damp(this.landingDip, 0, 14, dt);

    const eyeOffset = this.downed ? 0.62 : this.sliding ? 0.88 : this.crouching ? 1.12 : 1.62;
    const bobY = this.onGround && horizSpeed > 1 && !this.sliding && !this.downed
      ? Math.sin(this.viewBobPhase) * (this.ads ? 0.011 : 0.038)
      : 0;
    const targetEyeY = this.pos.y + eyeOffset + bobY - this.landingDip;
    this.visualEyeY = THREE.MathUtils.damp(this.visualEyeY, targetEyeY, 20, dt);

    // Smooth harmonic camera trauma shake (no harsh frame-to-frame random snapping)
    this.shakePhase += dt * 48;
    const shakeAmp = this.cameraShake * this.cameraShake * 0.24;
    const shakeX = Math.sin(this.shakePhase * 1.13) * shakeAmp;
    const shakeY = Math.cos(this.shakePhase * 1.47) * shakeAmp;
    const shakeRoll = Math.sin(this.shakePhase * 0.91) * shakeAmp * 0.45;
    this.cameraShake = THREE.MathUtils.damp(this.cameraShake, 0, 7.5, dt);
    if (this.cameraShake < 0.002) this.cameraShake = 0;

    this.camera.position.set(this.pos.x + shakeX, this.visualEyeY + shakeY, this.pos.z);
    this.camera.rotation.y = this.yaw + this.recoilYaw;
    this.camera.rotation.x = Math.max(-1.46, Math.min(1.46, this.pitch + this.recoilPitch));
    this.camera.rotation.z = this.cameraRoll + shakeRoll;
  }

  private updateWeaponAndCombat(dt: number) {
    const spec = WEAPONS[this.activeWeapon];
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.dynamicSpread = Math.max(0, this.dynamicSpread - dt * 0.075);
    this.gunHeat = Math.max(0, this.gunHeat - dt * 0.45);

    this.recoilPitch = THREE.MathUtils.damp(this.recoilPitch, 0, spec.recoilRecovery, dt);
    this.recoilYaw = THREE.MathUtils.damp(this.recoilYaw, 0, spec.recoilRecovery, dt);

    if (
      this.mouseDown &&
      (spec.auto || this.overdriveActive) &&
      (this.pointerLocked || this.touchControlsActive) &&
      this.alive &&
      !this.upgradeDraft.active
    ) {
      this.tryFire();
    }

    if (this.reloading && this.alive) {
      this.reloadTimer -= dt;
      const prog = 1 - Math.max(0, this.reloadTimer / Math.max(0.01, this.reloadDuration));
      if (!spec.shellByShell && prog > 0.52 && this.reloadStageSoundPlayed < 1) {
        this.reloadStageSoundPlayed = 1;
        audio.playReloadStep('mag_in', this.activeWeapon);
      }
      if (!spec.shellByShell && prog > 0.84 && this.reloadStageSoundPlayed < 2) {
        this.reloadStageSoundPlayed = 2;
        audio.playReloadStep('bolt', this.activeWeapon);
      }
      if (this.reloadTimer <= 0) {
        const st = this.ammo[this.activeWeapon];
        const maxMag = this.getEffectiveMagSize(this.activeWeapon);
        if (spec.shellByShell) {
          if (st.mag < maxMag && st.reserve > 0) {
            st.mag += 1;
            st.reserve -= 1;
            if (st.mag < maxMag && st.reserve > 0) {
              this.reloadTimer = this.reloadDuration;
              audio.playReloadStep('shell', this.activeWeapon);
            } else {
              this.reloading = false;
              audio.playReloadStep('bolt', this.activeWeapon);
            }
          } else {
            this.reloading = false;
          }
        } else {
          const need = maxMag - st.mag;
          const load = Math.min(need, st.reserve);
          st.mag += load;
          st.reserve -= load;
          this.reloading = false;
        }
      }
    }

    this.adsBlend = THREE.MathUtils.damp(this.adsBlend, this.ads && !this.reloading && !this.downed ? 1 : 0, 14, dt);
    const baseFov = this.sprinting ? 82 : this.sliding ? 84 : 76;
    const targetFov = THREE.MathUtils.lerp(baseFov, spec.adsFov, this.adsBlend) + this.fovPulse;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 13, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.04) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    const rig = this.viewmodels[this.activeWeapon];
    this.weaponKickZ = THREE.MathUtils.damp(this.weaponKickZ, 0, 17, dt);
    this.weaponKickPitch = THREE.MathUtils.damp(this.weaponKickPitch, 0, this.ads ? 34 : 15, dt);
    this.weaponEquipDip = THREE.MathUtils.damp(this.weaponEquipDip, 0, this.ads ? 36 : 14, dt);
    this.swayX = THREE.MathUtils.damp(this.swayX, 0, 11, dt);
    this.swayY = THREE.MathUtils.damp(this.swayY, 0, 11, dt);

    // Hot weapon barrel smoke wisps after sustained rapid fire!
    if (this.gunHeat > 0.58 && this.alive) {
      this.barrelSmokeAccum += dt;
      if (this.barrelSmokeAccum >= 0.16) {
        this.barrelSmokeAccum = 0;
        rig.muzzle.getWorldPosition(_v3);
        this.spawnSmokePuffs(_v3, 1, 0xd4cfc7, 0.28);
      }
    }

    if (this.inspecting && (!this.alive || this.downed || this.reloading || this.ads || this.upgradeDraft.active)) {
      this.cancelWeaponInspect();
    }

    let inspectProg = 0;
    if (this.inspecting) {
      this.inspectTimer += dt;
      inspectProg = Math.min(1, this.inspectTimer / this.inspectDuration);
      if (inspectProg >= 0.32 && this.inspectSoundStage < 1) {
        this.inspectSoundStage = 1;
        audio.playInspectStage('flip');
      } else if (inspectProg >= 0.48 && this.inspectSoundStage < 2) {
        this.inspectSoundStage = 2;
        audio.playInspectStage(this.activeWeapon === 'minigun' ? 'spin' : 'bolt');
      } else if (inspectProg >= 0.85 && this.inspectSoundStage < 3) {
        this.inspectSoundStage = 3;
        audio.playInspectStage('settle');
      }
      if (this.inspectTimer >= this.inspectDuration) {
        this.cancelWeaponInspect();
        inspectProg = 0;
      }
    }

    this.inspectBlend = THREE.MathUtils.damp(
      this.inspectBlend,
      this.inspecting ? 1 : 0,
      this.inspecting ? 14 : 22,
      dt
    );
    this.inspectPointLight.intensity = this.inspectBlend * 1.45;

    // Choreographed multi-angle 3D inspect pose:
    // Stage 1 (0.00-0.28): Raise & tilt left flank (skin + MK.2 sight + MK.4 rails)
    // Stage 2 (0.28-0.58): Roll across to right flank & underside (bolt/pump check + MK.3 drum/mag)
    // Stage 3 (0.58-0.84): Top-rail & sights hero angle (muzzle + optics + emissive coils)
    // Stage 4 (0.84-1.00): Return smoothly to combat-ready hip stance
    let inspPosX = 0;
    let inspPosY = 0;
    let inspPosZ = 0;
    let inspRotX = 0;
    let inspRotY = 0;
    let inspRotZ = 0;
    let inspBoltPull = 0;
    let inspMagTap = 0;

    if (this.inspectBlend > 0.002) {
      const smooth = (x: number) => {
        const c = Math.max(0, Math.min(1, x));
        return c * c * (3 - 2 * c);
      };
      const p = inspectProg;
      // Keyframe tuples: [t, dx, dy, dz, rx, ry, rz]
      const kfs: [number, number, number, number, number, number, number][] = [
        [0.0, 0, 0, 0, 0, 0, 0],
        [0.16, -0.20, 0.125, 0.095, 0.18, 0.98, -0.34],
        [0.30, -0.19, 0.132, 0.105, 0.22, 0.86, -0.28],
        [0.46, -0.17, 0.148, 0.12, 0.34, -0.82, 0.56],
        [0.62, -0.16, 0.142, 0.115, 0.28, -0.72, 0.48],
        [0.78, -0.13, 0.105, 0.075, -0.26, 0.44, -0.16],
        [0.88, -0.06, 0.045, 0.03, -0.08, 0.16, -0.06],
        [1.0, 0, 0, 0, 0, 0, 0],
      ];
      let seg = 0;
      for (let i = 0; i < kfs.length - 1; i++) {
        if (p >= kfs[i][0] && p <= kfs[i + 1][0]) {
          seg = i;
          break;
        }
      }
      const a = kfs[seg];
      const b = kfs[seg + 1];
      const f = smooth((p - a[0]) / Math.max(0.0001, b[0] - a[0]));
      const floatBreath = Math.sin(p * Math.PI * 5.0) * 0.006;

      inspPosX = THREE.MathUtils.lerp(a[1], b[1], f) * this.inspectBlend;
      inspPosY = (THREE.MathUtils.lerp(a[2], b[2], f) + floatBreath) * this.inspectBlend;
      inspPosZ = THREE.MathUtils.lerp(a[3], b[3], f) * this.inspectBlend;
      inspRotX = THREE.MathUtils.lerp(a[4], b[4], f) * this.inspectBlend;
      inspRotY = THREE.MathUtils.lerp(a[5], b[5], f) * this.inspectBlend;
      inspRotZ = THREE.MathUtils.lerp(a[6], b[6], f) * this.inspectBlend;

      // Live bolt / slide chamber check pulse during right-flank inspect (p in [0.47, 0.61])
      if (p > 0.47 && p < 0.61) {
        const bp = (p - 0.47) / 0.14;
        inspBoltPull = Math.sin(bp * Math.PI) * 0.055 * this.inspectBlend;
      }
      // Subtle magazine seating check during underside glance (p in [0.35, 0.45])
      if (p > 0.35 && p < 0.45) {
        const mp = (p - 0.35) / 0.1;
        inspMagTap = Math.sin(mp * Math.PI) * 0.014 * this.inspectBlend;
      }
    }

    const bobAmp = (this.ads ? 0.0022 : 0.01) * (1 - this.inspectBlend * 0.55);
    const horizSpeed = Math.hypot(this.vel.x, this.vel.z);
    const movingFactor = this.onGround ? Math.min(1, horizSpeed / 6) : 0;
    const bx = Math.cos(this.viewBobPhase * 0.5) * bobAmp * movingFactor;
    const by = Math.abs(Math.sin(this.viewBobPhase * 0.5)) * bobAmp * movingFactor;
    const reloadDip = this.reloading ? Math.sin((1 - this.reloadTimer / Math.max(0.01, this.reloadDuration)) * Math.PI) * 0.14 : 0;

    const equipScale = 1 - this.adsBlend * 0.9;
    rig.root.position.lerpVectors(rig.hipPos, rig.adsPos, this.adsBlend);
    rig.root.position.x += bx + this.swayX * (1 - this.adsBlend * 0.78) + inspPosX;
    rig.root.position.y +=
      -by - reloadDip - this.weaponEquipDip * equipScale - this.landingDip * 0.35 + this.swayY * (1 - this.adsBlend * 0.78) + inspPosY;
    rig.root.position.z += this.weaponKickZ + inspPosZ;
    rig.root.rotation.x = this.weaponKickPitch * (1 - this.adsBlend * 0.55) - reloadDip * 1.4 - this.weaponEquipDip * 1.1 * equipScale + inspRotX;
    rig.root.rotation.y = this.swayX * (1.4 - this.adsBlend * 1.0) + inspRotY;
    const targetGunRoll = this.inspecting
      ? inspRotZ
      : this.sliding
      ? -0.18
      : this.sprinting && !this.ads
      ? -0.09
      : 0;
    rig.root.rotation.z = this.inspectBlend > 0.05
      ? THREE.MathUtils.damp(rig.root.rotation.z, targetGunRoll, 16, dt)
      : THREE.MathUtils.damp(rig.root.rotation.z, targetGunRoll, 12, dt);

    // Spin Vulcan Minigun 6-barrel cluster (also does a live inspect test spin!)
    if (rig.rotaryBarrels) {
      const inspectSpin = this.inspecting && inspectProg > 0.44 && inspectProg < 0.72 ? 12.5 : 0;
      const spinSpeed = this.mouseDown && this.alive ? 24 : Math.max(this.gunHeat * 10, inspectSpin);
      rig.rotaryBarrels.rotation.z += dt * spinSpeed;
    }

    if (rig.movingPart && this.pumpAnimTimer > 0) {
      this.pumpAnimTimer = Math.max(0, this.pumpAnimTimer - dt);
      const pulse = Math.sin((this.pumpAnimTimer / 0.35) * Math.PI);
      rig.movingPart.position.z = pulse * 0.07;
    } else if (rig.movingPart) {
      rig.movingPart.position.z = THREE.MathUtils.damp(rig.movingPart.position.z, inspBoltPull, 18, dt);
    }

    if (rig.magazine) {
      rig.magazine.position.y = THREE.MathUtils.damp(rig.magazine.position.y, -inspMagTap, 20, dt);
    }

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      rig.muzzleFlash.visible = true;
      rig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
      const sc = 0.85 + Math.random() * 0.55;
      rig.muzzleFlash.scale.setScalar(sc);
    } else {
      rig.muzzleFlash.visible = false;
    }

    if (this.muzzleLightTimer > 0) {
      this.muzzleLightTimer -= dt;
      this.muzzlePointLight.intensity = THREE.MathUtils.damp(this.muzzlePointLight.intensity, 0, 22, dt);
    } else {
      this.muzzlePointLight.intensity = 0;
    }
  }

  private updateRemotePlayers(dt: number) {
    const renderTime = performance.now() - INTERP_DELAY_MS;
    for (const rp of this.remotePlayers.values()) {
      const buf = rp.buf;
      let tx = rp.curPos.x;
      let ty = rp.curPos.y;
      let tz = rp.curPos.z;
      let tyaw = rp.curYaw;
      if (buf.length >= 2) {
        let i = buf.length - 2;
        while (i > 0 && buf[i].t > renderTime) i--;
        const a = buf[i];
        const b = buf[i + 1];
        const span = Math.max(1, b.t - a.t);
        const f = Math.max(0, Math.min(1, (renderTime - a.t) / span));
        tx = THREE.MathUtils.lerp(a.x, b.x, f);
        ty = THREE.MathUtils.lerp(a.y, b.y, f);
        tz = THREE.MathUtils.lerp(a.z, b.z, f);
        const diff = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
        tyaw = a.yaw + diff * f;
      } else if (buf.length === 1) {
        tx = buf[0].x;
        ty = buf[0].y;
        tz = buf[0].z;
        tyaw = buf[0].yaw;
      }

      const prevX = rp.curPos.x;
      const prevZ = rp.curPos.z;
      const distJump = Math.hypot(tx - prevX, tz - prevZ);
      if (distJump > 5.0) {
        rp.curPos.set(tx, ty, tz);
        rp.curYaw = tyaw;
      } else {
        rp.curPos.x = THREE.MathUtils.damp(rp.curPos.x, tx, 20, dt);
        rp.curPos.y = THREE.MathUtils.damp(rp.curPos.y, ty, 20, dt);
        rp.curPos.z = THREE.MathUtils.damp(rp.curPos.z, tz, 20, dt);
        const yDiff = Math.atan2(Math.sin(tyaw - rp.curYaw), Math.cos(tyaw - rp.curYaw));
        rp.curYaw += yDiff * (1 - Math.exp(-18 * dt));
      }
      rp.visual.root.position.copy(rp.curPos);
      rp.visual.bodyGroup.rotation.y = rp.curYaw + Math.PI;
      rp.visual.bodyGroup.position.y = THREE.MathUtils.damp(
        rp.visual.bodyGroup.position.y,
        rp.downed ? -0.75 : rp.crouch ? -0.32 : 0,
        14,
        dt
      );
      rp.visual.bodyGroup.rotation.x = THREE.MathUtils.damp(
        rp.visual.bodyGroup.rotation.x,
        rp.downed ? -0.65 : 0,
        14,
        dt
      );

      const moved = Math.hypot(rp.curPos.x - prevX, rp.curPos.z - prevZ);
      if (moved > 0.006 && !rp.downed) {
        rp.visual.walkPhase += dt * 11;
        rp.visual.leftLeg.rotation.x = Math.sin(rp.visual.walkPhase) * 0.55;
        rp.visual.rightLeg.rotation.x = -Math.sin(rp.visual.walkPhase) * 0.55;
      } else {
        rp.visual.leftLeg.rotation.x = THREE.MathUtils.damp(rp.visual.leftLeg.rotation.x, 0, 12, dt);
        rp.visual.rightLeg.rotation.x = THREE.MathUtils.damp(rp.visual.rightLeg.rotation.x, 0, 12, dt);
      }

      if (rp.visual.muzzleTimer > 0) {
        rp.visual.muzzleTimer -= dt;
        rp.visual.muzzleFlash.visible = true;
        rp.visual.muzzleFlash.rotation.z = Math.random() * Math.PI;
      } else {
        rp.visual.muzzleFlash.visible = false;
      }
    }
  }

  private updateRemoteMonsters(dt: number, elapsedSec: number) {
    const renderTime = performance.now() - INTERP_DELAY_MS;
    for (const rm of this.remoteMonsters.values()) {
      const buf = rm.buf;
      let tx = rm.curPos.x;
      let ty = rm.curPos.y;
      let tz = rm.curPos.z;
      let tyaw = rm.curYaw;
      if (buf.length >= 2) {
        let i = buf.length - 2;
        while (i > 0 && buf[i].t > renderTime) i--;
        const a = buf[i];
        const b = buf[i + 1];
        const span = Math.max(1, b.t - a.t);
        const f = Math.max(0, Math.min(1, (renderTime - a.t) / span));
        tx = THREE.MathUtils.lerp(a.x, b.x, f);
        ty = THREE.MathUtils.lerp(a.y, b.y, f);
        tz = THREE.MathUtils.lerp(a.z, b.z, f);
        const diff = Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw));
        tyaw = a.yaw + diff * f;
      } else if (buf.length === 1) {
        tx = buf[0].x;
        ty = buf[0].y;
        tz = buf[0].z;
        tyaw = buf[0].yaw;
      }

      const prevX = rm.curPos.x;
      const prevZ = rm.curPos.z;
      const distJump = Math.hypot(tx - prevX, tz - prevZ);
      if (distJump > 5.5) {
        rm.curPos.set(tx, ty, tz);
        rm.curYaw = tyaw;
      } else {
        rm.curPos.x = THREE.MathUtils.damp(rm.curPos.x, tx, 22, dt);
        rm.curPos.y = THREE.MathUtils.damp(rm.curPos.y, ty, 22, dt);
        rm.curPos.z = THREE.MathUtils.damp(rm.curPos.z, tz, 22, dt);
        const yDiff = Math.atan2(Math.sin(tyaw - rm.curYaw), Math.cos(tyaw - rm.curYaw));
        rm.curYaw += yDiff * (1 - Math.exp(-18 * dt));
      }
      rm.visual.root.position.copy(rm.curPos);
      rm.visual.bodyGroup.rotation.y = rm.curYaw + Math.PI;

      // Overdrive weakspot highlight!
      rm.visual.weakspotHighlight.visible = this.overdriveActive;
      if (this.overdriveActive) {
        rm.visual.weakspotHighlight.rotation.y = elapsedSec * 4.5;
      }

      // Spin Boss Crystal Weakpoints & Animate Slam Telegraph Ring
      for (const c of rm.visual.weakpointMeshes) {
        if (c.visible) c.rotation.y = elapsedSec * 2.4;
      }
      if (rm.visual.slamRingMesh) {
        rm.visual.slamRingMesh.visible = rm.slamCharging;
        if (rm.slamCharging) {
          const s = 1.2 + rm.slamChargeProgress * 7.6;
          rm.visual.slamRingMesh.scale.setScalar(s);
          (rm.visual.slamRingMesh.material as THREE.MeshBasicMaterial).opacity =
            0.4 + Math.abs(Math.sin(elapsedSec * 18)) * 0.5;
        }
      }

      const moved = Math.hypot(tx - prevX, tz - prevZ);
      const tSeed = rm.visual.twitchSeed;
      if (moved > 0.008) {
        rm.visual.walkPhase += dt * (rm.slowed ? 6.5 : 14.2);
        rm.visual.leftLeg.rotation.x = Math.sin(rm.visual.walkPhase) * 0.72;
        rm.visual.rightLeg.rotation.x = -Math.sin(rm.visual.walkPhase) * 0.72;
        rm.visual.bodyGroup.position.y = Math.abs(Math.sin(rm.visual.walkPhase)) * 0.1;
        rm.visual.bodyGroup.rotation.x = THREE.MathUtils.damp(
          rm.visual.bodyGroup.rotation.x,
          rm.attacking ? 0.24 : 0.11,
          12,
          dt
        );
      } else {
        rm.visual.leftLeg.rotation.x = THREE.MathUtils.damp(rm.visual.leftLeg.rotation.x, 0, 10, dt);
        rm.visual.rightLeg.rotation.x = THREE.MathUtils.damp(rm.visual.rightLeg.rotation.x, 0, 10, dt);
        rm.visual.bodyGroup.rotation.x = THREE.MathUtils.damp(rm.visual.bodyGroup.rotation.x, 0.04, 10, dt);
      }

      const targetArmSwing = rm.slamCharging ? -1.55 : rm.attacking ? -1.3 : Math.sin(rm.visual.walkPhase) * 0.42;
      rm.visual.leftArm.rotation.x = THREE.MathUtils.damp(rm.visual.leftArm.rotation.x, targetArmSwing, 16, dt);
      rm.visual.rightArm.rotation.x = THREE.MathUtils.damp(
        rm.visual.rightArm.rotation.x,
        rm.slamCharging ? -1.55 : rm.attacking ? -1.38 : -targetArmSwing,
        16,
        dt
      );

      // Uncanny Horror Head-Twitch, Unhinging Jaw, Flaring Mandibles, Writhing Tendrils & Organ Heartbeat
      const twitchCycle = (elapsedSec * 1.15 + tSeed) % 2.9;
      const twitchSpike =
        twitchCycle < 0.22 ? Math.sin(elapsedSec * 52 + tSeed * 7) * 0.34 : Math.sin(elapsedSec * 1.7 + tSeed) * 0.11;
      rm.visual.headMesh.rotation.z = twitchSpike + (rm.attacking ? Math.sin(elapsedSec * 36) * 0.16 : 0);
      rm.visual.headMesh.rotation.x = rm.slamCharging
        ? -0.28
        : rm.attacking
          ? -0.14
          : 0.08 + Math.sin(elapsedSec * 2.4 + tSeed) * 0.06;

      // Articulated Unhinging Jaw (snaps wide open during attacks/slams, chatters while hunting)
      const jawTarget = rm.slamCharging
        ? 0.92
        : rm.attacking
          ? 0.72 + Math.abs(Math.sin(elapsedSec * 24)) * 0.22
          : 0.14 + Math.max(0, Math.sin(elapsedSec * 7.5 + tSeed * 3)) * 0.24;
      rm.visual.jawGroup.rotation.x = THREE.MathUtils.damp(rm.visual.jawGroup.rotation.x, jawTarget, 18, dt);

      // Split Cheek Mandibles flaring outward menacingly
      const mandibleFlare = rm.slamCharging || rm.attacking
        ? 0.56 + Math.sin(elapsedSec * 28) * 0.12
        : 0.16 + Math.abs(Math.sin(elapsedSec * 5.2 + tSeed)) * 0.16;
      rm.visual.leftMandible.rotation.y = THREE.MathUtils.damp(rm.visual.leftMandible.rotation.y, -mandibleFlare, 16, dt);
      rm.visual.rightMandible.rotation.y = THREE.MathUtils.damp(rm.visual.rightMandible.rotation.y, mandibleFlare, 16, dt);

      // Writhing Eldritch Back Tendrils
      const tendrilSpeed = rm.attacking || rm.slamCharging ? 10.5 : 4.2;
      for (let ti = 0; ti < rm.visual.tendrils.length; ti++) {
        const tend = rm.visual.tendrils[ti];
        const phase = elapsedSec * tendrilSpeed + tSeed + ti * 1.7;
        tend.rotation.z = (ti % 2 === 0 ? 1 : -1) * (0.28 + Math.sin(phase) * 0.34);
        tend.rotation.x = -0.35 + Math.cos(phase * 0.85) * 0.32;
      }

      // Exposed Wet Crimson Organ Core erratic heartbeat pulse
      const beat = 1.0 + Math.pow(Math.max(0, Math.sin(elapsedSec * (rm.attacking ? 11 : 6.2) + tSeed)), 4) * 0.22;
      rm.visual.organCore.scale.set(beat, beat * 0.96, beat);

      // Tier 4+: Secondary lower rib-arms slashing furiously
      for (let si = 0; si < rm.visual.secondaryArms.length; si++) {
        const sArm = rm.visual.secondaryArms[si];
        const sTarget = rm.attacking
          ? -1.1 + Math.sin(elapsedSec * 22 + si * Math.PI) * 0.45
          : Math.sin(rm.visual.walkPhase + si * Math.PI) * 0.38;
        sArm.rotation.x = THREE.MathUtils.damp(sArm.rotation.x, sTarget, 16, dt);
      }

      // Tier 5+: Towering Skeletal Bat-Wings menacingly flaring & beating
      for (let wi = 0; wi < rm.visual.wings.length; wi++) {
        const wing = rm.visual.wings[wi];
        const side = wi === 0 ? -1 : 1;
        const flapFreq = rm.slamCharging ? 10 : rm.attacking ? 7.5 : 3.1;
        const flapAmp = rm.slamCharging || rm.attacking ? 0.36 : 0.2;
        wing.rotation.y = side * (0.28 + Math.sin(elapsedSec * flapFreq + tSeed) * flapAmp);
        wing.rotation.z = side * (Math.cos(elapsedSec * flapFreq + tSeed) * 0.12);
      }

      // Tier 3+: Articulated Spiked Bone Tail whipping side-to-side
      if (rm.visual.tail) {
        const tFreq = rm.attacking || rm.slamCharging ? 11 : 4.5;
        rm.visual.tail.rotation.y = Math.sin(elapsedSec * tFreq + tSeed) * 0.48;
        rm.visual.tail.rotation.x = rm.attacking ? 0.32 : Math.cos(elapsedSec * tFreq * 0.7 + tSeed) * 0.14;
      }

      // Tier 5+: Floating Rotating Hellfire Bone Halo Crown
      if (rm.visual.halo) {
        rm.visual.halo.rotation.z = elapsedSec * (rm.attacking ? 3.8 : 1.4) + tSeed;
      }

      // Tier 4+: Pulsing Radioactive Plasma Pustule Boils
      for (let pi = 0; pi < rm.visual.pustules.length; pi++) {
        const sac = rm.visual.pustules[pi];
        const pScale = 0.88 + Math.sin(elapsedSec * 7.5 + tSeed + pi * 1.1) * 0.22;
        sac.scale.setScalar(pScale);
      }

      // Hit flash OR Frost Slow blue tint!
      if (rm.visual.hitFlashTimer > 0) {
        rm.visual.hitFlashTimer -= dt;
        rm.visual.skinMat.emissive.setHex(0xffffff);
        rm.visual.skinMat.emissiveIntensity = 0.85;
      } else if (rm.slowed) {
        rm.visual.skinMat.emissive.setHex(0x38bdf8);
        rm.visual.skinMat.emissiveIntensity = 0.5;
      } else {
        rm.visual.skinMat.emissive.setHex(0x000000);
        rm.visual.skinMat.emissiveIntensity = 0;
      }

      if (rm.visual.hpBarGroup.visible) {
        rm.visual.hpBarGroup.lookAt(this.camera.position);
      }
    }

    // Periodic spatial monster vocalizations (snarls, insectoid chitters, demon bellows, eldritch shrieks, boss roars)
    if (this.mode === 'playing' && this.alive && !this.upgradeDraft.active && this.remoteMonsters.size > 0) {
      this.monsterVocalCooldown -= dt;
      if (this.monsterVocalCooldown <= 0) {
        let bestScore = Infinity;
        let closestDist = Infinity;
        let closestTier = 1;
        let closestBoss = false;
        for (const rm of this.remoteMonsters.values()) {
          const d = Math.hypot(rm.curPos.x - this.pos.x, rm.curPos.z - this.pos.z);
          // Give bosses slight vocal priority if nearby
          const scoreDist = rm.isBoss ? d * 0.72 : d;
          if (scoreDist < bestScore) {
            bestScore = scoreDist;
            closestDist = d;
            closestTier = rm.evolutionTier;
            closestBoss = rm.isBoss;
          }
        }
        if (closestDist < 38) {
          audio.playMonsterGrowl(closestTier, Math.max(0.14, 1 - closestDist / 38), closestBoss);
          this.monsterVocalCooldown = 2.6 + Math.random() * 2.8;
        } else {
          this.monsterVocalCooldown = 1.4;
        }
      }
    }
  }

  private updateRemoteTurrets(dt: number, elapsedSec: number) {
    for (const t of this.remoteTurrets.values()) {
      if (t.kind === 'sentry') {
        const diff = Math.atan2(Math.sin(t.targetYaw - t.curYaw), Math.cos(t.targetYaw - t.curYaw));
        t.curYaw += diff * Math.min(1, dt * 16);
        t.visual.headGroup.rotation.y = t.curYaw + Math.PI;
        if (t.visual.muzzleTimer > 0) {
          t.visual.muzzleTimer -= dt;
          t.visual.muzzleFlash.visible = true;
          t.visual.muzzleFlash.rotation.z = Math.random() * Math.PI;
        } else {
          t.visual.muzzleFlash.visible = false;
        }
      } else if (t.kind === 'frost') {
        t.visual.headGroup.rotation.y = elapsedSec * 2.2;
        if (t.visual.auraRing) {
          (t.visual.auraRing.material as THREE.MeshBasicMaterial).opacity =
            0.22 + Math.sin(elapsedSec * 4) * 0.1;
        }
      } else if (t.kind === 'drone') {
        t.visual.headGroup.rotation.y = elapsedSec * 1.8;
        t.visual.headGroup.position.y = 1.85 + Math.sin(elapsedSec * 3.5) * 0.18;
      }
    }
  }

  private updatePickups(_dt: number, elapsedSec: number) {
    for (const pk of this.pickups.values()) {
      if (!pk.active) continue;
      pk.root.children[1].rotation.y = elapsedSec * 2.1;
      pk.root.children[1].position.y = 0.54 + Math.sin(elapsedSec * 3.2 + pk.baseY) * 0.12;
    }
  }

  private updateScrapVisuals(dt: number, elapsedSec: number) {
    for (const sv of this.scrapVisuals.values()) {
      sv.mesh.rotation.y = elapsedSec * 3.2;
      sv.mesh.rotation.x = elapsedSec * 1.4;
      const dist = sv.curPos.distanceTo(this.pos);
      const magnetRange = this.tacticalPerk === 'scrap_magnet' ? 12.5 : 7.5;
      if (dist < magnetRange && this.alive && !this.downed) {
        // Magnetic pull animation right toward player!
        _v1.set(this.pos.x, this.pos.y + 0.9, this.pos.z);
        sv.curPos.lerp(_v1, Math.min(1, dt * 11));
        sv.mesh.position.copy(sv.curPos);
      } else {
        sv.mesh.position.set(sv.basePos.x, sv.basePos.y + Math.sin(elapsedSec * 4 + sv.basePos.x) * 0.14, sv.basePos.z);
      }
    }
  }

  private updatePings(dt: number) {
    for (let i = this.activePings.length - 1; i >= 0; i--) {
      const p = this.activePings[i];
      p.ttl -= dt;
      p.root.children[1].rotation.y += dt * 3;
      if (p.ttl <= 0) {
        this.scene.remove(p.root);
        this.activePings.splice(i, 1);
      }
    }
  }

  private getLocalGravityMultAt(x: number, z: number): number {
    let mult = this.gravityMult;
    for (const h of this.activeHazards) {
      if (h.kind === 'gravity_shift' && h.phase === 'active') {
        if (Math.hypot(x - h.x, z - h.z) <= h.radius) {
          mult = Math.min(mult, h.gravityMult ?? 0.38);
        }
      }
    }
    return mult;
  }

  private clearHazards() {
    for (const hv of this.hazardVisuals.values()) {
      this.disposeHazardVisual(hv);
    }
    this.hazardVisuals.clear();
    this.activeHazards = [];
    this.insideHazard = null;
    this.insideHazardAlpha = 0;
  }

  private disposeHazardVisual(hv: { root: THREE.Group }) {
    this.scene.remove(hv.root);
    hv.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }

  private syncHazards(list: EnvironmentalHazard[]) {
    this.activeHazards = list;
    const seen = new Set<string>();
    for (const h of list) {
      seen.add(h.id);
      let hv = this.hazardVisuals.get(h.id);
      if (!hv) {
        const root = new THREE.Group();
        root.position.set(h.x, 0, h.z);
        const colorHex =
          h.kind === 'radiation'
            ? 0x84cc16
            : h.kind === 'gravity_shift'
            ? 0xa855f7
            : 0x38bdf8;
        const rimHex =
          h.kind === 'radiation'
            ? 0xbef264
            : h.kind === 'gravity_shift'
            ? 0x38bdf8
            : 0xf59e0b;

        // 1. Ground zone fill disc (polygonOffset prevents Z-fighting with arena floor)
        const discMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const disc = new THREE.Mesh(new THREE.CircleGeometry(h.radius, 24), discMat);
        disc.rotation.x = -Math.PI / 2;
        disc.position.y = 0.06;
        root.add(disc);

        // 2. Perimeter hazard boundary ring
        const ringMat = new THREE.MeshBasicMaterial({
          color: rimHex,
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(Math.max(0.5, h.radius - 0.35), h.radius, 24),
          ringMat
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.09;
        root.add(ring);

        // 3. Vertical translucent energy containment shell
        const colHeight = h.kind === 'gravity_shift' ? 9.5 : 5.2;
        const colMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.08,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const column = new THREE.Mesh(
          new THREE.CylinderGeometry(h.radius, h.radius, colHeight, 20, 1, true),
          colMat
        );
        column.position.y = colHeight * 0.5;
        root.add(column);

        // 4. Rising voxel hazard motes (6 pooled cubes per hazard)
        const motes: THREE.Mesh[] = [];
        const moteGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
        const moteMat = new THREE.MeshBasicMaterial({
          color: rimHex,
          transparent: true,
          opacity: 0.82,
        });
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(moteGeo, moteMat);
          const ang = (i / 6) * Math.PI * 2;
          const r = h.radius * (0.32 + (i % 3) * 0.24);
          m.position.set(Math.cos(ang) * r, 0.5 + i * 0.85, Math.sin(ang) * r);
          root.add(m);
          motes.push(m);
        }

        this.scene.add(root);
        hv = { root, disc, ring, column, motes, kind: h.kind, radius: h.radius, phase: h.phase };
        this.hazardVisuals.set(h.id, hv);
      } else {
        hv.phase = h.phase;
        hv.root.position.set(h.x, 0, h.z);
      }
    }

    for (const [id, hv] of this.hazardVisuals.entries()) {
      if (!seen.has(id)) {
        this.disposeHazardVisual(hv);
        this.hazardVisuals.delete(id);
      }
    }
  }

  private updateHazards(dt: number, elapsedSec: number) {
    let playerInKind: HazardKind | null = null;
    for (const h of this.activeHazards) {
      const hv = this.hazardVisuals.get(h.id);
      if (hv) {
        const isWarn = h.phase === 'warning';
        const pulse = 0.5 + 0.5 * Math.sin(elapsedSec * (isWarn ? 11 : 4.2));
        (hv.disc.material as THREE.MeshBasicMaterial).opacity = isWarn
          ? 0.08 + pulse * 0.12
          : 0.18 + pulse * 0.08;
        (hv.ring.material as THREE.MeshBasicMaterial).opacity = isWarn
          ? 0.4 + pulse * 0.55
          : 0.78;
        hv.ring.rotation.z = elapsedSec * (isWarn ? 1.8 : 0.65);
        hv.column.visible = !isWarn;
        if (!isWarn) {
          (hv.column.material as THREE.MeshBasicMaterial).opacity =
            (h.kind === 'gravity_shift' ? 0.09 : 0.11) + pulse * 0.05;
          hv.column.rotation.y = elapsedSec * (h.kind === 'gravity_shift' ? 0.55 : -0.35);
        }
        const maxH = h.kind === 'gravity_shift' ? 8.5 : 4.8;
        const riseSpeed = h.kind === 'gravity_shift' ? 3.2 : 1.7;
        for (let i = 0; i < hv.motes.length; i++) {
          const m = hv.motes[i];
          m.visible = !isWarn;
          if (!isWarn) {
            m.position.y += dt * riseSpeed;
            if (m.position.y > maxH) m.position.y = 0.25;
            m.rotation.y += dt * 2.4;
            m.rotation.x += dt * 1.6;
          }
        }
      }

      if (h.phase === 'active' && this.alive) {
        if (Math.hypot(this.pos.x - h.x, this.pos.z - h.z) <= h.radius) {
          // Prioritize damaging hazards (radiation / ion_surge) over gravity_shift for screen alert
          if (!playerInKind || (playerInKind === 'gravity_shift' && h.kind !== 'gravity_shift')) {
            playerInKind = h.kind;
          }
        }
      }
    }

    this.insideHazard = playerInKind;
    const targetAlpha = playerInKind ? 1.0 : 0.0;
    this.insideHazardAlpha = THREE.MathUtils.damp(this.insideHazardAlpha, targetAlpha, 8, dt);

    if (playerInKind === 'radiation' && this.mode === 'playing') {
      this.geigerTimer -= dt;
      if (this.geigerTimer <= 0) {
        this.geigerTimer = 0.34 + Math.random() * 0.24;
        audio.playGeigerTick();
      }
    } else {
      this.geigerTimer = 0;
    }
  }

  private updateGrenades(dt: number) {
    for (let i = this.activeGrenades.length - 1; i >= 0; i--) {
      const g = this.activeGrenades[i];
      g.fuse -= dt;
      g.vel.y -= 19.5 * this.getLocalGravityMultAt(g.pos.x, g.pos.z) * dt;
      g.pos.addScaledVector(g.vel, dt);
      const floorY = this.getFloorHeightAt(g.pos.x, g.pos.z, g.pos.y) + 0.12;
      if (g.pos.y <= floorY) {
        g.pos.y = floorY;
        if (Math.abs(g.vel.y) > 1.8) {
          g.vel.y = -g.vel.y * 0.44;
          g.vel.x *= 0.68;
          g.vel.z *= 0.68;
          g.bounces++;
          if (g.bounces <= 2) audio.playGrenadeBounce();
        } else {
          g.vel.y = 0;
          g.vel.x *= 0.85;
          g.vel.z *= 0.85;
        }
      }
      if (Math.abs(g.pos.x) > ARENA_HALF_SIZE - 0.5) {
        g.pos.x = Math.sign(g.pos.x) * (ARENA_HALF_SIZE - 0.5);
        g.vel.x = -g.vel.x * 0.5;
      }
      if (Math.abs(g.pos.z) > ARENA_HALF_SIZE - 0.5) {
        g.pos.z = Math.sign(g.pos.z) * (ARENA_HALF_SIZE - 0.5);
        g.vel.z = -g.vel.z * 0.5;
      }
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += dt * 8;
      g.mesh.rotation.z += dt * 6;

      if (g.fuse <= 0) {
        this.scene.remove(g.mesh);
        this.sendWs({ type: 'grenade_explode', x: g.pos.x, y: g.pos.y, z: g.pos.z, cluster: g.cluster });
        this.activeGrenades.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.mesh);
        tr.mesh.geometry.dispose();
        tr.mat.dispose();
        this.tracers.splice(i, 1);
      } else {
        tr.mat.opacity = Math.max(0, (tr.life / tr.maxLife) * 0.95);
      }
    }

    for (const p of this.debrisPool) {
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 18 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.09) {
        p.mesh.position.y = 0.09;
        p.vel.y = -p.vel.y * 0.35;
        p.vel.x *= 0.65;
        p.vel.z *= 0.65;
      }
      p.mesh.rotation.x += p.rotVel.x * dt;
      p.mesh.rotation.y += p.rotVel.y * dt;
    }

    // Arterial Blood Droplet Physics (obeys local Gravity Shift zones & stains BOTH walls and floors!)
    for (const b of this.bloodPool) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.mesh.visible = false;
        continue;
      }
      const gMult = this.getLocalGravityMultAt(b.mesh.position.x, b.mesh.position.z);
      b.vel.y -= 18.5 * gMult * dt;
      const prevX = b.mesh.position.x;
      const prevZ = b.mesh.position.z;
      b.mesh.position.addScaledVector(b.vel, dt);

      // Wall & solid obstacle droplet splatter check!
      let hitWall = false;
      const bx = b.mesh.position.x;
      const by = b.mesh.position.y;
      const bz = b.mesh.position.z;
      if (Math.abs(bx) >= ARENA_HALF_SIZE - 0.14) {
        _bNormal.set(-Math.sign(bx), 0, 0);
        _bOrigin.set(Math.sign(bx) * (ARENA_HALF_SIZE - 0.05), by, bz);
        hitWall = true;
      } else if (Math.abs(bz) >= ARENA_HALF_SIZE - 0.14) {
        _bNormal.set(0, 0, -Math.sign(bz));
        _bOrigin.set(bx, by, Math.sign(bz) * (ARENA_HALF_SIZE - 0.05));
        hitWall = true;
      } else if (by > 0.18) {
        for (const s of this.arena.solids) {
          if (by < s.y - s.h / 2 || by > s.y + s.h / 2) continue;
          const hw = s.w / 2 + 0.06;
          const hd = s.d / 2 + 0.06;
          const dx = bx - s.x;
          const dz = bz - s.z;
          if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
            const penX = hw - Math.abs(dx);
            const penZ = hd - Math.abs(dz);
            if (penX < penZ) {
              const sgn = prevX < s.x ? -1 : 1;
              _bNormal.set(sgn, 0, 0);
              _bOrigin.set(s.x + sgn * (s.w / 2), by, bz);
            } else {
              const sgn = prevZ < s.z ? -1 : 1;
              _bNormal.set(0, 0, sgn);
              _bOrigin.set(bx, by, s.z + sgn * (s.d / 2));
            }
            hitWall = true;
            break;
          }
        }
      }

      if (hitWall) {
        if (Math.random() < Math.min(0.85, b.stainChance * 1.45)) {
          this.spawnWallBloodDecal(
            _bOrigin,
            _bNormal,
            0.46 + Math.random() * 0.34,
            Math.random() < 0.45 ? 'drip' : 'spray'
          );
        }
        b.active = false;
        b.mesh.visible = false;
        continue;
      }

      const floorY = this.getFloorHeightAt(bx, bz, by) + 0.04;
      if (by <= floorY) {
        if (Math.random() < b.stainChance) {
          this.spawnIchorSplatter(bx, floorY - 0.04, bz, undefined, 0.56);
        }
        b.active = false;
        b.mesh.visible = false;
      }
    }

    // Exploding Anatomical Voxel Gib Physics (tumbles, ricochets off walls/pillars, smears wall blood & stains floor!)
    for (const g of this.gibPool) {
      if (!g.active) continue;
      g.life -= dt;
      if (g.life <= 0) {
        g.active = false;
        g.group.visible = false;
        continue;
      }
      const gx = g.group.position.x;
      const gz = g.group.position.z;
      const gMult = this.getLocalGravityMultAt(gx, gz);
      const floorY = this.getFloorHeightAt(gx, gz, g.group.position.y) + 0.14 * g.baseScale;

      if (g.group.position.y > floorY + 0.02 || Math.abs(g.vel.y) > 0.25 || g.vel.x * g.vel.x + g.vel.z * g.vel.z > 0.08) {
        g.vel.y -= 19.2 * gMult * dt;
        const prevX = g.group.position.x;
        const prevZ = g.group.position.z;
        g.group.position.addScaledVector(g.vel, dt);
        g.group.rotation.x += g.rotVel.x * dt;
        g.group.rotation.y += g.rotVel.y * dt;
        g.group.rotation.z += g.rotVel.z * dt;

        // Wall & solid obstacle ricochet physics + heavy wall blood smear decals!
        const r = 0.2 * g.baseScale;
        let hitWall = false;
        if (Math.abs(g.group.position.x) > ARENA_HALF_SIZE - r) {
          const sgn = Math.sign(g.group.position.x);
          g.group.position.x = sgn * (ARENA_HALF_SIZE - r);
          g.vel.x = -g.vel.x * 0.58;
          g.vel.z *= 0.82;
          _bNormal.set(-sgn, 0, 0);
          _bOrigin.set(sgn * (ARENA_HALF_SIZE - 0.05), g.group.position.y, g.group.position.z);
          hitWall = true;
        }
        if (Math.abs(g.group.position.z) > ARENA_HALF_SIZE - r) {
          const sgn = Math.sign(g.group.position.z);
          g.group.position.z = sgn * (ARENA_HALF_SIZE - r);
          g.vel.z = -g.vel.z * 0.58;
          g.vel.x *= 0.82;
          _bNormal.set(0, 0, -sgn);
          _bOrigin.set(g.group.position.x, g.group.position.y, sgn * (ARENA_HALF_SIZE - 0.05));
          hitWall = true;
        }
        if (!hitWall && g.vel.x * g.vel.x + g.vel.z * g.vel.z > 1.2) {
          const gy = g.group.position.y;
          for (const s of this.arena.solids) {
            if (gy < s.y - s.h / 2 || gy > s.y + s.h / 2) continue;
            const hw = s.w / 2 + r;
            const hd = s.d / 2 + r;
            const dx = g.group.position.x - s.x;
            const dz = g.group.position.z - s.z;
            if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
              const penX = hw - Math.abs(dx);
              const penZ = hd - Math.abs(dz);
              if (penX < penZ) {
                const sgn = prevX < s.x ? -1 : 1;
                g.group.position.x = prevX;
                g.vel.x = -g.vel.x * 0.56;
                g.vel.z *= 0.8;
                _bNormal.set(sgn, 0, 0);
                _bOrigin.set(s.x + sgn * (s.w / 2), gy, g.group.position.z);
              } else {
                const sgn = prevZ < s.z ? -1 : 1;
                g.group.position.z = prevZ;
                g.vel.z = -g.vel.z * 0.56;
                g.vel.x *= 0.8;
                _bNormal.set(0, 0, sgn);
                _bOrigin.set(g.group.position.x, gy, s.z + sgn * (s.d / 2));
              }
              hitWall = true;
              break;
            }
          }
        }
        if (hitWall) {
          g.rotVel.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22);
          if (g.vel.lengthSq() > 2.5) {
            this.spawnWallBloodDecal(
              _bOrigin,
              _bNormal,
              (0.85 + Math.random() * 0.45) * g.baseScale,
              Math.random() < 0.55 ? 'smear' : 'drip'
            );
          }
          if (this.goreLevel === 'extreme' && g.vel.lengthSq() > 4) {
            this.spawnBloodBurst(g.group.position, 4, 3.6, 1.8, 0.35);
            const dist = Math.hypot(g.group.position.x - this.pos.x, g.group.position.z - this.pos.z);
            if (dist < 22) audio.playGibSplat((1 - dist / 22) * 0.85);
          }
        }

        // Dense mid-air arterial blood trail while flying fast!
        const spdSq = g.vel.lengthSq();
        if (spdSq > 9 && this.goreLevel === 'extreme') {
          g.trailAccum += dt;
          if (g.trailAccum >= 0.036) {
            g.trailAccum = 0;
            this.spawnBloodBurst(g.group.position, g.kind === 'organ' || g.kind === 'torso' ? 2 : 1, 1.9, 0.7, 0.28);
          }
        }

        if (g.group.position.y <= floorY) {
          g.group.position.y = floorY;
          if (Math.abs(g.vel.y) > 1.4 && g.bounces < 3) {
            g.vel.y = -g.vel.y * 0.44;
            g.vel.x *= 0.68;
            g.vel.z *= 0.68;
            g.rotVel.multiplyScalar(0.72);
            g.bounces++;
            if (g.bounces <= 2) {
              this.spawnIchorSplatter(g.group.position.x, floorY - 0.14 * g.baseScale, g.group.position.z, undefined, 0.92 * g.baseScale);
              if (g.bounces === 1) {
                if (this.goreLevel === 'extreme') {
                  this.spawnBloodBurst(g.group.position, 4, 3.2, 2.2, 0.32);
                }
                const dist = Math.hypot(g.group.position.x - this.pos.x, g.group.position.z - this.pos.z);
                if (dist < 28) audio.playGibSplat(1 - dist / 28);
              }
            }
          } else {
            g.vel.y = 0;
            g.vel.x *= Math.max(0, 1 - dt * 5.2);
            g.vel.z *= Math.max(0, 1 - dt * 5.2);
            g.rotVel.multiplyScalar(Math.max(0, 1 - dt * 6.5));
          }
        }
      }

      // Smoothly shrink into floor during final 1.2s before recycling
      if (g.life < 1.2) {
        const s = Math.max(0.01, (g.life / 1.2) * g.baseScale);
        g.group.scale.setScalar(s);
      }
    }

    // Violent Gore Explosion Fireballs (rapid explosive expansion + blistering fade!)
    for (const b of this.goreBlastPool) {
      if (!b.active) continue;
      b.life -= dt;
      if (b.life <= 0) {
        b.active = false;
        b.group.visible = false;
        continue;
      }
      const p = 1 - b.life / b.maxLife;
      const ease = 1 - Math.pow(1 - p, 3);
      const radius = 0.35 + (b.maxRadius - 0.35) * ease;
      b.group.scale.setScalar(radius);
      b.outerMesh.rotation.y += dt * 7.5;
      b.outerMesh.rotation.x += dt * 5.2;
      b.innerMesh.rotation.y -= dt * 11.0;
      b.outerMat.opacity = Math.max(0, (1 - p) * 0.92);
      b.innerMat.opacity = Math.max(0, (1 - p * 1.45) * 1.0);
    }

    // Live creeping expansion & coagulation darkening on fresh floor blood pools
    for (const d of this.ichorPool) {
      if (!d.active || d.age >= 12.0) continue;
      d.age += dt;
      if (d.age <= 0.95) {
        const t = Math.min(1, d.age / 0.95);
        const ease = 1 - (1 - t) * (1 - t);
        const s = d.startScale + (d.targetScale - d.startScale) * ease;
        d.mesh.scale.set(s, s, 1);
      }
      if (d.age > 2.5 && d.age <= 12.0) {
        const dryT = Math.min(1, (d.age - 2.5) / 9.5);
        const shade = 1 - dryT * 0.28;
        d.mat.color.setRGB(shade, shade * 0.86, shade * 0.86);
      }
    }

    // Live gravity-driven downward drip animation & coagulation on fresh wall blood spatters
    for (const w of this.wallBloodPool) {
      if (!w.active || w.age >= 12.0) continue;
      w.age += dt;
      if (w.dripStretch > 0 && w.age <= 1.85) {
        const t = Math.min(1, w.age / 1.85);
        const ease = 1 - (1 - t) * (1 - t);
        const added = w.baseScaleY * w.dripStretch * ease;
        w.mesh.scale.set(w.baseScaleX, w.baseScaleY + added, 1);
        // Pin upper splat core while blood rivulets trickle downward along the wall
        w.mesh.position.y = w.baseY - added * 0.5 * 1.22;
      }
      if (w.age > 2.5 && w.age <= 12.0) {
        const dryT = Math.min(1, (w.age - 2.5) / 9.5);
        const shade = 1 - dryT * 0.28;
        w.mat.color.setRGB(shade, shade * 0.84, shade * 0.84);
      }
    }

    for (const c of this.shellPool) {
      if (!c.active) continue;
      c.life -= dt;
      if (c.life <= 0) {
        c.active = false;
        c.mesh.visible = false;
        continue;
      }
      c.vel.y -= 16 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      if (c.mesh.position.y < 0.03) {
        c.mesh.position.y = 0.03;
        if (!c.bounced) {
          c.bounced = true;
          audio.playShellTink();
        }
        c.vel.y = -c.vel.y * 0.3;
        c.vel.x *= 0.55;
        c.vel.z *= 0.55;
      }
      c.mesh.rotation.x += c.rotVel.x * dt;
      c.mesh.rotation.y += c.rotVel.y * dt;
    }

    for (const s of this.smokePool) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }
      const t = 1 - s.life / s.maxLife;
      s.mesh.position.addScaledVector(s.vel, dt);
      const sc = THREE.MathUtils.lerp(s.startScale, s.endScale, t);
      s.mesh.scale.setScalar(sc);
      s.mat.opacity = (1 - t) * 0.52;
    }

    for (const r of this.shockwavePool) {
      if (!r.active) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.active = false;
        r.mesh.visible = false;
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(THREE.MathUtils.lerp(0.35, r.maxScale, t));
      r.mat.opacity = (1 - t) * 0.85;
    }

    for (const sp of this.sparkPool) {
      if (!sp.active) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.active = false;
        sp.mesh.visible = false;
        continue;
      }
      sp.vel.y -= 21 * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      if (sp.mesh.position.y < 0.04) {
        sp.mesh.position.y = 0.04;
        sp.vel.y = Math.abs(sp.vel.y) * 0.42;
        sp.vel.x *= 0.68;
        sp.vel.z *= 0.68;
      }
      _v1.copy(sp.mesh.position).add(sp.vel);
      sp.mesh.lookAt(_v1);
      const t = sp.life / sp.maxLife;
      sp.mat.opacity = Math.min(1, t * 1.4);
      sp.mesh.scale.z = Math.max(0.25, sp.vel.length() * 0.11);
    }

    for (const cl of this.combatLightPool) {
      if (!cl.active) continue;
      cl.life -= dt;
      if (cl.life <= 0) {
        cl.active = false;
        cl.light.intensity = 0;
        cl.light.visible = false;
        continue;
      }
      const t = cl.life / cl.maxLife;
      cl.light.intensity = cl.peakIntensity * t * t;
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.worldPos.y += dt * 1.15;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  private emitHudSnapshot() {
    const st = this.ammo[this.activeWeapon];
    const evo = getEvolutionForWave(this.wave);
    const projectedPopups: DamagePopup[] = [];
    for (const p of this.popups) {
      _v1.copy(p.worldPos).project(this.camera);
      if (_v1.z < 1) {
        projectedPopups.push({
          id: p.id,
          x: (_v1.x * 0.5 + 0.5) * 100,
          y: (-_v1.y * 0.5 + 0.5) * 100,
          text: p.text,
          kind: p.kind,
          alpha: Math.min(1, p.life / (p.maxLife * 0.45)),
        });
      }
    }

    // Active Boss HUD Check
    let activeBoss: ActiveBossHud | null = null;
    for (const m of this.remoteMonsters.values()) {
      if (m.isBoss) {
        activeBoss = {
          name: `ALPHA ${getEvolutionForWave(m.evolutionTier).name}`,
          hp: m.hp,
          maxHp: m.maxHp,
          weakpointsLeft: m.weakpointsLeft,
          slamCharging: m.slamCharging,
        };
        break;
      }
    }

    // Radar Snapshot
    const radar: RadarSnapshot = {
      px: this.pos.x,
      pz: this.pos.z,
      yaw: this.yaw,
      monsters: Array.from(this.remoteMonsters.values()).map((m) => ({
        x: m.curPos.x,
        z: m.curPos.z,
        isBoss: m.isBoss,
      })),
      allies: Array.from(this.remotePlayers.values()).map((p) => ({
        x: p.curPos.x,
        z: p.curPos.z,
        downed: p.downed,
      })),
      guards: Array.from(this.remoteTurrets.values()).map((t) => ({
        x: t.x,
        z: t.z,
        kind: t.kind,
      })),
      beacon: {
        active: this.supplyBeacon.active,
        x: this.supplyBeacon.x,
        z: this.supplyBeacon.z,
      },
      hazards: this.activeHazards.map((h) => ({
        x: h.x,
        z: h.z,
        radius: h.radius,
        kind: h.kind,
        phase: h.phase,
      })),
      pings: this.activePings.map((p) => ({ x: p.x, z: p.z, color: p.color })),
      activeGates: this.arena.breachGates
        .filter((g) => this.activeGates.includes(g.id))
        .map((g) => ({ x: g.x, z: g.z })),
    };

    const squad: SquadMemberStatus[] = [
      {
        id: this.localPlayerId || 'self',
        callsign: this.localCallsign,
        hp: Math.round(this.hp),
        maxHp: this.maxHp,
        shield: Math.round(this.shield),
        maxShield: this.maxShield,
        alive: this.alive,
        downed: this.downed,
        isBot: false,
        kills: this.kills,
      },
      ...Array.from(this.remotePlayers.values()).map((rp) => ({
        id: rp.id,
        callsign: rp.callsign,
        hp: rp.hp,
        maxHp: rp.maxHp,
        shield: rp.shield,
        maxShield: rp.maxShield,
        alive: rp.alive,
        downed: rp.downed,
        isBot: rp.isBot,
        kills: rp.kills,
      })),
    ];

    const myTurrets = Array.from(this.remoteTurrets.values()).filter(
      (t) => t.ownerId === this.localPlayerId && t.kind === 'sentry'
    ).length;

    const activePerk = this.overdriveActive
      ? 'OVERDRIVE ACTIVE'
      : this.streak >= 15
      ? 'APEX SLAYER'
      : this.streak >= 8
      ? 'UNSTOPPABLE'
      : '';

    this.callbacks.onHudUpdate({
      connected: this.connected,
      roomId: this.roomId,
      biome: this.biome,
      mapLayoutName: this.mapLayoutName,
      isDaily: this.isDaily,
      dailyTitle: this.dailyTitle,
      storyChapterId: this.storyChapterId,
      storyTargetWaves: this.storyTargetWaves,
      storyComm: this.storyComm ? { ...this.storyComm } : null,
      pingMs: this.pingMs,
      onlineCount: this.onlineCount,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      shield: Math.round(this.shield),
      maxShield: this.maxShield,
      alive: this.alive,
      downed: this.downed,
      downedTimer: this.downedTimer,
      reviveProgress: this.reviveProgress,
      respawnEta: this.respawnEta,
      canQuickRespawn: !this.alive && !this.downed && this.respawnEta <= 5.5,
      weapon: this.activeWeapon,
      loadout: [...this.loadout],
      equippedSkins: { ...this.equippedSkins },
      weaponMk: 1 + this.getWeaponUpgradeTier(),
      mag: st.mag,
      magSize: this.getEffectiveMagSize(this.activeWeapon),
      reserve: st.reserve,
      reloading: this.reloading,
      reloadProgress: this.reloading ? 1 - Math.max(0, this.reloadTimer / Math.max(0.01, this.reloadDuration)) : 0,
      grenades: this.grenades,
      scrap: this.scrap,
      overdriveCharge: this.overdriveCharge,
      overdriveActive: this.overdriveActive,
      overdriveTimeLeft: this.overdriveTimeLeft,
      selectedGuard: this.selectedGuard,
      interactPrompt: this.interactPrompt,
      synergies: getActiveSynergies(this.upgrades),
      ads: this.ads,
      adsScope: this.ads && this.activeWeapon === 'marksman' && this.adsBlend > 0.55,
      crouching: this.crouching,
      sprinting: this.sprinting,
      sliding: this.sliding,
      inspecting: this.inspecting,
      inspectProgress: this.inspecting ? Math.min(1, this.inspectTimer / this.inspectDuration) : 0,
      crosshairSpread: this.computeCurrentSpread(),
      hitmarkerType: this.hitmarkerType,
      hitmarkerAlpha: this.hitmarkerAlpha,
      damageAngle: this.damageAngle,
      damageAlpha: this.damageAlpha,
      bloodVisorAlpha: this.bloodVisorAlpha,
      bloodVisorSeed: this.bloodVisorSeed,
      killFlashAlpha: this.killFlashAlpha,
      pickupFlashColor: this.pickupFlashColor,
      pickupFlashAlpha: this.pickupFlashAlpha,
      wave: this.wave,
      evolutionName: evo.name,
      evolutionSubtitle: evo.subtitle,
      monstersRemaining: this.monstersRemaining,
      monstersTotal: this.monstersTotal,
      matchPhase: this.matchPhase,
      activeBoss,
      supplyBeacon: { ...this.supplyBeacon },
      hazards: this.activeHazards.map((h) => ({ ...h })),
      insideHazard: this.insideHazard,
      insideHazardAlpha: this.insideHazardAlpha,
      kills: this.kills,
      deaths: this.deaths,
      streak: this.streak,
      activePerk,
      tacticalPerk: this.tacticalPerk,
      comboLabel: this.comboLabel,
      comboAlpha: this.comboAlpha,
      blocksDestroyed: this.blocksDestroyed,
      turretCount: myTurrets,
      maxTurrets: this.upgrades.turret || 0,
      turretCooldown: this.turretCooldown,
      upgrades: { ...this.upgrades },
      squad,
      upgradeDraft: { ...this.upgradeDraft },
      killFeed: [...this.killFeed],
      scoreboard: [...this.scoreboard],
      radar,
      pointerLocked: this.pointerLocked,
      serverPaused: this.serverPaused,
      fps: Math.round(this.fpsSamples),
      lastKiller: this.lastKiller,
      bannerText: this.bannerText,
      damagePopups: projectedPopups,
      bounties: this.bounties.map((b) => ({ ...b })),
      weather: { ...this.weather, intensity: this.weatherVisualIntensity },
      weatherSheltered: this.weatherSheltered,
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.disconnect();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('contextmenu', this.onContextMenu);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    this.textures.dispose();
    for (const tex of this.weaponSkinTextures.values()) {
      tex.dispose();
    }
    this.weaponSkinTextures.clear();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
