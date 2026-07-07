/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ThemeConfig } from '../types';

interface DigitalClockProps {
  theme: ThemeConfig;
  tickingSound: boolean;
  onTick: () => void;
}

export default function DigitalClock({ theme, tickingSound, onTick }: DigitalClockProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    let lastSecond = -1;
    const interval = setInterval(() => {
      const now = new Date();
      setTime(now);
      
      const currentSec = now.getSeconds();
      if (currentSec !== lastSecond) {
        lastSecond = currentSec;
        if (tickingSound) {
          onTick();
        }
      }
    }, 33); // High frequency update for milliseconds display

    return () => clearInterval(interval);
  }, [tickingSound, onTick]);

  const hrs = time.getHours().toString().padStart(2, '0');
  const mins = time.getMinutes().toString().padStart(2, '0');
  const secs = time.getSeconds().toString().padStart(2, '0');
  const ms = Math.floor(time.getMilliseconds() / 10).toString().padStart(2, '0');

  const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const currentDayIndex = time.getDay();

  const formattedDate = time.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  });

  // Calculate local timezone label offline
  const tzOffset = -time.getTimezoneOffset() / 60;
  const tzLabel = `GMT${tzOffset >= 0 ? '+' : ''}${tzOffset}`;

  return (
    <div id="digital-clock-container" className="flex flex-col items-center justify-center py-6 px-4">
      <div 
        id="digital-clock-card"
        className={`w-full max-w-md p-6 rounded-3xl flex flex-col items-center justify-center transition-all duration-500 ${theme.cardBg} ${theme.accentGlow}`}
      >
        {/* Timezone label */}
        <span className="text-[10px] tracking-widest font-mono uppercase opacity-50 mb-2">
          RELOJ LOCAL HÁPTICO • {tzLabel}
        </span>

        {/* Digital Time Display */}
        <div className="flex items-baseline font-mono font-bold tracking-tight">
          <span className="text-5xl md:text-6xl tracking-tight">{hrs}</span>
          <span className="text-5xl md:text-6xl animate-pulse mx-1 opacity-70">:</span>
          <span className="text-5xl md:text-6xl tracking-tight">{mins}</span>
          <span className="text-5xl md:text-6xl animate-pulse mx-1 opacity-70">:</span>
          <span className="text-5xl md:text-6xl tracking-tight">{secs}</span>
          <span className="text-xl md:text-2xl text-red-500 ml-2 font-medium w-8 text-left">{ms}</span>
        </div>

        {/* Date Display */}
        <div className="mt-4 text-center">
          <p className="text-sm font-medium capitalize opacity-90">{formattedDate}</p>
        </div>

        {/* Custom Day of Week Indicator Grid */}
        <div className="w-full flex justify-between gap-1 mt-6 pt-5 border-t border-neutral-500/10">
          {daysOfWeek.map((day, idx) => {
            const isActive = idx === currentDayIndex;
            return (
              <div 
                key={day} 
                className="flex flex-col items-center flex-1"
              >
                <span 
                  className={`text-xs font-mono font-semibold transition-all duration-300 ${
                    isActive ? 'text-red-500 scale-110' : 'opacity-40'
                  }`}
                >
                  {day}
                </span>
                <div 
                  className={`w-2 h-2 rounded-full mt-1.5 transition-all duration-500 ${
                    isActive ? 'bg-red-500 scale-125 shadow-[0_0_8px_rgba(239,68,68,0.7)]' : 'bg-neutral-500/10'
                  }`}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
