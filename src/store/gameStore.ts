import { create } from 'zustand';
import {
  GameScreen,
  GameMode,
  BotDifficulty,
  GameSettings,
  PlayerStats,
  MissionItem,
  WeaponDef,
  DailyRewardState,
} from '../types/game';
import { WEAPON_REGISTRY, RealisticWeaponDef } from '../game/assets/WeaponRegistry';
import { CHARACTER_REGISTRY, CharacterDefinition } from '../game/assets/CharacterRegistry';
import {
  defaultSettings,
  loadSettings,
  saveSettings,
  loadStats,
  saveStats,
  loadMissions,
  saveMissions,
  loadUnlockedCharacters,
  saveUnlockedCharacters,
  loadSelectedCharacter,
  saveSelectedCharacter,
  loadEquippedWeapon,
  saveEquippedWeapon,
  loadCoins,
  saveCoins,
  loadDailyRewardState,
  saveDailyRewardState,
  loadBotDifficulty,
  saveBotDifficulty,
} from '../utils/storage';
import { sound } from '../utils/audio';

export const WEAPONS_DATABASE: RealisticWeaponDef[] = WEAPON_REGISTRY;
export const CHARACTERS_DATABASE: CharacterDefinition[] = CHARACTER_REGISTRY;

export const DAILY_REWARD_SCHEDULE = [
  { day: 1, coins: 250, xp: 100, label: 'Starter Drop' },
  { day: 2, coins: 400, xp: 150, label: 'Ammo Cache' },
  { day: 3, coins: 550, xp: 220, label: 'Tactical Crate' },
  { day: 4, coins: 750, xp: 300, label: 'Armor Reserve' },
  { day: 5, coins: 1000, xp: 400, label: 'Elite Supply' },
  { day: 6, coins: 1350, xp: 550, label: 'Cyber Vault' },
  { day: 7, coins: 2500, xp: 1000, label: 'Legend Jackpot' },
];

// Automatic hardware detection for Intel i5 7th Gen & integrated laptops
const detectOptimalGraphics = (): 'very-low' | 'low' | 'medium' | 'high' => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return 'low';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
    const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
    const cores = navigator.hardwareConcurrency || 4;

    if (
      /Intel|HD Graphics|UHD Graphics|Adreno|Mali|SwiftShader|llvmpipe/i.test(renderer) ||
      memory <= 8 ||
      cores <= 4
    ) {
      return 'low';
    }
    return 'medium';
  } catch {
    return 'low';
  }
};

const defaultSettingsWithAuto: GameSettings = {
  ...defaultSettings,
  graphicsQuality: detectOptimalGraphics(),
};

const initialUnlocked = loadUnlockedCharacters();
const initialSelectedRaw = loadSelectedCharacter();
const initialSelected = CHARACTER_REGISTRY.some(
  (c) => c.id === initialSelectedRaw && (c.unlocked || initialUnlocked.includes(c.id))
)
  ? initialSelectedRaw
  : 'street_warrior';

const initialWeaponRaw = loadEquippedWeapon();
const initialWeapon = WEAPON_REGISTRY.find((w) => w.id === initialWeaponRaw) || WEAPON_REGISTRY[0];
const initialSecondary = WEAPON_REGISTRY.find((w) => w.id === 'barrett_50') || WEAPON_REGISTRY[5];

export interface MatchResultSummary {
  won: boolean;
  kills: number;
  time: number;
  placement: number;
  xpEarned: number;
  coinsEarned: number;
}

interface GameStoreState {
  currentScreen: GameScreen;
  gameMode: GameMode;
  botDifficulty: BotDifficulty;
  selectedCharacterId: string;
  equippedWeaponId: string;
  loadoutWeapons: WeaponDef[];
  settings: GameSettings;
  stats: PlayerStats;
  coins: number;
  dailyReward: DailyRewardState;
  missions: MissionItem[];
  unlockedCharacters: string[];

  roomCode: string;
  isHost: boolean;
  roomPlayers: { id: string; name: string; ready: boolean }[];
  matchResult: MatchResultSummary | null;
  matchRunId: number;

  setScreen: (screen: GameScreen) => void;
  setGameMode: (mode: GameMode) => void;
  setBotDifficulty: (difficulty: BotDifficulty) => void;
  setSelectedCharacter: (id: string) => void;
  setEquippedWeapon: (id: string) => void;
  setSecondaryWeapon: (id: string) => void;
  updateSettings: (newSettings: Partial<GameSettings>) => void;
  resetSettings: () => void;
  updateStats: (killsDelta: number, won: boolean, survivalSeconds: number) => number;
  addCoins: (delta: number) => void;
  claimDailyReward: () => { claimed: boolean; coins: number; xp: number };
  completeMission: (missionId: string) => void;
  unlockCharacter: (id: string) => void;
  setRoomCode: (code: string) => void;
  setRoomPlayers: (players: { id: string; name: string; ready: boolean }[]) => void;
  setMatchResult: (result: MatchResultSummary | null) => void;
}

const getTodayISO = () => new Date().toISOString().slice(0, 10);

export const useGameStore = create<GameStoreState>((set, get) => ({
  currentScreen: 'menu',
  gameMode: 'solo-bots',
  botDifficulty: loadBotDifficulty(),
  selectedCharacterId: initialSelected,
  equippedWeaponId: initialWeapon.id,
  loadoutWeapons: [initialWeapon, initialSecondary],
  settings: { ...defaultSettingsWithAuto, ...loadSettings() },
  stats: loadStats(),
  coins: loadCoins(),
  dailyReward: loadDailyRewardState(),
  missions: loadMissions(),
  unlockedCharacters: initialUnlocked,

  roomCode: '',
  isHost: false,
  roomPlayers: [
    { id: 'p1', name: 'Player One (You)', ready: true },
    { id: 'p2', name: 'SurvivalBot_Alpha', ready: true },
    { id: 'p3', name: 'ViperX', ready: false },
  ],
  matchResult: null,
  matchRunId: 0,

  setScreen: (screen) => {
    sound.playClick();
    if (screen === 'match' || screen === 'training') {
      sound.stopLobbyMusic();
      set((state) => ({ currentScreen: screen, matchResult: null, matchRunId: state.matchRunId + 1 }));
    } else {
      set({ currentScreen: screen });
    }
  },

  setGameMode: (mode) => {
    sound.playClick();
    set({ gameMode: mode });
  },

  setBotDifficulty: (difficulty) => {
    sound.playClick();
    saveBotDifficulty(difficulty);
    set({ botDifficulty: difficulty });
  },

  setSelectedCharacter: (id) => {
    sound.playClick();
    const charDef = CHARACTER_REGISTRY.find((c) => c.id === id);
    const unlocked = get().unlockedCharacters;
    if (!charDef || (!charDef.unlocked && !unlocked.includes(id))) return;
    saveSelectedCharacter(id);
    set({ selectedCharacterId: id });
  },

  setEquippedWeapon: (id) => {
    sound.playClick();
    const weapon = WEAPON_REGISTRY.find((w) => w.id === id);
    if (weapon) {
      saveEquippedWeapon(id);
      set({
        equippedWeaponId: id,
        loadoutWeapons: [weapon, get().loadoutWeapons[1]],
      });
    }
  },

  setSecondaryWeapon: (id) => {
    sound.playClick();
    const weapon = WEAPON_REGISTRY.find((w) => w.id === id);
    if (weapon) {
      set({
        loadoutWeapons: [get().loadoutWeapons[0], weapon],
      });
    }
  },

  updateSettings: (newSettings) => {
    const updated = { ...get().settings, ...newSettings };
    saveSettings(updated);
    sound.setVolumes(updated.masterVolume, updated.sfxVolume, updated.musicVolume);
    set({ settings: updated });
  },

  resetSettings: () => {
    sound.playClick();
    const reset = { ...defaultSettingsWithAuto };
    saveSettings(reset);
    sound.setVolumes(reset.masterVolume, reset.sfxVolume, reset.musicVolume);
    set({ settings: reset });
  },

  updateStats: (killsDelta, won, survivalSeconds) => {
    const stats = get().stats;
    const newXP = stats.xp + (won ? 1500 : 400) + killsDelta * 150;
    const newLevel = Math.floor(newXP / 1000) + 1;
    const coinsEarned = (won ? 800 : 180) + killsDelta * 75 + Math.floor(survivalSeconds * 0.5);
    const updatedCoins = get().coins + coinsEarned;

    const updated: PlayerStats = {
      matchesPlayed: stats.matchesPlayed + 1,
      wins: stats.wins + (won ? 1 : 0),
      kills: stats.kills + killsDelta,
      deaths: stats.deaths + (won ? 0 : 1),
      headshots: stats.headshots + Math.floor(killsDelta * 0.4),
      totalSurvivalTime: stats.totalSurvivalTime + survivalSeconds,
      level: newLevel,
      xp: newXP,
    };

    // Update mission progress automatically
    const updatedMissions = get().missions.map((m) => {
      let nextProgress = m.progress;
      if (m.id === 'm1') nextProgress = Math.min(m.target, m.progress + killsDelta);
      if (m.id === 'm2') nextProgress = Math.max(m.progress, Math.min(m.target, survivalSeconds));
      if (m.id === 'm3') nextProgress = Math.min(m.target, m.progress + Math.floor(killsDelta * 0.4));
      if (m.id === 'm4' && won) nextProgress = m.target;
      return {
        ...m,
        progress: nextProgress,
        completed: m.completed || nextProgress >= m.target,
      };
    });

    saveStats(updated);
    saveCoins(updatedCoins);
    saveMissions(updatedMissions);
    set({ stats: updated, coins: updatedCoins, missions: updatedMissions });
    return coinsEarned;
  },

  addCoins: (delta) => {
    const next = Math.max(0, get().coins + delta);
    saveCoins(next);
    set({ coins: next });
  },

  claimDailyReward: () => {
    const today = getTodayISO();
    const dr = get().dailyReward;
    if (dr.lastClaimDate === today) {
      return { claimed: false, coins: 0, xp: 0 };
    }
    const reward = DAILY_REWARD_SCHEDULE[(dr.streakDay - 1) % DAILY_REWARD_SCHEDULE.length];
    const nextStreak = (dr.streakDay % 7) + 1;
    const nextDaily: DailyRewardState = { streakDay: nextStreak, lastClaimDate: today };

    const stats = get().stats;
    const nextXP = stats.xp + reward.xp;
    const nextStats: PlayerStats = {
      ...stats,
      xp: nextXP,
      level: Math.floor(nextXP / 1000) + 1,
    };
    const nextCoins = get().coins + reward.coins;

    saveDailyRewardState(nextDaily);
    saveStats(nextStats);
    saveCoins(nextCoins);
    sound.playHeal();

    set({ dailyReward: nextDaily, stats: nextStats, coins: nextCoins });
    return { claimed: true, coins: reward.coins, xp: reward.xp };
  },

  completeMission: (missionId) => {
    const missions = get().missions.map((m) =>
      m.id === missionId ? { ...m, completed: true, progress: m.target } : m
    );
    saveMissions(missions);
    set({ missions });
  },

  unlockCharacter: (id) => {
    const unlocked = Array.from(new Set([...get().unlockedCharacters, id]));
    saveUnlockedCharacters(unlocked);
    saveSelectedCharacter(id);
    set({ unlockedCharacters: unlocked, selectedCharacterId: id });
  },

  setRoomCode: (code) => set({ roomCode: code, isHost: true }),

  setRoomPlayers: (players) => set({ roomPlayers: players }),

  setMatchResult: (result) => set({ matchResult: result }),
}));
