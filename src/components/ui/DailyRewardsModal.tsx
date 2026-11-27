/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useGameStore, DAILY_REWARD_SCHEDULE } from '../../store/gameStore';
import { Coins, Gift, Check, Sparkles, X } from 'lucide-react';

interface DailyRewardsModalProps {
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({ onClose }) => {
  const { dailyReward, claimDailyReward } = useGameStore();
  const [claimedToast, setClaimedToast] = useState<string | null>(null);

  const todayISO = new Date().toISOString().slice(0, 10);
  const alreadyClaimedToday = dailyReward.lastClaimDate === todayISO;

  const handleClaim = () => {
    const res = claimDailyReward();
    if (res.claimed) {
      setClaimedToast(`Claimed +${res.coins} Coins and +${res.xp} XP!`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 select-none">
      <div className="w-full max-w-2xl bg-slate-900 border border-amber-500/40 rounded-3xl p-6 shadow-2xl space-y-5">
        <div className="flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-amber-500/15 border border-amber-400/40 rounded-2xl text-amber-400">
              <Gift className="w-6 h-6" />
            </div>
            <div>
              <div className="text-[10px] font-mono text-amber-400 uppercase tracking-widest">
                Operative Supply Streak
              </div>
              <h2 className="text-xl font-black text-white uppercase">Daily Login Rewards</h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl text-slate-300 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {DAILY_REWARD_SCHEDULE.map((item) => {
            const isCurrent = item.day === dailyReward.streakDay && !alreadyClaimedToday;
            const isPast =
              item.day < dailyReward.streakDay ||
              (alreadyClaimedToday && item.day === (dailyReward.streakDay === 1 ? 7 : dailyReward.streakDay - 1));

            return (
              <div
                key={item.day}
                className={`p-3.5 rounded-2xl border flex flex-col justify-between space-y-2 ${
                  isCurrent
                    ? 'bg-amber-500/15 border-amber-400 ring-1 ring-amber-400/50'
                    : isPast
                    ? 'bg-slate-950/50 border-emerald-500/30 opacity-75'
                    : 'bg-slate-950/70 border-slate-800'
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-mono uppercase">
                  <span className={isCurrent ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                    Day {item.day}
                  </span>
                  {isPast && <Check className="w-3.5 h-3.5 text-emerald-400" />}
                </div>
                <div className="text-xs font-bold text-white">{item.label}</div>
                <div className="flex items-center space-x-1.5 text-amber-400 font-mono text-sm font-black">
                  <Coins className="w-4 h-4" />
                  <span>+{item.coins}</span>
                </div>
                <div className="text-[10px] font-mono text-cyan-400">+{item.xp} XP</div>
              </div>
            );
          })}
        </div>

        {claimedToast && (
          <div className="bg-emerald-500/15 border border-emerald-400/40 rounded-xl px-4 py-2.5 text-emerald-300 text-xs font-mono flex items-center space-x-2">
            <Sparkles className="w-4 h-4" />
            <span>{claimedToast}</span>
          </div>
        )}

        <div className="flex justify-end space-x-3 pt-2">
          <button
            onClick={onClose}
            className="px-5 py-3 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-bold uppercase tracking-wider text-slate-300 transition"
          >
            Close
          </button>
          <button
            onClick={handleClaim}
            disabled={alreadyClaimedToday}
            className={`px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider transition ${
              alreadyClaimedToday
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 shadow-lg shadow-amber-500/25'
            }`}
          >
            {alreadyClaimedToday ? 'Already Claimed Today' : `Claim Day ${dailyReward.streakDay} Drop`}
          </button>
        </div>
      </div>
    </div>
  );
};
