import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BIOMES,
  DEFAULT_LOADOUT,
  DEFAULT_TACTICAL_PERK,
  DEFAULT_WEATHER_STATE,
  WEAPONS,
  getDailyChallenge,
  getStoryChapter,
  normalizeCallsign,
} from '../shared/protocol';
import type { BiomeId, PlayerProfileStats } from '../shared/protocol';
import { ArmoryModal } from './components/ArmoryModal';
import { GameHud } from './components/GameHud';
import { InviteModal } from './components/InviteModal';
import { MobileControls } from './components/MobileControls';
import { MatchEndModal, PauseModal } from './components/PauseAndEndModals';
import { RankingsModal } from './components/RankingsModal';
import { StoryModeModal } from './components/StoryModeModal';
import { TitleScreen } from './components/TitleScreen';
import { UpgradeModal } from './components/UpgradeModal';
import { audio } from './game/audio';
import { IronbyteEngine, detectTouchDevice } from './game/engine';
import type { GoreLevel, HudSnapshot, MatchEndPayload, PixelQuality } from './game/engine';

type ScreenMode = 'title' | 'playing' | 'paused' | 'matchend';

const INITIAL_HUD: HudSnapshot = {
  connected: false,
  roomId: 'CITADEL-1',
  biome: 'dust',
  mapLayoutName: 'CITADEL CORE',
  isDaily: false,
  dailyTitle: '',
  storyChapterId: null,
  storyTargetWaves: 0,
  storyComm: null,
  pingMs: 0,
  onlineCount: 1,
  hp: 100,
  maxHp: 100,
  shield: 0,
  maxShield: 0,
  alive: true,
  downed: false,
  downedTimer: 0,
  reviveProgress: 0,
  respawnEta: 0,
  canQuickRespawn: false,
  weapon: 'carbine',
  loadout: [...DEFAULT_LOADOUT],
  equippedSkins: {},
  weaponMk: 1,
  mag: WEAPONS.carbine.magSize,
  magSize: WEAPONS.carbine.magSize,
  reserve: WEAPONS.carbine.reserveMax,
  reloading: false,
  reloadProgress: 0,
  grenades: 2,
  scrap: 0,
  overdriveCharge: 0,
  overdriveActive: false,
  overdriveTimeLeft: 0,
  selectedGuard: 'sentry',
  interactPrompt: '',
  synergies: [],
  ads: false,
  adsScope: false,
  crouching: false,
  sprinting: false,
  sliding: false,
  inspecting: false,
  inspectProgress: 0,
  crosshairSpread: WEAPONS.carbine.hipSpread,
  hitmarkerType: 'none',
  hitmarkerAlpha: 0,
  damageAngle: null,
  damageAlpha: 0,
  bloodVisorAlpha: 0,
  bloodVisorSeed: 1,
  killFlashAlpha: 0,
  pickupFlashColor: null,
  pickupFlashAlpha: 0,
  wave: 1,
  evolutionName: 'FERAL STALKER',
  evolutionSubtitle: 'Fast crimson pack hunter',
  monstersRemaining: 0,
  monstersTotal: 0,
  matchPhase: 'playing',
  activeBoss: null,
  supplyBeacon: { active: false, x: 0, z: -14.5, progress: 0, timeLeft: 0 },
  hazards: [],
  insideHazard: null,
  insideHazardAlpha: 0,
  kills: 0,
  deaths: 0,
  streak: 0,
  activePerk: '',
  tacticalPerk: DEFAULT_TACTICAL_PERK,
  comboLabel: '',
  comboAlpha: 0,
  blocksDestroyed: 0,
  turretCount: 0,
  maxTurrets: 0,
  turretCooldown: 0,
  upgrades: {},
  squad: [],
  upgradeDraft: {
    active: false,
    waveCleared: 0,
    nextWave: 2,
    nextEvolutionName: '',
    nextEvolutionSubtitle: '',
    choices: [],
    timeLeft: 0,
    picked: false,
    rerollsLeft: 0,
  },
  killFeed: [],
  scoreboard: [],
  radar: {
    px: 0,
    pz: 0,
    yaw: 0,
    monsters: [],
    allies: [],
    guards: [],
    beacon: { active: false, x: 0, z: 0 },
    hazards: [],
    pings: [],
    activeGates: [],
  },
  pointerLocked: false,
  serverPaused: false,
  fps: 60,
  lastKiller: '',
  bannerText: '',
  damagePopups: [],
  bounties: [],
  weather: { ...DEFAULT_WEATHER_STATE },
  weatherSheltered: false,
};

function getProfileStorageKey(cs: string): string {
  return `ironbyte_profile_v1_${normalizeCallsign(cs)}`;
}

function readLocalProfile(cs: string): PlayerProfileStats | null {
  try {
    const raw = localStorage.getItem(getProfileStorageKey(cs));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PlayerProfileStats;
    if (parsed && typeof parsed === 'object' && typeof parsed.callsign === 'string') {
      return parsed;
    }
  } catch {
    // ignore storage restriction or malformed entry
  }
  return null;
}

function writeLocalProfile(prof: PlayerProfileStats) {
  try {
    localStorage.setItem(getProfileStorageKey(prof.callsign), JSON.stringify(prof));
  } catch {
    // ignore storage restriction
  }
}

function getSavedCallsign(): string {
  try {
    const saved = localStorage.getItem('ironbyte_callsign');
    if (saved && saved.trim().length >= 2) return saved;
  } catch {
    // ignore storage restriction
  }
  const generated = `STRIKER_${Math.floor(10 + Math.random() * 89)}`;
  try {
    localStorage.setItem('ironbyte_callsign', generated);
  } catch {
    // ignore storage restriction
  }
  return generated;
}

function readInviteParams(): { roomId: string; biome: BiomeId; chapterId: number | null } | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawRoom = params.get('room')?.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 18);
    if (!rawRoom) return null;
    const rawBiome = params.get('biome') as BiomeId | null;
    const rawChapter = params.get('chapter');
    const parsedChapter = rawChapter ? Number(rawChapter) : NaN;
    const chapter = Number.isFinite(parsedChapter) ? getStoryChapter(parsedChapter) : undefined;
    const resolvedBiome: BiomeId = chapter
      ? chapter.biome
      : rawBiome && BIOMES[rawBiome]
      ? rawBiome
      : 'dust';
    return {
      roomId: rawRoom,
      biome: resolvedBiome,
      chapterId: chapter ? chapter.id : null,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const initialInvite = useRef(readInviteParams());
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<IronbyteEngine | null>(null);
  const modeRef = useRef<ScreenMode>('title');
  const pausedEnteredAtRef = useRef<number>(0);
  const callsignRef = useRef<string>(getSavedCallsign());

  const [mode, setMode] = useState<ScreenMode>('title');
  const [callsign, setCallsign] = useState<string>(callsignRef.current);
  const [roomId, setRoomId] = useState<string>(initialInvite.current?.roomId || 'CITADEL-1');
  const [biome, setBiome] = useState<BiomeId>(initialInvite.current?.biome || 'dust');
  const [isDaily, setIsDaily] = useState<boolean>(false);
  const [botsEnabled, setBotsEnabled] = useState<boolean>(false);
  const [pixelQuality, setPixelQuality] = useState<PixelQuality>('crisp');
  const [goreLevel, setGoreLevel] = useState<GoreLevel>('extreme');
  const [crtEnabled, setCrtEnabled] = useState<boolean>(false);
  const [touchControls, setTouchControls] = useState<boolean>(() => detectTouchDevice());
  const [sensitivity, setSensitivity] = useState<number>(1.0);
  const [muted, setMuted] = useState<boolean>(false);
  const [showRankings, setShowRankings] = useState<boolean>(false);
  const [showArmory, setShowArmory] = useState<boolean>(false);
  const [showStoryMode, setShowStoryMode] = useState<boolean>(false);
  const [showInvite, setShowInvite] = useState<boolean>(false);
  const [inviteChapterId, setInviteChapterId] = useState<number | null>(null);
  const [invitedBanner, setInvitedBanner] = useState<{
    roomId: string;
    biome: BiomeId;
    chapterId: number | null;
  } | null>(initialInvite.current);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [matchResult, setMatchResult] = useState<MatchEndPayload | null>(null);
  const [profile, setProfile] = useState<PlayerProfileStats | null>(() =>
    readLocalProfile(callsignRef.current)
  );
  const [webglError, setWebglError] = useState<string | null>(null);
  const initialSyncDoneRef = useRef<boolean>(false);

  useEffect(() => {
    callsignRef.current = callsign;
  }, [callsign]);

  const applyProfileUpdate = useCallback((next: PlayerProfileStats) => {
    writeLocalProfile(next);
    setProfile(next);
    engineRef.current?.syncPermanentSkills(next.skills);
  }, []);

  const updateMode = useCallback((next: ScreenMode) => {
    if (next === 'paused') {
      pausedEnteredAtRef.current = performance.now();
    }
    modeRef.current = next;
    setMode(next);
    engineRef.current?.setMode(next);
  }, []);

  const refreshProfile = useCallback(async (cs: string) => {
    if (cs.trim().length < 2) return;
    const clean = normalizeCallsign(cs);
    const localBackup = readLocalProfile(clean);
    if (localBackup) {
      setProfile((prev) =>
        prev && normalizeCallsign(prev.callsign) === clean ? prev : localBackup
      );
      engineRef.current?.syncPermanentSkills(localBackup.skills);
    }
    try {
      const res = await fetch('/api/profile/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign: clean, profile: localBackup }),
      });
      if (res.ok) {
        const data = (await res.json()) as { profile: PlayerProfileStats };
        if (data.profile) {
          applyProfileUpdate(data.profile);
        }
      }
    } catch {
      // keep localBackup intact if offline/transiently unreachable
    }
  }, [applyProfileUpdate]);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    try {
      const engine = new IronbyteEngine(container, {
        onHudUpdate: (snapshot) => setHud(snapshot),
        onMatchEnd: (payload) => {
          setMatchResult(payload);
          modeRef.current = 'matchend';
          setMode('matchend');
          refreshProfile(callsignRef.current);
        },
        onMatchReset: () => {
          setMatchResult(null);
          modeRef.current = 'playing';
          setMode('playing');
        },
        onPauseToggle: () => {
          if (modeRef.current === 'playing') {
            pausedEnteredAtRef.current = performance.now();
            modeRef.current = 'paused';
            setMode('paused');
            engine.setMode('paused');
          }
        },
        onCreditsUpdated: () => {
          refreshProfile(callsignRef.current);
        },
      });
      engineRef.current = engine;
      if (initialInvite.current?.biome && initialInvite.current.biome !== 'dust') {
        engine.setPreviewBiome(initialInvite.current.biome);
      }

      const onContextLost = (e: Event) => {
        e.preventDefault();
        setWebglError('Graphics context lost. Reload to restore 3D arena.');
      };
      const onContextRestored = () => {
        setWebglError(null);
      };
      const canvasEl = container.querySelector('canvas');
      canvasEl?.addEventListener('webglcontextlost', onContextLost);
      canvasEl?.addEventListener('webglcontextrestored', onContextRestored);

      return () => {
        canvasEl?.removeEventListener('webglcontextlost', onContextLost);
        canvasEl?.removeEventListener('webglcontextrestored', onContextRestored);
        engine.dispose();
        engineRef.current = null;
      };
    } catch (err) {
      setWebglError(err instanceof Error ? err.message : 'WebGL initialization failed.');
    }
  }, [refreshProfile]);

  // Load & sync player profile immediately on mount, and debounced whenever callsign changes or returning to title
  useEffect(() => {
    try {
      if (callsign.trim().length >= 2) {
        localStorage.setItem('ironbyte_callsign', callsign);
      }
    } catch {
      // ignore
    }
    if (!initialSyncDoneRef.current) {
      initialSyncDoneRef.current = true;
      void refreshProfile(callsign);
      return;
    }
    const t = window.setTimeout(() => {
      void refreshProfile(callsign);
    }, 240);
    return () => window.clearTimeout(t);
  }, [callsign, mode, refreshProfile]);

  // Keep 3D weapon viewmodel skins & permanent skills synced live whenever player profile updates
  useEffect(() => {
    engineRef.current?.applyWeaponSkins(profile?.equippedSkins);
    if (profile?.skills) {
      engineRef.current?.syncPermanentSkills(profile.skills);
    }
  }, [profile]);

  // Keep engine touch-control state synced (disables pointer lock requirement when touch controls are active)
  useEffect(() => {
    engineRef.current?.setTouchControlsEnabled(touchControls);
  }, [touchControls]);

  // Allow Esc or P key to resume cleanly from Pause modal (debounced so opening Esc never double-toggles)
  useEffect(() => {
    if (mode !== 'paused') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (performance.now() - pausedEnteredAtRef.current < 220) return;
        e.preventDefault();
        updateMode('playing');
        engineRef.current?.requestPointerLock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mode, updateMode]);

  const handleBiomeChange = useCallback((nextBiome: BiomeId) => {
    audio.playUiClick();
    setBiome(nextBiome);
    engineRef.current?.setPreviewBiome(nextBiome);
  }, []);

  const handleDailyToggle = useCallback((nextDaily: boolean) => {
    audio.playUiClick();
    setIsDaily(nextDaily);
    if (nextDaily) {
      const d = getDailyChallenge();
      setBiome(d.biome);
      engineRef.current?.setPreviewBiome(d.biome);
    }
  }, []);

  const handleStartMatch = useCallback(() => {
    audio.playUiClick();
    setShowRankings(false);
    setShowArmory(false);
    setShowStoryMode(false);
    setShowInvite(false);
    setInvitedBanner(null);
    setMatchResult(null);
    const cleanCallsign = normalizeCallsign(callsign);
    const cleanRoom = roomId.trim().toUpperCase() || 'CITADEL-1';
    const targetBiome = isDaily ? getDailyChallenge().biome : biome;
    const activeProfile =
      profile && normalizeCallsign(profile.callsign) === cleanCallsign
        ? profile
        : readLocalProfile(cleanCallsign);
    setCallsign(cleanCallsign);
    setRoomId(cleanRoom);
    modeRef.current = 'playing';
    setMode('playing');
    engineRef.current?.joinMatch(
      cleanCallsign,
      cleanRoom,
      botsEnabled,
      targetBiome,
      isDaily,
      activeProfile?.loadout || DEFAULT_LOADOUT,
      activeProfile?.skills || {},
      activeProfile?.equippedSkins,
      activeProfile?.equippedPerk || DEFAULT_TACTICAL_PERK,
      activeProfile || undefined,
      null
    );
  }, [callsign, roomId, botsEnabled, biome, isDaily, profile]);

  const handleLaunchStoryChapter = useCallback(
    (chapterId: number, customRoomId?: string) => {
      const ch = getStoryChapter(chapterId);
      if (!ch) return;
      audio.playUiClick();
      setShowRankings(false);
      setShowArmory(false);
      setShowStoryMode(false);
      setShowInvite(false);
      setInvitedBanner(null);
      setMatchResult(null);
      setIsDaily(false);
      setBiome(ch.biome);
      const cleanCallsign = normalizeCallsign(callsign);
      const storyRoom =
        customRoomId?.trim().toUpperCase() ||
        `STORY-CH${ch.id}-${Math.floor(100 + Math.random() * 899)}`;
      const activeProfile =
        profile && normalizeCallsign(profile.callsign) === cleanCallsign
          ? profile
          : readLocalProfile(cleanCallsign);
      setCallsign(cleanCallsign);
      setRoomId(storyRoom);
      modeRef.current = 'playing';
      setMode('playing');
      engineRef.current?.joinMatch(
        cleanCallsign,
        storyRoom,
        botsEnabled,
        ch.biome,
        false,
        activeProfile?.loadout || DEFAULT_LOADOUT,
        activeProfile?.skills || {},
        activeProfile?.equippedSkins,
        activeProfile?.equippedPerk || DEFAULT_TACTICAL_PERK,
        activeProfile || undefined,
        ch.id
      );
    },
    [callsign, botsEnabled, profile]
  );

  const handlePixelQualityChange = useCallback((q: PixelQuality) => {
    audio.playUiClick();
    setPixelQuality(q);
    engineRef.current?.setPixelQuality(q);
  }, []);

  const handleGoreLevelChange = useCallback((g: GoreLevel) => {
    audio.playUiClick();
    setGoreLevel(g);
    engineRef.current?.setGoreLevel(g);
  }, []);

  const handleSensitivityChange = useCallback((v: number) => {
    setSensitivity(v);
    engineRef.current?.setSensitivity(v);
  }, []);

  const handleToggleCrt = useCallback(() => {
    audio.playUiClick();
    setCrtEnabled((prev) => !prev);
  }, []);

  const handleToggleTouchControls = useCallback(() => {
    audio.playUiClick();
    setTouchControls((prev) => !prev);
  }, []);

  const handleToggleMute = useCallback(() => {
    const next = !muted;
    setMuted(next);
    audio.setMuted(next);
    if (!next) audio.playUiClick();
  }, [muted]);

  const handleResume = useCallback(() => {
    audio.playUiClick();
    updateMode('playing');
    engineRef.current?.requestPointerLock();
  }, [updateMode]);

  const handleLeaveMatch = useCallback(() => {
    audio.playUiClick();
    engineRef.current?.disconnect();
    setMatchResult(null);
    updateMode('title');
    engineRef.current?.setPreviewBiome(isDaily ? getDailyChallenge().biome : biome);
  }, [updateMode, biome, isDaily]);

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#12151A]">
      {/* Isolated WebGL Canvas Mount — React state updates never re-create or tear down Three.js */}
      <div ref={canvasMountRef} className="pixel-canvas fixed inset-0 w-full h-full z-0" />

      {/* Optional Zero-GPU-Cost Retro CRT Scanline Overlay */}
      {crtEnabled && <div className="crt-overlay fixed inset-0 z-50" />}

      {/* WebGL graceful fallback */}
      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#12151A] p-6">
          <div className="max-w-md bg-[#161B23] border border-white/15 p-6 text-center space-y-3">
            <h1 className="font-display font-bold text-xl uppercase text-[#F59E0B]">
              IRONBYTE Renderer Notice
            </h1>
            <p className="font-mono-tech text-xs text-[#C8C2B8]">{webglError}</p>
          </div>
        </div>
      )}

      {/* Title Screen Shell */}
      {mode === 'title' && (
        <TitleScreen
          callsign={callsign}
          onCallsignChange={setCallsign}
          roomId={roomId}
          onRoomIdChange={setRoomId}
          biome={biome}
          onBiomeChange={handleBiomeChange}
          isDaily={isDaily}
          onDailyToggle={handleDailyToggle}
          botsEnabled={botsEnabled}
          onBotsToggle={(v) => {
            audio.playUiClick();
            setBotsEnabled(v);
          }}
          pixelQuality={pixelQuality}
          onPixelQualityChange={handlePixelQualityChange}
          crtEnabled={crtEnabled}
          onCrtToggle={handleToggleCrt}
          muted={muted}
          onToggleMute={handleToggleMute}
          onStartMatch={handleStartMatch}
          onOpenRankings={() => {
            audio.playUiClick();
            setShowArmory(false);
            setShowStoryMode(false);
            setShowInvite(false);
            setShowRankings(true);
          }}
          onOpenArmory={() => {
            audio.playUiClick();
            setShowRankings(false);
            setShowStoryMode(false);
            setShowInvite(false);
            setShowArmory(true);
          }}
          onOpenStoryMode={() => {
            audio.playUiClick();
            setShowRankings(false);
            setShowArmory(false);
            setShowInvite(false);
            setShowStoryMode(true);
          }}
          onOpenInvite={() => {
            audio.playUiClick();
            setInviteChapterId(null);
            setShowInvite(true);
          }}
          invitedBanner={invitedBanner}
          onDismissInvite={() => setInvitedBanner(null)}
          onAcceptStoryInvite={(chId, invRoom) => handleLaunchStoryChapter(chId, invRoom)}
          playerProfile={profile}
        />
      )}

      {/* Active Gameplay HUD */}
      {(mode === 'playing' || mode === 'paused') && (
        <GameHud
          hud={hud}
          isPaused={mode === 'paused'}
          touchControls={touchControls}
          onRequestLock={() => engineRef.current?.requestPointerLock()}
          onOpenPause={() => {
            audio.playUiClick();
            updateMode('paused');
          }}
          onOpenInvite={() => {
            audio.playUiClick();
            updateMode('paused');
            setInviteChapterId(hud.storyChapterId);
            setShowInvite(true);
          }}
          onSelectWeaponSlot={(idx) => engineRef.current?.selectWeaponSlot(idx)}
        />
      )}

      {/* Dual-Thumb Mobile Touch Controls */}
      {mode === 'playing' && touchControls && !hud.upgradeDraft.active && (
        <MobileControls hud={hud} engineRef={engineRef} />
      )}

      {/* Between-Wave Tactical Upgrade Draft */}
      {mode === 'playing' && hud.upgradeDraft.active && (
        <UpgradeModal
          draft={hud.upgradeDraft}
          currentUpgrades={hud.upgrades}
          onSelect={(id) => {
            engineRef.current?.chooseUpgrade(id);
            engineRef.current?.requestPointerLock();
          }}
          onReroll={() => {
            audio.playUiClick();
            engineRef.current?.rerollDraft();
          }}
        />
      )}

      {/* Pause Modal */}
      {mode === 'paused' && !showInvite && (
        <PauseModal
          roomId={hud.roomId}
          sensitivity={sensitivity}
          onSensitivityChange={handleSensitivityChange}
          pixelQuality={pixelQuality}
          onPixelQualityChange={handlePixelQualityChange}
          goreLevel={goreLevel}
          onGoreLevelChange={handleGoreLevelChange}
          crtEnabled={crtEnabled}
          onCrtToggle={handleToggleCrt}
          touchControls={touchControls}
          onTouchControlsToggle={handleToggleTouchControls}
          muted={muted}
          onToggleMute={handleToggleMute}
          simulationFrozen={hud.serverPaused || hud.onlineCount <= 1}
          onOpenInvite={() => {
            audio.playUiClick();
            setInviteChapterId(hud.storyChapterId);
            setShowInvite(true);
          }}
          onResume={handleResume}
          onLeaveMatch={handleLeaveMatch}
        />
      )}

      {/* Match End Summary Modal */}
      {mode === 'matchend' && matchResult && (
        <MatchEndModal
          result={matchResult}
          callsign={callsign}
          engineRef={engineRef}
          onNextChapter={(nextId) => handleLaunchStoryChapter(nextId)}
          onLeaveMatch={handleLeaveMatch}
        />
      )}

      {/* Story Mode Campaign Modal */}
      {showStoryMode && (
        <StoryModeModal
          profile={profile}
          roomId={roomId}
          onRoomIdChange={setRoomId}
          onLaunchChapter={(chId, coopRoom) => handleLaunchStoryChapter(chId, coopRoom)}
          onOpenInviteForChapter={(chId, coopRoom) => {
            audio.playUiClick();
            setRoomId(coopRoom);
            setInviteChapterId(chId);
            setShowStoryMode(false);
            setShowInvite(true);
          }}
          onClose={() => {
            audio.playUiClick();
            setShowStoryMode(false);
          }}
        />
      )}

      {/* Co-Op Invite Friends Modal */}
      {showInvite && (
        <InviteModal
          roomId={mode === 'title' ? roomId : hud.roomId}
          biome={mode === 'title' ? (isDaily ? getDailyChallenge().biome : biome) : hud.biome}
          storyChapterId={mode === 'title' ? inviteChapterId : hud.storyChapterId}
          inMatch={mode !== 'title'}
          squad={hud.squad}
          onRoomIdChange={mode === 'title' ? setRoomId : undefined}
          onDeployNow={
            mode === 'title'
              ? () => {
                  if (inviteChapterId) {
                    handleLaunchStoryChapter(inviteChapterId, roomId);
                  } else {
                    handleStartMatch();
                  }
                }
              : undefined
          }
          onClose={() => {
            audio.playUiClick();
            setShowInvite(false);
          }}
        />
      )}

      {/* Armory & Permanent Skill Tree Modal */}
      {showArmory && (
        <ArmoryModal
          callsign={callsign}
          profile={profile}
          onProfileUpdated={applyProfileUpdate}
          onClose={() => {
            audio.playUiClick();
            setShowArmory(false);
          }}
        />
      )}

      {/* Rankings, Daily Challenge & Match History Modal */}
      {showRankings && (
        <RankingsModal
          callsign={callsign}
          onClose={() => {
            audio.playUiClick();
            setShowRankings(false);
          }}
        />
      )}
    </div>
  );
}
