import React, { useState } from 'react';
import { BookOpen, Check, Coins, Play, Radio, Share2, Users, X } from 'lucide-react';
import { BIOMES, STORY_CHAPTERS } from '../../shared/protocol';
import type { PlayerProfileStats } from '../../shared/protocol';

interface StoryModeModalProps {
  profile: PlayerProfileStats | null;
  roomId: string;
  onRoomIdChange: (id: string) => void;
  onLaunchChapter: (chapterId: number, coopRoomId?: string) => void;
  onOpenInviteForChapter: (chapterId: number, coopRoomId: string) => void;
  onClose: () => void;
}

export const StoryModeModal: React.FC<StoryModeModalProps> = ({
  profile,
  roomId,
  onRoomIdChange,
  onLaunchChapter,
  onOpenInviteForChapter,
  onClose,
}) => {
  const completed = profile?.completedChapters || [];
  const firstUnfinished =
    STORY_CHAPTERS.find((c) => !completed.includes(c.id))?.id || STORY_CHAPTERS[0].id;
  const [selectedId, setSelectedId] = useState<number>(firstUnfinished);

  const chapter = STORY_CHAPTERS.find((c) => c.id === selectedId) || STORY_CHAPTERS[0];
  const biomeDef = BIOMES[chapter.biome];
  const isCompleted = completed.includes(chapter.id);
  const completedCount = completed.length;

  const ensureStoryRoomCode = () => {
    const clean = roomId.trim().toUpperCase();
    if (clean && clean !== 'CITADEL-1') return clean;
    const gen = `DAWN-${chapter.id}-${Math.floor(100 + Math.random() * 899)}`;
    onRoomIdChange(gen);
    return gen;
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-[#0B0E13]/84 pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#151A22] border border-white/18 arcade-bevel overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-white/12 bg-[#11151C]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-widest text-[#F59E0B]">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Story Campaign · A Game by Ashin Varghese</span>
            </div>
            <h2 className="font-display font-bold text-xl sm:text-2xl tracking-wider uppercase text-[#F2EFE9] truncate">
              Operation: Iron Dawn
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block text-right font-mono-tech text-xs tabular-nums">
              <div className="text-[#989288] text-[10px] uppercase">Campaign Progress</div>
              <div className="text-[#F2EFE9] font-bold">
                {completedCount}/{STORY_CHAPTERS.length} Chapters Cleared
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Story Mode"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center bg-[#0D1015] border border-white/15 text-[#C8C2B8] hover:border-[#F59E0B] hover:text-[#F2EFE9] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body: 5-Chapter List + Active Chapter Tactical Briefing */}
        <div className="flex-1 overflow-y-auto mobile-scroll-modal grid grid-cols-1 md:grid-cols-12">
          {/* Left: Chapter Selector */}
          <div className="md:col-span-5 border-b md:border-b-0 md:border-r border-white/12 divide-y divide-white/8 bg-[#11151C]/65">
            {STORY_CHAPTERS.map((ch) => {
              const bDef = BIOMES[ch.biome];
              const done = completed.includes(ch.id);
              const active = ch.id === chapter.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedId(ch.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    active ? 'bg-[#1C2330]' : 'hover:bg-[#171D27]'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-wider">
                      <span style={{ color: bDef.accent }} className="font-bold">
                        CH.0{ch.id}
                      </span>
                      <span className="text-white/25">·</span>
                      <span className="text-[#A8A298] truncate">{bDef.name}</span>
                    </div>
                    <div className="font-display font-bold text-base uppercase text-[#F2EFE9] leading-tight">
                      {ch.title}
                    </div>
                    <div className="font-mono-tech text-[11px] text-[#989288] tabular-nums">
                      {ch.targetWaves} Waves · Tier {ch.startWave}+ · +{ch.rewardCredits} CR
                    </div>
                  </div>

                  <div className="shrink-0 pt-1">
                    {done ? (
                      <span className="inline-flex items-center gap-1 font-mono-tech text-[10px] uppercase font-bold text-[#58B368]">
                        <Check className="w-3.5 h-3.5" />
                        Done
                      </span>
                    ) : active ? (
                      <span className="font-mono-tech text-[10px] uppercase font-bold text-[#F59E0B]">
                        Selected
                      </span>
                    ) : null}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Chapter Dossier & Launch Controls */}
          <div className="md:col-span-7 p-4 sm:p-6 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/10 pb-3">
                <div>
                  <div
                    className="font-mono-tech text-[11px] uppercase tracking-widest font-bold"
                    style={{ color: biomeDef.accent }}
                  >
                    Chapter 0{chapter.id} · {biomeDef.name}
                  </div>
                  <h3 className="font-display font-bold text-2xl uppercase text-[#F2EFE9]">
                    {chapter.title}
                  </h3>
                  <div className="font-mono-tech text-xs text-[#A8A298]">{chapter.subtitle}</div>
                </div>

                <div className="text-right font-mono-tech tabular-nums">
                  <div className="text-[10px] uppercase text-[#989288]">Completion Bonus</div>
                  <div className="inline-flex items-center gap-1 text-base font-bold text-[#F59E0B]">
                    <Coins className="w-4 h-4" />+{chapter.rewardCredits} Credits
                  </div>
                </div>
              </div>

              {/* Mission Briefing */}
              <div className="space-y-1.5">
                <div className="font-mono-tech text-[10px] uppercase tracking-widest text-[#989288]">
                  Tactical Briefing
                </div>
                <p className="text-sm text-[#DCD6CC] leading-relaxed">{chapter.briefing}</p>
              </div>

              {/* Objective + Specs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono-tech text-xs tabular-nums">
                <div className="bg-[#0D1015] border border-white/12 p-3">
                  <div className="text-[10px] uppercase text-[#8F897F]">Primary Objective</div>
                  <div className="text-[#F2EFE9] font-semibold mt-0.5">{chapter.objectiveSummary}</div>
                </div>
                <div className="bg-[#0D1015] border border-white/12 p-3">
                  <div className="text-[10px] uppercase text-[#8F897F]">Sector Threat</div>
                  <div className="font-semibold mt-0.5" style={{ color: biomeDef.accent }}>
                    {chapter.startWave >= 3 ? 'Extreme' : chapter.startWave === 2 ? 'Hardened' : 'Standard'}
                  </div>
                  <div className="text-[10px] text-[#989288]">
                    Waves {chapter.startWave}–{chapter.startWave + chapter.targetWaves - 1}
                  </div>
                </div>
                <div className="bg-[#0D1015] border border-white/12 p-3">
                  <div className="text-[10px] uppercase text-[#8F897F]">Status</div>
                  <div
                    className={`font-semibold mt-0.5 ${
                      isCompleted ? 'text-[#58B368]' : 'text-[#F59E0B]'
                    }`}
                  >
                    {isCompleted ? 'Sector Cleared' : 'Active Deployment'}
                  </div>
                  <div className="text-[10px] text-[#989288]">Solo or Co-Op</div>
                </div>
              </div>

              {/* Radio Intercept Preview */}
              <div className="bg-[#0D1015] border border-white/12 p-3.5 space-y-1.5">
                <div className="flex items-center gap-2 font-mono-tech text-[10px] uppercase tracking-wider text-[#38BDF8]">
                  <Radio className="w-3.5 h-3.5" />
                  <span>Incoming Comms · {chapter.introComm.speaker}</span>
                </div>
                <p className="font-mono-tech text-xs text-[#D4CEC3] leading-relaxed italic">
                  &ldquo;{chapter.introComm.text}&rdquo;
                </p>
              </div>
            </div>

            {/* Deployment Actions */}
            <div className="space-y-2.5 pt-2 border-t border-white/10">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => onLaunchChapter(chapter.id)}
                  className="min-h-[48px] px-4 py-3 bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] font-display font-bold text-sm tracking-widest uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Deploy Chapter 0{chapter.id}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const code = ensureStoryRoomCode();
                    onOpenInviteForChapter(chapter.id, code);
                  }}
                  className="min-h-[48px] px-4 py-3 bg-[#1D2430] hover:bg-[#252E3D] border border-[#38BDF8]/55 text-[#F2EFE9] font-mono-tech font-bold text-xs tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4 text-[#38BDF8]" />
                  Invite Friends to Co-Op
                </button>
              </div>

              <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#989288]">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#58B368]" />
                  Friends joining your invite link drop into this exact Story chapter
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
