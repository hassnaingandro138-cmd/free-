import React from 'react';
import { useGameStore } from '../../store/gameStore';
import {
  ArrowLeft,
  Volume2,
  Monitor,
  Sliders,
  Smartphone,
  Cpu,
  RotateCcw,
  Maximize2,
  Sun,
} from 'lucide-react';
import { sound } from '../../utils/audio';

export const SettingsModal: React.FC = () => {
  const { setScreen, settings, updateSettings, resetSettings } = useGameStore();

  const toggleFullscreen = () => {
    sound.playClick();
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="relative w-full h-screen overflow-y-auto bg-slate-950 text-white p-6 md:p-12 select-none">
      {/* Header */}
      <div className="flex flex-wrap gap-3 justify-between items-center max-w-4xl mx-auto mb-8">
        <button
          onClick={() => setScreen('menu')}
          className="flex items-center space-x-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl font-medium transition"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Menu</span>
        </button>
        <h1 className="text-xl md:text-2xl font-black tracking-wider text-cyan-400">
          GAME SETTINGS & OPTIMIZATION
        </h1>
        <button
          onClick={resetSettings}
          className="flex items-center space-x-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-bold text-amber-300 transition"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Defaults</span>
        </button>
      </div>

      <div className="max-w-4xl mx-auto space-y-8 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl">
        {/* Hardware Detection Badge */}
        <div className="bg-slate-950/60 border border-cyan-500/30 rounded-xl p-4 flex items-center space-x-4">
          <div className="p-3 bg-cyan-500/10 rounded-xl text-cyan-400">
            <Cpu className="w-6 h-6" />
          </div>
          <div>
            <div className="font-bold text-cyan-400 text-sm">Hardware Optimization Active</div>
            <div className="text-xs text-slate-400">
              Tuned for laptops & integrated GPUs. Use Low preset with Shadows off for highest FPS.
            </div>
          </div>
        </div>

        {/* Graphics Quality Presets */}
        <div className="space-y-4">
          <h3 className="text-lg font-bold flex items-center space-x-2 text-cyan-400">
            <Monitor className="w-5 h-5" />
            <span>Graphics & Display</span>
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {(['very-low', 'low', 'medium', 'high'] as const).map((qual) => (
              <button
                key={qual}
                onClick={() => {
                  sound.playClick();
                  updateSettings({ graphicsQuality: qual });
                }}
                className={`py-3 rounded-xl font-bold uppercase text-xs tracking-wider transition border ${
                  settings.graphicsQuality === qual
                    ? 'bg-cyan-500 border-cyan-400 text-slate-950 shadow-lg shadow-cyan-500/20'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                }`}
              >
                {qual === 'low' ? 'Low (Recommended)' : qual}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {/* Shadows Toggle */}
            <div className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
              <div className="flex items-center space-x-2.5">
                <Sun className="w-4 h-4 text-amber-400" />
                <div>
                  <div className="font-medium text-sm">Dynamic Shadows</div>
                  <div className="text-[11px] text-slate-400">Real-time sun shadow maps</div>
                </div>
              </div>
              <button
                onClick={() => {
                  sound.playClick();
                  updateSettings({ shadowsEnabled: !settings.shadowsEnabled });
                }}
                className={`w-12 h-7 rounded-full transition-colors relative p-1 ${
                  settings.shadowsEnabled ? 'bg-cyan-500' : 'bg-slate-800'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-slate-950 transition-transform ${
                    settings.shadowsEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            {/* Fullscreen */}
            <div className="flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl p-3.5">
              <div className="flex items-center space-x-2.5">
                <Maximize2 className="w-4 h-4 text-cyan-400" />
                <div>
                  <div className="font-medium text-sm">Fullscreen Mode</div>
                  <div className="text-[11px] text-slate-400">Immersive full viewport display</div>
                </div>
              </div>
              <button
                onClick={toggleFullscreen}
                className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-xs font-bold uppercase text-cyan-300 transition"
              >
                Toggle
              </button>
            </div>
          </div>

          {/* FOV Slider */}
          <div>
            <div className="flex justify-between text-sm mb-2 text-slate-300">
              <span>Field of View (FOV)</span>
              <span className="font-mono text-cyan-400">{settings.fov}°</span>
            </div>
            <input
              type="range"
              min="60"
              max="100"
              step="1"
              value={settings.fov}
              onChange={(e) => updateSettings({ fov: parseInt(e.target.value, 10) })}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          {/* FPS Toggle */}
          <div className="flex items-center justify-between pt-2">
            <div>
              <div className="font-medium">Live FPS & Performance Monitor</div>
              <div className="text-xs text-slate-400">Display current FPS on game HUD</div>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                updateSettings({ showFPS: !settings.showFPS });
              }}
              className={`w-14 h-8 rounded-full transition-colors relative p-1 ${
                settings.showFPS ? 'bg-cyan-500' : 'bg-slate-800'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-slate-950 transition-transform ${
                  settings.showFPS ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        {/* Audio Volumes */}
        <div className="space-y-4 pt-4 border-t border-slate-800">
          <h3 className="text-lg font-bold flex items-center space-x-2 text-cyan-400">
            <Volume2 className="w-5 h-5" />
            <span>Audio Settings</span>
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <div className="flex justify-between text-xs mb-2 text-slate-300">
                <span>Master Volume</span>
                <span className="font-mono text-cyan-400">{Math.round(settings.masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.masterVolume}
                onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2 text-slate-300">
                <span>Lobby Music</span>
                <span className="font-mono text-cyan-400">{Math.round(settings.musicVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.musicVolume}
                onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs mb-2 text-slate-300">
                <span>Sound Effects (SFX)</span>
                <span className="font-mono text-cyan-400">{Math.round(settings.sfxVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={settings.sfxVolume}
                onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value) })}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Controls & Sensitivity */}
        <div className="space-y-5 pt-4 border-t border-slate-800">
          <h3 className="text-lg font-bold flex items-center space-x-2 text-cyan-400">
            <Sliders className="w-5 h-5" />
            <span>Controls & Camera Sensitivity</span>
          </h3>

          <div>
            <div className="flex justify-between text-sm mb-2 text-slate-300">
              <span>Mouse / Look Sensitivity</span>
              <span className="font-mono text-cyan-400">{settings.sensitivity.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="3.0"
              step="0.1"
              value={settings.sensitivity}
              onChange={(e) => updateSettings({ sensitivity: parseFloat(e.target.value) })}
              className="w-full accent-cyan-400 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center space-x-3">
              <Smartphone className="w-5 h-5 text-cyan-400" />
              <div>
                <div className="font-medium">Mobile Touch Controls Overlay</div>
                <div className="text-xs text-slate-400">
                  Show virtual joystick, drop, jump, sprint, fire, aim, reload & heal buttons
                </div>
              </div>
            </div>
            <button
              onClick={() => {
                sound.playClick();
                updateSettings({ mobileControls: !settings.mobileControls });
              }}
              className={`w-14 h-8 rounded-full transition-colors relative p-1 ${
                settings.mobileControls ? 'bg-cyan-500' : 'bg-slate-800'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full bg-slate-950 transition-transform ${
                  settings.mobileControls ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
