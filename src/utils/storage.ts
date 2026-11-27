import { GameSettings, PlayerStats, MissionItem, DailyRewardState, BotDifficulty } from '../types/game';

const SETTINGS_KEY = 'survival_x_settings_v1';
const STATS_KEY = 'survival_x_stats_v1';
const MISSIONS_KEY = 'survival_x_missions_v1';
const UNLOCKED_CHARS_KEY = 'survival_x_unlocked_chars_v2';
const SELECTED_CHAR_KEY = 'survival_x_selected_char_v2';
const EQUIPPED_WEAPON_KEY = 'survival_x_equipped_weapon_v2';
const COINS_KEY = 'survival_x_coins_v1';
const DAILY_REWARD_KEY = 'survival_x_daily_reward_v1';
const BOT_DIFFICULTY_KEY = 'survival_x_bot_difficulty_v1';

export const DEFAULT_UNLOCKED_CHARACTER_IDS = [
  'street_warrior',
  'shadow_fighter',
  'flame_legend',
  'urban_elite',
  'cyber_rabbit',
];

export const defaultSettings: GameSettings = {
  graphicsQuality: 'low',
  shadowsEnabled: false,
  masterVolume: 0.8,
  musicVolume: 0.45,
  sfxVolume: 0.8,
  sensitivity: 1.5,
  fov: 75,
  showFPS: false,
  crosshairColor: '#00ffcc',
  mobileControls: false,
};

export const defaultStats: PlayerStats = {
  matchesPlayed: 12,
  wins: 3,
  kills: 48,
  deaths: 9,
  headshots: 14,
  totalSurvivalTime: 5400,
  level: 8,
  xp: 3450,
};

export const defaultMissions: MissionItem[] = [
  { id: 'm1', title: 'First Blood', description: 'Eliminate 3 opponents in any mode', rewardXP: 500, target: 3, progress: 3, completed: true },
  { id: 'm2', title: 'Survivor Pro', description: 'Survive for more than 5 minutes in a single match', rewardXP: 800, target: 300, progress: 300, completed: true },
  { id: 'm3', title: 'Sharpshooter', description: 'Land 5 headshots across matches', rewardXP: 1000, target: 5, progress: 2, completed: false },
  { id: 'm4', title: 'Battle Royale Champion', description: 'Win a Battle Royale match against bots or players', rewardXP: 2000, target: 1, progress: 0, completed: false },
];

export const loadSettings = (): GameSettings => {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    return data ? { ...defaultSettings, ...JSON.parse(data) } : defaultSettings;
  } catch {
    return defaultSettings;
  }
};

export const saveSettings = (settings: GameSettings) => {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {}
};

export const loadStats = (): PlayerStats => {
  try {
    const data = localStorage.getItem(STATS_KEY);
    return data ? { ...defaultStats, ...JSON.parse(data) } : defaultStats;
  } catch {
    return defaultStats;
  }
};

export const saveStats = (stats: PlayerStats) => {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {}
};

export const loadMissions = (): MissionItem[] => {
  try {
    const data = localStorage.getItem(MISSIONS_KEY);
    return data ? JSON.parse(data) : defaultMissions;
  } catch {
    return defaultMissions;
  }
};

export const saveMissions = (missions: MissionItem[]) => {
  try {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(missions));
  } catch {}
};

export const loadUnlockedCharacters = (): string[] => {
  try {
    const data = localStorage.getItem(UNLOCKED_CHARS_KEY);
    if (!data) return DEFAULT_UNLOCKED_CHARACTER_IDS;
    const parsed = JSON.parse(data);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_UNLOCKED_CHARACTER_IDS;
  } catch {
    return DEFAULT_UNLOCKED_CHARACTER_IDS;
  }
};

export const saveUnlockedCharacters = (chars: string[]) => {
  try {
    localStorage.setItem(UNLOCKED_CHARS_KEY, JSON.stringify(chars));
  } catch {}
};

export const loadSelectedCharacter = (): string => {
  try {
    return localStorage.getItem(SELECTED_CHAR_KEY) || 'street_warrior';
  } catch {
    return 'street_warrior';
  }
};

export const saveSelectedCharacter = (charId: string) => {
  try {
    localStorage.setItem(SELECTED_CHAR_KEY, charId);
  } catch {}
};

export const loadEquippedWeapon = (): string => {
  try {
    return localStorage.getItem(EQUIPPED_WEAPON_KEY) || 'gold_ar';
  } catch {
    return 'gold_ar';
  }
};

export const saveEquippedWeapon = (weaponId: string) => {
  try {
    localStorage.setItem(EQUIPPED_WEAPON_KEY, weaponId);
  } catch {}
};

export const loadCoins = (): number => {
  try {
    const raw = localStorage.getItem(COINS_KEY);
    return raw ? Math.max(0, parseInt(raw, 10) || 0) : 1250;
  } catch {
    return 1250;
  }
};

export const saveCoins = (coins: number) => {
  try {
    localStorage.setItem(COINS_KEY, String(Math.max(0, Math.round(coins))));
  } catch {}
};

export const loadDailyRewardState = (): DailyRewardState => {
  try {
    const raw = localStorage.getItem(DAILY_REWARD_KEY);
    return raw ? JSON.parse(raw) : { streakDay: 1, lastClaimDate: '' };
  } catch {
    return { streakDay: 1, lastClaimDate: '' };
  }
};

export const saveDailyRewardState = (state: DailyRewardState) => {
  try {
    localStorage.setItem(DAILY_REWARD_KEY, JSON.stringify(state));
  } catch {}
};

export const loadBotDifficulty = (): BotDifficulty => {
  try {
    const raw = localStorage.getItem(BOT_DIFFICULTY_KEY);
    if (raw === 'easy' || raw === 'normal' || raw === 'hard') return raw;
    return 'normal';
  } catch {
    return 'normal';
  }
};

export const saveBotDifficulty = (diff: BotDifficulty) => {
  try {
    localStorage.setItem(BOT_DIFFICULTY_KEY, diff);
  } catch {}
};
