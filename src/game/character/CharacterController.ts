/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import { CharacterAnimState, CharacterRig, CharacterRenderer } from './CharacterRenderer';

export interface BuildingCollider {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  maxY: number;
}

export interface ControllerInput {
  forward: number;
  strafe: number;
  sprint: boolean;
  jumpPressed: boolean;
  isCrouching: boolean;
  isAiming: boolean;
  cameraYaw: number;
  cameraPitch: number;
}

const _camTarget = new THREE.Vector3();
const _camDesired = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _camRay = new THREE.Raycaster();

export class CharacterController {
  public rig: CharacterRig;
  public velocityY = 0;
  public isGrounded = true;
  public wasGrounded = true;
  public stamina: number;
  public maxStamina: number;
  public animState: CharacterAnimState = 'idle';

  private smoothedYaw = 0;
  private smoothedCamPos = new THREE.Vector3();
  private camInitialized = false;

  constructor(rig: CharacterRig) {
    this.rig = rig;
    this.maxStamina = 100 * rig.definition.passive.staminaMultiplier;
    this.stamina = this.maxStamina;
  }

  public triggerShoot() {
    this.rig.shootTimer = 0.12;
  }

  public triggerReload(durationSec: number) {
    this.rig.reloadTimer = durationSec;
  }

  public triggerHit() {
    this.rig.hitTimer = 0.2;
  }

  public update(
    dt: number,
    elapsed: number,
    input: ControllerInput,
    groundHeightAt: (x: number, z: number) => number,
    colliders: BuildingCollider[],
    camera: THREE.PerspectiveCamera,
    recoilOffset: number,
    isDead: boolean,
    collidableMeshes: THREE.Object3D[]
  ) {
    if (isDead) {
      this.animState = 'death';
      CharacterRenderer.updateAnimation(this.rig, 'death', dt, elapsed, false);
      return;
    }

    const passive = this.rig.definition.passive;
    const isMoving = Math.abs(input.forward) > 0.05 || Math.abs(input.strafe) > 0.05;
    const canSprint = input.sprint && isMoving && !input.isAiming && !input.isCrouching && this.stamina > 2;

    if (canSprint) {
      this.stamina = Math.max(0, this.stamina - 22 * dt);
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 18 * passive.staminaMultiplier * dt);
    }

    const baseSpeed = 19 * passive.speedMultiplier;
    const moveSpeed = canSprint ? baseSpeed * 1.45 : input.isCrouching ? baseSpeed * 0.6 : baseSpeed;

    if (isMoving) {
      const len = Math.sqrt(input.forward * input.forward + input.strafe * input.strafe) || 1;
      const nf = input.forward / len;
      const ns = input.strafe / len;
      const sinA = Math.sin(input.cameraYaw);
      const cosA = Math.cos(input.cameraYaw);

      const nextX = this.rig.group.position.x + (-sinA * nf + cosA * ns) * moveSpeed * dt;
      const nextZ = this.rig.group.position.z + (-cosA * nf - sinA * ns) * moveSpeed * dt;

      let blockedX = false;
      let blockedZ = false;
      for (let c = 0; c < colliders.length; c++) {
        const b = colliders[c];
        if (
          nextX > b.minX &&
          nextX < b.maxX &&
          this.rig.group.position.z > b.minZ &&
          this.rig.group.position.z < b.maxZ &&
          this.rig.group.position.y < b.maxY
        ) {
          blockedX = true;
        }
        if (
          this.rig.group.position.x > b.minX &&
          this.rig.group.position.x < b.maxX &&
          nextZ > b.minZ &&
          nextZ < b.maxZ &&
          this.rig.group.position.y < b.maxY
        ) {
          blockedZ = true;
        }
      }

      if (!blockedX) this.rig.group.position.x = Math.max(-440, Math.min(440, nextX));
      if (!blockedZ) this.rig.group.position.z = Math.max(-440, Math.min(440, nextZ));
    }

    // Jump & Gravity
    if (input.jumpPressed && this.isGrounded) {
      this.velocityY = this.rig.definition.animationConfig.jumpHeight;
      this.isGrounded = false;
    }

    const floorY = groundHeightAt(this.rig.group.position.x, this.rig.group.position.z);
    if (!this.isGrounded || this.rig.group.position.y > floorY) {
      this.velocityY -= 38 * dt;
      this.rig.group.position.y += this.velocityY * dt;
      if (this.rig.group.position.y <= floorY) {
        this.rig.group.position.y = floorY;
        this.velocityY = 0;
        this.isGrounded = true;
      }
    } else {
      this.rig.group.position.y = floorY;
    }

    // Landing transition
    if (!this.wasGrounded && this.isGrounded) {
      this.rig.landingTimer = 0.18;
    }
    this.wasGrounded = this.isGrounded;

    // Determine primary animation state
    if (!this.isGrounded) {
      this.animState = this.velocityY > 0 ? 'jump' : 'fall';
    } else if (this.rig.landingTimer > 0) {
      this.animState = 'landing';
    } else if (canSprint) {
      this.animState = 'run';
    } else if (isMoving) {
      this.animState = 'walk';
    } else {
      this.animState = 'idle';
    }

    // Smooth orientation matching camera aim direction
    this.smoothedYaw = THREE.MathUtils.damp(this.smoothedYaw, input.cameraYaw, 18, dt);
    this.rig.group.rotation.y = this.smoothedYaw;

    // Third-person over-the-shoulder camera with wall-clipping raycast guard
    const camDist = input.isAiming ? 4.4 : 8.8;
    const shoulderRight = input.isAiming ? 1.45 : 1.9;
    const camHeight = input.isCrouching ? 2.9 : 4.25;

    const px = this.rig.group.position.x;
    const py = this.rig.group.position.y;
    const pz = this.rig.group.position.z;

    _camTarget.set(px, py + 3.45, pz);
    _camDesired.set(
      px + Math.sin(input.cameraYaw) * camDist + Math.cos(input.cameraYaw) * shoulderRight,
      Math.max(floorY + 1.4, py + camHeight + Math.sin(input.cameraPitch) * 4.5),
      pz + Math.cos(input.cameraYaw) * camDist - Math.sin(input.cameraYaw) * shoulderRight
    );

    // Prevent camera from clipping inside walls/buildings
    if (collidableMeshes.length > 0) {
      _camDir.subVectors(_camDesired, _camTarget);
      const maxLen = _camDir.length();
      if (maxLen > 0.1) {
        _camDir.normalize();
        _camRay.set(_camTarget, _camDir);
        _camRay.far = maxLen;
        const hits = _camRay.intersectObjects(collidableMeshes, true);
        if (hits.length > 0 && hits[0].distance > 1.2) {
          _camDesired.copy(_camTarget).addScaledVector(_camDir, hits[0].distance - 0.55);
        }
      }
    }

    if (!this.camInitialized) {
      this.smoothedCamPos.copy(_camDesired);
      this.camInitialized = true;
    } else {
      this.smoothedCamPos.x = THREE.MathUtils.damp(this.smoothedCamPos.x, _camDesired.x, 18, dt);
      this.smoothedCamPos.y = THREE.MathUtils.damp(this.smoothedCamPos.y, _camDesired.y, 18, dt);
      this.smoothedCamPos.z = THREE.MathUtils.damp(this.smoothedCamPos.z, _camDesired.z, 18, dt);
    }

    camera.position.copy(this.smoothedCamPos);

    const lookX = px - Math.sin(input.cameraYaw) * 12 + Math.cos(input.cameraYaw) * (shoulderRight * 0.45);
    const lookZ = pz - Math.cos(input.cameraYaw) * 12 - Math.sin(input.cameraYaw) * (shoulderRight * 0.45);
    const lookY = py + 3.4 - Math.sin(input.cameraPitch) * 6 + recoilOffset * 8;
    camera.lookAt(lookX, lookY, lookZ);

    CharacterRenderer.updateAnimation(
      this.rig,
      this.animState,
      dt,
      elapsed,
      input.isCrouching,
      camera.position
    );
  }
}
