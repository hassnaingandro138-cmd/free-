import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { ArrowLeft, Trophy, Crosshair, Skull, Clock, Target, Award } from 'lucide-react';

export const StatisticsModal: React.FC = () => {
  const { setScreen, stats } = useGameStore();

  const winRate = stats.matchesPlayed > 0 ? Math.round((stats.wins / stats.matchesPlayed) * 100) : 0;
  const kdRatio = stats.deaths > 0 ? (stats.kills / stats.deaths).toFixed(2) : stats.kills.toFixed(2);
  const survivalHours = (stats.totalSurvivalTime / 3600).toFixed(1);

  return (
    <div className="relative w-full h-screen overflow-y-auto bg-slate-950 text-white p-6 md:p-12 select-none">
      {/* Header */}
      <div className="flex justify-between items-center max-w-4xl mx-auto mb-10">
        <button
          onClick={() => setScreen('menu')}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl font-medium transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Menu</span>
        </button>
        <h1 className="text-2xl font-black tracking-wider text-cyan-400">OPERATIVE STATISTICS & PROFILE</h1>
        <div className="w-24" />
      </div>

      <div className="max-w-4xl mx-auto space-y-6">
        {/* Profile Card Banner */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-8 flex flex-col md:flex-row justify-between items-center shadow-xl">
          <div className="flex items-center space-x-6 mb-6 md:mb-0">
            <div className="w-20 h-20 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center font-black text-3xl shadow-lg shadow-cyan-500/30">
              SX
            </div>
            <div>
              <div className="text-cyan-400 font-mono text-sm">OPERATIVE RANK #{stats.level}</div>
              <h2 className="text-3xl font-black tracking-wider">ELITE SURVIVOR</h2>
              <div className="text-slate-400 text-sm mt-1">Total Experience: {stats.xp} XP</div>
            </div>
          </div>

          <div className="flex space-x-4">
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-6 py-4 text-center">
              <div className="text-2xl font-black text-cyan-400">{winRate}%</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">Win Rate</div>
            </div>
            <div className="bg-slate-950/60 border border-slate-800 rounded-xl px-6 py-4 text-center">
              <div className="text-2xl font-black text-amber-400">{kdRatio}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider mt-1">K/D Ratio</div>
            </div>
          </div>
        </div>

        {/* Detailed Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400">
              <Trophy className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-black">{stats.wins}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Matches Won</div>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Target className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-black">{stats.matchesPlayed}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Matches Played</div>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
              <Skull className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-black">{stats.kills}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Total Eliminations</div>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <Crosshair className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-black">{stats.headshots}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Headshot Kills</div>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <Clock className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-black">{survivalHours}h</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Survival Time</div>
            </div>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex items-center space-x-4">
            <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
              <Award className="w-8 h-8" />
            </div>
            <div>
              <div className="text-2xl font-black">{stats.deaths}</div>
              <div className="text-xs text-slate-400 uppercase tracking-wider">Total Deaths</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
