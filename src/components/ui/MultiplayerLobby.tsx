import React, { useState } from 'react';
import { useGameStore } from '../../store/gameStore';
import { ArrowLeft, Users, Play, Copy, Check, Plus, LogIn } from 'lucide-react';
import { sound } from '../../utils/audio';

export const MultiplayerLobby: React.FC = () => {
  const { setScreen, setGameMode, roomCode, setRoomCode, roomPlayers, setRoomPlayers } = useGameStore();
  const [inputCode, setInputCode] = useState('');
  const [copied, setCopied] = useState(false);

  const handleCreateRoom = () => {
    sound.playClick();
    const code = 'SX-' + Math.floor(1000 + Math.random() * 9000);
    setRoomCode(code);
    setRoomPlayers([
      { id: 'p1', name: 'Player One (Host)', ready: true },
      { id: 'p2', name: 'SurvivalBot_Multi_1', ready: true },
    ]);
  };

  const handleJoinRoom = () => {
    if (!inputCode.trim()) return;
    sound.playClick();
    setRoomCode(inputCode.trim().toUpperCase());
    setRoomPlayers([
      { id: 'p1', name: 'Room Host', ready: true },
      { id: 'p2', name: 'Player One (You)', ready: true },
    ]);
  };

  const handleStartMatch = () => {
    sound.playClick();
    setGameMode('multiplayer');
    setScreen('match');
  };

  const handleCopyCode = () => {
    if (!roomCode) return;
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
        <h1 className="text-2xl font-black tracking-wider text-cyan-400">MULTIPLAYER TACTICAL ROOMS</h1>
        <div className="w-24" />
      </div>

      <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Create / Join Actions */}
        <div className="space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold flex items-center space-x-2 text-cyan-400">
              <Plus className="w-5 h-5" />
              <span>Create Private Room</span>
            </h3>
            <p className="text-slate-400 text-sm">Host a private match and invite your squad using a secure room code.</p>
            <button
              onClick={handleCreateRoom}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 font-bold tracking-wider uppercase rounded-xl transition shadow-lg shadow-cyan-500/20"
            >
              Create Room
            </button>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold flex items-center space-x-2 text-cyan-400">
              <LogIn className="w-5 h-5" />
              <span>Join Room</span>
            </h3>
            <p className="text-slate-400 text-sm">Enter a 6-character room code provided by your squad host.</p>
            <div className="flex space-x-3">
              <input
                type="text"
                placeholder="e.g. SX-4829"
                value={inputCode}
                onChange={(e) => setInputCode(e.target.value)}
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-white font-mono focus:outline-none focus:border-cyan-400 uppercase"
              />
              <button
                onClick={handleJoinRoom}
                className="px-6 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 font-bold rounded-xl transition"
              >
                Join
              </button>
            </div>
          </div>
        </div>

        {/* Room Status & Players */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold flex items-center space-x-2 text-cyan-400">
                <Users className="w-5 h-5" />
                <span>Squad Lobby</span>
              </h3>
              {roomCode && (
                <div className="flex items-center space-x-2 bg-slate-950 px-3 py-1.5 rounded-lg border border-cyan-500/30">
                  <span className="font-mono text-cyan-400 text-sm">{roomCode}</span>
                  <button onClick={handleCopyCode} className="text-slate-400 hover:text-white transition">
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            <div className="space-y-3 mb-6">
              {roomPlayers.map((player) => (
                <div key={player.id} className="flex justify-between items-center bg-slate-950/60 border border-slate-800 px-4 py-3 rounded-xl">
                  <span className="font-medium text-sm">{player.name}</span>
                  <span className={`text-xs font-mono px-2.5 py-1 rounded-full ${player.ready ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'}`}>
                    {player.ready ? 'Ready' : 'Not Ready'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleStartMatch}
            disabled={!roomCode}
            className={`w-full py-4 rounded-xl font-black tracking-wider uppercase flex items-center justify-center space-x-3 transition ${
              roomCode
                ? 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-xl shadow-cyan-500/25'
                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Start Match</span>
          </button>
        </div>
      </div>
    </div>
  );
};
