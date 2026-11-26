import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Coins,
  Crosshair,
  Crown,
  Gamepad2,
  Maximize2,
  Minimize2,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  Share2,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getStoryChapter } from '../../shared/protocol';
import { audio } from '../game/audio';
import type {
  GoreLevel,
  IronbyteEngine,
  KillcamPlaybackState,
  MatchEndPayload,
  PixelQuality,
} from '../game/engine';
import { RankBadge, RankProgressBar } from './RankBadge';

interface PauseModalProps {
  roomId?: string;
  sensitivity: number;
  onSensitivityChange: (v: number) => void;
  pixelQuality: PixelQuality;
  onPixelQualityChange: (q: PixelQuality) => void;
  goreLevel: GoreLevel;
  onGoreLevelChange: (g: GoreLevel) => void;
  crtEnabled: boolean;
  onCrtToggle: () => void;
  touchControls: boolean;
  onTouchControlsToggle: () => void;
  muted: boolean;
  onToggleMute: () => void;
  simulationFrozen?: boolean;
  onOpenInvite?: () => void;
  onResume: () => void;
  onLeaveMatch: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  roomId,
  sensitivity,
  onSensitivityChange,
  pixelQuality,
  onPixelQualityChange,
  goreLevel,
  onGoreLevelChange,
  crtEnabled,
  onCrtToggle,
  touchControls,
  onTouchControlsToggle,
  muted,
  onToggleMute,
  simulationFrozen = true,
  onOpenInvite,
  onResume,
  onLeaveMatch,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0B0E13]/78 pointer-events-auto">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto mobile-scroll-modal bg-[#151A22] border border-white/18 p-5 sm:p-6 space-y-4 sm:space-y-5 arcade-bevel">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/12 pb-3">
          <div>
            <h2 className="font-display font-bold text-xl tracking-widest uppercase text-[#F2EFE9]">
              Match Paused
            </h2>
            <div className="font-mono-tech text-[10px] uppercase tracking-wider mt-0.5 text-[#58B368]">
              {simulationFrozen
                ? touchControls
                  ? 'Simulation Frozen · Tap Resume Below'
                  : 'Simulation Frozen · Press Esc or P to Resume'
                : 'Co-Op Live · Squadmates Still Active'}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCrtToggle}
              className={`flex items-center gap-1.5 px-2.5 py-1 border text-xs font-mono-tech cursor-pointer ${
                crtEnabled
                  ? 'bg-[#1D2530] border-[#38BDF8]/60 text-[#38BDF8]'
                  : 'bg-[#0D1015] border-white/15 text-[#B4AEA4] hover:border-[#F59E0B]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              CRT {crtEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-[#0D1015] border border-white/15 text-xs font-mono-tech text-[#F2EFE9] hover:border-[#F59E0B] cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-[#EF4444]" /> : <Volume2 className="w-3.5 h-3.5" />}
              {muted ? 'Muted' : 'Audio'}
            </button>
          </div>
        </div>

        {/* Mouse Sensitivity */}
        <label className="block space-y-2">
          <div className="flex justify-between font-mono-tech text-xs text-[#C8C2B8]">
            <span>Aim Sensitivity</span>
            <span className="text-[#F59E0B]">{sensitivity.toFixed(2)}x</span>
          </div>
          <input
            type="range"
            min="0.35"
            max="2.2"
            step="0.05"
            value={sensitivity}
            onChange={(e) => onSensitivityChange(parseFloat(e.target.value))}
            className="w-full accent-[#F59E0B] cursor-pointer"
          />
        </label>

        {/* Pixel Resolution */}
        <div className="space-y-1.5">
          <div className="font-mono-tech text-xs text-[#C8C2B8]">Pixel Render Resolution</div>
          <div className="grid grid-cols-4 gap-1 bg-[#0D1015] border border-white/12 p-1">
            {(['retro', 'arcade', 'crisp', 'ultra'] as PixelQuality[]).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onPixelQualityChange(q)}
                className={`py-1.5 text-[11px] font-mono-tech uppercase cursor-pointer transition-colors ${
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

        {/* Gore & Dismemberment Intensity */}
        <div className="space-y-1.5">
          <div className="font-mono-tech text-xs text-[#C8C2B8]">Gore &amp; Dismemberment</div>
          <div className="grid grid-cols-2 gap-1.5 bg-[#0D1015] border border-white/12 p-1">
            {(['extreme', 'reduced'] as GoreLevel[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => onGoreLevelChange(g)}
                className={`py-1.5 text-xs font-mono-tech uppercase cursor-pointer transition-colors ${
                  goreLevel === g
                    ? g === 'extreme'
                      ? 'bg-[#DC2626] text-[#F2EFE9] font-bold'
                      : 'bg-[#F59E0B] text-[#11151B] font-bold'
                    : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                }`}
              >
                {g === 'extreme' ? 'Extreme (Full Gibs)' : 'Reduced'}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Touch Controls Toggle */}
        <div className="flex items-center justify-between gap-3 bg-[#0D1015] border border-white/12 px-3 py-2">
          <div className="flex items-center gap-2 font-mono-tech text-xs text-[#C8C2B8]">
            <Gamepad2 className="w-4 h-4 text-[#F59E0B]" />
            <span>On-Screen Touch Controls</span>
          </div>
          <button
            type="button"
            onClick={onTouchControlsToggle}
            className={`min-h-[36px] px-3 py-1 text-xs font-mono-tech uppercase font-bold border cursor-pointer transition-colors ${
              touchControls
                ? 'bg-[#F59E0B] border-[#F59E0B] text-[#11151B]'
                : 'bg-[#151A22] border-white/15 text-[#B4AEA4] hover:text-[#F2EFE9]'
            }`}
          >
            {touchControls ? 'ON (Mobile)' : 'OFF (Desktop)'}
          </button>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2.5 pt-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[46px] py-3 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] font-display font-bold text-sm tracking-widest uppercase cursor-pointer"
          >
            Resume Defense
          </button>
          {onOpenInvite && (
            <button
              type="button"
              onClick={onOpenInvite}
              className="w-full min-h-[44px] py-2.5 bg-[#1D2430] hover:bg-[#252E3D] border border-[#38BDF8]/50 text-[#F2EFE9] font-mono-tech text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-[#38BDF8]" />
              Invite Friends{roomId ? ` · ${roomId}` : ''}
            </button>
          )}
          <button
            type="button"
            onClick={onLeaveMatch}
            className="w-full min-h-[44px] py-2.5 bg-[#0D1015] hover:bg-[#1E242E] border border-white/15 text-[#D4CEC3] font-mono-tech text-xs uppercase tracking-wider cursor-pointer"
          >
            Leave to Title Screen
          </button>
        </div>

        <div className="text-center font-mono-tech text-[10px] uppercase tracking-widest text-[#8F897F] pt-1 border-t border-white/10">
          IRONBYTE · Developed by Ashin Varghese
        </div>
      </div>
    </div>
  );
};

interface MatchEndModalProps {
  result: MatchEndPayload;
  callsign: string;
  engineRef?: React.RefObject<IronbyteEngine | null>;
  onNextChapter?: (chapterId: number) => void;
  onLeaveMatch: () => void;
}

export const MatchEndModal: React.FC<MatchEndModalProps> = ({
  result,
  callsign,
  engineRef,
  onNextChapter,
  onLeaveMatch,
}) => {
  const [countdown, setCountdown] = useState(Math.ceil(result.nextRoundIn));
  const [fullscreenKillcam, setFullscreenKillcam] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const killcam = result.killcam ?? null;

  const [kcState, setKcState] = useState<KillcamPlaybackState>({
    available: Boolean(killcam),
    playing: Boolean(killcam),
    time: 0,
    duration: killcam?.duration ?? 0,
    impactTime: killcam?.impactTime ?? 0,
    speed: 1,
    impactFlash: 0,
    inSlowMo: false,
  });

  useEffect(() => {
    setCountdown(Math.ceil(result.nextRoundIn));
    const t = window.setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [result]);

  // Drive live 3D Killcam playback on engine while MatchEndModal is mounted
  useEffect(() => {
    const engine = engineRef?.current;
    if (!engine || !killcam) return;

    const unsub = engine.subscribeKillcam((next) => setKcState(next));
    engine.startKillcamPlayback(true);

    return () => {
      unsub();
      engine.attachKillcamPreviewCanvas(null);
      engine.stopKillcamPlayback();
    };
  }, [engineRef, killcam]);

  // Attach/detach inline 2D preview canvas depending on whether Fullscreen POV mode is active
  useEffect(() => {
    const engine = engineRef?.current;
    if (!engine || !killcam) return;
    if (fullscreenKillcam) {
      engine.attachKillcamPreviewCanvas(null);
    } else {
      engine.attachKillcamPreviewCanvas(previewCanvasRef.current);
    }
    return () => {
      engine.attachKillcamPreviewCanvas(null);
    };
  }, [engineRef, killcam, fullscreenKillcam]);

  // Allow Escape to exit Fullscreen Killcam back to Match Summary
  useEffect(() => {
    if (!fullscreenKillcam) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        setFullscreenKillcam(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fullscreenKillcam]);

  const waveReached = Math.max(1, result.waveReached || 1);
  const storyChapter = result.storyChapterId ? getStoryChapter(result.storyChapterId) : null;
  const nextChapter = result.nextChapterId ? getStoryChapter(result.nextChapterId) : null;
  const strongDefense = Boolean(result.storyVictory) || waveReached >= 4;

  // Determine Match MVP by highest composite score (kills weighted heavily, then headshots & breaches)
  const scoreForRow = (r: MatchEndPayload['scoreboard'][number]) =>
    r.kills * 100 + r.headshots * 25 + r.blocksDestroyed * 10 - r.deaths * 15;

  const mvpRow =
    result.scoreboard.length > 0
      ? result.scoreboard.reduce((best, cur) => {
          const curScore = scoreForRow(cur);
          const bestScore = scoreForRow(best);
          if (curScore !== bestScore) return curScore > bestScore ? cur : best;
          if (cur.kills !== best.kills) return cur.kills > best.kills ? cur : best;
          return cur.headshots > best.headshots ? cur : best;
        }, result.scoreboard[0])
      : null;

  const mvpIsSelf = Boolean(mvpRow && mvpRow.callsign === callsign.toUpperCase());

  const handleTogglePlay = () => {
    audio.playUiClick();
    engineRef?.current?.setKillcamPlaying(!kcState.playing);
  };

  const handleReplay = () => {
    audio.playUiClick();
    engineRef?.current?.replayKillcam();
  };

  const handleToggleSpeed = () => {
    audio.playUiClick();
    engineRef?.current?.setKillcamSpeed(kcState.speed === 1 ? 0.5 : 1);
  };

  const handleSeek = (val: number) => {
    engineRef?.current?.seekKillcam(val);
  };

  const kcDuration = Math.max(0.01, kcState.duration || killcam?.duration || 1);
  const kcPct = Math.min(100, Math.max(0, (kcState.time / kcDuration) * 100));
  const impactPct = Math.min(98, Math.max(2, ((kcState.impactTime || killcam?.impactTime || 0) / kcDuration) * 100));

  // Fullscreen Cinema Killcam View (100% unobstructed 3D WebGL viewport + compact bottom dock)
  if (fullscreenKillcam && killcam) {
    return (
      <div className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between p-4 sm:p-6">
        {/* Crimson Impact Vignette Border */}
        {kcState.impactFlash > 0.04 && (
          <div
            className="fixed inset-0 pointer-events-none border-8 border-[#EF4444]"
            style={{
              opacity: kcState.impactFlash * 0.75,
              boxShadow: 'inset 0 0 90px rgba(239, 68, 68, 0.55)',
            }}
          />
        )}

        {/* Top Broadcast Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
          <div className="bg-[#0D1015]/92 border border-[#EF4444]/60 px-3.5 py-2 flex items-center gap-3 arcade-bevel">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-[#DC2626] text-[#F2EFE9] font-mono-tech text-[10px] font-extrabold tracking-widest uppercase">
              <Video className="w-3 h-3" />
              FINAL KILLCAM
            </span>
            <div className="font-mono-tech text-xs text-[#F2EFE9] uppercase tracking-wider">
              PERSPECTIVE: <span className="text-[#F59E0B] font-bold">{killcam.killerName}</span>
            </div>
            <span className="hidden sm:inline font-mono-tech text-[10px] uppercase text-[#A8A298] border-l border-white/15 pl-3">
              {killcam.evolutionLabel} · {killcam.distanceMeters}M · -{killcam.damageAmount} HP
            </span>
          </div>

          <div className="flex items-center gap-2">
            {(kcState.inSlowMo || kcState.speed === 0.5) && (
              <div className="px-2.5 py-1.5 bg-[#0D1015]/92 border border-[#F59E0B]/60 font-mono-tech text-[11px] font-bold uppercase tracking-widest text-[#F59E0B]">
                SLOW-MO
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                audio.playUiClick();
                setFullscreenKillcam(false);
              }}
              className="min-h-[38px] px-3.5 py-1.5 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] font-display font-bold text-xs tracking-widest uppercase inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              Back to Summary
            </button>
          </div>
        </div>

        {/* Center Predator Targeting Reticle */}
        <div className="flex items-center justify-center pointer-events-none">
          <div className="relative w-16 h-16 flex items-center justify-center opacity-55">
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-[#EF4444]" />
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-[#EF4444]" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-[#EF4444]" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-[#EF4444]" />
            <Crosshair className="w-5 h-5 text-[#EF4444]" />
          </div>
        </div>

        {/* Unified Bottom Killcam Control Dock */}
        <div className="w-full max-w-2xl mx-auto bg-[#0D1015]/94 border border-white/18 px-4 py-3 space-y-2.5 pointer-events-auto arcade-bevel">
          {/* Interactive Scrubber */}
          <div className="relative h-4 flex items-center">
            <div className="w-full h-1.5 bg-white/14 relative overflow-hidden">
              <div
                className="h-full bg-[#EF4444]"
                style={{ width: `${kcPct}%` }}
              />
            </div>
            {/* Fatal Impact Tick */}
            <div
              className="absolute top-0.5 bottom-0.5 w-0.5 bg-[#F59E0B] pointer-events-none"
              style={{ left: `${impactPct}%` }}
              title="Fatal Impact"
            />
            <input
              type="range"
              min={0}
              max={kcDuration}
              step={0.02}
              value={kcState.time}
              onChange={(e) => handleSeek(parseFloat(e.target.value))}
              aria-label="Killcam timeline"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTogglePlay}
                className="min-h-[34px] px-3 py-1 bg-[#1D2430] hover:bg-[#273142] border border-white/15 text-[#F2EFE9] inline-flex items-center gap-1.5 uppercase cursor-pointer"
              >
                {kcState.playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {kcState.playing ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={handleReplay}
                className="min-h-[34px] px-3 py-1 bg-[#151A22] hover:bg-[#1E242E] border border-white/15 text-[#DCD6CC] inline-flex items-center gap-1.5 uppercase cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Replay
              </button>
              <button
                type="button"
                onClick={handleToggleSpeed}
                className={`min-h-[34px] px-2.5 py-1 border uppercase cursor-pointer ${
                  kcState.speed === 0.5
                    ? 'bg-[#F59E0B] border-[#F59E0B] text-[#11151B] font-bold'
                    : 'bg-[#151A22] border-white/15 text-[#DCD6CC] hover:border-[#F59E0B]'
                }`}
              >
                {kcState.speed === 0.5 ? '0.5x' : '1.0x'}
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] tabular-nums text-[#C8C2B8]">
              <span className="text-[#F59E0B] uppercase">Target: {callsign.toUpperCase()}</span>
              <span>
                {kcState.time.toFixed(1)}s / {kcDuration.toFixed(1)}s
              </span>
              <span className="text-[#8F897F]">Next in {countdown}s</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0B0E13]/82 pointer-events-auto">
      <div className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto mobile-scroll-modal bg-[#151A22] border border-white/18 p-5 sm:p-6 space-y-4 sm:space-y-5 arcade-bevel">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-4">
          <div>
            <div className="font-mono-tech text-xs uppercase tracking-widest text-[#A8A298]">
              {storyChapter
                ? `Story Campaign Ch.0${storyChapter.id} · ${storyChapter.title}`
                : `Wave ${waveReached} Reached · Match MVP: ${mvpRow?.callsign || result.winnerName}`}
            </div>
            <h2
              className={`font-display font-bold text-2xl sm:text-3xl tracking-wider uppercase ${
                result.storyVictory
                  ? 'text-[#58B368]'
                  : strongDefense
                  ? 'text-[#F59E0B]'
                  : 'text-[#F2EFE9]'
              }`}
            >
              {result.storyVictory
                ? `Chapter 0${storyChapter?.id || ''} Cleared!`
                : strongDefense
                ? `Strong Defense · Wave ${waveReached}`
                : `Squad Overrun · Wave ${waveReached}`}
            </h2>
          </div>

          <div className="flex items-center gap-5 font-mono-tech tabular-nums">
            <div className="text-right">
              <div className="text-[11px] text-[#A8A298] uppercase">Iron Credits</div>
              <div className="inline-flex items-center gap-1.5 text-xl font-bold text-[#F59E0B]">
                <Coins className="w-4 h-4" />+{result.yourCreditsEarned ?? 0}
              </div>
              <div className="text-[10px] text-[#8F897F]">Balance: {result.newCredits ?? 0}c</div>
            </div>

            <div className="text-right border-l border-white/12 pl-5">
              <div className="text-[11px] text-[#A8A298] uppercase">Rank Update</div>
              <div
                className={`text-2xl font-bold ${
                  result.yourRpDelta >= 0 ? 'text-[#58B368]' : 'text-[#EF4444]'
                }`}
              >
                {result.yourRpDelta >= 0 ? `+${result.yourRpDelta}` : result.yourRpDelta} RP
              </div>
            </div>
          </div>
        </div>

        {/* Match MVP Achievement Highlight Banner */}
        {mvpRow && (
          <div className="bg-[#1B1810] border border-[#F59E0B]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-[#F59E0B]/18 border border-[#F59E0B]/70 flex items-center justify-center shrink-0">
                <Crown className="w-5 h-5 text-[#F59E0B]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#F59E0B] text-[#11151B] font-mono-tech text-[10px] font-extrabold tracking-widest uppercase">
                    MVP
                  </span>
                  <span className="font-mono-tech text-[10px] uppercase tracking-widest text-[#FBBF24]">
                    {mvpIsSelf ? 'You Dominated The Sector' : 'Match Most Valuable Operative'}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <RankBadge tier={mvpRow.tier} size={18} />
                  <span className="font-display font-bold text-lg tracking-wider uppercase text-[#F2EFE9] truncate">
                    {mvpRow.callsign}
                  </span>
                  {mvpRow.isBot && (
                    <span className="font-mono-tech text-[10px] uppercase text-[#38BDF8]">ALLY AI</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 font-mono-tech text-xs tabular-nums">
              <div className="text-right">
                <div className="text-[10px] uppercase text-[#A8A298]">Slain</div>
                <div className="text-base font-bold text-[#F59E0B]">{mvpRow.kills}</div>
              </div>
              <div className="text-right border-l border-white/10 pl-3">
                <div className="text-[10px] uppercase text-[#A8A298]">Crits</div>
                <div className="text-base font-bold text-[#F2EFE9]">{mvpRow.headshots}</div>
              </div>
              <div className="text-right border-l border-white/10 pl-3">
                <div className="text-[10px] uppercase text-[#A8A298]">Score</div>
                <div className="text-base font-bold text-[#58B368]">{Math.max(0, scoreForRow(mvpRow))}</div>
              </div>
            </div>
          </div>
        )}

        {/* Final Killcam Playback Module (Enemy Perspective) */}
        {killcam && (
          <div className="bg-[#0D1015] border border-[#EF4444]/45 overflow-hidden">
            {/* Killcam Top Meta Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/10 bg-[#171217]">
              <div className="flex items-center gap-2.5 flex-wrap min-w-0">
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#DC2626] text-[#F2EFE9] font-mono-tech text-[10px] font-extrabold tracking-widest uppercase">
                  <Video className="w-3 h-3" />
                  KILLCAM
                </span>
                <span className="font-mono-tech text-xs uppercase tracking-wider text-[#F2EFE9] truncate">
                  ELIMINATED BY <span className="text-[#F59E0B] font-bold">{killcam.killerName}</span>
                </span>
                <span className="font-mono-tech text-[10px] uppercase text-[#A8A298]">
                  {killcam.evolutionLabel} · {killcam.distanceMeters}M · -{killcam.damageAmount} HP
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  audio.playUiClick();
                  setFullscreenKillcam(true);
                }}
                className="px-2.5 py-1 bg-[#1D2430] hover:bg-[#273142] border border-white/15 font-mono-tech text-[10px] font-bold uppercase tracking-wider text-[#F2EFE9] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3 h-3 text-[#F59E0B]" />
                Fullscreen POV
              </button>
            </div>

            {/* Live 3D Enemy-POV Canvas Viewport */}
            <div
              className="relative w-full aspect-video max-h-[260px] bg-[#080A0E] overflow-hidden cursor-pointer select-none"
              onClick={handleTogglePlay}
            >
              <canvas
                ref={previewCanvasRef}
                width={640}
                height={360}
                className="w-full h-full object-cover block"
              />

              {/* Subtle Predator HUD Overlay */}
              <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2 py-0.5 bg-[#0D1015]/80 border border-[#EF4444]/50 font-mono-tech text-[10px] uppercase tracking-widest text-[#FCA5A5]">
                    ENEMY POV · WAVE {killcam.wave}
                  </span>
                  {(kcState.inSlowMo || kcState.speed === 0.5) && (
                    <span className="px-2 py-0.5 bg-[#0D1015]/85 border border-[#F59E0B]/60 font-mono-tech text-[10px] font-bold uppercase tracking-widest text-[#F59E0B]">
                      SLOW-MO
                    </span>
                  )}
                </div>

                {/* Center Reticle */}
                <div className="self-center opacity-50">
                  <Crosshair className="w-5 h-5 text-[#EF4444]" />
                </div>

                <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-wider text-[#E5DFD5]">
                  <span className="px-1.5 py-0.5 bg-[#0D1015]/78">
                    TARGET: <span className="text-[#F59E0B]">{callsign.toUpperCase()}</span>
                  </span>
                  {!kcState.playing && (
                    <span className="px-2 py-0.5 bg-[#0D1015]/85 border border-white/20 text-[#F2EFE9]">
                      PAUSED · CLICK TO RESUME
                    </span>
                  )}
                </div>
              </div>

              {/* Crimson Fatal Impact Flash Border */}
              {kcState.impactFlash > 0.04 && (
                <div
                  className="absolute inset-0 pointer-events-none border-4 border-[#EF4444]"
                  style={{
                    opacity: kcState.impactFlash * 0.85,
                    boxShadow: 'inset 0 0 42px rgba(239, 68, 68, 0.55)',
                  }}
                />
              )}
            </div>

            {/* Playback Transport & Scrubber Bar */}
            <div className="px-3.5 py-2.5 bg-[#11151C] border-t border-white/10 space-y-2">
              <div className="relative h-3.5 flex items-center">
                <div className="w-full h-1.5 bg-white/12 relative overflow-hidden">
                  <div
                    className="h-full bg-[#EF4444]"
                    style={{ width: `${kcPct}%` }}
                  />
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-[#F59E0B] pointer-events-none"
                  style={{ left: `${impactPct}%` }}
                  title="Fatal Hit"
                />
                <input
                  type="range"
                  min={0}
                  max={kcDuration}
                  step={0.02}
                  value={kcState.time}
                  onChange={(e) => handleSeek(parseFloat(e.target.value))}
                  aria-label="Killcam timeline scrubber"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-[11px]">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    className="px-2.5 py-1 bg-[#1D2430] hover:bg-[#273142] border border-white/15 text-[#F2EFE9] inline-flex items-center gap-1 uppercase cursor-pointer"
                  >
                    {kcState.playing ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {kcState.playing ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={handleReplay}
                    className="px-2.5 py-1 bg-[#0D1015] hover:bg-[#1B212B] border border-white/15 text-[#DCD6CC] inline-flex items-center gap-1 uppercase cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleSpeed}
                    className={`px-2 py-1 border uppercase cursor-pointer ${
                      kcState.speed === 0.5
                        ? 'bg-[#F59E0B] border-[#F59E0B] text-[#11151B] font-bold'
                        : 'bg-[#0D1015] border-white/15 text-[#DCD6CC] hover:border-[#F59E0B]'
                    }`}
                  >
                    {kcState.speed === 0.5 ? '0.5x' : '1.0x'}
                  </button>
                </div>

                <div className="flex items-center gap-2.5 tabular-nums text-[#A8A298]">
                  <span className="inline-flex items-center gap-1 text-[10px] uppercase text-[#F59E0B]">
                    <span className="inline-block w-1.5 h-2.5 bg-[#F59E0B]" />
                    Fatal Hit
                  </span>
                  <span className="text-[#E5DFD5]">
                    {kcState.time.toFixed(1)}s / {kcDuration.toFixed(1)}s
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Rank Progress */}
        <div className="bg-[#0D1015] border border-white/12 p-4">
          <RankProgressBar rp={result.newRp} />
        </div>

        {/* Final Squad Scoreboard */}
        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono-tech text-xs tabular-nums">
            <thead className="text-[#8F897F] border-b border-white/12">
              <tr>
                <th className="py-1.5 font-medium">#</th>
                <th className="py-1.5 font-medium">Squad Member</th>
                <th className="py-1.5 font-medium text-right">Slain</th>
                <th className="py-1.5 font-medium text-right">Downs</th>
                <th className="py-1.5 font-medium text-right">Crits</th>
                <th className="py-1.5 font-medium text-right">Breached</th>
                <th className="py-1.5 font-medium text-right">RP Delta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/8">
              {result.scoreboard.map((row, idx) => {
                const isSelf = row.callsign === callsign.toUpperCase();
                const isMvp = Boolean(mvpRow && row.id === mvpRow.id);
                return (
                  <tr
                    key={row.id}
                    className={
                      isMvp
                        ? 'bg-[#F59E0B]/16 text-[#F2EFE9] border-l-2 border-[#F59E0B]'
                        : isSelf
                        ? 'bg-[#F59E0B]/10 text-[#F2EFE9]'
                        : 'text-[#DCD6CC]'
                    }
                  >
                    <td className="py-2 pl-2 text-[#8F897F]">{idx + 1}</td>
                    <td className="py-2 font-semibold flex items-center gap-2 flex-wrap">
                      <RankBadge tier={row.tier} size={16} />
                      <span>{row.callsign}</span>
                      {isMvp && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-[#F59E0B] text-[#11151B] text-[9px] font-extrabold tracking-widest uppercase">
                          <Crown className="w-2.5 h-2.5" />
                          MVP
                        </span>
                      )}
                      {row.isBot && <span className="text-[10px] text-[#38BDF8]">ALLY AI</span>}
                    </td>
                    <td className="py-2 text-right font-bold text-[#F59E0B]">{row.kills}</td>
                    <td className="py-2 text-right">{row.deaths}</td>
                    <td className="py-2 text-right">{row.headshots}</td>
                    <td className="py-2 text-right">{row.blocksDestroyed}</td>
                    <td
                      className={`py-2 text-right font-semibold ${
                        (row.rpDelta ?? 0) >= 0 ? 'text-[#58B368]' : 'text-[#EF4444]'
                      }`}
                    >
                      {(row.rpDelta ?? 0) >= 0 ? `+${row.rpDelta ?? 0}` : row.rpDelta}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/12">
          <div className="font-mono-tech text-xs text-[#C8C2B8] tabular-nums">
            {result.storyVictory ? (
              <span>
                IRONBYTE Campaign · Developed by Ashin Varghese · Replay in{' '}
                <span className="text-[#F59E0B] font-bold">{countdown}s</span>
              </span>
            ) : (
              <span>
                Next survival run starts in{' '}
                <span className="text-[#F59E0B] font-bold">{countdown}s</span> · Developed by Ashin Varghese
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {result.storyVictory && nextChapter && onNextChapter && (
              <button
                type="button"
                onClick={() => onNextChapter(nextChapter.id)}
                className="min-h-[42px] px-4 py-2 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] font-display font-bold text-xs tracking-widest uppercase inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                Next: Ch.0{nextChapter.id} {nextChapter.title}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={onLeaveMatch}
              className="min-h-[42px] px-4 py-2 bg-[#0D1015] hover:bg-[#1E242E] border border-white/15 text-xs font-mono-tech uppercase text-[#F2EFE9] cursor-pointer whitespace-nowrap"
            >
              Return to Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
