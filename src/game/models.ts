import * as THREE from 'three';
import { getEvolutionForWave } from '../../shared/protocol';
import type { GuardKind, WeaponId } from '../../shared/protocol';

export interface ViewmodelRig {
  root: THREE.Group;
  muzzle: THREE.Object3D;
  muzzleFlash: THREE.Group;
  muzzleOuterMat: THREE.MeshBasicMaterial;
  movingPart?: THREE.Object3D;
  rotaryBarrels?: THREE.Object3D;
  magazine?: THREE.Object3D;
  upgradeMat: THREE.MeshStandardMaterial;
  skinBodyMat: THREE.MeshStandardMaterial;
  skinSecondaryMat: THREE.MeshStandardMaterial;
  mk2Group: THREE.Group;
  mk3Group: THREE.Group;
  mk4Group: THREE.Group;
  hipPos: THREE.Vector3;
  adsPos: THREE.Vector3;
}

const MAT_GUNMETAL = new THREE.MeshStandardMaterial({
  color: 0x303742,
  roughness: 0.34,
  metalness: 0.8,
});
const MAT_DARK_STEEL = new THREE.MeshStandardMaterial({
  color: 0x1a1f26,
  roughness: 0.26,
  metalness: 0.88,
});
const MAT_POLYMER = new THREE.MeshStandardMaterial({
  color: 0x24272c,
  roughness: 0.82,
  metalness: 0.1,
});
const MAT_WOOD_STOCK = new THREE.MeshStandardMaterial({
  color: 0x82512c,
  roughness: 0.74,
  metalness: 0.05,
});
const MAT_SIGHT_DOT = new THREE.MeshBasicMaterial({
  color: 0x5eead4,
});
const MAT_HOLO_GLASS = new THREE.MeshBasicMaterial({
  color: 0x38bdf8,
  transparent: true,
  opacity: 0.11,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const MAT_BRASS = new THREE.MeshStandardMaterial({
  color: 0xd9ab4c,
  roughness: 0.28,
  metalness: 0.88,
});
const MAT_LENS = new THREE.MeshStandardMaterial({
  color: 0x2b6cb0,
  roughness: 0.12,
  metalness: 0.92,
});
const MAT_PLASMA_TRIM = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x0284c7,
  emissiveIntensity: 0.9,
  roughness: 0.2,
  metalness: 0.7,
});
const MAT_MUZZLE_CORE = new THREE.MeshBasicMaterial({
  color: 0xfff6cc,
  transparent: true,
  opacity: 0.98,
  depthWrite: false,
});

// Shared soft contact shadow texture
let sharedShadowTex: THREE.CanvasTexture | null = null;
function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedShadowTex) return sharedShadowTex;
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
  g.addColorStop(0, 'rgba(8, 7, 10, 0.72)');
  g.addColorStop(0.65, 'rgba(8, 7, 10, 0.32)');
  g.addColorStop(1, 'rgba(8, 7, 10, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  sharedShadowTex = new THREE.CanvasTexture(c);
  sharedShadowTex.needsUpdate = true;
  return sharedShadowTex;
}

function makeContactShadow(radius: number): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.025;
  return m;
}

function addPart(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  rx = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.x = rx;
  m.rotation.z = rz;
  parent.add(m);
  return m;
}

// Hollow open-window reflex / holographic optic housing so ADS looks cleanly THROUGH the frame
// instead of ever putting a solid dark box in front of the reticle!
function addHollowHoloSight(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  includeTopArch = true
) {
  const t = 0.0055; // Slim frame wall thickness
  const baseH = 0.009;
  const halfW = w * 0.5;
  const halfH = h * 0.5;
  // Thin Picatinny base rail
  addPart(parent, w + 0.004, baseH, d, x, y - halfH, z, MAT_DARK_STEEL);
  // Left & right side frame struts
  addPart(parent, t, h, d * 0.72, x - halfW, y, z, MAT_DARK_STEEL);
  addPart(parent, t, h, d * 0.72, x + halfW, y, z, MAT_DARK_STEEL);
  // Optional slim top protective hood (leaves wide open sight window)
  if (includeTopArch) {
    addPart(parent, w + t, t, d * 0.65, x, y + halfH, z, MAT_DARK_STEEL);
  }
  // Subtle tinted glass pane + crisp central holo dot
  addPart(parent, w - t * 2, h - t * 2, 0.002, x, y, z, MAT_HOLO_GLASS);
  addPart(parent, 0.0036, 0.0036, 0.0036, x, y, z, MAT_SIGHT_DOT);
}

function createStarMuzzleFlash(
  scale = 1,
  colorHex = 0xffa62b
): { group: THREE.Group; outerMat: THREE.MeshBasicMaterial } {
  const outerMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.065 * scale, 0), MAT_MUZZLE_CORE);
  g.add(core);

  const finGeo = new THREE.PlaneGeometry(0.24 * scale, 0.075 * scale);
  const fin1 = new THREE.Mesh(finGeo, outerMat);
  const fin2 = new THREE.Mesh(finGeo, outerMat);
  fin2.rotation.z = Math.PI / 2;
  const fin3 = new THREE.Mesh(finGeo, outerMat);
  fin3.rotation.z = Math.PI / 4;
  fin3.scale.setScalar(0.8);
  const fin4 = new THREE.Mesh(finGeo, outerMat);
  fin4.rotation.z = -Math.PI / 4;
  fin4.scale.setScalar(0.8);

  const sideJet = new THREE.Mesh(new THREE.PlaneGeometry(0.18 * scale, 0.07 * scale), outerMat);
  sideJet.rotation.y = Math.PI / 2;
  sideJet.position.z = -0.07 * scale;

  g.add(fin1, fin2, fin3, fin4, sideJet);
  g.visible = false;
  return { group: g, outerMat };
}

export function buildViewmodel(weapon: WeaponId): ViewmodelRig {
  const root = new THREE.Group();
  const muzzle = new THREE.Object3D();
  let movingPart: THREE.Object3D | undefined;
  let rotaryBarrels: THREE.Object3D | undefined;
  let magazine: THREE.Object3D | undefined;
  let hipPos = new THREE.Vector3(0.24, -0.22, -0.44);
  let adsPos = new THREE.Vector3(0, -0.115, -0.34);

  const upgradeMat = new THREE.MeshStandardMaterial({
    color: 0x3b4452,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.32,
    metalness: 0.85,
  });

  // Per-weapon customizable skin materials (applied from Armory pixel-art skins!)
  const skinBodyMat = new THREE.MeshStandardMaterial({
    color: 0x303742,
    roughness: 0.36,
    metalness: 0.78,
  });
  const skinSecondaryMat = new THREE.MeshStandardMaterial({
    color: 0x24272c,
    roughness: 0.76,
    metalness: 0.22,
  });

  // Physical visual evolution groups (toggled as weaponMk climbs MK.2 -> MK.4+)
  const mk2Group = new THREE.Group();
  const mk3Group = new THREE.Group();
  const mk4Group = new THREE.Group();
  mk2Group.visible = false;
  mk3Group.visible = false;
  mk4Group.visible = false;
  root.add(mk2Group, mk3Group, mk4Group);

  if (weapon === 'carbine') {
    addPart(root, 0.072, 0.088, 0.36, 0, 0, -0.02, skinBodyMat);
    addPart(root, 0.058, 0.022, 0.34, 0, 0.052, -0.02, MAT_DARK_STEEL);
    addPart(root, 0.064, 0.068, 0.25, 0, -0.005, -0.31, skinSecondaryMat);
    addPart(root, 0.074, 0.014, 0.22, 0, 0.018, -0.3, upgradeMat);
    addPart(root, 0.026, 0.026, 0.25, 0, 0.012, -0.5, MAT_DARK_STEEL);
    addPart(root, 0.038, 0.038, 0.055, 0, 0.012, -0.62, skinBodyMat);
    addPart(root, 0.01, 0.03, 0.02, -0.024, 0.076, 0.08, MAT_DARK_STEEL);
    addPart(root, 0.01, 0.03, 0.02, 0.024, 0.076, 0.08, MAT_DARK_STEEL);
    addPart(root, 0.007, 0.028, 0.014, 0, 0.068, -0.44, MAT_DARK_STEEL);
    addPart(root, 0.006, 0.008, 0.01, 0, 0.084, -0.44, MAT_SIGHT_DOT);
    addPart(root, 0.048, 0.12, 0.065, 0, -0.095, 0.1, skinSecondaryMat, 0.28);
    const magGroup = new THREE.Group();
    addPart(magGroup, 0.044, 0.16, 0.072, 0, -0.11, -0.11, MAT_DARK_STEEL, -0.18);
    root.add(magGroup);
    magazine = magGroup;
    movingPart = addPart(root, 0.04, 0.016, 0.026, 0.046, 0.022, -0.04, MAT_BRASS);
    addPart(root, 0.056, 0.095, 0.22, 0, -0.02, 0.25, skinSecondaryMat);

    // MK.2 Open-Window Holo Pixel Sight (hollow frame — clear ADS sight picture!)
    addHollowHoloSight(mk2Group, 0.048, 0.038, 0.052, 0, 0.086, -0.02, true);
    // MK.3 Side Drum Mag Pods
    addPart(mk3Group, 0.12, 0.085, 0.085, 0, -0.11, -0.11, MAT_DARK_STEEL);
    addPart(mk3Group, 0.126, 0.02, 0.04, 0, -0.11, -0.11, upgradeMat);
    // MK.4 Twin Rail Stabilizer Fins
    addPart(mk4Group, 0.016, 0.056, 0.28, -0.044, 0.015, -0.44, upgradeMat);
    addPart(mk4Group, 0.016, 0.056, 0.28, 0.044, 0.015, -0.44, upgradeMat);

    muzzle.position.set(0, 0.014, -0.67);
    hipPos = new THREE.Vector3(0.24, -0.23, -0.44);
    adsPos = new THREE.Vector3(0, -0.088, -0.32);
  } else if (weapon === 'shotgun') {
    addPart(root, 0.076, 0.09, 0.28, 0, 0, 0.02, skinBodyMat);
    addPart(root, 0.036, 0.036, 0.54, 0, 0.026, -0.36, MAT_DARK_STEEL);
    addPart(root, 0.044, 0.014, 0.34, 0, 0.046, -0.28, upgradeMat);
    addPart(root, 0.032, 0.032, 0.46, 0, -0.018, -0.32, skinBodyMat);
    const pump = new THREE.Group();
    addPart(pump, 0.068, 0.062, 0.19, 0, -0.02, -0.32, skinSecondaryMat);
    addPart(pump, 0.072, 0.012, 0.16, 0, -0.02, -0.32, MAT_DARK_STEEL);
    root.add(pump);
    movingPart = pump;
    addPart(root, 0.01, 0.018, 0.01, 0, 0.054, -0.6, MAT_SIGHT_DOT);
    addPart(root, 0.012, 0.018, 0.018, -0.022, 0.054, 0.11, MAT_DARK_STEEL);
    addPart(root, 0.012, 0.018, 0.018, 0.022, 0.054, 0.11, MAT_DARK_STEEL);
    addPart(root, 0.06, 0.1, 0.26, 0, -0.04, 0.26, skinSecondaryMat, 0.12);

    // MK.2 Open-Window Reflex Sight
    addHollowHoloSight(mk2Group, 0.05, 0.034, 0.046, 0, 0.07, 0.02, false);
    addPart(mk3Group, 0.092, 0.044, 0.18, 0, 0.0, 0.02, upgradeMat);
    addPart(mk4Group, 0.088, 0.054, 0.14, 0, 0.026, -0.58, upgradeMat);

    muzzle.position.set(0, 0.026, -0.67);
    hipPos = new THREE.Vector3(0.25, -0.24, -0.42);
    adsPos = new THREE.Vector3(0, -0.07, -0.33);
  } else if (weapon === 'sawedoff') {
    // DB-12 Twin-Barrel Sawed-Off Shotgun
    addPart(root, 0.094, 0.074, 0.22, 0, -0.01, 0.04, skinBodyMat);
    addPart(root, 0.038, 0.038, 0.42, -0.024, 0.024, -0.24, skinBodyMat);
    addPart(root, 0.038, 0.038, 0.42, 0.024, 0.024, -0.24, skinBodyMat);
    addPart(root, 0.092, 0.016, 0.22, 0, 0.044, -0.22, upgradeMat);
    addPart(root, 0.084, 0.048, 0.2, 0, -0.016, -0.18, skinSecondaryMat);
    addPart(root, 0.068, 0.095, 0.16, 0, -0.055, 0.18, skinSecondaryMat, 0.35);
    addPart(root, 0.01, 0.014, 0.01, 0, 0.052, -0.43, MAT_SIGHT_DOT);
    movingPart = addPart(root, 0.018, 0.024, 0.04, 0, 0.042, 0.11, MAT_BRASS);

    addPart(mk2Group, 0.098, 0.014, 0.12, 0, 0.024, -0.36, upgradeMat);
    addPart(mk3Group, 0.104, 0.038, 0.14, 0, -0.02, -0.2, upgradeMat);
    addPart(mk4Group, 0.106, 0.056, 0.09, 0, 0.024, -0.44, upgradeMat);

    muzzle.position.set(0, 0.024, -0.49);
    hipPos = new THREE.Vector3(0.24, -0.23, -0.41);
    adsPos = new THREE.Vector3(0, -0.068, -0.32);
  } else if (weapon === 'plasma') {
    // XR-9 Pulse Plasma Rifle
    addPart(root, 0.078, 0.094, 0.44, 0, 0, -0.08, skinBodyMat);
    addPart(root, 0.084, 0.024, 0.34, 0, 0.03, -0.26, MAT_PLASMA_TRIM);
    addPart(root, 0.086, 0.018, 0.26, 0, -0.015, -0.28, upgradeMat);
    addPart(root, 0.022, 0.052, 0.3, -0.03, 0.012, -0.46, skinSecondaryMat);
    addPart(root, 0.022, 0.052, 0.3, 0.03, 0.012, -0.46, skinSecondaryMat);
    addPart(root, 0.018, 0.018, 0.28, 0, 0.012, -0.46, MAT_PLASMA_TRIM);
    // Built-in open-frame pixel holo optic (hollow sight window — zero obstruction!)
    addHollowHoloSight(root, 0.054, 0.042, 0.056, 0, 0.076, -0.04, true);
    addPart(root, 0.048, 0.115, 0.062, 0, -0.092, 0.08, skinSecondaryMat, 0.24);
    const cell = new THREE.Group();
    addPart(cell, 0.052, 0.12, 0.072, 0, -0.085, -0.14, MAT_PLASMA_TRIM);
    root.add(cell);
    magazine = cell;
    movingPart = addPart(root, 0.088, 0.016, 0.06, 0, 0.046, -0.18, MAT_PLASMA_TRIM);

    addPart(mk2Group, 0.096, 0.014, 0.22, 0, 0.045, -0.44, upgradeMat);
    addPart(mk3Group, 0.11, 0.064, 0.12, 0, -0.07, -0.14, upgradeMat);
    addPart(mk4Group, 0.02, 0.072, 0.3, -0.05, 0.012, -0.48, upgradeMat);
    addPart(mk4Group, 0.02, 0.072, 0.3, 0.05, 0.012, -0.48, upgradeMat);

    muzzle.position.set(0, 0.014, -0.64);
    hipPos = new THREE.Vector3(0.24, -0.22, -0.44);
    adsPos = new THREE.Vector3(0, -0.078, -0.31);
  } else if (weapon === 'minigun') {
    // M-600 Vulcan 6-Barrel Rotary Minigun
    addPart(root, 0.14, 0.14, 0.34, 0, -0.03, 0.02, skinBodyMat);
    addPart(root, 0.15, 0.03, 0.26, 0, 0.05, -0.04, upgradeMat);
    // Top chainsaw carry handle
    addPart(root, 0.022, 0.08, 0.022, -0.05, 0.08, -0.1, skinSecondaryMat);
    addPart(root, 0.022, 0.08, 0.022, 0.05, 0.08, -0.1, skinSecondaryMat);
    addPart(root, 0.12, 0.022, 0.032, 0, 0.12, -0.1, MAT_POLYMER);
    // Underslung 100-round ammo drum
    const drum = new THREE.Group();
    addPart(drum, 0.16, 0.14, 0.16, 0, -0.15, -0.04, skinBodyMat);
    addPart(drum, 0.168, 0.03, 0.08, 0, -0.15, -0.04, MAT_BRASS);
    root.add(drum);
    magazine = drum;
    // Spinning 6-barrel cluster!
    const cluster = new THREE.Group();
    cluster.position.set(0, -0.02, -0.44);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addPart(cluster, 0.02, 0.02, 0.62, Math.cos(a) * 0.044, Math.sin(a) * 0.044, 0, MAT_DARK_STEEL);
    }
    addPart(cluster, 0.12, 0.12, 0.035, 0, 0, -0.18, skinSecondaryMat);
    addPart(cluster, 0.124, 0.124, 0.035, 0, 0, 0.14, upgradeMat);
    root.add(cluster);
    rotaryBarrels = cluster;

    addPart(mk2Group, 0.16, 0.025, 0.24, 0, -0.02, -0.26, upgradeMat);
    addPart(mk3Group, 0.19, 0.1, 0.18, 0, -0.15, -0.04, upgradeMat);
    addPart(mk4Group, 0.14, 0.14, 0.06, 0, -0.02, -0.68, upgradeMat);

    muzzle.position.set(0, -0.02, -0.78);
    hipPos = new THREE.Vector3(0.28, -0.25, -0.48);
    adsPos = new THREE.Vector3(0.11, -0.17, -0.42);
  } else if (weapon === 'marksman') {
    addPart(root, 0.066, 0.082, 0.62, 0, -0.02, -0.1, skinBodyMat);
    addPart(root, 0.056, 0.054, 0.26, 0, 0.028, 0.0, skinSecondaryMat);
    addPart(root, 0.024, 0.024, 0.44, 0, 0.032, -0.54, MAT_GUNMETAL);
    addPart(root, 0.034, 0.014, 0.32, 0, 0.032, -0.5, upgradeMat);
    movingPart = addPart(root, 0.06, 0.018, 0.02, 0.048, 0.032, 0.06, MAT_BRASS);
    addPart(root, 0.036, 0.042, 0.024, 0, 0.072, -0.08, MAT_DARK_STEEL);
    addPart(root, 0.036, 0.042, 0.024, 0, 0.072, 0.08, MAT_DARK_STEEL);
    addPart(root, 0.042, 0.042, 0.28, 0, 0.102, 0.0, skinSecondaryMat);
    addPart(root, 0.056, 0.056, 0.07, 0, 0.102, -0.16, MAT_GUNMETAL);
    addPart(root, 0.044, 0.044, 0.01, 0, 0.102, -0.196, MAT_LENS);
    magazine = addPart(root, 0.042, 0.08, 0.09, 0, -0.07, -0.04, MAT_DARK_STEEL);

    addPart(mk2Group, 0.05, 0.016, 0.3, 0, 0.05, -0.52, upgradeMat);
    addPart(mk3Group, 0.05, 0.13, 0.1, 0, -0.09, -0.04, MAT_DARK_STEEL);
    addPart(mk4Group, 0.06, 0.04, 0.14, 0, 0.032, -0.74, upgradeMat);

    muzzle.position.set(0, 0.032, -0.79);
    hipPos = new THREE.Vector3(0.25, -0.25, -0.44);
    adsPos = new THREE.Vector3(0, -0.105, -0.26);
  } else {
    // P22 Sidearm
    addPart(root, 0.042, 0.038, 0.22, 0, 0, -0.02, skinSecondaryMat);
    const slide = new THREE.Group();
    addPart(slide, 0.044, 0.044, 0.23, 0, 0.032, -0.02, skinBodyMat);
    addPart(slide, 0.048, 0.01, 0.16, 0, 0.032, -0.04, upgradeMat);
    addPart(slide, 0.008, 0.012, 0.01, -0.014, 0.058, 0.08, MAT_SIGHT_DOT);
    addPart(slide, 0.008, 0.012, 0.01, 0.014, 0.058, 0.08, MAT_SIGHT_DOT);
    addPart(slide, 0.008, 0.014, 0.012, 0, 0.059, -0.12, MAT_SIGHT_DOT);
    root.add(slide);
    movingPart = slide;
    addPart(root, 0.02, 0.02, 0.05, 0, 0.03, -0.145, MAT_DARK_STEEL);
    addPart(root, 0.038, 0.115, 0.06, 0, -0.072, 0.045, skinSecondaryMat, 0.22);
    magazine = addPart(root, 0.034, 0.09, 0.048, 0, -0.085, 0.05, MAT_DARK_STEEL, 0.22);

    // MK.2 Open-Window Mini Reflex Sight (no black box blocking the aim!)
    addHollowHoloSight(mk2Group, 0.038, 0.026, 0.038, 0, 0.072, -0.02, false);
    addPart(mk3Group, 0.036, 0.14, 0.05, 0, -0.11, 0.055, upgradeMat, 0.22);
    addPart(mk4Group, 0.032, 0.032, 0.12, 0, 0.03, -0.2, upgradeMat);

    muzzle.position.set(0, 0.032, -0.2);
    hipPos = new THREE.Vector3(0.21, -0.21, -0.4);
    adsPos = new THREE.Vector3(0, -0.07, -0.31);
  }

  const flashScale =
    weapon === 'shotgun' || weapon === 'sawedoff'
      ? 1.55
      : weapon === 'marksman'
      ? 1.35
      : weapon === 'minigun'
      ? 1.25
      : 1.0;
  const flashColor = weapon === 'plasma' ? 0x38bdf8 : 0xffa62b;
  const { group: muzzleFlash, outerMat: muzzleOuterMat } = createStarMuzzleFlash(flashScale, flashColor);
  muzzleFlash.position.copy(muzzle.position);
  root.add(muzzle);
  root.add(muzzleFlash);

  return {
    root,
    muzzle,
    muzzleFlash,
    muzzleOuterMat,
    movingPart,
    rotaryBarrels,
    magazine,
    upgradeMat,
    skinBodyMat,
    skinSecondaryMat,
    mk2Group,
    mk3Group,
    mk4Group,
    hipPos,
    adsPos,
  };
}

// --- ALLIED CO-OP OPERATOR VISUAL ---
export interface OperatorVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  weaponGroup: THREE.Group;
  muzzleFlash: THREE.Group;
  flashMat: THREE.MeshStandardMaterial;
  vestMat: THREE.MeshStandardMaterial;
  labelSprite: THREE.Sprite;
  downedBeacon: THREE.Mesh;
  hitFlashTimer: number;
  muzzleTimer: number;
  walkPhase: number;
}

function makeCallsignSprite(callsign: string, accentHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 48;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(14, 17, 22, 0.8)';
  ctx.fillRect(16, 6, 224, 36);
  ctx.fillStyle = accentHex;
  ctx.fillRect(16, 6, 7, 36);
  ctx.fillStyle = '#F5F2EB';
  ctx.font = 'bold 21px "IBM Plex Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(callsign.slice(0, 12), 132, 25);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.55, 0.29, 1);
  sprite.position.set(0, 2.25, 0);
  return sprite;
}

export function buildOperatorModel(playerId: string, callsign: string, colorHex: string): OperatorVisual {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);
  root.add(makeContactShadow(0.55));

  const vestMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex),
    roughness: 0.65,
    metalness: 0.16,
  });
  const uniformMat = new THREE.MeshStandardMaterial({
    color: 0x374151,
    roughness: 0.84,
    metalness: 0.08,
  });
  const helmetMat = new THREE.MeshStandardMaterial({
    color: 0x222933,
    roughness: 0.42,
    metalness: 0.38,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.8,
    roughness: 0.2,
    metalness: 0.8,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x1b1e22,
    roughness: 0.9,
    metalness: 0.05,
  });

  const legGeo = new THREE.BoxGeometry(0.24, 0.72, 0.26);
  legGeo.translate(0, -0.36, 0);
  const leftLeg = new THREE.Mesh(legGeo, uniformMat);
  leftLeg.position.set(-0.16, 0.72, 0);
  leftLeg.castShadow = true;
  const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.32), bootMat);
  leftBoot.position.set(0, -0.63, -0.03);
  leftLeg.add(leftBoot);
  bodyGroup.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, uniformMat);
  rightLeg.position.set(0.16, 0.72, 0);
  rightLeg.castShadow = true;
  const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.32), bootMat);
  rightBoot.position.set(0, -0.63, -0.03);
  rightLeg.add(rightBoot);
  bodyGroup.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.34), vestMat);
  torso.position.set(0, 1.06, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chestRig = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.38), helmetMat);
  chestRig.position.set(0, 1.08, -0.01);
  bodyGroup.add(chestRig);

  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.2), uniformMat);
  backpack.position.set(0, 1.08, 0.24);
  bodyGroup.add(backpack);

  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.52, 0.2), uniformMat);
  leftArm.position.set(-0.37, 1.12, -0.14);
  leftArm.rotation.x = 0.75;
  bodyGroup.add(leftArm);

  const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), helmetMat);
  headMesh.position.set(0, 1.62, 0);
  headMesh.castShadow = true;
  bodyGroup.add(headMesh);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.13, 0.08), visorMat);
  visor.position.set(0, 0.02, -0.19);
  headMesh.add(visor);

  const weaponGroup = new THREE.Group();
  weaponGroup.position.set(0.36, 1.16, -0.22);
  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.44), uniformMat);
  rArm.position.set(0, 0, -0.08);
  weaponGroup.add(rArm);

  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 0.72), MAT_DARK_STEEL);
  gunBody.position.set(-0.04, 0.02, -0.36);
  weaponGroup.add(gunBody);

  const { group: muzzleFlash } = createStarMuzzleFlash(0.95);
  muzzleFlash.position.set(-0.04, 0.03, -0.78);
  weaponGroup.add(muzzleFlash);
  bodyGroup.add(weaponGroup);

  // Downed SOS vertical beam for Co-Op Revive visibility
  const downedBeacon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.35, 6.5, 6, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  downedBeacon.position.y = 3.25;
  downedBeacon.visible = false;
  root.add(downedBeacon);

  const labelSprite = makeCallsignSprite(callsign, colorHex);
  root.add(labelSprite);
  root.userData = { playerId };

  return {
    root,
    bodyGroup,
    headMesh,
    leftLeg,
    rightLeg,
    weaponGroup,
    muzzleFlash,
    flashMat: helmetMat,
    vestMat,
    labelSprite,
    downedBeacon,
    hitFlashTimer: 0,
    muzzleTimer: 0,
    walkPhase: Math.random() * Math.PI * 2,
  };
}

// --- SINGLE EVOLVING NIGHTMARE SPECIES ("THE STALKER") ---
export interface MonsterVisual {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  headMesh: THREE.Group;
  jawGroup: THREE.Group;
  leftMandible: THREE.Group;
  rightMandible: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  secondaryArms: THREE.Group[];
  tendrils: THREE.Group[];
  wings: THREE.Group[];
  tail?: THREE.Group;
  halo?: THREE.Group;
  pustules: THREE.Mesh[];
  organCore: THREE.Mesh;
  skinMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  baseSkinColor: THREE.Color;
  hpBarGroup: THREE.Group;
  hpBarFill: THREE.Mesh;
  weakspotHighlight: THREE.Mesh;
  weakpointMeshes: THREE.Mesh[];
  slamRingMesh?: THREE.Mesh;
  evolutionTier: number;
  isBoss: boolean;
  hitFlashTimer: number;
  attackPhase: number;
  walkPhase: number;
  twitchSeed: number;
}

export function buildMonsterModel(monsterId: string, evolutionTier: number, isBoss = false): MonsterVisual {
  const evo = getEvolutionForWave(evolutionTier);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const totalScale = evo.scale * (isBoss ? 1.38 : 1.0);
  bodyGroup.scale.setScalar(totalScale);
  root.add(bodyGroup);
  root.add(makeContactShadow(0.82 * totalScale));

  const baseSkinColor = new THREE.Color(evo.bodyColor);
  // Tier-distinct corpse-chitin hide
  const skinMat = new THREE.MeshStandardMaterial({
    color: baseSkinColor.clone(),
    roughness: evolutionTier === 2 ? 0.52 : evolutionTier >= 5 ? 0.38 : 0.76,
    metalness: evolutionTier >= 5 ? 0.45 : evolutionTier >= 3 ? 0.28 : 0.14,
  });
  // Wet glistening flayed muscle & arterial gore core
  const fleshMat = new THREE.MeshStandardMaterial({
    color: evolutionTier === 4 ? 0x4a0d5c : 0x620910,
    emissive: evolutionTier === 4 ? 0x2a0638 : 0x2f0306,
    emissiveIntensity: 0.62,
    roughness: 0.15,
    metalness: 0.08,
  });
  // Glowing evolutionary carapace / mutation bio-veins
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(evo.accentColor),
    emissive: new THREE.Color(evo.accentColor),
    emissiveIntensity: evolutionTier >= 4 ? 0.95 : evolutionTier >= 2 ? 0.58 : 0.42,
    roughness: 0.24,
    metalness: evolutionTier >= 3 ? 0.38 : 0.15,
  });
  // Pale aged skull & jagged bone (cursed gilded obsidian-gold bone on Tier 5+!)
  const boneMat = new THREE.MeshStandardMaterial({
    color: evolutionTier >= 5 ? 0xf3c669 : evolutionTier === 2 ? 0xcfdcc4 : 0xd8cec0,
    emissive: evolutionTier >= 5 ? 0x4a2500 : 0x000000,
    emissiveIntensity: evolutionTier >= 5 ? 0.35 : 0,
    roughness: evolutionTier >= 5 ? 0.32 : 0.45,
    metalness: evolutionTier >= 5 ? 0.42 : 0.1,
  });
  // Blood-dipped razor talon tips & inner teeth stain
  const bloodTipMat = new THREE.MeshStandardMaterial({
    color: evolutionTier === 2 ? 0x065f46 : evolutionTier === 4 ? 0x701a75 : 0x880c12,
    emissive: evolutionTier === 2 ? 0x059669 : evolutionTier === 4 ? 0x9333ea : 0x2b0204,
    emissiveIntensity: evolutionTier === 2 || evolutionTier === 4 ? 0.55 : 0.38,
    roughness: 0.14,
    metalness: 0.14,
  });
  // Tattered dark-crimson wing membrane (Tier 5+)
  const wingMembraneMat = new THREE.MeshStandardMaterial({
    color: 0x3b050d,
    emissive: 0x5c0714,
    emissiveIntensity: 0.42,
    roughness: 0.32,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const voidMat = new THREE.MeshBasicMaterial({ color: 0x030205 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(evo.eyeColor) });

  const tagHitbox = (mesh: THREE.Mesh, zone: 'head' | 'body' | 'weakpoint') => {
    mesh.userData = { hitKind: 'monster', monsterId, hitZone: zone };
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  };

  const secondaryArms: THREE.Group[] = [];
  const tendrils: THREE.Group[] = [];
  const wings: THREE.Group[] = [];
  const pustules: THREE.Mesh[] = [];
  let tail: THREE.Group | undefined;
  let halo: THREE.Group | undefined;

  // Bulkier torso width on Tier 3+ Juggernauts / Overlords
  const chestBulk = evolutionTier >= 5 ? 1.24 : evolutionTier >= 3 ? 1.16 : 1.0;

  // --- 1. DIGITIGRADE REVERSE-JOINTED NIGHTMARE LEGS ---
  const makeLeg = (side: -1 | 1): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(side * (0.23 * chestBulk), 0.86, 0.06);

    const thigh = new THREE.Mesh(
      new THREE.BoxGeometry(0.18 * chestBulk, 0.45, 0.23 * chestBulk),
      skinMat
    );
    thigh.position.set(0, -0.18, -0.06);
    thigh.rotation.x = -0.32;
    tagHitbox(thigh, 'body');
    leg.add(thigh);

    // Protruding bone knee spur (much larger serrated blade on Tier 2+!)
    const kneeSpur = new THREE.Mesh(
      new THREE.ConeGeometry(evolutionTier >= 2 ? 0.07 : 0.055, evolutionTier >= 2 ? 0.34 : 0.24, 5),
      evolutionTier >= 2 ? accentMat : boneMat
    );
    kneeSpur.position.set(0, -0.35, -0.2);
    kneeSpur.rotation.x = -Math.PI * 0.42;
    tagHitbox(kneeSpur, 'body');
    leg.add(kneeSpur);

    const shin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.16), skinMat);
    shin.position.set(0, -0.58, 0.02);
    shin.rotation.x = 0.28;
    tagHitbox(shin, 'body');
    leg.add(shin);

    // Tier 2+: Armored shin blade guards
    if (evolutionTier >= 2) {
      const shinBlade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.14), boneMat);
      shinBlade.position.set(side * 0.07, -0.58, -0.07);
      shinBlade.rotation.x = 0.28;
      leg.add(shinBlade);
    }

    const tendon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), fleshMat);
    tendon.position.set(0, -0.56, 0.1);
    tendon.rotation.x = 0.2;
    leg.add(tendon);

    for (const [tx, rotY] of [[-0.09, 0.3], [0, 0], [0.09, -0.3]] as [number, number][]) {
      const talon = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.36, 4), boneMat);
      talon.position.set(tx, -0.81, -0.15);
      talon.rotation.x = -Math.PI * 0.5;
      talon.rotation.z = rotY;
      tagHitbox(talon, 'body');
      leg.add(talon);
    }
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyGroup.add(leftLeg, rightLeg);

  // --- 2. PELVIS, EXPOSED RIBCAGE, ORGAN CORE & TIER-UNIQUE TORSO ARMOR ---
  const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.44 * chestBulk, 0.25, 0.32), skinMat);
  pelvis.position.set(0, 0.86, 0.04);
  tagHitbox(pelvis, 'body');
  bodyGroup.add(pelvis);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * chestBulk, 0.18 * chestBulk, 0.38, 6), fleshMat);
  waist.position.set(0, 1.04, 0.02);
  waist.rotation.x = 0.24;
  tagHitbox(waist, 'body');
  bodyGroup.add(waist);

  const upperTorso = new THREE.Mesh(
    new THREE.BoxGeometry(0.64 * chestBulk, 0.58, 0.4 * chestBulk),
    skinMat
  );
  upperTorso.position.set(0, 1.38, -0.04);
  upperTorso.rotation.x = 0.34;
  tagHitbox(upperTorso, 'body');
  bodyGroup.add(upperTorso);

  // Tier 2+: Segmented Chitin / Molten Carapace Chest Plates
  if (evolutionTier >= 2) {
    for (let p = 0; p < 2; p++) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry((0.72 - p * 0.1) * chestBulk, 0.16, 0.44 * chestBulk),
        evolutionTier === 2 || evolutionTier === 3 ? accentMat : skinMat
      );
      plate.position.set(0, 1.56 - p * 0.2, -0.01 + p * 0.04);
      plate.rotation.x = 0.34;
      tagHitbox(plate, 'body');
      bodyGroup.add(plate);
    }
  }

  // Pulsing wet exposed heart/organ core visible between the ribs
  const organCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(evolutionTier >= 4 ? 0.27 : 0.22, 1),
    evolutionTier >= 4 ? eyeMat : evolutionTier >= 3 ? accentMat : fleshMat
  );
  organCore.position.set(0, 1.32, -0.17 * chestBulk);
  organCore.scale.set(0.95, 1.25, 0.82);
  tagHitbox(organCore, 'body');
  bodyGroup.add(organCore);

  // 6 Protruding Curved Skeletal Ribs bursting outward around the glowing organ core
  for (let r = 0; r < 3; r++) {
    const ry = 1.48 - r * 0.14;
    const widthScale = (1.0 - r * 0.12) * chestBulk;
    for (const side of [-1, 1] as const) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.34 * widthScale, 0.06, 0.075), boneMat);
      rib.position.set(side * (0.22 * widthScale), ry, -0.22);
      rib.rotation.y = side * 0.52;
      rib.rotation.z = side * -0.18;
      tagHitbox(rib, 'body');
      bodyGroup.add(rib);

      const ribTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.18, 4), boneMat);
      ribTip.position.set(side * (0.11 * widthScale), ry - 0.02, -0.29);
      ribTip.rotation.z = side * Math.PI * 0.45;
      bodyGroup.add(ribTip);
    }
  }

  // DORSAL SPINE CREST — Dramatically escalates per tier!
  // Tier 1: 4 jagged bone vertebrae | Tier 2+: 6 massive sweeping serrated fin-blades!
  const spineCount = evolutionTier >= 2 ? 6 : 4;
  for (let i = 0; i < spineCount; i++) {
    const spikeH =
      evolutionTier >= 5
        ? 0.52 - i * 0.045
        : evolutionTier >= 2
          ? 0.44 - i * 0.04
          : 0.22 - i * 0.02;
    const spikeR = evolutionTier >= 2 ? 0.08 : 0.055;
    const vertebra = new THREE.Mesh(
      new THREE.ConeGeometry(spikeR, spikeH, 4),
      evolutionTier >= 4 ? eyeMat : i % 2 === 0 ? accentMat : boneMat
    );
    vertebra.position.set(0, 1.72 - i * 0.15, 0.16 + i * 0.062);
    vertebra.rotation.x = 0.92 + i * 0.11;
    tagHitbox(vertebra, 'body');
    bodyGroup.add(vertebra);
  }

  // TIER 3+: ARTICULATED WHIPPING SPIKED BONE TAIL!
  if (evolutionTier >= 3 || isBoss) {
    tail = new THREE.Group();
    tail.position.set(0, 0.88, 0.22);
    for (let seg = 0; seg < 4; seg++) {
      const segMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.14 - seg * 0.022, 0.12 - seg * 0.018, 0.34),
        seg % 2 === 0 ? skinMat : accentMat
      );
      segMesh.position.set(0, -0.06 * seg + seg * seg * 0.035, 0.16 + seg * 0.29);
      segMesh.rotation.x = -0.18 + seg * 0.16;
      tail.add(segMesh);

      const tSpike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 4), boneMat);
      tSpike.position.set(0, 0.08 + seg * seg * 0.035, 0.16 + seg * 0.29);
      tSpike.rotation.x = -0.3;
      tail.add(tSpike);
    }
    // Giant venomous / bloody scorpion-blade stinger tip!
    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.56, 4), bloodTipMat);
    stinger.position.set(0, 0.36, 1.42);
    stinger.rotation.x = 0.55;
    tail.add(stinger);
    bodyGroup.add(tail);
  }

  // Forward-jutting hunched neck stalk
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.17, 0.36, 6), fleshMat);
  neck.position.set(0, 1.66, -0.18);
  neck.rotation.x = 0.72;
  tagHitbox(neck, 'head');
  bodyGroup.add(neck);

  // --- 3. PRIMARY PREDATOR ARMS (TIER-DISTINCT WEAPONRY: TALONS -> MANTIS SCYTHES -> SIEGE GAUNTLETS) ---
  const makeArm = (side: -1 | 1): THREE.Group => {
    const arm = new THREE.Group();
    arm.position.set(side * (0.45 * chestBulk), 1.56, -0.05);

    const shoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17 * chestBulk, 0), skinMat);
    shoulder.scale.set(1.15, 1.0, 1.2);
    tagHitbox(shoulder, 'body');
    arm.add(shoulder);

    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.14 * chestBulk, 0.64, 0.15 * chestBulk), skinMat);
    upper.position.set(side * 0.06, -0.3, -0.08);
    upper.rotation.x = 0.32;
    upper.rotation.z = side * -0.12;
    tagHitbox(upper, 'body');
    arm.add(upper);

    const elbowSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.32, 4), boneMat);
    elbowSpike.position.set(side * 0.1, -0.58, 0.08);
    elbowSpike.rotation.x = 1.9;
    arm.add(elbowSpike);

    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.12 * chestBulk, 0.64, 0.13 * chestBulk), fleshMat);
    forearm.position.set(side * 0.08, -0.78, -0.32);
    forearm.rotation.x = 0.82;
    tagHitbox(forearm, 'body');
    arm.add(forearm);

    // Tier 2 (Razor Mantis) & Tier 5 (Dreadlord): GIANT CURVED SERRATED MANTIS SCYTHE BLADES!
    if (evolutionTier === 2 || evolutionTier >= 5) {
      const scytheMain = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.14, 0.92),
        evolutionTier >= 5 ? boneMat : accentMat
      );
      scytheMain.position.set(side * 0.1, -1.02, -0.82);
      scytheMain.rotation.x = 0.24;
      tagHitbox(scytheMain, 'body');
      arm.add(scytheMain);

      const scytheTip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.56, 4), bloodTipMat);
      scytheTip.position.set(side * 0.1, -1.16, -1.36);
      scytheTip.rotation.x = -Math.PI * 0.42;
      arm.add(scytheTip);

      // Serrated blade teeth along inner edge of scythe
      for (let st = 0; st < 3; st++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 4), boneMat);
        tooth.position.set(side * 0.1, -1.04 - st * 0.04, -0.62 - st * 0.24);
        tooth.rotation.x = Math.PI * 0.85;
        arm.add(tooth);
      }
    }

    // Tier 3+ (Horned Breacher & higher): HEAVY SPIKED SIEGE GAUNTLETS!
    if (evolutionTier >= 3) {
      const gauntlet = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.36, 0.26),
        evolutionTier >= 5 ? accentMat : skinMat
      );
      gauntlet.position.set(side * 0.09, -0.86, -0.4);
      gauntlet.rotation.x = 0.82;
      tagHitbox(gauntlet, 'body');
      arm.add(gauntlet);

      for (let gs = 0; gs < 3; gs++) {
        const knuckleSpike = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.24, 4), boneMat);
        knuckleSpike.position.set(side * (0.16 + gs * 0.02), -0.84 - gs * 0.08, -0.34 - gs * 0.1);
        knuckleSpike.rotation.z = side * -Math.PI * 0.42;
        arm.add(knuckleSpike);
      }
    }

    // 3 Long Curved Blood-Dipped Scythe Talons on every tier
    const clawLen = evolutionTier >= 4 ? 0.62 : evolutionTier >= 2 ? 0.56 : 0.44;
    const talonOffsets: [number, number, number][] = [
      [-0.07, -0.02, 0.18],
      [0, 0.02, 0],
      [0.07, -0.02, -0.18],
    ];
    for (const [ox, oy, rz] of talonOffsets) {
      const bladeBase = new THREE.Mesh(new THREE.ConeGeometry(0.036, clawLen, 4), boneMat);
      bladeBase.position.set(side * 0.08 + ox, -1.04 + oy, -0.58 - clawLen * 0.22);
      bladeBase.rotation.x = -Math.PI * 0.42;
      bladeBase.rotation.z = rz;
      tagHitbox(bladeBase, 'body');
      arm.add(bladeBase);

      const bloodTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, clawLen * 0.46, 4), bloodTipMat);
      bloodTip.position.set(side * 0.08 + ox, -1.07 + oy, -0.68 - clawLen * 0.42);
      bloodTip.rotation.x = -Math.PI * 0.36;
      bloodTip.rotation.z = rz;
      arm.add(bloodTip);
    }
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  bodyGroup.add(leftArm, rightArm);

  // TIER 4+ (BLIGHT WEAVER & APEX DREADLORD): SECONDARY LOWER RIB-CLAW ARMS (4 ARMS TOTAL!)
  if (evolutionTier >= 4 || isBoss) {
    for (const side of [-1, 1] as const) {
      const subArm = new THREE.Group();
      subArm.position.set(side * (0.34 * chestBulk), 1.18, -0.1);

      const sUpper = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.42, 0.09), fleshMat);
      sUpper.position.set(side * 0.1, -0.16, -0.1);
      sUpper.rotation.z = side * -0.55;
      sUpper.rotation.x = 0.55;
      subArm.add(sUpper);

      const sClaw = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.46, 4), boneMat);
      sClaw.position.set(side * 0.22, -0.34, -0.36);
      sClaw.rotation.x = -Math.PI * 0.44;
      sClaw.rotation.z = side * 0.2;
      subArm.add(sClaw);

      bodyGroup.add(subArm);
      secondaryArms.push(subArm);
    }
  }

  // --- 4. WRITHING BACK TENDRILS (T1-T3: 2 WHIPS | T4-T5+: 6 ELDRITCH TENTACLES!) ---
  const tendrilCount = evolutionTier >= 4 || isBoss ? 6 : 2;
  for (let i = 0; i < tendrilCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const tGroup = new THREE.Group();
    tGroup.position.set(side * (0.28 + row * 0.09), 1.6 - row * 0.22, 0.16);

    const seg1 = new THREE.Mesh(
      new THREE.CylinderGeometry(0.045, 0.078, 0.58 + row * 0.08, 5),
      row === 1 ? accentMat : skinMat
    );
    seg1.position.set(side * 0.2, 0.2, 0.18);
    seg1.rotation.z = side * -(0.65 + row * 0.22);
    seg1.rotation.x = -0.42;
    tGroup.add(seg1);

    const seg2 = new THREE.Mesh(
      new THREE.ConeGeometry(0.056, 0.72, 5),
      evolutionTier >= 4 && row === 2 ? eyeMat : row === 0 ? bloodTipMat : accentMat
    );
    seg2.position.set(side * 0.46, 0.52, 0.14);
    seg2.rotation.z = side * -0.3;
    seg2.rotation.x = 0.55;
    tGroup.add(seg2);

    bodyGroup.add(tGroup);
    tendrils.push(tGroup);
  }

  // --- 5. TIER 5+ (APEX DREADLORD): TOWERING SKELETAL BAT/SERAPH BONE-WINGS! ---
  if (evolutionTier >= 5 || (isBoss && evolutionTier >= 4)) {
    for (const side of [-1, 1] as const) {
      const wing = new THREE.Group();
      wing.position.set(side * 0.32, 1.66, 0.22);

      // Sweeping upper bone wing-arm
      const wArm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.05, 0.11), boneMat);
      wArm.position.set(side * 0.52, 0.56, 0.26);
      wArm.rotation.z = side * -0.78;
      wArm.rotation.x = -0.25;
      tagHitbox(wArm, 'body');
      wing.add(wArm);

      // Wing-apex claw spur
      const wSpur = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4), bloodTipMat);
      wSpur.position.set(side * 0.94, 1.04, 0.34);
      wSpur.rotation.z = side * -0.35;
      wing.add(wSpur);

      // 3 Long Curved Skeletal Wing-Fingers fanning outward & downward
      for (let f = 0; f < 3; f++) {
        const finger = new THREE.Mesh(new THREE.ConeGeometry(0.042, 1.35 - f * 0.16, 4), boneMat);
        finger.position.set(side * (1.18 - f * 0.2), 0.42 - f * 0.28, 0.42 + f * 0.08);
        finger.rotation.z = side * (2.25 + f * 0.34);
        finger.rotation.x = 0.2;
        wing.add(finger);
      }

      // Tattered glowing dark-crimson wing membrane spanning the ribs
      const membrane = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.18), wingMembraneMat);
      membrane.position.set(side * 0.88, 0.34, 0.38);
      membrane.rotation.y = side * -0.34;
      membrane.rotation.z = side * -0.28;
      wing.add(membrane);

      bodyGroup.add(wing);
      wings.push(wing);
    }
  }

  // --- 6. NIGHTMARE FLAYED SKULL, ARACHNID EYES, UNHINGING FANGED MAW & TIER HORNS ---
  const headMesh = new THREE.Group();
  headMesh.position.set(0, 1.8, -0.34);
  bodyGroup.add(headMesh);

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.5), boneMat);
  cranium.position.set(0, 0.08, 0);
  tagHitbox(cranium, 'head');
  headMesh.add(cranium);

  const skullHood = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 0.38), skinMat);
  skullHood.position.set(0, 0.12, 0.11);
  tagHitbox(skullHood, 'head');
  headMesh.add(skullHood);

  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.1, 0.24), skinMat);
  brow.position.set(0, 0.2, -0.21);
  brow.rotation.x = 0.24;
  tagHitbox(brow, 'head');
  headMesh.add(brow);

  const eyeHollow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.15, 0.06), voidMat);
  eyeHollow.position.set(0, 0.06, -0.24);
  headMesh.add(eyeHollow);

  const mouthPit = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.3), voidMat);
  mouthPit.position.set(0, -0.1, -0.14);
  headMesh.add(mouthPit);

  const throatGore = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.13, 0.24), fleshMat);
  throatGore.position.set(0, -0.12, -0.13);
  headMesh.add(throatGore);

  // 6 -> 8 -> 10 Asymmetric Glowing Arachnid Eyes!
  const eyeSpecs: [number, number, number, number][] = [
    [-0.105, 0.06, -0.265, 0.05],
    [0.105, 0.06, -0.265, 0.05],
    [-0.155, 0.11, -0.258, 0.03],
    [0.155, 0.11, -0.258, 0.03],
    [-0.052, 0.11, -0.266, 0.026],
    [0.052, 0.11, -0.266, 0.026],
  ];
  if (evolutionTier >= 3 || isBoss) {
    eyeSpecs.push([-0.085, 0.17, -0.258, 0.028], [0.085, 0.17, -0.258, 0.028]);
  }
  if (evolutionTier >= 5 || isBoss) {
    eyeSpecs.push([0, 0.21, -0.26, 0.038], [0, 0.09, -0.27, 0.024]);
  }
  for (const [ex, ey, ez, er] of eyeSpecs) {
    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(er, 0), eyeMat);
    eye.position.set(ex, ey, ez);
    tagHitbox(eye, 'head');
    headMesh.add(eye);
  }

  // Tier 2 (Razor Mantis): Serrated Cheek Tusks jutting forward!
  if (evolutionTier === 2) {
    for (const side of [-1, 1] as const) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.36, 4), boneMat);
      tusk.position.set(side * 0.22, -0.02, -0.26);
      tusk.rotation.x = -Math.PI * 0.46;
      tusk.rotation.z = side * 0.28;
      headMesh.add(tusk);
    }
  }

  // Upper Jaw: 6 Razor-Sharp Downward Needle Fangs
  for (let t = 0; t < 6; t++) {
    const tx = -0.135 + t * 0.054;
    const isCanine = t === 0 || t === 5;
    const fang = new THREE.Mesh(
      new THREE.ConeGeometry(isCanine ? 0.028 : 0.02, isCanine ? 0.16 : 0.11, 4),
      isCanine ? boneMat : bloodTipMat
    );
    fang.position.set(tx, -0.09, -0.245);
    fang.rotation.x = Math.PI;
    headMesh.add(fang);
  }

  // Articulated Unhinging Lower Jaw
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.11, -0.02);
  headMesh.add(jawGroup);

  const lowerJawBone = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.095, 0.36), boneMat);
  lowerJawBone.position.set(0, -0.09, -0.12);
  tagHitbox(lowerJawBone, 'head');
  jawGroup.add(lowerJawBone);

  const chinGore = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.085, 0.25), fleshMat);
  chinGore.position.set(0, -0.135, -0.09);
  jawGroup.add(chinGore);

  for (let t = 0; t < 6; t++) {
    const tx = -0.12 + t * 0.048;
    const isCanine = t === 0 || t === 5;
    const fang = new THREE.Mesh(
      new THREE.ConeGeometry(isCanine ? 0.026 : 0.018, isCanine ? 0.15 : 0.1, 4),
      boneMat
    );
    fang.position.set(tx, -0.02, -0.265);
    jawGroup.add(fang);
  }

  // Split Cheek Mandibles (2 pincers T1-T3; QUAD predator pincers on Tier 4+!)
  const makeMandible = (side: -1 | 1): THREE.Group => {
    const m = new THREE.Group();
    m.position.set(side * 0.2, -0.08, -0.08);
    const armM = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.26), skinMat);
    armM.position.set(side * 0.03, 0, -0.11);
    armM.rotation.y = side * -0.25;
    m.add(armM);
    const pincer = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.28, 4), boneMat);
    pincer.position.set(side * 0.03, -0.01, -0.28);
    pincer.rotation.x = -Math.PI * 0.5;
    pincer.rotation.z = side * 0.35;
    m.add(pincer);

    if (evolutionTier >= 4) {
      // Upper second pair of flaring alien pincers!
      const upperPincer = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.3, 4), accentMat);
      upperPincer.position.set(side * 0.06, 0.13, -0.26);
      upperPincer.rotation.x = -Math.PI * 0.44;
      upperPincer.rotation.z = side * 0.55;
      m.add(upperPincer);
    }
    return m;
  };
  const leftMandible = makeMandible(-1);
  const rightMandible = makeMandible(1);
  headMesh.add(leftMandible, rightMandible);

  // Overdrive Weakspot Highlight Ring
  const weakspotHighlight = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.44, 0),
    new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
    })
  );
  weakspotHighlight.visible = false;
  headMesh.add(weakspotHighlight);

  // --- 7. TIER 3+: TOWERING MULTI-SEGMENT SWEPT DEMON RAM-HORNS & SPIKED SIEGE PAULDRONS ---
  if (evolutionTier >= 3 || isBoss) {
    for (const side of [-1, 1] as const) {
      const hornBase = new THREE.Mesh(new THREE.ConeGeometry(0.092, 0.48, 5), boneMat);
      hornBase.position.set(side * 0.23, 0.31, -0.02);
      hornBase.rotation.z = side * -0.58;
      hornBase.rotation.x = -0.32;
      tagHitbox(hornBase, 'head');
      headMesh.add(hornBase);

      const hornMid = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.52, 5), boneMat);
      hornMid.position.set(side * 0.44, 0.58, 0.12);
      hornMid.rotation.z = side * -0.22;
      hornMid.rotation.x = -0.68;
      tagHitbox(hornMid, 'head');
      headMesh.add(hornMid);

      const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.44, 5), bloodTipMat);
      hornTip.position.set(side * 0.48, 0.86, 0.0);
      hornTip.rotation.z = side * 0.24;
      hornTip.rotation.x = 0.25;
      tagHitbox(hornTip, 'head');
      headMesh.add(hornTip);

      // Secondary forward brow horn
      const browHorn = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.28, 4), accentMat);
      browHorn.position.set(side * 0.16, 0.24, -0.22);
      browHorn.rotation.x = -0.95;
      browHorn.rotation.z = side * -0.2;
      headMesh.add(browHorn);

      // Massive Spiked Siege Pauldrons
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.38 * chestBulk, 0.24, 0.4), accentMat);
      pauldron.position.set(side * (0.52 * chestBulk), 1.7, -0.02);
      pauldron.rotation.z = side * -0.32;
      tagHitbox(pauldron, 'body');
      bodyGroup.add(pauldron);

      for (const [psx, psy, psz, rz] of [
        [0.62, 1.94, 0.02, -0.45],
        [0.52, 1.88, -0.14, -0.25],
      ] as [number, number, number, number][]) {
        const pSpike = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.42, 4), boneMat);
        pSpike.position.set(side * psx * chestBulk, psy, psz);
        pSpike.rotation.z = side * rz;
        bodyGroup.add(pSpike);
      }
    }
  }

  // --- 8. TIER 4+: 6 PULSING RADIOACTIVE PLASMA PUSTULE SACS ---
  if (evolutionTier >= 4) {
    const sacMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(evo.eyeColor) });
    const sacPositions: [number, number, number, number][] = [
      [-0.5, 1.82, 0.14, 0.2],
      [0.5, 1.82, 0.14, 0.2],
      [-0.28, 1.54, 0.22, 0.16],
      [0.28, 1.54, 0.22, 0.16],
      [-0.18, 1.16, -0.2, 0.13],
      [0.18, 1.16, -0.2, 0.13],
    ];
    for (const [sx, sy, sz, sr] of sacPositions) {
      const sac = new THREE.Mesh(new THREE.OctahedronGeometry(sr, 1), sacMat);
      sac.position.set(sx, sy, sz);
      tagHitbox(sac, 'body');
      bodyGroup.add(sac);
      pustules.push(sac);
    }
  }

  // --- 9. TIER 5+ (APEX DREADLORD): FLOATING ROTATING HELLFIRE BONE HALO CROWN ---
  if (evolutionTier >= 5) {
    halo = new THREE.Group();
    halo.position.set(0, 0.44, 0.08);
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.032, 6, 12),
      accentMat
    );
    halo.add(haloRing);
    const crownSpikes = evolutionTier >= 6 ? 9 : 7;
    for (let i = 0; i < crownSpikes; i++) {
      const ang = (i / crownSpikes) * Math.PI * 2;
      const spike = new THREE.Mesh(
        new THREE.ConeGeometry(0.044, 0.34, 4),
        i % 2 === 0 ? eyeMat : boneMat
      );
      spike.position.set(Math.cos(ang) * 0.46, Math.sin(ang) * 0.46, 0);
      spike.rotation.z = ang - Math.PI / 2;
      halo.add(spike);
    }
    headMesh.add(halo);
  }

  // --- 10. BOSS DESTRUCTIBLE CRYSTAL WEAKPOINTS, DORSAL SPIRES & SLAM RING ---
  const weakpointMeshes: THREE.Mesh[] = [];
  let slamRingMesh: THREE.Mesh | undefined;
  if (isBoss) {
    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.45,
      roughness: 0.12,
      metalness: 0.35,
    });
    const positions: [number, number, number][] = [
      [-0.78, 1.94, -0.05],
      [0.78, 1.94, -0.05],
      [0, 2.45, -0.22],
    ];
    for (const [cx, cy, cz] of positions) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), crystalMat);
      crystal.position.set(cx, cy, cz);
      tagHitbox(crystal, 'weakpoint');
      bodyGroup.add(crystal);
      weakpointMeshes.push(crystal);
    }
    // Twin dorsal crystal spires on Boss shoulders
    for (const side of [-1, 1] as const) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.72, 5), crystalMat);
      spire.position.set(side * 0.38, 2.1, 0.2);
      spire.rotation.z = side * -0.3;
      spire.rotation.x = 0.25;
      bodyGroup.add(spire);
    }

    slamRingMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.6, 1.0, 24),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    slamRingMesh.rotation.x = -Math.PI / 2;
    slamRingMesh.position.y = 0.08;
    slamRingMesh.visible = false;
    root.add(slamRingMesh);
  }

  // Floating Pixel Health Bar
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, (2.6 + (evolutionTier >= 5 ? 0.55 : evolutionTier >= 3 ? 0.36 : 0)) * totalScale, 0);
  const barW = isBoss ? 1.9 : 1.04;
  const bgMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(barW + 0.06, 0.13),
    new THREE.MeshBasicMaterial({ color: 0x0b0e13, side: THREE.DoubleSide })
  );
  const fillGeo = new THREE.PlaneGeometry(barW, 0.08);
  fillGeo.translate(barW / 2, 0, 0);
  const hpBarFill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({ color: isBoss ? 0xf59e0b : 0xef4444, side: THREE.DoubleSide })
  );
  hpBarFill.position.set(-barW / 2, 0, 0.005);
  hpBarGroup.add(bgMesh, hpBarFill);
  hpBarGroup.visible = isBoss;
  root.add(hpBarGroup);

  return {
    root,
    bodyGroup,
    headMesh,
    jawGroup,
    leftMandible,
    rightMandible,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    secondaryArms,
    tendrils,
    wings,
    tail,
    halo,
    pustules,
    organCore,
    skinMat,
    accentMat,
    baseSkinColor,
    hpBarGroup,
    hpBarFill,
    weakspotHighlight,
    weakpointMeshes,
    slamRingMesh,
    evolutionTier,
    isBoss,
    hitFlashTimer: 0,
    attackPhase: 0,
    walkPhase: Math.random() * Math.PI * 2,
    twitchSeed: Math.random() * 100,
  };
}

// --- DEPLOYABLE GUARD MODELS (SENTRY, FROST PYLON, MED DRONE, LASER BARRIER) ---
export interface TurretVisual {
  root: THREE.Group;
  headGroup: THREE.Group;
  muzzleFlash: THREE.Group;
  sensorMesh: THREE.Mesh;
  auraRing?: THREE.Mesh;
  muzzleTimer: number;
  level: number;
  kind: GuardKind;
}

export function buildTurretModel(level: number, kind: GuardKind = 'sentry'): TurretVisual {
  const root = new THREE.Group();
  root.add(makeContactShadow(kind === 'barrier' ? 1.1 : 0.65));

  const headGroup = new THREE.Group();
  const { group: muzzleFlash } = createStarMuzzleFlash(0.85);
  let sensorMesh: THREE.Mesh;
  let auraRing: THREE.Mesh | undefined;

  if (kind === 'frost') {
    // Frost Slow Pylon: Cryo crystal tower + ground frost field disc
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.72 });
    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.3,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.22, 0.75), baseMat);
    base.position.y = 0.11;
    root.add(base);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.05, 0.32), baseMat);
    pillar.position.y = 0.65;
    root.add(pillar);

    headGroup.position.set(0, 1.48, 0);
    sensorMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), iceMat);
    headGroup.add(sensorMesh);
    const orbit = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.14), iceMat);
    headGroup.add(orbit);
    root.add(headGroup);

    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(6.8, 7.5, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.05;
    root.add(auraRing);
  } else if (kind === 'drone') {
    // Hovering Medic & Ammo Quad-Rotor Drone
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x26332e, roughness: 0.38, metalness: 0.65 });
    const medMat = new THREE.MeshStandardMaterial({
      color: 0x58b368,
      emissive: 0x22c55e,
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.3,
    });
    headGroup.position.set(0, 1.85, 0);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), chassisMat);
    headGroup.add(core);
    // Emerald cross on top & bottom
    const cross1 = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.12), medMat);
    const cross2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.38), medMat);
    headGroup.add(cross1, cross2);
    sensorMesh = cross1;
    // 4 rotor arms
    for (const [rx, rz] of [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.24), MAT_DARK_STEEL);
      arm.position.set(rx, 0.08, rz);
      headGroup.add(arm);
    }
    root.add(headGroup);

    auraRing = new THREE.Mesh(
      new THREE.RingGeometry(5.6, 6.2, 24),
      new THREE.MeshBasicMaterial({
        color: 0x58b368,
        transparent: true,
        opacity: 0.32,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    auraRing.rotation.x = -Math.PI / 2;
    auraRing.position.y = 0.05;
    root.add(auraRing);
  } else if (kind === 'barrier') {
    // Barbed Laser Shock Barrier (3.4m wide fence!)
    const postMat = new THREE.MeshStandardMaterial({ color: 0x232a34, roughness: 0.4, metalness: 0.8 });
    const laserMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.88,
    });
    const lPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.48, 0.28), postMat);
    lPost.position.set(-1.6, 0.74, 0);
    lPost.castShadow = true;
    const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.48, 0.28), postMat);
    rPost.position.set(1.6, 0.74, 0);
    rPost.castShadow = true;
    root.add(lPost, rPost);

    headGroup.position.set(0, 0, 0);
    for (const by of [0.38, 0.8, 1.22]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(3.05, 0.075, 0.075), laserMat);
      beam.position.set(0, by, 0);
      headGroup.add(beam);
    }
    sensorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.32), laserMat);
    sensorMesh.position.set(0, 1.22, 0);
    headGroup.add(sensorMesh);
    root.add(headGroup);
  } else {
    // Auto-Sentry Turret
    const chassisMat = new THREE.MeshStandardMaterial({ color: 0x263140, roughness: 0.4, metalness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({
      color: level >= 3 ? 0xf59e0b : 0x38bdf8,
      emissive: level >= 3 ? 0xd97706 : 0x0284c7,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.65,
    });
    for (let i = 0; i < 3; i++) {
      const ang = (i * Math.PI * 2) / 3;
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.16), MAT_DARK_STEEL);
      leg.position.set(Math.sin(ang) * 0.34, 0.24, Math.cos(ang) * 0.34);
      leg.rotation.z = -Math.sin(ang) * 0.42;
      leg.rotation.x = Math.cos(ang) * 0.42;
      leg.castShadow = true;
      root.add(leg);
    }
    const corePost = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.68, 0.28), chassisMat);
    corePost.position.set(0, 0.44, 0);
    corePost.castShadow = true;
    root.add(corePost);

    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.42), trimMat);
    ring.position.set(0, 0.78, 0);
    root.add(ring);

    headGroup.position.set(0, 0.96, 0);
    root.add(headGroup);

    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.58), chassisMat);
    housing.castShadow = true;
    headGroup.add(housing);

    const topPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.46), trimMat);
    topPlate.position.set(0, 0.2, 0);
    headGroup.add(topPlate);

    const barrelOffsets = level >= 3 ? [-0.14, -0.05, 0.05, 0.14] : [-0.1, 0.1];
    for (const bx of barrelOffsets) {
      const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.68), MAT_DARK_STEEL);
      barrel.position.set(bx, 0, -0.52);
      headGroup.add(barrel);
    }

    sensorMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.08), trimMat);
    sensorMesh.position.set(0, 0.1, -0.3);
    headGroup.add(sensorMesh);

    muzzleFlash.position.set(0, 0, -0.92);
    headGroup.add(muzzleFlash);
  }

  return {
    root,
    headGroup,
    muzzleFlash,
    sensorMesh,
    auraRing,
    muzzleTimer: 0,
    level,
    kind,
  };
}
