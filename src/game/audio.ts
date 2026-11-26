import type { BiomeId, BlockMaterialType, WeaponId } from '../../shared/protocol';

class TacticalAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private masterGain: GainNode | null = null;

  public unlock() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.74;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 0.74, this.ctx.currentTime, 0.02);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = ctx.sampleRate * 1.2;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private playNoise(
    duration: number,
    volume: number,
    filterType: BiquadFilterType,
    freqStart: number,
    freqEnd: number,
    delay = 0,
    q = 1.0
  ) {
    if (!this.ctx || !this.noiseBuffer || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freqStart, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  private playTone(
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    volume: number,
    delay = 0
  ) {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playGunshot(weapon: WeaponId, distanceAttenuation = 1.0, upgradeLevel = 0) {
    if (this.muted || distanceAttenuation <= 0.04) return;
    this.unlock();
    const v = Math.min(1, distanceAttenuation);
    const pitchBoost = 1 + Math.min(0.18, upgradeLevel * 0.04);
    const jitter = 0.96 + Math.random() * 0.08;

    if (weapon === 'carbine') {
      // Crisp 5.56mm tactical rifle crack + bolt cycle + punchy mid-low body
      this.playTone('sine', 152 * jitter, 38, 0.095, 0.54 * v);
      this.playTone('triangle', 245 * pitchBoost * jitter, 62, 0.075, 0.36 * v);
      this.playNoise(0.145, 0.56 * v, 'bandpass', 2350 * jitter, 420, 0, 0.78);
      this.playNoise(0.045, 0.34 * v, 'highpass', 4100, 1950, 0.008);
      if (v > 0.6) {
        this.playTone('square', 980 * jitter, 640, 0.022, 0.08 * v, 0.032); // crisp bolt clack
      }
    } else if (weapon === 'shotgun') {
      // Heavy 12-gauge combat shotgun roar + mechanical pump rack
      this.playTone('sine', 128 * jitter, 24, 0.24, 0.78 * v);
      this.playTone('sawtooth', 98 * jitter, 28, 0.15, 0.34 * v);
      this.playNoise(0.34, 0.8 * v, 'lowpass', 2700, 150, 0, 0.65);
      this.playNoise(0.15, 0.42 * v, 'bandpass', 1100, 260, 0.01);
      if (v > 0.65) {
        this.playNoise(0.055, 0.2 * v, 'bandpass', 2500, 1300, 0.22, 2.2);
        this.playTone('square', 680, 420, 0.03, 0.1 * v, 0.22);
        this.playNoise(0.065, 0.24 * v, 'bandpass', 3300, 1850, 0.32, 2.4);
        this.playTone('square', 520, 860, 0.035, 0.11 * v, 0.32);
      }
    } else if (weapon === 'sawedoff') {
      // Earth-shaking twin-barrel cannon boom + wide concussion tail
      this.playTone('sine', 108 * jitter, 20, 0.32, 0.9 * v);
      this.playTone('sawtooth', 148 * jitter, 26, 0.2, 0.48 * v);
      this.playNoise(0.42, 0.88 * v, 'lowpass', 2900, 110, 0, 0.52);
      this.playNoise(0.22, 0.48 * v, 'bandpass', 1250, 220, 0.012);
      this.playNoise(0.38, 0.26 * v, 'lowpass', 620, 90, 0.06);
    } else if (weapon === 'plasma') {
      // Sci-fi XR-9 pulse plasma rifle: resonant magnetic coil zap + sub-harmonic thump
      this.playTone('sawtooth', 1320 * pitchBoost * jitter, 190, 0.12, 0.38 * v);
      this.playTone('sine', 2100 * pitchBoost * jitter, 420, 0.085, 0.26 * v);
      this.playTone('triangle', 280, 68, 0.09, 0.28 * v);
      this.playNoise(0.095, 0.28 * v, 'highpass', 3400, 1250);
    } else if (weapon === 'minigun') {
      // M-600 Vulcan rotary cannon: tight rapid heavy bark + spinning barrel motor buzz
      this.playTone('sine', 170 * jitter, 44, 0.055, 0.44 * v);
      this.playTone('sawtooth', 260 * pitchBoost * jitter, 96, 0.045, 0.24 * v);
      this.playTone('triangle', 125, 138, 0.065, 0.14 * v); // electric rotary whine
      this.playNoise(0.072, 0.48 * v, 'bandpass', 2500 * jitter, 540, 0, 0.9);
    } else if (weapon === 'marksman') {
      // Thunderous .308 sniper crack + outdoor canyon echo + crisp bolt-action cycle
      this.playTone('sine', 162 * jitter, 28, 0.2, 0.68 * v);
      this.playTone('sawtooth', 260 * pitchBoost * jitter, 40, 0.15, 0.46 * v);
      this.playNoise(0.38, 0.72 * v, 'bandpass', 3300, 200, 0, 0.62);
      this.playNoise(0.58, 0.28 * v, 'lowpass', 880, 100, 0.06);
      if (v > 0.65) {
        this.playTone('square', 960, 600, 0.035, 0.1 * v, 0.3);
        this.playNoise(0.055, 0.17 * v, 'highpass', 3300, 2100, 0.4);
        this.playTone('square', 720, 1180, 0.042, 0.11 * v, 0.52);
      }
    } else {
      // P22 Tactical Sidearm: crisp snappy 9mm pop + slide snap
      this.playTone('sine', 186 * jitter, 52, 0.072, 0.4 * v);
      this.playTone('triangle', 290 * pitchBoost * jitter, 78, 0.06, 0.3 * v);
      this.playNoise(0.095, 0.44 * v, 'bandpass', 2950 * jitter, 720, 0, 0.95);
    }

    if (upgradeLevel > 0 && v > 0.5) {
      this.playTone('sine', 960 * pitchBoost, 440, 0.075, 0.12 * v);
    }
  }

  public playWeaponEquip(weapon: WeaponId) {
    if (this.muted) return;
    this.unlock();
    if (weapon === 'plasma') {
      // Sci-fi energy capacitor charge hum
      this.playTone('sine', 340, 1180, 0.18, 0.14);
      this.playTone('triangle', 680, 1520, 0.14, 0.09, 0.04);
      this.playNoise(0.08, 0.08, 'highpass', 2600, 4200, 0.02);
    } else if (weapon === 'minigun') {
      // Heavy steel heft + rotary servo spool-up
      this.playTone('sine', 95, 58, 0.16, 0.24);
      this.playTone('sawtooth', 110, 290, 0.24, 0.12, 0.05);
      this.playNoise(0.14, 0.16, 'bandpass', 1100, 1800, 0.03);
    } else if (weapon === 'shotgun') {
      // Crisp combat pump-action slide clack
      this.playNoise(0.065, 0.16, 'bandpass', 2100, 1100, 0);
      this.playTone('square', 460, 290, 0.04, 0.1, 0.01);
      this.playNoise(0.06, 0.18, 'bandpass', 2800, 1500, 0.085);
      this.playTone('square', 620, 880, 0.04, 0.1, 0.09);
    } else if (weapon === 'sawedoff') {
      // Heavy twin-barrel breech snap shut
      this.playTone('triangle', 220, 110, 0.09, 0.22);
      this.playNoise(0.08, 0.2, 'bandpass', 1650, 720, 0.04);
      this.playTone('square', 740, 460, 0.035, 0.11, 0.09);
    } else if (weapon === 'marksman') {
      // Precision bolt & heavy rifle sling settle
      this.playNoise(0.08, 0.12, 'bandpass', 1800, 900);
      this.playTone('square', 880, 1240, 0.032, 0.09, 0.07);
      this.playTone('triangle', 340, 190, 0.07, 0.12, 0.11);
    } else if (weapon === 'pistol') {
      // Quick holster draw + crisp slide snap
      this.playNoise(0.055, 0.11, 'highpass', 2400, 1400);
      this.playTone('square', 1150, 760, 0.025, 0.09, 0.04);
    } else {
      // Carbine tactical receiver & charging handle snap
      this.playNoise(0.065, 0.13, 'bandpass', 2200, 1200);
      this.playTone('square', 680, 980, 0.032, 0.09, 0.055);
    }
  }

  public playAdsToggle(weapon: WeaponId, entering: boolean) {
    if (this.muted) return;
    this.unlock();
    if (weapon === 'marksman') {
      this.playTone('sine', entering ? 520 : 760, entering ? 840 : 460, 0.06, 0.06);
      this.playNoise(0.045, 0.06, 'bandpass', entering ? 2400 : 1800, entering ? 1600 : 1100);
    } else if (weapon === 'plasma') {
      this.playTone('sine', entering ? 620 : 940, entering ? 980 : 580, 0.055, 0.05);
    } else {
      this.playNoise(0.04, 0.055, 'bandpass', entering ? 1600 : 1200, entering ? 980 : 720);
    }
  }

  public playTurretShot(distanceAttenuation = 0.6) {
    if (this.muted || distanceAttenuation <= 0.05) return;
    this.unlock();
    const v = Math.min(0.7, distanceAttenuation);
    this.playTone('square', 460, 140, 0.06, 0.2 * v);
    this.playNoise(0.07, 0.24 * v, 'bandpass', 2400, 900, 0, 1.4);
  }

  public playPlasmaSpit(distanceAttenuation = 0.7) {
    if (this.muted || distanceAttenuation <= 0.05) return;
    this.unlock();
    const v = Math.min(0.85, distanceAttenuation);
    this.playTone('sawtooth', 620, 180, 0.18, 0.22 * v);
    this.playNoise(0.14, 0.16 * v, 'bandpass', 1800, 420, 0, 2.0);
  }

  public playOverdriveActivate() {
    this.unlock();
    this.playTone('sine', 180, 44, 0.42, 0.55);
    this.playTone('sawtooth', 320, 1280, 0.34, 0.24, 0.04);
    this.playTone('triangle', 640, 1920, 0.28, 0.22, 0.12);
    this.playNoise(0.32, 0.32, 'highpass', 1600, 4800, 0.06);
  }

  public playScrapPickup(combo = 0) {
    this.unlock();
    const pitch = 740 + Math.min(8, combo) * 95;
    this.playTone('triangle', pitch, pitch * 1.35, 0.065, 0.15);
    this.playTone('sine', pitch * 1.5, pitch * 1.8, 0.07, 0.1, 0.02);
  }

  public playFortify() {
    this.unlock();
    this.playTone('square', 220, 440, 0.09, 0.22);
    this.playTone('triangle', 440, 660, 0.14, 0.22, 0.07);
    this.playNoise(0.12, 0.22, 'bandpass', 1600, 900, 0.03);
  }

  public playTeslaArc() {
    this.unlock();
    this.playTone('sawtooth', 2400, 520, 0.1, 0.18);
    this.playNoise(0.09, 0.24, 'highpass', 3800, 1800);
  }

  public playCrystalShatter() {
    this.unlock();
    this.playTone('sine', 2400, 3600, 0.12, 0.26);
    this.playTone('triangle', 1850, 920, 0.16, 0.22, 0.03);
    this.playNoise(0.18, 0.28, 'highpass', 3200, 1400);
  }

  public playBossSlamCharge() {
    this.unlock();
    this.playTone('sawtooth', 75, 220, 0.65, 0.3);
  }

  public playBossSlamBoom() {
    this.unlock();
    this.playTone('sine', 120, 22, 0.62, 0.92);
    this.playNoise(0.6, 0.8, 'lowpass', 1200, 80);
  }

  public playPingSonar() {
    this.unlock();
    this.playTone('sine', 1240, 1240, 0.08, 0.18);
    this.playTone('sine', 1660, 1660, 0.14, 0.14, 0.07);
  }

  public playSynergyUnlock() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.playTone('triangle', f, f * 1.02, 0.2, 0.24, i * 0.065);
    });
  }

  public playJumpPad() {
    this.unlock();
    this.playTone('sine', 220, 880, 0.24, 0.32);
    this.playNoise(0.18, 0.18, 'highpass', 1200, 3200);
  }

  public playThunder() {
    if (this.muted) return;
    this.unlock();
    this.playTone('sine', 78, 24, 0.9, 0.42);
    this.playNoise(0.95, 0.38, 'lowpass', 580, 70, 0.05);
  }

  public playWeatherShift(kind: string) {
    if (this.muted) return;
    this.unlock();
    if (kind === 'clear') {
      this.playTone('sine', 330, 440, 0.22, 0.1);
      return;
    }
    if (kind === 'sandstorm' || kind === 'blizzard') {
      this.playNoise(1.05, 0.24, 'bandpass', kind === 'blizzard' ? 920 : 480, kind === 'blizzard' ? 1400 : 290);
      this.playTone('sine', 110, 68, 0.75, 0.14);
    } else if (kind === 'acid_rain') {
      this.playNoise(0.85, 0.2, 'highpass', 2600, 1400);
      this.playTone('triangle', 165, 92, 0.55, 0.12);
    } else if (kind === 'ion_storm') {
      this.playThunder();
      this.playTone('sawtooth', 840, 210, 0.24, 0.12, 0.04);
    } else {
      // ash_storm
      this.playNoise(0.9, 0.24, 'lowpass', 420, 120);
      this.playTone('sine', 64, 34, 0.85, 0.2);
    }
  }

  public playWeatherGust(kind: string) {
    if (this.muted) return;
    this.unlock();
    if (kind === 'sandstorm' || kind === 'blizzard') {
      this.playNoise(0.7, 0.09, 'bandpass', kind === 'blizzard' ? 1150 : 520, kind === 'blizzard' ? 760 : 310);
    } else if (kind === 'acid_rain') {
      this.playNoise(0.45, 0.075, 'highpass', 3200, 2100);
    } else if (kind === 'ion_storm') {
      this.playNoise(0.32, 0.08, 'bandpass', 1900, 950);
    } else if (kind === 'ash_storm') {
      this.playNoise(0.65, 0.08, 'lowpass', 340, 140);
    }
  }

  public playRevive() {
    this.unlock();
    this.playTone('sine', 440, 880, 0.16, 0.22);
    this.playTone('triangle', 659.25, 1318.5, 0.22, 0.22, 0.1);
  }

  public playBeaconCapture() {
    this.unlock();
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.playTone('sine', f, f, 0.18, 0.22, i * 0.06));
  }

  public playDryFire() {
    this.unlock();
    this.playTone('square', 1400, 900, 0.025, 0.14);
    this.playNoise(0.02, 0.12, 'highpass', 3500, 2500);
  }

  public playReloadStep(step: 'mag_out' | 'mag_in' | 'bolt' | 'shell', weapon: WeaponId = 'carbine') {
    this.unlock();
    if (weapon === 'plasma') {
      if (step === 'mag_out') {
        this.playTone('sine', 920, 280, 0.12, 0.16);
        this.playNoise(0.07, 0.1, 'highpass', 2400, 1200);
      } else if (step === 'mag_in') {
        this.playTone('triangle', 320, 980, 0.14, 0.2);
        this.playTone('sine', 640, 1280, 0.12, 0.12, 0.04);
      } else {
        this.playTone('sine', 880, 1560, 0.14, 0.16);
      }
      return;
    }
    if (weapon === 'minigun') {
      if (step === 'mag_out') {
        this.playTone('sine', 140, 65, 0.12, 0.26);
        this.playNoise(0.1, 0.22, 'bandpass', 1200, 480);
      } else if (step === 'mag_in') {
        this.playTone('triangle', 180, 82, 0.14, 0.3);
        this.playNoise(0.09, 0.24, 'bandpass', 1700, 920, 0.03);
      } else {
        this.playTone('sawtooth', 120, 320, 0.22, 0.14);
        this.playNoise(0.12, 0.18, 'bandpass', 2000, 1200, 0.04);
      }
      return;
    }
    if (step === 'mag_out') {
      this.playTone('square', weapon === 'pistol' ? 680 : 520, 310, 0.05, 0.12);
      this.playNoise(0.06, 0.14, 'bandpass', 1800, 900);
    } else if (step === 'mag_in') {
      this.playTone('triangle', weapon === 'pistol' ? 320 : 240, 120, 0.06, 0.24);
      this.playNoise(0.05, 0.18, 'bandpass', 2200, 1400, 0.02);
    } else if (step === 'bolt') {
      this.playNoise(0.055, 0.18, 'highpass', weapon === 'marksman' ? 3100 : 2600, 1800);
      this.playTone('square', weapon === 'marksman' ? 1050 : 900, 1380, 0.042, 0.12, 0.06);
    } else {
      this.playTone('triangle', 380, 560, 0.045, 0.18);
      this.playNoise(0.035, 0.12, 'bandpass', 2400, 1600);
    }
  }

  public playInspectStage(stage: 'raise' | 'flip' | 'bolt' | 'spin' | 'settle') {
    if (this.muted) return;
    this.unlock();
    if (stage === 'raise') {
      this.playNoise(0.09, 0.085, 'bandpass', 1100, 1900);
      this.playTone('triangle', 260, 380, 0.06, 0.06, 0.02);
    } else if (stage === 'flip') {
      this.playNoise(0.11, 0.095, 'bandpass', 1500, 900);
      this.playTone('sine', 420, 560, 0.055, 0.055, 0.01);
    } else if (stage === 'bolt') {
      this.playNoise(0.045, 0.11, 'highpass', 2700, 1900);
      this.playTone('square', 920, 1280, 0.032, 0.065, 0.02);
      this.playTone('square', 1180, 820, 0.035, 0.06, 0.14);
    } else if (stage === 'spin') {
      this.playTone('sawtooth', 140, 340, 0.28, 0.065);
      this.playNoise(0.26, 0.08, 'bandpass', 1400, 2600);
    } else {
      this.playNoise(0.075, 0.08, 'bandpass', 950, 620);
      this.playTone('triangle', 220, 145, 0.06, 0.075, 0.02);
    }
  }

  public playHitmarker(headshot: boolean, killed: boolean) {
    this.unlock();
    if (headshot) {
      this.playTone('triangle', 1750, 2550, 0.085, 0.3);
      this.playTone('sine', 2800, 2000, 0.11, 0.22, 0.015);
      this.playNoise(0.045, 0.22, 'highpass', 3400, 2200);
    } else {
      this.playTone('triangle', 980, 580, 0.045, 0.24);
      this.playNoise(0.028, 0.16, 'bandpass', 2600, 1600);
    }
    if (killed) {
      this.playTone('sine', 210, 62, 0.09, 0.26);
      this.playTone('square', 523.25, 523.25, 0.06, 0.14, 0.05);
      this.playTone('square', 783.99, 783.99, 0.12, 0.16, 0.105);
    }
  }

  public playPlayerHurt(shielded = false) {
    this.unlock();
    if (shielded) {
      this.playTone('sine', 540, 240, 0.1, 0.24);
      this.playNoise(0.08, 0.16, 'highpass', 2200, 1200);
    } else {
      // Tactical operator pain grunt + heavy flesh impact
      this.playTone('sawtooth', 165, 72, 0.13, 0.32);
      this.playTone('triangle', 240, 118, 0.11, 0.18, 0.015);
      this.playNoise(0.1, 0.24, 'bandpass', 780, 240);
    }
  }

  public playPlayerDowned() {
    if (this.muted) return;
    this.unlock();
    // Visceral Last Stand impact + low tactical distress pulse
    this.playTone('sawtooth', 145, 42, 0.36, 0.38);
    this.playNoise(0.24, 0.32, 'lowpass', 720, 140);
    this.playTone('sine', 420, 310, 0.16, 0.18, 0.12);
    this.playTone('sine', 310, 240, 0.22, 0.16, 0.3);
  }

  public playStoryComm(mood: 'info' | 'urgent' | 'victory' = 'info') {
    if (this.muted) return;
    this.unlock();
    // Tactical military radio squelch + encrypted transmission tone
    this.playNoise(0.055, 0.11, 'bandpass', 2600, 1800, 0, 2.2);
    if (mood === 'urgent') {
      this.playTone('square', 960, 740, 0.07, 0.12, 0.04);
      this.playTone('square', 960, 740, 0.07, 0.12, 0.14);
    } else if (mood === 'victory') {
      this.playTone('triangle', 660, 990, 0.12, 0.16, 0.04);
      this.playTone('triangle', 990, 1320, 0.16, 0.16, 0.14);
    } else {
      this.playTone('sine', 1180, 1480, 0.08, 0.12, 0.04);
    }
  }

  public playShieldBreak() {
    this.unlock();
    this.playTone('sawtooth', 780, 160, 0.26, 0.26);
    this.playNoise(0.24, 0.28, 'highpass', 3200, 900);
  }

  public playShieldRecharge() {
    this.unlock();
    this.playTone('sine', 420, 840, 0.18, 0.14);
  }

  public playMonsterGrowl(evoTier = 1, distFactor = 0.7, isBoss = false) {
    if (this.muted || distFactor <= 0.07) return;
    this.unlock();
    const v = Math.min(0.9, distFactor * (isBoss ? 1.25 : 1.0));
    const jitter = 0.9 + Math.random() * 0.2;

    if (isBoss || evoTier >= 5) {
      // Apex Dreadlord / Alpha Boss: Bone-chilling multi-layered abyssal roar + skeletal wing whoosh
      this.playTone('sawtooth', 92 * jitter, 34, 0.56, 0.34 * v);
      this.playTone('sawtooth', 138 * jitter, 46, 0.48, 0.24 * v, 0.03);
      this.playNoise(0.52, 0.28 * v, 'bandpass', 480, 110, 0, 2.0);
      this.playNoise(0.22, 0.16 * v, 'lowpass', 320, 90, 0.18);
    } else if (evoTier === 4) {
      // Blight Weaver: Eldritch warbling bio-shriek + caustic hiss
      this.playTone('sawtooth', 520 * jitter, 195, 0.34, 0.2 * v);
      this.playTone('triangle', 340 * jitter, 680 * jitter, 0.22, 0.15 * v, 0.04);
      this.playNoise(0.32, 0.22 * v, 'bandpass', 1800, 520, 0, 2.6);
    } else if (evoTier === 3) {
      // Horned Breacher: Deep guttural demon bellows
      this.playTone('sawtooth', 112 * jitter, 48, 0.4, 0.28 * v);
      this.playTone('square', 78 * jitter, 40, 0.32, 0.15 * v, 0.02);
      this.playNoise(0.35, 0.22 * v, 'bandpass', 560, 160, 0, 1.9);
    } else if (evoTier === 2) {
      // Razor Mantis: Rapid insectoid mandible chitter + venomous screech
      this.playTone('square', 1180 * jitter, 720, 0.035, 0.12 * v, 0);
      this.playTone('square', 1320 * jitter, 840, 0.035, 0.12 * v, 0.055);
      this.playTone('sawtooth', 420 * jitter, 180, 0.22, 0.18 * v, 0.09);
      this.playNoise(0.2, 0.18 * v, 'highpass', 2400, 980, 0.04);
    } else {
      // Feral Stalker: Raspy predatory snarl & wet hiss
      this.playTone('sawtooth', 195 * jitter, 84, 0.28, 0.22 * v);
      this.playNoise(0.26, 0.2 * v, 'bandpass', 920, 260, 0, 2.4);
    }
  }

  public playMonsterAttack(evoTier = 1, distFactor = 0.8) {
    if (this.muted || distFactor <= 0.08) return;
    this.unlock();
    const v = Math.min(0.85, distFactor);
    // Razor talon / scythe swipe whoosh + aggressive lunge snap
    this.playNoise(0.14, 0.26 * v, 'bandpass', evoTier >= 3 ? 1100 : 2100, 320, 0, 1.4);
    this.playTone('sawtooth', Math.max(95, 290 - evoTier * 36), 64, 0.16, 0.24 * v);
  }

  public playMonsterDeath(evoTier = 1, isBoss = false, distFactor = 0.85) {
    if (this.muted || distFactor <= 0.08) return;
    this.unlock();
    const v = Math.min(0.9, distFactor * (isBoss ? 1.2 : 1.0));
    const startFreq = isBoss ? 185 : Math.max(140, 480 - evoTier * 62);
    this.playTone('sawtooth', startFreq, 42, isBoss ? 0.65 : 0.3, 0.26 * v);
    this.playTone('triangle', startFreq * 1.45, 58, isBoss ? 0.5 : 0.24, 0.16 * v, 0.03);
    this.playNoise(isBoss ? 0.5 : 0.24, 0.2 * v, 'bandpass', 1400, 220, 0.02, 2.2);
  }

  public playWaveStart(wave: number) {
    this.unlock();
    const base = 110 + Math.min(50, wave * 6);
    this.playTone('sawtooth', base, base * 0.85, 0.55, 0.22);
    this.playTone('triangle', base * 2, base * 2.5, 0.32, 0.18, 0.14);
    this.playTone('square', base * 3, base * 3, 0.24, 0.12, 0.32);
  }

  public playWaveClear() {
    this.unlock();
    const notes = [440, 554.37, 659.25, 880, 1108.73];
    notes.forEach((f, i) => {
      this.playTone('triangle', f, f * 1.01, 0.18, 0.2, i * 0.075);
    });
  }

  public playUpgradePick() {
    this.unlock();
    this.playTone('triangle', 523.25, 783.99, 0.1, 0.22, 0);
    this.playTone('sine', 783.99, 1046.5, 0.16, 0.24, 0.08);
    this.playTone('square', 1046.5, 1567.98, 0.14, 0.12, 0.16);
  }

  public playBlockImpact(material: BlockMaterialType, destroyed: boolean, distFactor = 1.0) {
    if (this.muted || distFactor <= 0.05) return;
    this.unlock();
    const v = Math.min(1, distFactor);
    if (material === 'wood') {
      this.playTone('triangle', destroyed ? 240 : 320, 90, destroyed ? 0.16 : 0.06, 0.28 * v);
      this.playNoise(destroyed ? 0.2 : 0.07, (destroyed ? 0.36 : 0.18) * v, 'bandpass', 1400, 400);
    } else if (material === 'brick') {
      this.playTone('sine', 150, 58, destroyed ? 0.18 : 0.06, 0.3 * v);
      this.playNoise(destroyed ? 0.28 : 0.08, (destroyed ? 0.42 : 0.2) * v, 'bandpass', 1100, 260);
      if (destroyed) this.playNoise(0.24, 0.22 * v, 'highpass', 1800, 800, 0.07);
    } else if (material === 'barrel') {
      this.playTone('square', 720, 480, 0.09, 0.22 * v);
      this.playTone('sine', 1180, 840, 0.12, 0.16 * v);
    } else {
      this.playTone('triangle', 920, 410, 0.06, 0.16 * v);
      this.playNoise(destroyed ? 0.26 : 0.08, (destroyed ? 0.4 : 0.18) * v, 'bandpass', 1800, 350);
    }
  }

  public playExplosion(distFactor = 1.0) {
    if (this.muted || distFactor <= 0.05) return;
    this.unlock();
    const v = Math.min(1, distFactor);
    this.playTone('sine', 115, 22, 0.56, 0.9 * v);
    this.playTone('sawtooth', 80, 24, 0.38, 0.45 * v);
    this.playNoise(0.68, 0.88 * v, 'lowpass', 1700, 90, 0, 0.8);
    this.playNoise(0.4, 0.32 * v, 'bandpass', 950, 220, 0.12);
  }

  public playGrenadeBounce() {
    this.unlock();
    this.playTone('triangle', 680, 460, 0.04, 0.15);
    this.playNoise(0.03, 0.09, 'highpass', 2400, 1600);
  }

  public playGrenadeThrow() {
    if (this.muted) return;
    this.unlock();
    // Pin pull metallic ring + arm throw air whoosh
    this.playTone('sine', 2400, 1750, 0.045, 0.12);
    this.playNoise(0.14, 0.18, 'bandpass', 950, 340, 0.04, 1.1);
  }

  public playJump(exoBoost = false) {
    if (this.muted) return;
    this.unlock();
    this.playNoise(0.08, 0.09, 'bandpass', 620, 280);
    this.playTone('sine', 135, 195, 0.075, 0.085);
    if (exoBoost) {
      this.playTone('triangle', 260, 580, 0.12, 0.1, 0.015);
      this.playNoise(0.11, 0.1, 'highpass', 1800, 3200, 0.01);
    }
  }

  public playFootstep(sprint: boolean, biome: BiomeId = 'dust') {
    if (this.muted) return;
    this.unlock();
    const vol = sprint ? 0.105 : 0.065;
    if (biome === 'frozen') {
      // Crisp snow/ice boot crunch
      this.playNoise(0.055, vol * 1.1, 'bandpass', 1650, 680, 0, 1.5);
    } else if (biome === 'reactor' || biome === 'cyber') {
      // Hollow metallic deck boot step
      this.playTone('triangle', 240, 115, 0.045, vol * 0.75);
      this.playNoise(0.04, vol * 0.9, 'bandpass', 1200, 420);
    } else if (biome === 'jungle') {
      // Damp earth & foliage step
      this.playNoise(0.05, vol, 'bandpass', 880, 260);
    } else {
      // Gravel / basalt crunch (dust / magma)
      this.playNoise(0.045, vol, 'lowpass', 580, 180);
    }
  }

  public playLand() {
    this.unlock();
    this.playTone('sine', 95, 38, 0.09, 0.22);
    this.playNoise(0.07, 0.14, 'lowpass', 420, 140);
  }

  public playShellTink() {
    if (this.muted) return;
    this.unlock();
    const base = 3600 + Math.random() * 900;
    this.playTone('sine', base, base * 0.85, 0.032, 0.055);
  }

  public playSlide() {
    this.unlock();
    this.playNoise(0.28, 0.24, 'bandpass', 1150, 320, 0, 1.2);
    this.playTone('triangle', 120, 58, 0.2, 0.14);
  }

  public playPickup(kind: 'medkit' | 'ammo' | 'overcharge') {
    this.unlock();
    if (kind === 'overcharge') {
      this.playTone('triangle', 523.25, 659.25, 0.08, 0.2, 0);
      this.playTone('triangle', 659.25, 1046.5, 0.14, 0.22, 0.07);
    } else if (kind === 'medkit') {
      this.playTone('sine', 440, 660, 0.08, 0.2, 0);
      this.playTone('sine', 660, 880, 0.12, 0.18, 0.065);
    } else {
      this.playTone('square', 420, 620, 0.055, 0.13, 0);
      this.playNoise(0.05, 0.14, 'bandpass', 2400, 1500, 0.04);
    }
  }

  public playMultiKill(tier: number) {
    this.unlock();
    const baseNotes =
      tier >= 4
        ? [587.33, 739.99, 880, 1174.66]
        : tier === 3
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];
    baseNotes.forEach((f, idx) => {
      this.playTone('square', f, f * 1.01, 0.1, 0.15, idx * 0.065);
    });
  }

  public playBountyComplete() {
    this.unlock();
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.playTone('triangle', f, f, 0.13, 0.2, idx * 0.075);
    });
  }

  public playUiClick() {
    this.unlock();
    this.playTone('square', 680, 860, 0.035, 0.1);
  }

  public playMatchEnd(won: boolean) {
    this.unlock();
    const notes = won ? [440, 554.37, 659.25, 880] : [392, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      this.playTone('square', n, n, 0.16, 0.15, idx * 0.11);
    });
  }

  public playHazardWarning(kind: 'radiation' | 'gravity_shift' | 'ion_surge') {
    this.unlock();
    if (kind === 'radiation') {
      this.playTone('sawtooth', 760, 620, 0.12, 0.14, 0);
      this.playTone('sawtooth', 760, 620, 0.12, 0.14, 0.16);
      this.playNoise(0.08, 0.1, 'highpass', 3200, 1800, 0.04);
    } else if (kind === 'gravity_shift') {
      this.playTone('sine', 120, 390, 0.42, 0.22, 0);
      this.playTone('triangle', 240, 520, 0.36, 0.14, 0.08);
    } else {
      this.playTone('square', 480, 1180, 0.18, 0.14, 0);
      this.playNoise(0.14, 0.12, 'bandpass', 2600, 900, 0.08);
    }
  }

  public playGeigerTick() {
    this.unlock();
    this.playNoise(0.018, 0.12, 'highpass', 4200, 2600, 0);
    this.playTone('square', 1480, 980, 0.015, 0.06, 0.004);
  }

  public playGravityShiftActivate() {
    this.unlock();
    this.playTone('sine', 95, 310, 0.48, 0.24, 0);
    this.playTone('triangle', 420, 190, 0.35, 0.13, 0.1);
  }

  public playIonStrike() {
    this.unlock();
    this.playNoise(0.24, 0.28, 'bandpass', 2800, 420, 0);
    this.playTone('sawtooth', 920, 140, 0.22, 0.2, 0);
    this.playTone('sine', 110, 42, 0.32, 0.26, 0.03);
  }

  public playBloodHit(headshot = false) {
    if (this.muted) return;
    this.unlock();
    // Wet fleshy impact thump + arterial spray
    this.playTone('sine', headshot ? 210 : 145, 48, 0.075, headshot ? 0.32 : 0.22);
    this.playNoise(headshot ? 0.11 : 0.07, headshot ? 0.28 : 0.18, 'bandpass', 1550, 380, 0, 1.8);
    if (headshot) {
      // Bone-crack snap
      this.playNoise(0.035, 0.24, 'highpass', 2600, 1400, 0.008);
    }
  }

  public playHeadPop(distFactor = 1.0) {
    if (this.muted || distFactor <= 0.08) return;
    this.unlock();
    const v = Math.min(1, Math.max(0.28, distFactor));
    // Sub-bass detonation punch + crunchy skull-pop crack + pressurized arterial burst!
    this.playTone('sine', 165, 28, 0.32, 0.72 * v);
    this.playTone('sine', 380, 56, 0.14, 0.54 * v);
    this.playTone('triangle', 840, 145, 0.095, 0.34 * v, 0.008);
    this.playNoise(0.065, 0.54 * v, 'bandpass', 3200, 980, 0, 1.3);
    this.playNoise(0.28, 0.48 * v, 'bandpass', 1420, 210, 0.02, 2.0);
    this.playNoise(0.36, 0.52 * v, 'lowpass', 1350, 110, 0.015, 0.9);
  }

  public playGibExplosion(intensity: 'standard' | 'obliterate' = 'obliterate', distFactor = 1.0) {
    if (this.muted || distFactor <= 0.08) return;
    this.unlock();
    const v = Math.min(1, Math.max(0.3, distFactor)) * (intensity === 'obliterate' ? 1.0 : 0.84);
    // Chest-thumping violent explosion boom + ripping viscera roar + bone-splinter snap + wet splatter tail!
    this.playTone('sine', 138, 22, 0.44, 0.88 * v);
    this.playTone('sawtooth', 96, 26, 0.28, 0.44 * v, 0.008);
    this.playNoise(0.46, 0.74 * v, 'lowpass', 1680, 95, 0, 0.85);
    this.playNoise(0.32, 0.56 * v, 'bandpass', 1550, 210, 0.012, 1.8);
    this.playNoise(0.18, 0.46 * v, 'bandpass', 2850, 560, 0.032, 2.4);
    this.playTone('square', 490, 92, 0.075, 0.2 * v, 0.018);
    if (intensity === 'obliterate') {
      // Secondary visceral flesh-detonation crackle & gore scatter
      this.playNoise(0.26, 0.42 * v, 'bandpass', 1120, 190, 0.085, 1.5);
      this.playNoise(0.14, 0.34 * v, 'highpass', 2400, 1100, 0.06);
    }
  }

  public playGibSplat(distFactor = 0.6) {
    if (this.muted || distFactor <= 0.08) return;
    this.unlock();
    const v = Math.min(0.75, distFactor);
    this.playTone('sine', 130, 40, 0.07, 0.18 * v);
    this.playNoise(0.085, 0.22 * v, 'bandpass', 1180, 270, 0, 2.3);
  }
}

export const audio = new TacticalAudioEngine();
