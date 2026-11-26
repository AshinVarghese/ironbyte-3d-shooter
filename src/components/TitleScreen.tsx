import React, { useEffect, useState } from 'react';
import { BookOpen, Coins, Flame, Monitor, Share2, Shield, Trophy, Users, Volume2, VolumeX } from 'lucide-react';
import {
  BIOMES,
  BIOME_LIST,
  DEFAULT_TACTICAL_PERK,
  STORY_CHAPTERS,
  TACTICAL_PERKS,
  getDailyChallenge,
  getStoryChapter,
} from '../../shared/protocol';
import type { BiomeId, PlayerProfileStats } from '../../shared/protocol';
import type { PixelQuality } from '../game/engine';
import { RankBadge } from './RankBadge';

interface LiveRoomInfo {
  id: string;
  biome?: BiomeId;
  isDaily?: boolean;
  humans: number;
  total: number;
  botsEnabled: boolean;
  wave: number;
}

interface TitleScreenProps {
  callsign: string;
  onCallsignChange: (val: string) => void;
  roomId: string;
  onRoomIdChange: (val: string) => void;
  biome: BiomeId;
  onBiomeChange: (b: BiomeId) => void;
  isDaily: boolean;
  onDailyToggle: (v: boolean) => void;
  botsEnabled: boolean;
  onBotsToggle: (val: boolean) => void;
  pixelQuality: PixelQuality;
  onPixelQualityChange: (q: PixelQuality) => void;
  crtEnabled: boolean;
  onCrtToggle: () => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartMatch: () => void;
  onOpenRankings: () => void;
  onOpenArmory: () => void;
  onOpenStoryMode: () => void;
  onOpenInvite: () => void;
  invitedBanner?: { roomId: string; biome: BiomeId; chapterId: number | null } | null;
  onDismissInvite?: () => void;
  onAcceptStoryInvite?: (chapterId: number, roomId: string) => void;
  playerProfile: PlayerProfileStats | null;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  callsign,
  onCallsignChange,
  roomId,
  onRoomIdChange,
  biome,
  onBiomeChange,
  isDaily,
  onDailyToggle,
  botsEnabled,
  onBotsToggle,
  pixelQuality,
  onPixelQualityChange,
  crtEnabled,
  onCrtToggle,
  muted,
  onToggleMute,
  onStartMatch,
  onOpenRankings,
  onOpenArmory,
  onOpenStoryMode,
  onOpenInvite,
  invitedBanner = null,
  onDismissInvite,
  onAcceptStoryInvite,
  playerProfile,
}) => {
  const [rooms, setRooms] = useState<LiveRoomInfo[]>([]);
  const daily = getDailyChallenge();

  useEffect(() => {
    let active = true;
    const loadRooms = async () => {
      try {
        const res = await fetch('/api/rooms');
        if (res.ok && active) {
          const data = (await res.json()) as { rooms: LiveRoomInfo[] };
          setRooms(data.rooms || []);
        }
      } catch {
        // ignore transient errors
      }
    };
    loadRooms();
    const timer = window.setInterval(loadRooms, 6000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Enter') onStartMatch();
        return;
      }
      if (e.key === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStartMatch();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartMatch]);

  const activeBiomeDef = BIOMES[isDaily ? daily.biome : biome];

  return (
    <div
      className="fixed inset-0 z-20 flex flex-col justify-between gap-4 p-4 sm:p-5 md:p-8 overflow-y-auto mobile-scroll-modal pointer-events-auto bg-gradient-to-r from-[#11151B]/92 via-[#11151B]/52 to-transparent"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
      }}
    >
      {/* Top quiet utility row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="flex items-center gap-3 text-xs font-mono-tech text-[#D4CEC3]">
          {playerProfile && (
            <button
              type="button"
              onClick={onOpenRankings}
              className="flex items-center gap-2.5 px-3 py-1.5 bg-[#161B23]/92 border border-white/15 hover:border-[#F59E0B] transition-colors cursor-pointer tabular-nums"
            >
              <RankBadge tier={playerProfile.tier} size={18} />
              <span className="font-semibold text-[#F2EFE9]">{playerProfile.callsign}</span>
              <span className="text-[#989288]">·</span>
              <span className="text-[#F59E0B]">{playerProfile.rp} RP</span>
              <span className="text-[#989288]">·</span>
              <span className="text-[#C8C2B8]">Best W{playerProfile.highestWave || 1}</span>
              <span className="text-[#989288] hidden sm:inline">·</span>
              <span
                className="font-semibold hidden sm:inline"
                style={{
                  color:
                    TACTICAL_PERKS[playerProfile.equippedPerk || DEFAULT_TACTICAL_PERK]?.accent ||
                    '#F59E0B',
                }}
              >
                {TACTICAL_PERKS[playerProfile.equippedPerk || DEFAULT_TACTICAL_PERK]?.name}
              </span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenStoryMode}
            className="flex items-center gap-2 min-h-[38px] px-3 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#161B23]/92 text-[#F2EFE9] border border-[#F59E0B]/55 hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap tabular-nums"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#F59E0B]" />
            Story ({playerProfile?.completedChapters?.length || 0}/{STORY_CHAPTERS.length})
          </button>

          <button
            type="button"
            onClick={onOpenInvite}
            className="flex items-center gap-2 min-h-[38px] px-3 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#161B23]/92 text-[#F2EFE9] border border-[#38BDF8]/50 hover:border-[#38BDF8] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 text-[#38BDF8]" />
            Invite Friends
          </button>

          <button
            type="button"
            onClick={onOpenArmory}
            className="flex items-center gap-2 min-h-[38px] px-3 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#161B23]/92 text-[#F2EFE9] border border-white/18 hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap tabular-nums"
          >
            <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
            Armory
            <span className="inline-flex items-center gap-1 pl-1.5 border-l border-white/15 text-[#F59E0B]">
              <Coins className="w-3 h-3" />
              {playerProfile?.ironCredits ?? 150}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenRankings}
            className="flex items-center gap-2 min-h-[38px] px-3 py-1.5 text-xs font-semibold tracking-wider uppercase bg-[#161B23]/92 text-[#F2EFE9] border border-white/15 hover:border-[#F59E0B] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trophy className="w-3.5 h-3.5 text-[#F59E0B]" />
            Rankings
          </button>

          <button
            type="button"
            onClick={onCrtToggle}
            className={`hidden sm:flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 text-xs font-mono-tech uppercase border transition-colors cursor-pointer whitespace-nowrap ${
              crtEnabled
                ? 'bg-[#1D2530] border-[#38BDF8]/60 text-[#38BDF8]'
                : 'bg-[#161B23]/92 border-white/15 text-[#B4AEA4] hover:text-[#F2EFE9]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            CRT: {crtEnabled ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center p-2 bg-[#161B23]/92 text-[#F2EFE9] border border-white/15 hover:border-[#F59E0B] transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-[#EF4444]" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Left-Aligned Hero Lockup & Co-Op Survivor Setup */}
      <div className="w-full max-w-[520px] space-y-3.5 pointer-events-auto">
        <div className="space-y-1.5">
          <svg
            viewBox="0 0 360 64"
            className="w-full max-w-[300px] sm:max-w-[320px] h-auto"
            aria-label="IRONBYTE"
            shapeRendering="crispEdges"
          >
            <rect x="0" y="8" width="6" height="46" fill="#F59E0B" />
            <rect x="10" y="8" width="3" height="46" fill="#F59E0B" opacity="0.45" />
            <text
              x="24"
              y="47"
              fill="#F2EFE9"
              fontFamily="Chakra Petch, sans-serif"
              fontWeight="700"
              fontSize="48"
              letterSpacing="5"
            >
              IRONBYTE
            </text>
            <rect x="24" y="54" width="142" height="3" fill="#F59E0B" />
            <rect x="172" y="54" width="34" height="3" fill="#B85A3A" />
            <rect x="212" y="54" width="12" height="3" fill="#38BDF8" opacity="0.7" />
          </svg>
          <div className="font-mono-tech text-[11px] uppercase tracking-[0.2em] text-[#F59E0B]">
            Created by Ashin Varghese
          </div>
          <p className="text-xs sm:text-sm text-[#CFC8BC] leading-relaxed max-w-[52ch]">
            Solo or Co-Op open-world voxel survival across 6 destructible 1000m arenas, a 5-chapter Story Campaign, rotating field contracts, and 16 combat upgrades.
          </p>
        </div>

        {/* Incoming Friend Invite Banner (when opened via ?room= invite URL) */}
        {invitedBanner && (
          <div className="bg-[#132230]/95 border border-[#38BDF8]/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 arcade-bevel">
            <div className="font-mono-tech text-xs space-y-0.5 min-w-0">
              <div className="text-[#38BDF8] font-bold uppercase flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Squad Invite Ready · Room {invitedBanner.roomId}
              </div>
              <div className="text-[#D4CEC3] text-[11px]">
                {invitedBanner.chapterId
                  ? `Story Ch.0${invitedBanner.chapterId}: ${getStoryChapter(invitedBanner.chapterId)?.title || ''}`
                  : `Map: ${BIOMES[invitedBanner.biome]?.name || 'Dust Citadel'}`}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {invitedBanner.chapterId && onAcceptStoryInvite ? (
                <button
                  type="button"
                  onClick={() => onAcceptStoryInvite(invitedBanner.chapterId!, invitedBanner.roomId)}
                  className="min-h-[36px] px-3 py-1.5 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0D1015] font-mono-tech text-xs font-bold uppercase cursor-pointer"
                >
                  Join Story Co-Op
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onStartMatch}
                  className="min-h-[36px] px-3 py-1.5 bg-[#38BDF8] hover:bg-[#7DD3FC] text-[#0D1015] font-mono-tech text-xs font-bold uppercase cursor-pointer"
                >
                  Join Squad
                </button>
              )}
              {onDismissInvite && (
                <button
                  type="button"
                  onClick={onDismissInvite}
                  className="min-h-[36px] px-2 text-xs font-mono-tech text-[#989288] hover:text-[#F2EFE9] cursor-pointer"
                >
                  Dismiss
                </button>
              )}
            </div>
          </div>
        )}

        {/* Compact Deployment Panel */}
        <div className="bg-[#151A22]/94 border border-white/15 p-3.5 sm:p-5 space-y-3.5 arcade-bevel">
          {/* 3-Way Mode Switch: Standard Siege | Story Mode | Daily 2x */}
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => onDailyToggle(false)}
              className={`px-2.5 py-2 text-left border transition-colors cursor-pointer ${
                !isDaily
                  ? 'bg-[#1D2430] border-[#F59E0B] text-[#F2EFE9]'
                  : 'bg-[#0D1015] border-white/12 text-[#A8A298] hover:border-white/30'
              }`}
            >
              <div className="font-mono-tech text-[9px] sm:text-[10px] uppercase tracking-wider text-[#F59E0B]">
                Siege
              </div>
              <div className="font-display font-bold text-xs sm:text-sm truncate">6 Maps</div>
            </button>

            <button
              type="button"
              onClick={onOpenStoryMode}
              className="px-2.5 py-2 text-left border bg-[#1B1926] border-[#A855F7]/55 hover:border-[#A855F7] text-[#F2EFE9] transition-colors cursor-pointer"
            >
              <div className="font-mono-tech text-[9px] sm:text-[10px] uppercase tracking-wider text-[#C084FC] flex items-center gap-1">
                <BookOpen className="w-3 h-3 shrink-0" />
                <span>Story</span>
              </div>
              <div className="font-display font-bold text-xs sm:text-sm truncate">5 Chapters</div>
            </button>

            <button
              type="button"
              onClick={() => {
                onDailyToggle(true);
                onBiomeChange(daily.biome);
              }}
              className={`px-2.5 py-2 text-left border transition-colors cursor-pointer ${
                isDaily
                  ? 'bg-[#261A18] border-[#F97316] text-[#F2EFE9]'
                  : 'bg-[#0D1015] border-white/12 text-[#A8A298] hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between font-mono-tech text-[9px] sm:text-[10px] uppercase tracking-wider text-[#F97316]">
                <span className="inline-flex items-center gap-0.5">
                  <Flame className="w-3 h-3" />
                  Daily
                </span>
                <span className="font-bold">2x</span>
              </div>
              <div className="font-display font-bold text-xs sm:text-sm truncate">{daily.title}</div>
            </button>
          </div>

          {/* 6-Map Biome Selector (or Daily Challenge Details) */}
          {isDaily ? (
            <div className="bg-[#0D1015] border border-[#F97316]/35 px-3 py-2 font-mono-tech text-[11px] space-y-0.5">
              <div className="text-[#F97316] font-semibold">
                {daily.dateKey} · {BIOMES[daily.biome].name}
              </div>
              <div className="text-[#C8C2B8]">{daily.subtitle}</div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#A8A298]">
                <span>Arena Map ({BIOME_LIST.length} Sectors)</span>
                <span className="truncate text-right" style={{ color: activeBiomeDef.accent }}>
                  {activeBiomeDef.subtitle}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {BIOME_LIST.map((bId) => {
                  const bDef = BIOMES[bId];
                  const active = biome === bId;
                  return (
                    <button
                      key={bId}
                      type="button"
                      onClick={() => onBiomeChange(bId)}
                      className={`min-h-[38px] py-1.5 px-2.5 text-left font-mono-tech uppercase border transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                        active
                          ? 'bg-[#1D2430] text-[#F2EFE9] font-bold'
                          : 'bg-[#0D1015] border-white/12 text-[#A8A298] hover:text-[#F2EFE9]'
                      }`}
                      style={{
                        borderColor: active ? bDef.accent : undefined,
                      }}
                    >
                      <span className="text-[11px] truncate">{bDef.name.split(' ')[0]}</span>
                      <span
                        className="w-2 h-2 shrink-0"
                        style={{ backgroundColor: bDef.accent, opacity: active ? 1 : 0.45 }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Callsign & Squad Room + Quick Invite */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
            <label className="block space-y-1">
              <span className="text-[11px] font-mono-tech uppercase tracking-wider text-[#A8A298]">
                Callsign
              </span>
              <input
                type="text"
                value={callsign}
                maxLength={14}
                onChange={(e) => onCallsignChange(e.target.value.toUpperCase())}
                placeholder="OPERATIVE"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#0D1015] border border-white/15 text-sm font-mono-tech font-semibold text-[#F2EFE9] focus:outline-none focus:border-[#F59E0B]"
              />
            </label>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-mono-tech uppercase tracking-wider text-[#A8A298]">
                <span>{isDaily ? 'Daily Squad Room' : 'Co-Op Squad Room'}</span>
                {!isDaily && (
                  <button
                    type="button"
                    onClick={onOpenInvite}
                    className="text-[10px] text-[#38BDF8] hover:text-[#7DD3FC] font-bold cursor-pointer"
                  >
                    + Invite
                  </button>
                )}
              </div>
              <input
                type="text"
                value={isDaily ? `DAILY-${daily.dateKey.slice(5)}` : roomId}
                disabled={isDaily}
                maxLength={18}
                onChange={(e) => onRoomIdChange(e.target.value.toUpperCase())}
                placeholder="CITADEL-1"
                className="w-full min-h-[40px] px-3 py-1.5 bg-[#0D1015] border border-white/15 text-sm font-mono-tech font-semibold text-[#F2EFE9] focus:outline-none focus:border-[#F59E0B] disabled:opacity-65"
              />
            </div>
          </div>

          {rooms.length > 0 && !isDaily && (
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono-tech text-[#B2ACA2]">
              <span className="text-[#88827A]">Live Squads:</span>
              {rooms.slice(0, 3).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    onRoomIdChange(r.id);
                    if (r.biome) onBiomeChange(r.biome);
                  }}
                  className={`px-2 py-1 border text-[11px] cursor-pointer transition-colors ${
                    roomId === r.id
                      ? 'border-[#F59E0B] text-[#F59E0B] bg-[#F59E0B]/10'
                      : 'border-white/12 text-[#D4CEC3] hover:border-white/30'
                  }`}
                >
                  {r.id} · W{r.wave} ({r.humans}P)
                </button>
              ))}
            </div>
          )}

          {/* Pixel Resolution + Solo vs Squad AI Mode */}
          <div className="flex flex-wrap items-end justify-between gap-2.5">
            <div className="space-y-1">
              <span className="block text-[10px] font-mono-tech uppercase tracking-wider text-[#A8A298]">
                Pixel Resolution
              </span>
              <div className="flex items-center bg-[#0D1015] border border-white/12 p-0.5">
                {(['retro', 'arcade', 'crisp', 'ultra'] as PixelQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onPixelQualityChange(q)}
                    className={`min-h-[34px] px-2 py-1 text-[11px] font-mono-tech uppercase cursor-pointer transition-colors whitespace-nowrap ${
                      pixelQuality === q
                        ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                        : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                    }`}
                  >
                    {q === 'retro' ? '480p' : q === 'arcade' ? '720p' : q === 'crisp' ? '1080p' : 'Native'}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] font-mono-tech uppercase tracking-wider text-[#A8A298]">
                Squad Mode
              </span>
              <button
                type="button"
                onClick={() => onBotsToggle(!botsEnabled)}
                className={`min-h-[38px] px-3 py-1.5 text-[11px] font-mono-tech uppercase border cursor-pointer transition-colors whitespace-nowrap ${
                  botsEnabled
                    ? 'bg-[#1D2824] border-[#58B368]/60 text-[#A7F3B5]'
                    : 'bg-[#0D1015] border-white/15 text-[#D4CEC3]'
                }`}
              >
                {botsEnabled ? 'Squad + AI Guards' : '1vMany / Co-Op'}
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onStartMatch}
            className="w-full min-h-[48px] py-3 px-5 bg-[#F59E0B] hover:bg-[#FBBF24] active:translate-y-px text-[#11151B] font-display font-bold text-base tracking-widest uppercase transition-colors cursor-pointer"
          >
            {isDaily ? `Deploy Daily · ${daily.title}` : `Deploy to ${activeBiomeDef.name}`}
          </button>
        </div>
      </div>

      {/* Single flat control-hint + developer credit line */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tech text-[#C8C2B8]">
        <span className="hidden md:inline">
          WASD Move · Shift+C Slide · Space Jump · LMB Fire · RMB Aim · R Reload · Q Overdrive · E Fortify/Revive · V/F Guard · G Frag · I Inspect · 1-4 Weapons
        </span>
        <span className="md:hidden text-[#A8A298]">
          Left Thumb Move · Right Thumb Aim &amp; Fire · Tap Weapons to Switch
        </span>
        <span className="text-[#989288] whitespace-nowrap">
          IRONBYTE · Developed by Ashin Varghese
        </span>
      </div>
    </div>
  );
};
