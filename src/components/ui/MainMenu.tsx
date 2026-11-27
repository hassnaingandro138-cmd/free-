import React, { useEffect, useRef, useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { CHARACTER_REGISTRY } from '../../game/assets/CharacterRegistry';
import { WEAPON_REGISTRY } from '../../game/assets/WeaponRegistry';
import { CharacterPreview } from '../character/CharacterPreview';
import { DailyRewardsModal } from './DailyRewardsModal';
import {
  Play,
  Users,
  Target,
  Shield,
  Crosshair,
  Award,
  BarChart2,
  Settings as SettingsIcon,
  Volume2,
  VolumeX,
  RotateCw,
  Sparkles,
  Check,
  Coins,
  Gift,
  Package,
  Plane,
} from 'lucide-react';
import { sound } from '../../utils/audio';
import { BotDifficulty, GameMode } from '../../types/game';

export const MainMenu: React.FC = () => {
  const {
    setScreen,
    setGameMode,
    gameMode,
    botDifficulty,
    setBotDifficulty,
    stats,
    coins,
    dailyReward,
    selectedCharacterId,
    setSelectedCharacter,
    equippedWeaponId,
    loadoutWeapons,
    settings,
    updateSettings,
  } = useGameStore();

  const [muted, setMuted] = useState(settings.masterVolume === 0);
  const [showDaily, setShowDaily] = useState(false);
  const [matchmaking, setMatchmaking] = useState(false);
  const matchmakingTimerRef = useRef<number | null>(null);

  const todayISO = new Date().toISOString().slice(0, 10);
  const hasUnclaimedReward = dailyReward.lastClaimDate !== todayISO;

  const activeChar =
    CHARACTER_REGISTRY.find((c) => c.id === selectedCharacterId) || CHARACTER_REGISTRY[0];
  const activeWeapon =
    WEAPON_REGISTRY.find((w) => w.id === equippedWeaponId) || WEAPON_REGISTRY[0];
  const secondaryWeapon = loadoutWeapons[1] || WEAPON_REGISTRY[5];

  useEffect(() => {
    sound.setVolumes(settings.masterVolume, settings.sfxVolume, settings.musicVolume);
    sound.startLobbyMusic();
    return () => {
      sound.stopLobbyMusic();
    };
  }, [settings.masterVolume, settings.sfxVolume, settings.musicVolume]);

  useEffect(() => {
    return () => {
      if (matchmakingTimerRef.current !== null) {
        window.clearTimeout(matchmakingTimerRef.current);
      }
    };
  }, []);

  const handlePlay = () => {
    if (matchmaking) return;
    sound.playClick();
    if (gameMode === 'multiplayer') {
      setScreen('multiplayer-lobby');
      return;
    }
    if (gameMode === 'training') {
      setScreen('training');
      return;
    }
    setMatchmaking(true);
    matchmakingTimerRef.current = window.setTimeout(() => {
      matchmakingTimerRef.current = null;
      setMatchmaking(false);
      setScreen('match');
    }, 1450);
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    updateSettings({ masterVolume: nextMuted ? 0 : 0.8 });
  };

  const modeOptions: { id: GameMode; label: string }[] = [
    { id: 'solo-bots', label: 'Solo' },
    { id: 'duo', label: 'Duo' },
    { id: 'squad', label: 'Squad' },
    { id: 'training', label: 'Training' },
  ];

  return (
    <div className="relative w-full h-screen overflow-y-auto bg-slate-950 text-white flex flex-col justify-between p-4 md:p-6 select-none">
      {/* Animated Tactical Cyber Atmosphere */}
      <div className="absolute inset-0 bg-gradient-to-tr from-cyan-950/35 via-slate-950 to-amber-950/20 pointer-events-none" />
      <div className="absolute -top-40 left-1/3 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar: Profile + Coins + Daily Rewards + Navigation */}
      <div className="relative z-10 max-w-7xl w-full mx-auto flex flex-wrap gap-3 justify-between items-center bg-slate-900/90 border border-cyan-500/25 px-5 py-3 rounded-2xl">
        <div className="flex items-center space-x-3.5">
          <div className="w-11 h-11 bg-gradient-to-br from-cyan-400 to-blue-600 rounded-xl flex items-center justify-center font-black text-lg text-slate-950 shadow-lg shadow-cyan-500/25">
            SX
          </div>
          <div>
            <div className="text-[10px] font-mono tracking-widest text-cyan-400 uppercase">
              BATTLE ROYALE: SURVIVAL X
            </div>
            <div className="font-bold text-sm text-white flex items-center space-x-2">
              <span>OPERATIVE LVL {stats.level}</span>
              <span className="text-slate-600">•</span>
              <span className="text-cyan-400 font-mono text-xs">{stats.xp} XP</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center space-x-1.5 bg-slate-950 border border-amber-500/35 px-3 py-1.5 rounded-xl ml-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-mono font-bold text-sm text-amber-300 tabular-nums">
              {coins.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => {
              sound.playClick();
              setShowDaily(true);
            }}
            className="relative flex items-center space-x-1.5 px-3.5 py-2 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-300 rounded-xl text-xs font-bold transition"
          >
            <Gift className="w-4 h-4" />
            <span>Daily Rewards</span>
            {hasUnclaimedReward && (
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            )}
          </button>

          <button
            onClick={() => setScreen('character-select')}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <Package className="w-4 h-4 text-cyan-400" />
            <span>Legends</span>
          </button>

          <button
            onClick={() => setScreen('missions')}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span>Missions</span>
          </button>

          <button
            onClick={() => setScreen('statistics')}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            <span>Stats</span>
          </button>

          <button
            onClick={() => setScreen('settings')}
            className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-800/90 hover:bg-slate-700 border border-slate-700 rounded-xl text-xs font-semibold transition"
          >
            <SettingsIcon className="w-4 h-4 text-slate-300" />
            <span>Settings</span>
          </button>

          <button
            onClick={toggleMute}
            className="p-2 bg-slate-950/90 border border-slate-800 rounded-xl text-cyan-400 hover:text-white transition"
            title="Mute / Unmute Audio"
          >
            {muted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main 3-Column Pre-Match Lobby */}
      <div className="relative z-10 max-w-7xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch my-4 min-h-0">
        {/* Left Column: 5 Legends Switcher & Passive Stats */}
        <div className="lg:col-span-4 bg-slate-900/85 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center space-x-1.5">
                <Shield className="w-4 h-4" />
                <span>Operative Roster</span>
              </div>
              <button
                onClick={() => setScreen('character-select')}
                className="text-xs text-amber-400 hover:text-amber-300 font-bold"
              >
                5-Legend Stage →
              </button>
            </div>

            <div className="space-y-2 max-h-[285px] overflow-y-auto pr-1">
              {CHARACTER_REGISTRY.map((char) => {
                const isSelected = selectedCharacterId === char.id;
                return (
                  <button
                    key={char.id}
                    onClick={() => setSelectedCharacter(char.id)}
                    className={`w-full text-left p-2.5 rounded-xl border transition flex items-center justify-between ${
                      isSelected
                        ? 'bg-slate-950 border-cyan-400 shadow-md shadow-cyan-500/15'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center space-x-3 min-w-0">
                      <div
                        className="w-10 h-10 rounded-lg overflow-hidden border border-slate-700 shrink-0"
                        style={{ backgroundColor: char.avatarColor }}
                      >
                        <img
                          src={char.referenceImage}
                          alt={char.name}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{char.name}</div>
                        <div className="text-[10px] text-cyan-300 truncate">
                          {char.rarity} · {char.passive.shortBadge}
                        </div>
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-cyan-400 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-950/80 border border-cyan-500/25 rounded-xl p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white">{activeChar.name}</span>
              <span className="text-[10px] font-mono text-amber-400 uppercase flex items-center space-x-1">
                <Sparkles className="w-3 h-3" />
                <span>{activeChar.passive.shortBadge}</span>
              </span>
            </div>
            <p className="text-[11px] text-slate-400">{activeChar.passive.description}</p>
            <div className="grid grid-cols-4 gap-2 pt-1 text-center font-mono">
              <div className="bg-slate-900 rounded-lg p-1.5">
                <div className="text-[9px] text-slate-400">SPD</div>
                <div className="text-xs font-bold text-cyan-400">{activeChar.statsDisplay.speed}</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-1.5">
                <div className="text-[9px] text-slate-400">ARM</div>
                <div className="text-xs font-bold text-blue-400">{activeChar.statsDisplay.armor}</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-1.5">
                <div className="text-[9px] text-slate-400">AGL</div>
                <div className="text-xs font-bold text-amber-400">{activeChar.statsDisplay.agility}</div>
              </div>
              <div className="bg-slate-900 rounded-lg p-1.5">
                <div className="text-[9px] text-slate-400">UTL</div>
                <div className="text-xs font-bold text-emerald-400">{activeChar.statsDisplay.utility}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Center Column: Live 3D Character Preview Showcase */}
        <div className="lg:col-span-4 bg-slate-900/60 border border-cyan-500/30 rounded-3xl flex flex-col justify-between relative overflow-hidden min-h-[380px]">
          <div className="p-4 flex justify-between items-center z-10 pointer-events-none">
            <span className="px-2.5 py-1 bg-cyan-500/15 border border-cyan-400/40 rounded-lg text-[10px] font-mono text-cyan-300 uppercase">
              Ready for Airdrop
            </span>
            <span className="flex items-center space-x-1 text-[11px] font-mono text-slate-400">
              <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Drag to Rotate</span>
            </span>
          </div>

          <div className="flex-1 relative">
            <CharacterPreview characterId={activeChar.id} weaponId={activeWeapon.id} />
          </div>

          <div className="p-4 bg-slate-950/75 border-t border-slate-800 text-center">
            <div className="text-[11px] font-mono text-cyan-400 uppercase">{activeChar.title}</div>
            <h2 className="text-2xl font-black tracking-wider text-white">{activeChar.name}</h2>
          </div>
        </div>

        {/* Right Column: Armory Loadout + Mode & Difficulty + PLAY CTA */}
        <div className="lg:col-span-4 bg-slate-900/85 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-mono text-cyan-400 uppercase tracking-wider flex items-center space-x-1.5">
                <Crosshair className="w-4 h-4" />
                <span>Weapons & Armory</span>
              </div>
              <button
                onClick={() => setScreen('weapon-collection')}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-semibold"
              >
                Armory ({WEAPON_REGISTRY.length}) →
              </button>
            </div>

            <div
              onClick={() => setScreen('weapon-collection')}
              className="cursor-pointer bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-cyan-500/50 rounded-xl p-3 flex items-center space-x-3 transition"
            >
              <div className="w-16 h-12 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                {activeWeapon.image ? (
                  <img src={activeWeapon.image} alt={activeWeapon.name} className="w-full h-full object-cover" />
                ) : (
                  <Crosshair className="w-5 h-5 text-cyan-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-mono text-amber-400 uppercase">Primary Slot [1]</div>
                <div className="text-sm font-bold text-white truncate">{activeWeapon.name}</div>
                <div className="text-[11px] text-slate-400">
                  DMG {activeWeapon.damage} · {activeWeapon.fireRate} rps
                </div>
              </div>
            </div>

            <div
              onClick={() => setScreen('weapon-collection')}
              className="cursor-pointer bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-cyan-500/50 rounded-xl p-3 flex items-center space-x-3 transition"
            >
              <div className="w-16 h-12 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                {secondaryWeapon.image ? (
                  <img src={secondaryWeapon.image} alt={secondaryWeapon.name} className="w-full h-full object-cover" />
                ) : (
                  <Crosshair className="w-5 h-5 text-slate-400" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[10px] font-mono text-slate-400 uppercase">Secondary Slot [2]</div>
                <div className="text-sm font-bold text-white truncate">{secondaryWeapon.name}</div>
                <div className="text-[11px] text-slate-400">
                  DMG {secondaryWeapon.damage} · {secondaryWeapon.magSize} Rounds
                </div>
              </div>
            </div>
          </div>

          {/* Mode + Difficulty */}
          <div className="bg-slate-950/75 border border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 uppercase">
              <span>Battle Mode</span>
              <button
                onClick={() => setGameMode('multiplayer')}
                className="text-cyan-400 hover:text-cyan-300 flex items-center space-x-1"
              >
                <Users className="w-3 h-3" />
                <span>Custom Room</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {modeOptions.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setGameMode(m.id)}
                  className={`py-2 px-1.5 rounded-lg text-xs font-bold border transition ${
                    gameMode === m.id
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                      : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[10px] font-mono text-slate-400 uppercase">Bot Difficulty</span>
              <div className="flex space-x-1">
                {(['easy', 'normal', 'hard'] as BotDifficulty[]).map((diff) => (
                  <button
                    key={diff}
                    onClick={() => setBotDifficulty(diff)}
                    className={`px-2.5 py-1 rounded-md text-[10px] font-mono uppercase border transition ${
                      botDifficulty === diff
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {diff}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Primary PLAY CTA */}
          <button
            onClick={handlePlay}
            className="w-full py-4 bg-gradient-to-r from-amber-400 via-orange-500 to-cyan-500 hover:brightness-110 text-slate-950 font-black text-base tracking-widest uppercase rounded-2xl flex items-center justify-center space-x-3 shadow-xl shadow-orange-500/25 transition transform hover:-translate-y-0.5"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>
              {gameMode === 'training'
                ? 'Start Training Ground'
                : gameMode === 'multiplayer'
                ? 'Enter Squad Room'
                : `Play ${gameMode === 'solo-bots' ? 'Solo' : gameMode.toUpperCase()} Drop`}
            </span>
          </button>
        </div>
      </div>

      {/* Daily Rewards Modal */}
      {showDaily && <DailyRewardsModal onClose={() => setShowDaily(false)} />}

      {/* Matchmaking / Dropship Boarding Loading Overlay */}
      {matchmaking && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="p-5 rounded-3xl bg-cyan-500/10 border border-cyan-400/40 text-cyan-400 animate-pulse">
            <Plane className="w-12 h-12" />
          </div>
          <div>
            <div className="text-xs font-mono text-amber-400 tracking-[0.28em] uppercase mb-1">
              Match Found · Survival Island
            </div>
            <h2 className="text-3xl font-black tracking-wider text-white uppercase">
              Boarding Dropship Aircraft
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              Deploying <span className="text-cyan-300 font-bold">{activeChar.name}</span> with{' '}
              <span className="text-amber-300 font-bold">{activeWeapon.name}</span> · Mode:{' '}
              <span className="uppercase text-white font-semibold">
                {gameMode === 'solo-bots' ? 'Solo' : gameMode}
              </span>
            </p>
          </div>
          <div className="w-72 h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
            <div className="h-full bg-gradient-to-r from-cyan-400 to-amber-400 w-full animate-pulse" />
          </div>
        </div>
      )}
    </div>
  );
};
