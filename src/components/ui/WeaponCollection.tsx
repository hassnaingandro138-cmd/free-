import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { ArrowLeft, Crosshair, Zap, Flame, Check, Target, Activity } from 'lucide-react';
import { WeaponCategory } from '../../types/game';
import { WEAPON_REGISTRY, RealisticWeaponDef } from '../../game/assets/WeaponRegistry';
import { sound } from '../../utils/audio';

export const WeaponCollection: React.FC = () => {
  const { setScreen, equippedWeaponId, setEquippedWeapon } = useGameStore();
  const [activeCategory, setActiveCategory] = useState<'all' | WeaponCategory>('all');

  const filteredWeapons: RealisticWeaponDef[] =
    activeCategory === 'all'
      ? WEAPON_REGISTRY
      : WEAPON_REGISTRY.filter((w) => w.category === activeCategory);

  const categories: { id: 'all' | WeaponCategory; label: string }[] = [
    { id: 'all', label: `All (${WEAPON_REGISTRY.length})` },
    { id: 'assault', label: 'Assault Rifles' },
    { id: 'sniper', label: 'Sniper Rifles' },
    { id: 'smg', label: 'SMGs' },
    { id: 'shotgun', label: 'Shotguns' },
    { id: 'pistol', label: 'Pistols' },
    { id: 'melee', label: 'Melee' },
  ];

  return (
    <div className="relative w-full h-screen overflow-y-auto bg-slate-950 text-white p-6 md:p-12 select-none">
      {/* Header */}
      <div className="flex justify-between items-center max-w-6xl mx-auto mb-8">
        <button
          onClick={() => setScreen('menu')}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl font-medium transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Menu</span>
        </button>
        <h1 className="text-2xl font-black tracking-wider text-cyan-400">TACTICAL WEAPON ARMORY & REGISTRY</h1>
        <div className="w-24" />
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap justify-center gap-3 max-w-5xl mx-auto mb-10">
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              sound.playClick();
              setActiveCategory(cat.id);
            }}
            className={`px-5 py-2.5 rounded-xl font-bold uppercase text-sm transition ${
              activeCategory === cat.id
                ? 'bg-cyan-500 text-slate-950 shadow-lg shadow-cyan-500/25'
                : 'bg-slate-900/80 hover:bg-slate-800 text-slate-300 border border-slate-800'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Weapons Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
        {filteredWeapons.map((weapon) => {
          const isEquipped = equippedWeaponId === weapon.id;
          const recoilPercent = Math.min(100, Math.round((weapon.recoil / 0.9) * 100));

          return (
            <div
              key={weapon.id}
              className={`relative bg-slate-900/80 border rounded-2xl p-6 flex flex-col justify-between transition ${
                isEquipped
                  ? 'border-cyan-400 ring-2 ring-cyan-500/30 shadow-2xl shadow-cyan-500/20'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              <div>
                <div className="w-full h-44 bg-slate-950/90 rounded-xl mb-4 flex items-center justify-center relative overflow-hidden border border-slate-800/80">
                  {weapon.image ? (
                    <img
                      src={weapon.image}
                      alt={weapon.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-slate-500">
                      <Crosshair className="w-12 h-12 mb-2" style={{ color: weapon.color }} />
                      <span className="text-[11px] font-mono uppercase tracking-widest text-slate-400">
                        3D Tactical Model Ready
                      </span>
                    </div>
                  )}
                  <div className="absolute top-3 right-3 px-2.5 py-1 bg-slate-900/90 border border-cyan-500/30 rounded text-cyan-400 font-mono text-xs uppercase">
                    {weapon.category}
                  </div>
                  {isEquipped && (
                    <div className="absolute top-3 left-3 bg-cyan-500 text-slate-950 px-3 py-1 rounded-lg font-bold text-xs uppercase flex items-center space-x-1 shadow-lg">
                      <Check className="w-3.5 h-3.5" />
                      <span>Equipped</span>
                    </div>
                  )}
                </div>

                <h3 className="text-xl font-bold mb-1">{weapon.name}</h3>
                <p className="text-slate-400 text-xs mb-4 min-h-[32px]">{weapon.description}</p>

                <div className="space-y-2.5 mb-5">
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span className="flex items-center">
                        <Flame className="w-3.5 h-3.5 mr-1 text-red-400" /> Damage
                      </span>
                      <span className="font-mono text-white tabular-nums">{weapon.damage}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-red-500 rounded-full"
                        style={{ width: `${Math.min(100, (weapon.damage / 130) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span className="flex items-center">
                        <Zap className="w-3.5 h-3.5 mr-1 text-amber-400" /> Fire Rate
                      </span>
                      <span className="font-mono text-white tabular-nums">{weapon.fireRate} rps</span>
                    </div>
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-amber-400 rounded-full"
                        style={{ width: `${Math.min(100, (weapon.fireRate / 18) * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span className="flex items-center">
                        <Activity className="w-3.5 h-3.5 mr-1 text-purple-400" /> Recoil
                      </span>
                      <span className="font-mono text-white tabular-nums">{weapon.recoil.toFixed(2)}</span>
                    </div>
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-purple-400 rounded-full"
                        style={{ width: `${recoilPercent}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span className="flex items-center">
                        <Target className="w-3.5 h-3.5 mr-1 text-cyan-400" /> Accuracy
                      </span>
                      <span className="font-mono text-white tabular-nums">{weapon.accuracy}%</span>
                    </div>
                    <div className="w-full h-2 bg-slate-950 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-cyan-400 rounded-full"
                        style={{ width: `${weapon.accuracy}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center bg-slate-950/60 px-4 py-2.5 rounded-xl border border-slate-800 text-xs text-slate-400 font-mono mb-4 tabular-nums">
                  <span>MAG: {weapon.magSize}</span>
                  <span>RELOAD: {weapon.reloadTime}s</span>
                  <span>RANGE: {weapon.effectiveRange}m</span>
                </div>

                <button
                  onClick={() => setEquippedWeapon(weapon.id)}
                  disabled={isEquipped}
                  className={`w-full py-3 rounded-xl font-bold tracking-wider uppercase transition ${
                    isEquipped
                      ? 'bg-cyan-500/20 border border-cyan-500/50 text-cyan-400 cursor-default'
                      : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20'
                  }`}
                >
                  {isEquipped ? 'Equipped Primary' : 'Equip Weapon'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
