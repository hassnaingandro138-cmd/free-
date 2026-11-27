export type GameScreen =
  | 'menu'
  | 'character-select'
  | 'weapon-collection'
  | 'inventory'
  | 'missions'
  | 'settings'
  | 'statistics'
  | 'multiplayer-lobby'
  | 'training'
  | 'match'
  | 'result';

export type GameMode = 'solo-bots' | 'duo' | 'squad' | 'multiplayer' | 'training';

export type BotDifficulty = 'easy' | 'normal' | 'hard';

export type WeaponCategory = 'assault' | 'sniper' | 'smg' | 'shotgun' | 'pistol' | 'melee';

export type LootRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';

export interface WeaponDef {
  id: string;
  name: string;
  category: WeaponCategory;
  damage: number;
  fireRate: number; // rounds per second
  reloadTime: number; // seconds
  magSize: number;
  reserveAmmo: number;
  recoil: number;
  spread?: number;
  range: number;
  color: string;
  image?: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  title: string;
  description: string;
  avatarColor: string;
  armorBonus: number;
  speedBonus: number;
  unlocked: boolean;
  image?: string;
}

export interface LootItem {
  id: string;
  type: 'weapon' | 'ammo' | 'armor' | 'medkit' | 'bandage' | 'crate';
  rarity: LootRarity;
  subType?: string;
  weaponData?: WeaponDef;
  amount: number;
  position: [number, number, number];
  pickedUp: boolean;
}

export interface BackpackState {
  medkits: number;
  bandages: number;
  armorPlates: number;
  ammoReserveBonus: number;
  maxCapacity: number;
}

export interface BotState {
  id: string;
  name: string;
  characterId: string;
  x: number;
  z: number;
  y: number;
  rotation: number;
  health: number;
  maxHealth: number;
  armor: number;
  isAlive: boolean;
  targetX: number;
  targetZ: number;
  state: 'patrol' | 'chase' | 'attack' | 'loot' | 'zone';
  lastShotTime: number;
  strafeDir: number;
}

export interface GameSettings {
  graphicsQuality: 'very-low' | 'low' | 'medium' | 'high' | 'ultra';
  shadowsEnabled: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  sensitivity: number;
  fov: number;
  showFPS: boolean;
  crosshairColor: string;
  mobileControls: boolean;
}

export interface PlayerStats {
  matchesPlayed: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
  totalSurvivalTime: number; // seconds
  level: number;
  xp: number;
}

export interface DailyRewardState {
  streakDay: number; // 1..7
  lastClaimDate: string; // YYYY-MM-DD
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  rewardXP: number;
  target: number;
  progress: number;
  completed: boolean;
}
