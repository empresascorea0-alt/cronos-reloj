/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Lap, ThemeConfig } from '../types';
import { Play, Pause, RotateCcw, Award, Download, Copy, ClipboardCheck } from 'lucide-react';

interface StopwatchManagerProps {
  theme: ThemeConfig;
}

export default function StopwatchManager({ theme }: StopwatchManagerProps) {
  const [isRunning, setIsRunning] = useState(false);
  const [time, setTime] = useState(0); // in ms
  const [laps, setLaps] = useState<Lap[]>([]);
  const [copied, setCopied] = useState(false);

  const requestRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const totalAccumulatedRef = useRef<number>(0);

  useEffect(() => {
    const updateTime = () => {
      const now = performance.now();
      setTime(totalAccumulatedRef.current + (now - startTimeRef.current));
      requestRef.current = requestAnimationFrame(updateTime);
    };

    if (isRunning) {
      startTimeRef.current = performance.now();
      requestRef.current = requestAnimationFrame(updateTime);
    } else {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    }

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [isRunning]);

  const handleStartStop = () => {
    if (!isRunning) {
      // Start
      setIsRunning(true);
    } else {
      // Pause
      setIsRunning(false);
      totalAccumulatedRef.current = time;
    }
  };

  const handleReset = () => {
    setIsRunning(false);
    setTime(0);
    setLaps([]);
    totalAccumulatedRef.current = 0;
  };

  const handleLap = () => {
    const totalTime = time;
    const previousTotal = laps.length > 0 ? laps[0].overallTime : 0;
    const lapTime = totalTime - previousTotal;

    const newLap: Lap = {
      id: Date.now().toString(),
      lapNumber: laps.length + 1,
      lapTime,
      overallTime: totalTime
    };

    setLaps([newLap, ...laps]); // Newest laps first
  };

  // Calculations for premium highlights
  const getLapStats = () => {
    if (laps.length === 0) return { fastest: null, slowest: null, average: 0 };
    
    let fastestIdx = 0;
    let slowestIdx = 0;
    let sum = 0;

    laps.forEach((lap, i) => {
      sum += lap.lapTime;
      if (lap.lapTime < laps[fastestIdx].lapTime) fastestIdx = i;
      if (lap.lapTime > laps[slowestIdx].lapTime) slowestIdx = i;
    });

    return {
      fastest: laps[fastestIdx].id,
      slowest: laps[slowestIdx].id,
      average: sum / laps.length
    };
  };

  const stats = getLapStats();

  const formatTimeStr = (msTime: number) => {
    const totalSecs = Math.floor(msTime / 1000);
    const ms = Math.floor((msTime % 1000) / 10).toString().padStart(2, '0');
    const secs = (totalSecs % 60).toString().padStart(2, '0');
    const mins = Math.floor(totalSecs / 60).toString().padStart(2, '0');
    return `${mins}:${secs}.${ms}`;
  };

  // Export laps data as CSV to Clipboard (totally offline!)
  const handleExportCSV = () => {
    if (laps.length === 0) return;
    
    let csvContent = 'Vuelta,Tiempo de Vuelta,Tiempo Acumulado\r\n';
    
    // Sort laps ascending for logical CSV export order
    const exportLaps = [...laps].reverse();
    exportLaps.forEach((lap) => {
      csvContent += `${lap.lapNumber},"${formatTimeStr(lap.lapTime)}","${formatTimeStr(lap.overallTime)}"\r\n`;
    });

    navigator.clipboard.writeText(csvContent)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      })
      .catch((err) => {
        alert('Error al copiar al portapapeles');
      });
  };

  // Render high-end micro visual chart comparing laps
  const renderLapsChart = () => {
    if (laps.length < 2) return null;
    
    // Copy and reverse to get chronological left-to-right order
    const chronologicalLaps = [...laps].reverse();
    const maxLapTime = Math.max(...chronologicalLaps.map(l => l.lapTime));
    const minLapTime = Math.min(...chronologicalLaps.map(l => l.lapTime));
    const range = maxLapTime - minLapTime || 1;

    // SVG parameters
    const height = 40;
    const width = 320;
    const paddingX = 10;
    const paddingY = 5;

    const points = chronologicalLaps.map((lap, i) => {
      const x = paddingX + (i / (chronologicalLaps.length - 1)) * (width - paddingX * 2);
      // Invert Y so higher lapTime (slower) is represented lower, or vice versa?
      // Let's draw: top of chart = faster lap (lower lapTime), bottom = slower.
      const ratio = (lap.lapTime - minLapTime) / range;
      const y = height - paddingY - ratio * (height - paddingY * 2);
      return `${x},${y}`;
    }).join(' ');

    return (
      <div className="w-full flex flex-col items-center py-2.5 px-4 mt-2 bg-neutral-500/5 rounded-2xl border border-neutral-500/10">
        <span className="text-[9px] tracking-wider font-mono opacity-40 uppercase mb-2">
          Gráfico Comparativo de Vueltas (Picos Altos = Más Veloz)
        </span>
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-10 overflow-visible text-red-500">
          {/* Sparkline Path */}
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
            className="drop-shadow-[0_0_4px_rgba(239,68,68,0.3)]"
          />
          {/* Draw dots at vertices */}
          {chronologicalLaps.map((lap, i) => {
            const x = paddingX + (i / (chronologicalLaps.length - 1)) * (width - paddingX * 2);
            const ratio = (lap.lapTime - minLapTime) / range;
            const y = height - paddingY - ratio * (height - paddingY * 2);
            
            const isFastest = lap.id === stats.fastest;
            const isSlowest = lap.id === stats.slowest;

            return (
              <circle
                key={lap.id}
                cx={x}
                cy={y}
                r={isFastest || isSlowest ? 3.5 : 2}
                className={isFastest ? 'fill-green-500' : isSlowest ? 'fill-red-500' : 'fill-white'}
              />
            );
          })}
        </svg>
      </div>
    );
  };

  return (
    <div id="stopwatch-tab" className="py-2 px-4 max-w-md mx-auto space-y-4">
      {/* Stopwatch Giant Timer */}
      <div className="text-center space-y-2">
        <h2 className="text-xs tracking-widest font-mono uppercase opacity-50">
          Cronómetro de Alta Precisión
        </h2>
        <div className="text-5xl md:text-6xl font-mono font-bold tracking-tight text-white drop-shadow-[0_0_12px_rgba(255,255,255,0.05)]">
          {formatTimeStr(time)}
        </div>
      </div>

      {/* Controller Buttons */}
      <div className="flex justify-center gap-3">
        {/* Reset / Lap Button */}
        <button
          onClick={isRunning ? handleLap : handleReset}
          disabled={time === 0}
          className={`px-5 py-3 rounded-2xl flex items-center gap-1.5 font-bold text-xs transition-all ${
            time === 0 
              ? 'opacity-30 cursor-not-allowed bg-neutral-500/10' 
              : theme.secondaryButton
          }`}
        >
          {isRunning ? (
            <>
              <Award size={14} />
              Vuelta (Lap)
            </>
          ) : (
            <>
              <RotateCcw size={14} />
              Reiniciar
            </>
          )}
        </button>

        {/* Start / Pause Button */}
        <button
          onClick={handleStartStop}
          className={`px-6 py-3 rounded-2xl flex items-center gap-1.5 font-bold text-xs transition-all shadow-md ${
            isRunning 
              ? 'bg-amber-600 hover:bg-amber-500 text-stone-950 shadow-amber-500/20' 
              : 'bg-red-600 hover:bg-red-500 text-white shadow-red-500/20'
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
              Iniciar
            </>
          )}
        </button>
      </div>

      {/* Laps Sparkline graph */}
      {renderLapsChart()}

      {/* Laps List Header with Export */}
      {laps.length > 0 && (
        <div className="flex justify-between items-center pt-2">
          <span className="text-xs font-mono font-bold opacity-60">Historial de Vueltas</span>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 text-[10px] uppercase font-mono font-bold tracking-wider px-3 py-1.5 rounded-lg bg-neutral-500/5 border border-neutral-500/10 text-neutral-300 hover:text-white transition-all"
          >
            {copied ? (
              <>
                <ClipboardCheck size={11} className="text-green-500" />
                ¡CSV Copiado!
              </>
            ) : (
              <>
                <Copy size={11} />
                Exportar CSV
              </>
            )}
          </button>
        </div>
      )}

      {/* Laps Table List */}
      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {laps.map((lap, index) => {
          const isFastest = lap.id === stats.fastest;
          const isSlowest = lap.id === stats.slowest;
          
          return (
            <div 
              key={lap.id} 
              className={`flex justify-between items-center p-3 rounded-xl border border-neutral-500/5 transition-all duration-300 ${
                isFastest 
                  ? 'bg-green-500/10 border-green-500/20 text-green-400' 
                  : isSlowest 
                  ? 'bg-red-500/10 border-red-500/20 text-red-400' 
                  : 'bg-neutral-500/5 text-neutral-200'
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs opacity-40 font-bold">#{lap.lapNumber}</span>
                {isFastest && <span className="text-[9px] uppercase font-bold bg-green-500/20 px-1.5 py-0.5 rounded-full tracking-wide">Más veloz</span>}
                {isSlowest && <span className="text-[9px] uppercase font-bold bg-red-500/20 px-1.5 py-0.5 rounded-full tracking-wide">Más lento</span>}
              </div>

              <div className="flex gap-4 font-mono text-xs font-semibold">
                <div className="text-right">
                  <span className="opacity-40 text-[9px] block">VUELTA</span>
                  {formatTimeStr(lap.lapTime)}
                </div>
                <div className="text-right w-20">
                  <span className="opacity-40 text-[9px] block">TOTAL</span>
                  <span className="opacity-70">{formatTimeStr(lap.overallTime)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
