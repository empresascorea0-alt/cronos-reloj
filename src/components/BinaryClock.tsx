/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ThemeConfig } from '../types';
import { HelpCircle } from 'lucide-react';

interface BinaryClockProps {
  theme: ThemeConfig;
  tickingSound: boolean;
  onTick: () => void;
}

export default function BinaryClock({ theme, tickingSound, onTick }: BinaryClockProps) {
  const [time, setTime] = useState(new Date());
  const [showHelper, setShowHelper] = useState(false);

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
    }, 200);

    return () => clearInterval(interval);
  }, [tickingSound, onTick]);

  const h = time.getHours();
  const m = time.getMinutes();
  const s = time.getSeconds();

  // Columns for BCD (Binary Coded Decimal): Hours, Minutes, Seconds split into 2 digits each (H1, H2, M1, M2, S1, S2)
  // This is the classic binary clock format:
  // Hour Tens (0-2) -> 2 bits
  // Hour Ones (0-9) -> 4 bits
  // Minute Tens (0-5) -> 3 bits
  // Minute Ones (0-9) -> 4 bits
  // Second Tens (0-5) -> 3 bits
  // Second Ones (0-9) -> 4 bits

  const getBits = (val: number, bitsCount: number): boolean[] => {
    const bits: boolean[] = [];
    for (let i = bitsCount - 1; i >= 0; i--) {
      bits.push(((val >> i) & 1) === 1);
    }
    return bits;
  };

  const h1 = Math.floor(h / 10);
  const h2 = h % 10;
  const m1 = Math.floor(m / 10);
  const m2 = m % 10;
  const s1 = Math.floor(s / 10);
  const s2 = s % 10;

  // Bits arrays (MSB on top or LSB on top? Usually 8 on top, 1 on bottom. So we reverse it so index 0 (value 8) is top, 1 (value 1) is bottom)
  const columns = [
    { label: 'H₁', value: h1, bits: getBits(h1, 4), maxVal: 2 },
    { label: 'H₂', value: h2, bits: getBits(h2, 4), maxVal: 9 },
    { label: 'M₁', value: m1, bits: getBits(m1, 4), maxVal: 5 },
    { label: 'M₂', value: m2, bits: getBits(m2, 4), maxVal: 9 },
    { label: 'S₁', value: s1, bits: getBits(s1, 4), maxVal: 5 },
    { label: 'S₂', value: s2, bits: getBits(s2, 4), maxVal: 9 },
  ];

  const bitWeights = [8, 4, 2, 1];

  return (
    <div id="binary-clock-container" className="flex flex-col items-center justify-center py-6 px-4">
      <div 
        id="binary-clock-card"
        className={`w-full max-w-md p-6 rounded-3xl flex flex-col items-center transition-all duration-500 ${theme.cardBg} ${theme.accentGlow}`}
      >
        <div className="w-full flex justify-between items-center mb-6">
          <span className="text-[10px] tracking-widest font-mono uppercase opacity-50">
            RELOJ BINARIO BCD
          </span>
          <button 
            id="binary-help-toggle"
            onClick={() => setShowHelper(!showHelper)}
            className="p-1.5 rounded-full hover:bg-neutral-500/10 transition-colors text-neutral-400 hover:text-white"
            title="Cómo leer el reloj binario"
          >
            <HelpCircle size={16} />
          </button>
        </div>

        {/* Binary Explanation Box */}
        {showHelper && (
          <div className="w-full mb-6 p-3 rounded-xl bg-neutral-500/5 border border-neutral-500/10 text-xs leading-relaxed space-y-1.5">
            <p className="font-semibold text-red-400">¿Cómo leer este reloj?</p>
            <p>Cada par de columnas representa <strong>Horas</strong>, <strong>Minutos</strong> y <strong>Segundos</strong>.</p>
            <p>Cada LED encendido tiene un valor dependiendo de su fila:</p>
            <div className="grid grid-cols-4 gap-1 text-center font-mono my-2 py-1 bg-black/25 rounded">
              <div>Fila 1 = 8</div>
              <div>Fila 2 = 4</div>
              <div>Fila 3 = 2</div>
              <div>Fila 4 = 1</div>
            </div>
            <p>Suma los valores de los LEDs encendidos de cada columna para obtener el dígito correspondiente.</p>
          </div>
        )}

        {/* LED Grid Container */}
        <div className="flex gap-4 md:gap-6 justify-center items-center py-4">
          {/* Row Labels (Bit weights) */}
          <div className="flex flex-col gap-4 text-right pr-2 text-[10px] font-mono opacity-40 select-none">
            {bitWeights.map((weight) => (
              <div key={weight} className="h-6 flex items-center justify-end font-bold w-4">
                {weight}
              </div>
            ))}
            {/* column spacer alignment */}
            <div className="h-4" /> 
          </div>

          {/* Columns */}
          {columns.map((col, colIdx) => (
            <div key={colIdx} className="flex flex-col items-center gap-4">
              {/* Bits LED indicators */}
              {col.bits.map((isOn, bitIdx) => {
                // Some LEDs are omitted because BCD digits don't reach higher bits
                // e.g. H1 can only be 0, 1, 2, so it needs only 2 bits. H2 needs 4 bits.
                // M1 can be 0-5, so needs 3 bits. M2 needs 4.
                // S1 needs 3, S2 needs 4.
                // We show them as disabled/invisible placeholder if they exceed maximum bit requirements for that column
                const isOutOfRange = 
                  (col.maxVal === 2 && bitIdx < 2) || 
                  (col.maxVal === 5 && bitIdx < 1);

                return (
                  <div key={bitIdx} className="relative">
                    {isOutOfRange ? (
                      <div className="w-6 h-6 rounded-full bg-transparent border border-transparent" />
                    ) : (
                      <div 
                        className={`w-6 h-6 rounded-full transition-all duration-300 flex items-center justify-center ${
                          isOn 
                            ? 'bg-red-500 shadow-[0_0_12px_rgba(239,68,68,0.85)] scale-110' 
                            : 'bg-neutral-500/10 border border-neutral-500/20'
                        }`}
                      >
                        {isOn && <div className="w-1.5 h-1.5 bg-white rounded-full opacity-60" />}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Column Decimals & Label Footer */}
              <div className="mt-2 flex flex-col items-center">
                <span className="font-mono text-xs font-bold text-red-500">{col.value}</span>
                <span className="text-[9px] font-semibold opacity-40 mt-0.5">{col.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Readout time */}
        <div className="mt-4 font-mono text-sm tracking-widest font-semibold px-4 py-1.5 rounded-full bg-neutral-500/5 border border-neutral-500/10">
          {hrs_formatted(h)}:{mins_formatted(m)}:{mins_formatted(s)}
        </div>
      </div>
    </div>
  );
}

function hrs_formatted(h: number) {
  return h.toString().padStart(2, '0');
}

function mins_formatted(m: number) {
  return m.toString().padStart(2, '0');
}
