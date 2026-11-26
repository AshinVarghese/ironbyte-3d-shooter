import * as THREE from 'three';
import { WEAPON_SKINS } from '../../shared/protocol';
import type { BiomeId, WeaponSkinId } from '../../shared/protocol';

export interface PixelTextureLibrary {
  biome: BiomeId;
  floor: THREE.CanvasTexture;
  sandstone: THREE.CanvasTexture;
  steel: THREE.CanvasTexture;
  solidConcrete: THREE.CanvasTexture;
  reinforcedSteel: THREE.CanvasTexture;
  brick: [THREE.CanvasTexture, THREE.CanvasTexture, THREE.CanvasTexture];
  wood: [THREE.CanvasTexture, THREE.CanvasTexture];
  barrier: [THREE.CanvasTexture, THREE.CanvasTexture];
  barrel: THREE.CanvasTexture;
  breachMonolith: THREE.CanvasTexture;
  jumpPad: THREE.CanvasTexture;
  scorchDecal: THREE.CanvasTexture;
  ichorDecal: THREE.CanvasTexture;
  bloodPoolDecal: THREE.CanvasTexture;
  wallBloodSpray: THREE.CanvasTexture;
  wallBloodDrip: THREE.CanvasTexture;
  bloodSmearDecal: THREE.CanvasTexture;
  skyBackdrop: THREE.CanvasTexture;
  dispose: () => void;
}

function makePixelTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  draw(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.anisotropy = Math.min(8, maxAniso);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function hash2(x: number, y: number, seed = 13): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function drawCracks(ctx: CanvasRenderingContext2D, s: number, severity: 1 | 2) {
  ctx.fillStyle = '#181412';
  const lines =
    severity === 1
      ? [
          [7, 4], [8, 5], [9, 6], [9, 8], [11, 10], [12, 12], [11, 14], [13, 16],
          [22, 19], [20, 21], [19, 23], [21, 25],
        ]
      : [
          [5, 2], [7, 4], [9, 6], [10, 8], [12, 10], [14, 12], [16, 13], [18, 15], [20, 17], [22, 19],
          [12, 10], [10, 12], [8, 14], [6, 16], [5, 19], [4, 21],
          [24, 6], [22, 8], [20, 10], [18, 12], [16, 16], [15, 18], [14, 20], [14, 23], [12, 26], [16, 26], [18, 28], [20, 30],
        ];
  const scale = s / 32;
  for (const [px, py] of lines) {
    ctx.fillRect(Math.floor(px * scale), Math.floor(py * scale), Math.ceil(scale * 1.4), Math.ceil(scale * 1.4));
    if (severity === 2 && (px + py) % 3 === 0) {
      ctx.fillStyle = '#090707';
      ctx.fillRect(
        Math.floor((px + 1.5) * scale),
        Math.floor(py * scale),
        Math.ceil(scale * 1.2),
        Math.ceil(scale * 1.2)
      );
      ctx.fillStyle = '#181412';
    }
  }
}

export function createPixelTextures(maxAniso: number, biome: BiomeId = 'dust'): PixelTextureLibrary {
  const all: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    all.push(t);
    return t;
  };

  // 1. Biome-tuned 32x32 courtyard tiles
  const floor = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = hash2(x, y, 1);
            const dither = ((x + y) & 1) * 4 - 2;
            if (biome === 'frozen') {
              const base = 158 + Math.floor((n - 0.5) * 18) + dither;
              ctx.fillStyle = `rgb(${base - 14}, ${base + 8}, ${Math.min(255, base + 26)})`;
            } else if (biome === 'reactor') {
              const base = 46 + Math.floor((n - 0.5) * 14) + dither;
              ctx.fillStyle = `rgb(${base + 4}, ${base + 2}, ${base + 14})`;
            } else if (biome === 'magma') {
              const base = 42 + Math.floor((n - 0.5) * 16) + dither;
              ctx.fillStyle = `rgb(${base + 12}, ${base + 2}, ${base})`;
            } else if (biome === 'jungle') {
              const base = 68 + Math.floor((n - 0.5) * 18) + dither;
              ctx.fillStyle = `rgb(${base - 8}, ${base + 18}, ${base - 12})`;
            } else if (biome === 'cyber') {
              const base = 26 + Math.floor((n - 0.5) * 10) + dither;
              ctx.fillStyle = `rgb(${base}, ${base + 8}, ${base + 18})`;
            } else {
              const base = 152 + Math.floor((n - 0.5) * 20) + dither;
              ctx.fillStyle = `rgb(${base + 12}, ${base + 2}, ${base - 14})`;
            }
            ctx.fillRect(x, y, 1, 1);
          }
        }
        // Expansion seams
        ctx.fillStyle =
          biome === 'frozen'
            ? '#5882A3'
            : biome === 'reactor'
            ? '#1A1426'
            : biome === 'magma'
            ? '#EA580C'
            : biome === 'jungle'
            ? '#2E4628'
            : biome === 'cyber'
            ? '#0E3A4D'
            : '#6E6458';
        ctx.fillRect(0, 0, s, 1);
        ctx.fillRect(0, 0, 1, s);
        ctx.fillRect(0, 16, s, 1);
        ctx.fillRect(16, 0, 1, s);
        // Bevel highlights
        ctx.fillStyle =
          biome === 'frozen'
            ? '#D6EFFC'
            : biome === 'reactor'
            ? '#4C366B'
            : biome === 'magma'
            ? '#7C2D12'
            : biome === 'jungle'
            ? '#6D8C54'
            : biome === 'cyber'
            ? '#0891B2'
            : '#C4B69F';
        ctx.fillRect(1, 1, s - 1, 1);
        ctx.fillRect(1, 17, s - 1, 1);
        ctx.fillRect(1, 1, 1, 15);
        ctx.fillRect(17, 1, 1, 15);

        if (biome === 'reactor') {
          ctx.fillStyle = '#A855F7';
          ctx.fillRect(15, 15, 2, 2);
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(3, 3, 1, 1);
          ctx.fillRect(19, 19, 1, 1);
        } else if (biome === 'magma') {
          // Glowing lava crack veins along stone seams
          ctx.fillStyle = '#F97316';
          ctx.fillRect(0, 16, 6, 1);
          ctx.fillRect(16, 4, 1, 7);
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(15, 15, 2, 2);
        } else if (biome === 'jungle') {
          // Moss tufts & damp stone speckles
          ctx.fillStyle = '#4ADE80';
          ctx.fillRect(2, 2, 2, 1);
          ctx.fillRect(18, 18, 3, 1);
          ctx.fillStyle = '#14532D';
          ctx.fillRect(7, 11, 2, 2);
          ctx.fillRect(23, 25, 2, 2);
        } else if (biome === 'cyber') {
          // Neon cyan floor circuit nodes
          ctx.fillStyle = '#06B6D4';
          ctx.fillRect(15, 15, 2, 2);
          ctx.fillRect(2, 16, 5, 1);
          ctx.fillStyle = '#F43F5E';
          ctx.fillRect(4, 4, 1, 1);
          ctx.fillRect(20, 20, 1, 1);
        } else if (biome === 'frozen') {
          ctx.fillStyle = '#F0FAFF';
          ctx.fillRect(5, 6, 4, 1);
          ctx.fillRect(21, 22, 5, 1);
        } else {
          ctx.fillStyle = '#564E44';
          ctx.fillRect(3, 3, 1, 1);
          ctx.fillRect(13, 3, 1, 1);
          ctx.fillRect(3, 13, 1, 1);
          ctx.fillRect(19, 19, 1, 1);
          ctx.fillRect(29, 29, 1, 1);
        }
      },
      maxAniso,
      240,
      240
    )
  );

  // 2. Biome outer cliffs / mesas
  const sandstone = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          const band = Math.sin(y * 0.42) * 16 + Math.cos(y * 0.9) * 6;
          for (let x = 0; x < s; x++) {
            const n = (hash2(x, y, 7) - 0.5) * 18;
            if (biome === 'frozen') {
              const r = Math.min(255, Math.max(0, Math.round(92 + band * 0.6 + n)));
              const g = Math.min(255, Math.max(0, Math.round(138 + band * 0.75 + n)));
              const b = Math.min(255, Math.max(0, Math.round(178 + band + n)));
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else if (biome === 'reactor') {
              const r = Math.min(255, Math.max(0, Math.round(44 + band * 0.4 + n)));
              const g = Math.min(255, Math.max(0, Math.round(34 + band * 0.35 + n)));
              const b = Math.min(255, Math.max(0, Math.round(68 + band * 0.65 + n)));
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else if (biome === 'magma') {
              const r = Math.min(255, Math.max(0, Math.round(78 + band * 0.7 + n)));
              const g = Math.min(255, Math.max(0, Math.round(32 + band * 0.3 + n)));
              const b = Math.min(255, Math.max(0, Math.round(28 + band * 0.2 + n)));
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else if (biome === 'jungle') {
              const r = Math.min(255, Math.max(0, Math.round(48 + band * 0.5 + n)));
              const g = Math.min(255, Math.max(0, Math.round(86 + band * 0.7 + n)));
              const b = Math.min(255, Math.max(0, Math.round(44 + band * 0.4 + n)));
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else if (biome === 'cyber') {
              const r = Math.min(255, Math.max(0, Math.round(20 + band * 0.3 + n)));
              const g = Math.min(255, Math.max(0, Math.round(32 + band * 0.45 + n)));
              const b = Math.min(255, Math.max(0, Math.round(54 + band * 0.65 + n)));
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            } else {
              const r = Math.min(255, Math.max(0, Math.round(166 + band + n)));
              const g = Math.min(255, Math.max(0, Math.round(108 + band * 0.72 + n)));
              const b = Math.min(255, Math.max(0, Math.round(78 + band * 0.5 + n)));
              ctx.fillStyle = `rgb(${r},${g},${b})`;
            }
            ctx.fillRect(x, y, 1, 1);
          }
        }
        ctx.fillStyle =
          biome === 'frozen'
            ? 'rgba(220, 245, 255, 0.35)'
            : biome === 'magma'
            ? 'rgba(249, 115, 22, 0.55)'
            : biome === 'cyber'
            ? 'rgba(6, 182, 212, 0.4)'
            : 'rgba(28, 16, 20, 0.38)';
        ctx.fillRect(0, 9, s, 1);
        ctx.fillRect(0, 21, s, 1);
      },
      maxAniso,
      36,
      18
    )
  );

  // 3. Riveted dark citadel steel with biome accent band
  const steel = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = (hash2(x, y, 19) - 0.5) * 12;
            const v = Math.round((biome === 'reactor' ? 38 : 52) + n + (y < 4 ? 10 : 0));
            ctx.fillStyle = `rgb(${v}, ${v + 7}, ${v + 16})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
        ctx.fillStyle = '#1B212A';
        ctx.fillRect(0, 0, s, 2);
        ctx.fillRect(0, s - 2, s, 2);
        ctx.fillRect(0, 0, 2, s);
        ctx.fillRect(s - 2, 0, 2, s);
        ctx.fillStyle = '#6A778B';
        ctx.fillRect(2, 2, s - 4, 1);
        ctx.fillRect(2, 2, 1, s - 4);
        for (const [rx, ry] of [
          [4, 4], [s - 6, 4], [4, s - 6], [s - 6, s - 6],
          [4, 15], [s - 6, 15],
        ]) {
          ctx.fillStyle = '#14181F';
          ctx.fillRect(rx, ry, 2, 2);
          ctx.fillStyle = '#9AA7BA';
          ctx.fillRect(rx, ry, 1, 1);
        }
        const stripeCol =
          biome === 'frozen'
            ? '#38BDF8'
            : biome === 'reactor'
            ? '#A855F7'
            : biome === 'magma'
            ? '#F97316'
            : biome === 'jungle'
            ? '#4ADE80'
            : biome === 'cyber'
            ? '#06B6D4'
            : '#E59A1A';
        for (let x = 4; x < s - 4; x++) {
          const stripe = ((x >> 2) % 2) === 0;
          ctx.fillStyle = stripe ? stripeCol : '#1E242D';
          ctx.fillRect(x, 14, 1, 4);
        }
      },
      maxAniso,
      1,
      1
    )
  );

  // 4. Solid bunker / bastion concrete
  const solidConcrete = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = (hash2(x, y, 23) - 0.5) * 18;
            if (biome === 'frozen') {
              const v = Math.round(122 + n);
              ctx.fillStyle = `rgb(${v - 6}, ${v + 4}, ${v + 16})`;
            } else if (biome === 'reactor') {
              const v = Math.round(64 + n);
              ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 12})`;
            } else if (biome === 'magma') {
              const v = Math.round(60 + n);
              ctx.fillStyle = `rgb(${v + 12}, ${v + 2}, ${v - 2})`;
            } else if (biome === 'jungle') {
              const v = Math.round(92 + n);
              ctx.fillStyle = `rgb(${v - 4}, ${v + 10}, ${v - 8})`;
            } else if (biome === 'cyber') {
              const v = Math.round(44 + n);
              ctx.fillStyle = `rgb(${v - 4}, ${v + 4}, ${v + 14})`;
            } else {
              const v = Math.round(118 + n);
              ctx.fillStyle = `rgb(${v + 4}, ${v + 3}, ${v - 2})`;
            }
            ctx.fillRect(x, y, 1, 1);
          }
        }
        ctx.fillStyle = biome === 'reactor' || biome === 'cyber' ? '#1E293B' : biome === 'magma' ? '#431407' : '#575652';
        ctx.fillRect(0, 0, s, 1);
        ctx.fillRect(0, 16, s, 1);
        ctx.fillRect(0, 0, 1, s);
        ctx.fillStyle =
          biome === 'frozen'
            ? '#B9D7EC'
            : biome === 'reactor'
            ? '#6D548E'
            : biome === 'magma'
            ? '#9A3412'
            : biome === 'jungle'
            ? '#84A98C'
            : biome === 'cyber'
            ? '#0891B2'
            : '#9D9A92';
        ctx.fillRect(1, 1, s - 1, 1);
        ctx.fillRect(1, 17, s - 1, 1);
        ctx.fillStyle = '#31323A';
        for (const [hx, hy] of [[6, 8], [24, 8], [6, 24], [24, 24]]) {
          ctx.fillRect(hx, hy, 2, 2);
        }
      },
      maxAniso,
      2,
      2
    )
  );

  // 4b. Fortified Reinforced Steel Barricade (Player-Upgraded Cover!)
  const reinforcedSteel = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = (hash2(x, y, 55) - 0.5) * 14;
            const v = Math.round(74 + n);
            ctx.fillStyle = `rgb(${v}, ${v + 12}, ${v + 24})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
        // Heavy armored border
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, s, 3);
        ctx.fillRect(0, s - 3, s, 3);
        ctx.fillRect(0, 0, 3, s);
        ctx.fillRect(s - 3, 0, 3, s);
        // Glowing cyan fortification brace X
        ctx.fillStyle = '#38BDF8';
        for (let i = 4; i < s - 4; i++) {
          ctx.fillRect(i, i, 2, 2);
          ctx.fillRect(s - 2 - i, i, 2, 2);
        }
        // Center titanium lock plate
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(12, 12, 8, 8);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(14, 14, 4, 4);
      },
      maxAniso
    )
  );

  // 5. Artisanal 32x32 brick wall (3 crack tiers)
  const drawBrickBase = (ctx: CanvasRenderingContext2D, s: number) => {
    ctx.fillStyle = biome === 'frozen' ? '#6D8DA6' : '#9B8F80';
    ctx.fillRect(0, 0, s, s);
    const rows = 4;
    const rowH = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 8;
      for (let bx = -8; bx < s; bx += 16) {
        const shade = (hash2(bx + r, r, 5) - 0.5) * 26;
        const red = Math.round(
          (biome === 'frozen'
            ? 112
            : biome === 'reactor'
            ? 128
            : biome === 'magma'
            ? 142
            : biome === 'jungle'
            ? 94
            : biome === 'cyber'
            ? 56
            : 172) + shade
        );
        const grn = Math.round(
          (biome === 'frozen'
            ? 128
            : biome === 'reactor'
            ? 62
            : biome === 'magma'
            ? 52
            : biome === 'jungle'
            ? 116
            : biome === 'cyber'
            ? 84
            : 78) +
            shade * 0.55
        );
        const blu = Math.round(
          (biome === 'frozen'
            ? 148
            : biome === 'reactor'
            ? 88
            : biome === 'magma'
            ? 44
            : biome === 'jungle'
            ? 72
            : biome === 'cyber'
            ? 112
            : 52) +
            shade * 0.4
        );
        ctx.fillStyle = `rgb(${red},${grn},${blu})`;
        ctx.fillRect(bx + offset + 1, y + 1, 15, rowH - 1);
        for (let py = 2; py < rowH - 1; py++) {
          for (let px = 2; px < 15; px++) {
            const g = (hash2(bx + px, y + py, 9) - 0.5) * 16;
            ctx.fillStyle = `rgb(${Math.round(red + g)},${Math.round(grn + g * 0.5)},${Math.round(blu + g * 0.4)})`;
            ctx.fillRect(bx + offset + px, y + py, 1, 1);
          }
        }
        ctx.fillStyle = `rgb(${Math.min(255, red + 24)},${Math.min(255, grn + 18)},${Math.min(255, blu + 12)})`;
        ctx.fillRect(bx + offset + 1, y + 1, 15, 1);
        ctx.fillStyle = `rgb(${Math.max(0, red - 34)},${Math.max(0, grn - 20)},${Math.max(0, blu - 14)})`;
        ctx.fillRect(bx + offset + 1, y + rowH - 1, 15, 1);
      }
    }
  };
  const brick0 = track(makePixelTexture(32, drawBrickBase, maxAniso));
  const brick1 = track(makePixelTexture(32, (ctx, s) => { drawBrickBase(ctx, s); drawCracks(ctx, s, 1); }, maxAniso));
  const brick2 = track(makePixelTexture(32, (ctx, s) => { drawBrickBase(ctx, s); drawCracks(ctx, s, 2); }, maxAniso));

  // 6. Reinforced wooden military supply crate (2 tiers)
  const drawWoodBase = (ctx: CanvasRenderingContext2D, s: number) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const grain = (hash2(x, Math.floor(y / 2), 31) - 0.5) * 20;
        ctx.fillStyle = `rgb(${Math.round(148 + grain)}, ${Math.round(104 + grain * 0.78)}, ${Math.round(58 + grain * 0.5)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#54381E';
    for (let y = 6; y < s; y += 6) ctx.fillRect(3, y, s - 6, 1);
    ctx.fillStyle = '#79522D';
    ctx.fillRect(0, 0, s, 4);
    ctx.fillRect(0, s - 4, s, 4);
    ctx.fillRect(0, 0, 4, s);
    ctx.fillRect(s - 4, 0, 4, s);
    ctx.fillStyle = '#A67545';
    ctx.fillRect(1, 1, s - 2, 1);
    ctx.fillRect(1, 1, 1, s - 2);
    ctx.fillStyle = '#6A4626';
    for (let i = 4; i < s - 4; i++) ctx.fillRect(i, i, 3, 2);
    ctx.fillStyle = '#2A2F38';
    ctx.fillRect(0, 0, 4, 4);
    ctx.fillRect(s - 4, 0, 4, 4);
    ctx.fillRect(0, s - 4, 4, 4);
    ctx.fillRect(s - 4, s - 4, 4, 4);
    ctx.fillStyle = '#8F9BB0';
    ctx.fillRect(1, 1, 1, 1);
    ctx.fillRect(s - 2, 1, 1, 1);
    ctx.fillRect(1, s - 2, 1, 1);
    ctx.fillRect(s - 2, s - 2, 1, 1);
  };
  const wood0 = track(makePixelTexture(32, drawWoodBase, maxAniso));
  const wood1 = track(makePixelTexture(32, (ctx, s) => { drawWoodBase(ctx, s); drawCracks(ctx, s, 2); }, maxAniso));

  // 7. Destructible concrete barrier (2 tiers)
  const drawBarrierBase = (ctx: CanvasRenderingContext2D, s: number) => {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = (hash2(x, y, 47) - 0.5) * 18;
        const v = Math.round(142 + n);
        ctx.fillStyle = `rgb(${v}, ${v - 2}, ${v - 7})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    for (let y = s - 7; y < s - 1; y++) {
      for (let x = 0; x < s; x++) {
        const stripe = ((x + y) >> 2) % 2 === 0;
        ctx.fillStyle = stripe ? '#EAB308' : '#1E2127';
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#B5B2AA';
    ctx.fillRect(0, 1, s, 1);
    ctx.fillStyle = '#5A5854';
    ctx.fillRect(0, 0, s, 1);
    ctx.fillRect(0, s - 8, s, 1);
  };
  const barrier0 = track(makePixelTexture(32, drawBarrierBase, maxAniso));
  const barrier1 = track(makePixelTexture(32, (ctx, s) => { drawBarrierBase(ctx, s); drawCracks(ctx, s, 2); }, maxAniso));

  // 8. Explosive Red Hazard Barrel
  const barrel = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = (hash2(x, y, 61) - 0.5) * 16;
            const cylShade = Math.sin((x / s) * Math.PI) * 24;
            ctx.fillStyle = `rgb(${Math.min(255, Math.round(188 + cylShade + n))}, ${Math.round(38 + n * 0.4)}, ${Math.round(34 + n * 0.4)})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
        ctx.fillStyle = '#7A1614';
        ctx.fillRect(0, 0, s, 3);
        ctx.fillRect(0, 9, s, 2);
        ctx.fillRect(0, 21, s, 2);
        ctx.fillRect(0, s - 3, s, 3);
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(0, 12, s, 8);
        ctx.fillStyle = '#18181B';
        ctx.fillRect(14, 13, 4, 1);
        ctx.fillRect(12, 14, 8, 4);
        ctx.fillRect(14, 18, 4, 1);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(15, 15, 2, 2);
      },
      maxAniso
    )
  );

  // 9. Monster Breach Gate Obsidian Monolith
  const breachMonolith = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const n = (hash2(x, y, 89) - 0.5) * 14;
            const v = Math.round(30 + n);
            ctx.fillStyle = `rgb(${v + 4}, ${v}, ${v + 8})`;
            ctx.fillRect(x, y, 1, 1);
          }
        }
        ctx.fillStyle = '#EA580C';
        ctx.fillRect(14, 3, 4, s - 6);
        ctx.fillStyle = '#FBBF24';
        ctx.fillRect(15, 5, 2, s - 10);
        ctx.fillStyle = '#DC2626';
        for (let y = 6; y < s - 6; y += 7) {
          ctx.fillRect(9, y, 4, 2);
          ctx.fillRect(19, y, 4, 2);
        }
      },
      maxAniso
    )
  );

  // 9b. Reactor Launch Jump Pad
  const jumpPad = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        ctx.fillStyle = '#141024';
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle = '#A855F7';
        ctx.fillRect(1, 1, s - 2, 2);
        ctx.fillRect(1, s - 3, s - 2, 2);
        ctx.fillRect(1, 1, 2, s - 2);
        ctx.fillRect(s - 3, 1, 2, s - 2);
        ctx.fillStyle = '#38BDF8';
        for (let i = 0; i < 3; i++) {
          const y = 7 + i * 7;
          ctx.fillRect(8, y + 2, 16, 2);
          ctx.fillRect(11, y, 10, 2);
          ctx.fillRect(14, y - 2, 4, 2);
        }
      },
      maxAniso
    )
  );

  // 10. Pixelated bullet impact scorch decal
  const scorchDecal = track(
    makePixelTexture(
      16,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        const cx = s / 2;
        const cy = s / 2;
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const d = Math.hypot(x - cx + 0.5, y - cy + 0.5);
            const jitter = (hash2(x, y, 99) - 0.5) * 2.2;
            if (d + jitter < 2.3) {
              ctx.fillStyle = 'rgba(12, 10, 10, 0.92)';
              ctx.fillRect(x, y, 1, 1);
            } else if (d + jitter < 4.8) {
              ctx.fillStyle = 'rgba(28, 22, 18, 0.55)';
              ctx.fillRect(x, y, 1, 1);
            } else if (d + jitter < 6.4 && hash2(x, y, 101) > 0.45) {
              ctx.fillStyle = 'rgba(42, 34, 28, 0.25)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      },
      maxAniso
    )
  );

  // 10b. Pixelated High-Contrast Arterial Blood Splatter Decal (32x32)
  const ichorDecal = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        const cx = s / 2;
        const cy = s / 2;
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const dx = x - cx + 0.5;
            const dy = y - cy + 0.5;
            const d = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx);
            const ray = Math.sin(ang * 7 + 1.2) * 2.4 + Math.cos(ang * 11) * 1.4;
            const jitter = (hash2(x, y, 131) - 0.5) * 4.2;
            const r = d + jitter - ray * 0.7;
            if (r < 4.5) {
              ctx.fillStyle = 'rgba(72, 4, 8, 0.96)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 8.4) {
              ctx.fillStyle = hash2(x, y, 133) > 0.35 ? 'rgba(138, 10, 16, 0.92)' : 'rgba(182, 18, 24, 0.9)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 12.2 && hash2(x, y, 137) > 0.58) {
              ctx.fillStyle = 'rgba(165, 16, 22, 0.78)';
              ctx.fillRect(x, y, 1, 1);
            } else if (d < 15.2 && hash2(x, y, 149) > 0.92) {
              // Outer sprayed crimson droplets
              ctx.fillStyle = 'rgba(192, 22, 28, 0.85)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
      },
      maxAniso
    )
  );

  // 10c. Pixelated Coagulating Blood Pool Decal (32x32)
  const bloodPoolDecal = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        const cx = s / 2;
        const cy = s / 2;
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const dx = (x - cx + 0.5) * 0.95;
            const dy = (y - cy + 0.5) * 1.08;
            const d = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx);
            const lobe = Math.sin(ang * 3 + 0.5) * 1.9 + Math.cos(ang * 5 - 0.8) * 1.3;
            const jitter = (hash2(x, y, 163) - 0.5) * 2.2;
            const r = d + jitter - lobe;
            if (r < 6.8) {
              ctx.fillStyle = 'rgba(58, 3, 6, 0.95)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 10.6) {
              ctx.fillStyle = hash2(x, y, 171) > 0.25 ? 'rgba(116, 8, 12, 0.9)' : 'rgba(155, 14, 20, 0.88)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 12.0 && hash2(x, y, 179) > 0.45) {
              ctx.fillStyle = 'rgba(145, 12, 18, 0.72)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
        // Subtle wet specular pixel glint on fresh pool
        ctx.fillStyle = 'rgba(235, 95, 95, 0.42)';
        ctx.fillRect(11, 11, 3, 1);
        ctx.fillRect(10, 12, 2, 1);
      },
      maxAniso
    )
  );

  // 10d. Pixelated High-Velocity Wall Blood Spray Fan Decal (32x32)
  const wallBloodSpray = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        const cx = s * 0.48;
        const cy = s * 0.46;
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const dx = x - cx + 0.5;
            const dy = y - cy + 0.5;
            const d = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx);
            const spike =
              Math.pow(Math.max(0, Math.cos(ang * 5 + 0.4)), 2) * 5.2 +
              Math.pow(Math.max(0, Math.sin(ang * 9 - 0.7)), 2) * 3.6;
            const jitter = (hash2(x, y, 311) - 0.5) * 3.8;
            const r = d + jitter - spike;
            if (r < 3.6) {
              ctx.fillStyle = 'rgba(66, 4, 8, 0.96)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 7.2) {
              ctx.fillStyle =
                hash2(x, y, 313) > 0.35 ? 'rgba(146, 12, 18, 0.92)' : 'rgba(196, 20, 26, 0.9)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 11.4 && hash2(x, y, 317) > 0.56) {
              ctx.fillStyle = 'rgba(176, 16, 22, 0.8)';
              ctx.fillRect(x, y, 1, 1);
            } else if (d < 15.0 && hash2(x, y, 331) > 0.925) {
              ctx.fillStyle = 'rgba(205, 24, 30, 0.86)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
        // Wet crimson glint
        ctx.fillStyle = 'rgba(248, 113, 113, 0.45)';
        ctx.fillRect(13, 12, 2, 1);
        ctx.fillRect(14, 13, 1, 1);
      },
      maxAniso
    )
  );

  // 10e. Pixelated Gravity-Pulled Dripping Wall Blood Decal (32x32, vertical streaks run +Y down)
  const wallBloodDrip = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        const cx = 16;
        const cy = 10;
        // Upper impact blotch
        for (let y = 2; y < 19; y++) {
          for (let x = 3; x < 29; x++) {
            const dx = (x - cx + 0.5) * 0.85;
            const dy = (y - cy + 0.5) * 1.15;
            const d = Math.hypot(dx, dy);
            const ang = Math.atan2(dy, dx);
            const lobe = Math.sin(ang * 6 + 0.3) * 1.8 + Math.cos(ang * 10) * 1.1;
            const jitter = (hash2(x, y, 347) - 0.5) * 2.6;
            const r = d + jitter - lobe;
            if (r < 4.4) {
              ctx.fillStyle = 'rgba(62, 4, 8, 0.96)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 7.6) {
              ctx.fillStyle =
                hash2(x, y, 349) > 0.32 ? 'rgba(136, 10, 16, 0.93)' : 'rgba(184, 18, 24, 0.9)';
              ctx.fillRect(x, y, 1, 1);
            } else if (r < 10.2 && hash2(x, y, 353) > 0.65) {
              ctx.fillStyle = 'rgba(170, 16, 22, 0.78)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
        // Vertical pixel blood rivulets running downward
        const drips: [number, number, number, number][] = [
          [9, 13, 25, 1],
          [12, 14, 30, 2],
          [16, 13, 28, 1],
          [19, 14, 31, 2],
          [23, 12, 23, 1],
        ];
        for (const [dx, yStart, yEnd, width] of drips) {
          for (let y = yStart; y <= yEnd; y++) {
            const tip = y >= yEnd - 1;
            ctx.fillStyle = tip
              ? 'rgba(195, 22, 28, 0.95)'
              : y % 3 === 0
              ? 'rgba(92, 6, 10, 0.94)'
              : 'rgba(148, 12, 18, 0.9)';
            ctx.fillRect(dx, y, width, 1);
            if (tip && width === 1) {
              ctx.fillRect(dx, y, 2, 1);
            }
          }
        }
        // Stray spray flecks near upper splat
        for (const [fx, fy] of [
          [5, 6],
          [26, 7],
          [7, 16],
          [25, 15],
          [14, 3],
          [21, 4],
        ]) {
          ctx.fillStyle = 'rgba(185, 20, 26, 0.85)';
          ctx.fillRect(fx, fy, 1, 1);
        }
      },
      maxAniso
    )
  );

  // 10f. Pixelated Gib-Ricochet Blood Smear Streak Decal (32x32)
  const bloodSmearDecal = track(
    makePixelTexture(
      32,
      (ctx, s) => {
        ctx.clearRect(0, 0, s, s);
        // Diagonal heavy flesh-impact smear + short drips
        for (let y = 0; y < s; y++) {
          for (let x = 0; x < s; x++) {
            const u = (x - 16) * 0.78 + (y - 14) * 0.62;
            const v = -(x - 16) * 0.62 + (y - 14) * 0.78;
            const dist = Math.hypot(u * 0.55, v * 1.45);
            const jitter = (hash2(x, y, 367) - 0.5) * 2.6;
            if (dist + jitter < 3.4) {
              ctx.fillStyle = 'rgba(56, 3, 7, 0.96)';
              ctx.fillRect(x, y, 1, 1);
            } else if (dist + jitter < 6.4) {
              ctx.fillStyle =
                hash2(x, y, 373) > 0.35 ? 'rgba(132, 10, 15, 0.9)' : 'rgba(182, 18, 24, 0.88)';
              ctx.fillRect(x, y, 1, 1);
            } else if (dist + jitter < 8.6 && hash2(x, y, 379) > 0.58) {
              ctx.fillStyle = 'rgba(165, 15, 22, 0.72)';
              ctx.fillRect(x, y, 1, 1);
            }
          }
        }
        // Gravity tails trailing from smear bottom
        for (const [sx, ys, ye] of [
          [14, 18, 28],
          [18, 17, 26],
          [21, 19, 25],
        ]) {
          for (let y = ys; y <= ye; y++) {
            ctx.fillStyle = y === ye ? 'rgba(190, 20, 26, 0.92)' : 'rgba(122, 8, 14, 0.86)';
            ctx.fillRect(sx, y, 1, 1);
          }
        }
      },
      maxAniso
    )
  );

  // 11. Biome Sky Dome
  const skyBackdrop = track(
    makePixelTexture(
      64,
      (ctx, s) => {
        const g = ctx.createLinearGradient(0, 0, 0, s);
        if (biome === 'frozen') {
          g.addColorStop(0, '#0C1B33');
          g.addColorStop(0.35, '#1F4468');
          g.addColorStop(0.68, '#5386A8');
          g.addColorStop(0.88, '#A9D3EA');
          g.addColorStop(1, '#7CA6C2');
        } else if (biome === 'reactor') {
          g.addColorStop(0, '#0A0716');
          g.addColorStop(0.35, '#1B1136');
          g.addColorStop(0.68, '#3B1E66');
          g.addColorStop(0.88, '#6B2FA0');
          g.addColorStop(1, '#311B4F');
        } else if (biome === 'magma') {
          g.addColorStop(0, '#120605');
          g.addColorStop(0.35, '#2E0F0B');
          g.addColorStop(0.66, '#6E2212');
          g.addColorStop(0.86, '#C2410C');
          g.addColorStop(1, '#7C2D12');
        } else if (biome === 'jungle') {
          g.addColorStop(0, '#091A16');
          g.addColorStop(0.36, '#14382B');
          g.addColorStop(0.68, '#286144');
          g.addColorStop(0.88, '#4D8B62');
          g.addColorStop(1, '#2D593E');
        } else if (biome === 'cyber') {
          g.addColorStop(0, '#030712');
          g.addColorStop(0.35, '#071526');
          g.addColorStop(0.68, '#0D2944');
          g.addColorStop(0.88, '#0E4E6E');
          g.addColorStop(1, '#082F49');
        } else {
          g.addColorStop(0, '#1B2A4A');
          g.addColorStop(0.38, '#364F75');
          g.addColorStop(0.68, '#8C5F52');
          g.addColorStop(0.86, '#D98E54');
          g.addColorStop(1, '#BA7B52');
        }
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, s, s);
        ctx.fillStyle =
          biome === 'frozen'
            ? 'rgba(186, 240, 255, 0.7)'
            : biome === 'magma'
            ? 'rgba(251, 146, 60, 0.72)'
            : biome === 'cyber'
            ? 'rgba(34, 211, 238, 0.78)'
            : 'rgba(248, 240, 220, 0.55)';
        for (let i = 0; i < 26; i++) {
          const sx = Math.floor(hash2(i, 1, 77) * s);
          const sy = Math.floor(hash2(i, 2, 77) * (s * 0.34));
          ctx.fillRect(sx, sy, 1, 1);
        }
      },
      1
    )
  );

  return {
    biome,
    floor,
    sandstone,
    steel,
    solidConcrete,
    reinforcedSteel,
    brick: [brick0, brick1, brick2],
    wood: [wood0, wood1],
    barrier: [barrier0, barrier1],
    barrel,
    breachMonolith,
    jumpPad,
    scorchDecal,
    ichorDecal,
    bloodPoolDecal,
    wallBloodSpray,
    wallBloodDrip,
    bloodSmearDecal,
    skyBackdrop,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}

// --- PROCEDURAL PIXEL-ART WEAPON SKIN TEXTURES ---
function paintWeaponSkinPixels(ctx: CanvasRenderingContext2D, s: number, skinId: WeaponSkinId) {
  const def = WEAPON_SKINS[skinId] || WEAPON_SKINS.standard;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = def.primary;
  ctx.fillRect(0, 0, s, s);

  if (skinId === 'standard') {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const n = (hash2(x, y, 201) - 0.5) * 14;
        const v = Math.round(50 + n);
        ctx.fillStyle = `rgb(${v}, ${v + 6}, ${v + 14})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#1B2029';
    ctx.fillRect(0, 0, s, 2);
    ctx.fillRect(0, s - 2, s, 2);
    return;
  }

  if (skinId === 'hazard_stripe') {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const band = ((x + y) >> 2) % 2 === 0;
        const wear = hash2(x, y, 211) > 0.88;
        ctx.fillStyle = wear ? '#52525B' : band ? def.secondary : def.primary;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.fillStyle = '#111318';
    ctx.fillRect(0, 0, s, 3);
    ctx.fillRect(0, s - 3, s, 3);
    ctx.fillStyle = def.accent;
    ctx.fillRect(0, 3, s, 1);
    ctx.fillRect(0, s - 4, s, 1);
    return;
  }

  if (skinId === 'crimson_slayer') {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const stripe = Math.sin((x * 0.45 + y * 0.28) + hash2(x >> 1, y >> 1, 223) * 1.4);
        if (stripe > 0.48) {
          ctx.fillStyle = hash2(x, y, 227) > 0.4 ? def.accent : def.secondary;
        } else if (hash2(x, y, 229) > 0.86) {
          ctx.fillStyle = '#991B1B';
        } else {
          ctx.fillStyle = def.primary;
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return;
  }

  if (skinId === 'arctic_digital') {
    const cell = Math.max(2, Math.floor(s / 8));
    for (let cy = 0; cy < s; cy += cell) {
      for (let cx = 0; cx < s; cx += cell) {
        const r = hash2(cx, cy, 241);
        ctx.fillStyle = r < 0.42 ? def.primary : r < 0.72 ? def.secondary : r < 0.9 ? '#94A3B8' : def.accent;
        ctx.fillRect(cx, cy, cell, cell);
      }
    }
    return;
  }

  if (skinId === 'toxic_bio') {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const gx = x % 8;
        const gy = y % 8;
        if (gx === 0 || gy === 0) {
          ctx.fillStyle = '#0F1410';
        } else if ((gx === 3 && gy >= 2 && gy <= 5) || (gy === 3 && gx >= 2 && gx <= 5)) {
          ctx.fillStyle = hash2(x, y, 251) > 0.35 ? def.accent : def.secondary;
        } else {
          ctx.fillStyle = hash2(x, y, 257) > 0.82 ? '#233022' : def.primary;
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return;
  }

  if (skinId === 'cyber_neon') {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        if (y % 8 === 0) {
          ctx.fillStyle = def.accent;
        } else if (x % 8 === 0) {
          ctx.fillStyle = def.secondary;
        } else if ((x + y) % 16 === 4) {
          ctx.fillStyle = '#4C1D95';
        } else {
          ctx.fillStyle = def.primary;
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return;
  }

  if (skinId === 'magma_forge') {
    for (let y = 0; y < s; y++) {
      for (let x = 0; x < s; x++) {
        const vein = Math.abs(Math.sin(x * 0.35 + Math.cos(y * 0.3) * 2.2) + Math.cos(y * 0.42 - x * 0.18));
        if (vein < 0.19) {
          ctx.fillStyle = def.accent;
        } else if (vein < 0.42) {
          ctx.fillStyle = def.secondary;
        } else {
          ctx.fillStyle = hash2(x, y, 263) > 0.7 ? '#292121' : def.primary;
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
    return;
  }

  // gilded_ace: Brushed engraved royal gold with obsidian diamonds
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const dx = Math.abs((x % 8) - 4);
      const dy = Math.abs((y % 8) - 4);
      if (dx + dy === 3) {
        ctx.fillStyle = def.secondary;
      } else if (dx + dy < 2) {
        ctx.fillStyle = '#18181B';
      } else if (y % 4 === 0) {
        ctx.fillStyle = def.accent;
      } else {
        ctx.fillStyle = def.primary;
      }
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

export function drawWeaponSkinPreview(canvas: HTMLCanvasElement, skinId: WeaponSkinId) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  paintWeaponSkinPixels(ctx, Math.min(canvas.width, canvas.height), skinId);
}

export function createWeaponSkinTexture(skinId: WeaponSkinId): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  paintWeaponSkinPixels(ctx, 32, skinId);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.needsUpdate = true;
  return tex;
}
