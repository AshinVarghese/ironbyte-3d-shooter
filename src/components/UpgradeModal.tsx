import React, { useEffect } from 'react';
import { Crosshair, RefreshCw, Shield, Sparkles, Wrench } from 'lucide-react';
import { SYNERGIES, SYNERGY_IDS, UPGRADES } from '../../shared/protocol';
import type { PlayerUpgradeStacks, SynergyDef, UpgradeId } from '../../shared/protocol';
import type { UpgradeDraftState } from '../game/engine';

interface UpgradeModalProps {
  draft: UpgradeDraftState;
  currentUpgrades: PlayerUpgradeStacks;
  onSelect: (id: UpgradeId) => void;
  onReroll: () => void;
}

function getSynergyCompletedBy(id: UpgradeId, current: PlayerUpgradeStacks): SynergyDef | null {
  for (const sid of SYNERGY_IDS) {
    const syn = SYNERGIES[sid];
    const [a, b] = syn.requires;
    if (a === id && (current[b] || 0) > 0 && (current[a] || 0) === 0) return syn;
    if (b === id && (current[a] || 0) > 0 && (current[b] || 0) === 0) return syn;
  }
  return null;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  draft,
  currentUpgrades,
  onSelect,
  onReroll,
}) => {
  useEffect(() => {
    if (!draft.active || draft.picked || draft.rerollsLeft <= 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyR') {
        e.preventDefault();
        onReroll();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [draft.active, draft.picked, draft.rerollsLeft, onReroll]);

  if (!draft.active) return null;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-4 bg-[#0B0E13]/82 pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[92dvh] overflow-y-auto mobile-scroll-modal bg-[#151A22] border border-white/18 p-4 sm:p-6 md:p-7 space-y-4 sm:space-y-5 arcade-bevel">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/12 pb-4">
          <div className="space-y-1">
            <div className="font-mono-tech text-xs text-[#58B368] font-semibold tracking-wider uppercase">
              Wave {draft.waveCleared} Cleared · Tactical Supply Draft
            </div>
            <h2 className="font-display font-bold text-2xl md:text-3xl tracking-wider uppercase text-[#F2EFE9]">
              Choose Your Upgrade
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {!draft.picked && draft.rerollsLeft > 0 && (
              <button
                type="button"
                onClick={onReroll}
                className="flex items-center gap-2 px-3.5 py-2 bg-[#0D1015] hover:bg-[#1E2633] border border-[#F59E0B]/60 text-xs font-mono-tech font-bold uppercase text-[#F59E0B] cursor-pointer whitespace-nowrap tabular-nums"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reroll [R] ({draft.rerollsLeft})
              </button>
            )}
            <div className="text-right font-mono-tech tabular-nums">
              <div className="text-xs text-[#A8A298]">
                Next: Wave {draft.nextWave} ·{' '}
                <span className="text-[#F59E0B] font-semibold">{draft.nextEvolutionName}</span>
              </div>
              <div className="text-[11px] text-[#989288] mt-0.5 max-w-[34ch]">
                {draft.nextEvolutionSubtitle}
              </div>
            </div>
          </div>
        </div>

        {/* 3 Upgrade Cards */}
        {draft.picked ? (
          <div className="py-10 text-center space-y-2">
            <div className="font-display font-bold text-xl tracking-wider uppercase text-[#58B368]">
              Upgrade Locked In
            </div>
            <div className="font-mono-tech text-xs text-[#C8C2B8] tabular-nums">
              Waiting for squadmates · Wave {draft.nextWave} starts in {draft.timeLeft}s
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {draft.choices.map((id, idx) => {
              const def = UPGRADES[id];
              const curLv = currentUpgrades[id] || 0;
              const nextLv = Math.min(def.maxStacks, curLv + 1);
              const synergy = getSynergyCompletedBy(id, currentUpgrades);
              const Icon =
                def.category === 'weapon'
                  ? Crosshair
                  : def.category === 'guard'
                  ? Shield
                  : Wrench;
              const categoryLabel =
                def.category === 'weapon'
                  ? 'Weapon Mod'
                  : def.category === 'guard'
                  ? 'Guard System'
                  : 'Tactical Gear';

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelect(id)}
                  className={`group text-left bg-[#0D1015] hover:bg-[#19202B] border p-5 flex flex-col justify-between gap-4 transition-colors cursor-pointer ${
                    synergy
                      ? 'border-[#38BDF8] hover:border-[#F59E0B]'
                      : 'border-white/14 hover:border-[#F59E0B]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between font-mono-tech text-[11px] text-[#989288]">
                      <span className="flex items-center gap-1.5 uppercase tracking-wider">
                        <Icon className="w-3.5 h-3.5" style={{ color: def.accent }} />
                        {categoryLabel}
                      </span>
                      <span className="tabular-nums text-[#F2EFE9] font-semibold">
                        Lv {curLv} → {nextLv}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <div className="font-display font-bold text-lg text-[#F2EFE9] group-hover:text-[#F59E0B] transition-colors">
                        {def.name}
                      </div>
                      <div
                        className="font-mono-tech text-xs font-semibold tracking-wide"
                        style={{ color: def.accent }}
                      >
                        {def.shortTag}
                      </div>
                    </div>

                    <p className="text-xs text-[#C8C2B8] leading-relaxed">{def.description}</p>

                    {synergy && (
                      <div
                        className="px-2.5 py-2 border bg-[#131C26] space-y-0.5"
                        style={{ borderColor: synergy.accent }}
                      >
                        <div
                          className="flex items-center gap-1 font-mono-tech text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: synergy.accent }}
                        >
                          <Sparkles className="w-3 h-3" />
                          Unlocks Synergy: {synergy.name}
                        </div>
                        <div className="text-[11px] text-[#E8E3D9] leading-snug">
                          {synergy.description}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/10 font-mono-tech text-[11px]">
                    <span className="text-[#8F897F]">Key [{idx + 1}]</span>
                    <span className="font-bold uppercase tracking-wider text-[#F59E0B] group-hover:translate-x-0.5 transition-transform">
                      Install →
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Footer Countdown */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/12 font-mono-tech text-xs text-[#A8A298] tabular-nums">
          <span>
            Press [1] [2] [3] to equip{draft.rerollsLeft > 0 ? ' · Press [R] to reroll' : ''}
          </span>
          <span>
            Auto-deploy in <span className="text-[#F59E0B] font-bold">{draft.timeLeft}s</span>
          </span>
        </div>
      </div>
    </div>
  );
};
