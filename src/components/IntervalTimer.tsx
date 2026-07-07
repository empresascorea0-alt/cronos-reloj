/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ThemeConfig } from '../types';
import { Play, Pause, RotateCcw, Flame, Sparkles, RefreshCw } from 'lucide-react';
import { synth } from '../utils/audio';

interface IntervalTimerProps {
  theme: ThemeConfig;
}

export default function IntervalTimer({ theme }: IntervalTimerProps) {
  // Config states
  const [workTime, setWorkTime] = useState(25 * 60); // default 25m
  const [restTime, setRestTime] = useState(5 * 60); // default 5m
  const [totalRounds, setTotalRounds] = useState(4);

  // Live timer states
  const [round, setRound] = useState(1);
  const [mode, setMode] = useState<'work' | 'rest' | 'idle' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [ticking, setTicking] = useState(true);

  const timerRef = useRef<number | null>(null);

  // Set default configurations
  const handleQuickSet = (workM: number, restM: number, rounds: number) => {
    setIsRunning(false);
    setWorkTime(workM * 60);
    setRestTime(restM * 60);
    setTotalRounds(rounds);
    setTimeLeft(workM * 60);
    setRound(1);
    setMode('idle');
  };

  useEffect(() => {
    if (isRunning) {
      if (mode === 'idle') setMode('work');

      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // End of active state
            if (mode === 'work') {
              // Transition to Rest
              synth.playBeep(880, 0.4, 0.25, 'triangle');
              setTimeout(() => synth.playBeep(1100, 0.5, 0.25, 'sine'), 150);
              
              if (round < totalRounds) {
                setMode('rest');
                return restTime;
              } else {
                // Done!
                setIsRunning(false);
                setMode('finished');
                synth.startAlarmLoop('chime');
                setTimeout(() => synth.stopAlarmLoop(), 4000); // Ring for 4s
                return 0;
              }
            } else if (mode === 'rest') {
              // Transition back to Work
              synth.playBeep(1100, 0.4, 0.25, 'triangle');
              setTimeout(() => synth.playBeep(1320, 0.5, 0.25, 'sine'), 150);

              setRound((r) => r + 1);
              setMode('work');
              return workTime;
            }
          }
          
          // Sound clock tick every second
          if (ticking) {
            synth.playTick('wood');
          }

          return prev - 1;
        });
      }, 1000);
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
  }, [isRunning, mode, round, totalRounds, workTime, restTime, ticking]);

  // Handle resets
  const handleReset = () => {
    setIsRunning(false);
    setRound(1);
    setMode('idle');
    setTimeLeft(workTime);
  };

  // Convert seconds to readable MM:SS
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${mins}:${s}`;
  };

  // SVG circular calculations
  const totalDuration = mode === 'rest' ? restTime : workTime;
  const progressRatio = timeLeft / (totalDuration || 1);
  const strokeDashoffset = 280 - (280 * progressRatio);

  return (
    <div id="interval-timer-tab" className="py-2 px-4 max-w-md mx-auto space-y-4">
      {/* 1. SELECTION FORM (Only show when idle) */}
      {mode === 'idle' && (
        <div className={`p-4 rounded-2xl border ${theme.border} ${theme.cardBg} space-y-3`}>
          <span className="text-[10px] tracking-widest font-mono uppercase opacity-50 block">Pre-ajustes Rápidos</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleQuickSet(25, 5, 4)}
              className="p-2.5 rounded-xl border border-neutral-500/10 text-xs font-semibold hover:bg-neutral-500/5 transition-all text-left"
            >
              🎯 Pomodoro Clásico
              <span className="block text-[9px] opacity-40 font-mono mt-0.5">25m focus • 5m descanso • 4 rondas</span>
            </button>
            <button
              onClick={() => handleQuickSet(50, 10, 3)}
              className="p-2.5 rounded-xl border border-neutral-500/10 text-xs font-semibold hover:bg-neutral-500/5 transition-all text-left"
            >
              💪 Pomodoro Extendido
              <span className="block text-[9px] opacity-40 font-mono mt-0.5">50m focus • 10m descanso • 3 rondas</span>
            </button>
            <button
              onClick={() => handleQuickSet(4, 1, 8)}
              className="p-2.5 rounded-xl border border-neutral-500/10 text-xs font-semibold hover:bg-neutral-500/5 transition-all text-left"
            >
              🔥 HIIT Tabata
              <span className="block text-[9px] opacity-40 font-mono mt-0.5">4m entrenamiento • 1m descanso • 8 rondas</span>
            </button>
            <button
              onClick={() => handleQuickSet(15, 3, 5)}
              className="p-2.5 rounded-xl border border-neutral-500/10 text-xs font-semibold hover:bg-neutral-500/5 transition-all text-left"
            >
              ⚡ Micro-descansos
              <span className="block text-[9px] opacity-40 font-mono mt-0.5">15m focus • 3m descanso • 5 rondas</span>
            </button>
          </div>

          <span className="text-[10px] tracking-widest font-mono uppercase opacity-50 block pt-1">Configuración Manual</span>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="flex flex-col gap-1">
              <span className="opacity-60 text-[10px] uppercase font-bold">Trabajo (Min)</span>
              <input
                type="number"
                min="1"
                max="120"
                value={Math.floor(workTime / 60)}
                onChange={(e) => {
                  const val = Math.max(1, parseInt(e.target.value) || 1);
                  setWorkTime(val * 60);
                  setTimeLeft(val * 60);
                }}
                className="bg-black/20 p-2 rounded-xl text-center font-mono font-bold border border-neutral-500/10 text-neutral-100"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="opacity-60 text-[10px] uppercase font-bold">Descanso (Min)</span>
              <input
                type="number"
                min="1"
                max="60"
                value={Math.floor(restTime / 60)}
                onChange={(e) => {
                  const val = Math.max(1, parseInt(e.target.value) || 1);
                  setRestTime(val * 60);
                }}
                className="bg-black/20 p-2 rounded-xl text-center font-mono font-bold border border-neutral-500/10 text-neutral-100"
              />
            </div>
            <div className="flex flex-col gap-1">
              <span className="opacity-60 text-[10px] uppercase font-bold">Rondas</span>
              <input
                type="number"
                min="1"
                max="20"
                value={totalRounds}
                onChange={(e) => {
                  const val = Math.max(1, parseInt(e.target.value) || 1);
                  setTotalRounds(val);
                }}
                className="bg-black/20 p-2 rounded-xl text-center font-mono font-bold border border-neutral-500/10 text-neutral-100"
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. LIVE COUNTDOWN STAGE */}
      {mode !== 'idle' && (
        <div className="flex flex-col items-center">
          
          {/* Circular Countdown Progress */}
          <div className="relative w-56 h-56 flex items-center justify-center">
            {/* SVG Ring */}
            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full -rotate-90">
              <circle
                cx="50"
                cy="50"
                r="45"
                className="fill-none stroke-neutral-500/5 stroke-[4]"
              />
              <circle
                cx="50"
                cy="50"
                r="45"
                className={`fill-none stroke-[4] transition-all duration-1000 ${
                  mode === 'work' ? 'stroke-red-500' : mode === 'rest' ? 'stroke-green-500' : 'stroke-amber-500'
                }`}
                strokeDasharray="282"
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>

            {/* Inner Content */}
            <div className="text-center z-10 space-y-1">
              <span className={`text-[10px] tracking-widest font-mono uppercase px-2.5 py-0.5 rounded-full ${
                mode === 'work' 
                  ? 'bg-red-500/10 text-red-500 border border-red-500/20 font-bold' 
                  : mode === 'rest' 
                  ? 'bg-green-500/10 text-green-500 border border-green-500/20 font-bold' 
                  : 'bg-amber-500/10 text-amber-500 border border-amber-500/20 font-bold'
              }`}>
                {mode === 'work' ? '🛠️ Enfocado' : mode === 'rest' ? '☕ Descanso' : '✨ Completado'}
              </span>
              <div className="text-4xl font-mono font-bold tracking-tight">
                {formatTime(timeLeft)}
              </div>
              <div className="text-[10px] font-mono opacity-50">
                Ronda {round} de {totalRounds}
              </div>
            </div>
          </div>

          {/* Sparkly congratulations message if done */}
          {mode === 'finished' && (
            <div className="mt-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center text-xs animate-pulse max-w-xs text-amber-500 font-semibold flex items-center gap-2">
              <Sparkles size={16} />
              ¡Excelente trabajo! Has completado todas tus rondas exitosamente.
            </div>
          )}

          {/* Sound ticking check switcher */}
          <div className="flex justify-center items-center gap-2 mt-4">
            <button
              onClick={() => setTicking(!ticking)}
              className={`px-3 py-1.5 rounded-xl border text-[10px] font-mono font-bold uppercase transition-all ${
                ticking 
                  ? 'bg-red-500/10 border-red-500/20 text-red-400' 
                  : 'bg-neutral-500/5 border-neutral-500/5 text-neutral-500'
              }`}
            >
              🔈 Sonido de Tictac: {ticking ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}

      {/* Primary Actions */}
      <div className="flex justify-center gap-3 pt-2">
        {mode !== 'idle' && (
          <button
            onClick={handleReset}
            className={`px-5 py-3 rounded-2xl flex items-center gap-1.5 font-bold text-xs transition-all ${theme.secondaryButton}`}
          >
            <RotateCcw size={14} />
            Terminar / Reset
          </button>
        )}

        {mode !== 'finished' && (
          <button
            onClick={() => {
              setIsRunning(!isRunning);
              if (mode === 'idle') setMode('work');
            }}
            className={`px-6 py-3 rounded-2xl flex items-center gap-1.5 font-bold text-xs transition-all shadow-md ${
              isRunning 
                ? 'bg-amber-600 hover:bg-amber-500 text-stone-950' 
                : 'bg-red-600 hover:bg-red-500 text-white'
            }`}
          >
            {isRunning ? (
              <>
                <Pause size={14} />
                Pausar
              </>
            ) : (
              <>
                <Play size={14} />
                Iniciar Temporizador
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}
