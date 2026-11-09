import { loadAudioSettings, saveAudioSettings } from './storage';
import { GameTheme } from '../types/game';

class SoundManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  // Settings
  private isMuted: boolean = false;
  private sfxEnabled: boolean = true;
  private musicEnabled: boolean = true;
  private sfxVolume: number = 0.85;
  private musicVolume: number = 0.75;

  // Music sequencer state
  private isBgmPlaying: boolean = false;
  private bgmIntervalId: number | null = null;
  private currentStep: number = 0;
  private bpm: number = 126;

  constructor() {
    const s = loadAudioSettings();
    this.isMuted = !s.soundEnabled;
    this.musicEnabled = s.musicEnabled;
    this.sfxVolume = s.sfxVolume ?? 0.85;
    this.musicVolume = s.musicVolume ?? 0.75;
  }

  private initAudio() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.musicGain = this.ctx.createGain();

        this.sfxGain.connect(this.masterGain);
        this.musicGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);

        this.updateGains();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private updateGains() {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 1, now);
    this.sfxGain.gain.setValueAtTime(this.sfxEnabled ? this.sfxVolume : 0, now);
    this.musicGain.gain.setValueAtTime(this.musicEnabled ? this.musicVolume : 0, now);
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    this.updateGains();
    if (muted) {
      this.stopBgm();
    } else if (this.musicEnabled) {
      this.startBgm();
    }
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    this.updateGains();
    if (!enabled) {
      this.stopBgm();
    } else if (!this.isMuted) {
      this.startBgm();
    }
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
    this.updateGains();
    saveAudioSettings({
      soundEnabled: !this.isMuted,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
      musicVolume: this.musicVolume,
      volume: (this.sfxVolume + this.musicVolume) / 2,
    });
  }

  public setSfxVolume(vol: number) {
    this.sfxVolume = Math.max(0, Math.min(1, vol));
    this.updateGains();
    saveAudioSettings({
      soundEnabled: !this.isMuted,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
      musicVolume: this.musicVolume,
      volume: (this.sfxVolume + this.musicVolume) / 2,
    });
  }

  public setMusicVolume(vol: number) {
    this.musicVolume = Math.max(0, Math.min(1, vol));
    this.updateGains();
    saveAudioSettings({
      soundEnabled: !this.isMuted,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
      musicVolume: this.musicVolume,
      volume: (this.sfxVolume + this.musicVolume) / 2,
    });
  }

  public setVolume(vol: number) {
    const clamped = Math.max(0, Math.min(1, vol));
    this.sfxVolume = clamped;
    this.musicVolume = clamped;
    this.updateGains();
    saveAudioSettings({
      soundEnabled: !this.isMuted,
      musicEnabled: this.musicEnabled,
      sfxEnabled: this.sfxEnabled,
      sfxVolume: this.sfxVolume,
      musicVolume: this.musicVolume,
      volume: clamped,
    });
  }

  public getSettings() {
    return {
      isMuted: this.isMuted,
      sfxEnabled: this.sfxEnabled,
      musicEnabled: this.musicEnabled,
      sfxVolume: this.sfxVolume,
      musicVolume: this.musicVolume,
    };
  }

  // ==========================================
  // BACKGROUND ARCADE MUSIC SEQUENCER (126 BPM)
  // ==========================================
  public startBgm() {
    if (this.isBgmPlaying || this.isMuted || !this.musicEnabled) return;
    this.initAudio();
    if (!this.ctx) return;

    this.isBgmPlaying = true;
    this.currentStep = 0;
    const stepDurationMs = (60 / this.bpm / 4) * 1000; // 16th note

    this.bgmIntervalId = window.setInterval(() => {
      this.playSequencerStep();
    }, stepDurationMs);
  }

  public stopBgm() {
    this.isBgmPlaying = false;
    if (this.bgmIntervalId) {
      clearInterval(this.bgmIntervalId);
      this.bgmIntervalId = null;
    }
  }

  private playSequencerStep() {
    if (!this.ctx || !this.musicGain || !this.musicEnabled || this.isMuted) return;

    const t = this.ctx.currentTime;
    const step = this.currentStep % 16;
    const bar = Math.floor(this.currentStep / 16) % 4;

    // 1. Kick Drum (Beats 0, 4, 8, 12)
    if (step === 0 || step === 4 || step === 8 || step === 12) {
      const kickOsc = this.ctx.createOscillator();
      const kickGain = this.ctx.createGain();

      kickOsc.type = 'sine';
      kickOsc.frequency.setValueAtTime(140, t);
      kickOsc.frequency.exponentialRampToValueAtTime(38, t + 0.12);

      kickGain.gain.setValueAtTime(0.35, t);
      kickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      kickOsc.connect(kickGain);
      kickGain.connect(this.musicGain);

      kickOsc.start(t);
      kickOsc.stop(t + 0.15);
    }

    // 2. Snappy Electro Snare / Clap on beats 4 and 12
    if (step === 4 || step === 12) {
      const bufferSize = this.ctx.sampleRate * 0.08;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;

      const snareNoise = this.ctx.createBufferSource();
      snareNoise.buffer = buffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(900, t);

      const snareGain = this.ctx.createGain();
      snareGain.gain.setValueAtTime(0.2, t);
      snareGain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);

      snareNoise.connect(filter);
      filter.connect(snareGain);
      snareGain.connect(this.musicGain);

      snareNoise.start(t);
      snareNoise.stop(t + 0.11);
    }

    // 3. Hi-Hat on every off-beat (2, 6, 10, 14)
    if (step % 2 === 0 && step % 4 !== 0) {
      const bufferSize = this.ctx.sampleRate * 0.03;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.25;

      const hat = this.ctx.createBufferSource();
      hat.buffer = buffer;
      const hatGain = this.ctx.createGain();
      hatGain.gain.setValueAtTime(0.12, t);
      hatGain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);

      hat.connect(hatGain);
      hatGain.connect(this.musicGain);

      hat.start(t);
      hat.stop(t + 0.04);
    }

    // 4. Bassline Synthesizer (Driving Cyber Synth Bass)
    // Progressions: Am (A1=55), F (F1=43.65), C (C2=65.4), G (G1=49)
    const rootNotes = [55, 43.65, 65.41, 48.99];
    const root = rootNotes[bar];

    if (step % 2 === 0) {
      const bassOsc = this.ctx.createOscillator();
      const bassFilter = this.ctx.createBiquadFilter();
      const bassGain = this.ctx.createGain();

      bassOsc.type = 'sawtooth';
      const oct = (step === 2 || step === 10) ? root * 2 : root;
      bassOsc.frequency.setValueAtTime(oct, t);

      bassFilter.type = 'lowpass';
      bassFilter.frequency.setValueAtTime(450, t);
      bassFilter.Q.setValueAtTime(4.0, t);

      bassGain.gain.setValueAtTime(0.16, t);
      bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      bassOsc.connect(bassFilter);
      bassFilter.connect(bassGain);
      bassGain.connect(this.musicGain);

      bassOsc.start(t);
      bassOsc.stop(t + 0.12);
    }

    // 5. Arpeggiator Lead Synth Stabs on upbeat steps
    if (step === 0 || step === 6 || step === 10 || step === 14) {
      const leadOsc = this.ctx.createOscillator();
      const leadGain = this.ctx.createGain();

      const leadChords = [
        [440, 523.25, 659.25], // Am (A4, C5, E5)
        [349.23, 440, 523.25], // F (F4, A4, C5)
        [523.25, 659.25, 783.99], // C (C5, E5, G5)
        [392, 493.88, 587.33], // G (G4, B4, D5)
      ];
      const noteIdx = Math.floor(step / 4) % 3;
      const freq = leadChords[bar][noteIdx];

      leadOsc.type = 'triangle';
      leadOsc.frequency.setValueAtTime(freq, t);

      leadGain.gain.setValueAtTime(0.09, t);
      leadGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      leadOsc.connect(leadGain);
      leadGain.connect(this.musicGain);

      leadOsc.start(t);
      leadOsc.stop(t + 0.19);
    }

    this.currentStep = (this.currentStep + 1) % 64;
  }

  // ==========================================
  // DISTINCT PROCEDURAL SOUND EFFECTS (SFX)
  // ==========================================

  // 1. PERFECT DROP: Crystalline ascending bell chime chord
  public playPerfect(combo: number) {
    if (this.isMuted || !this.sfxEnabled) return;
    this.initAudio();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
    const baseFreq = scale[Math.min(combo, scale.length - 1)];

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(baseFreq, t);
    osc1.frequency.exponentialRampToValueAtTime(baseFreq * 1.03, t + 0.15);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(baseFreq * 2.01, t);

    gainNode.gain.setValueAtTime(0.28, t);
    gainNode.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

    osc1.connect(gainNode);
    osc2.connect(gainNode);
    gainNode.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.68);
    osc2.stop(t + 0.68);
  }

  // 2. SLICE DROP: Crisp blade snap + solid thud
  public playSlice() {
    if (this.isMuted || !this.sfxEnabled) return;
    this.initAudio();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    // Laser/Blade Whoosh
    const bufferSize = this.ctx.sampleRate * 0.08;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, t);
    filter.Q.setValueAtTime(3.5, t);

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.setValueAtTime(0.3, t);
    noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(this.sfxGain);

    // Mechanical snap thud
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.12);

    oscGain.gain.setValueAtTime(0.25, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    osc.connect(oscGain);
    oscGain.connect(this.sfxGain);

    noise.start(t);
    osc.start(t);
    noise.stop(t + 0.09);
    osc.stop(t + 0.15);
  }

  // 3. COMBO SURGE: Hypercharge electric sweep
  public playComboSurge() {
    if (this.isMuted || !this.sfxEnabled) return;
    this.initAudio();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(1100, t + 0.38);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.exponentialRampToValueAtTime(2800, t + 0.38);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.52);
  }

  // 4. GAME OVER: Deep descending bass collapse + shattering rumble
  public playGameOver() {
    if (this.isMuted || !this.sfxEnabled) return;
    this.initAudio();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(32, t + 0.7);

    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.75);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, t);
    filter.frequency.exponentialRampToValueAtTime(60, t + 0.7);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.8);
  }

  // 5. THEME SWITCH SFX: Specialized sound per theme!
  public playThemeSwitch(theme: GameTheme) {
    if (this.isMuted || !this.sfxEnabled) return;
    this.initAudio();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;

    if (theme === 'dollar') {
      // Crisp Cash Register / Coin Jingle (Ka-Ching!)
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(987.77, t);
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1318.51, t + 0.07);

      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(this.sfxGain);

      osc1.start(t);
      osc2.start(t + 0.07);
      osc1.stop(t + 0.5);
      osc2.stop(t + 0.5);
      return;
    }

    if (theme === 'cyberpunk') {
      // Digital Laser Warp
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(220, t + 0.25);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.32);
      return;
    }

    if (theme === 'celestial') {
      // Shimmering Cosmic Chime
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1046.5, t);
      osc.frequency.exponentialRampToValueAtTime(1567.98, t + 0.3);

      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);

      osc.connect(gain);
      gain.connect(this.sfxGain);

      osc.start(t);
      osc.stop(t + 0.52);
      return;
    }

    // Default Magma: Fire whoosh
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.2);

    gain.gain.setValueAtTime(0.25, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.38);
  }

  // 6. Snappy UI Click
  public playClick() {
    if (this.isMuted || !this.sfxEnabled) return;
    this.initAudio();
    if (!this.ctx || !this.sfxGain) return;

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(650, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.04);

    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);

    osc.connect(gain);
    gain.connect(this.sfxGain);

    osc.start(t);
    osc.stop(t + 0.05);
  }
}

export const sound = new SoundManager();
