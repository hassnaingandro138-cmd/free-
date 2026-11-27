/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import * as THREE from 'three';
import {
  CHARACTER_REGISTRY,
  CharacterCutoutMode,
  CharacterDefinition,
  getCharacterDefinition,
} from '../assets/CharacterRegistry';

interface CachedCharacterAsset {
  texture: THREE.Texture;
  aspectRatio: number;
  ready: boolean;
  listeners: Array<(tex: THREE.Texture, aspectRatio: number) => void>;
}

const assetCache = new Map<string, CachedCharacterAsset>();

/**
 * Finds the tightest opaque bounding box so character feet sit flush at y = 0.
 */
function cropTransparentBottom(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number
): { canvas: HTMLCanvasElement; aspect: number } {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const alpha = data[(y * w + x) * 4 + 3];
      if (alpha > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX <= minX || maxY <= minY) {
    return { canvas: ctx.canvas, aspect: w / h };
  }

  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  const octx = out.getContext('2d');
  if (octx) {
    octx.drawImage(ctx.canvas, minX, minY, cw, ch, 0, 0, cw, ch);
  }
  return { canvas: out, aspect: cw / ch };
}

/**
 * Flood-fills pure black outer background from the image border without removing
 * black clothing/bandana details enclosed inside the character silhouette.
 */
function applyBlackFloodCutout(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBg = (idx: number) => {
    const p = idx * 4;
    return data[p] < 26 && data[p + 1] < 26 && data[p + 2] < 26;
  };

  const pushIfBg = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBg(idx)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    pushIfBg(x + 1, y);
    pushIfBg(x - 1, y);
    pushIfBg(x, y + 1);
    pushIfBg(x, y - 1);
  }

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (visited[idx]) continue;
      const p = idx * 4;
      const luma = (data[p] + data[p + 1] + data[p + 2]) / 3;
      if (
        luma < 45 &&
        (visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w])
      ) {
        data[p + 3] = Math.round(data[p + 3] * 0.45);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

/**
 * Flood-fills indigo/violet studio backdrop from cropped lineup edges using
 * border color matching while preserving warm flames, yellow gear, and neon details.
 */
function applySoftContourCutout(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  mode: CharacterCutoutMode
) {
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  // Compute outer backdrop hue affinity (indigo/blue studio sky/floor)
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  const isBackdropPixel = (idx: number, x: number, y: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const nx = x / w;
    const ny = y / h;

    // Never eat the core head/torso center
    if (nx > 0.3 && nx < 0.7 && ny > 0.14 && ny < 0.88) return false;

    // Preserve bright fire (high red/yellow)
    if (mode === 'edge-feather' && r > 145 && r > b + 35) return false;
    // Preserve bright neon yellow straps/shoes
    if (r > 165 && g > 155 && b < 110) return false;

    // Studio backdrop is cool dark/slate blue-purple
    const isCoolBackdrop = b >= r - 6 && r < 145 && g < 155;
    const isDarkFloor = r < 72 && g < 78 && b < 105;
    return isCoolBackdrop || isDarkFloor;
  };

  const pushIfBackdrop = (x: number, y: number) => {
    if (x < 0 || x >= w || y < 0 || y >= h) return;
    const idx = y * w + x;
    if (visited[idx]) return;
    if (isBackdropPixel(idx, x, y)) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBackdrop(x, 0);
    pushIfBackdrop(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBackdrop(0, y);
    pushIfBackdrop(w - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    pushIfBackdrop(x + 1, y);
    pushIfBackdrop(x - 1, y);
    pushIfBackdrop(x, y + 1);
    pushIfBackdrop(x, y - 1);
  }

  // Smooth contour feather along perimeter
  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * 4;
      if (data[p + 3] === 0) continue;

      const nx = x / w;
      const dx = (nx - 0.5) / 0.44;
      const dy = (ny - 0.5) / 0.48;
      const ellipDist = Math.sqrt(dx * dx + dy * dy);
      if (ellipDist > 0.82) {
        const edgeFade = Math.max(0, Math.min(1, (1.05 - ellipDist) / 0.23));
        data[p + 3] = Math.round(data[p + 3] * edgeFade);
      }

      if (
        x > 0 &&
        x < w - 1 &&
        y > 0 &&
        y < h - 1 &&
        (visited[idx - 1] || visited[idx + 1] || visited[idx - w] || visited[idx + w])
      ) {
        data[p + 3] = Math.round(data[p + 3] * 0.65);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
}

export class CharacterLoader {
  static resolve(characterId: string): CharacterDefinition {
    return getCharacterDefinition(characterId);
  }

  static listPlayable(): CharacterDefinition[] {
    return CHARACTER_REGISTRY;
  }

  static loadCharacterTexture(
    characterId: string,
    onReady?: (texture: THREE.Texture, aspectRatio: number) => void
  ): { texture: THREE.Texture; aspectRatio: number } {
    const def = getCharacterDefinition(characterId);
    const cached = assetCache.get(def.id);

    if (cached) {
      if (cached.ready && onReady) {
        onReady(cached.texture, cached.aspectRatio);
      } else if (onReady) {
        cached.listeners.push(onReady);
      }
      return { texture: cached.texture, aspectRatio: cached.aspectRatio };
    }

    const placeholderCanvas = document.createElement('canvas');
    placeholderCanvas.width = 4;
    placeholderCanvas.height = 4;
    const tex = new THREE.CanvasTexture(placeholderCanvas);
    tex.colorSpace = THREE.SRGBColorSpace;

    const entry: CachedCharacterAsset = {
      texture: tex,
      aspectRatio: def.aspectRatio,
      ready: false,
      listeners: onReady ? [onReady] : [],
    };
    assetCache.set(def.id, entry);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const iw = img.naturalWidth || 256;
      const ih = img.naturalHeight || 400;

      const work = document.createElement('canvas');
      if (def.spriteCrop) {
        const sx = Math.round(def.spriteCrop.sx * iw);
        const sy = Math.round(def.spriteCrop.sy * ih);
        const sw = Math.round(def.spriteCrop.sw * iw);
        const sh = Math.round(def.spriteCrop.sh * ih);
        work.width = sw;
        work.height = sh;
        const ctx = work.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        applySoftContourCutout(ctx, sw, sh, def.cutoutMode);
        const trimmed = cropTransparentBottom(ctx, sw, sh);
        tex.image = trimmed.canvas;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        entry.aspectRatio = trimmed.aspect;
      } else {
        work.width = iw;
        work.height = ih;
        const ctx = work.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, iw, ih);

        if (def.cutoutMode === 'black-flood') {
          applyBlackFloodCutout(ctx, iw, ih);
        } else if (
          def.cutoutMode === 'edge-feather' ||
          def.cutoutMode === 'silhouette-vignette'
        ) {
          applySoftContourCutout(ctx, iw, ih, def.cutoutMode);
        }

        const trimmed = cropTransparentBottom(ctx, iw, ih);
        tex.image = trimmed.canvas;
        tex.anisotropy = 4;
        tex.needsUpdate = true;
        entry.aspectRatio = trimmed.aspect;
      }

      entry.ready = true;
      entry.listeners.forEach((cb) => cb(tex, entry.aspectRatio));
      entry.listeners = [];
    };
    img.src = def.spriteCrop ? def.spriteCrop.src : def.textureAsset;

    return { texture: tex, aspectRatio: def.aspectRatio };
  }

  static preloadAllTextures() {
    CHARACTER_REGISTRY.forEach((char) => {
      this.loadCharacterTexture(char.id);
    });
  }
}
