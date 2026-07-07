/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ThemeId, Alarm, TabId, ClockType } from './types';
import { THEMES } from './utils/themes';
import { synth } from './utils/audio';

// Components
import AnalogClock from './components/AnalogClock';
import DigitalClock from './components/DigitalClock';
import BinaryClock from './components/BinaryClock';
import AlarmManager from './components/AlarmManager';
import StopwatchManager from './components/StopwatchManager';
import IntervalTimer from './components/IntervalTimer';
import WellnessWaves from './components/WellnessWaves';
import HapticMetronome from './components/HapticMetronome';

// Lucide Icons
import { 
  Clock, 
  Bell, 
  Timer, 
  Flame, 
  Moon, 
  Music, 
  WifiOff, 
  Sparkles, 
  Activity, 
  Smartphone,
  Eye,
  EyeOff,
  VolumeX,
  Volume2
} from 'lucide-react';

export default function App() {
  // Theme and Layout States
  const [activeTheme, setActiveTheme] = useState<ThemeId>('bold');
  const [activeTab, setActiveTab] = useState<TabId>('clock');
  const [clockType, setClockType] = useState<ClockType>('analog');

  // Clock Toggles
  const [tickingSound, setTickingSound] = useState(false);
  const [showAnalogTicks, setShowAnalogTicks] = useState(true);

  // Alarms State (seeded with standard elegant defaults if empty)
  const [alarms, setAlarms] = useState<Alarm[]>([]);
  const [activeAlarm, setActiveAlarm] = useState<Alarm | null>(null);

  const lastTriggeredMinRef = useRef<string>('');
  const currentTheme = THEMES[activeTheme];

  // 1. Load Alarms & Theme from LocalStorage on mount
  useEffect(() => {
    // Theme
    const storedTheme = localStorage.getItem('premium_clock_theme') as ThemeId;
    if (storedTheme && THEMES[storedTheme]) {
      setActiveTheme(storedTheme);
    }

    // Alarms
    const storedAlarms = localStorage.getItem('premium_clock_alarms');
    if (storedAlarms) {
      try {
        setAlarms(JSON.parse(storedAlarms));
      } catch (e) {
        seedDefaultAlarms();
      }
    } else {
      seedDefaultAlarms();
    }
  }, []);

  const seedDefaultAlarms = () => {
    const defaults: Alarm[] = [
      {
        id: 'default-1',
        time: '07:00',
        label: 'Gimnasio & Enfoque',
        active: true,
        days: [1, 2, 3, 4, 5], // Lunes a Viernes
        soundType: 'chime',
        puzzleType: 'math',
        puzzleDifficulty: 'easy',
        snoozeCount: 0,
      },
      {
        id: 'default-2',
        time: '08:30',
        label: 'Meditación Fin de Semana',
        active: false,
        days: [0, 6], // Sábado y Domingo
        soundType: 'zen',
        puzzleType: 'memory',
        puzzleDifficulty: 'medium',
        snoozeCount: 0,
      }
    ];
    setAlarms(defaults);
    localStorage.setItem('premium_clock_alarms', JSON.stringify(defaults));
  };

  // 2. Alarm Listener Loop (Runs every second, works regardless of the active tab)
  useEffect(() => {
    const interval = setInterval(() => {
      if (activeAlarm) return; // already ringing, don't interrupt

      const now = new Date();
      const hStr = now.getHours().toString().padStart(2, '0');
      const mStr = now.getMinutes().toString().padStart(2, '0');
      const timeStr = `${hStr}:${mStr}`;

      // Prevent firing twice in the same minute
      if (timeStr === lastTriggeredMinRef.current) return;

      const currentDay = now.getDay(); // 0 is Sunday, 1 is Monday, etc.

      const matched = alarms.find(alarm => {
        if (!alarm.active) return false;
        if (alarm.time !== timeStr) return false;
        // Verify day match
        return alarm.days.length === 0 || alarm.days.includes(currentDay);
      });

      if (matched) {
        lastTriggeredMinRef.current = timeStr;
        setActiveAlarm(matched);
        synth.startAlarmLoop(matched.soundType);
        
        // Vibrate on trigger
        if (navigator.vibrate) {
          navigator.vibrate([300, 100, 300, 100, 300]);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [alarms, activeAlarm]);

  // Handler to switch themes
  const handleThemeChange = (themeId: ThemeId) => {
    setActiveTheme(themeId);
    localStorage.setItem('premium_clock_theme', themeId);
    
    // Quick micro-vibration feel
    if (navigator.vibrate) {
      navigator.vibrate(20);
    }
  };

  const playTickerClick = () => {
    synth.playTick('click');
  };

  return (
    <div 
      id="app-root-wrapper"
      className={`min-h-screen w-full flex flex-col justify-between transition-all duration-500 font-sans p-2 sm:p-4 ${currentTheme.bg}`}
    >
      {/* HEADER BAR */}
      <header id="app-header-bar" className="w-full max-w-lg mx-auto flex items-center justify-between py-2.5 px-3 border-b border-neutral-500/10 mb-4">
        {/* Brand Title */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500 shadow-md">
            <Activity size={16} className="animate-pulse" />
          </div>
          <div>
            <h1 className="text-sm font-bold font-mono tracking-tight leading-none text-white">Cronos Premium</h1>
            <span className="text-[9px] font-bold text-green-500 tracking-wider flex items-center gap-1 mt-0.5">
              <WifiOff size={8} />
              100% OFFLINE AUTÓNOMO
            </span>
          </div>
        </div>

        {/* Theme select spots */}
        <div className="flex gap-2 items-center">
          {Object.values(THEMES).map((t) => {
            const isSelected = activeTheme === t.id;
            // Extract colors for theme selectors preview
            const themeDots: Record<ThemeId, string> = {
              oled: 'bg-neutral-900 border-white/20',
              cyber: 'bg-cyan-500 border-pink-500',
              copper: 'bg-amber-600 border-stone-800',
              minimal: 'bg-[#bc6c25] border-stone-300',
              space: 'bg-purple-600 border-indigo-900',
              bold: 'bg-[#C5A059] border-neutral-800'
            };

            return (
              <button
                key={t.id}
                onClick={() => handleThemeChange(t.id)}
                title={t.name}
                className={`w-5.5 h-5.5 rounded-full border-2 transition-all cursor-pointer ${
                  themeDots[t.id]
                } ${isSelected ? 'scale-125 ring-2 ring-red-500' : 'opacity-60 hover:opacity-100'}`}
              />
            );
          })}
        </div>
      </header>

      {/* CORE DISPLAY STAGE */}
      <main id="app-main-stage" className="flex-1 w-full max-w-lg mx-auto flex flex-col justify-center py-2">
        
        {/* Render alarms ringing gameplay overlay as priority if triggered */}
        {activeAlarm ? (
          <AlarmManager 
            theme={currentTheme}
            activeAlarm={activeAlarm}
            setActiveAlarm={setActiveAlarm}
            alarms={alarms}
            setAlarms={setAlarms}
          />
        ) : (
          <div className="w-full">
            {/* TAB CONTENT: CLOCK */}
            {activeTab === 'clock' && (
              <div className="space-y-4">
                {/* Clock Face selectors (Analog, Digital, Binary) */}
                <div className="flex justify-center gap-1 bg-neutral-500/5 border border-neutral-500/10 p-1 rounded-2xl max-w-xs mx-auto">
                  {(['analog', 'digital', 'binary'] as ClockType[]).map((type) => {
                    const isSelected = clockType === type;
                    return (
                      <button
                        key={type}
                        onClick={() => setClockType(type)}
                        className={`flex-1 py-1.5 rounded-xl text-[10px] font-bold font-mono uppercase tracking-wider transition-all cursor-pointer ${
                          isSelected 
                            ? currentTheme.primaryButton
                            : 'opacity-50 text-neutral-400 hover:opacity-85'
                        }`}
                      >
                        {type === 'analog' ? 'Análogo' : type === 'digital' ? 'Digital' : 'Binario'}
                      </button>
                    );
                  })}
                </div>

                {/* Main Render Section */}
                {clockType === 'analog' && (
                  <AnalogClock 
                    theme={currentTheme}
                    showTicks={showAnalogTicks}
                    tickingSound={tickingSound}
                    onTick={playTickerClick}
                  />
                )}
                {clockType === 'digital' && (
                  <DigitalClock 
                    theme={currentTheme}
                    tickingSound={tickingSound}
                    onTick={playTickerClick}
                  />
                )}
                {clockType === 'binary' && (
                  <BinaryClock 
                    theme={currentTheme}
                    tickingSound={tickingSound}
                    onTick={playTickerClick}
                  />
                )}

                {/* Clock Face custom indicators toggles */}
                <div className="flex justify-center gap-4 py-2 text-xs font-semibold opacity-70">
                  <button 
                    onClick={() => setTickingSound(!tickingSound)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-500/10 ${
                      tickingSound ? `${currentTheme.accent} font-bold bg-neutral-500/5` : 'text-neutral-400'
                    }`}
                  >
                    {tickingSound ? <Volume2 size={13} /> : <VolumeX size={13} />}
                    Tictac: {tickingSound ? 'ON' : 'OFF'}
                  </button>

                  {clockType === 'analog' && (
                    <button 
                      onClick={() => setShowAnalogTicks(!showAnalogTicks)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-neutral-500/10 ${
                        showAnalogTicks ? `${currentTheme.accent} font-bold bg-neutral-500/5` : 'text-neutral-400'
                      }`}
                    >
                      {showAnalogTicks ? <Eye size={13} /> : <EyeOff size={13} />}
                      Divisiones: {showAnalogTicks ? 'SÍ' : 'NO'}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* TAB CONTENT: ALARMS */}
            {activeTab === 'alarms' && (
              <AlarmManager 
                theme={currentTheme}
                activeAlarm={null}
                setActiveAlarm={setActiveAlarm}
                alarms={alarms}
                setAlarms={setAlarms}
              />
            )}

            {/* TAB CONTENT: STOPWATCH */}
            {activeTab === 'stopwatch' && (
              <StopwatchManager theme={currentTheme} />
            )}

            {/* TAB CONTENT: INTERVAL TIMER */}
            {activeTab === 'timer' && (
              <IntervalTimer theme={currentTheme} />
            )}

            {/* TAB CONTENT: ZEN WAVES */}
            {activeTab === 'waves' && (
              <WellnessWaves theme={currentTheme} />
            )}

            {/* TAB CONTENT: METRONOME */}
            {activeTab === 'metronome' && (
              <HapticMetronome theme={currentTheme} />
            )}
          </div>
        )}
      </main>

      {/* FOOTER TAB BAR NAVIGATION */}
      <footer id="app-footer-nav" className="w-full max-w-lg mx-auto py-1 border-t border-neutral-500/10 mt-4">
        <nav className="flex justify-between items-center px-1">
          {[
            { id: 'clock', label: 'Reloj', icon: <Clock size={18} /> },
            { id: 'alarms', label: 'Alarmas', icon: <Bell size={18} />, badge: alarms.filter(a => a.active).length },
            { id: 'stopwatch', label: 'Crono', icon: <Timer size={18} /> },
            { id: 'timer', label: 'Intervalo', icon: <Flame size={18} /> },
            { id: 'waves', label: 'Zen', icon: <Moon size={18} /> },
            { id: 'metronome', label: 'Ritmo', icon: <Music size={18} /> }
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (navigator.vibrate) navigator.vibrate(12); // subtle haptic tap
                }}
                className={`relative flex flex-col items-center flex-1 py-2 rounded-xl transition-all duration-300 cursor-pointer ${
                  isActive 
                    ? `${currentTheme.accent} scale-105 font-extrabold` 
                    : 'text-neutral-500 hover:text-neutral-300'
                }`}
              >
                {/* Badge for active alarms */}
                {tab.badge && tab.badge > 0 ? (
                  <span className="absolute top-1.5 right-4 bg-red-600 text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center border border-black animate-pulse z-10">
                    {tab.badge}
                  </span>
                ) : null}

                {/* Tab icon */}
                <div className={`transition-all duration-300 ${isActive ? 'scale-110' : ''}`}>
                  {tab.icon}
                </div>

                {/* Tab label */}
                <span className="text-[9px] font-medium font-mono mt-1 tracking-tight">
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </footer>
    </div>
  );
}
