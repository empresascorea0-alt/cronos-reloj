/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type ThemeId = 'oled' | 'cyber' | 'copper' | 'minimal' | 'space' | 'bold';

export interface ThemeConfig {
  id: ThemeId;
  name: string;
  bg: string;
  cardBg: string;
  text: string;
  textMuted: string;
  accent: string;
  accentGlow: string;
  border: string;
  ring: string;
  primaryButton: string;
  secondaryButton: string;
  dialBg: string;
}

export type ClockType = 'analog' | 'digital' | 'binary';

export type PuzzleType = 'none' | 'math' | 'memory' | 'reaction';

export interface Alarm {
  id: string;
  time: string; // "HH:MM" 24h format
  label: string;
  active: boolean;
  days: number[]; // 0-6 (Sunday-Saturday)
  soundType: 'chime' | 'pulse' | 'vintage' | 'zen';
  puzzleType: PuzzleType;
  puzzleDifficulty: 'easy' | 'medium' | 'hard';
  snoozeCount: number;
}

export interface Lap {
  id: string;
  lapNumber: number;
  lapTime: number; // in ms
  overallTime: number; // in ms
}

export type TabId = 'clock' | 'alarms' | 'stopwatch' | 'timer' | 'waves' | 'metronome';
