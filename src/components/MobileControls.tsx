import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bomb,
  Crosshair,
  Eye,
  Flame,
  Hammer,
  RotateCw,
  Shield,
  Wrench,
  Zap,
} from 'lucide-react';
import { DEFAULT_LOADOUT, GUARD_SPECS, WEAPONS } from '../../shared/protocol';
import type { HudSnapshot, IronbyteEngine } from '../game/engine';
import { WeaponSprite } from './WeaponSprite';

interface MobileControlsProps {
  hud: HudSnapshot;
  engineRef: React.RefObject<IronbyteEngine | null>;
}

const JOYSTICK_MAX_R = 52;
const JOYSTICK_DEADZONE = 0.14;

export const MobileControls: React.FC<MobileControlsProps> = ({ hud, engineRef }) => {
  // Left joystick tracking (zero React re-renders during drag)
  const joyZoneRef = useRef<HTMLDivElement | null>(null);
  const joyRingRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const joySprintBadgeRef = useRef<HTMLDivElement | null>(null);
  const joyPointerId = useRef<number | null>(null);
  const joyOrigin = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Right swipe-look tracking
  const lookPointerId = useRef<number | null>(null);
  const lookLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Primary Fire button (supports drag-to-aim while holding Fire!)
  const firePointerId = useRef<number | null>(null);
  const fireLast = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const leftFirePointerId = useRef<number | null>(null);
  const interactPointerId = useRef<number | null>(null);

  const [firingVisual, setFiringVisual] = useState(false);

  // Release any held touch inputs cleanly on unmount
  useEffect(() => {
    return () => {
      engineRef.current?.setTouchMove(0, 0, false);
      engineRef.current?.setTouchFire(false);
      engineRef.current?.setTouchInteract(false);
    };
  }, [engineRef]);

  const resetJoystickVisual = () => {
    if (joyRingRef.current) {
      joyRingRef.current.style.transform = 'translate3d(0px, 0px, 0)';
      joyRingRef.current.style.opacity = '0.68';
    }
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    if (joySprintBadgeRef.current) {
      joySprintBadgeRef.current.style.opacity = '0';
    }
  };

  // --- LEFT JOYSTICK HANDLERS ---
  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    joyPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);

    const zoneRect = joyZoneRef.current?.getBoundingClientRect();
    if (zoneRect && joyRingRef.current) {
      // Base resting center of ring is at bottom-left (left: 24px + 60px = 84px, bottom: 24px + 60px = 84px)
      const restCx = zoneRect.left + 84;
      const restCy = zoneRect.bottom - 84;
      const clampedX = Math.max(zoneRect.left + 64, Math.min(zoneRect.right - 64, e.clientX));
      const clampedY = Math.max(zoneRect.top + 64, Math.min(zoneRect.bottom - 64, e.clientY));
      joyOrigin.current = { x: clampedX, y: clampedY };
      joyRingRef.current.style.transform = `translate3d(${clampedX - restCx}px, ${clampedY - restCy}px, 0)`;
      joyRingRef.current.style.opacity = '0.95';
    } else {
      joyOrigin.current = { x: e.clientX, y: e.clientY };
    }

    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
    engineRef.current?.setTouchMove(0, 0, false);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    e.preventDefault();
    const rawDx = e.clientX - joyOrigin.current.x;
    const rawDy = e.clientY - joyOrigin.current.y;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(JOYSTICK_MAX_R, dist);
    const angle = Math.atan2(rawDy, rawDx);
    const kx = Math.cos(angle) * clampedDist;
    const ky = Math.sin(angle) * clampedDist;

    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate3d(${kx}px, ${ky}px, 0)`;
    }

    const normMag = clampedDist / JOYSTICK_MAX_R;
    if (normMag < JOYSTICK_DEADZONE) {
      engineRef.current?.setTouchMove(0, 0, false);
      if (joySprintBadgeRef.current) joySprintBadgeRef.current.style.opacity = '0';
      return;
    }

    const scaled = (normMag - JOYSTICK_DEADZONE) / (1 - JOYSTICK_DEADZONE);
    const nx = Math.cos(angle) * scaled;
    const ny = -Math.sin(angle) * scaled; // upward swipe = +forward
    const autoSprint = ny > 0.74 && normMag > 0.82;
    if (joySprintBadgeRef.current) {
      joySprintBadgeRef.current.style.opacity = autoSprint ? '1' : '0';
    }
    engineRef.current?.setTouchMove(nx, ny, autoSprint);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    resetJoystickVisual();
    engineRef.current?.setTouchMove(0, 0, false);
  };

  // --- RIGHT LOOK PAD HANDLERS ---
  const handleLookDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== null) return;
    e.preventDefault();
    lookPointerId.current = e.pointerId;
    lookLast.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleLookMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    e.preventDefault();
    const dx = e.clientX - lookLast.current.x;
    const dy = e.clientY - lookLast.current.y;
    lookLast.current = { x: e.clientX, y: e.clientY };
    // Subtle speed curve: precise micro-aim on slow drags, snappy 180 turns on fast flicks
    const speed = Math.hypot(dx, dy);
    const accel = speed > 10 ? Math.min(1.65, 1 + (speed - 10) * 0.022) : 1.0;
    engineRef.current?.applyTouchLook(dx * accel, dy * accel);
  };

  const handleLookUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (lookPointerId.current !== e.pointerId) return;
    lookPointerId.current = null;
  };

  // --- PRIMARY FIRE BUTTON (HOLD + DRAG TO AIM!) ---
  const handleFireDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (firePointerId.current !== null) return;
    firePointerId.current = e.pointerId;
    fireLast.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
    setFiringVisual(true);
    engineRef.current?.setTouchFire(true);
  };

  const handleFireMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerId.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const dx = e.clientX - fireLast.current.x;
    const dy = e.clientY - fireLast.current.y;
    fireLast.current = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25) {
      engineRef.current?.applyTouchLook(dx, dy);
    }
  };

  const handleFireUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (firePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    firePointerId.current = null;
    if (leftFirePointerId.current === null) {
      setFiringVisual(false);
      engineRef.current?.setTouchFire(false);
    }
  };

  // --- SECONDARY LEFT FIRE BUTTON ---
  const handleLeftFireDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (leftFirePointerId.current !== null) return;
    leftFirePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setFiringVisual(true);
    engineRef.current?.setTouchFire(true);
  };

  const handleLeftFireUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (leftFirePointerId.current !== e.pointerId) return;
    e.stopPropagation();
    leftFirePointerId.current = null;
    if (firePointerId.current === null) {
      setFiringVisual(false);
      engineRef.current?.setTouchFire(false);
    }
  };

  // --- CONTEXTUAL INTERACT (HOLD TO REVIVE / TAP TO FORTIFY) ---
  const handleInteractDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    interactPointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    engineRef.current?.setTouchInteract(true);
  };

  const handleInteractUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (interactPointerId.current !== e.pointerId) return;
    e.stopPropagation();
    interactPointerId.current = null;
    engineRef.current?.setTouchInteract(false);
  };

  const loadout = hud.loadout?.length === 4 ? hud.loadout : DEFAULT_LOADOUT;
  const guardSpec = GUARD_SPECS[hud.selectedGuard] || GUARD_SPECS.sentry;
  const overdriveReady = hud.overdriveCharge >= 100 && !hud.overdriveActive;
  const lowHp = hud.hp <= 30;
  const lowAmmo = !hud.overdriveActive && hud.mag <= Math.max(2, Math.floor(hud.magSize * 0.25));

  return (
    <div
      className="touch-controls-layer fixed inset-0 z-20 pointer-events-none select-none overflow-hidden"
      style={{
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      {/* LEFT HALF: Floating Virtual Analog Movement Joystick Zone */}
      <div
        ref={joyZoneRef}
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        className="pointer-events-auto absolute left-0 bottom-0 top-[72px] w-[44%]"
      >
        {/* Resting & Floating Joystick Ring */}
        <div
          ref={joyRingRef}
          className="pointer-events-none absolute left-6 bottom-6 w-[120px] h-[120px] rounded-full border-2 border-white/25 bg-[#0D1015]/40 flex items-center justify-center will-change-transform"
          style={{ opacity: 0.68 }}
        >
          {/* Directional Ticks */}
          <div className="absolute top-1.5 w-1.5 h-1.5 bg-white/35" />
          <div className="absolute bottom-1.5 w-1.5 h-1.5 bg-white/25" />
          <div className="absolute left-1.5 w-1.5 h-1.5 bg-white/25" />
          <div className="absolute right-1.5 w-1.5 h-1.5 bg-white/25" />

          {/* Auto-Sprint Indicator */}
          <div
            ref={joySprintBadgeRef}
            className="absolute -top-6 px-2 py-0.5 bg-[#F59E0B]/90 text-[#11151B] font-mono-tech text-[9px] font-bold uppercase tracking-wider transition-opacity duration-75"
            style={{ opacity: 0 }}
          >
            SPRINT
          </div>

          {/* Thumb Knob */}
          <div
            ref={joyKnobRef}
            className="w-12 h-12 rounded-full bg-[#F2EFE9]/30 border-2 border-[#F59E0B]/85 shadow-lg will-change-transform"
          />
        </div>
      </div>

      {/* RIGHT HALF: Smooth Swipe-to-Look Surface */}
      <div
        onPointerDown={handleLookDown}
        onPointerMove={handleLookMove}
        onPointerUp={handleLookUp}
        onPointerCancel={handleLookUp}
        className="pointer-events-auto absolute right-0 bottom-0 top-[72px] w-[56%]"
      />

      {/* LEFT-THUMB SECONDARY FIRE TRIGGER (for aim-right + shoot-left players) */}
      {hud.alive && (
        <button
          type="button"
          onPointerDown={handleLeftFireDown}
          onPointerUp={handleLeftFireUp}
          onPointerCancel={handleLeftFireUp}
          aria-label="Secondary Fire"
          className={`pointer-events-auto absolute left-5 bottom-[164px] w-[52px] h-[52px] rounded-full border-2 flex items-center justify-center transition-transform active:scale-95 ${
            firingVisual
              ? 'bg-[#EF4444]/85 border-[#FCA5A5] text-white'
              : 'bg-[#151A22]/75 border-[#F59E0B]/60 text-[#F59E0B]'
          }`}
        >
          <Flame className="w-5 h-5" />
        </button>
      )}

      {/* CONTEXTUAL INTERACT BUTTON (Revive Ally / Fortify Cover) */}
      {hud.alive && !hud.downed && hud.interactPrompt && (
        <button
          type="button"
          onPointerDown={handleInteractDown}
          onPointerUp={handleInteractUp}
          onPointerCancel={handleInteractUp}
          className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-[132px] min-h-[46px] px-5 py-2 bg-[#F59E0B]/92 active:bg-[#FBBF24] border-2 border-[#FEF3C7] text-[#11151B] font-mono-tech text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg"
        >
          <Hammer className="w-4 h-4 shrink-0" />
          <span>{hud.interactPrompt.replace(/\[HOLD E\]\s*|\[E\]\s*/g, '')}</span>
        </button>
      )}

      {/* QUICK REDEPLOY TAP BUTTON WHEN DEAD */}
      {!hud.alive && hud.canQuickRespawn && (
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            e.stopPropagation();
            engineRef.current?.triggerTouchRespawn();
          }}
          className="pointer-events-auto absolute left-1/2 -translate-x-1/2 bottom-[120px] min-h-[48px] px-6 py-2.5 bg-[#58B368] active:bg-[#4ADE80] border-2 border-white/60 text-[#0B0F14] font-display font-bold text-sm uppercase tracking-widest shadow-xl"
        >
          Tap to Redeploy
        </button>
      )}

      {/* RIGHT-THUMB ERGONOMIC COMBAT CLUSTER */}
      {hud.alive && (
        <div className="pointer-events-none absolute right-3 sm:right-4 bottom-3 sm:bottom-4 flex flex-col items-end gap-2 sm:gap-2.5 origin-bottom-right max-sm:scale-[0.92]">
          {/* Upper Utility Row: Inspect, Overdrive, Guard + Cycle */}
          {!hud.downed && (
            <div className="pointer-events-auto flex items-center gap-2">
              {/* Inspect Weapon */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerTouchInspect();
                }}
                aria-label="Inspect Weapon"
                className={`w-[44px] h-[44px] border flex flex-col items-center justify-center font-mono-tech text-[9px] uppercase active:scale-95 ${
                  hud.inspecting
                    ? 'bg-[#F59E0B]/90 border-[#FEF3C7] text-[#11151B] font-bold'
                    : 'bg-[#151A22]/78 border-white/20 text-[#E8E3D9]'
                }`}
              >
                <Eye className="w-4 h-4" />
                <span className="leading-none mt-0.5">INSP</span>
              </button>

              {/* Deploy Guard + Cycle Guard */}
              <div className="flex items-center">
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.triggerTouchDeployGuard();
                  }}
                  aria-label="Deploy Guard"
                  className="h-[44px] min-w-[54px] px-2 bg-[#151A22]/80 active:bg-[#232B38] border border-white/20 flex flex-col items-center justify-center font-mono-tech text-[9px] uppercase"
                  style={{ borderColor: `${guardSpec.accent}80`, color: guardSpec.accent }}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span className="leading-none mt-0.5 font-bold">
                    {guardSpec.shortName.slice(0, 5)}
                  </span>
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.triggerTouchCycleGuard();
                  }}
                  aria-label="Switch Guard Type"
                  className="w-[34px] h-[44px] bg-[#0D1015]/85 active:bg-[#1E242E] border border-l-0 border-white/20 text-[#C8C2B8] font-mono-tech text-[10px] font-bold flex items-center justify-center"
                >
                  ⇄
                </button>
              </div>

              {/* Overdrive Ultimate */}
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerTouchOverdrive();
                }}
                aria-label="Activate Overdrive"
                className={`w-[48px] h-[48px] rounded-full border-2 flex flex-col items-center justify-center font-mono-tech text-[9px] font-bold uppercase transition-transform active:scale-95 ${
                  hud.overdriveActive
                    ? 'bg-[#38BDF8]/85 border-white text-[#0B0F14]'
                    : overdriveReady
                    ? 'bg-[#F59E0B] border-[#FEF3C7] text-[#11151B] shadow-[0_0_16px_rgba(245,158,11,0.75)]'
                    : 'bg-[#151A22]/75 border-white/20 text-[#989288]'
                }`}
              >
                <Zap className="w-4 h-4" />
                <span className="leading-none">
                  {hud.overdriveActive ? `${hud.overdriveTimeLeft.toFixed(0)}s` : `${Math.round(hud.overdriveCharge)}%`}
                </span>
              </button>
            </div>
          )}

          {/* Middle Action Row: Frag, Reload, ADS */}
          <div className="pointer-events-auto flex items-center gap-2.5">
            {!hud.downed && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerTouchGrenade();
                }}
                aria-label="Throw Grenade"
                className="w-[46px] h-[46px] rounded-full bg-[#151A22]/80 active:bg-[#232B38] border border-white/25 text-[#F2EFE9] flex flex-col items-center justify-center font-mono-tech text-[10px] font-bold"
              >
                <Bomb className="w-4 h-4 text-[#F97316]" />
                <span className="leading-none mt-0.5">{hud.grenades}</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                engineRef.current?.triggerTouchReload();
              }}
              aria-label="Reload Weapon"
              className={`w-[50px] h-[50px] rounded-full border-2 flex flex-col items-center justify-center font-mono-tech text-[10px] font-bold active:scale-95 ${
                hud.reloading
                  ? 'bg-[#F59E0B]/85 border-[#FEF3C7] text-[#11151B]'
                  : lowAmmo
                  ? 'bg-[#1A0D0E]/88 border-[#EF4444] text-[#EF4444]'
                  : 'bg-[#151A22]/82 border-white/25 text-[#F2EFE9]'
              }`}
            >
              <RotateCw className={`w-4 h-4 ${hud.reloading ? 'animate-spin' : ''}`} />
              <span className="leading-none mt-0.5">
                {hud.overdriveActive ? '∞' : hud.mag}
              </span>
            </button>

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                engineRef.current?.toggleTouchAds();
              }}
              aria-label="Toggle Aim Down Sights"
              className={`w-[52px] h-[52px] rounded-full border-2 flex flex-col items-center justify-center font-mono-tech text-[9px] font-bold uppercase active:scale-95 ${
                hud.ads
                  ? 'bg-[#38BDF8]/88 border-white text-[#0B0F14]'
                  : 'bg-[#151A22]/82 border-white/25 text-[#F2EFE9]'
              }`}
            >
              <Crosshair className="w-5 h-5" />
              <span className="leading-none mt-0.5">ADS</span>
            </button>
          </div>

          {/* Primary Bottom Row: Crouch/Slide, Jump, and Large 72px FIRE (hold + drag to aim) */}
          <div className="pointer-events-auto flex items-end gap-2.5">
            {!hud.downed && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerTouchSlideOrCrouch();
                }}
                aria-label="Crouch or Slide"
                className={`w-[50px] h-[50px] rounded-full border-2 flex flex-col items-center justify-center font-mono-tech text-[9px] font-bold uppercase active:scale-95 ${
                  hud.sliding || hud.crouching
                    ? 'bg-[#F59E0B]/85 border-[#FEF3C7] text-[#11151B]'
                    : 'bg-[#151A22]/82 border-white/25 text-[#E8E3D9]'
                }`}
              >
                <ArrowDown className="w-4 h-4" />
                <span className="leading-none">{hud.sprinting ? 'SLIDE' : 'CRCH'}</span>
              </button>
            )}

            {!hud.downed && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  engineRef.current?.triggerTouchJump();
                }}
                aria-label="Jump"
                className="w-[54px] h-[54px] rounded-full bg-[#151A22]/84 active:bg-[#2A3342] border-2 border-white/30 text-[#F2EFE9] flex flex-col items-center justify-center font-mono-tech text-[9px] font-bold uppercase active:scale-95"
              >
                <ArrowUp className="w-5 h-5" />
                <span className="leading-none">JUMP</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={handleFireDown}
              onPointerMove={handleFireMove}
              onPointerUp={handleFireUp}
              onPointerCancel={handleFireUp}
              aria-label="Fire Weapon"
              className={`w-[74px] h-[74px] rounded-full border-2 flex flex-col items-center justify-center font-display font-bold text-xs tracking-widest uppercase shadow-xl transition-transform ${
                firingVisual
                  ? 'bg-[#EF4444]/92 border-[#FECACA] text-white scale-95 shadow-[0_0_24px_rgba(239,68,68,0.85)]'
                  : 'bg-[#DC2626]/82 border-[#F59E0B]/90 text-[#F2EFE9]'
              }`}
            >
              <Flame className="w-6 h-6" />
              <span className="leading-none mt-0.5 text-[10px]">FIRE</span>
            </button>
          </div>
        </div>
      )}

      {/* COMPACT MOBILE VITALS + TAPPABLE 4-SLOT WEAPON BAR
          Landscape/Tablet: bottom-center cleanly between thumbs.
          Narrow Portrait Phones (<640px): cleanly tucked below the top bar so bottom thumbs stay 100% open! */}
      <div className="pointer-events-auto absolute left-1/2 -translate-x-1/2 top-[56px] sm:top-auto sm:bottom-3 flex flex-col items-center gap-1.5 w-[236px] sm:w-auto sm:max-w-[calc(100vw-340px)] sm:min-w-[208px]">
        {/* Compact Vitals & Ammo Strip */}
        <div className="w-full bg-[#12161E]/86 border border-white/15 px-2.5 py-1.5 space-y-1 font-mono-tech tabular-nums">
          <div className="flex items-center justify-between gap-2 text-[10px]">
            <div className="flex items-center gap-1.5">
              <span className={`font-bold ${lowHp ? 'text-[#EF4444]' : 'text-[#58B368]'}`}>
                HP {hud.hp}
              </span>
              {hud.maxShield > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[#38BDF8] font-bold">
                  <Shield className="w-2.5 h-2.5" />
                  {hud.shield}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[#F59E0B] font-bold">{hud.scrap}s</span>
              <span className={lowAmmo ? 'text-[#EF4444] font-bold' : 'text-[#F2EFE9] font-bold'}>
                {hud.overdriveActive ? '∞' : hud.mag}/{hud.reserve}
              </span>
            </div>
          </div>

          <div className="flex gap-1 h-1.5 w-full">
            <div className="flex-1 bg-[#0D1015] overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100))}%`,
                  backgroundColor: lowHp ? '#EF4444' : '#58B368',
                }}
              />
            </div>
            {hud.maxShield > 0 && (
              <div className="w-1/3 bg-[#0D1015] overflow-hidden">
                <div
                  className="h-full bg-[#38BDF8] transition-all duration-100"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.shield / Math.max(1, hud.maxShield)) * 100))}%`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        {/* Tappable 4-Slot Weapon Switcher */}
        {!hud.downed && (
          <div className="grid grid-cols-4 gap-1 w-full">
            {loadout.map((wid, idx) => {
              const active = hud.weapon === wid;
              return (
                <button
                  key={`${wid}_${idx}`}
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    engineRef.current?.selectWeaponSlot(idx);
                  }}
                  className={`min-h-[40px] px-1 py-0.5 border flex flex-col items-center justify-center transition-colors ${
                    active
                      ? 'bg-[#F59E0B]/25 border-[#F59E0B] text-[#F2EFE9]'
                      : 'bg-[#12161E]/82 border-white/15 text-[#A8A298]'
                  }`}
                >
                  <WeaponSprite
                    weaponId={wid}
                    skinId={hud.equippedSkins?.[wid] || 'standard'}
                    className="w-9 h-4"
                  />
                  <span className="font-mono-tech text-[8px] leading-none uppercase truncate max-w-full">
                    {WEAPONS[wid].shortName}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
