/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { WeaponDef, BackpackState } from '../../types/game';
import { X, Crosshair, Heart, Shield, Package, Trash2, ArrowLeftRight } from 'lucide-react';

interface BackpackModalProps {
  slots: [WeaponDef, WeaponDef, WeaponDef];
  activeSlot: 0 | 1 | 2;
  slotAmmo: [number, number, number];
  slotReserve: [number, number, number];
  backpack: BackpackState;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  onClose: () => void;
  onSelectSlot: (slot: 0 | 1 | 2) => void;
  onSwapPrimarySecondary: () => void;
  onUseMedkit: () => void;
  onUseBandage: () => void;
  onUseArmorPlate: () => void;
  onDropItem: (item: 'medkit' | 'bandage' | 'armorPlate') => void;
}

export const BackpackModal: React.FC<BackpackModalProps> = ({
  slots,
  activeSlot,
  slotAmmo,
  slotReserve,
  backpack,
  health,
  maxHealth,
  armor,
  maxArmor,
  onClose,
  onSelectSlot,
  onSwapPrimarySecondary,
  onUseMedkit,
  onUseBandage,
  onUseArmorPlate,
  onDropItem,
}) => {
  const usedCapacity = backpack.medkits * 2 + backpack.bandages + backpack.armorPlates * 2;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/85 p-4 md:p-8 select-none pointer-events-auto">
      <div className="w-full max-w-4xl bg-slate-900 border border-cyan-500/40 rounded-3xl p-6 shadow-2xl space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center border-b border-slate-800 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-cyan-500/15 border border-cyan-400/40 rounded-xl text-cyan-400">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black tracking-wider text-white uppercase">
                Tactical Backpack & Loadout
              </h2>
              <div className="text-xs font-mono text-slate-400">
                Capacity: <span className="text-cyan-400">{usedCapacity} / {backpack.maxCapacity}</span> · Press [TAB] or [ESC] to resume
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Left: Equipped Weapons */}
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">
                Weapon Slots [1 / 2 / 3]
              </span>
              <button
                onClick={onSwapPrimarySecondary}
                className="flex items-center space-x-1 text-xs font-semibold text-amber-400 hover:text-amber-300 transition"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Swap 1 ↔ 2</span>
              </button>
            </div>

            {([0, 1, 2] as const).map((idx) => {
              const w = slots[idx];
              const isSelected = activeSlot === idx;
              return (
                <div
                  key={idx}
                  onClick={() => onSelectSlot(idx)}
                  className={`cursor-pointer p-3.5 rounded-2xl border flex items-center justify-between transition ${
                    isSelected
                      ? 'bg-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/15'
                      : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-14 h-10 rounded-lg bg-slate-900 border border-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                      {w.image ? (
                        <img src={w.image} alt={w.name} className="w-full h-full object-cover" />
                      ) : (
                        <Crosshair className="w-5 h-5 text-cyan-400" />
                      )}
                    </div>
                    <div>
                      <div className="text-[10px] font-mono text-cyan-400 uppercase">
                        Slot [{idx + 1}] · {w.category}
                      </div>
                      <div className="font-bold text-sm text-white">{w.name}</div>
                      <div className="text-xs text-slate-400 font-mono">
                        {w.category === 'melee'
                          ? `DMG ${w.damage} · MELEE`
                          : `AMMO ${slotAmmo[idx]} / ${slotReserve[idx]} · DMG ${w.damage}`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-mono uppercase ${
                      isSelected
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {isSelected ? 'Equipped' : 'Equip'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Right: Healing, Armor & Supplies */}
          <div className="space-y-3">
            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-cyan-400 uppercase tracking-wider">Survival Supplies</span>
              <span className="text-slate-300">
                HP {Math.round(health)}/{maxHealth} · ARM {Math.round(armor)}/{maxArmor}
              </span>
            </div>

            {/* Medkit */}
            <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-emerald-500/15 border border-emerald-400/30 rounded-xl text-emerald-400">
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-white">
                    Medkit <span className="text-emerald-400 font-mono">x{backpack.medkits}</span>
                  </div>
                  <div className="text-xs text-slate-400">Restores +60 HP instantly [Key H]</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={onUseMedkit}
                  disabled={backpack.medkits <= 0 || health >= maxHealth}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs uppercase transition"
                >
                  Use
                </button>
                <button
                  onClick={() => onDropItem('medkit')}
                  disabled={backpack.medkits <= 0}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 disabled:opacity-40 transition"
                  title="Drop 1 Medkit"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Bandage */}
            <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-amber-500/15 border border-amber-400/30 rounded-xl text-amber-400">
                  <Heart className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-white">
                    Combat Bandage <span className="text-amber-400 font-mono">x{backpack.bandages}</span>
                  </div>
                  <div className="text-xs text-slate-400">Restores +25 HP quickly</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={onUseBandage}
                  disabled={backpack.bandages <= 0 || health >= maxHealth}
                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs uppercase transition"
                >
                  Use
                </button>
                <button
                  onClick={() => onDropItem('bandage')}
                  disabled={backpack.bandages <= 0}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 disabled:opacity-40 transition"
                  title="Drop 1 Bandage"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Armor Plate */}
            <div className="bg-slate-950/75 border border-slate-800 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 bg-blue-500/15 border border-blue-400/30 rounded-xl text-blue-400">
                  <Shield className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-white">
                    Tactical Armor Plate <span className="text-blue-400 font-mono">x{backpack.armorPlates}</span>
                  </div>
                  <div className="text-xs text-slate-400">Repairs +50 Armor [Key G]</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={onUseArmorPlate}
                  disabled={backpack.armorPlates <= 0 || armor >= maxArmor}
                  className="px-3.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-bold text-xs uppercase transition"
                >
                  Equip
                </button>
                <button
                  onClick={() => onDropItem('armorPlate')}
                  disabled={backpack.armorPlates <= 0}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-500/20 text-slate-400 hover:text-red-400 disabled:opacity-40 transition"
                  title="Drop 1 Plate"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
