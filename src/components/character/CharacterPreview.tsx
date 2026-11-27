/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CharacterRenderer, CharacterRig } from '../../game/character/CharacterRenderer';
import { CharacterLoader } from '../../game/character/CharacterLoader';
import { buildWeaponModel } from '../../game/assets/ProceduralModels';

interface CharacterPreviewProps {
  characterId: string;
  weaponId: string;
  className?: string;
}

export const CharacterPreview: React.FC<CharacterPreviewProps> = ({
  characterId,
  weaponId,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const targetRotRef = useRef(0.28);
  const currentRotRef = useRef(0.28);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  useEffect(() => {
    CharacterLoader.preloadAllTextures();
    const mount = mountRef.current;
    if (!mount) return;

    const width = mount.clientWidth || 380;
    const height = mount.clientHeight || 460;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return false;
      }
    })();

    const scene = new THREE.Scene();
    scene.background = null;
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.2, 50);
    camera.position.set(0, 2.75, 8.2);
    camera.lookAt(0, 2.35, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // 3-point studio lighting
    const hemi = new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x22d3ee, 1.15);
    rimLight.position.set(-5, 5, -4);
    scene.add(rimLight);

    // Futuristic neon pedestal platform
    const pedestalGeo = new THREE.CylinderGeometry(1.55, 1.75, 0.18, 32);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.75,
      roughness: 0.28,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.1;
    scene.add(pedestal);

    const ringGeo = new THREE.RingGeometry(1.58, 1.66, 40);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.01;
    scene.add(ring);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (!draggingRef.current) {
        targetRotRef.current += dt * 0.45;
      }
      currentRotRef.current = THREE.MathUtils.damp(currentRotRef.current, targetRotRef.current, 10, dt);

      pedestal.rotation.y = currentRotRef.current;

      if (rigRef.current) {
        rigRef.current.group.rotation.y = currentRotRef.current;
        CharacterRenderer.updateAnimation(rigRef.current, 'idle', dt, elapsed, false, camera.position);
        // Add subtle 3D parallax angle while keeping character portrait clearly readable
        rigRef.current.visualPivot.rotation.y += Math.sin(currentRotRef.current) * 0.24;
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    const handleResize = () => {
      if (!mountRef.current) return;
      const w = mountRef.current.clientWidth;
      const h = mountRef.current.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);

    const disposeRig = (rig: CharacterRig | null) => {
      if (!rig) return;
      rig.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
        }
      });
      rig.spriteMaterial.dispose();
    };

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      disposeRig(rigRef.current);
      envTex.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      renderer.dispose();
      mount.innerHTML = '';
      sceneRef.current = null;
      rigRef.current = null;
    };
  }, []);

  // Swap 3D character + weapon smoothly whenever selection changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (rigRef.current) {
      scene.remove(rigRef.current.group);
      rigRef.current.group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
        }
      });
      rigRef.current.spriteMaterial.dispose();
    }

    const rig = CharacterRenderer.createCharacterRig(characterId, false, false);
    const weapon = buildWeaponModel(weaponId);
    rig.weaponMount.add(weapon.group);
    rig.group.rotation.y = currentRotRef.current;
    scene.add(rig.group);
    rigRef.current = rig;
  }, [characterId, weaponId]);

  const handlePointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    lastXRef.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    targetRotRef.current += dx * 0.012;
  };

  const handlePointerUp = () => {
    draggingRef.current = false;
  };

  return (
    <div
      ref={mountRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`relative w-full h-full cursor-grab active:cursor-grabbing touch-none ${className}`}
      title="Drag to rotate character 360°"
    />
  );
};
