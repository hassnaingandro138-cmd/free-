/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useGameStore } from './store/gameStore';
import { MainMenu } from './components/ui/MainMenu';
import { CharacterSelect } from './components/ui/CharacterSelect';
import { WeaponCollection } from './components/ui/WeaponCollection';
import { SettingsModal } from './components/ui/SettingsModal';
import { StatisticsModal } from './components/ui/StatisticsModal';
import { MissionsModal } from './components/ui/MissionsModal';
import { MultiplayerLobby } from './components/ui/MultiplayerLobby';
import { GameCanvas } from './components/game/GameCanvas';
import { MatchResultModal } from './components/ui/MatchResultModal';

export default function App() {
  const currentScreen = useGameStore((state) => state.currentScreen);
  const matchRunId = useGameStore((state) => state.matchRunId);
  const inMatchView = currentScreen === 'training' || currentScreen === 'match' || currentScreen === 'result';

  return (
    <div className="w-full h-screen overflow-hidden bg-slate-950 text-white font-sans">
      {currentScreen === 'menu' && <MainMenu />}
      {currentScreen === 'character-select' && <CharacterSelect />}
      {currentScreen === 'weapon-collection' && <WeaponCollection />}
      {currentScreen === 'inventory' && <CharacterSelect />}
      {currentScreen === 'missions' && <MissionsModal />}
      {currentScreen === 'statistics' && <StatisticsModal />}
      {currentScreen === 'settings' && <SettingsModal />}
      {currentScreen === 'multiplayer-lobby' && <MultiplayerLobby />}
      {inMatchView && <GameCanvas key={matchRunId} />}
      {currentScreen === 'result' && <MatchResultModal />}
    </div>
  );
}
