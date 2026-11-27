/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';

export interface ArticulatedCharacter {
  group: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  weaponMount: THREE.Group;
}

export interface WeaponModelResult {
  group: THREE.Group;
  muzzlePoint: THREE.Object3D;
  isMelee: boolean;
}

// Shared material cache to reduce GPU shader compilations & draw calls on i5 7th Gen laptops
const matCache = new Map<string, THREE.MeshStandardMaterial>();

function getMat(
  key: string,
  params: THREE.MeshStandardMaterialParameters
): THREE.MeshStandardMaterial {
  let mat = matCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial(params);
    matCache.set(key, mat);
  }
  return mat;
}

/**
 * Builds a multi-part PBR 3D weapon model matching the realistic uploaded weapons.
 */
export function buildWeaponModel(weaponId: string): WeaponModelResult {
  const group = new THREE.Group();
  const muzzlePoint = new THREE.Object3D();
  let isMelee = false;

  const gunmetalMat = getMat('gunmetal', { color: 0x2a2f36, metalness: 0.78, roughness: 0.34 });
  const darkPolymerMat = getMat('polymer', { color: 0x16181c, metalness: 0.15, roughness: 0.78 });
  const woodMat = getMat('mahogany', { color: 0x4b2316, metalness: 0.08, roughness: 0.52 });
  const brassGoldMat = getMat('brass_gold', { color: 0xc8a253, metalness: 0.88, roughness: 0.24 });
  const chromeMat = getMat('chrome', { color: 0xe6edf5, metalness: 0.96, roughness: 0.12 });
  const tanMetalMat = getMat('tan_metal', { color: 0x9c8256, metalness: 0.65, roughness: 0.36 });
  const lensMat = getMat('optic_lens', { color: 0x38bdf8, metalness: 0.9, roughness: 0.1, emissive: 0x0c4a6e, emissiveIntensity: 0.4 });
  const orangeAccentMat = getMat('orange_accent', { color: 0xea580c, metalness: 0.5, roughness: 0.35 });
  const steelBladeMat = getMat('steel_blade', { color: 0xd1d5db, metalness: 0.92, roughness: 0.18 });
  const leatherMat = getMat('leather', { color: 0x3b261b, metalness: 0.05, roughness: 0.82 });

  if (weaponId === 'gold_ar') {
    // Gold Tactical AR: Mahogany stock + brass receiver + scoped optic + laser module
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.75), brassGoldMat);
    receiver.position.set(0, 0, 0);
    group.add(receiver);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.52), woodMat);
    stock.position.set(0, -0.04, 0.58);
    group.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.14), woodMat);
    grip.position.set(0, -0.2, 0.22);
    grip.rotation.x = 0.28;
    group.add(grip);

    const handguard = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 10), woodMat);
    handguard.rotation.x = Math.PI / 2;
    handguard.position.set(0, 0.02, -0.65);
    group.add(handguard);

    // Brass barrel bands
    for (const bz of [-0.45, -0.65, -0.85]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 10), brassGoldMat);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, 0.02, bz);
      group.add(band);
    }

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.45, 8), brassGoldMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -1.12);
    group.add(barrel);

    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.08), darkPolymerMat);
    frontSight.position.set(0, 0.14, -0.96);
    group.add(frontSight);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.38, 0.18), gunmetalMat);
    mag.position.set(0, -0.25, -0.14);
    mag.rotation.x = -0.18;
    group.add(mag);

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.48, 10), brassGoldMat);
    scopeTube.rotation.x = Math.PI / 2;
    scopeTube.position.set(0, 0.22, 0.02);
    group.add(scopeTube);

    const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), lensMat);
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0, 0.22, -0.21);
    group.add(scopeLens);

    muzzlePoint.position.set(0, 0.02, -1.36);
  } else if (weaponId === 'ksr_29') {
    // KSR-29 Heavy DMR: Matte black chassis + SZ Scope + angled heavy mag
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 1.1), gunmetalMat);
    group.add(body);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.48), darkPolymerMat);
    stock.position.set(0, -0.05, 0.72);
    group.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.14), darkPolymerMat);
    grip.position.set(0, -0.22, 0.25);
    grip.rotation.x = 0.25;
    group.add(grip);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.65), darkPolymerMat);
    shroud.position.set(0, 0.02, -0.8);
    group.add(shroud);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -1.32);
    group.add(barrel);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.34, 0.28), gunmetalMat);
    mag.position.set(0, -0.24, -0.15);
    mag.rotation.x = -0.1;
    group.add(mag);

    const szScope = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.62), gunmetalMat);
    szScope.position.set(0, 0.21, -0.05);
    group.add(szScope);

    const scopeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), lensMat);
    scopeLens.rotation.x = Math.PI / 2;
    scopeLens.position.set(0, 0.21, -0.37);
    group.add(scopeLens);

    muzzlePoint.position.set(0, 0.03, -1.6);
  } else if (weaponId === 'barrett_50') {
    // Barrett .50 Cal: Tan heavy receiver + long barrel + muzzle brake + bipod + orange-ringed scope
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 1.05), tanMetalMat);
    group.add(receiver);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.26, 0.45), darkPolymerMat);
    stock.position.set(0, -0.04, 0.7);
    group.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.13), darkPolymerMat);
    grip.position.set(0, -0.22, 0.2);
    grip.rotation.x = 0.25;
    group.add(grip);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 1.15, 8), tanMetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -1.08);
    group.add(barrel);

    const brake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.2), gunmetalMat);
    brake.position.set(0, 0.04, -1.7);
    group.add(brake);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.36, 0.32), darkPolymerMat);
    mag.position.set(0, -0.26, -0.15);
    group.add(mag);

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 0.65, 10), gunmetalMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.23, -0.1);
    group.add(scope);

    const ring1 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 10), orangeAccentMat);
    ring1.rotation.x = Math.PI / 2;
    ring1.position.set(0, 0.23, 0.06);
    group.add(ring1);

    const ring2 = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.04, 10), orangeAccentMat);
    ring2.rotation.x = Math.PI / 2;
    ring2.position.set(0, 0.23, -0.22);
    group.add(ring2);

    // Bipod legs
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.45, 6), gunmetalMat);
      leg.position.set(side * 0.16, -0.2, -0.68);
      leg.rotation.z = side * 0.45;
      group.add(leg);
    }

    muzzlePoint.position.set(0, 0.04, -1.82);
  } else if (weaponId === 'chrome_pistol' || weaponId === 'eagle_45') {
    // Chrome Heavy .45 / Eagle 45
    const slideMat = weaponId === 'chrome_pistol' ? chromeMat : gunmetalMat;
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.62), slideMat);
    slide.position.set(0, 0.06, -0.15);
    group.add(slide);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.56), slideMat);
    frame.position.set(0, -0.04, -0.12);
    group.add(frame);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.28, 0.15), darkPolymerMat);
    grip.position.set(0, -0.18, 0.08);
    grip.rotation.x = 0.25;
    group.add(grip);

    const sight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 0.05), darkPolymerMat);
    sight.position.set(0, 0.15, -0.4);
    group.add(sight);

    muzzlePoint.position.set(0, 0.06, -0.48);
  } else if (weaponId === 'beretta_9mm' || weaponId === 'p9') {
    // U.S. 9mm Beretta / P9 Tactical
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.13, 0.52), gunmetalMat);
    slide.position.set(0, 0.05, -0.12);
    group.add(slide);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.06, -0.4);
    group.add(barrel);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.25, 0.13), darkPolymerMat);
    grip.position.set(0, -0.16, 0.07);
    grip.rotation.x = 0.25;
    group.add(grip);

    muzzlePoint.position.set(0, 0.06, -0.47);
  } else if (weaponId === 'ar_01' || weaponId === 'viper_762' || weaponId === 'phantom_ar') {
    // Assault Rifles: AR-01, Viper 762, Phantom AR
    const bodyMat = weaponId === 'viper_762' ? tanMetalMat : gunmetalMat;
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.21, 0.78), bodyMat);
    group.add(receiver);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.48), darkPolymerMat);
    stock.position.set(0, -0.04, 0.58);
    group.add(stock);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.26, 0.13), darkPolymerMat);
    grip.position.set(0, -0.2, 0.22);
    grip.rotation.x = 0.25;
    group.add(grip);

    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.16, 0.58), darkPolymerMat);
    handguard.position.set(0, 0.02, -0.62);
    group.add(handguard);

    const barrel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.036, weaponId === 'phantom_ar' ? 0.58 : 0.42, 8),
      weaponId === 'phantom_ar' ? darkPolymerMat : gunmetalMat
    );
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -1.12);
    group.add(barrel);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.18), darkPolymerMat);
    mag.position.set(0, -0.25, -0.14);
    mag.rotation.x = -0.18;
    group.add(mag);

    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.26), gunmetalMat);
    optic.position.set(0, 0.16, -0.02);
    group.add(optic);

    muzzlePoint.position.set(0, 0.02, -1.36);
  } else if (weaponId === 'longshot' || weaponId === 'arctic_x') {
    // Snipers: Longshot & Arctic X
    const chassisMat = weaponId === 'arctic_x' ? chromeMat : gunmetalMat;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.22, 1.05), chassisMat);
    group.add(body);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.24, 0.5), darkPolymerMat);
    stock.position.set(0, -0.04, 0.72);
    group.add(stock);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 1.05, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -1.02);
    group.add(barrel);

    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.62, 10), gunmetalMat);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.22, -0.08);
    group.add(scope);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 10), lensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.22, -0.39);
    group.add(lens);

    muzzlePoint.position.set(0, 0.03, -1.58);
  } else if (weaponId === 'rapid_9' || weaponId === 'vector_storm') {
    // SMGs: Rapid 9 & Vector Storm
    const smgMat = weaponId === 'vector_storm' ? gunmetalMat : darkPolymerMat;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.2, 0.55), smgMat);
    group.add(body);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.28, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.42);
    group.add(barrel);

    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.11), darkPolymerMat);
    mag.position.set(0, -0.26, -0.14);
    mag.rotation.x = 0.14;
    group.add(mag);

    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.22, 0.12), darkPolymerMat);
    grip.position.set(0, -0.16, 0.16);
    grip.rotation.x = 0.2;
    group.add(grip);

    muzzlePoint.position.set(0, 0.03, -0.58);
  } else if (weaponId === 'thunder_12' || weaponId === 'breacher') {
    // Shotguns: Thunder 12 & Breacher
    const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.2, 0.68), gunmetalMat);
    group.add(receiver);

    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.22, 0.45), weaponId === 'thunder_12' ? woodMat : darkPolymerMat);
    stock.position.set(0, -0.05, 0.52);
    group.add(stock);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.048, 0.78, 8), gunmetalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.05, -0.72);
    group.add(barrel);

    const pump = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.34, 8), darkPolymerMat);
    pump.rotation.x = Math.PI / 2;
    pump.position.set(0, -0.04, -0.62);
    group.add(pump);

    muzzlePoint.position.set(0, 0.05, -1.12);
  } else {
    // Elven Combat Blade (melee)
    isMelee = true;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.42, 8), leatherMat);
    handle.rotation.x = Math.PI / 4;
    handle.position.set(0, -0.08, 0.05);
    group.add(handle);

    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.22), steelBladeMat);
    guard.position.set(0, 0.08, -0.12);
    guard.rotation.x = -0.35;
    group.add(guard);

    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.85), steelBladeMat);
    blade.position.set(0, 0.28, -0.52);
    blade.rotation.x = -0.55;
    group.add(blade);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.26, 4), steelBladeMat);
    tip.rotation.x = -Math.PI / 2 - 0.55;
    tip.position.set(0, 0.52, -0.92);
    group.add(tip);

    muzzlePoint.position.set(0, 0.5, -1.0);
  }

  group.add(muzzlePoint);
  // Scale slightly so third-person gun reads clearly in hand
  group.scale.setScalar(1.35);

  return { group, muzzlePoint, isMelee };
}

/**
 * Builds an articulated 3D character matching one of the 6 uploaded operatives.
 * Bottom-center pivot at y = 0.
 */
export function buildCharacterModel(characterId: string, enableShadows: boolean, isEnemyBot = false): ArticulatedCharacter {
  const group = new THREE.Group();

  // Character-specific palette
  let shirtColor = 0xebeff5;
  let pantsColor = 0x263238;
  let skinColor = 0xd99b72;
  let accentColor = 0x1e293b;

  if (characterId === 'char_bunny_x') {
    shirtColor = 0xdc2626;
    pantsColor = 0x991b1b;
    skinColor = 0xf2c5aa;
    accentColor = 0xfbbf24;
  } else if (characterId === 'char_cyber_sniper') {
    shirtColor = 0xf8fafc;
    pantsColor = 0x1e293b;
    skinColor = 0xf1c2a5;
    accentColor = 0xd97706;
  } else if (characterId === 'char_flame_x') {
    shirtColor = 0xd6966b; // bare chested
    pantsColor = 0x1e293b;
    skinColor = 0xd6966b;
    accentColor = 0xf97316;
  } else if (characterId === 'char_cyborg_x') {
    shirtColor = 0xd89d7a; // bare chested + bionic plate
    pantsColor = 0x17191c;
    skinColor = 0xd89d7a;
    accentColor = 0xef4444;
  } else if (characterId === 'char_street_x') {
    shirtColor = 0xbe123c; // crimson kimono jacket
    pantsColor = 0x57534e;
    skinColor = 0xe0a986;
    accentColor = 0x0d9488;
  } else if (isEnemyBot) {
    shirtColor = 0x451a1a;
    pantsColor = 0x1f2937;
    accentColor = 0xef4444;
  }

  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.65, metalness: 0.1 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.78, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.35, metalness: 0.45 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.7, metalness: 0.2 });

  const setShadow = (m: THREE.Object3D) => {
    m.traverse(c => {
      if (c instanceof THREE.Mesh) {
        c.castShadow = enableShadows;
        c.receiveShadow = enableShadows;
      }
    });
  };

  // --- LEGS (pivot at hip y = 1.85) ---
  const makeLeg = (xOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOffset, 1.85, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 1.05, 4, 8), pantsMat);
    thigh.position.y = -0.82;
    legPivot.add(thigh);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.65), bootMat);
    boot.position.set(0, -1.64, -0.08);
    legPivot.add(boot);

    group.add(legPivot);
    return legPivot;
  };

  const leftLeg = makeLeg(-0.34);
  const rightLeg = makeLeg(0.34);

  // --- TORSO ---
  const torso = new THREE.Group();
  torso.position.set(0, 1.9, 0);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.45, 0.62), shirtMat);
  chest.position.y = 0.75;
  torso.add(chest);

  // Tactical belt
  const belt = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.22, 0.68), bootMat);
  belt.position.y = 0.08;
  torso.add(belt);

  // Character-specific torso details
  if (characterId === 'char_survivor_x' && !isEnemyBot) {
    // Dark tie + shoulder harness + slung backup AK on back
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.95, 0.06), bootMat);
    tie.position.set(0, 0.78, -0.33);
    torso.add(tie);

    for (const sx of [-0.36, 0.36]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.46, 0.68), accentMat);
      strap.position.set(sx, 0.75, 0);
      torso.add(strap);
    }

    const backRifle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.14), bootMat);
    backRifle.position.set(0.28, 1.05, 0.38);
    backRifle.rotation.z = -0.22;
    torso.add(backRifle);
  } else if (characterId === 'char_bunny_x') {
    // Neck bow & gold heart emblem
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 0.12), shirtMat);
    bow.position.set(0, 1.48, -0.28);
    torso.add(bow);
    const heart = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), accentMat);
    heart.position.set(0, 1.48, -0.35);
    torso.add(heart);
  } else if (characterId === 'char_cyber_sniper') {
    // Gold shoulder pauldrons + dark front tabard
    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.65, 0.08), pantsMat);
    tabard.position.set(0, 0.28, -0.32);
    torso.add(tabard);
    for (const sx of [-0.62, 0.62]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 0.45), accentMat);
      pauldron.position.set(sx, 1.32, 0);
      torso.add(pauldron);
    }
  } else if (characterId === 'char_flame_x') {
    // Red beads necklace + glowing flame aura ring
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 6, 12), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    necklace.rotation.x = Math.PI / 2;
    necklace.position.set(0, 1.48, 0);
    torso.add(necklace);

    const flameEmblem = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.04, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.9 })
    );
    flameEmblem.position.set(0, 0.85, 0.33);
    torso.add(flameEmblem);
  } else if (characterId === 'char_cyborg_x') {
    // Bionic chest armor claw plating on left chest
    const bionicPlate = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.72, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.8, roughness: 0.3, emissive: 0x991b1b, emissiveIntensity: 0.35 })
    );
    bionicPlate.position.set(-0.3, 1.08, 0);
    torso.add(bionicPlate);
  } else if (characterId === 'char_street_x') {
    // White undershirt + teal collar lapels + gold lightning necklace
    const undershirt = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.35, 0.64), new THREE.MeshStandardMaterial({ color: 0xf1f5f9 }));
    undershirt.position.set(0, 0.76, -0.01);
    torso.add(undershirt);
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 0.68), accentMat);
    lapel.position.set(-0.28, 0.78, 0);
    torso.add(lapel);
    const lapelR = lapel.clone();
    lapelR.position.x = 0.28;
    torso.add(lapelR);
  }

  group.add(torso);

  // --- HEAD ---
  const head = new THREE.Group();
  head.position.set(0, 3.85, 0);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), skinMat);
  head.add(skull);

  if (characterId === 'char_survivor_x' || isEnemyBot) {
    // Level 3 Spetsnaz Steel Helmet + Visor
    const helmetMat = new THREE.MeshStandardMaterial({
      color: isEnemyBot ? 0x7f1d1d : 0x334155,
      metalness: 0.72,
      roughness: 0.35,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), helmetMat);
    dome.position.y = 0.05;
    head.add(dome);

    const faceplate = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.52, 0.45, 12, 1, false, Math.PI * 0.65, Math.PI * 0.7), helmetMat);
    faceplate.position.y = -0.05;
    head.add(faceplate);

    const visorSlit = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.11, 0.25),
      new THREE.MeshStandardMaterial({ color: isEnemyBot ? 0xef4444 : 0x38bdf8, emissive: isEnemyBot ? 0x991b1b : 0x0284c7, emissiveIntensity: 0.5 })
    );
    visorSlit.position.set(0, 0.02, -0.44);
    head.add(visorSlit);
  } else if (characterId === 'char_bunny_x') {
    const silverHairMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.45 });
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.49, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), silverHairMat);
    head.add(hairCap);
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.75, 8), silverHairMat);
      tail.position.set(side * 0.52, -0.05, 0.12);
      tail.rotation.z = side * -0.25;
      tail.rotation.x = Math.PI;
      head.add(tail);
    }
    // Red bunny ears
    for (const earAngle of [0.15, 0.55]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.58, 8), shirtMat);
      ear.position.set(earAngle * 0.45, 0.65, 0);
      ear.rotation.z = -earAngle;
      head.add(ear);
    }
  } else if (characterId === 'char_cyber_sniper') {
    const blackHair = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.49, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), blackHair);
    head.add(hair);
    for (const side of [-1, 1]) {
      const bun = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.35, 6), blackHair);
      bun.position.set(side * 0.36, 0.48, 0);
      head.add(bun);
    }
    const goldVisor = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.22, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.15, emissive: 0xca8a04, emissiveIntensity: 0.35 })
    );
    goldVisor.position.set(0, 0.04, -0.4);
    head.add(goldVisor);
  } else if (characterId === 'char_flame_x') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.49, 10, 10), new THREE.MeshStandardMaterial({ color: 0x1e1b18 }));
    hair.position.set(0, 0.05, 0.05);
    head.add(hair);
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.88, 0.06, 14), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
    hatBrim.position.set(0, 0.38, 0);
    head.add(hatBrim);
    const hatTop = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.28, 14), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
    hatTop.position.set(0, 0.52, 0);
    head.add(hatTop);
  } else if (characterId === 'char_cyborg_x') {
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x111827 }));
    head.add(hair);
    const cyberEye = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xff0000, emissive: 0xef4444, emissiveIntensity: 1.5 })
    );
    cyberEye.position.set(-0.18, 0.04, -0.44);
    head.add(cyberEye);
  } else if (characterId === 'char_street_x') {
    const sweptHair = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.85), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    sweptHair.position.set(0, 0.32, 0.05);
    head.add(sweptHair);
  }

  group.add(head);

  // --- ARMS (pivot at shoulder y = 3.18) ---
  const armMatLeft =
    characterId === 'char_cyborg_x'
      ? new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.85, roughness: 0.25, emissive: 0x991b1b, emissiveIntensity: 0.4 })
      : characterId === 'char_flame_x' || characterId === 'char_bunny_x'
      ? skinMat
      : shirtMat;

  const armMatRight =
    characterId === 'char_flame_x'
      ? new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.7 })
      : characterId === 'char_bunny_x'
      ? skinMat
      : shirtMat;

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.78, 3.18, 0);
  const leftArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.95, 4, 8), armMatLeft);
  leftArmMesh.position.y = -0.55;
  leftArm.add(leftArmMesh);
  group.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.78, 3.18, 0);
  const rightArmMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.95, 4, 8), armMatRight);
  rightArmMesh.position.y = -0.55;
  rightArm.add(rightArmMesh);

  // Weapon mount attached to right hand facing forward (-Z in character space)
  const weaponMount = new THREE.Group();
  weaponMount.position.set(-0.15, -0.95, -0.35);
  rightArm.add(weaponMount);

  // Raise aiming arm forward in combat stance
  rightArm.rotation.x = Math.PI / 2 - 0.15;
  leftArm.rotation.x = Math.PI / 2 - 0.35;
  leftArm.rotation.z = -0.35;

  group.add(rightArm);

  setShadow(group);

  return {
    group,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    weaponMount,
  };
}
