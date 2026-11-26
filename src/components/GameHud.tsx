import React, { useEffect, useRef, useState } from 'react';
import { CloudLightning, CloudRain, Flame, Pause, Radio, Share2, Shield, Snowflake, Sparkles, Wind, Zap } from 'lucide-react';
import {
  BIOMES,
  DEFAULT_LOADOUT,
  GUARD_SPECS,
  HAZARD_SPECS,
  SYNERGIES,
  TACTICAL_PERKS,
  UPGRADES,
  WEAPONS,
  WEAPON_SKINS,
  WEATHER_SPECS,
  getStoryChapter,
} from '../../shared/protocol';
import type { UpgradeId } from '../../shared/protocol';
import type { HudSnapshot, RadarSnapshot } from '../game/engine';
import { RankBadge } from './RankBadge';
import { WeaponSprite } from './WeaponSprite';

interface GameHudProps {
  hud: HudSnapshot;
  isPaused?: boolean;
  touchControls?: boolean;
  onRequestLock: () => void;
  onOpenPause: () => void;
  onOpenInvite?: () => void;
  onSelectWeaponSlot?: (slotIdx: number) => void;
}

const RADAR_SIZE = 124;
const RADAR_RANGE = 160; // meters visible from center to edge across the 1000x1000m open world

const PixelRadar: React.FC<{ radar: RadarSnapshot }> = ({ radar }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const half = RADAR_SIZE / 2;
    const scale = (half - 6) / RADAR_RANGE;

    // Clear dark pixel background
    ctx.fillStyle = '#0B0F15';
    ctx.fillRect(0, 0, RADAR_SIZE, RADAR_SIZE);

    // Subtle range rings & crosshairs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(half, 4);
    ctx.lineTo(half, RADAR_SIZE - 4);
    ctx.moveTo(4, half);
    ctx.lineTo(RADAR_SIZE - 4, half);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(half, half, half * 0.45, 0, Math.PI * 2);
    ctx.arc(half, half, half * 0.85, 0, Math.PI * 2);
    ctx.stroke();

    // Helper: transform world (wx, wz) relative to player position & yaw (forward = UP on radar)
    // Player forward vector in Three.js with yaw is (-sin(yaw), -cos(yaw)), right is (cos(yaw), -sin(yaw))
    const sinY = Math.sin(radar.yaw);
    const cosY = Math.cos(radar.yaw);
    const toRadar = (wx: number, wz: number): { rx: number; ry: number; clamped: boolean } => {
      const dx = wx - radar.px;
      const dz = wz - radar.pz;
      const localRight = dx * cosY - dz * sinY;
      const localForward = -dx * sinY - dz * cosY;
      let rx = half + localRight * scale;
      let ry = half - localForward * scale;
      const ox = rx - half;
      const oy = ry - half;
      const dist = Math.hypot(ox, oy);
      const maxR = half - 5;
      let clamped = false;
      if (dist > maxR) {
        rx = half + (ox / dist) * maxR;
        ry = half + (oy / dist) * maxR;
        clamped = true;
      }
      return { rx: Math.round(rx), ry: Math.round(ry), clamped };
    };

    // Environmental Hazards (draw underneath units so dots stay crisp)
    for (const hz of radar.hazards || []) {
      const p = toRadar(hz.x, hz.z);
      const rPx = Math.max(5, Math.round(hz.radius * scale));
      const color = HAZARD_SPECS[hz.kind]?.accent || '#84CC16';
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.rx, p.ry, rPx, 0, Math.PI * 2);
      ctx.fillStyle =
        hz.kind === 'radiation'
          ? hz.phase === 'active'
            ? 'rgba(132, 204, 22, 0.24)'
            : 'rgba(132, 204, 22, 0.1)'
          : hz.kind === 'gravity_shift'
          ? hz.phase === 'active'
            ? 'rgba(168, 85, 247, 0.24)'
            : 'rgba(168, 85, 247, 0.1)'
          : hz.phase === 'active'
          ? 'rgba(56, 189, 248, 0.24)'
          : 'rgba(56, 189, 248, 0.1)';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = hz.phase === 'active' ? 1.5 : 1;
      if (hz.phase === 'warning') ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.restore();
    }

    // Active Breach Gates (red edge warnings)
    for (const g of radar.activeGates) {
      const p = toRadar(g.x, g.z);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(p.rx - 3, p.ry - 3, 6, 6);
      ctx.strokeStyle = '#F59E0B';
      ctx.strokeRect(p.rx - 4, p.ry - 4, 8, 8);
    }

    // Supply Drop Beacon (golden diamond)
    if (radar.beacon.active) {
      const p = toRadar(radar.beacon.x, radar.beacon.z);
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.moveTo(p.rx, p.ry - 5);
      ctx.lineTo(p.rx + 5, p.ry);
      ctx.lineTo(p.rx, p.ry + 5);
      ctx.lineTo(p.rx - 5, p.ry);
      ctx.closePath();
      ctx.fill();
    }

    // Tactical Pings
    for (const ping of radar.pings) {
      const p = toRadar(ping.x, ping.z);
      ctx.strokeStyle = ping.color || '#38BDF8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.rx, p.ry, 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(p.rx - 1, p.ry - 1, 2, 2);
    }

    // Deployed Guards
    for (const gd of radar.guards) {
      const p = toRadar(gd.x, gd.z);
      ctx.fillStyle = GUARD_SPECS[gd.kind]?.accent || '#2DD4BF';
      ctx.fillRect(p.rx - 2, p.ry - 2, 4, 4);
    }

    // Squadmates
    for (const ally of radar.allies) {
      const p = toRadar(ally.x, ally.z);
      if (ally.downed) {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.rx - 3, p.ry - 3);
        ctx.lineTo(p.rx + 3, p.ry + 3);
        ctx.moveTo(p.rx + 3, p.ry - 3);
        ctx.lineTo(p.rx - 3, p.ry + 3);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#58B368';
        ctx.fillRect(p.rx - 2, p.ry - 2, 5, 5);
      }
    }

    // Monsters & Bosses
    for (const m of radar.monsters) {
      const p = toRadar(m.x, m.z);
      if (m.isBoss) {
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.moveTo(p.rx, p.ry - 5);
        ctx.lineTo(p.rx + 5, p.ry);
        ctx.lineTo(p.rx, p.ry + 5);
        ctx.lineTo(p.rx - 5, p.ry);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else {
        ctx.fillStyle = p.clamped ? 'rgba(239, 68, 68, 0.7)' : '#EF4444';
        ctx.fillRect(p.rx - 1, p.ry - 1, 3, 3);
      }
    }

    // Center Player Arrow (pointing UP)
    ctx.fillStyle = '#F2EFE9';
    ctx.beginPath();
    ctx.moveTo(half, half - 5);
    ctx.lineTo(half + 4, half + 4);
    ctx.lineTo(half, half + 2);
    ctx.lineTo(half - 4, half + 4);
    ctx.closePath();
    ctx.fill();
  }, [radar]);

  return (
    <div className="bg-[#151A22]/90 border border-white/18 p-1.5">
      <div className="flex items-center justify-between px-0.5 pb-1 font-mono-tech text-[9px] uppercase tracking-wider text-[#989288]">
        <span>Threat Radar</span>
        <span className="text-[#EF4444] tabular-nums">{radar.monsters.length}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={RADAR_SIZE}
        height={RADAR_SIZE}
        className="block border border-white/10"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
};

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  isPaused = false,
  touchControls = false,
  onRequestLock,
  onOpenPause,
  onOpenInvite,
  onSelectWeaponSlot,
}) => {
  const [showScoreboard, setShowScoreboard] = useState(false);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (e.code === 'Tab') {
        e.preventDefault();
        setShowScoreboard(true);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'Tab') setShowScoreboard(false);
    };
    const onBlur = () => setShowScoreboard(false);
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      window.removeEventListener('blur', onBlur);
    };
  }, []);

  const spec = WEAPONS[hud.weapon] || WEAPONS.carbine;
  const loadout = hud.loadout && hud.loadout.length === 4 ? hud.loadout : DEFAULT_LOADOUT;
  const spreadPx = Math.round(Math.min(44, Math.max(4, hud.crosshairSpread * 420)));
  const lowAmmo = !hud.overdriveActive && hud.mag <= Math.ceil(hud.magSize * 0.25);
  const lowHp = hud.hp <= 30;
  const overcharged = hud.hp > hud.maxHp;
  const overchargeBonus = Math.max(0, hud.hp - hud.maxHp);
  const activeUpgradeList = (Object.entries(hud.upgrades) as [UpgradeId, number][]).filter(
    ([, lvl]) => lvl > 0
  );
  const guardSpec = GUARD_SPECS[hud.selectedGuard] || GUARD_SPECS.sentry;
  const overdriveReady = hud.overdriveCharge >= 100 && !hud.overdriveActive;
  const biomeDef = BIOMES[hud.biome] || BIOMES.dust;
  const equippedPerkDef = TACTICAL_PERKS[hud.tacticalPerk] || TACTICAL_PERKS.scavenger;
  const activeWeaponSkin = hud.equippedSkins?.[hud.weapon] || 'standard';
  const weatherSpec = WEATHER_SPECS[hud.weather?.kind || 'clear'] || WEATHER_SPECS.clear;
  const activeStorm = hud.weather && hud.weather.kind !== 'clear' && hud.weather.intensity > 0.05;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none overflow-hidden">
      {/* Marksman Optical Scope Overlay */}
      {hud.adsScope && hud.alive && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-full h-full relative"
            style={{
              background:
                'radial-gradient(circle at center, transparent 0%, transparent 29%, rgba(10,12,15,0.96) 30%, rgba(10,12,15,0.99) 100%)',
            }}
          >
            <div className="absolute left-0 right-0 top-1/2 h-[2px] -translate-y-1/2 bg-[#0D1015]/90" />
            <div className="absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-[#0D1015]/90" />
            <div className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -translate-x-1/2 -translate-y-1/2 bg-[#EF4444]" />
            <div className="absolute left-1/2 top-[54%] w-4 h-[2px] -translate-x-1/2 bg-[#0D1015]/80" />
            <div className="absolute left-1/2 top-[58%] w-6 h-[2px] -translate-x-1/2 bg-[#0D1015]/80" />
          </div>
        </div>
      )}

      {/* Overdrive Golden-Cyan Rim Vignette */}
      {hud.overdriveActive && (
        <div
          className="absolute inset-0"
          style={{
            boxShadow:
              'inset 0 0 84px 16px rgba(245, 158, 11, 0.42), inset 0 0 24px 4px rgba(56, 189, 248, 0.55)',
          }}
        />
      )}

      {/* Dynamic Weather Peripheral Atmospheric Rim (never blocks center aim) */}
      {activeStorm && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: Math.min(0.68, hud.weather.intensity * 0.68),
            boxShadow:
              hud.weather.kind === 'sandstorm'
                ? 'inset 0 0 110px 26px rgba(180, 110, 42, 0.56)'
                : hud.weather.kind === 'acid_rain'
                ? hud.weatherSheltered
                  ? 'inset 0 0 64px 10px rgba(101, 163, 13, 0.25)'
                  : 'inset 0 0 96px 22px rgba(132, 204, 22, 0.48)'
                : hud.weather.kind === 'blizzard'
                ? 'inset 0 0 110px 26px rgba(186, 230, 253, 0.48)'
                : hud.weather.kind === 'ash_storm'
                ? 'inset 0 0 105px 24px rgba(194, 65, 12, 0.45)'
                : 'inset 0 0 94px 18px rgba(34, 211, 238, 0.38)',
          }}
        />
      )}

      {/* Environmental Hazard Screen-Edge Field Tint */}
      {hud.insideHazard && hud.insideHazardAlpha > 0.03 && (
        <div
          className="absolute inset-0"
          style={{
            opacity: hud.insideHazardAlpha * 0.65,
            boxShadow:
              hud.insideHazard === 'radiation'
                ? 'inset 0 0 86px 18px rgba(132, 204, 22, 0.52)'
                : hud.insideHazard === 'gravity_shift'
                ? 'inset 0 0 76px 14px rgba(168, 85, 247, 0.46)'
                : 'inset 0 0 84px 16px rgba(56, 189, 248, 0.5)',
          }}
        />
      )}

      {/* Golden Kill-Confirm Screen-Edge Gleam */}
      {hud.killFlashAlpha > 0.02 && (
        <div
          className="absolute inset-0"
          style={{
            opacity: hud.killFlashAlpha * 0.58,
            boxShadow: 'inset 0 0 72px 14px rgba(245, 158, 11, 0.55)',
          }}
        />
      )}

      {/* Pickup / Upgrade Tinted Edge Flash */}
      {hud.pickupFlashAlpha > 0.02 && hud.pickupFlashColor && (
        <div
          className="absolute inset-0"
          style={{
            opacity: hud.pickupFlashAlpha * 0.5,
            boxShadow: `inset 0 0 64px 12px ${hud.pickupFlashColor}`,
          }}
        />
      )}

      {/* Retro Pixelated Blood Visor Splatter (Close-Range Gibs & Melee Hits) */}
      {hud.bloodVisorAlpha > 0.02 && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            opacity: Math.min(0.92, hud.bloodVisorAlpha * 0.92),
            transform: `translateY(${Math.round((1 - hud.bloodVisorAlpha) * 14)}px)`,
          }}
        >
          <svg
            viewBox="0 0 320 180"
            preserveAspectRatio="none"
            className="w-full h-full"
            shapeRendering="crispEdges"
          >
            {/* Outer crimson rim spatter clusters (rotated/mirrored per seed, center aim stays clear) */}
            <g
              transform={
                hud.bloodVisorSeed % 2 === 0 ? 'translate(320, 0) scale(-1, 1)' : undefined
              }
            >
              {/* Top-left heavy arterial cluster + drip */}
              <rect x="8" y="6" width="14" height="10" fill="#7F1D1D" />
              <rect x="12" y="10" width="10" height="8" fill="#B91C1C" />
              <rect x="20" y="4" width="6" height="6" fill="#991B1B" />
              <rect x="14" y="18" width="4" height="16" fill="#991B1B" />
              <rect x="15" y="34" width="2" height="10" fill="#DC2626" />
              <rect x="34" y="12" width="4" height="4" fill="#B91C1C" />
              <rect x="42" y="20" width="3" height="3" fill="#DC2626" />

              {/* Bottom-left jagged splatter */}
              <rect x="18" y="146" width="16" height="12" fill="#690B0E" />
              <rect x="24" y="140" width="10" height="10" fill="#B91C1C" />
              <rect x="38" y="152" width="6" height="6" fill="#991B1B" />
              <rect x="12" y="132" width="5" height="6" fill="#DC2626" />
              <rect x="48" y="160" width="4" height="4" fill="#B91C1C" />

              {/* Right-flank arterial spray + vertical streak */}
              <rect x="286" y="34" width="16" height="12" fill="#7F1D1D" />
              <rect x="292" y="40" width="12" height="8" fill="#B91C1C" />
              <rect x="296" y="48" width="4" height="22" fill="#991B1B" />
              <rect x="297" y="70" width="2" height="12" fill="#DC2626" />
              <rect x="272" y="28" width="5" height="5" fill="#B91C1C" />
              <rect x="266" y="44" width="3" height="4" fill="#DC2626" />

              {/* Bottom-right thick clot + droplets */}
              <rect x="274" y="138" width="18" height="14" fill="#5C0A0E" />
              <rect x="280" y="134" width="10" height="10" fill="#B91C1C" />
              <rect x="264" y="148" width="6" height="5" fill="#991B1B" />
              <rect x="256" y="140" width="3" height="3" fill="#DC2626" />
            </g>

            {/* Secondary droplets for seed variety */}
            {hud.bloodVisorSeed >= 3 && (
              <g fill="#B91C1C">
                <rect x="76" y="14" width="5" height="5" />
                <rect x="78" y="19" width="2" height="8" fill="#991B1B" />
                <rect x="234" y="16" width="6" height="4" />
                <rect x="236" y="20" width="2" height="9" fill="#7F1D1D" />
                <rect x="88" y="156" width="5" height="4" />
                <rect x="220" y="160" width="4" height="5" />
              </g>
            )}
          </svg>
        </div>
      )}

      {/* Damage screen edge vignette + directional hit wedge */}
      {hud.damageAlpha > 0.02 && (
        <>
          <div
            className="absolute inset-0"
            style={{
              opacity: hud.damageAlpha * 0.72,
              boxShadow: 'inset 0 0 92px 26px rgba(220, 38, 38, 0.72)',
            }}
          />
          {hud.damageAngle !== null && (
            <div
              className="absolute left-1/2 top-1/2 w-48 h-48 -ml-24 -mt-24"
              style={{
                opacity: hud.damageAlpha,
                transform: `rotate(${-hud.damageAngle}rad)`,
              }}
            >
              <div className="mx-auto w-14 h-2 bg-[#EF4444]" />
            </div>
          )}
        </>
      )}

      {/* Projected World-Space Floating Pixel Damage Numbers */}
      {hud.damagePopups.length > 0 && (
        <div className="absolute inset-0 pointer-events-none">
          {hud.damagePopups.map((p) => {
            const colorClass =
              p.kind === 'crystal'
                ? 'text-[#38BDF8] text-base font-extrabold'
                : p.kind === 'kill'
                ? 'text-[#EF4444] text-sm font-extrabold'
                : p.kind === 'head'
                ? 'text-[#F59E0B] text-sm font-extrabold'
                : p.kind === 'pickup'
                ? 'text-[#38BDF8] text-xs font-bold'
                : 'text-[#F2EFE9] text-xs font-bold';
            return (
              <div
                key={p.id}
                className={`absolute -translate-x-1/2 -translate-y-1/2 font-mono-tech tracking-wide whitespace-nowrap ${colorClass}`}
                style={{
                  left: `${p.x}%`,
                  top: `${p.y}%`,
                  opacity: p.alpha,
                  textShadow: '2px 2px 0 #0D1015, -1px -1px 0 #0D1015',
                }}
              >
                {p.text}
              </div>
            );
          })}
        </div>
      )}

      {/* Dynamic Pixel Crosshair */}
      {hud.alive && !hud.adsScope && !hud.upgradeDraft.active && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <div
            className="w-[2px] h-[2px]"
            style={{ backgroundColor: hud.overdriveActive ? '#38BDF8' : '#F2EFE9' }}
          />
          <div
            className="absolute left-1/2 w-[2px] h-2.5 -translate-x-1/2"
            style={{
              bottom: `${spreadPx + 2}px`,
              backgroundColor: hud.overdriveActive ? '#F59E0B' : 'rgba(242,239,233,0.9)',
            }}
          />
          <div
            className="absolute left-1/2 w-[2px] h-2.5 -translate-x-1/2"
            style={{
              top: `${spreadPx + 2}px`,
              backgroundColor: hud.overdriveActive ? '#F59E0B' : 'rgba(242,239,233,0.9)',
            }}
          />
          <div
            className="absolute top-1/2 h-[2px] w-2.5 -translate-y-1/2"
            style={{
              right: `${spreadPx + 2}px`,
              backgroundColor: hud.overdriveActive ? '#F59E0B' : 'rgba(242,239,233,0.9)',
            }}
          />
          <div
            className="absolute top-1/2 h-[2px] w-2.5 -translate-y-1/2"
            style={{
              left: `${spreadPx + 2}px`,
              backgroundColor: hud.overdriveActive ? '#F59E0B' : 'rgba(242,239,233,0.9)',
            }}
          />
        </div>
      )}

      {/* Contextual [E] Fortify / Rebuild / Revive Prompt (desktop only; MobileControls renders an interactive hold button) */}
      {!touchControls && hud.interactPrompt && hud.alive && !hud.upgradeDraft.active && (
        <div className="absolute left-1/2 top-[58%] -translate-x-1/2 px-3.5 py-1.5 bg-[#151A22]/92 border border-[#F59E0B]/70 font-mono-tech text-xs font-semibold text-[#F2EFE9] whitespace-nowrap">
          {hud.interactPrompt}
        </div>
      )}

      {/* Crisp X Hitmarker */}
      {hud.hitmarkerAlpha > 0.02 && (
        <svg
          width="36"
          height="36"
          viewBox="0 0 36 36"
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{ opacity: hud.hitmarkerAlpha }}
          shapeRendering="crispEdges"
        >
          {(() => {
            const col =
              hud.hitmarkerType === 'kill'
                ? '#EF4444'
                : hud.hitmarkerType === 'head'
                ? '#F59E0B'
                : '#F2EFE9';
            const sw = hud.hitmarkerType === 'body' ? 2 : 3;
            return (
              <g stroke={col} strokeWidth={sw}>
                <line x1="6" y1="6" x2="13" y2="13" />
                <line x1="30" y1="6" x2="23" y2="13" />
                <line x1="6" y1="30" x2="13" y2="23" />
                <line x1="30" y1="30" x2="23" y2="23" />
              </g>
            );
          })()}
        </svg>
      )}

      {/* Multi-Kill / Wave Evolution Center Callout */}
      {hud.comboLabel && hud.comboAlpha > 0.02 && !hud.upgradeDraft.active && (
        <div
          className="absolute top-[30%] left-1/2 -translate-x-1/2 text-center"
          style={{ opacity: hud.comboAlpha }}
        >
          <div
            className="font-display font-bold text-2xl tracking-[0.2em] uppercase text-[#F59E0B] whitespace-nowrap"
            style={{ textShadow: '3px 3px 0 #0D1015, -1px -1px 0 #0D1015' }}
          >
            {hud.comboLabel}
          </div>
        </div>
      )}

      {/* Top-Left Pause button + Quick Invite + Click-to-Aim prompt */}
      <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-30 flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
        <button
          type="button"
          onClick={onOpenPause}
          aria-label="Pause game"
          className={`flex items-center gap-1.5 bg-[#151A22]/90 border border-white/18 text-xs font-mono-tech text-[#F2EFE9] hover:border-[#F59E0B] active:bg-[#1E242E] cursor-pointer ${
            touchControls ? 'min-h-[44px] min-w-[44px] px-3 justify-center' : 'px-2.5 py-1.5'
          }`}
        >
          <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
          <span className={touchControls ? 'hidden sm:inline' : ''}>
            {touchControls ? 'Pause' : 'Esc / P'}
          </span>
        </button>
        {onOpenInvite && (
          <button
            type="button"
            onClick={onOpenInvite}
            aria-label="Invite friends"
            className={`flex items-center gap-1.5 bg-[#151A22]/90 border border-[#38BDF8]/45 text-xs font-mono-tech text-[#38BDF8] hover:border-[#38BDF8] active:bg-[#1E242E] cursor-pointer ${
              touchControls ? 'min-h-[44px] min-w-[44px] px-2.5 justify-center' : 'px-2.5 py-1.5'
            }`}
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Invite</span>
          </button>
        )}
        {!touchControls && !isPaused && !hud.pointerLocked && hud.alive && !hud.upgradeDraft.active && (
          <button
            type="button"
            onClick={onRequestLock}
            className="px-3 py-1.5 bg-[#F59E0B] text-[#11151B] text-xs font-mono-tech font-bold uppercase tracking-wide cursor-pointer"
          >
            Click Arena to Lock Aim
          </button>
        )}
      </div>

      {/* Top-Left Compact Squad + Match Bounties */}
      <div
        className={`absolute top-14 left-4 flex-col gap-2 max-w-[225px] ${
          touchControls ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {hud.squad.length > 1 && (
          <div className="bg-[#151A22]/82 border border-white/10 px-2.5 py-2 space-y-1.5">
            <div className="font-mono-tech text-[10px] uppercase tracking-wider text-[#989288] border-b border-white/10 pb-1">
              Squad Co-Op ({hud.squad.length})
            </div>
            {hud.squad.map((m) => (
              <div key={m.id} className="space-y-0.5 font-mono-tech text-[11px] tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      m.downed
                        ? 'text-[#F59E0B] font-bold truncate'
                        : m.alive
                        ? 'text-[#F2EFE9] font-semibold truncate'
                        : 'text-[#EF4444] line-through truncate'
                    }
                  >
                    {m.callsign} {m.isBot ? 'AI' : ''}
                  </span>
                  <span className={m.downed ? 'text-[#EF4444] font-bold' : 'text-[#A8A298]'}>
                    {m.downed ? 'SOS!' : m.alive ? `${m.hp} HP` : 'DOWN'}
                  </span>
                </div>
                <div className="h-1 w-full bg-[#0D1015]">
                  <div
                    className="h-full"
                    style={{
                      width: `${
                        m.downed
                          ? 25
                          : m.alive
                          ? Math.max(4, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100))
                          : 0
                      }%`,
                      backgroundColor: m.downed ? '#F59E0B' : m.alive ? '#58B368' : '#EF4444',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {hud.bounties.length > 0 && (
          <div className="bg-[#151A22]/80 border border-white/12 px-2.5 py-2 space-y-1">
            <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-wider text-[#989288] border-b border-white/10 pb-1">
              <span>Field Missions</span>
              <span className="text-[#F59E0B]">+CR</span>
            </div>
            {hud.bounties.map((b) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-2 font-mono-tech text-[11px] tabular-nums"
              >
                <span className={b.done ? 'text-[#58B368] line-through truncate' : 'text-[#D4CEC3] truncate'}>
                  {b.label}
                </span>
                <span className={b.done ? 'text-[#58B368] font-bold shrink-0' : 'text-[#F59E0B] font-semibold shrink-0'}>
                  {b.done ? `+${b.rewardCredits}c` : `${b.current}/${b.target}`}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Top-Center Wave Telemetry + Boss Health Bar + Story Comms + Supply Drop Strip */}
      <div className="absolute top-3 sm:top-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 max-w-[calc(100vw-130px)]">
        <div className="flex items-center gap-1.5 sm:gap-2.5 px-2.5 sm:px-4 py-1 sm:py-1.5 bg-[#151A22]/90 border border-white/15 font-mono-tech text-[11px] sm:text-xs text-[#E8E3D9] tabular-nums whitespace-nowrap">
          {hud.storyChapterId ? (
            <>
              <span className="font-display font-bold text-xs sm:text-sm text-[#C084FC]">
                CH.0{hud.storyChapterId}
              </span>
              <span className="text-white/25">·</span>
              <span className="font-display font-bold text-xs sm:text-sm text-[#F59E0B]">
                W{Math.max(1, hud.wave - (getStoryChapter(hud.storyChapterId)?.startWave || 1) + 1)}/{hud.storyTargetWaves || 3}
              </span>
            </>
          ) : (
            <span className="font-display font-bold text-xs sm:text-sm text-[#F59E0B]">W{hud.wave}</span>
          )}
          <span className="text-white/25 hidden sm:inline">·</span>
          <span className="font-semibold text-[#F2EFE9] hidden sm:inline">{hud.evolutionName}</span>
          <span className="text-white/25">·</span>
          <span>
            <span className="font-bold text-[#EF4444]">{hud.monstersRemaining}</span>/{hud.monstersTotal}
          </span>
          <span className="text-white/25">·</span>
          <span>{hud.kills} K</span>
          {hud.isDaily && (
            <>
              <span className="text-white/25">·</span>
              <span className="text-[#F97316] font-bold">2x</span>
            </>
          )}
          <span className="text-white/25 hidden md:inline">·</span>
          <span className="text-[#A8A298] hidden md:inline">{hud.pingMs}ms · {hud.fps} FPS</span>
        </div>

        {/* Dynamic Weather Live Tactical Strip */}
        {activeStorm && !hud.upgradeDraft.active && (
          <div
            className="flex items-center gap-2 px-3 py-1 bg-[#11161F]/92 border font-mono-tech text-[10px] sm:text-[11px] tabular-nums whitespace-nowrap"
            style={{ borderColor: `${weatherSpec.accent}88` }}
          >
            <span className="inline-flex items-center gap-1 font-bold uppercase tracking-wider" style={{ color: weatherSpec.accent }}>
              {hud.weather.kind === 'sandstorm' ? (
                <Wind className="w-3.5 h-3.5" />
              ) : hud.weather.kind === 'acid_rain' ? (
                <CloudRain className="w-3.5 h-3.5" />
              ) : hud.weather.kind === 'blizzard' ? (
                <Snowflake className="w-3.5 h-3.5" />
              ) : hud.weather.kind === 'ash_storm' ? (
                <Flame className="w-3.5 h-3.5" />
              ) : (
                <CloudLightning className="w-3.5 h-3.5" />
              )}
              {weatherSpec.shortName}
            </span>
            <span className="text-white/25">·</span>
            <span className="text-[#E8E3D9]">{weatherSpec.effectLabel}</span>
            {hud.weather.kind === 'acid_rain' && (
              <>
                <span className="text-white/25">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-bold uppercase ${
                    hud.weatherSheltered ? 'text-[#58B368]' : 'text-[#A3E635]'
                  }`}
                >
                  <Shield className="w-3 h-3" />
                  {hud.weatherSheltered ? 'Sheltered' : 'Find Cover'}
                </span>
              </>
            )}
            <span className="text-white/25">·</span>
            <span className="text-[#A8A298]">{Math.max(1, Math.ceil(hud.weather.timeLeft))}s</span>
          </div>
        )}

        {/* Story Mode Live Tactical Radio Comms */}
        {hud.storyComm && hud.storyComm.alpha > 0.02 && !hud.upgradeDraft.active && (
          <div
            className="w-[440px] max-w-[92vw] bg-[#11161F]/94 border px-3.5 py-2 space-y-1 transition-opacity"
            style={{
              opacity: hud.storyComm.alpha,
              borderColor:
                hud.storyComm.mood === 'urgent'
                  ? 'rgba(239, 68, 68, 0.72)'
                  : hud.storyComm.mood === 'victory'
                  ? 'rgba(88, 179, 104, 0.75)'
                  : 'rgba(56, 189, 248, 0.65)',
            }}
          >
            <div className="flex items-center justify-between font-mono-tech text-[10px] uppercase tracking-widest">
              <span
                className="inline-flex items-center gap-1.5 font-bold"
                style={{
                  color:
                    hud.storyComm.mood === 'urgent'
                      ? '#EF4444'
                      : hud.storyComm.mood === 'victory'
                      ? '#58B368'
                      : '#38BDF8',
                }}
              >
                <Radio className="w-3 h-3" />
                {hud.storyComm.speaker}
              </span>
              <span className="text-[#8F897F]">ENCRYPTED COMMS</span>
            </div>
            <div className="font-mono-tech text-[11px] sm:text-xs text-[#F2EFE9] leading-snug">
              &ldquo;{hud.storyComm.text}&rdquo;
            </div>
          </div>
        )}

        {/* Dedicated Boss Health & Weakpoint Crystal Bar */}
        {hud.activeBoss && (
          <div className="w-[390px] max-w-[90vw] bg-[#151A22]/94 border border-[#EF4444]/65 px-3.5 py-2 space-y-1.5">
            <div className="flex items-center justify-between font-mono-tech text-[11px] tabular-nums">
              <span className="font-display font-bold text-sm uppercase tracking-wider text-[#F59E0B]">
                {hud.activeBoss.name}
              </span>
              <div className="flex items-center gap-2">
                <span className="text-[#38BDF8] font-bold tracking-widest">
                  {Array.from({ length: 3 })
                    .map((_, i) => (i < hud.activeBoss!.weakpointsLeft ? '◆' : '◇'))
                    .join(' ')}
                </span>
                <span className="text-[#E8E3D9] font-semibold">
                  {hud.activeBoss.hp}/{hud.activeBoss.maxHp}
                </span>
              </div>
            </div>
            <div className="h-2.5 w-full bg-[#0D1015] border border-white/15">
              <div
                className="h-full bg-[#EF4444] transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.activeBoss.hp / Math.max(1, hud.activeBoss.maxHp)) * 100))}%`,
                }}
              />
            </div>
            {hud.activeBoss.slamCharging && (
              <div className="text-center font-mono-tech text-[11px] font-bold uppercase tracking-widest text-[#FACC15]">
                SHOCKWAVE SLAM INCOMING — JUMP [SPACE] TO DODGE!
              </div>
            )}
          </div>
        )}

        {/* Mid-Wave Supply Drop Beacon Capture Progress */}
        {hud.supplyBeacon.active && (
          <div className="w-[310px] bg-[#151A22]/92 border border-[#F59E0B]/65 px-3 py-1.5 space-y-1 font-mono-tech text-[11px] tabular-nums">
            <div className="flex items-center justify-between">
              <span className="text-[#F59E0B] font-bold uppercase">Supply Beacon Active</span>
              <span className="text-[#E8E3D9]">
                {Math.round(hud.supplyBeacon.progress * 100)}% · {Math.ceil(hud.supplyBeacon.timeLeft)}s
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#0D1015]">
              <div
                className="h-full bg-[#F59E0B]"
                style={{ width: `${Math.round(hud.supplyBeacon.progress * 100)}%` }}
              />
            </div>
          </div>
        )}

        {/* Active Environmental Hazards Telemetry Strip */}
        {hud.hazards.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {hud.hazards.map((hz) => {
              const hzSpec = HAZARD_SPECS[hz.kind];
              const isInside = hud.insideHazard === hz.kind && hz.phase === 'active';
              return (
                <div
                  key={hz.id}
                  className="px-3 py-1 bg-[#151A22]/92 border font-mono-tech text-[11px] flex items-center gap-2 tabular-nums whitespace-nowrap"
                  style={{ borderColor: hzSpec.accent }}
                >
                  <span className="font-bold uppercase" style={{ color: hzSpec.accent }}>
                    {hzSpec.name}
                  </span>
                  <span className="text-white/25">·</span>
                  <span className="text-[#E8E3D9]">
                    {hz.phase === 'warning'
                      ? `FORMING ${Math.ceil(hz.timeLeft)}s`
                      : `${Math.ceil(hz.timeLeft)}s`}
                  </span>
                  {isInside && (
                    <>
                      <span className="text-white/25">·</span>
                      <span className="font-bold text-[#FACC15]">
                        {hz.kind === 'gravity_shift' ? 'LOW-G ACTIVE' : 'LEAVE ZONE!'}
                      </span>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Center Action Banner */}
        {hud.bannerText && !hud.upgradeDraft.active && (
          <div className="px-4 py-1 bg-[#151A22]/90 border-b-2 border-[#F59E0B] font-mono-tech text-xs font-bold tracking-wider uppercase text-[#F2EFE9] whitespace-nowrap">
            {hud.bannerText}
          </div>
        )}
      </div>

      {/* Top-Right Pixel Threat Radar + Compact Kill Feed */}
      <div
        className={`absolute top-3 right-3 sm:top-4 sm:right-4 flex flex-col items-end gap-2 ${
          touchControls ? 'origin-top-right scale-[0.68] sm:scale-[0.82] md:scale-100' : ''
        }`}
      >
        <PixelRadar radar={hud.radar} />

        {hud.killFeed.length > 0 && (
          <div className={`flex-col items-end gap-1 max-w-[310px] ${touchControls ? 'hidden md:flex' : 'flex'}`}>
            {hud.killFeed.slice(0, 4).map((kf) => (
              <div
                key={kf.id}
                className="px-2.5 py-1 bg-[#151A22]/84 border border-white/10 font-mono-tech text-[11px] flex items-center gap-1.5 text-[#E8E3D9]"
              >
                <span className="font-semibold text-[#F59E0B]">{kf.killerName}</span>
                <span className="text-[#948E84]">
                  [
                  {kf.weapon === 'grenade'
                    ? 'FRAG'
                    : kf.weapon === 'barrel'
                    ? 'BLAST'
                    : kf.weapon === 'turret'
                    ? 'GUARD'
                    : kf.weapon === 'tesla'
                    ? 'TESLA'
                    : kf.weapon === 'barrier'
                    ? 'LASER'
                    : kf.weapon === 'monster'
                    ? 'CLAW'
                    : WEAPONS[kf.weapon]?.shortName || 'GUN'}
                  {kf.headshot ? ' CRIT' : ''}]
                </span>
                <span className="text-[#F2EFE9]">{kf.victimName}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Co-Op Last Stand Crawl Overlay (player can still aim & fire P22 pistol!) */}
      {hud.downed && hud.alive && hud.matchPhase === 'playing' && (
        <div className="absolute bottom-28 left-1/2 -translate-x-1/2 px-6 py-3 bg-[#1A0D0E]/92 border border-[#EF4444]/80 text-center space-y-1.5 min-w-[320px]">
          <div className="font-display font-bold text-lg tracking-widest uppercase text-[#EF4444]">
            Last Stand — Crawl &amp; Defend!
          </div>
          <div className="font-mono-tech text-xs text-[#E8E3D9] tabular-nums">
            Bleedout in <span className="text-[#F59E0B] font-bold">{hud.downedTimer.toFixed(1)}s</span> · Teammates hold [E] to revive
          </div>
          {hud.reviveProgress > 0.01 && (
            <div className="space-y-1 pt-1">
              <div className="font-mono-tech text-[11px] font-bold text-[#58B368] uppercase">
                Being Revived {Math.round(hud.reviveProgress * 100)}%
              </div>
              <div className="h-2 w-full bg-[#0D1015] border border-[#58B368]/50">
                <div
                  className="h-full bg-[#58B368]"
                  style={{ width: `${Math.round(hud.reviveProgress * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Eliminated / Co-Op Revival Overlay */}
      {!hud.alive && hud.matchPhase === 'playing' && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#120808]/45">
          <div className="px-8 py-5 bg-[#151A22]/94 border border-[#EF4444]/60 text-center space-y-2">
            <div className="font-display font-bold text-2xl tracking-widest uppercase text-[#EF4444]">
              Operator Down
            </div>
            <div className="font-mono-tech text-xs text-[#D4CEC3]">
              Overrun by <span className="text-[#F2EFE9] font-semibold">{hud.lastKiller}</span>
            </div>
            {hud.canQuickRespawn ? (
              <div className="font-mono-tech text-sm font-bold text-[#58B368] pt-1 uppercase tracking-wider">
                {touchControls
                  ? `Tap Redeploy Below (${Math.max(0.1, hud.respawnEta).toFixed(1)}s)`
                  : `Press Space to Redeploy (${Math.max(0.1, hud.respawnEta).toFixed(1)}s)`}
              </div>
            ) : (
              <div className="font-mono-tech text-sm text-[#F59E0B] pt-1 tabular-nums">
                Squad revival in {Math.max(0.1, hud.respawnEta).toFixed(1)}s
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom-Left Armor, Overdrive, Scrap & Guard Cluster (hidden when MobileControls active so thumb zone stays unobstructed) */}
      {!touchControls && (
      <div className="absolute bottom-5 left-5 bg-[#151A22]/90 border border-white/15 px-4 py-3 min-w-[274px] space-y-2">
        <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10 font-mono-tech text-[10px] uppercase tracking-wider">
          <span className="truncate">
            <span className="text-[#8F897F]">PERK · </span>
            <span className="font-bold" style={{ color: equippedPerkDef.accent }}>
              {equippedPerkDef.name}
            </span>
          </span>
          {hud.streak >= 4 ? (
            <span className="text-[#F59E0B] font-bold shrink-0">STREAK x{hud.streak}</span>
          ) : hud.activePerk ? (
            <span className="text-[#38BDF8] font-semibold shrink-0">{hud.activePerk}</span>
          ) : (
            <span className="text-[#8F897F] shrink-0">{equippedPerkDef.shortTag.split(' ')[0]}</span>
          )}
        </div>

        {/* Overdrive Ultimate Meter ([Q]) */}
        <div className="space-y-1">
          <div className="flex items-center justify-between font-mono-tech text-[11px] tabular-nums">
            <span
              className={`inline-flex items-center gap-1 uppercase tracking-wider font-bold ${
                hud.overdriveActive
                  ? 'text-[#38BDF8]'
                  : overdriveReady
                  ? 'text-[#F59E0B]'
                  : 'text-[#A8A298]'
              }`}
            >
              <Zap className="w-3 h-3" />
              {hud.overdriveActive
                ? `OVERDRIVE ${hud.overdriveTimeLeft.toFixed(1)}s`
                : overdriveReady
                ? 'OVERDRIVE READY [Q]'
                : 'OVERDRIVE [Q]'}
            </span>
            <span className="text-[#F2EFE9] font-semibold">
              {hud.overdriveActive ? 'ACTIVE' : `${Math.round(hud.overdriveCharge)}%`}
            </span>
          </div>
          <div className="h-1.5 w-full bg-[#0D1015] border border-white/12 overflow-hidden">
            <div
              className="h-full transition-all duration-100"
              style={{
                width: `${
                  hud.overdriveActive
                    ? Math.max(0, Math.min(100, (hud.overdriveTimeLeft / 6.5) * 100))
                    : Math.max(0, Math.min(100, hud.overdriveCharge))
                }%`,
                backgroundColor: hud.overdriveActive
                  ? '#38BDF8'
                  : overdriveReady
                  ? '#F59E0B'
                  : '#D97706',
              }}
            />
          </div>
        </div>

        {/* Aegis Guard Shield Bar (shown once unlocked) */}
        {hud.maxShield > 0 && (
          <div className="space-y-1">
            <div className="flex items-baseline justify-between font-mono-tech text-[11px] tabular-nums">
              <span className="uppercase tracking-wider text-[#38BDF8]">Aegis Shield</span>
              <span className="font-bold text-[#38BDF8]">
                {hud.shield}/{hud.maxShield}
              </span>
            </div>
            <div className="h-1.5 w-full bg-[#0D1015] border border-[#38BDF8]/30">
              <div
                className="h-full bg-[#38BDF8] transition-all duration-100"
                style={{ width: `${Math.max(0, Math.min(100, (hud.shield / hud.maxShield) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Vitality / HP Bar */}
        <div className="flex items-baseline justify-between font-mono-tech tabular-nums">
          <span className="text-[11px] uppercase tracking-wider text-[#A8A298]">
            {overcharged ? 'Overcharge' : 'Vitality'}
          </span>
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-2xl font-bold leading-none ${
                lowHp ? 'text-[#EF4444]' : overcharged ? 'text-[#38BDF8]' : 'text-[#F2EFE9]'
              }`}
            >
              {hud.hp}
            </span>
            <span className="text-[11px] text-[#8F897F]">/{hud.maxHp}</span>
            {overchargeBonus > 0 && (
              <span className="text-[11px] font-bold text-[#38BDF8]">+{overchargeBonus}</span>
            )}
          </div>
        </div>
        <div className="relative h-2.5 w-full bg-[#0D1015] border border-white/12 overflow-hidden">
          <div
            className="h-full transition-all duration-100"
            style={{
              width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`,
              backgroundColor: lowHp ? '#EF4444' : hud.hp > hud.maxHp * 0.55 ? '#58B368' : '#F59E0B',
            }}
          />
          {overchargeBonus > 0 && (
            <div
              className="absolute inset-y-0 left-0 bg-[#38BDF8]"
              style={{ width: `${Math.min(100, (overchargeBonus / 35) * 100)}%` }}
            />
          )}
        </div>

        {/* Scrap + Selected Guard ([V]/[F]) + Frag ([G]) + Stance */}
        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] font-mono-tech text-[#B4AEA4] tabular-nums border-t border-white/10">
          <span className="text-[#F59E0B] font-bold">SCRAP: {hud.scrap}</span>
          <span style={{ color: guardSpec.accent }} className="font-semibold">
            [V] {guardSpec.shortName} [F]
            {guardSpec.scrapCost > 0 ? ` ${guardSpec.scrapCost}s` : ` ${hud.turretCount}/${hud.maxTurrets}`}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-[10px] font-mono-tech text-[#989288] tabular-nums">
          <span className={hud.sliding ? 'text-[#F59E0B] font-bold' : ''}>
            {hud.sliding ? 'SLIDE' : hud.crouching ? 'CROUCH' : hud.sprinting ? 'SPRINT' : 'STAND'}
          </span>
          <span>FRAG [G]: {hud.grenades}</span>
          <span>PING [T] · FORTIFY [E]</span>
        </div>
      </div>
      )}

      {/* Bottom-Center Synergies + Installed Upgrades Summary */}
      {!touchControls && (hud.synergies.length > 0 || activeUpgradeList.length > 0) && (
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 hidden lg:flex flex-col items-center gap-1.5">
          {hud.synergies.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1 bg-[#151A22]/90 border border-[#38BDF8]/50 font-mono-tech text-[10px] uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-[#38BDF8]" />
              {hud.synergies.map((sid, idx) => (
                <React.Fragment key={sid}>
                  {idx > 0 && <span className="text-white/25">·</span>}
                  <span style={{ color: SYNERGIES[sid].accent }} className="font-bold">
                    {SYNERGIES[sid].name}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}

          {activeUpgradeList.length > 0 && (
            <div className="flex items-center gap-2.5 px-3.5 py-1.5 bg-[#151A22]/82 border border-white/10 font-mono-tech text-[10px] text-[#C8C2B8]">
              {activeUpgradeList.slice(0, 5).map(([uid, lvl], idx) => (
                <React.Fragment key={uid}>
                  {idx > 0 && <span className="text-white/20">·</span>}
                  <span className="whitespace-nowrap">
                    <span style={{ color: UPGRADES[uid].accent }} className="font-semibold">
                      {UPGRADES[uid].name.split(' ')[0]}
                    </span>{' '}
                    Lv{lvl}
                  </span>
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Weapon Inspect Showcase Card (visible while inspecting weapon) */}
      {hud.inspecting && hud.alive && !hud.upgradeDraft.active && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 bg-[#12161E]/92 border border-[#F59E0B]/55 px-3.5 sm:px-4 py-2 sm:py-2.5 min-w-[250px] sm:min-w-[300px] max-w-[92vw] sm:max-w-[420px] space-y-1.5 arcade-bevel ${
            touchControls ? 'top-[156px] sm:top-[64px]' : 'bottom-24'
          }`}
        >
          <div className="flex items-center justify-between gap-4 font-mono-tech">
            <div className="flex items-center gap-2">
              <span
                className="w-2.5 h-2.5 inline-block border border-white/30"
                style={{
                  backgroundColor: WEAPON_SKINS[activeWeaponSkin]?.accent || '#F59E0B',
                }}
              />
              <span className="font-display font-bold text-xs sm:text-sm uppercase tracking-widest text-[#F2EFE9]">
                {spec.name}
                {hud.weaponMk > 1 ? ` MK.${hud.weaponMk}` : ''}
              </span>
            </div>
            <span
              className="text-[10px] uppercase tracking-wider font-semibold"
              style={{ color: WEAPON_SKINS[activeWeaponSkin]?.accent || '#F59E0B' }}
            >
              {WEAPON_SKINS[activeWeaponSkin]?.name || 'Standard Issue'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 font-mono-tech text-[10px] uppercase text-[#C8C2B8]">
            <span className="px-1.5 py-0.5 bg-[#0D1015] border border-white/12">
              {spec.pellets > 1 ? `${spec.damage}×${spec.pellets} DMG` : `${spec.damage} DMG`}
            </span>
            <span className="px-1.5 py-0.5 bg-[#0D1015] border border-white/12">
              {spec.rpm} RPM
            </span>
            {hud.weaponMk >= 2 && (
              <span className="px-1.5 py-0.5 bg-[#0D1015] border border-[#38BDF8]/40 text-[#38BDF8]">
                MK.2 OPTIC
              </span>
            )}
            {hud.weaponMk >= 3 && (
              <span className="px-1.5 py-0.5 bg-[#0D1015] border border-[#F59E0B]/45 text-[#F59E0B]">
                MK.3 HARDWARE
              </span>
            )}
            {hud.weaponMk >= 4 && (
              <span className="px-1.5 py-0.5 bg-[#0D1015] border border-[#A855F7]/50 text-[#C084FC]">
                MK.4 RAILS
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 pt-0.5">
            <div className="h-1 flex-1 bg-[#0D1015] overflow-hidden">
              <div
                className="h-full bg-[#F59E0B]"
                style={{ width: `${Math.round(hud.inspectProgress * 100)}%` }}
              />
            </div>
            <span className="font-mono-tech text-[9px] uppercase tracking-wider text-[#989288] whitespace-nowrap">
              {touchControls ? 'TAP FIRE TO CANCEL' : 'LMB FIRE TO CANCEL'}
            </span>
          </div>
        </div>
      )}

      {/* Bottom-Right Weapon & Custom 4-Slot Loadout Cluster (desktop only; MobileControls renders tappable strip) */}
      {!touchControls && (
      <div className="absolute bottom-5 right-5 bg-[#151A22]/90 border border-white/15 px-4 py-3 min-w-[286px] space-y-2">
        <div className="flex items-center justify-between text-[11px] font-mono-tech">
          <span className="font-semibold text-[#F59E0B] tracking-wider">
            {spec.name} {hud.weaponMk > 1 ? `MK.${hud.weaponMk}` : ''}
          </span>
          <div className="flex items-center gap-2 text-[#A8A298]">
            <span className={hud.inspecting ? 'text-[#F59E0B] font-semibold' : 'text-[#8F897F]'}>
              [I/X] INSPECT
            </span>
            <span>{spec.auto ? 'AUTO' : 'SEMI'}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 font-mono-tech tabular-nums">
          <div className="flex items-baseline gap-1.5">
            <span
              className={`text-3xl font-bold leading-none ${
                hud.overdriveActive
                  ? 'text-[#38BDF8]'
                  : lowAmmo
                  ? 'text-[#EF4444]'
                  : 'text-[#F2EFE9]'
              }`}
            >
              {hud.overdriveActive ? '∞' : hud.mag}
            </span>
            <span className="text-sm text-[#8F897F]">/ {hud.reserve}</span>
          </div>

          <div className="flex flex-col items-end">
            <WeaponSprite
              weaponId={hud.weapon}
              skinId={activeWeaponSkin}
              className="w-24 h-10"
            />
            {hud.reloading && !hud.overdriveActive && (
              <span className="text-[10px] font-semibold text-[#F59E0B] uppercase">Reloading</span>
            )}
            {hud.overdriveActive && (
              <span className="text-[10px] font-bold text-[#38BDF8] uppercase">OVERDRIVE</span>
            )}
          </div>
        </div>

        {hud.reloading && !hud.overdriveActive ? (
          <div className="h-1.5 w-full bg-[#0D1015] border border-white/12">
            <div
              className="h-full bg-[#F59E0B]"
              style={{ width: `${Math.round(hud.reloadProgress * 100)}%` }}
            />
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-1 pt-0.5 font-mono-tech text-[10px]">
            {loadout.map((wid, idx) => (
              <button
                key={`${wid}_${idx}`}
                type="button"
                onClick={() => onSelectWeaponSlot?.(idx)}
                className={`pointer-events-auto px-1 py-1 text-center border flex flex-col items-center gap-0.5 cursor-pointer ${
                  hud.weapon === wid
                    ? 'border-[#F59E0B] text-[#F2EFE9] bg-[#F59E0B]/15 font-semibold'
                    : 'border-white/10 text-[#8F897F] hover:border-white/25'
                }`}
              >
                <WeaponSprite
                  weaponId={wid}
                  skinId={hud.equippedSkins?.[wid] || 'standard'}
                  className="w-11 h-4"
                />
                <span className="truncate w-full leading-none">
                  {idx + 1} {WEAPONS[wid]?.shortName || 'GUN'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
      )}

      {/* TAB Live Squad Scoreboard Overlay */}
      {showScoreboard && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0D1015]/72">
          <div className="w-full max-w-2xl bg-[#151A22]/96 border border-white/20 p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-white/12 pb-2.5">
              <div className="font-display font-bold text-lg tracking-wider uppercase text-[#F2EFE9]">
                Squad Telemetry · {hud.roomId} ({biomeDef.name} · {hud.mapLayoutName})
              </div>
              <div className="font-mono-tech text-xs text-[#F59E0B] tabular-nums">
                Wave {hud.wave} · {hud.evolutionName} · {hud.monstersRemaining} Left
              </div>
            </div>
            <table className="w-full text-left font-mono-tech text-xs tabular-nums">
              <thead className="text-[#8F897F] border-b border-white/10">
                <tr>
                  <th className="py-1.5 font-medium">Operator</th>
                  <th className="py-1.5 font-medium text-right">Slain</th>
                  <th className="py-1.5 font-medium text-right">Downs</th>
                  <th className="py-1.5 font-medium text-right">Crits</th>
                  <th className="py-1.5 font-medium text-right">Breached</th>
                  <th className="py-1.5 font-medium text-right">Acc</th>
                  <th className="py-1.5 font-medium text-right">Rank</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {hud.scoreboard.map((row) => (
                  <tr key={row.id} className="text-[#E8E3D9]">
                    <td className="py-2 font-semibold flex items-center gap-2">
                      <RankBadge tier={row.tier} size={16} />
                      <span>{row.callsign}</span>
                      {row.isBot && <span className="text-[10px] text-[#58B368]">ALLY AI</span>}
                    </td>
                    <td className="py-2 text-right font-bold text-[#F59E0B]">{row.kills}</td>
                    <td className="py-2 text-right">{row.deaths}</td>
                    <td className="py-2 text-right">{row.headshots}</td>
                    <td className="py-2 text-right">{row.blocksDestroyed}</td>
                    <td className="py-2 text-right">{row.accuracy}%</td>
                    <td className="py-2 text-right text-[#A8A298]">{row.rp} RP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
