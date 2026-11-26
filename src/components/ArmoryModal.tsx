import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Coins,
  Crosshair,
  Flame,
  Layers,
  Lock,
  Magnet,
  PackagePlus,
  Palette,
  Shield,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  ALL_WEAPON_IDS,
  DEFAULT_LOADOUT,
  DEFAULT_TACTICAL_PERK,
  DEFAULT_UNLOCKED_PERKS,
  PERMANENT_SKILLS,
  PERMANENT_SKILL_IDS,
  TACTICAL_PERKS,
  TACTICAL_PERK_IDS,
  WEAPONS,
  WEAPON_SKINS,
  WEAPON_SKIN_IDS,
} from '../../shared/protocol';
import type {
  PermanentSkillId,
  PlayerProfileStats,
  TacticalPerkId,
  WeaponId,
  WeaponSkinId,
} from '../../shared/protocol';
import { audio } from '../game/audio';
import { drawWeaponSkinPreview } from '../game/textures';
import { WeaponSprite } from './WeaponSprite';

interface ArmoryModalProps {
  callsign: string;
  profile: PlayerProfileStats | null;
  onProfileUpdated: (next: PlayerProfileStats) => void;
  onClose: () => void;
}

type ArmoryTab = 'weapons' | 'perks' | 'skins' | 'skills';

const renderPerkIcon = (perkId: TacticalPerkId, className = 'w-4 h-4') => {
  switch (perkId) {
    case 'scavenger':
      return <PackagePlus className={className} />;
    case 'adrenaline':
      return <Zap className={className} />;
    case 'fortified':
      return <Shield className={className} />;
    case 'scrap_magnet':
      return <Magnet className={className} />;
    case 'overclock_core':
      return <Flame className={className} />;
  }
};

const SkinSwatchCanvas: React.FC<{
  skinId: WeaponSkinId;
  width?: number;
  height?: number;
  className?: string;
}> = ({ skinId, width = 96, height = 44, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    drawWeaponSkinPreview(canvas, skinId);
  }, [skinId]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={`block border border-white/15 ${className}`}
      style={{ imageRendering: 'pixelated' }}
    />
  );
};

export const ArmoryModal: React.FC<ArmoryModalProps> = ({
  callsign,
  profile,
  onProfileUpdated,
  onClose,
}) => {
  const [tab, setTab] = useState<ArmoryTab>('weapons');
  const [selectedSlot, setSelectedSlot] = useState<number>(0);
  const [selectedSkinWeapon, setSelectedSkinWeapon] = useState<WeaponId>('carbine');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const credits = profile?.ironCredits ?? 150;
  const unlocked = profile?.unlockedWeapons ?? DEFAULT_LOADOUT;
  const loadout = profile?.loadout ?? DEFAULT_LOADOUT;
  const unlockedSkins: WeaponSkinId[] = profile?.unlockedSkins ?? ['standard'];
  const equippedSkins: Partial<Record<WeaponId, WeaponSkinId>> = profile?.equippedSkins ?? {};
  const unlockedPerks: TacticalPerkId[] = profile?.unlockedPerks ?? DEFAULT_UNLOCKED_PERKS;
  const equippedPerk: TacticalPerkId = profile?.equippedPerk ?? DEFAULT_TACTICAL_PERK;
  const activePerkDef = TACTICAL_PERKS[equippedPerk] || TACTICAL_PERKS.scavenger;
  const skills = profile?.skills ?? {};

  const activeSkinForWeapon: WeaponSkinId = equippedSkins[selectedSkinWeapon] || 'standard';
  const activeSkinDef = WEAPON_SKINS[activeSkinForWeapon] || WEAPON_SKINS.standard;

  const handleUnlockWeapon = async (weaponId: WeaponId) => {
    setErrorMsg(null);
    setBusyId(weaponId);
    try {
      const res = await fetch('/api/armory/unlock-weapon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign, weaponId, savedProfile: profile }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not unlock weapon.');
      } else {
        audio.playSynergyUnlock();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error unlocking weapon.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAssignSlot = async (weaponId: WeaponId) => {
    setErrorMsg(null);
    const nextLoadout = [...loadout];
    const existingIdx = nextLoadout.indexOf(weaponId);
    if (existingIdx !== -1 && existingIdx !== selectedSlot) {
      nextLoadout[existingIdx] = nextLoadout[selectedSlot];
    }
    nextLoadout[selectedSlot] = weaponId;

    setBusyId(`equip_${weaponId}`);
    try {
      const res = await fetch('/api/armory/equip-loadout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign, loadout: nextLoadout, savedProfile: profile }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not update loadout.');
      } else {
        audio.playUiClick();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error saving loadout.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlockSkin = async (skinId: WeaponSkinId) => {
    setErrorMsg(null);
    setBusyId(`unlock_skin_${skinId}`);
    try {
      const res = await fetch('/api/armory/unlock-skin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign, skinId, savedProfile: profile }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not unlock skin.');
      } else {
        audio.playSynergyUnlock();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error unlocking skin.');
    } finally {
      setBusyId(null);
    }
  };

  const handleEquipSkin = async (skinId: WeaponSkinId, applyAll = false) => {
    setErrorMsg(null);
    setBusyId(applyAll ? `apply_all_${skinId}` : `equip_skin_${skinId}`);
    try {
      const res = await fetch('/api/armory/equip-skin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          callsign,
          weaponId: selectedSkinWeapon,
          skinId,
          applyAll,
          savedProfile: profile,
        }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not apply skin.');
      } else {
        audio.playFortify();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error saving weapon skin.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpgradeSkill = async (skillId: PermanentSkillId) => {
    setErrorMsg(null);
    setBusyId(skillId);
    try {
      const res = await fetch('/api/armory/upgrade-skill', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign, skillId, savedProfile: profile }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not upgrade skill.');
      } else {
        audio.playFortify();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error upgrading skill.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUnlockPerk = async (perkId: TacticalPerkId) => {
    setErrorMsg(null);
    setBusyId(`unlock_perk_${perkId}`);
    try {
      const res = await fetch('/api/armory/unlock-perk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign, perkId, savedProfile: profile }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not unlock tactical perk.');
      } else {
        audio.playSynergyUnlock();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error unlocking tactical perk.');
    } finally {
      setBusyId(null);
    }
  };

  const handleEquipPerk = async (perkId: TacticalPerkId) => {
    setErrorMsg(null);
    setBusyId(`equip_perk_${perkId}`);
    try {
      const res = await fetch('/api/armory/equip-perk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callsign, perkId, savedProfile: profile }),
      });
      const data = (await res.json()) as { profile?: PlayerProfileStats; error?: string };
      if (!res.ok || !data.profile) {
        setErrorMsg(data.error || 'Could not equip tactical perk.');
      } else {
        audio.playFortify();
        onProfileUpdated(data.profile);
      }
    } catch {
      setErrorMsg('Network error saving tactical perk.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2.5 sm:p-4 bg-[#0B0E13]/84 pointer-events-auto">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col bg-[#151A22] border border-white/18 arcade-bevel">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-3 sm:py-4 border-b border-white/12">
          <div className="flex flex-wrap items-center gap-3 max-w-full">
            <h2 className="font-display font-bold text-lg sm:text-xl tracking-wider uppercase text-[#F2EFE9]">
              Armory &amp; Customization
            </h2>
            <div className="flex items-center bg-[#0D1015] border border-white/12 p-0.5 overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => {
                  audio.playUiClick();
                  setTab('weapons');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'weapons'
                    ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                    : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" />
                Weapons
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.playUiClick();
                  setTab('perks');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'perks'
                    ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                    : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                Tactical Perks
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.playUiClick();
                  setTab('skins');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'skins'
                    ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                    : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                }`}
              >
                <Palette className="w-3.5 h-3.5" />
                Weapon Skins
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.playUiClick();
                  setTab('skills');
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase cursor-pointer transition-colors whitespace-nowrap ${
                  tab === 'skills'
                    ? 'bg-[#F59E0B] text-[#11151B] font-bold'
                    : 'text-[#B4AEA4] hover:text-[#F2EFE9]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Permanent Skills
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#0D1015] border border-[#F59E0B]/40 font-mono-tech text-xs tabular-nums">
              <Coins className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span className="font-bold text-[#F59E0B]">{credits}</span>
              <span className="text-[#989288] uppercase">Iron Credits</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close armory"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#A8A298] hover:text-[#F2EFE9] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Error strip */}
        {errorMsg && (
          <div className="px-4 sm:px-6 py-2 bg-[#EF4444]/15 border-b border-[#EF4444]/40 font-mono-tech text-xs text-[#FCA5A5]">
            {errorMsg}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto mobile-scroll-modal p-4 sm:p-6 space-y-5 sm:space-y-6">
          {tab === 'weapons' ? (
            <>
              {/* Active 4-Slot Loadout Selector */}
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono-tech text-xs">
                  <span className="uppercase tracking-wider text-[#A8A298]">
                    Active 4-Slot Combat Loadout (Select a slot to customize)
                  </span>
                  <span className="text-[#F59E0B]">Editing Slot [{selectedSlot + 1}]</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {loadout.map((wid, idx) => {
                    const spec = WEAPONS[wid];
                    const active = selectedSlot === idx;
                    const skinId = equippedSkins[wid] || 'standard';
                    const skin = WEAPON_SKINS[skinId];
                    return (
                      <button
                        key={`slot_${idx}`}
                        type="button"
                        onClick={() => {
                          audio.playUiClick();
                          setSelectedSlot(idx);
                        }}
                        className={`text-left p-3 border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D2430] border-[#F59E0B]'
                            : 'bg-[#0D1015] border-white/12 hover:border-white/30'
                        }`}
                      >
                        <div className="flex items-center justify-between font-mono-tech text-[10px] text-[#989288] mb-1.5">
                          <span>SLOT [{idx + 1}]</span>
                          <span style={{ color: skin.accent }} className="font-bold truncate max-w-[76px]">
                            {skin.name.split(' ')[0]}
                          </span>
                        </div>
                        <WeaponSprite
                          weaponId={wid}
                          skinId={skinId}
                          framed
                          className="w-full h-11 mb-2"
                        />
                        <div className="font-display font-bold text-sm text-[#F2EFE9] truncate">
                          {spec.name}
                        </div>
                        <div className="font-mono-tech text-[11px] text-[#A8A298] tabular-nums mt-0.5">
                          DMG {spec.damage}
                          {spec.pellets > 1 ? `×${spec.pellets}` : ''} · MAG {spec.magSize}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* All 7 Arsenal Weapons */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {ALL_WEAPON_IDS.map((wid) => {
                  const spec = WEAPONS[wid];
                  const isUnlocked = unlocked.includes(wid);
                  const equippedIndex = loadout.indexOf(wid);
                  const isInSelectedSlot = equippedIndex === selectedSlot;
                  const canAfford = credits >= spec.unlockCost;
                  const isBusy = busyId === wid || busyId === `equip_${wid}`;
                  const skinId = equippedSkins[wid] || 'standard';

                  return (
                    <div
                      key={wid}
                      className={`p-4 border flex flex-col justify-between gap-3 ${
                        isInSelectedSlot
                          ? 'bg-[#18202B] border-[#F59E0B]/70'
                          : 'bg-[#0D1015] border-white/12'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <WeaponSprite
                          weaponId={wid}
                          skinId={skinId}
                          framed
                          className="w-28 h-14 shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-display font-bold text-base text-[#F2EFE9] truncate">
                              {spec.name}
                            </div>
                            <div className="font-mono-tech text-[10px] uppercase tracking-wider shrink-0">
                              {equippedIndex !== -1 ? (
                                <span className="px-2 py-0.5 bg-[#58B368]/15 border border-[#58B368]/40 text-[#58B368] font-bold">
                                  Slot {equippedIndex + 1}
                                </span>
                              ) : isUnlocked ? (
                                <span className="text-[#A8A298]">Owned</span>
                              ) : (
                                <span className="text-[#F59E0B] font-semibold">
                                  {spec.unlockCost} Credits
                                </span>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-[#BEB8AC] leading-relaxed">{spec.description}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                        <div className="flex items-center gap-3 font-mono-tech text-[11px] text-[#989288] tabular-nums">
                          <span>
                            DMG{' '}
                            <strong className="text-[#F2EFE9]">
                              {spec.damage}
                              {spec.pellets > 1 ? `×${spec.pellets}` : ''}
                            </strong>
                          </span>
                          <span>
                            RPM <strong className="text-[#F2EFE9]">{spec.rpm}</strong>
                          </span>
                          <span>
                            MAG <strong className="text-[#F2EFE9]">{spec.magSize}</strong>
                          </span>
                        </div>

                        {isUnlocked ? (
                          <button
                            type="button"
                            disabled={isInSelectedSlot || isBusy}
                            onClick={() => handleAssignSlot(wid)}
                            className={`px-3 py-1.5 text-xs font-mono-tech uppercase font-semibold transition-colors whitespace-nowrap ${
                              isInSelectedSlot
                                ? 'bg-[#1F2937] text-[#58B368] border border-[#58B368]/40 cursor-default'
                                : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                            }`}
                          >
                            {isInSelectedSlot ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Equipped
                              </span>
                            ) : (
                              `Equip Slot ${selectedSlot + 1}`
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || isBusy}
                            onClick={() => handleUnlockWeapon(wid)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase font-semibold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                                : 'bg-[#1A2029] text-[#7A746C] border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="w-3 h-3" />
                            Unlock · {spec.unlockCost}c
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : tab === 'perks' ? (
            <div className="space-y-5">
              {/* Active Equipped Tactical Perk Banner */}
              <div
                className="bg-[#0D1015] border p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                style={{ borderColor: `${activePerkDef.accent}80` }}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className="w-11 h-11 flex items-center justify-center bg-[#151A22] border shrink-0"
                    style={{ borderColor: activePerkDef.accent, color: activePerkDef.accent }}
                  >
                    {renderPerkIcon(activePerkDef.id, 'w-5 h-5')}
                  </div>
                  <div className="space-y-1">
                    <div className="font-mono-tech text-[10px] uppercase tracking-widest text-[#989288]">
                      Active Tactical Perk Slot · Persists Across All Waves
                    </div>
                    <div
                      className="font-display font-bold text-lg uppercase"
                      style={{ color: activePerkDef.accent }}
                    >
                      {activePerkDef.name}
                    </div>
                    <div className="font-mono-tech text-xs text-[#E8E3D9]">
                      {activePerkDef.statSummary}
                    </div>
                  </div>
                </div>
                <div className="font-mono-tech text-[11px] text-[#989288] sm:text-right shrink-0">
                  <div className="text-[#58B368] font-bold uppercase">1 Passive Slot Armed</div>
                  <div>{unlockedPerks.length} / {TACTICAL_PERK_IDS.length} Perks Unlocked</div>
                </div>
              </div>

              {/* Tactical Perks Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {TACTICAL_PERK_IDS.map((pid) => {
                  const def = TACTICAL_PERKS[pid];
                  const isOwned = unlockedPerks.includes(pid);
                  const isEquipped = equippedPerk === pid;
                  const canAfford = credits >= def.cost;
                  const isBusy =
                    busyId === `unlock_perk_${pid}` || busyId === `equip_perk_${pid}`;

                  return (
                    <div
                      key={pid}
                      className={`p-4 border flex flex-col justify-between gap-3.5 ${
                        isEquipped
                          ? 'bg-[#18202B] border-[#F59E0B]/75'
                          : 'bg-[#0D1015] border-white/12'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-9 h-9 flex items-center justify-center bg-[#151A22] border border-white/15 shrink-0"
                              style={{ color: def.accent }}
                            >
                              {renderPerkIcon(pid, 'w-4 h-4')}
                            </div>
                            <div className="min-w-0">
                              <div className="font-display font-bold text-base text-[#F2EFE9] truncate">
                                {def.name}
                              </div>
                              <div
                                className="font-mono-tech text-[10px] font-bold uppercase tracking-wider truncate"
                                style={{ color: def.accent }}
                              >
                                {def.shortTag}
                              </div>
                            </div>
                          </div>
                          <div className="font-mono-tech text-[10px] uppercase shrink-0">
                            {isEquipped ? (
                              <span className="px-2 py-0.5 bg-[#58B368]/15 border border-[#58B368]/40 text-[#58B368] font-bold">
                                Equipped
                              </span>
                            ) : isOwned ? (
                              <span className="text-[#A8A298]">Owned</span>
                            ) : (
                              <span className="text-[#F59E0B] font-semibold">
                                {def.cost} Credits
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-[#BEB8AC] leading-relaxed">{def.description}</p>
                      </div>

                      <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-white/10">
                        <span className="font-mono-tech text-[10px] text-[#989288] truncate">
                          {def.statSummary}
                        </span>

                        {isOwned ? (
                          <button
                            type="button"
                            disabled={isEquipped || isBusy}
                            onClick={() => handleEquipPerk(pid)}
                            className={`px-3 py-1.5 text-xs font-mono-tech uppercase font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              isEquipped
                                ? 'bg-[#1F2937] text-[#58B368] border border-[#58B368]/40 cursor-default'
                                : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                            }`}
                          >
                            {isEquipped ? (
                              <span className="inline-flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Active
                              </span>
                            ) : (
                              'Equip Perk'
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || isBusy}
                            onClick={() => handleUnlockPerk(pid)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase font-semibold transition-colors whitespace-nowrap shrink-0 ${
                              canAfford
                                ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                                : 'bg-[#1A2029] text-[#7A746C] border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="w-3 h-3" />
                            Unlock · {def.cost}c
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : tab === 'skins' ? (
            <div className="space-y-5">
              {/* Target Weapon Selector Strip */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs">
                  <span className="uppercase tracking-wider text-[#A8A298]">
                    Select Weapon to Customize (Saved to Profile &amp; Rendered in 3D)
                  </span>
                  <span className="text-[#F59E0B] tabular-nums">
                    {unlockedSkins.length} / {WEAPON_SKIN_IDS.length} Pixel Skins Unlocked
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {ALL_WEAPON_IDS.map((wid) => {
                    const spec = WEAPONS[wid];
                    const selected = selectedSkinWeapon === wid;
                    const skinId = equippedSkins[wid] || 'standard';
                    const isOwnedWeapon = unlocked.includes(wid);
                    return (
                      <button
                        key={wid}
                        type="button"
                        onClick={() => {
                          audio.playUiClick();
                          setSelectedSkinWeapon(wid);
                        }}
                        className={`p-2 border text-left transition-colors cursor-pointer space-y-1.5 ${
                          selected
                            ? 'bg-[#1D2430] border-[#F59E0B]'
                            : 'bg-[#0D1015] border-white/12 hover:border-white/30'
                        }`}
                      >
                        <WeaponSprite
                          weaponId={wid}
                          skinId={skinId}
                          framed
                          className="w-full h-9"
                        />
                        <div className="font-mono-tech text-[11px] font-bold text-[#F2EFE9] truncate">
                          {spec.shortName}
                        </div>
                        <div className="font-mono-tech text-[9px] uppercase text-[#8F897F] truncate">
                          {isOwnedWeapon ? WEAPON_SKINS[skinId].name.split(' ')[0] : 'Locked'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Weapon Finish Preview Banner */}
              <div className="bg-[#0D1015] border border-white/15 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <WeaponSprite
                    weaponId={selectedSkinWeapon}
                    skinId={activeSkinForWeapon}
                    framed
                    className="w-36 h-16 shrink-0"
                  />
                  <SkinSwatchCanvas
                    skinId={activeSkinForWeapon}
                    width={64}
                    height={64}
                    className="w-16 h-16 shrink-0 hidden sm:block"
                  />
                  <div className="space-y-1">
                    <div className="font-mono-tech text-[10px] uppercase tracking-widest text-[#989288]">
                      Active Finish · {WEAPONS[selectedSkinWeapon].name}
                    </div>
                    <div
                      className="font-display font-bold text-lg uppercase"
                      style={{ color: activeSkinDef.accent }}
                    >
                      {activeSkinDef.name}
                    </div>
                    <div className="text-xs text-[#C8C2B8]">{activeSkinDef.tagline}</div>
                  </div>
                </div>
                <div className="font-mono-tech text-[11px] text-[#989288] space-y-1 sm:text-right">
                  <div>
                    FINISH:{' '}
                    <span className="text-[#F2EFE9] font-semibold">
                      {(activeSkinDef.emissiveIntensity ?? 0) > 0.25
                        ? 'EMISSIVE GLOW'
                        : activeSkinDef.metalness >= 0.72
                        ? 'METALLIC ALLOY'
                        : 'MATTE TACTICAL'}
                    </span>
                  </div>
                  <div>RESOLUTION: 32×32 CRISP PIXEL-ART</div>
                </div>
              </div>

              {/* Pixel-Art Skin Catalog */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {WEAPON_SKIN_IDS.map((sid) => {
                  const def = WEAPON_SKINS[sid];
                  const isOwned = unlockedSkins.includes(sid);
                  const isEquippedHere = activeSkinForWeapon === sid;
                  const canAfford = credits >= def.cost;
                  const isBusy =
                    busyId === `unlock_skin_${sid}` ||
                    busyId === `equip_skin_${sid}` ||
                    busyId === `apply_all_${sid}`;

                  return (
                    <div
                      key={sid}
                      className={`p-4 border flex flex-col justify-between gap-3 ${
                        isEquippedHere
                          ? 'bg-[#18202B] border-[#F59E0B]/75'
                          : 'bg-[#0D1015] border-white/12'
                      }`}
                    >
                      <div className="flex items-start gap-3.5">
                        <SkinSwatchCanvas
                          skinId={sid}
                          width={96}
                          height={56}
                          className="w-[96px] h-[56px] shrink-0"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className="font-display font-bold text-base truncate"
                              style={{ color: isEquippedHere ? def.accent : '#F2EFE9' }}
                            >
                              {def.name}
                            </div>
                            <span className="font-mono-tech text-[10px] uppercase shrink-0">
                              {isEquippedHere ? (
                                <span className="px-2 py-0.5 bg-[#58B368]/15 border border-[#58B368]/40 text-[#58B368] font-bold">
                                  Active
                                </span>
                              ) : isOwned ? (
                                <span className="text-[#A8A298]">Owned</span>
                              ) : (
                                <span className="text-[#F59E0B] font-semibold">
                                  {def.cost}c
                                </span>
                              )}
                            </span>
                          </div>
                          <p className="text-xs text-[#BEB8AC] leading-snug">{def.tagline}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                        {isOwned ? (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleEquipSkin(sid, true)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-mono-tech uppercase text-[#D4CEC3] hover:text-[#F2EFE9] bg-[#161C25] hover:bg-[#1E2633] border border-white/15 cursor-pointer transition-colors whitespace-nowrap"
                            >
                              <Layers className="w-3 h-3" />
                              Apply All
                            </button>
                            <button
                              type="button"
                              disabled={isEquippedHere || isBusy}
                              onClick={() => handleEquipSkin(sid, false)}
                              className={`px-3 py-1.5 text-xs font-mono-tech uppercase font-semibold transition-colors whitespace-nowrap ${
                                isEquippedHere
                                  ? 'bg-[#1F2937] text-[#58B368] border border-[#58B368]/40 cursor-default'
                                  : 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                              }`}
                            >
                              {isEquippedHere ? (
                                <span className="inline-flex items-center gap-1">
                                  <Check className="w-3.5 h-3.5" />
                                  Equipped
                                </span>
                              ) : (
                                `Equip ${WEAPONS[selectedSkinWeapon].shortName}`
                              )}
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || isBusy}
                            onClick={() => handleUnlockSkin(sid)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono-tech uppercase font-semibold transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                                : 'bg-[#1A2029] text-[#7A746C] border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            <Lock className="w-3 h-3" />
                            Unlock · {def.cost}c
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="font-mono-tech text-xs text-[#A8A298]">
                Permanent passive upgrades persist across every survival run and Daily Challenge. Earn Iron Credits by surviving waves, shattering Bosses, and playing the Daily Challenge (2x Credits).
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {PERMANENT_SKILL_IDS.map((sid) => {
                  const def = PERMANENT_SKILLS[sid];
                  const curLv = skills[sid] || 0;
                  const maxed = curLv >= def.maxLevel;
                  const nextCost = def.baseCost + curLv * def.costStep;
                  const canAfford = credits >= nextCost;
                  const isBusy = busyId === sid;

                  return (
                    <div
                      key={sid}
                      className="bg-[#0D1015] border border-white/14 p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between font-mono-tech text-xs">
                          <span
                            className="font-bold uppercase tracking-wider"
                            style={{ color: def.accent }}
                          >
                            {def.shortTag}
                          </span>
                          <span className="text-[#F2EFE9] font-semibold tabular-nums">
                            Lv {curLv} / {def.maxLevel}
                          </span>
                        </div>
                        <div className="font-display font-bold text-lg text-[#F2EFE9]">
                          {def.name}
                        </div>
                        <p className="text-xs text-[#C8C2B8] leading-relaxed">
                          {def.description}
                        </p>
                      </div>

                      {/* Level pips + Upgrade button */}
                      <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
                        <div className="flex items-center gap-1.5">
                          {Array.from({ length: def.maxLevel }).map((_, i) => (
                            <div
                              key={i}
                              className="w-7 h-2 border border-white/20"
                              style={{
                                backgroundColor: i < curLv ? def.accent : '#161B23',
                              }}
                            />
                          ))}
                        </div>

                        {maxed ? (
                          <span className="px-3 py-1.5 bg-[#58B368]/15 border border-[#58B368]/40 text-[#58B368] font-mono-tech text-xs font-bold uppercase">
                            MAXED
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford || isBusy}
                            onClick={() => handleUpgradeSkill(sid)}
                            className={`px-3.5 py-1.5 font-mono-tech text-xs font-bold uppercase transition-colors whitespace-nowrap ${
                              canAfford
                                ? 'bg-[#F59E0B] hover:bg-[#FBBF24] text-[#11151B] cursor-pointer'
                                : 'bg-[#1A2029] text-[#7A746C] border border-white/10 cursor-not-allowed'
                            }`}
                          >
                            Upgrade · {nextCost}c
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
