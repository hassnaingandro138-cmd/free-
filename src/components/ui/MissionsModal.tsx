import React from 'react';
import { useGameStore } from '../../store/gameStore';
import { ArrowLeft, Award, CheckCircle2, Circle } from 'lucide-react';
import { sound } from '../../utils/audio';

export const MissionsModal: React.FC = () => {
  const { setScreen, missions, completeMission } = useGameStore();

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
        <h1 className="text-2xl font-black tracking-wider text-cyan-400">DAILY MISSIONS & CHALLENGES</h1>
        <div className="w-24" />
      </div>

      <div className="max-w-4xl mx-auto space-y-4">
        {missions.map((mission) => {
          const percent = Math.min(100, Math.round((mission.progress / mission.target) * 100));

          return (
            <div
              key={mission.id}
              className={`bg-slate-900/80 border rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0 transition ${
                mission.completed ? 'border-emerald-500/30 bg-emerald-950/10' : 'border-slate-800'
              }`}
            >
              <div className="flex items-start space-x-4">
                <div className={`p-3 rounded-xl border ${mission.completed ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' : 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'}`}>
                  {mission.completed ? <CheckCircle2 className="w-6 h-6" /> : <Circle className="w-6 h-6" />}
                </div>
                <div>
                  <h3 className="text-lg font-bold">{mission.title}</h3>
                  <p className="text-slate-400 text-sm mb-3">{mission.description}</p>
                  <div className="flex items-center space-x-4 text-xs font-mono">
                    <span className="text-slate-400">Progress: {mission.progress} / {mission.target}</span>
                    <span className="text-cyan-400">Reward: +{mission.rewardXP} XP</span>
                  </div>
                </div>
              </div>

              <div>
                {mission.completed ? (
                  <span className="px-6 py-2.5 bg-emerald-500/20 border border-emerald-500/50 text-emerald-400 font-bold rounded-xl text-sm flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Completed</span>
                  </span>
                ) : (
                  <button
                    onClick={() => {
                      sound.playClick();
                      completeMission(mission.id);
                    }}
                    className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition shadow-lg shadow-cyan-500/20"
                  >
                    Claim Reward
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
