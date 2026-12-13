import { SongId, ZoneId } from '../types';
import { SONGS } from '../data/songs';

export type BattleMusicMood = 'neutral' | 'resonance' | 'fuzz';

interface StrumChord {
  strings: number[]; // 5-6 guitar string frequencies low -> high
  bass: number;
}

// Authentic warm open-position guitar chord voicings (Hz)
const GUITAR_CHORDS: Record<string, StrumChord> = {
  G: { bass: 98.0, strings: [98.0, 123.47, 146.83, 196.0, 246.94, 392.0] },
  Em: { bass: 82.41, strings: [82.41, 123.47, 164.81, 196.0, 246.94, 329.63] },
  C: { bass: 130.81, strings: [130.81, 164.81, 196.0, 261.63, 329.63] },
  Cmaj7: { bass: 130.81, strings: [130.81, 164.81, 196.0, 246.94, 329.63] },
  D: { bass: 146.83, strings: [146.83, 220.0, 293.66, 369.99] },
  Dsus4: { bass: 146.83, strings: [146.83, 220.0, 293.66, 392.0] },
  Am: { bass: 110.0, strings: [110.0, 164.81, 220.0, 261.63, 329.63] },
  Dm: { bass: 146.83, strings: [146.83, 220.0, 293.66, 349.23] },
  Gm: { bass: 98.0, strings: [98.0, 146.83, 196.0, 233.08, 293.66] },
  Bb: { bass: 116.54, strings: [116.54, 174.61, 233.08, 293.66, 349.23] },
  A7: { bass: 110.0, strings: [110.0, 164.81, 196.0, 277.18, 329.63] },
  F: { bass: 87.31, strings: [87.31, 130.81, 174.61, 220.0, 261.63, 349.23] },
};

class LoFiSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbSend: GainNode | null = null;
  private tapeComp: DynamicsCompressorNode | null = null;
  private muted = false;
  private seqTimer: number | null = null;
  private nextNoteTime = 0;
  private currentZone: ZoneId | null = null;
  private inBattle = false;
  private battleMood: BattleMusicMood = 'neutral';
  private step = 0;
  private lastSawFreq = 392;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();

      // Master chain: dry/wet -> warm tape saturation -> tape lowpass -> compressor -> master gain
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;

      this.tapeComp = this.ctx.createDynamicsCompressor();
      this.tapeComp.threshold.value = -16;
      this.tapeComp.knee.value = 18;
      this.tapeComp.ratio.value = 5;
      this.tapeComp.attack.value = 0.008;
      this.tapeComp.release.value = 0.16;

      const tapeFilter = this.ctx.createBiquadFilter();
      tapeFilter.type = 'lowpass';
      tapeFilter.frequency.value = 4600;
      tapeFilter.Q.value = 0.7;

      const tapeSat = this.ctx.createWaveShaper();
      tapeSat.curve = this.makeWarmCurve(18);
      tapeSat.oversample = '2x';

      this.dryBus = this.ctx.createGain();
      this.dryBus.gain.value = 0.82;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = 1.0;

      // Algorithmic studio room reverb (Pet Sounds lo-fi room)
      const convolver = this.ctx.createConvolver();
      convolver.buffer = this.createRoomImpulse(1.55, 2.8);
      this.reverbSend = this.ctx.createGain();
      this.reverbSend.gain.value = 0.34;

      this.musicBus.connect(this.dryBus);
      const musicRev = this.ctx.createGain();
      musicRev.gain.value = 0.28;
      this.musicBus.connect(musicRev);
      musicRev.connect(this.reverbSend);

      this.dryBus.connect(tapeSat);
      this.reverbSend.connect(convolver);
      convolver.connect(tapeSat);

      tapeSat.connect(tapeFilter);
      tapeFilter.connect(this.tapeComp);
      this.tapeComp.connect(this.master);
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.42, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private createRoomImpulse(duration: number, decay: number): AudioBuffer {
    const sr = this.ctx!.sampleRate;
    const len = Math.floor(sr * duration);
    const buf = this.ctx!.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        const white = Math.random() * 2 - 1;
        // Simple 1-pole lowpass so the room sounds wooden & warm, not metallic
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return buf;
  }

  private makeWarmCurve(amount: number): Float32Array<ArrayBuffer> {
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + amount) * x * 20 * (Math.PI / 180)) / (Math.PI + amount * Math.abs(x));
    }
    return curve;
  }

  private connectVoice(node: AudioNode, reverbAmount = 0.35, isMusic = false): void {
    if (!this.dryBus || !this.reverbSend || !this.musicBus || !this.ctx) return;
    if (isMusic) {
      node.connect(this.musicBus);
      return;
    }
    node.connect(this.dryBus);
    if (reverbAmount > 0) {
      const send = this.ctx.createGain();
      send.gain.value = reverbAmount;
      node.connect(send);
      send.connect(this.reverbSend);
    }
  }

  private duckMusic(holdSec = 0.9, duckLevel = 0.16): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;
    const g = this.musicBus.gain;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(duckLevel, now + 0.05);
    g.setValueAtTime(duckLevel, now + holdSec);
    g.linearRampToValueAtTime(1.0, now + holdSec + 0.55);
  }

  private getCurrentKey(): 'G' | 'Dm' | 'C' {
    if (this.inBattle) return 'G';
    if (this.currentZone === 'circus_1945') return 'Dm';
    if (this.currentZone === 'secret_attic' || this.currentZone === 'secret_hotel') return 'C';
    return 'G';
  }

  private getKeyScale(): { root: number; chord: StrumChord; subdom: StrumChord; pentatonic: number[] } {
    const k = this.getCurrentKey();
    if (k === 'Dm') {
      return {
        root: 73.42, // D2
        chord: GUITAR_CHORDS.Dm,
        subdom: GUITAR_CHORDS.Gm,
        pentatonic: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33],
      };
    }
    if (k === 'C') {
      return {
        root: 65.41, // C2
        chord: GUITAR_CHORDS.C,
        subdom: GUITAR_CHORDS.F,
        pentatonic: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
      };
    }
    return {
      root: 98.0, // G2
      chord: GUITAR_CHORDS.G,
      subdom: GUITAR_CHORDS.C,
      pentatonic: [196.0, 220.0, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33],
    };
  }

  // ---- LOOKAHEAD SCHEDULER (tight musical groove) ----

  public startAmbient(zone: ZoneId): void {
    this.inBattle = false;
    if (this.currentZone === zone && this.seqTimer !== null) return;
    this.stopAmbient();
    this.currentZone = zone;
    this.step = 0;
    this.startScheduler();
  }

  public startBattleMusic(mood: BattleMusicMood = 'neutral'): void {
    this.inBattle = true;
    this.battleMood = mood;
    this.step = 0;
    if (this.seqTimer === null) {
      this.startScheduler();
    }
  }

  public setBattleMood(mood: BattleMusicMood): void {
    this.battleMood = mood;
  }

  public stopBattleMusic(zone: ZoneId): void {
    this.inBattle = false;
    this.currentZone = null;
    this.startAmbient(zone);
  }

  public stopAmbient(): void {
    if (this.seqTimer !== null) {
      clearInterval(this.seqTimer);
      this.seqTimer = null;
    }
    this.currentZone = null;
  }

  private getStepDuration(): number {
    if (this.inBattle) {
      // Energetic Holland 1945 folk-punk 8th-note grid (~156 BPM)
      return this.battleMood === 'resonance' ? 0.21 : 0.185;
    }
    switch (this.currentZone) {
      case 'carrot_garden':
        return 0.24; // warm folk 8th-notes
      case 'postcard_sea':
        return 0.215; // swaying 6/8 Aeroplane waltz!
      case 'circus_1945':
        return 0.23; // Balkan brass 6/8 funeral march (The Fool)
      case 'thunder_clouds':
        return 0.21; // surging 6/8 Oh Comely / Ghost
      case 'farewell_room':
        return 0.29; // intimate slow acoustic arpeggio (Two-Headed Boy Pt. 2)
      case 'secret_attic':
        return 0.27; // intimate candlelit attic fingerpicking
      case 'secret_bridge':
        return 0.22; // hypnotic Communist Daughter / Untitled drone
      case 'secret_spain_star':
        return 0.25; // celestial starry waltz
      case 'secret_hotel':
        return 0.26; // warm lobby 1908 waltz
      default:
        return 0.23;
    }
  }

  private startScheduler(): void {
    if (this.seqTimer !== null) clearInterval(this.seqTimer);
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.06;
    }
    this.seqTimer = window.setInterval(() => {
      if (!this.ctx || this.muted || this.ctx.state !== 'running') return;
      if (this.nextNoteTime < this.ctx.currentTime - 0.2) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      const lookahead = 0.18;
      while (this.nextNoteTime < this.ctx.currentTime + lookahead) {
        if (this.inBattle) {
          this.scheduleBattleStep(this.step, this.nextNoteTime);
        } else if (this.currentZone) {
          this.scheduleZoneStep(this.currentZone, this.step, this.nextNoteTime);
        }
        this.nextNoteTime += this.getStepDuration();
        this.step++;
      }
    }, 45);
  }

  // ---- ZONE COMPOSITIONS ----

  private scheduleZoneStep(zone: ZoneId, step: number, time: number): void {
    if (zone === 'carrot_garden') {
      // 8-step folk bar: G -> Em -> Cmaj7 -> D (warm King of Carrot Flowers Pt.1 feel)
      const bar = Math.floor(step / 8) % 4;
      const b = step % 8;
      const prog = ['G', 'Em', 'Cmaj7', 'D'];
      const chord = GUITAR_CHORDS[prog[bar]];

      // Classic folk strum pattern: D - D U - U D U
      if (b === 0) {
        this.strumGuitar(chord, 'down', 0.14, 0.85, time);
        this.playWarmBass(chord.bass, 0.11, 0.9, time, false);
      } else if (b === 2) {
        this.strumGuitar(chord, 'down', 0.11, 0.5, time);
      } else if (b === 3) {
        this.strumGuitar(chord, 'up', 0.085, 0.35, time);
      } else if (b === 5) {
        this.strumGuitar(chord, 'up', 0.085, 0.35, time);
      } else if (b === 6) {
        this.strumGuitar(chord, 'down', 0.11, 0.45, time);
      } else if (b === 7) {
        this.strumGuitar(chord, 'up', 0.07, 0.3, time);
      }

      // Gentle nostalgic accordion/vocal-like melody every 2nd cycle
      const phrase = Math.floor(step / 32) % 2;
      if (phrase === 1) {
        const mel: Array<[number, number, number]> = [
          [0, 392.0, 0.7],
          [3, 329.63, 0.5],
          [6, 293.66, 0.6],
          [8, 246.94, 0.9],
          [12, 293.66, 0.6],
          [16, 329.63, 0.8],
          [20, 392.0, 0.6],
          [24, 293.66, 1.1],
        ];
        const pos = step % 32;
        for (const [mStep, freq, dur] of mel) {
          if (pos === mStep) this.playAccordionVoice(freq, 0.065, dur, time);
        }
      }
    } else if (zone === 'postcard_sea') {
      // Iconic 6/8 waltz (In the Aeroplane Over the Sea): G - Em - C - D (2 bars each = 12 steps)
      const bar = Math.floor(step / 12) % 4;
      const b = step % 12;
      const prog = ['G', 'Em', 'C', 'D'];
      const chord = GUITAR_CHORDS[prog[bar]];

      // Swaying 6/8 driving acoustic guitar: ONE-two-three FOUR-five-six
      if (b === 0 || b === 6) {
        this.strumGuitar(chord, 'down', 0.15, 0.85, time);
        this.playWarmBass(chord.bass, 0.12, 0.95, time, false);
        this.playKick(0.11, time);
      } else if (b === 2 || b === 8) {
        this.strumGuitar(chord, 'down', 0.095, 0.42, time);
      } else if (b === 3 || b === 9) {
        this.strumGuitar(chord, 'up', 0.085, 0.36, time);
        this.playBrushSnare(0.045, time);
      } else if (b === 4 || b === 10) {
        this.strumGuitar(chord, 'down', 0.09, 0.35, time);
      } else if (b === 5 || b === 11) {
        this.strumGuitar(chord, 'up', 0.07, 0.28, time);
      }

      // Soaring, mournful Singing Saw waltz melody!
      const pos48 = step % 48;
      const sawMelody: Array<[number, number, number]> = [
        [0, 587.33, 1.15], // D5
        [6, 493.88, 0.95], // B4
        [10, 523.25, 0.45], // C5
        [12, 493.88, 1.15], // B4
        [18, 392.0, 1.1], // G4
        [24, 523.25, 1.15], // C5
        [30, 493.88, 0.85], // B4
        [34, 440.0, 0.45], // A4
        [36, 440.0, 1.15], // A4
        [42, 369.99, 1.05], // F#4
      ];
      for (const [mStep, freq, dur] of sawMelody) {
        if (pos48 === mStep) {
          this.playSingingSaw(freq, 0.085, dur, time - (this.ctx?.currentTime ?? 0), true);
        }
      }

      // Warm flugelhorn swell on chord changes
      if (b === 0) {
        this.playBrassVoice(chord.strings[2], 0.045, 1.4, time);
      }
    } else if (zone === 'circus_1945') {
      // Balkan / Eastern European brass funeral waltz (The Fool): Dm - A7 - Dm - Gm - Bb - A7 (6/8)
      const bar = Math.floor(step / 6) % 8;
      const b = step % 6;
      const prog = ['Dm', 'Dm', 'Gm', 'A7', 'Dm', 'Bb', 'Gm', 'A7'];
      const chord = GUITAR_CHORDS[prog[bar]];

      // Oom-pah-pah circus brass & accordion
      if (b === 0) {
        this.playKick(0.14, time);
        this.playBrassVoice(chord.bass, 0.11, 0.65, time); // tuba/euphonium oom
      } else if (b === 2 || b === 4) {
        this.playAccordionVoice(chord.strings[1], 0.06, 0.32, time);
        this.playAccordionVoice(chord.strings[2], 0.055, 0.32, time);
        this.playBrassVoice(chord.strings[2], 0.055, 0.34, time);
        this.playTambourine(0.032, time);
      } else if (b === 3) {
        this.playBrushSnare(0.05, time);
      }

      // Soulful mournful trumpet melody (D harmonic minor!)
      const pos48 = step % 48;
      const hornMel: Array<[number, number, number]> = [
        [0, 293.66, 0.8], // D4
        [4, 349.23, 0.45], // F4
        [6, 440.0, 0.95], // A4
        [10, 466.16, 0.45], // Bb4
        [12, 392.0, 0.9], // G4
        [16, 349.23, 0.45], // F4
        [18, 329.63, 0.95], // E4
        [22, 277.18, 0.45], // C#4
        [24, 293.66, 0.85], // D4
        [30, 466.16, 0.85], // Bb4
        [34, 440.0, 0.45], // A4
        [36, 392.0, 0.85], // G4
        [40, 349.23, 0.45], // F4
        [42, 329.63, 1.1], // E4
      ];
      for (const [mStep, freq, dur] of hornMel) {
        if (pos48 === mStep) {
          this.playBrassVoice(freq, 0.095, dur, time);
        }
      }
    } else if (zone === 'thunder_clouds') {
      // Surging 6/8 Oh Comely / Ghost: Em - C - G - D with uilleann-pipe drone & singing saw
      const bar = Math.floor(step / 6) % 4;
      const b = step % 6;
      const prog = ['Em', 'C', 'G', 'D'];
      const chord = GUITAR_CHORDS[prog[bar]];

      // Sustained bagpipe/organ fifth drone on bar start
      if (b === 0) {
        this.playPipeDrone(82.41, 0.045, 1.35, time);
        this.playPipeDrone(123.47, 0.035, 1.35, time);
        this.strumGuitar(chord, 'down', 0.145, 0.8, time);
        this.playWarmBass(chord.bass, 0.12, 0.85, time, true);
        this.playKick(0.11, time);
      } else if (b === 2 || b === 4) {
        this.strumGuitar(chord, 'down', 0.1, 0.4, time);
      } else if (b === 3 || b === 5) {
        this.strumGuitar(chord, 'up', 0.085, 0.32, time);
        if (b === 3) this.playBrushSnare(0.055, time);
      }

      // Haunting high singing saw over the storm
      const pos24 = step % 24;
      const cloudSaw: Array<[number, number, number]> = [
        [0, 659.25, 1.05], // E5
        [6, 523.25, 0.95], // C5
        [12, 587.33, 0.95], // D5
        [16, 493.88, 0.55], // B4
        [18, 440.0, 1.0], // A4
      ];
      for (const [mStep, freq, dur] of cloudSaw) {
        if (pos24 === mStep) {
          this.playSingingSaw(freq, 0.075, dur, time - (this.ctx?.currentTime ?? 0), true);
        }
      }
    } else if (zone === 'farewell_room') {
      // Intimate Two-Headed Boy Pt. 2 solo acoustic fingerpicking + gentle strum
      const bar = Math.floor(step / 6) % 4;
      const b = step % 6;
      const prog = ['G', 'C', 'Dsus4', 'G'];
      const chord = GUITAR_CHORDS[prog[bar]];
      const s = chord.strings;

      if (b === 0) {
        this.pluckString(s[0], 0.12, 1.4, time);
      } else if (b === 1) {
        this.pluckString(s[2 % s.length], 0.09, 1.1, time);
      } else if (b === 2) {
        this.pluckString(s[3 % s.length], 0.09, 1.1, time);
      } else if (b === 3) {
        this.strumGuitar(chord, 'down', 0.095, 0.95, time);
      } else if (b === 4) {
        this.pluckString(s[s.length - 1], 0.08, 1.1, time);
      } else if (b === 5) {
        this.pluckString(s[2 % s.length], 0.07, 0.9, time);
      }
    } else if (zone === 'secret_attic') {
      // Intimate candlelit attic lullaby: Am -> F -> C -> G
      const bar = Math.floor(step / 6) % 4;
      const b = step % 6;
      const prog = ['Am', 'F', 'C', 'G'];
      const chord = GUITAR_CHORDS[prog[bar]];
      const s = chord.strings;
      if (b === 0) {
        this.pluckString(s[0], 0.11, 1.3, time);
        this.playAccordionVoice(s[s.length - 1], 0.04, 1.2, time);
      } else if (b === 2) {
        this.pluckString(s[2 % s.length], 0.085, 0.95, time);
      } else if (b === 4) {
        this.pluckString(s[s.length - 1], 0.08, 1.0, time);
      }
    } else if (zone === 'secret_bridge') {
      // Hypnotic Communist Daughter / Untitled underwater pipe drone & muted guitar
      const bar = Math.floor(step / 6) % 4;
      const b = step % 6;
      const prog = ['Em', 'G', 'D', 'Em'];
      const chord = GUITAR_CHORDS[prog[bar]];
      if (b === 0) {
        this.playPipeDrone(82.41, 0.055, 1.4, time);
        this.playPipeDrone(164.81, 0.03, 1.4, time);
        this.strumGuitar(chord, 'down', 0.1, 0.9, time);
      } else if (b === 3) {
        this.playTambourine(0.03, time);
        this.playSingingSaw(chord.strings[chord.strings.length - 1] * 1.5, 0.055, 1.1, time - (this.ctx?.currentTime ?? 0), true);
      }
    } else if (zone === 'secret_spain_star') {
      // Celestial starry rings around the sun: Cmaj7 -> G -> Dsus4 -> Em
      const bar = Math.floor(step / 6) % 4;
      const b = step % 6;
      const prog = ['Cmaj7', 'G', 'Dsus4', 'Em'];
      const chord = GUITAR_CHORDS[prog[bar]];
      if (b === 0) {
        this.strumGuitar(chord, 'down', 0.12, 1.2, time);
        this.playSingingSaw(chord.strings[chord.strings.length - 1] * 2, 0.06, 1.3, time - (this.ctx?.currentTime ?? 0), true);
      } else if (b === 3) {
        this.strumGuitar(chord, 'up', 0.075, 0.7, time);
        this.playBrassVoice(chord.strings[1], 0.04, 1.1, time);
      }
    } else if (zone === 'secret_hotel') {
      // Warm nostalgic 1908 seaside lobby waltz: F -> C -> G -> Am
      const bar = Math.floor(step / 6) % 4;
      const b = step % 6;
      const prog = ['F', 'C', 'G', 'Am'];
      const chord = GUITAR_CHORDS[prog[bar]];
      if (b === 0) {
        this.playWarmBass(chord.bass, 0.1, 0.9, time, false);
        this.playAccordionVoice(chord.strings[1], 0.055, 0.9, time);
        this.playAccordionVoice(chord.strings[2], 0.05, 0.9, time);
      } else if (b === 2 || b === 4) {
        this.strumGuitar(chord, 'up', 0.075, 0.45, time);
      } else if (b === 3) {
        this.playSingingSaw(chord.strings[chord.strings.length - 1] * 1.5, 0.045, 0.9, time - (this.ctx?.currentTime ?? 0), true);
      }
    }
  }

  // ---- DYNAMIC BATTLE COMPOSITION (Holland, 1945 folk-punk energy!) ----

  private scheduleBattleStep(step: number, time: number): void {
    const bar = Math.floor(step / 8) % 4;
    const b = step % 8;

    const prog =
      this.battleMood === 'resonance'
        ? ['G', 'C', 'D', 'Em']
        : this.battleMood === 'fuzz'
          ? ['Em', 'C', 'G', 'D']
          : ['G', 'Em', 'C', 'D'];
    const chord = GUITAR_CHORDS[prog[bar]];

    // Frantic Holland 1945 acoustic punk strumming!
    const dir = b % 2 === 0 ? 'down' : 'up';
    const accent = b === 0 || b === 3 || b === 6 ? 0.15 : 0.095;
    this.strumGuitar(chord, dir, accent, 0.36, time);

    // Punchy fuzz bass + punk drums
    if (b === 0 || b === 4) {
      this.playKick(this.battleMood === 'fuzz' ? 0.17 : 0.13, time);
      this.playWarmBass(chord.bass, this.battleMood === 'fuzz' ? 0.16 : 0.11, 0.42, time, true);
    }
    if (b === 2 || b === 6) {
      this.playBrushSnare(this.battleMood === 'fuzz' ? 0.1 : 0.07, time);
      this.playTambourine(0.05, time);
    }

    // Dynamic lead layer responds to player's path!
    if (this.battleMood === 'resonance') {
      // Soaring singing saw + bright horn counter-melody
      const pos32 = step % 32;
      const resMel: Array<[number, number, number]> = [
        [0, 587.33, 0.65],
        [4, 493.88, 0.55],
        [8, 523.25, 0.7],
        [14, 587.33, 0.45],
        [16, 659.25, 0.75],
        [24, 493.88, 0.7],
      ];
      for (const [mStep, freq, dur] of resMel) {
        if (pos32 === mStep) {
          this.playSingingSaw(freq, 0.09, dur, time - (this.ctx?.currentTime ?? 0), true);
        }
      }
    } else if (this.battleMood === 'fuzz') {
      // Roaring overdriven brass stabs
      if (b === 0 || b === 3) {
        this.playBrassVoice(chord.strings[2], 0.11, 0.38, time);
        this.playBrassVoice(chord.strings[3 % chord.strings.length], 0.09, 0.38, time);
      }
    } else {
      // Neutral: driving folk-punk brass riff
      if (b === 0) {
        this.playBrassVoice(chord.strings[2], 0.08, 0.5, time);
      } else if (b === 5) {
        this.playBrassVoice(chord.strings[3 % chord.strings.length], 0.075, 0.35, time);
      }
    }
  }

  // ---- EXPRESSIVE INSTRUMENTS ----

  private strumGuitar(
    chord: StrumChord,
    dir: 'down' | 'up',
    volume: number,
    duration: number,
    time: number,
    isMusic = true
  ): void {
    const list = dir === 'down' ? chord.strings : [...chord.strings].reverse();
    const stagger = dir === 'down' ? 0.013 : 0.009;
    const perStringVol = volume / Math.sqrt(list.length);
    list.forEach((freq, idx) => {
      this.pluckString(freq, perStringVol, duration, time + idx * stagger, isMusic);
    });
  }

  private pluckString(
    freq: number,
    volume: number,
    duration: number,
    time: number,
    isMusic = true
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    const bodyFilter = this.ctx.createBiquadFilter();
    const lowpass = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Slightly detuned sawtooth + triangle emulates rich acoustic steel strings
    osc.type = 'sawtooth';
    oscHarm.type = 'triangle';
    const microDetune = (Math.random() - 0.5) * 2.2;
    osc.frequency.setValueAtTime(freq, time);
    osc.detune.setValueAtTime(microDetune, time);
    oscHarm.frequency.setValueAtTime(freq * 2, time);

    // Acoustic wooden guitar body warmth boost around 240Hz
    bodyFilter.type = 'peaking';
    bodyFilter.frequency.value = 240;
    bodyFilter.Q.value = 1.2;
    bodyFilter.gain.value = 4.5;

    // Bright pick transient decaying into warm wood tone
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(Math.min(4200, freq * 11), time);
    lowpass.frequency.exponentialRampToValueAtTime(Math.max(380, freq * 2.4), time + duration);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.28;

    gain.gain.setValueAtTime(0.0005, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(bodyFilter);
    oscHarm.connect(harmGain);
    harmGain.connect(bodyFilter);
    bodyFilter.connect(lowpass);
    lowpass.connect(gain);
    this.connectVoice(gain, 0.28, isMusic);

    osc.start(time);
    oscHarm.start(time);
    osc.stop(time + duration + 0.04);
    oscHarm.stop(time + duration + 0.04);
  }

  private playWarmBass(
    freq: number,
    volume: number,
    duration: number,
    time: number,
    fuzzy: boolean
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = fuzzy ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(fuzzy ? 560 : 280, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + duration);

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.12, true);

    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  private playPipeDrone(freq: number, volume: number, duration: number, time: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'bandpass';
    filter.frequency.value = freq * 3;
    filter.Q.value = 1.6;

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.25);
    gain.gain.linearRampToValueAtTime(volume * 0.8, time + duration - 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.45, true);

    osc.start(time);
    osc.stop(time + duration + 0.05);
  }

  private playBrassVoice(
    freq: number,
    volume: number,
    duration: number,
    time: number,
    isMusic = true
  ): void {
    if (!this.ctx) return;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 1.004, time);

    // Expressive brass vibrato
    lfo.frequency.value = 4.8;
    lfoGain.gain.value = freq * 0.007;
    lfo.connect(lfoGain);
    lfoGain.connect(o1.frequency);

    // Classic brassy filter bloom
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, time);
    filter.frequency.linearRampToValueAtTime(1450, time + 0.11);
    filter.frequency.exponentialRampToValueAtTime(520, time + duration);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.065);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    o1.connect(filter);
    o2.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.42, isMusic);

    o1.start(time);
    o2.start(time);
    lfo.start(time);
    o1.stop(time + duration + 0.05);
    o2.stop(time + duration + 0.05);
    lfo.stop(time + duration + 0.05);
  }

  private playAccordionVoice(
    freq: number,
    volume: number,
    duration: number,
    time: number,
    isMusic = true
  ): void {
    if (!this.ctx) return;
    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    // Musette detuned reeds
    o1.type = 'sawtooth';
    o2.type = 'sawtooth';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 1.009, time);

    filter.type = 'bandpass';
    filter.frequency.value = Math.min(1800, freq * 3.2);
    filter.Q.value = 1.1;

    gain.gain.setValueAtTime(0.0008, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + duration);

    o1.connect(filter);
    o2.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.35, isMusic);

    o1.start(time);
    o2.start(time);
    o1.stop(time + duration + 0.04);
    o2.stop(time + duration + 0.04);
  }

  private playKick(volume: number, time: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
    osc.connect(gain);
    this.connectVoice(gain, 0.12, true);
    osc.start(time);
    osc.stop(time + 0.18);
  }

  private playBrushSnare(volume: number, time: number): void {
    if (!this.ctx) return;
    const dur = 0.11;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.6);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2100;
    filter.Q.value = 0.9;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    src.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.25, true);
    src.start(time);
  }

  private playTambourine(volume: number, time: number): void {
    if (!this.ctx) return;
    const dur = 0.075;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5600;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(hp);
    hp.connect(gain);
    this.connectVoice(gain, 0.22, true);
    src.start(time);
  }

  // ---- PUBLIC ONE-SHOT INSTRUMENTS & SFX (Key-Aware + Music Ducking!) ----

  public playAcousticNote(freq: number, volume = 0.16, duration = 0.8, delay = 0): void {
    this.unlock();
    if (!this.ctx) return;
    this.pluckString(freq, volume, duration, this.ctx.currentTime + delay, false);
  }

  public playSingingSaw(freq: number, volume = 0.13, duration = 1.2, delay = 0, isMusic = false): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime + Math.max(0, delay);

    const osc = this.ctx.createOscillator();
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const startFreq = Math.abs(this.lastSawFreq - freq) < 300 ? this.lastSawFreq : freq * 0.94;
    this.lastSawFreq = freq;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(freq, now + 0.18);

    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.4, now);
    lfoGain.gain.setValueAtTime(freq * 0.016, now);

    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.0008, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    osc.connect(gain);
    this.connectVoice(gain, 0.6, isMusic);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration + 0.06);
    lfo.stop(now + duration + 0.06);
  }

  public playBrassNote(freq: number, volume = 0.14, duration = 0.7, delay = 0): void {
    this.unlock();
    if (!this.ctx) return;
    this.playBrassVoice(freq, volume, duration, this.ctx.currentTime + delay, false);
  }

  public playAccordionNote(freq: number, volume = 0.12, duration = 0.65, delay = 0): void {
    this.unlock();
    if (!this.ctx) return;
    this.playAccordionVoice(freq, volume, duration, this.ctx.currentTime + delay, false);
  }

  public playSongMotif(songId: SongId): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const song = SONGS[songId];
    // Gently duck background music so the song motif shines cleanly without polychord clashing!
    this.duckMusic(1.15, 0.15);

    if (songId === 'carrot_flower') {
      this.strumGuitar(GUITAR_CHORDS.G, 'down', 0.18, 0.85, now, false);
      this.strumGuitar(GUITAR_CHORDS.Em, 'down', 0.16, 0.85, now + 0.32, false);
      this.strumGuitar(GUITAR_CHORDS.C, 'down', 0.18, 0.95, now + 0.64, false);
    } else if (songId === 'signal_dark') {
      song.notes.forEach((n, i) => this.playAccordionVoice(n, 0.11, 0.55, now + i * 0.15, false));
      this.strumGuitar(GUITAR_CHORDS.Am, 'down', 0.12, 0.9, now, false);
    } else if (songId === 'fools_march') {
      song.notes.forEach((n, i) => this.playBrassVoice(n, 0.12, 0.52, now + i * 0.16, false));
    } else if (songId === 'white_roses') {
      this.strumGuitar(GUITAR_CHORDS.G, 'down', 0.14, 1.0, now, false);
      song.notes.slice(0, 4).forEach((n, i) => this.playSingingSaw(n, 0.11, 0.85, i * 0.2, false));
    } else {
      this.strumGuitar(GUITAR_CHORDS.Em, 'down', 0.16, 1.0, now, false);
      this.strumGuitar(GUITAR_CHORDS.C, 'down', 0.16, 1.0, now + 0.34, false);
      this.strumGuitar(GUITAR_CHORDS.G, 'down', 0.18, 1.2, now + 0.68, false);
      this.playSingingSaw(523.25, 0.12, 1.05, 0.18, false);
    }
  }

  public playFuzzBurst(): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const { root } = this.getKeyScale();

    // Tuned to the exact root of the active musical key!
    const osc = this.ctx.createOscillator();
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.makeWarmCurve(140);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 950;
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(root * 2, now);
    osc.frequency.exponentialRampToValueAtTime(root, now + 0.28);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);

    osc.connect(shaper);
    shaper.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.18, false);
    osc.start(now);
    osc.stop(now + 0.35);

    this.playNoiseBurst(0.11, 0.18, 780);
  }

  public playNoiseBurst(volume = 0.08, duration = 0.12, cutoff = 1200): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const bufSize = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = cutoff;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    this.connectVoice(gain, 0.16, false);
    src.start(now);
  }

  public playUiBlip(pitch = 440): void {
    this.unlock();
    if (!this.ctx) return;
    // Snap every UI blip to the nearest harmonious pentatonic note in the active key!
    const { pentatonic } = this.getKeyScale();
    let best = pentatonic[0];
    let bestDiff = Infinity;
    for (const f of pentatonic) {
      const diff = Math.abs(f - pitch);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = f;
      }
    }
    this.pluckString(best, 0.042, 0.11, this.ctx.currentTime, false);
  }

  public playHitDamage(): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const { root } = this.getKeyScale();
    // Soft muffled percussion thump tuned to the key root (no dissonant horn!)
    this.playNoiseBurst(0.13, 0.11, 360);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(root * 1.5, now);
    osc.frequency.exponentialRampToValueAtTime(root * 0.5, now + 0.16);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    this.connectVoice(gain, 0.1, false);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playBattleStart(): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.strumGuitar(GUITAR_CHORDS.G, 'down', 0.16, 0.5, now, false);
  }

  public playListenPing(): void {
    this.unlock();
    if (!this.ctx) return;
    const { pentatonic } = this.getKeyScale();
    const note = pentatonic[pentatonic.length - 2];
    this.playSingingSaw(note, 0.09, 0.75, 0, false);
  }

  public playResonanceChime(): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const { chord, pentatonic } = this.getKeyScale();
    // Duck music briefly and play a warm, key-matched acoustic + singing saw resolution!
    this.duckMusic(0.95, 0.22);
    this.strumGuitar(chord, 'down', 0.15, 1.0, now, false);
    this.playSingingSaw(pentatonic[pentatonic.length - 1], 0.095, 0.95, 0.08, false);
  }

  public playComboFanfare(): void {
    this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const { chord, subdom, pentatonic } = this.getKeyScale();
    // Key-matched IV -> I warm folk cadence with music ducking!
    this.duckMusic(1.1, 0.18);
    this.strumGuitar(subdom, 'down', 0.14, 0.55, now, false);
    this.strumGuitar(chord, 'down', 0.17, 1.05, now + 0.22, false);
    this.playSingingSaw(pentatonic[pentatonic.length - 1], 0.1, 1.0, 0.24, false);
  }

  public playStep(): void {
    if (!this.ctx || this.muted) return;
    this.playNoiseBurst(0.022, 0.04, 300);
  }
}

export const synth = new LoFiSynth();
