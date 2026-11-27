/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import {
  CHARACTER_REGISTRY,
  CHARACTER_LINEUP_CLEAN,
  CharacterDefinition,
} from '../../game/assets/CharacterRegistry';
import { CharacterPreview } from './CharacterPreview';
import {
  ArrowLeft,
  Check,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  Flame,
  Gauge,
  Package,
  Play,
  RotateCw,
  Shield,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import { sound } from '../../utils/audio';

const RARITY_STYLES: Record<string, string> = {
  RARE: 'bg-sky-500/15 text-sky-300 border-sky-400/40',
  EPIC: 'bg-purple-500/15 text-purple-300 border-purple-400/40',
  LEGENDARY: 'bg-amber-500/15 text-amber-300 border-amber-400/40',
  MYTHIC: 'bg-rose-500/15 text-rose-300 border-rose-400/40',
  CYBER: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/40',
};

const PERK_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  street_warrior: Gauge,
  shadow_fighter: Shield,
  flame_legend: Flame,
  urban_elite: Package,
  cyber_rabbit: Zap,
};

export const CharacterSelector: React.FC = () => {
  const {
    setScreen,
    setGameMode,
    selectedCharacterId,
    setSelectedCharacter,
    equippedWeaponId,
  } = useGameStore();

  const [inspectedId, setInspectedId] = useState<string>(selectedCharacterId);
  const [viewMode, setViewMode] = useState<'lineup' | '3d'>('lineup');

  const currentIdx = Math.max(
    0,
    CHARACTER_REGISTRY.findIndex((c) => c.id === inspectedId)
  );
  const inspected: CharacterDefinition = CHARACTER_REGISTRY[currentIdx] || CHARACTER_REGISTRY[0];
  const isEquipped = selectedCharacterId === inspected.id;

  const handleCycle = (delta: number) => {
    sound.playClick();
    const nextIdx =
      (currentIdx + delta + CHARACTER_REGISTRY.length) % CHARACTER_REGISTRY.length;
    setInspectedId(CHARACTER_REGISTRY[nextIdx].id);
  };

  const handleSelectEquip = () => {
    setSelectedCharacter(inspected.id);
  };

  const handlePlayNow = () => {
    if (!isEquipped) {
      setSelectedCharacter(inspected.id);
    }
    sound.playClick();
    setGameMode('solo-bots');
    setScreen('match');
  };

  return (
    <div className="relative w-full h-screen overflow-y-auto bg-slate-950 text-white flex flex-col p-3 md:p-6 select-none">
      {/* Dark Cyber Ambient Backdrop */}
      <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900/80 to-blue-950/35 pointer-events-none" />

      {/* Top Header Bar */}
      <div className="relative z-10 flex flex-wrap gap-3 justify-between items-center max-w-7xl w-full mx-auto mb-4">
        <button
          onClick={() => setScreen('menu')}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 rounded-xl font-medium text-sm transition"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400" />
          <span>Back to Lobby</span>
        </button>

        <div className="text-center">
          <div className="text-[10px] font-mono tracking-[0.28em] text-cyan-400 uppercase">
            BATTLE ROYALE: SURVIVAL X
          </div>
          <h1 className="text-xl md:text-2xl font-black tracking-wider text-white">
            CHOOSE YOUR LEGEND
          </h1>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              sound.playClick();
              setViewMode(viewMode === 'lineup' ? '3d' : 'lineup');
            }}
            className="px-3.5 py-2 bg-slate-900/90 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-bold text-xs uppercase tracking-wider rounded-xl flex items-center space-x-1.5 transition"
          >
            {viewMode === 'lineup' ? (
              <>
                <Eye className="w-4 h-4" />
                <span>3D Inspect</span>
              </>
            ) : (
              <>
                <Users className="w-4 h-4" />
                <span>5-Legend Lineup</span>
              </>
            )}
          </button>

          <button
            onClick={handlePlayNow}
            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-black uppercase text-xs tracking-wider rounded-xl flex items-center space-x-1.5 shadow-lg shadow-cyan-500/25 transition"
          >
            <Play className="w-4 h-4 fill-slate-950" />
            <span>Play Battle Royale</span>
          </button>
        </div>
      </div>

      {viewMode === 'lineup' ? (
        /* --- INTERACTIVE 5-LEGEND FULL-BODY LINEUP STAGE --- */
        <div className="relative z-10 max-w-7xl w-full mx-auto flex-1 flex flex-col justify-between gap-4 min-h-0">
          <div className="relative flex-1 min-h-[360px] rounded-3xl overflow-hidden border border-cyan-500/35 bg-slate-900 shadow-2xl shadow-cyan-950/50 flex flex-col justify-end">
            {/* Full-Body 5-Character Lineup Artwork */}
            <img
              src={CHARACTER_LINEUP_CLEAN}
              alt="Survival X Five Legends Lineup"
              className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-slate-950/30 pointer-events-none" />

            {/* 5 Interactive Operative Columns Aligned Over Each Legend */}
            <div className="relative z-10 flex-1 grid grid-cols-5 h-full px-1 md:px-3 pt-10 pb-2 gap-1 md:gap-2">
              {CHARACTER_REGISTRY.map((char) => {
                const isSelected = inspectedId === char.id;
                const equipped = selectedCharacterId === char.id;
                const PerkIcon = PERK_ICONS[char.id] || Sparkles;

                return (
                  <button
                    key={char.id}
                    onClick={() => {
                      sound.playClick();
                      setInspectedId(char.id);
                    }}
                    className={`group relative flex flex-col justify-between items-center rounded-2xl transition-all duration-200 p-1.5 md:p-2.5 ${
                      isSelected
                        ? 'border-2 border-cyan-400 bg-cyan-400/10 shadow-[0_0_28px_rgba(34,211,238,0.28)]'
                        : 'border border-transparent bg-slate-950/35 hover:bg-transparent hover:border-cyan-400/40'
                    }`}
                  >
                    {/* Top Status Badge */}
                    <div className="w-full flex justify-center">
                      {equipped ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 font-black text-[10px] uppercase tracking-wider shadow-lg">
                          <Check className="w-3 h-3" />
                          <span>Equipped</span>
                        </span>
                      ) : isSelected ? (
                        <span className="px-2 py-0.5 rounded-md bg-cyan-400 text-slate-950 font-black text-[10px] uppercase tracking-wider">
                          Selected
                        </span>
                      ) : (
                        <span className="opacity-0 group-hover:opacity-100 px-2 py-0.5 rounded-md bg-slate-900/90 border border-slate-700 text-slate-200 text-[10px] font-mono uppercase transition">
                          Inspect
                        </span>
                      )}
                    </div>

                    {/* Bottom Nameplate & Perk Badge */}
                    <div
                      className={`w-full rounded-xl p-1.5 md:p-2.5 border backdrop-blur-xs transition ${
                        isSelected
                          ? 'bg-slate-950/95 border-cyan-400/80'
                          : 'bg-slate-950/85 border-slate-800 group-hover:border-slate-600'
                      }`}
                    >
                      <div className="text-[10px] md:text-xs font-black tracking-wide text-white truncate text-center">
                        {char.name}
                      </div>
                      <div className="mt-1 flex items-center justify-center space-x-1 text-[9px] md:text-[11px] font-semibold text-cyan-300 truncate">
                        <PerkIcon className="w-3 h-3 shrink-0 text-amber-400" />
                        <span className="truncate">{char.passive.shortBadge}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Selector Bar Matching « SELECT » Mockup + Operative Summary */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl px-4 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5 min-w-0">
              <div
                className="w-12 h-12 rounded-xl overflow-hidden border border-cyan-400/50 shrink-0"
                style={{ backgroundColor: inspected.avatarColor }}
              >
                <img
                  src={inspected.referenceImage}
                  alt={inspected.name}
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center space-x-2">
                  <span className="font-black text-base text-white">{inspected.name}</span>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded border uppercase ${
                      RARITY_STYLES[inspected.rarity] || RARITY_STYLES.RARE
                    }`}
                  >
                    {inspected.rarity}
                  </span>
                </div>
                <p className="text-xs text-slate-400 truncate max-w-md">{inspected.description}</p>
              </div>
            </div>

            <div className="flex items-center space-x-3 shrink-0">
              <button
                onClick={() => handleCycle(-1)}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-cyan-500/40 rounded-xl text-cyan-400 transition"
                title="Previous Legend"
              >
                <ChevronsLeft className="w-5 h-5" />
              </button>

              <button
                onClick={handleSelectEquip}
                disabled={isEquipped}
                className={`px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm transition flex items-center space-x-2 ${
                  isEquipped
                    ? 'bg-cyan-500/20 border border-cyan-400 text-cyan-300 cursor-default'
                    : 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/25'
                }`}
              >
                {isEquipped ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>EQUIPPED</span>
                  </>
                ) : (
                  <span>SELECT / EQUIP</span>
                )}
              </button>

              <button
                onClick={() => handleCycle(1)}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-cyan-500/40 rounded-xl text-cyan-400 transition"
                title="Next Legend"
              >
                <ChevronsRight className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* --- 3D INSPECT & ATTRIBUTES VIEW --- */
        <div className="relative z-10 max-w-7xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch min-h-0">
          {/* Left: 5-Legend Roster */}
          <div className="lg:col-span-4 flex flex-col space-y-2.5 overflow-y-auto pr-1">
            {CHARACTER_REGISTRY.map((char) => {
              const selected = inspectedId === char.id;
              const equipped = selectedCharacterId === char.id;

              return (
                <button
                  key={char.id}
                  onClick={() => {
                    sound.playClick();
                    setInspectedId(char.id);
                  }}
                  className={`w-full text-left p-3.5 rounded-2xl border transition flex items-center justify-between ${
                    selected
                      ? 'bg-slate-900 border-cyan-400 ring-1 ring-cyan-400/50 shadow-lg shadow-cyan-500/15'
                      : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div
                      className="w-12 h-12 rounded-xl overflow-hidden border border-slate-700 shrink-0"
                      style={{ backgroundColor: char.avatarColor }}
                    >
                      <img
                        src={char.referenceImage}
                        alt={char.name}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-sm text-white truncate">{char.name}</span>
                        <span
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded border uppercase ${
                            RARITY_STYLES[char.rarity] || RARITY_STYLES.RARE
                          }`}
                        >
                          {char.rarity}
                        </span>
                      </div>
                      <div className="text-xs text-cyan-300 truncate mt-0.5">
                        {char.passive.shortBadge}
                      </div>
                    </div>
                  </div>

                  {equipped && (
                    <span className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 text-[10px] font-mono uppercase shrink-0 ml-2">
                      <Check className="w-3 h-3" />
                      <span>Equipped</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Center: Live 3D Character Cutout & Equipped Weapon Pedestal */}
          <div className="lg:col-span-4 bg-slate-900/60 border border-slate-800 rounded-3xl flex flex-col justify-between relative overflow-hidden min-h-[380px]">
            <div className="p-4 flex justify-between items-center z-10 pointer-events-none">
              <span
                className={`text-[11px] font-mono px-2.5 py-1 rounded-lg border uppercase ${
                  RARITY_STYLES[inspected.rarity] || RARITY_STYLES.RARE
                }`}
              >
                {inspected.rarity} CLASS
              </span>
              <span className="flex items-center space-x-1.5 text-[11px] font-mono text-slate-400">
                <RotateCw className="w-3.5 h-3.5 text-cyan-400" />
                <span>Drag to Orbit 3D</span>
              </span>
            </div>

            <div className="flex-1 relative">
              <CharacterPreview characterId={inspected.id} weaponId={equippedWeaponId} />
            </div>

            <div className="p-4 text-center border-t border-slate-800/80 bg-slate-950/60">
              <div className="text-xs font-mono text-cyan-400 uppercase">{inspected.title}</div>
              <div className="text-2xl font-black tracking-wider text-white">{inspected.name}</div>
            </div>
          </div>

          {/* Right: Stats Panel, Passive Ability & Equip Action */}
          <div className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 flex flex-col justify-between space-y-5">
            <div className="space-y-5">
              <div>
                <div className="text-xs font-mono text-cyan-400 uppercase mb-1">Operative Profile</div>
                <h2 className="text-2xl font-black text-white mb-2">{inspected.name}</h2>
                <p className="text-slate-400 text-sm leading-relaxed">{inspected.description}</p>
              </div>

              <div className="bg-slate-950/80 border border-cyan-500/30 rounded-2xl p-4">
                <div className="flex items-center space-x-2 text-xs font-mono text-cyan-400 uppercase mb-1">
                  <Sparkles className="w-4 h-4" />
                  <span>{inspected.passive.shortBadge}</span>
                </div>
                <div className="font-bold text-white text-base">{inspected.passive.name}</div>
                <div className="text-xs text-slate-300 mt-1">{inspected.passive.description}</div>
              </div>

              <div className="space-y-3">
                <div className="text-xs font-mono text-slate-400 uppercase tracking-wider">
                  Combat Attributes
                </div>

                {[
                  { label: 'Movement Speed', val: inspected.statsDisplay.speed, icon: Gauge, bar: 'bg-cyan-400' },
                  { label: 'Armor Rating', val: inspected.statsDisplay.armor, icon: Shield, bar: 'bg-blue-400' },
                  { label: 'Sprint Agility', val: inspected.statsDisplay.agility, icon: Zap, bar: 'bg-amber-400' },
                  { label: 'Tactical Utility', val: inspected.statsDisplay.utility, icon: Package, bar: 'bg-emerald-400' },
                ].map((stat) => {
                  const Icon = stat.icon;
                  return (
                    <div key={stat.label}>
                      <div className="flex justify-between text-xs text-slate-300 mb-1">
                        <span className="flex items-center space-x-1.5">
                          <Icon className="w-3.5 h-3.5 text-cyan-400" />
                          <span>{stat.label}</span>
                        </span>
                        <span className="font-mono text-white tabular-nums">{stat.val}/100</span>
                      </div>
                      <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${stat.bar} rounded-full transition-all duration-300`}
                          style={{ width: `${stat.val}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <button
              onClick={handleSelectEquip}
              disabled={isEquipped}
              className={`w-full py-4 rounded-2xl font-black tracking-wider uppercase text-sm transition flex items-center justify-center space-x-2 ${
                isEquipped
                  ? 'bg-cyan-500/20 border border-cyan-400/60 text-cyan-300 cursor-default'
                  : 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-xl shadow-amber-500/25'
              }`}
            >
              {isEquipped ? (
                <>
                  <Check className="w-5 h-5" />
                  <span>Equipped for Battle</span>
                </>
              ) : (
                <span>Select & Equip Character</span>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
