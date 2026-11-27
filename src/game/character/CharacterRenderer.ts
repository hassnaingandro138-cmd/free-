/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { CharacterDefinition } from '../assets/CharacterRegistry';
import { CharacterLoader } from './CharacterLoader';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'landing'
  | 'shooting'
  | 'reloading'
  | 'hit'
  | 'death';

export interface CharacterRig {
  definition: CharacterDefinition;
  group: THREE.Group;
  bodyRoot: THREE.Group;
  visualPivot: THREE.Group;
  spriteMesh: THREE.Mesh;
  spriteMaterial: THREE.MeshStandardMaterial;
  auraMesh?: THREE.Object3D;
  weaponMount: THREE.Group;
  baseWidth: number;
  baseHeight: number;
  animCycle: number;
  shootTimer: number;
  reloadTimer: number;
  hitTimer: number;
  landingTimer: number;
  deathProgress: number;
}

function makeContactShadow(accentHex: string, isEnemyBot: boolean): THREE.Group {
  const holder = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(1.15, 22);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x050811,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.position.y = 0.03;
  shadow.raycast = () => {};
  holder.add(shadow);

  const ringGeo = new THREE.RingGeometry(1.08, 1.24, 28);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: isEnemyBot ? 0xef4444 : new THREE.Color(accentHex),
    transparent: true,
    opacity: isEnemyBot ? 0.55 : 0.7,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.04;
  ring.raycast = () => {};
  holder.add(ring);

  return holder;
}

export class CharacterRenderer {
  static createCharacterRig(
    characterId: string,
    enableShadows: boolean,
    isEnemyBot = false
  ): CharacterRig {
    const def = CharacterLoader.resolve(characterId);
    const group = new THREE.Group();
    const bodyRoot = new THREE.Group();
    group.add(bodyRoot);

    const groundMarker = makeContactShadow(def.accentHex, isEnemyBot);
    group.add(groundMarker);

    const visualPivot = new THREE.Group();
    bodyRoot.add(visualPivot);

    const { texture, aspectRatio } = CharacterLoader.loadCharacterTexture(def.id);
    const spriteHeight = def.height;
    const spriteWidth = spriteHeight * aspectRatio;

    const spriteGeo = new THREE.PlaneGeometry(1, 1);
    const spriteMaterial = new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.52,
      roughness: 0.85,
      metalness: 0.05,
      transparent: true,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
    });

    const spriteMesh = new THREE.Mesh(spriteGeo, spriteMaterial);
    spriteMesh.scale.set(spriteWidth, spriteHeight, 1);
    spriteMesh.position.y = spriteHeight / 2;
    spriteMesh.castShadow = enableShadows;
    visualPivot.add(spriteMesh);

    // Optional fiery ring aura for Flame Legend / Neon ring for Cyber Rabbit
    let auraMesh: THREE.Object3D | undefined;
    if (def.id === 'flame_legend' || def.id === 'cyber_rabbit') {
      const auraGeo = new THREE.TorusGeometry(1.15, 0.035, 6, 28);
      auraGeo.rotateX(Math.PI / 2);
      const auraMat = new THREE.MeshBasicMaterial({
        color: def.id === 'flame_legend' ? 0xf97316 : 0x38bdf8,
        transparent: true,
        opacity: 0.65,
      });
      auraMesh = new THREE.Mesh(auraGeo, auraMat);
      auraMesh.position.y = 0.25;
      bodyRoot.add(auraMesh);
    }

    // 3D Weapon Mount attached to character root facing forward (-Z)
    const weaponMount = new THREE.Group();
    weaponMount.position.set(0.75, spriteHeight * 0.54, -0.55);
    bodyRoot.add(weaponMount);

    // Apply character scale, offset, and rotation correction
    bodyRoot.scale.setScalar(def.scale);
    bodyRoot.rotation.y = def.rotationOffset;
    bodyRoot.position.set(def.positionOffset[0], def.positionOffset[1], def.positionOffset[2]);

    const rig: CharacterRig = {
      definition: def,
      group,
      bodyRoot,
      visualPivot,
      spriteMesh,
      spriteMaterial,
      auraMesh,
      weaponMount,
      baseWidth: spriteWidth,
      baseHeight: spriteHeight,
      animCycle: 0,
      shootTimer: 0,
      reloadTimer: 0,
      hitTimer: 0,
      landingTimer: 0,
      deathProgress: 0,
    };

    // Resize sprite plane accurately once image aspect is trimmed & decoded
    CharacterLoader.loadCharacterTexture(def.id, (loadedTex, trimmedAspect) => {
      rig.spriteMaterial.map = loadedTex;
      rig.spriteMaterial.emissiveMap = loadedTex;
      rig.spriteMaterial.needsUpdate = true;
      const w = rig.baseHeight * trimmedAspect;
      rig.baseWidth = w;
      rig.spriteMesh.scale.set(w, rig.baseHeight, 1);
    });

    return rig;
  }

  /**
   * Drives all 10 character animation states and camera-facing billboard alignment.
   */
  static updateAnimation(
    rig: CharacterRig,
    state: CharacterAnimState,
    dt: number,
    elapsed: number,
    isCrouching = false,
    cameraPos?: THREE.Vector3
  ) {
    const cfg = rig.definition.animationConfig;

    // Keep 2.5D character sprite smoothly facing the camera without breaking group aim yaw
    if (cameraPos) {
      const dx = cameraPos.x - rig.group.position.x;
      const dz = cameraPos.z - rig.group.position.z;
      const worldAngleToCam = Math.atan2(dx, dz);
      rig.visualPivot.rotation.y = worldAngleToCam - rig.group.rotation.y - rig.bodyRoot.rotation.y;
    }

    if (rig.auraMesh) {
      rig.auraMesh.rotation.z += dt * 1.8;
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.06;
      rig.auraMesh.scale.set(pulse, 1, pulse);
    }

    if (state === 'death') {
      rig.deathProgress = Math.min(1, rig.deathProgress + dt * 3.0);
      rig.visualPivot.rotation.x = -rig.deathProgress * (Math.PI / 2);
      rig.visualPivot.position.y = THREE.MathUtils.lerp(0, 0.2, rig.deathProgress);
      rig.spriteMaterial.emissive.setHex(0x661111);
      return;
    }

    let targetScaleX = rig.baseWidth;
    let targetScaleY = rig.baseHeight * (isCrouching ? 0.78 : 1.0);
    let bobY = 0;
    let tiltZ = 0;

    if (rig.landingTimer > 0) {
      rig.landingTimer = Math.max(0, rig.landingTimer - dt);
      const squash = Math.sin((rig.landingTimer / 0.18) * Math.PI) * 0.14;
      targetScaleY *= 1 - squash;
      targetScaleX *= 1 + squash * 0.65;
    }

    if (state === 'jump') {
      targetScaleY *= 1.06;
      targetScaleX *= 0.94;
    } else if (state === 'fall') {
      targetScaleY *= 1.03;
      tiltZ = Math.sin(elapsed * 8) * 0.04;
    } else if (state === 'walk' || state === 'run') {
      const rate = state === 'run' ? cfg.runSpeed : cfg.walkSpeed;
      rig.animCycle += dt * rate;
      bobY = Math.abs(Math.sin(rig.animCycle)) * cfg.bobAmplitude;
      tiltZ = Math.sin(rig.animCycle) * (state === 'run' ? 0.065 : 0.038);
      targetScaleY *= 1 + Math.sin(rig.animCycle * 2) * 0.025;
    } else {
      // Idle breathing
      const breathe = Math.sin(elapsed * cfg.idleSpeed);
      targetScaleY *= 1 + breathe * 0.015;
      targetScaleX *= 1 - breathe * 0.008;
    }

    // Combat overlays: hit flash, reload dip, shooting recoil
    if (rig.hitTimer > 0) {
      rig.hitTimer = Math.max(0, rig.hitTimer - dt);
      rig.spriteMaterial.emissive.setHex(0xff3b3b);
      tiltZ -= 0.12 * (rig.hitTimer / 0.2);
    } else {
      rig.spriteMaterial.emissive.setHex(0xffffff);
    }

    if (rig.reloadTimer > 0) {
      rig.reloadTimer = Math.max(0, rig.reloadTimer - dt);
      bobY -= 0.16;
      rig.weaponMount.rotation.x = -0.55 + Math.sin(elapsed * 12) * 0.18;
    } else if (rig.shootTimer > 0) {
      rig.shootTimer = Math.max(0, rig.shootTimer - dt);
      const kick = rig.shootTimer / 0.12;
      rig.weaponMount.position.z = THREE.MathUtils.lerp(-0.55, -0.32, kick);
      rig.weaponMount.rotation.x = 0.16 * kick;
      tiltZ += 0.03 * kick;
    } else {
      rig.weaponMount.position.z = THREE.MathUtils.damp(rig.weaponMount.position.z, -0.55, 14, dt);
      rig.weaponMount.rotation.x = THREE.MathUtils.damp(rig.weaponMount.rotation.x, 0, 14, dt);
    }

    rig.weaponMount.position.y = THREE.MathUtils.damp(
      rig.weaponMount.position.y,
      rig.baseHeight * (isCrouching ? 0.42 : 0.54) + bobY,
      14,
      dt
    );

    rig.spriteMesh.scale.x = THREE.MathUtils.damp(rig.spriteMesh.scale.x, targetScaleX, 14, dt);
    rig.spriteMesh.scale.y = THREE.MathUtils.damp(rig.spriteMesh.scale.y, targetScaleY, 14, dt);
    rig.spriteMesh.position.y = rig.spriteMesh.scale.y / 2 + bobY;
    rig.visualPivot.rotation.z = THREE.MathUtils.damp(rig.visualPivot.rotation.z, tiltZ, 12, dt);
  }
}
