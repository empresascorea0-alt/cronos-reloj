/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioSynthesizer {
  private ctx: AudioContext | null = null;
  private currentAlarmInterval: number | null = null;
  
  // Wellness Wave nodes
  private waveGain: GainNode | null = null;
  private leftOsc: OscillatorNode | null = null;
  private rightOsc: OscillatorNode | null = null;
  private noiseNode: AudioWorkletNode | ScriptProcessorNode | null = null;
  private noiseGain: GainNode | null = null;

  init() {
    if (!this.ctx) {
      // Use fallback for older browsers just in case
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  getContext() {
    this.init();
    return this.ctx;
  }

  /**
   * Synthesizes a wood block tick sound
   */
  playTick(type: 'wood' | 'metal' | 'click' = 'wood') {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === 'wood') {
      // Low-to-high pitch sweep with short decay
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.05);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

      osc.start(now);
      osc.stop(now + 0.07);
    } else if (type === 'metal') {
      // Metallic higher frequency ping
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1800, now);
      osc.frequency.exponentialRampToValueAtTime(800, now + 0.04);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      osc.start(now);
      osc.stop(now + 0.06);
    } else {
      // Very short pure click
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1000, now);
      
      gain.gain.setValueAtTime(0.4, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

      osc.start(now);
      osc.stop(now + 0.02);
    }
  }

  /**
   * Play a single alarm note/beep
   */
  playBeep(freq: number, duration: number, volume = 0.2, type: OscillatorType = 'sine') {
    const ctx = this.getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration - 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  /**
   * Play a continuous looping alarm melody
   */
  startAlarmLoop(type: 'chime' | 'pulse' | 'vintage' | 'zen') {
    this.stopAlarmLoop();
    
    const ctx = this.getContext();
    if (!ctx) return;

    let step = 0;
    
    const playNextNote = () => {
      const now = ctx.currentTime;
      if (type === 'chime') {
        // Celestial chime arpeggio: C5 - E5 - G5 - C6
        const freqs = [523.25, 659.25, 783.99, 1046.50];
        const freq = freqs[step % freqs.length];
        this.playBeep(freq, 0.4, 0.25, 'sine');
      } else if (type === 'pulse') {
        // Cyber alert beep
        const freqs = [880, 880, 1100, 1100];
        const freq = freqs[step % freqs.length];
        this.playBeep(freq, 0.15, 0.2, 'square');
      } else if (type === 'vintage') {
        // High-frequency mechanical alarm ring sound
        this.playBeep(2500, 0.08, 0.3, 'sawtooth');
        setTimeout(() => this.playBeep(2200, 0.08, 0.3, 'sawtooth'), 100);
      } else {
        // Warm Zen ambient pad pulses
        const freqs = [220, 277.18, 329.63, 440];
        const freq = freqs[step % freqs.length];
        this.playBeep(freq, 0.8, 0.35, 'triangle');
      }
      step++;
    };

    // Run first step immediately
    playNextNote();

    const intervalMs = type === 'zen' ? 1000 : type === 'chime' ? 300 : type === 'pulse' ? 250 : 350;
    this.currentAlarmInterval = window.setInterval(playNextNote, intervalMs);
  }

  stopAlarmLoop() {
    if (this.currentAlarmInterval !== null) {
      clearInterval(this.currentAlarmInterval);
      this.currentAlarmInterval = null;
    }
  }

  /**
   * Starts synthesizing brainwaves (Binaural Beats + Noise)
   * Left Ear gets 'carrier' frequency, Right Ear gets 'carrier + beatFreq'
   */
  startWellnessWaves(waveType: 'alpha' | 'theta' | 'delta' | 'white' | 'pink', volume: number) {
    this.stopWellnessWaves();
    
    const ctx = this.getContext();
    if (!ctx) return;

    // Create main volume control
    this.waveGain = ctx.createGain();
    this.waveGain.gain.setValueAtTime(volume * 0.15, ctx.currentTime);
    this.waveGain.connect(ctx.destination);

    // 1. Binaural beat modes
    if (waveType === 'alpha' || waveType === 'theta' || waveType === 'delta') {
      const carrier = 150; // Low frequency carrier is comforting
      let beat = 10; // Alpha (10Hz)
      if (waveType === 'theta') beat = 6;  // Theta (6Hz)
      if (waveType === 'delta') beat = 2.5; // Delta (2.5Hz)

      // Left Channel
      this.leftOsc = ctx.createOscillator();
      this.leftOsc.type = 'sine';
      this.leftOsc.frequency.setValueAtTime(carrier, ctx.currentTime);
      
      const leftPanner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (leftPanner) {
        leftPanner.pan.setValueAtTime(-1, ctx.currentTime);
        this.leftOsc.connect(leftPanner);
        leftPanner.connect(this.waveGain);
      } else {
        this.leftOsc.connect(this.waveGain);
      }

      // Right Channel
      this.rightOsc = ctx.createOscillator();
      this.rightOsc.type = 'sine';
      this.rightOsc.frequency.setValueAtTime(carrier + beat, ctx.currentTime);

      const rightPanner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (rightPanner) {
        rightPanner.pan.setValueAtTime(1, ctx.currentTime);
        this.rightOsc.connect(rightPanner);
        rightPanner.connect(this.waveGain);
      } else {
        this.rightOsc.connect(this.waveGain);
      }

      this.leftOsc.start();
      this.rightOsc.start();
    } 
    // 2. Pure synthesized noise modes (White or Pink)
    else {
      const bufferSize = 2 * ctx.sampleRate;
      const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = noiseBuffer.getChannelData(0);

      if (waveType === 'white') {
        for (let i = 0; i < bufferSize; i++) {
          output[i] = Math.random() * 2 - 1;
        }
      } else {
        // Pink noise filter approximation
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.96900 * b2 + white * 0.1538520;
          b3 = 0.86650 * b3 + white * 0.3104856;
          b4 = 0.55000 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.0168980;
          output[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
          output[i] *= 0.11; // scaling factor
          b6 = white * 0.115926;
        }
      }

      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuffer;
      noiseSource.loop = true;
      
      this.noiseGain = ctx.createGain();
      this.noiseGain.gain.setValueAtTime(0.4, ctx.currentTime); // internal dampener
      
      noiseSource.connect(this.noiseGain);
      this.noiseGain.connect(this.waveGain);
      noiseSource.start();
      
      // Store reference to close it later (using leftOsc slot for simpler cleanup handle)
      this.leftOsc = noiseSource as any;
    }
  }

  setWellnessVolume(volume: number) {
    if (this.waveGain && this.ctx) {
      this.waveGain.gain.setValueAtTime(volume * 0.15, this.ctx.currentTime);
    }
  }

  stopWellnessWaves() {
    if (this.leftOsc) {
      try { this.leftOsc.stop(); } catch (e) {}
      this.leftOsc = null;
    }
    if (this.rightOsc) {
      try { this.rightOsc.stop(); } catch (e) {}
      this.rightOsc = null;
    }
    if (this.waveGain) {
      this.waveGain.disconnect();
      this.waveGain = null;
    }
  }
}

export const synth = new AudioSynthesizer();
