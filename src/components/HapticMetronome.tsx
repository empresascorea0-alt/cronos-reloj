/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ThemeConfig } from '../types';
import { Play, Pause, Plus, Minus, Music, Disc } from 'lucide-react';
import { synth } from '../utils/audio';

interface HapticMetronomeProps {
  theme: ThemeConfig;
}

export default function HapticMetronome({ theme }: HapticMetronomeProps) {
  const [bpm, setBpm] = useState(120);
  const [beatsPerMeasure, setBeatsPerMeasure] = useState(4);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);

  // BPM Tapper states
  const [tapTimes, setTapTimes] = useState<number[]>([]);
  const [estimatedBpm, setEstimatedBpm] = useState<number | null>(null);

  const timerRef = useRef<number | null>(null);
  const currentBeatRef = useRef<number>(0);

  // Standard tempo names
  const getTempoName = (currentBpm: number) => {
    if (currentBpm < 60) return 'Grave / Largo (Muy lento)';
    if (currentBpm < 76) return 'Adagio (Lento y majestuoso)';
    if (currentBpm < 108) return 'Andante (A paso tranquilo)';
    if (currentBpm < 120) return 'Moderato (Moderado)';
    if (currentBpm < 156) return 'Allegro (Rápido y alegre)';
    if (currentBpm < 176) return 'Vivace (Rápido y vivo)';
    return 'Presto (Extremadamente veloz)';
  };

  const handleStartStop = () => {
    setIsRunning(!isRunning);
    setCurrentBeat(0);
    currentBeatRef.current = 0;
  };

  useEffect(() => {
    if (isRunning) {
      const intervalMs = (60 / bpm) * 1000;
      
      const tick = () => {
        const beatNum = currentBeatRef.current;
        const isFirstBeat = beatNum === 0;

        // Sound tick (pitch variation for downbeat)
        if (isFirstBeat) {
          synth.playTick('metal'); // metal click for beat 1
        } else {
          synth.playTick('wood'); // wood tick for other beats
        }

        // Phone physical haptic vibration if enabled
        if (vibrationEnabled && navigator.vibrate) {
          navigator.vibrate(isFirstBeat ? 60 : 30);
        }

        // UI update
        setCurrentBeat(beatNum);

        // Progress beat index
        currentBeatRef.current = (beatNum + 1) % beatsPerMeasure;
      };

      // Trigger first beat immediately
      tick();

      timerRef.current = window.setInterval(tick, intervalMs);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [isRunning, bpm, beatsPerMeasure, vibrationEnabled]);

  // Tap tempo logic
  const handleTapTempo = () => {
    const now = Date.now();
    const newTapTimes = [...tapTimes, now].slice(-5); // keep last 5 taps
    setTapTimes(newTapTimes);

    // Play tactile click
    synth.playTick('click');
    if (vibrationEnabled && navigator.vibrate) {
      navigator.vibrate(20);
    }

    if (newTapTimes.length > 1) {
      // Calculate intervals
      const intervals: number[] = [];
      for (let i = 1; i < newTapTimes.length; i++) {
        intervals.push(newTapTimes[i] - newTapTimes[i - 1]);
      }
      
      // Calculate average interval in ms
      const avgInterval = intervals.reduce((sum, item) => sum + item, 0) / intervals.length;
      
      // Only estimate if taps are reasonably close (under 2 seconds apart = 30 BPM)
      if (avgInterval <= 2000) {
        const calculatedBpm = Math.round(60000 / avgInterval);
        setBpm(Math.min(240, Math.max(30, calculatedBpm)));
        setEstimatedBpm(calculatedBpm);
      }
    }
  };

  const handleResetTaps = () => {
    setTapTimes([]);
    setEstimatedBpm(null);
  };

  return (
    <div id="metronome-tab" className="py-2 px-4 max-w-md mx-auto space-y-4">
      {/* Title */}
      <div className="text-center space-y-1">
        <h2 className="text-xs tracking-widest font-mono uppercase opacity-50">
          Metrónomo Háptico Premium
        </h2>
        <p className="text-[10px] opacity-60">Siente el pulso en tu mano con vibración física del teléfono</p>
      </div>

      {/* BPM Dial Dashboard */}
      <div className={`p-5 rounded-3xl border ${theme.border} ${theme.cardBg} text-center space-y-4`}>
        <div className="space-y-1">
          <div className="text-5xl font-mono font-bold text-red-500 tracking-tight">
            {bpm} <span className="text-sm font-sans text-neutral-400 font-bold">BPM</span>
          </div>
          <p className="text-[10px] font-semibold text-neutral-400 capitalize">
            {getTempoName(bpm)}
          </p>
        </div>

        {/* Beats Visual Dots Tracker */}
        <div className="flex justify-center gap-2.5 py-1">
          {Array.from({ length: beatsPerMeasure }).map((_, idx) => {
            const isActive = isRunning && currentBeat === idx;
            const isFirst = idx === 0;

            return (
              <div 
                key={idx}
                className={`w-5 h-5 rounded-full transition-all duration-150 flex items-center justify-center border ${
                  isActive
                    ? isFirst 
                      ? 'bg-red-500 border-red-400 scale-125 shadow-[0_0_10px_rgba(239,68,68,0.7)]' 
                      : 'bg-amber-500 border-amber-400 scale-115 shadow-[0_0_8px_rgba(245,158,11,0.6)]'
                    : 'bg-neutral-500/10 border-neutral-500/20'
                }`}
              >
                {/* Micro accent numbers */}
                <span className={`text-[8px] font-mono font-bold ${isActive ? 'text-black' : 'opacity-30'}`}>
                  {idx + 1}
                </span>
              </div>
            );
          })}
        </div>

        {/* Incremental Speed Controllers */}
        <div className="flex justify-between items-center px-4">
          <button
            onClick={() => setBpm(b => Math.max(30, b - 1))}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${theme.secondaryButton}`}
          >
            <Minus size={16} />
          </button>
          
          <input
            type="range"
            min="30"
            max="240"
            value={bpm}
            onChange={(e) => setBpm(parseInt(e.target.value))}
            className="flex-1 mx-4 accent-red-500 h-1 bg-neutral-500/20 rounded-lg appearance-none cursor-pointer"
          />

          <button
            onClick={() => setBpm(b => Math.min(240, b + 1))}
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${theme.secondaryButton}`}
          >
            <Plus size={16} />
          </button>
        </div>

        {/* Measure Selectors & Vibration Toggles */}
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="flex flex-col text-left gap-1">
            <span className="text-[10px] opacity-50 uppercase font-bold">Compás</span>
            <select
              value={beatsPerMeasure}
              onChange={(e) => setBeatsPerMeasure(parseInt(e.target.value))}
              className="bg-black/20 p-2 rounded-xl text-xs border border-neutral-500/10 text-neutral-200"
            >
              <option value="2">2/4 (Marcha)</option>
              <option value="3">3/4 (Vals)</option>
              <option value="4">4/4 (Estándar)</option>
              <option value="5">5/4 (Complejo)</option>
              <option value="6">6/8 (Balada)</option>
              <option value="8">8/8 (Doble)</option>
            </select>
          </div>

          <div className="flex flex-col text-left gap-1">
            <span className="text-[10px] opacity-50 uppercase font-bold">Vibración Háptica</span>
            <button
              onClick={() => setVibrationEnabled(!vibrationEnabled)}
              className={`p-2 rounded-xl text-xs font-bold transition-all border ${
                vibrationEnabled 
                  ? 'bg-red-500/10 border-red-500/20 text-red-400' 
                  : 'bg-neutral-500/5 border-neutral-500/5 text-neutral-500'
              }`}
            >
              {vibrationEnabled ? 'Vibrar: SÍ' : 'Silenciar Háptica'}
            </button>
          </div>
        </div>

        {/* Primary Start Play Button */}
        <button
          onClick={handleStartStop}
          className={`w-full py-3 rounded-2xl flex items-center justify-center gap-1.5 font-bold text-xs transition-all shadow-md ${
            isRunning 
              ? 'bg-amber-600 hover:bg-amber-500 text-stone-950 shadow-amber-500/15' 
              : 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/15'
          }`}
        >
          {isRunning ? <Pause size={14} /> : <Play size={14} />}
          {isRunning ? 'Detener Pulso' : 'Comenzar Pulso'}
        </button>
      </div>

      {/* BPM TAPPER PAD */}
      <div className={`p-4 rounded-3xl border border-dashed ${theme.border} text-center space-y-3 bg-neutral-500/5`}>
        <span className="text-[10px] tracking-widest font-mono uppercase opacity-50 block">Estimador de Tempo (Tap BPM)</span>
        <p className="text-[10px] opacity-60">Escucha un ritmo y toca este botón repetidamente a la par de la música:</p>
        
        <div className="flex gap-2">
          {/* Active Tapper Button */}
          <button
            onClick={handleTapTempo}
            className="flex-1 py-7 bg-red-600/10 hover:bg-red-600/20 text-red-500 hover:text-red-400 border border-red-500/30 active:scale-95 transition-all rounded-2xl font-bold flex flex-col items-center justify-center gap-1.5 cursor-pointer select-none"
          >
            <Disc size={24} className="animate-pulse" />
            <span className="text-xs uppercase tracking-wider font-mono">Tocar Ritmo</span>
          </button>
          
          {/* Status and resets */}
          {estimatedBpm && (
            <div className="w-1/3 flex flex-col justify-center items-center p-2 rounded-2xl bg-black/25 border border-neutral-500/10 font-mono text-center">
              <span className="text-[8px] opacity-50 block uppercase font-bold">Último</span>
              <span className="text-lg font-bold text-red-400">{estimatedBpm}</span>
              <span className="text-[8px] opacity-40 block">BPM</span>
              
              <button 
                onClick={handleResetTaps}
                className="text-[9px] underline opacity-60 mt-2 text-white hover:text-red-500 font-sans"
              >
                Limpiar
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
