/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState, useRef } from 'react';
import { ThemeConfig } from '../types';

interface AnalogClockProps {
  theme: ThemeConfig;
  showTicks: boolean;
  tickingSound: boolean;
  onTick: () => void;
}

export default function AnalogClock({ theme, showTicks, tickingSound, onTick }: AnalogClockProps) {
  const [time, setTime] = useState(new Date());
  const requestRef = useRef<number | null>(null);
  const lastSecondRef = useRef<number>(-1);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTime(now);

      const currentSec = now.getSeconds();
      if (currentSec !== lastSecondRef.current) {
        lastSecondRef.current = currentSec;
        if (tickingSound) {
          onTick();
        }
      }
      
      requestRef.current = requestAnimationFrame(updateClock);
    };

    requestRef.current = requestAnimationFrame(updateClock);

    return () => {
      if (requestRef.current) {
        cancelAnimationFrame(requestRef.current);
      }
    };
  }, [tickingSound, onTick]);

  const ms = time.getMilliseconds();
  const sec = time.getSeconds();
  const min = time.getMinutes();
  const hr = time.getHours();

  // Floating continuous sweeps
  const secAngle = (sec + ms / 1000) * 6;
  const minAngle = (min + sec / 60) * 6;
  const hrAngle = ((hr % 12) + min / 60 + sec / 3600) * 30;

  // Render Roman numbers or minimal marks
  const hourMarkers = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div id="analog-clock-container" className="flex flex-col items-center justify-center p-4">
      <div 
        id="analog-clock-dial-wrapper"
        className={`relative w-72 h-72 md:w-80 md:h-80 rounded-full flex items-center justify-center transition-all duration-500 ${theme.dialBg} ${theme.border} border-2 ${theme.accentGlow}`}
      >
        <svg 
          id="analog-clock-svg"
          viewBox="0 0 200 200" 
          className="w-full h-full p-2"
        >
          {/* Subtle Outer Ring */}
          <circle cx="100" cy="100" r="97" className="fill-none stroke-neutral-500/10 stroke-[0.5]" />
          
          {/* Hour and Minute tick marks */}
          {showTicks && Array.from({ length: 60 }).map((_, i) => {
            const angle = i * 6;
            const isHour = i % 5 === 0;
            const length = isHour ? 8 : 4;
            const width = isHour ? 1.5 : 0.5;
            
            return (
              <line
                key={i}
                x1="100"
                y1={10 + (isHour ? 0 : 2)}
                x2="100"
                y2={10 + length}
                transform={`rotate(${angle} 100 100)`}
                className={isHour ? 'stroke-neutral-500' : 'stroke-neutral-500/30'}
                style={{ strokeWidth: width }}
              />
            );
          })}

          {/* Hour Markers Text */}
          {hourMarkers.map((num) => {
            const angle = (num * 30 * Math.PI) / 180;
            const radius = 76; // Distance from center
            const x = 100 + radius * Math.sin(angle);
            const y = 100 - radius * Math.cos(angle) + 2.5; // Offset for text-baseline centering
            
            return (
              <text
                key={num}
                x={x}
                y={y}
                className="text-[10px] font-mono select-none font-semibold fill-neutral-500/80 text-center"
                textAnchor="middle"
              >
                {num === 12 ? 'XII' : num === 3 ? 'III' : num === 6 ? 'VI' : num === 9 ? 'IX' : num}
              </text>
            );
          })}

          {/* Centered Decorative Dial Circles */}
          <circle cx="100" cy="100" r="12" className="fill-none stroke-neutral-500/5 stroke-1" />
          <circle cx="100" cy="100" r="40" className="fill-none stroke-neutral-500/5 stroke-1" />

          {/* HOUR HAND */}
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="55"
            transform={`rotate(${hrAngle} 100 100)`}
            stroke="currentColor"
            strokeWidth="4"
            strokeLinecap="round"
            className="transition-transform duration-75"
          />

          {/* MINUTE HAND */}
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="40"
            transform={`rotate(${minAngle} 100 100)`}
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="transition-transform duration-75"
          />

          {/* SWEEPING SECOND HAND */}
          <line
            x1="100"
            y1="118" // Extended tail for realistic balance look
            x2="100"
            y2="30"
            transform={`rotate(${secAngle} 100 100)`}
            className="stroke-red-500"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Central Cap */}
          <circle cx="100" cy="100" r="3.5" className="fill-red-500" />
          <circle cx="100" cy="100" r="1.5" className="fill-neutral-900" />
        </svg>

        {/* Digital Overlay Sub-indicator */}
        <div id="analog-clock-digital-badge" className="absolute bottom-16 px-3 py-0.5 rounded bg-neutral-500/5 border border-neutral-500/10 backdrop-blur-sm">
          <span className="font-mono text-[10px] tracking-widest text-neutral-500 font-medium">
            {time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })}
          </span>
        </div>
      </div>
    </div>
  );
}
