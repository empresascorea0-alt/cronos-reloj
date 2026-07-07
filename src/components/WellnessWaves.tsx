/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { ThemeConfig } from '../types';
import { Play, Pause, Volume2, Sparkles, Heart } from 'lucide-react';
import { synth } from '../utils/audio';

interface WellnessWavesProps {
  theme: ThemeConfig;
}

type WaveType = 'alpha' | 'theta' | 'delta' | 'white' | 'pink';

export default function WellnessWaves({ theme }: WellnessWavesProps) {
  const [activeWave, setActiveWave] = useState<WaveType | null>(null);
  const [volume, setVolume] = useState(0.5);
  const [isPlaying, setIsPlaying] = useState(false);
  
  // Visual waves animator
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const phaseRef = useRef(0);

  const WAVE_PRESETS: { id: WaveType; name: string; emoji: string; desc: string; color: string }[] = [
    { 
      id: 'alpha', 
      name: 'Enfoque Alfa (10 Hz)', 
      emoji: '🧠', 
      desc: 'Sincroniza el cerebro para lectura acelerada, estudio de alta retención e ideación libre.', 
      color: 'from-blue-500 to-indigo-500' 
    },
    { 
      id: 'theta', 
      name: 'Meditación Theta (6 Hz)', 
      emoji: '🧘', 
      desc: 'Ideal para meditación profunda, estimulación creativa consciente y alivio del estrés acelerado.', 
      color: 'from-purple-500 to-pink-500' 
    },
    { 
      id: 'delta', 
      name: 'Sueño Delta (2.5 Hz)', 
      emoji: '🌙', 
      desc: 'Frecuencia de ondas lentas para conciliar un sueño profundo reparador y recuperación corporal.', 
      color: 'from-indigo-600 to-slate-800' 
    },
    { 
      id: 'white', 
      name: 'Ruido Blanco Puro', 
      emoji: '💨', 
      desc: 'Espectro completo estático para aislar por completo ruidos externos de la calle u oficina.', 
      color: 'from-cyan-500 to-blue-400' 
    },
    { 
      id: 'pink', 
      name: 'Ruido Rosa Natural', 
      emoji: '🍂', 
      desc: 'Filtro más suave que asemeja lluvia u hojas, ideal para bloquear pensamientos y relajar la mente.', 
      color: 'from-amber-600 to-orange-500' 
    },
  ];

  const handleTogglePlay = (type: WaveType) => {
    if (activeWave === type && isPlaying) {
      // Pause
      synth.stopWellnessWaves();
      setIsPlaying(false);
    } else {
      // Play / Switch
      setActiveWave(type);
      setIsPlaying(true);
      synth.startWellnessWaves(type, volume);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    synth.setWellnessVolume(val);
  };

  // Safe stop on component unmount
  useEffect(() => {
    return () => {
      synth.stopWellnessWaves();
    };
  }, []);

  // Wave rendering animation
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Resize handler
    const resizeCanvas = () => {
      canvas.width = canvas.parentElement?.clientWidth || 300;
      canvas.height = 80;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      const width = canvas.width;
      const height = canvas.height;
      const midY = height / 2;
      
      ctx.beginPath();
      ctx.lineWidth = 2;
      
      // Color depends on mode or theme
      let gradient = ctx.createLinearGradient(0, 0, width, 0);
      if (isPlaying && activeWave) {
        if (activeWave === 'alpha') {
          gradient.addColorStop(0, '#3b82f6');
          gradient.addColorStop(1, '#6366f1');
        } else if (activeWave === 'theta') {
          gradient.addColorStop(0, '#a855f7');
          gradient.addColorStop(1, '#ec4899');
        } else {
          gradient.addColorStop(0, '#f59e0b');
          gradient.addColorStop(1, '#ef4444');
        }
      } else {
        gradient.addColorStop(0, '#737373');
        gradient.addColorStop(1, '#a3a3a3');
      }
      ctx.strokeStyle = gradient;

      // Draw mathematical wave path
      const amplitude = isPlaying ? 22 * volume : 4;
      const frequency = activeWave === 'delta' ? 0.005 : activeWave === 'theta' ? 0.015 : activeWave === 'alpha' ? 0.025 : 0.04;
      const speed = isPlaying ? (activeWave === 'delta' ? 0.02 : activeWave === 'theta' ? 0.04 : activeWave === 'alpha' ? 0.06 : 0.12) : 0.005;

      for (let x = 0; x < width; x++) {
        // Add some noise if white/pink noise is active
        const noiseFactor = (activeWave === 'white' || activeWave === 'pink') && isPlaying
          ? (Math.random() * 6 - 3) * volume
          : 0;

        const y = midY + Math.sin(x * frequency + phaseRef.current) * amplitude + noiseFactor;
        if (x === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();

      // Secondary layered background wave for premium looks
      if (isPlaying) {
        ctx.beginPath();
        ctx.lineWidth = 1;
        ctx.strokeStyle = activeWave === 'alpha' || activeWave === 'theta' ? 'rgba(168,85,247,0.15)' : 'rgba(239,68,68,0.1)';
        for (let x = 0; x < width; x++) {
          const y = midY + Math.sin(x * (frequency * 0.7) - phaseRef.current * 0.8) * (amplitude * 0.6);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      phaseRef.current += speed;
      animationRef.current = requestAnimationFrame(render);
    };

    animationRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [isPlaying, activeWave, volume]);

  return (
    <div id="wellness-tab" className="py-2 px-4 max-w-md mx-auto space-y-4">
      {/* Title */}
      <div className="text-center space-y-1">
        <h2 className="text-xs tracking-widest font-mono uppercase opacity-50">
          Ondas Zen y Ruido Sanador
        </h2>
        <p className="text-xs opacity-60">Sintonizador analógico cerebral offline para estudio y descanso</p>
      </div>

      {/* Wave Visualizer Canvas */}
      <div className="w-full h-24 flex items-center justify-center p-2 rounded-2xl bg-black/30 border border-neutral-500/10 overflow-hidden relative">
        <canvas ref={canvasRef} className="w-full h-full" />
        
        {/* Play/Pause global badge overlays */}
        {isPlaying && activeWave && (
          <span className="absolute bottom-2 right-3 font-mono text-[9px] tracking-widest text-red-400 font-bold bg-red-500/10 px-2 py-0.5 rounded border border-red-500/20 animate-pulse uppercase">
            {activeWave} ACTIVO
          </span>
        )}
      </div>

      {/* Volume Bar */}
      <div className="flex items-center gap-3 p-3 rounded-xl bg-neutral-500/5 border border-neutral-500/10">
        <Volume2 size={16} className="opacity-60" />
        <input
          type="range"
          min="0"
          max="1"
          step="0.05"
          value={volume}
          onChange={handleVolumeChange}
          className="flex-1 accent-red-500 h-1 bg-neutral-500/20 rounded-lg appearance-none cursor-pointer"
        />
        <span className="font-mono text-xs font-semibold w-8 text-right">
          {Math.round(volume * 100)}%
        </span>
      </div>

      {/* Presets List */}
      <div className="space-y-2.5">
        {WAVE_PRESETS.map((p) => {
          const isCurrent = activeWave === p.id && isPlaying;
          return (
            <button
              key={p.id}
              onClick={() => handleTogglePlay(p.id)}
              className={`w-full text-left p-3.5 rounded-2xl border transition-all duration-300 flex items-center gap-4 ${
                isCurrent 
                  ? 'bg-neutral-950 border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.05)]' 
                  : 'bg-neutral-500/5 hover:bg-neutral-500/10 border-neutral-500/10'
              }`}
            >
              {/* Emoji icon badge */}
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-tr ${p.color} flex items-center justify-center shadow-inner text-lg`}>
                {p.emoji}
              </div>

              {/* Text content */}
              <div className="flex-1 min-w-0 pr-1">
                <span className={`block text-xs font-bold font-mono tracking-tight ${isCurrent ? 'text-red-500' : 'text-neutral-200'}`}>
                  {p.name}
                </span>
                <span className="block text-[10px] opacity-50 leading-normal mt-0.5 font-sans">
                  {p.desc}
                </span>
              </div>

              {/* Play / Stop feedback indicator */}
              <div className={`p-2 rounded-full border transition-all ${
                isCurrent 
                  ? 'bg-red-500/10 border-red-500/20 text-red-500 animate-pulse' 
                  : 'bg-neutral-500/5 border-neutral-500/5 text-neutral-400'
              }`}>
                {isCurrent ? <Pause size={14} /> : <Play size={14} />}
              </div>
            </button>
          );
        })}
      </div>

      <div className="text-center opacity-40 text-[9px] flex justify-center items-center gap-1">
        <Heart size={8} className="text-red-500" />
        No requiere internet • Sintonizado por síntesis de modulación stereo binaural.
      </div>
    </div>
  );
}
