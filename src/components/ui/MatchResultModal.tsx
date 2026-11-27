import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { Trophy, Skull, Clock, Target, RotateCcw, Home, Coins } from 'lucide-react';
import { sound } from '../../utils/audio';

export const MatchResultModal: React.FC = () => {
  const { setScreen, matchResult, gameMode } = useGameStore();

  const won = matchResult?.won ?? false;
  const kills = matchResult?.kills ?? 0;
  const time = matchResult?.time ?? 0;
  const placement = matchResult?.placement ?? 1;
  const xp = matchResult?.xpEarned ?? 500;
  const coinsEarned = matchResult?.coinsEarned ?? 200;

  const minutes = Math.floor(time / 60);
  const seconds = time % 60;
  const timeFormatted = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-6 select-none">
      <div
        className={`relative w-full max-w-xl bg-slate-900 border rounded-3xl p-8 text-center shadow-2xl ${
          won ? 'border-amber-500/50 shadow-amber-500/20' : 'border-red-500/50 shadow-red-500/20'
        }`}
      >
        <div
          className={`inline-flex p-4 rounded-2xl mb-4 border ${
            won
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
              : 'bg-red-500/10 border-red-500/30 text-red-400'
          }`}
        >
          {won ? <Trophy className="w-12 h-12" /> : <Skull className="w-12 h-12" />}
        </div>

        <h1
          className={`text-4xl font-black tracking-wider uppercase mb-2 ${
            won ? 'text-amber-400' : 'text-red-500'
          }`}
        >
          {won ? 'BOOYAH! Victory Royale' : 'Operative Eliminated'}
        </h1>
        <p className="text-slate-400 text-sm mb-7">
          {won
            ? 'You outlasted every rival legend on Survival Island.'
            : 'You fell in combat. Collect your match rewards and redeploy.'}
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 mb-8">
          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
            <div className="p-2.5 bg-cyan-500/10 rounded-xl text-cyan-400">
              <Target className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-xl font-black">{kills}</div>
              <div className="text-[11px] text-slate-400 uppercase">Elims</div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
            <div className="p-2.5 bg-amber-500/10 rounded-xl text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-xl font-black">#{placement}</div>
              <div className="text-[11px] text-slate-400 uppercase">Rank</div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3">
            <div className="p-2.5 bg-emerald-500/10 rounded-xl text-emerald-400">
              <Clock className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-xl font-black">{timeFormatted}</div>
              <div className="text-[11px] text-slate-400 uppercase">Survived</div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex items-center space-x-3 sm:col-span-1">
            <div className="p-2.5 bg-purple-500/10 rounded-xl text-purple-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-xl font-black">+{xp}</div>
              <div className="text-[11px] text-slate-400 uppercase">XP</div>
            </div>
          </div>

          <div className="bg-slate-950/60 border border-amber-500/25 rounded-2xl p-4 flex items-center space-x-3 col-span-2">
            <div className="p-2.5 bg-amber-500/15 rounded-xl text-amber-400">
              <Coins className="w-5 h-5" />
            </div>
            <div className="text-left">
              <div className="text-xl font-black text-amber-300">+{coinsEarned}</div>
              <div className="text-[11px] text-slate-400 uppercase">Coins Earned</div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex space-x-4">
          <button
            onClick={() => {
              sound.playClick();
              setScreen(gameMode === 'training' ? 'training' : 'match');
            }}
            className="flex-1 py-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold rounded-xl uppercase tracking-wider flex items-center justify-center space-x-2 transition shadow-lg shadow-cyan-500/20"
          >
            <RotateCcw className="w-5 h-5" />
            <span>Play Again</span>
          </button>

          <button
            onClick={() => {
              sound.playClick();
              setScreen('menu');
            }}
            className="flex-1 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold rounded-xl uppercase tracking-wider flex items-center justify-center space-x-2 transition"
          >
            <Home className="w-5 h-5" />
            <span>Return to Lobby</span>
          </button>
        </div>
      </div>
    </div>
  );
};
