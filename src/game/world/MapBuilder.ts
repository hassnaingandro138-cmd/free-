/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { BuildingCollider } from '../character/CharacterController';

export interface MapLandmark {
  name: string;
  x: number;
  z: number;
  kind: 'city' | 'military' | 'industrial' | 'village' | 'airport' | 'harbor' | 'training';
  color: number;
}

export interface BuiltArenaMap {
  groundHeightAt: (x: number, z: number) => number;
  buildingColliders: BuildingCollider[];
  collidableMeshes: THREE.Object3D[];
  landmarks: MapLandmark[];
  lootAnchors: Array<{ x: number; z: number; tier: 'high' | 'mid' | 'low' }>;
  dispose: () => void;
}

export function createGroundHeightSampler() {
  return (px: number, pz: number): number => {
    const dist = Math.sqrt(px * px + pz * pz);
    if (dist > 545) return -20;

    // Gentle central river channel running roughly East-West around z = 65
    const riverWave = Math.sin(px * 0.008) * 35;
    const riverDist = Math.abs(pz - (65 + riverWave));
    const riverDip = riverDist < 22 ? -2.2 * Math.cos((riverDist / 22) * (Math.PI / 2)) : 0;

    const hillFactor = Math.max(0, (dist - 40) / 160);
    const hills =
      (Math.sin(px * 0.011) * Math.cos(pz * 0.011) * 11 +
        Math.sin(px * 0.005 + pz * 0.004) * 8) *
      Math.min(1, hillFactor);

    return Math.max(-2.1, hills + riverDip);
  };
}

export function buildBattleArenaMap(
  scene: THREE.Scene,
  enableShadows: boolean,
  isVeryLow: boolean,
  isLow: boolean
): BuiltArenaMap {
  const groundHeightAt = createGroundHeightSampler();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const buildingColliders: BuildingCollider[] = [];
  const collidableMeshes: THREE.Object3D[] = [];
  const lootAnchors: Array<{ x: number; z: number; tier: 'high' | 'mid' | 'low' }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // --- 1. MULTI-BIOME VERTEX-COLORED TERRAIN ---
  const islandSize = 1200;
  const segs = isVeryLow ? 34 : isLow ? 52 : 76;
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(islandSize, islandSize, segs, segs));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colors = new Float32Array(posAttr.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = groundHeightAt(vx, vz);
    posAttr.setY(i, vy);

    const dist = Math.sqrt(vx * vx + vz * vz);
    const onMainRoad = Math.abs(vx) < 7.5 || Math.abs(vz + 150) < 6.5;

    if (vy < -0.4 || dist > 480) {
      c.setHex(0xc2a878); // coastal sand / riverbed
    } else if (onMainRoad && dist < 390) {
      c.setHex(0x333b48); // asphalt road
    } else if (vy > 11.5) {
      c.setHex(0x525866); // rocky hilltops
    } else if (vx < -90 && vz > 60) {
      c.setHex(0x6b6748); // industrial / arid turf
    } else {
      c.setHex(0x346134); // lush grassland
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
    })
  );
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = enableShadows;
  scene.add(terrain);
  collidableMeshes.push(terrain);

  // --- 2. OCEAN WATER ---
  const waterGeo = trackGeo(new THREE.PlaneGeometry(2800, 2800));
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15527a,
      roughness: 0.22,
      metalness: 0.72,
    })
  );
  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = -1.6;
  scene.add(water);

  // --- 3. CENTRAL BRIDGE OVER RIVER ---
  const bridgeGroup = new THREE.Group();
  const bridgeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 }));
  const bridgeRailMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 }));
  const bridgeZ = 65;
  const bridgeY = 1.4;
  const deckGeo = trackGeo(new THREE.BoxGeometry(16, 1.2, 54));
  const deck = new THREE.Mesh(deckGeo, bridgeMat);
  deck.position.set(0, bridgeY, bridgeZ);
  deck.receiveShadow = enableShadows;
  deck.castShadow = enableShadows;
  bridgeGroup.add(deck);
  collidableMeshes.push(deck);

  for (const side of [-7.5, 7.5]) {
    const rail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.8, 1.4, 54)), bridgeRailMat);
    rail.position.set(side, bridgeY + 1.2, bridgeZ);
    bridgeGroup.add(rail);
    buildingColliders.push({
      minX: side - 0.8,
      maxX: side + 0.8,
      minZ: bridgeZ - 27,
      maxZ: bridgeZ + 27,
      maxY: bridgeY + 2.5,
    });
  }
  scene.add(bridgeGroup);

  // --- 4. LANDMARKS & ENTERABLE BUILDINGS ---
  const landmarks: MapLandmark[] = [
    { name: 'Neo Metro City', x: 165, z: -150, kind: 'city', color: 0x334155 },
    { name: 'Fort Alpha', x: -185, z: -180, kind: 'military', color: 0x4b5563 },
    { name: 'Steelworks Industrial', x: -195, z: 145, kind: 'industrial', color: 0x6b4f3a },
    { name: 'Riverside Village', x: 195, z: 175, kind: 'village', color: 0xb48a4e },
    { name: 'Skyport Runway', x: 0, z: -290, kind: 'airport', color: 0x64748b },
    { name: 'Harbor Docks', x: 295, z: 15, kind: 'harbor', color: 0x2b6cb0 },
    { name: 'Tactical Outpost', x: 45, z: -55, kind: 'training', color: 0x0f766e },
  ];

  const trimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.3 }));
  const towerWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x78563a, roughness: 0.82 }));
  const crateMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 }));

  // Helper to build an enterable hollow structure with open doorway
  const addEnterableBuilding = (
    cx: number,
    cz: number,
    width: number,
    height: number,
    depth: number,
    wallColor: number
  ) => {
    const baseY = groundHeightAt(cx, cz);
    const wallMat = trackMat(new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.8 }));
    const wallThick = 1.2;
    const doorWidth = 5.0;

    const addWallSeg = (wx: number, wz: number, sw: number, sh: number, sd: number) => {
      const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, sh, sd)), wallMat);
      m.position.set(wx, baseY + sh / 2, wz);
      m.castShadow = enableShadows;
      m.receiveShadow = enableShadows;
      scene.add(m);
      collidableMeshes.push(m);
      buildingColliders.push({
        minX: wx - sw / 2 - 0.9,
        maxX: wx + sw / 2 + 0.9,
        minZ: wz - sd / 2 - 0.9,
        maxZ: wz + sd / 2 + 0.9,
        maxY: baseY + sh,
      });
    };

    // Back, Left, Right solid walls
    addWallSeg(cx, cz - depth / 2, width, height, wallThick);
    addWallSeg(cx - width / 2, cz, wallThick, height, depth);
    addWallSeg(cx + width / 2, cz, wallThick, height, depth);

    // Front wall split around doorway
    const sideSpan = Math.max(2, (width - doorWidth) / 2);
    addWallSeg(cx - width / 2 + sideSpan / 2, cz + depth / 2, sideSpan, height, wallThick);
    addWallSeg(cx + width / 2 - sideSpan / 2, cz + depth / 2, sideSpan, height, wallThick);

    // Roof slab
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 1.4, 1.0, depth + 1.4)), trimMat);
    roof.position.set(cx, baseY + height + 0.5, cz);
    roof.castShadow = enableShadows;
    roof.receiveShadow = enableShadows;
    scene.add(roof);
    collidableMeshes.push(roof);

    // Interior loot spot
    lootAnchors.push({ x: cx, z: cz, tier: 'high' });
  };

  // Helper to build a military watchtower
  const addWatchtower = (tx: number, tz: number) => {
    const ty = groundHeightAt(tx, tz);
    const tGroup = new THREE.Group();
    const legGeo = trackGeo(new THREE.BoxGeometry(0.7, 13, 0.7));
    for (const sx of [-2.4, 2.4]) {
      for (const sz of [-2.4, 2.4]) {
        const post = new THREE.Mesh(legGeo, towerWoodMat);
        post.position.set(sx, 6.5, sz);
        post.castShadow = enableShadows;
        tGroup.add(post);
      }
    }
    const plat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 0.7, 6.5)), trimMat);
    plat.position.y = 12.6;
    tGroup.add(plat);

    const canopy = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 0.6, 6.8)), trimMat);
    canopy.position.y = 17.2;
    tGroup.add(canopy);

    tGroup.position.set(tx, ty, tz);
    scene.add(tGroup);
    collidableMeshes.push(plat);
    buildingColliders.push({
      minX: tx - 3.6,
      maxX: tx + 3.6,
      minZ: tz - 3.6,
      maxZ: tz + 3.6,
      maxY: ty + 18,
    });
  };

  landmarks.forEach((loc) => {
    if (loc.kind === 'city') {
      addEnterableBuilding(loc.x - 28, loc.z - 22, 18, 12, 16, loc.color);
      addEnterableBuilding(loc.x + 26, loc.z - 16, 20, 14, 18, 0x475569);
      addEnterableBuilding(loc.x, loc.z + 26, 18, 11, 16, loc.color);
    } else if (loc.kind === 'industrial') {
      // Large warehouses
      addEnterableBuilding(loc.x - 24, loc.z, 24, 11, 20, loc.color);
      addEnterableBuilding(loc.x + 26, loc.z + 14, 22, 10, 18, 0x57534e);
    } else if (loc.kind === 'military') {
      addEnterableBuilding(loc.x, loc.z, 22, 10, 18, loc.color);
      addEnterableBuilding(loc.x - 32, loc.z + 24, 16, 9, 14, 0x374151);
      addWatchtower(loc.x + 32, loc.z - 28);
      addWatchtower(loc.x - 34, loc.z - 28);
    } else if (loc.kind === 'airport') {
      addEnterableBuilding(loc.x - 28, loc.z, 26, 12, 22, loc.color);
      addWatchtower(loc.x + 32, loc.z - 18);
      // Runway strip visual
      const runway = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(110, 0.25, 18)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }))
      );
      runway.position.set(loc.x, groundHeightAt(loc.x, loc.z + 32) + 0.12, loc.z + 32);
      scene.add(runway);
      lootAnchors.push({ x: loc.x + 15, z: loc.z + 32, tier: 'high' });
    } else {
      addEnterableBuilding(loc.x - 16, loc.z - 14, 15, 8.5, 14, loc.color);
      addEnterableBuilding(loc.x + 18, loc.z + 14, 14, 8, 14, loc.color);
    }

    // Add cover crates around each compound
    for (let cIdx = 0; cIdx < 3; cIdx++) {
      const cx = loc.x + (cIdx - 1) * 22;
      const cz = loc.z + (cIdx % 2 === 0 ? 44 : -42);
      const cy = groundHeightAt(cx, cz);
      const crate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 2.6, 3.2)), crateMat);
      crate.position.set(cx, cy + 1.3, cz);
      crate.castShadow = enableShadows;
      crate.receiveShadow = enableShadows;
      scene.add(crate);
      collidableMeshes.push(crate);
      buildingColliders.push({
        minX: cx - 2.2,
        maxX: cx + 2.2,
        minZ: cz - 2.2,
        maxZ: cz + 2.2,
        maxY: cy + 2.8,
      });
      lootAnchors.push({ x: cx + 3.5, z: cz, tier: 'mid' });
    }
  });

  // --- 5. INSTANCED FOREST TREES & COVER BOULDERS ---
  const treeCount = isVeryLow ? 45 : isLow ? 85 : 130;
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.85, 1.35, 8.5, 6));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b3525, roughness: 0.92 }));
  const canopyGeo = trackGeo(new THREE.ConeGeometry(4.6, 11.5, 7));
  const canopyMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e4d2b, roughness: 0.85 }));

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  for (let i = 0; i < treeCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const rad = 58 + Math.random() * 410;
    const tx = Math.cos(angle) * rad;
    const tz = Math.sin(angle) * rad;
    const ty = groundHeightAt(tx, tz);
    if (ty < 0) continue;
    const scale = 0.85 + Math.random() * 0.35;

    dummy.position.set(tx, ty + 4.2 * scale, tz);
    dummy.scale.setScalar(scale);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty + 11.5 * scale, tz);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);

    tint.setHSL(0.34 + (Math.random() - 0.5) * 0.05, 0.45, 0.22 + Math.random() * 0.08);
    canopyInst.setColorAt(i, tint);
  }
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  scene.add(trunkInst);
  scene.add(canopyInst);

  // Instanced Cover Boulders
  const rockCount = isVeryLow ? 20 : 44;
  const rockGeo = trackGeo(new THREE.DodecahedronGeometry(2.2, 0));
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x57606f, roughness: 0.88 }));
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  for (let i = 0; i < rockCount; i++) {
    const rx = (Math.random() - 0.5) * 760;
    const rz = (Math.random() - 0.5) * 760;
    const ry = groundHeightAt(rx, rz);
    dummy.position.set(rx, ry + 1.1, rz);
    dummy.scale.set(1 + Math.random() * 0.6, 0.75 + Math.random() * 0.5, 1 + Math.random() * 0.6);
    dummy.rotation.set(Math.random(), Math.random(), Math.random());
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.computeBoundingSphere();
  scene.add(rockInst);

  return {
    groundHeightAt,
    buildingColliders,
    collidableMeshes,
    landmarks,
    lootAnchors,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}

/**
 * Builds the Battle Royale tactical transport plane for the match-start drop sequence.
 */
export function buildDropshipAircraft(): {
  group: THREE.Group;
  propellers: THREE.Object3D[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.85,
  });
  const propMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6 });
  mats.push(bodyMat, accentMat, propMat);

  const fuselageGeo = new THREE.CylinderGeometry(3.4, 3.8, 28, 12);
  fuselageGeo.rotateX(Math.PI / 2);
  geos.push(fuselageGeo);
  const fuselage = new THREE.Mesh(fuselageGeo, bodyMat);
  group.add(fuselage);

  const noseGeo = new THREE.ConeGeometry(3.4, 7.5, 12);
  noseGeo.rotateX(-Math.PI / 2);
  geos.push(noseGeo);
  const nose = new THREE.Mesh(noseGeo, bodyMat);
  nose.position.z = -17.5;
  group.add(nose);

  const wingGeo = new THREE.BoxGeometry(36, 0.7, 6.2);
  geos.push(wingGeo);
  const wing = new THREE.Mesh(wingGeo, bodyMat);
  wing.position.set(0, 1.4, -1);
  group.add(wing);

  const tailGeo = new THREE.BoxGeometry(11, 0.5, 3.6);
  const vTailGeo = new THREE.BoxGeometry(0.6, 6.5, 4.2);
  geos.push(tailGeo, vTailGeo);
  const hTail = new THREE.Mesh(tailGeo, bodyMat);
  hTail.position.set(0, 1.5, 12.5);
  group.add(hTail);
  const vTail = new THREE.Mesh(vTailGeo, accentMat);
  vTail.position.set(0, 4.2, 12.2);
  group.add(vTail);

  const propellers: THREE.Object3D[] = [];
  const bladeGeo = new THREE.BoxGeometry(4.4, 0.32, 0.14);
  geos.push(bladeGeo);
  for (const wx of [-10, 10]) {
    const prop = new THREE.Mesh(bladeGeo, propMat);
    prop.position.set(wx, 1.1, -4.4);
    group.add(prop);
    propellers.push(prop);
  }

  return {
    group,
    propellers,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

/**
 * Builds the 3D parachute canopy deployed above the player during descent.
 */
export function buildParachuteCanopy(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const canopyGeo = new THREE.SphereGeometry(4.2, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48);
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.45,
    side: THREE.DoubleSide,
    roughness: 0.65,
  });
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.position.y = 7.4;
  group.add(canopy);

  const cordGeo = new THREE.CylinderGeometry(0.03, 0.03, 4.6, 4);
  const cordMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  for (const sx of [-1.8, 1.8]) {
    for (const sz of [-1.2, 1.2]) {
      const cord = new THREE.Mesh(cordGeo, cordMat);
      cord.position.set(sx * 0.6, 5.4, sz * 0.6);
      cord.rotation.z = sx * -0.22;
      cord.rotation.x = sz * 0.22;
      group.add(cord);
    }
  }

  return {
    group,
    dispose: () => {
      canopyGeo.dispose();
      canopyMat.dispose();
      cordGeo.dispose();
      cordMat.dispose();
    },
  };
}
