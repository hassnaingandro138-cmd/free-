/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CharacterRarity = 'RARE' | 'EPIC' | 'LEGENDARY' | 'MYTHIC' | 'CYBER';

export type CharacterCutoutMode =
  | 'alpha'
  | 'black-flood'
  | 'edge-feather'
  | 'silhouette-vignette';

export interface SpriteCropRegion {
  src: string;
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface CharacterAnimationConfig {
  idleSpeed: number;
  walkSpeed: number;
  runSpeed: number;
  jumpHeight: number;
  bobAmplitude: number;
}

export interface CharacterPassiveAbility {
  name: string;
  shortBadge: string;
  description: string;
  speedMultiplier: number;
  armorBonus: number;
  reloadMultiplier: number; // < 1 means faster reload
  lootRadiusMultiplier: number;
  staminaMultiplier: number;
}

export interface CharacterDefinition {
  id: string;
  order: number;
  name: string;
  rarity: CharacterRarity;
  title: string;
  description: string;
  referenceImage: string;
  textureAsset: string;
  previewAsset: string;
  spriteCrop?: SpriteCropRegion;
  cutoutMode: CharacterCutoutMode;
  aspectRatio: number;
  avatarColor: string;
  accentHex: string;
  scale: number;
  height: number;
  rotationOffset: number;
  positionOffset: [number, number, number];
  renderType: '2.5d-sprite';
  animationConfig: CharacterAnimationConfig;
  passive: CharacterPassiveAbility;
  statsDisplay: {
    speed: number;
    armor: number;
    agility: number;
    utility: number;
  };
  unlocked: boolean;
}

export const CHARACTER_LINEUP_ARTWORK = '/assets/aistudio/image_6d222b85.png';
export const CHARACTER_LINEUP_CLEAN = '/assets/aistudio/image_800c1b2e.png';

export const CHARACTER_REGISTRY: CharacterDefinition[] = [
  {
    id: 'street_warrior',
    order: 1,
    name: 'STREET WARRIOR',
    rarity: 'EPIC',
    title: 'Urban Striker',
    description:
      'Stylish male fighter wearing a black, white, and red striped jacket, white undershirt, gold lightning medallion, and tattooed forearm.',
    referenceImage: '/assets/aistudio/image_1c4cf0e3.png',
    textureAsset: '/assets/aistudio/image_1c4cf0e3.png',
    previewAsset: '/assets/aistudio/image_1c4cf0e3.png',
    cutoutMode: 'alpha',
    aspectRatio: 220 / 394,
    avatarColor: '#be123c',
    accentHex: '#ef4444',
    scale: 1.0,
    height: 4.5,
    rotationOffset: 0,
    positionOffset: [0, 0, 0],
    renderType: '2.5d-sprite',
    animationConfig: {
      idleSpeed: 2.0,
      walkSpeed: 9.0,
      runSpeed: 14.5,
      jumpHeight: 16.0,
      bobAmplitude: 0.11,
    },
    passive: {
      name: 'Street Footwork',
      shortBadge: '+5% Movement Speed',
      description: '+5% base movement speed across all terrain.',
      speedMultiplier: 1.05,
      armorBonus: 10,
      reloadMultiplier: 1.0,
      lootRadiusMultiplier: 1.0,
      staminaMultiplier: 1.0,
    },
    statsDisplay: {
      speed: 92,
      armor: 70,
      agility: 88,
      utility: 76,
    },
    unlocked: true,
  },
  {
    id: 'shadow_fighter',
    order: 2,
    name: 'SHADOW FIGHTER',
    rarity: 'LEGENDARY',
    title: 'Bionic Vanguard',
    description:
      'Muscular dark-themed fighter with glowing red eye, reinforced black-and-red bionic arm and chest armor, and tactical black trousers.',
    referenceImage: '/assets/aistudio/image_c9948497.png',
    textureAsset: '/assets/aistudio/image_c9948497.png',
    previewAsset: '/assets/aistudio/image_c9948497.png',
    cutoutMode: 'alpha',
    aspectRatio: 220 / 394,
    avatarColor: '#991b1b',
    accentHex: '#ef4444',
    scale: 1.04,
    height: 4.6,
    rotationOffset: 0,
    positionOffset: [0, 0, 0],
    renderType: '2.5d-sprite',
    animationConfig: {
      idleSpeed: 1.7,
      walkSpeed: 8.5,
      runSpeed: 13.5,
      jumpHeight: 15.5,
      bobAmplitude: 0.09,
    },
    passive: {
      name: 'Bionic Plating',
      shortBadge: '+10% Armor',
      description: '+10% bonus starting tactical armor at deployment.',
      speedMultiplier: 1.0,
      armorBonus: 15,
      reloadMultiplier: 1.0,
      lootRadiusMultiplier: 1.0,
      staminaMultiplier: 1.0,
    },
    statsDisplay: {
      speed: 78,
      armor: 96,
      agility: 75,
      utility: 82,
    },
    unlocked: true,
  },
  {
    id: 'flame_legend',
    order: 3,
    name: 'FLAME LEGEND',
    rarity: 'MYTHIC',
    title: 'Pyre Outlaw',
    description:
      'Shirtless fighter wearing a cowboy hat, crimson beads, dark combat shorts, and blazing orange thermal fire aura.',
    referenceImage: '/assets/aistudio/image_3e8747e4.png',
    textureAsset: '/assets/aistudio/image_800c1b2e.png',
    previewAsset: '/assets/aistudio/image_800c1b2e.png',
    spriteCrop: {
      src: '/assets/aistudio/image_800c1b2e.png',
      sx: 0.40,
      sy: 0.095,
      sw: 0.205,
      sh: 0.675,
    },
    cutoutMode: 'edge-feather',
    aspectRatio: 0.48,
    avatarColor: '#ea580c',
    accentHex: '#f97316',
    scale: 1.02,
    height: 4.75,
    rotationOffset: 0,
    positionOffset: [0, 0, 0],
    renderType: '2.5d-sprite',
    animationConfig: {
      idleSpeed: 2.1,
      walkSpeed: 9.0,
      runSpeed: 14.0,
      jumpHeight: 16.0,
      bobAmplitude: 0.11,
    },
    passive: {
      name: 'Blazing Hands',
      shortBadge: '+10% Reload Speed',
      description: '+10% faster weapon reload speed under fire.',
      speedMultiplier: 1.02,
      armorBonus: 10,
      reloadMultiplier: 0.9,
      lootRadiusMultiplier: 1.0,
      staminaMultiplier: 1.0,
    },
    statsDisplay: {
      speed: 84,
      armor: 80,
      agility: 85,
      utility: 92,
    },
    unlocked: true,
  },
  {
    id: 'urban_elite',
    order: 4,
    name: 'URBAN ELITE',
    rarity: 'RARE',
    title: 'Neon Scavenger',
    description:
      'Tactical street operative with spiky blue hair, pink shirt, black-and-gold bandana face mask, heavy gold chain, black pants, and yellow sneakers.',
    referenceImage: '/assets/aistudio/image_b751ceec.png',
    textureAsset: '/assets/aistudio/image_b751ceec.png',
    previewAsset: '/assets/aistudio/image_b751ceec.png',
    cutoutMode: 'black-flood',
    aspectRatio: 415 / 737,
    avatarColor: '#ec4899',
    accentHex: '#38bdf8',
    scale: 1.0,
    height: 4.65,
    rotationOffset: 0,
    positionOffset: [0, 0, 0],
    renderType: '2.5d-sprite',
    animationConfig: {
      idleSpeed: 2.2,
      walkSpeed: 9.2,
      runSpeed: 14.2,
      jumpHeight: 16.5,
      bobAmplitude: 0.11,
    },
    passive: {
      name: 'Quick Scavenger',
      shortBadge: '+5% Loot Pickup',
      description: 'Expanded loot pickup range & rapid supply collection.',
      speedMultiplier: 1.03,
      armorBonus: 10,
      reloadMultiplier: 0.95,
      lootRadiusMultiplier: 1.25,
      staminaMultiplier: 1.05,
    },
    statsDisplay: {
      speed: 86,
      armor: 72,
      agility: 89,
      utility: 95,
    },
    unlocked: true,
  },
  {
    id: 'cyber_rabbit',
    order: 5,
    name: 'CYBER RABBIT',
    rarity: 'CYBER',
    title: 'Chrono Runner',
    description:
      'Futuristic night-ops assassin featuring a dark cyber rabbit mask with glowing blue eyes, neon green chest icon, yellow sling bag, and yellow tactical straps.',
    referenceImage: '/assets/aistudio/image_77dc295a.png',
    textureAsset: '/assets/aistudio/image_800c1b2e.png',
    previewAsset: '/assets/aistudio/image_800c1b2e.png',
    spriteCrop: {
      src: '/assets/aistudio/image_800c1b2e.png',
      sx: 0.785,
      sy: 0.095,
      sw: 0.19,
      sh: 0.675,
    },
    cutoutMode: 'silhouette-vignette',
    aspectRatio: 0.45,
    avatarColor: '#0284c7',
    accentHex: '#facc15',
    scale: 1.0,
    height: 4.85,
    rotationOffset: 0,
    positionOffset: [0, 0, 0],
    renderType: '2.5d-sprite',
    animationConfig: {
      idleSpeed: 2.4,
      walkSpeed: 9.5,
      runSpeed: 15.2,
      jumpHeight: 17.0,
      bobAmplitude: 0.12,
    },
    passive: {
      name: 'Overdrive Core',
      shortBadge: '+10% Sprint Stamina',
      description: '+10% max sprint stamina and faster stamina recovery.',
      speedMultiplier: 1.04,
      armorBonus: 10,
      reloadMultiplier: 0.95,
      lootRadiusMultiplier: 1.0,
      staminaMultiplier: 1.15,
    },
    statsDisplay: {
      speed: 90,
      armor: 76,
      agility: 97,
      utility: 86,
    },
    unlocked: true,
  },
];

export function getCharacterDefinition(id: string): CharacterDefinition {
  return (
    CHARACTER_REGISTRY.find((c) => c.id === id) ||
    CHARACTER_REGISTRY[0]
  );
}
