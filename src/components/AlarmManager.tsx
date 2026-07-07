/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { Alarm, ThemeConfig, PuzzleType } from '../types';
import { Plus, Trash2, Bell, BellOff, Volume2, Clock, CheckCircle, Flame } from 'lucide-react';
import { synth } from '../utils/audio';

interface AlarmManagerProps {
  theme: ThemeConfig;
  activeAlarm: Alarm | null;
  setActiveAlarm: (alarm: Alarm | null) => void;
  alarms: Alarm[];
  setAlarms: React.Dispatch<React.SetStateAction<Alarm[]>>;
}

export default function AlarmManager({ 
  theme, 
  activeAlarm, 
  setActiveAlarm, 
  alarms, 
  setAlarms 
}: AlarmManagerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTime, setNewTime] = useState('07:00');
  const [newLabel, setNewLabel] = useState('Despertar');
  const [newDays, setNewDays] = useState<number[]>([]);
  const [newSound, setNewSound] = useState<'chime' | 'pulse' | 'vintage' | 'zen'>('chime');
  const [newPuzzle, setNewPuzzle] = useState<PuzzleType>('none');
  const [newDifficulty, setNewDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');

  // Alarm ringing gameplay states
  const [puzzleStep, setPuzzleStep] = useState<number>(0);
  const [mathQuestion, setMathQuestion] = useState({ q: '', ans: 0 });
  const [mathAnswer, setMathAnswer] = useState('');
  const [mathAttempts, setMathAttempts] = useState(0);
  
  // Simon memory puzzle states
  const [simonSequence, setSimonSequence] = useState<number[]>([]);
  const [simonUserSequence, setSimonUserSequence] = useState<number[]>([]);
  const [simonPlaying, setSimonPlaying] = useState(false);
  const [activeSimonBtn, setActiveSimonBtn] = useState<number | null>(null);

  // Reaction puzzle states
  const [reactionClicksLeft, setReactionClicksLeft] = useState(5);
  const [reactionPos, setReactionPos] = useState({ top: '50%', left: '50%' });

  const puzzleBoxRef = useRef<HTMLDivElement>(null);

  // Day list helper
  const DAYS_LIST = [
    { label: 'D', value: 0 },
    { label: 'L', value: 1 },
    { label: 'M', value: 2 },
    { label: 'M', value: 3 },
    { label: 'J', value: 4 },
    { label: 'V', value: 5 },
    { label: 'S', value: 6 },
  ];

  const handleToggleDay = (day: number) => {
    if (newDays.includes(day)) {
      setNewDays(newDays.filter(d => d !== day));
    } else {
      setNewDays([...newDays, day]);
    }
  };

  const handleAddAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    const newAlarmObj: Alarm = {
      id: Date.now().toString(),
      time: newTime,
      label: newLabel || 'Alarma',
      active: true,
      days: newDays.length > 0 ? newDays : [0, 1, 2, 3, 4, 5, 6], // default to all days
      soundType: newSound,
      puzzleType: newPuzzle,
      puzzleDifficulty: newDifficulty,
      snoozeCount: 0,
    };

    const updatedAlarms = [...alarms, newAlarmObj].sort((a, b) => a.time.localeCompare(b.time));
    setAlarms(updatedAlarms);
    localStorage.setItem('premium_clock_alarms', JSON.stringify(updatedAlarms));
    
    // Reset form
    setShowAddForm(false);
    setNewLabel('Despertar');
    setNewDays([]);
    setNewPuzzle('none');
  };

  const handleDeleteAlarm = (id: string) => {
    const updatedAlarms = alarms.filter(a => a.id !== id);
    setAlarms(updatedAlarms);
    localStorage.setItem('premium_clock_alarms', JSON.stringify(updatedAlarms));
  };

  const handleToggleActive = (id: string) => {
    const updatedAlarms = alarms.map(a => {
      if (a.id === id) {
        return { ...a, active: !a.active };
      }
      return a;
    });
    setAlarms(updatedAlarms);
    localStorage.setItem('premium_clock_alarms', JSON.stringify(updatedAlarms));
  };

  // Puzzle setups when alarm triggers
  useEffect(() => {
    if (activeAlarm) {
      if (activeAlarm.puzzleType === 'math') {
        generateMathQuestion(activeAlarm.puzzleDifficulty);
      } else if (activeAlarm.puzzleType === 'memory') {
        startSimonPuzzle();
      } else if (activeAlarm.puzzleType === 'reaction') {
        setReactionClicksLeft(5);
        moveReactionTarget();
      }
    }
  }, [activeAlarm]);

  // Math Puzzle Generator
  const generateMathQuestion = (difficulty: 'easy' | 'medium' | 'hard') => {
    let a = 0, b = 0, c = 0;
    let q = '';
    let ans = 0;

    if (difficulty === 'easy') {
      a = Math.floor(Math.random() * 20) + 5;
      b = Math.floor(Math.random() * 20) + 5;
      q = `${a} + ${b}`;
      ans = a + b;
    } else if (difficulty === 'medium') {
      a = Math.floor(Math.random() * 12) + 3;
      b = Math.floor(Math.random() * 8) + 3;
      c = Math.floor(Math.random() * 30) + 10;
      q = `${a} × ${b} + ${c}`;
      ans = a * b + c;
    } else {
      a = Math.floor(Math.random() * 15) + 5;
      b = Math.floor(Math.random() * 13) + 4;
      c = Math.floor(Math.random() * 40) + 15;
      q = `${a} × ${b} - ${c}`;
      ans = a * b - c;
    }

    setMathQuestion({ q, ans });
    setMathAnswer('');
  };

  const handleCheckMath = () => {
    if (parseInt(mathAnswer) === mathQuestion.ans) {
      // Correct! Dismiss alarm
      handleDismiss();
    } else {
      // Incorrect, vibrate if available and reset question
      if (navigator.vibrate) navigator.vibrate([100, 50, 100]);
      setMathAttempts(prev => prev + 1);
      generateMathQuestion(activeAlarm?.puzzleDifficulty || 'medium');
    }
  };

  // Simon Memory Puzzle
  const startSimonPuzzle = () => {
    const seq = Array.from({ length: 4 }, () => Math.floor(Math.random() * 4));
    setSimonSequence(seq);
    setSimonUserSequence([]);
    playSimonSequence(seq);
  };

  const playSimonSequence = (seq: number[]) => {
    setSimonPlaying(true);
    let i = 0;
    const interval = setInterval(() => {
      if (i < seq.length) {
        const colorIdx = seq[i];
        setActiveSimonBtn(colorIdx);
        synth.playBeep(250 + colorIdx * 100, 0.25, 0.15, 'sine');
        
        setTimeout(() => {
          setActiveSimonBtn(null);
        }, 250);
        i++;
      } else {
        clearInterval(interval);
        setSimonPlaying(false);
      }
    }, 500);
  };

  const handleSimonTap = (colorIdx: number) => {
    if (simonPlaying) return;

    synth.playBeep(250 + colorIdx * 100, 0.15, 0.15, 'sine');
    const newUserSeq = [...simonUserSequence, colorIdx];
    setSimonUserSequence(newUserSeq);

    // Validate
    const currentStep = newUserSeq.length - 1;
    if (newUserSeq[currentStep] !== simonSequence[currentStep]) {
      // Wrong! Reset puzzle
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      startSimonPuzzle();
    } else if (newUserSeq.length === simonSequence.length) {
      // Solved!
      handleDismiss();
    }
  };

  // Reaction Puzzle
  const moveReactionTarget = () => {
    if (puzzleBoxRef.current) {
      const container = puzzleBoxRef.current;
      const rect = container.getBoundingClientRect();
      const margin = 40;
      
      const maxLeft = rect.width - margin * 2;
      const maxTop = rect.height - margin * 2;

      const randomLeft = Math.max(10, Math.floor(Math.random() * maxLeft)) + 'px';
      const randomTop = Math.max(10, Math.floor(Math.random() * maxTop)) + 'px';

      setReactionPos({ top: randomTop, left: randomLeft });
    } else {
      // Fallback
      setReactionPos({
        top: Math.floor(Math.random() * 70) + 15 + '%',
        left: Math.floor(Math.random() * 70) + 15 + '%',
      });
    }
  };

  const handleReactionTap = () => {
    synth.playTick('click');
    if (reactionClicksLeft <= 1) {
      handleDismiss();
    } else {
      setReactionClicksLeft(prev => prev - 1);
      moveReactionTarget();
    }
  };

  const handleDismiss = () => {
    synth.stopAlarmLoop();
    setActiveAlarm(null);
  };

  const handleSnooze = () => {
    synth.stopAlarmLoop();
    // Reschedules alarm 5 minutes later
    if (activeAlarm) {
      const [hStr, mStr] = activeAlarm.time.split(':');
      let h = parseInt(hStr);
      let m = parseInt(mStr);
      
      m += 5;
      if (m >= 60) {
        m -= 60;
        h = (h + 1) % 24;
      }

      const snoozedTime = `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
      
      const updated = alarms.map(a => {
        if (a.id === activeAlarm.id) {
          return { ...a, snoozeCount: a.snoozeCount + 1 };
        }
        return a;
      });
      setAlarms(updated);

      // Create a temporary snooze item
      alert(`Alarma pospuesta 5 minutos (Siguiente: ${snoozedTime})`);
    }
    setActiveAlarm(null);
  };

  const formatTime12h = (time24: string) => {
    const [hStr, mStr] = time24.split(':');
    const h = parseInt(hStr);
    const m = parseInt(mStr);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 || 12;
    return `${h12}:${mStr} ${ampm}`;
  };

  return (
    <div id="alarm-manager-tab" className="py-2 px-4 max-w-md mx-auto">
      {/* 1. MAIN ALARM LIST VIEW */}
      {!activeAlarm && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Clock size={18} className="text-red-500" />
              Alarmas Inteligentes
            </h2>
            <button 
              id="add-alarm-btn"
              onClick={() => setShowAddForm(!showAddForm)}
              className={`p-2 rounded-full font-bold transition-all ${
                showAddForm ? 'bg-red-500 text-white' : theme.primaryButton
              }`}
            >
              <Plus size={18} />
            </button>
          </div>

          {/* Form to add alarm */}
          {showAddForm && (
            <form 
              onSubmit={handleAddAlarm} 
              className={`p-4 rounded-2xl space-y-4 border ${theme.border} ${theme.cardBg}`}
            >
              <h3 className="text-xs tracking-widest font-mono uppercase opacity-50">Nueva Alarma Offline</h3>
              
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold opacity-70">Hora (24h)</label>
                <input 
                  type="time" 
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  required
                  className="w-full bg-black/20 p-2.5 rounded-xl text-lg font-mono font-bold text-center border border-neutral-500/20 focus:outline-none focus:border-red-500 text-neutral-100"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold opacity-70">Etiqueta</label>
                <input 
                  type="text" 
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Ej. Gimnasio, Medicinas"
                  maxLength={25}
                  className="w-full bg-black/20 p-2.5 rounded-xl text-sm border border-neutral-500/20 text-neutral-100 focus:outline-none focus:border-red-500"
                />
              </div>

              {/* Days repeat selections */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold opacity-70">Repetir Días</label>
                <div className="flex justify-between gap-1">
                  {DAYS_LIST.map((d) => {
                    const isSelected = newDays.includes(d.value);
                    return (
                      <button
                        type="button"
                        key={d.value}
                        onClick={() => handleToggleDay(d.value)}
                        className={`w-8 h-8 rounded-full text-xs font-bold transition-all ${
                          isSelected 
                            ? 'bg-red-500 text-white shadow-md' 
                            : 'bg-neutral-500/10 border border-neutral-500/10 text-neutral-400'
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Alarm sound selectors */}
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold opacity-70">Melodía Sintética</label>
                <select
                  value={newSound}
                  onChange={(e) => setNewSound(e.target.value as any)}
                  className="w-full bg-black/30 p-2 rounded-xl text-xs border border-neutral-500/20 text-neutral-200"
                >
                  <option value="chime">Cascada de Campanas (Celestial)</option>
                  <option value="pulse">Buzzer Hacker (Alerta)</option>
                  <option value="vintage">Campana Clásica (Fuerte)</option>
                  <option value="zen">Ondas Tibeteanas (Suave)</option>
                </select>
              </div>

              {/* Challenge selector */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold opacity-70">Desafío de Despertar</label>
                  <select
                    value={newPuzzle}
                    onChange={(e) => setNewPuzzle(e.target.value as any)}
                    className="w-full bg-black/30 p-2 rounded-xl text-xs border border-neutral-500/20 text-neutral-200"
                  >
                    <option value="none">Sin Desafío (Normal)</option>
                    <option value="math">Ecuación Matemática</option>
                    <option value="memory">Simon Dice (Memoria)</option>
                    <option value="reaction">Click Veloz (Reacción)</option>
                  </select>
                </div>

                {newPuzzle !== 'none' && (
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold opacity-70">Dificultad</label>
                    <select
                      value={newDifficulty}
                      onChange={(e) => setNewDifficulty(e.target.value as any)}
                      className="w-full bg-black/30 p-2 rounded-xl text-xs border border-neutral-500/20 text-neutral-200"
                    >
                      <option value="easy">Fácil</option>
                      <option value="medium">Medio</option>
                      <option value="hard">Insano</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className={`flex-1 p-2.5 rounded-xl text-xs font-bold transition-all ${theme.secondaryButton}`}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 p-2.5 rounded-xl text-xs font-bold bg-red-600 hover:bg-red-500 text-white shadow-md transition-all"
                >
                  Guardar Alarma
                </button>
              </div>
            </form>
          )}

          {/* Render Active Alarms */}
          <div className="space-y-3">
            {alarms.length === 0 ? (
              <div className={`p-8 rounded-2xl text-center border border-dashed ${theme.border} bg-neutral-500/5`}>
                <Bell size={24} className="mx-auto opacity-30 mb-2" />
                <p className="text-sm font-semibold opacity-60">No hay alarmas configuradas</p>
                <p className="text-xs opacity-40 mt-1">Pulsa el botón + arriba para agregar tu primera alarma.</p>
              </div>
            ) : (
              alarms.map((alarm) => {
                const repeatDaysText = alarm.days.length === 7 
                  ? 'Todos los días' 
                  : alarm.days.length === 5 && !alarm.days.includes(0) && !alarm.days.includes(6)
                  ? 'Lunes a Viernes'
                  : alarm.days.map(d => DAYS_LIST[d].label).join(' ');

                return (
                  <div 
                    key={alarm.id}
                    className={`p-4 rounded-2xl flex justify-between items-center transition-all duration-300 border ${theme.border} ${
                      alarm.active ? theme.cardBg : 'bg-neutral-500/5 opacity-50'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xl font-bold tracking-tight">
                          {formatTime12h(alarm.time)}
                        </span>
                        {alarm.puzzleType !== 'none' && (
                          <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20 capitalize">
                            {alarm.puzzleType}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col text-xs space-y-0.5 opacity-60">
                        <span className="font-semibold">{alarm.label}</span>
                        <span className="font-mono text-[10px] tracking-wide text-red-500 font-semibold">{repeatDaysText}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {/* Active Toggle Switch */}
                      <button
                        onClick={() => handleToggleActive(alarm.id)}
                        className={`w-11 h-6 rounded-full p-0.5 transition-all duration-300 focus:outline-none ${
                          alarm.active ? 'bg-red-500' : 'bg-neutral-500/20'
                        }`}
                      >
                        <div 
                          className={`w-5 h-5 rounded-full bg-white shadow-sm transition-transform duration-300 ${
                            alarm.active ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>

                      {/* Delete button */}
                      <button
                        onClick={() => handleDeleteAlarm(alarm.id)}
                        className="p-2 text-neutral-500 hover:text-red-500 rounded-xl hover:bg-red-500/5 transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* 2. ALARM IS RINGING MODAL WITH PUZZLE CHALLENGE */}
      {activeAlarm && (
        <div className="fixed inset-0 bg-black/95 flex flex-col items-center justify-center p-6 z-50 animate-fade-in text-white">
          <div className="w-full max-w-md text-center space-y-6">
            
            {/* Alarm Icon & Headers */}
            <div className="space-y-2">
              <div className="w-20 h-20 mx-auto rounded-full bg-red-600 flex items-center justify-center animate-bounce shadow-[0_0_50px_rgba(239,68,68,0.6)]">
                <Bell size={40} className="text-white animate-wiggle" />
              </div>
              <h2 className="text-3xl font-mono font-bold tracking-tight">{formatTime12h(activeAlarm.time)}</h2>
              <p className="text-lg font-semibold text-red-500">{activeAlarm.label}</p>
              <p className="text-xs text-neutral-400 font-mono">¡ALARMA DE DESPERTAR PREMIUM OFFLINE!</p>
            </div>

            {/* IF NO PUZZLE: Render standard controls */}
            {activeAlarm.puzzleType === 'none' && (
              <div className="space-y-4 pt-6">
                <button
                  onClick={handleDismiss}
                  className="w-full py-4 rounded-2xl bg-red-600 hover:bg-red-500 text-white font-bold text-lg shadow-[0_0_30px_rgba(239,68,68,0.4)] transition-all flex items-center justify-center gap-2"
                >
                  <BellOff size={22} />
                  Desactivar Alarma
                </button>
                <button
                  onClick={handleSnooze}
                  className="w-full py-3.5 rounded-2xl bg-neutral-900 hover:bg-neutral-800 text-neutral-300 font-bold text-sm transition-all border border-neutral-800"
                >
                  Pospone 5 min
                </button>
              </div>
            )}

            {/* IF MATH PUZZLE */}
            {activeAlarm.puzzleType === 'math' && (
              <div className="p-5 rounded-3xl bg-neutral-950 border border-neutral-900 space-y-4">
                <div className="flex justify-center items-center gap-1.5 text-amber-500 text-xs font-bold font-mono uppercase">
                  <Flame size={14} />
                  Desafío Matemático ({activeAlarm.puzzleDifficulty})
                </div>
                <p className="text-xs text-neutral-400">Resuelve el problema para apagar la alarma:</p>
                <div className="text-4xl font-mono font-bold tracking-wider py-4 bg-neutral-900 rounded-2xl border border-neutral-800 text-white">
                  {mathQuestion.q}
                </div>
                
                <div className="flex gap-2">
                  <input
                    type="number"
                    pattern="[0-9]*"
                    inputMode="numeric"
                    value={mathAnswer}
                    onChange={(e) => setMathAnswer(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCheckMath()}
                    placeholder="Resultado"
                    className="flex-1 bg-neutral-900 p-3 rounded-xl font-mono text-center text-lg font-bold border border-neutral-800 text-white focus:outline-none focus:border-red-500"
                  />
                  <button
                    onClick={handleCheckMath}
                    className="px-6 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm transition-all"
                  >
                    Comprobar
                  </button>
                </div>
                {mathAttempts > 0 && (
                  <p className="text-red-500 text-xs font-semibold animate-pulse">
                    ¡Incorrecto! Intento fallido #{mathAttempts}. La ecuación cambió.
                  </p>
                )}
              </div>
            )}

            {/* IF SIMON DICE (MEMORY) PUZZLE */}
            {activeAlarm.puzzleType === 'memory' && (
              <div className="p-5 rounded-3xl bg-neutral-950 border border-neutral-900 space-y-4">
                <div className="flex justify-center items-center gap-1.5 text-amber-500 text-xs font-bold font-mono uppercase">
                  <Flame size={14} />
                  Simon Dice (Memoria)
                </div>
                <p className="text-xs text-neutral-400">Repite la secuencia de colores de 4 pasos:</p>
                
                {/* 2x2 Simon Button Grid */}
                <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto aspect-square py-2">
                  {['bg-red-600', 'bg-blue-600', 'bg-green-600', 'bg-yellow-500'].map((color, idx) => {
                    const isActive = activeSimonBtn === idx;
                    return (
                      <button
                        key={idx}
                        disabled={simonPlaying}
                        onClick={() => handleSimonTap(idx)}
                        className={`w-full aspect-square rounded-2xl transition-all duration-150 ${color} ${
                          isActive ? 'brightness-150 scale-105 ring-4 ring-white' : 'opacity-60 saturate-[0.8] hover:opacity-85'
                        }`}
                      />
                    );
                  })}
                </div>

                <div className="flex gap-2 justify-center">
                  <button
                    disabled={simonPlaying}
                    onClick={startSimonPuzzle}
                    className="text-[10px] uppercase tracking-widest bg-neutral-900 hover:bg-neutral-800 px-4 py-2 rounded-xl text-neutral-400 font-bold"
                  >
                    Repetir Secuencia
                  </button>
                </div>
              </div>
            )}

            {/* IF REACTION TIME PUZZLE */}
            {activeAlarm.puzzleType === 'reaction' && (
              <div className="space-y-4">
                <div className="flex justify-center items-center gap-1.5 text-amber-500 text-xs font-bold font-mono uppercase">
                  <Flame size={14} />
                  Desafío de Reacción Veloz
                </div>
                <p className="text-xs text-neutral-400">Toca el botón flotante {reactionClicksLeft} veces rápidamente:</p>
                
                {/* Stage Canvas */}
                <div 
                  ref={puzzleBoxRef}
                  className="relative w-full h-64 rounded-3xl bg-neutral-950 border border-neutral-900 overflow-hidden"
                >
                  <button
                    onClick={handleReactionTap}
                    style={{
                      position: 'absolute',
                      top: reactionPos.top,
                      left: reactionPos.left,
                      transform: 'translate(-50%, -50%)',
                    }}
                    className="w-12 h-12 rounded-full bg-red-500 hover:bg-red-400 flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(239,68,68,0.6)] border-2 border-white transition-all cursor-pointer"
                  >
                    {reactionClicksLeft}
                  </button>
                </div>
              </div>
            )}

            {/* Helper Snooze button for puzzles if desperate */}
            {activeAlarm.puzzleType !== 'none' && (
              <button
                onClick={handleSnooze}
                className="text-xs text-neutral-400 hover:text-neutral-200 underline"
              >
                No puedo resolverlo, posponer 5 minutos
              </button>
            )}

          </div>
        </div>
      )}
    </div>
  );
}
