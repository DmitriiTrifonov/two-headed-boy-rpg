import { EnemyDef, EnemyId, GameState, ItemId, LocalizedText, MoodId, SongId } from '../types';
import { ENEMIES } from '../data/enemies';
import { SONGS } from '../data/songs';
import { ITEMS, ITEM_ORDER } from '../data/items';
import { getEffectiveStats } from '../data/equipment';
import { synth } from '../audio/synth';

export type BattlePhase =
  | 'intro'
  | 'menu'
  | 'song_select'
  | 'item_select'
  | 'minigame'
  | 'message'
  | 'enemy_dodge'
  | 'victory';

export interface DodgeBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'spark' | 'wave' | 'flame' | 'shard';
}

export interface RhythmNote {
  pos: number;
  hit: boolean;
  missed: boolean;
}

export interface BattlePopup {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
}

export interface BattleSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  life: number;
}

export class BattleSystem {
  public active = false;
  public enemy!: EnemyDef;
  public staticHp = 0;
  public resonance = 0;
  public mood: MoodId = 'calm';
  public lastSong: SongId | null = null;
  public phase2Triggered = false;
  public phase: BattlePhase = 'intro';
  public menuIndex = 0;
  public subIndex = 0;
  public message: LocalizedText = { ru: '', en: '' };
  public nextPhaseAfterMsg: BattlePhase = 'menu';
  public outcome: 'resonance' | 'fuzz' | null = null;
  public enemyShake = 0;
  public playerHurtFlash = 0;
  public knownFreq = false;
  public comboBanner: { text: LocalizedText; timer: number } | null = null;
  public popups: BattlePopup[] = [];
  public sparks: BattleSpark[] = [];

  // Minigame state
  public activeSong: SongId | null = null;
  public rhythmNotes: RhythmNote[] = [];
  public rhythmHits = 0;
  public radioNeedle = 0.5;
  public radioTarget = 0.5;
  public radioTimer = 0;
  public chordPhase = 0;

  // Dodge box state
  public dodgeX = 0;
  public dodgeY = 0;
  public dodgeTimer = 0;
  public dodgeSpawnTimer = 0;
  public dodgeInvuln = 0;
  public bullets: DodgeBullet[] = [];
  public dodgePointer: { x: number; y: number } | null = null;

  private onFinish: ((outcome: 'resonance' | 'fuzz') => void) | null = null;

  public start(
    enemyId: EnemyId,
    state: GameState,
    onFinish: (outcome: 'resonance' | 'fuzz') => void
  ): void {
    const stats = getEffectiveStats(state);
    this.active = true;
    this.enemy = ENEMIES[enemyId];
    this.staticHp = this.enemy.maxStaticHp;
    this.resonance = Math.min(this.enemy.maxResonance - 1, stats.startResonance);
    this.mood = this.enemy.initialMood;
    this.lastSong = null;
    this.phase2Triggered = false;
    this.phase = 'intro';
    this.menuIndex = 0;
    this.subIndex = 0;
    this.outcome = null;
    this.knownFreq = false;
    this.comboBanner = null;
    this.popups = [];
    this.sparks = [];
    this.message = this.enemy.introLine;
    this.nextPhaseAfterMsg = 'menu';
    this.onFinish = onFinish;
    this.enemyShake = 0;
    this.playerHurtFlash = 0;
    state.mode = 'battle';
    synth.startBattleMusic('neutral');
    synth.playBattleStart();
  }

  public update(dt: number, state: GameState, keys: Set<string>): void {
    if (!this.active) return;

    if (this.enemyShake > 0) this.enemyShake = Math.max(0, this.enemyShake - dt * 3);
    if (this.playerHurtFlash > 0) this.playerHurtFlash = Math.max(0, this.playerHurtFlash - dt * 3);
    if (this.comboBanner) {
      this.comboBanner.timer -= dt;
      if (this.comboBanner.timer <= 0) this.comboBanner = null;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 90 * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    if (this.phase === 'minigame' && this.activeSong) {
      const song = SONGS[this.activeSong];
      if (song.miniGame === 'rhythm') {
        let allDone = true;
        for (const n of this.rhythmNotes) {
          if (!n.hit && !n.missed) {
            n.pos -= dt * 0.55;
            if (n.pos < 0.36) {
              n.missed = true;
              synth.playNoiseBurst(0.06, 0.08, 700);
            } else {
              allDone = false;
            }
          }
        }
        if (allDone) {
          const quality = 0.5 + (this.rhythmHits / Math.max(1, this.rhythmNotes.length)) * 0.85;
          this.resolveSongEffect(state, quality);
        }
      } else if (song.miniGame === 'radio') {
        this.radioTimer -= dt;
        const speed = 0.56;
        if (keys.has('ArrowLeft') || keys.has('KeyA'))
          this.radioNeedle = Math.max(0.05, this.radioNeedle - speed * dt);
        if (keys.has('ArrowRight') || keys.has('KeyD'))
          this.radioNeedle = Math.min(0.95, this.radioNeedle + speed * dt);
        if (this.radioTimer <= 0) {
          const dist = Math.abs(this.radioNeedle - this.radioTarget);
          const quality = dist < 0.08 ? 1.45 : dist < 0.18 ? 1.05 : 0.6;
          this.resolveSongEffect(state, quality);
        }
      } else if (song.miniGame === 'chord') {
        this.chordPhase += dt * 0.85;
        if (this.chordPhase >= 1.35) {
          this.resolveSongEffect(state, 0.55);
        }
      }
    } else if (this.phase === 'enemy_dodge') {
      this.updateDodge(dt, state, keys);
    }
  }

  public handlePointerDown(x: number, y: number, w: number, state: GameState): void {
    if (!this.active) return;

    if (this.phase === 'intro' || this.phase === 'message' || this.phase === 'victory') {
      this.handleKey('Space', state);
      return;
    }

    const boxX = 52;
    const boxY = 328;
    const boxW = w - 104;

    if (this.phase === 'menu') {
      const btnW = 182;
      const gap = 16;
      const startX = w / 2 - (btnW * 4 + gap * 3) / 2;
      const btnY = boxY + 104;
      for (let idx = 0; idx < 4; idx++) {
        const bx = startX + idx * (btnW + gap);
        if (x >= bx && x <= bx + btnW && y >= btnY && y <= btnY + 50) {
          this.menuIndex = idx;
          this.handleKey('Space', state);
          return;
        }
      }
      return;
    }

    if (this.phase === 'song_select') {
      // Back button at top-right of battle box
      if (x >= boxX + boxW - 110 && y >= boxY && y <= boxY + 40) {
        this.handleKey('Escape', state);
        return;
      }
      for (let idx = 0; idx < state.songs.length; idx++) {
        const ry = boxY + 38 + idx * 27;
        if (x >= boxX + 16 && x <= boxX + 448 && y >= ry && y <= ry + 26) {
          this.subIndex = idx;
          this.handleKey('Space', state);
          return;
        }
      }
      return;
    }

    if (this.phase === 'item_select') {
      if (x >= boxX + boxW - 110 && y >= boxY && y <= boxY + 40) {
        this.handleKey('Escape', state);
        return;
      }
      for (let idx = 0; idx < ITEM_ORDER.length; idx++) {
        const ry = boxY + 40 + idx * 31;
        if (x >= boxX + 16 && x <= boxX + 405 && y >= ry && y <= ry + 30) {
          this.subIndex = idx;
          this.handleKey('Space', state);
          return;
        }
      }
      return;
    }

    if (this.phase === 'minigame' && this.activeSong) {
      const song = SONGS[this.activeSong];
      if (song.miniGame === 'radio') {
        const left = boxX + 120;
        const dialW = boxW - 240;
        const cy = boxY + 198 / 2 + 12;
        // Clicking/dragging directly on radio dial moves needle
        if (x >= left - 16 && x <= left + dialW + 16 && y >= cy - 40 && y <= cy + 36) {
          this.radioNeedle = Math.max(0.05, Math.min(0.95, (x - left) / dialW));
          return;
        }
        // Clicking lock button or anywhere below dial confirms tuning
        this.handleKey('Space', state);
      } else {
        // Rhythm or Chord: tap anywhere to hit beat / bloom!
        this.handleKey('Space', state);
      }
      return;
    }

    if (this.phase === 'enemy_dodge') {
      this.updateDodgePointer(x, y, w);
    }
  }

  public handlePointerMove(x: number, y: number, w: number): void {
    if (!this.active) return;
    if (this.phase === 'minigame' && this.activeSong && SONGS[this.activeSong].miniGame === 'radio') {
      const boxX = 52;
      const boxW = w - 104;
      const left = boxX + 120;
      const dialW = boxW - 240;
      this.radioNeedle = Math.max(0.05, Math.min(0.95, (x - left) / dialW));
    } else if (this.phase === 'enemy_dodge') {
      this.updateDodgePointer(x, y, w);
    }
  }

  public handlePointerUp(): void {
    this.dodgePointer = null;
  }

  private updateDodgePointer(x: number, y: number, w: number): void {
    const cx = w / 2;
    const cy = 328 + 198 / 2 + 10;
    this.dodgePointer = {
      x: Math.max(-105, Math.min(105, x - cx)),
      y: Math.max(-56, Math.min(56, y - cy)),
    };
  }

  public handleKey(code: string, state: GameState): void {
    if (!this.active) return;

    const confirm = code === 'Space' || code === 'Enter' || code === 'KeyE';
    const back = code === 'Escape' || code === 'Backspace' || code === 'KeyX';

    if (this.phase === 'intro' || this.phase === 'message') {
      if (confirm) {
        synth.playUiBlip(380);
        if (this.nextPhaseAfterMsg === 'enemy_dodge') {
          this.startDodge();
        } else {
          this.phase = this.nextPhaseAfterMsg;
        }
      }
      return;
    }

    if (this.phase === 'victory') {
      if (confirm) {
        this.active = false;
        state.mode = 'world';
        synth.stopBattleMusic(state.zoneId);
        const cb = this.onFinish;
        const out = this.outcome ?? 'resonance';
        this.onFinish = null;
        if (cb) cb(out);
      }
      return;
    }

    if (this.phase === 'menu') {
      if (code === 'ArrowLeft' || code === 'KeyA') {
        this.menuIndex = (this.menuIndex + 3) % 4;
        synth.playUiBlip(320);
      } else if (code === 'ArrowRight' || code === 'KeyD') {
        this.menuIndex = (this.menuIndex + 1) % 4;
        synth.playUiBlip(320);
      } else if (confirm) {
        synth.playUiBlip(460);
        if (this.menuIndex === 0) {
          this.subIndex = 0;
          this.phase = 'song_select';
        } else if (this.menuIndex === 1) {
          this.doFuzzAttack(state);
        } else if (this.menuIndex === 2) {
          this.subIndex = 0;
          this.phase = 'item_select';
        } else {
          this.doListen(state);
        }
      }
      return;
    }

    if (this.phase === 'song_select') {
      if (back) {
        this.phase = 'menu';
        synth.playUiBlip(260);
        return;
      }
      const len = state.songs.length;
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.subIndex = (this.subIndex + len - 1) % len;
        synth.playUiBlip(340);
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.subIndex = (this.subIndex + 1) % len;
        synth.playUiBlip(340);
      } else if (confirm) {
        const songId = state.songs[this.subIndex];
        const song = SONGS[songId];
        if (state.player.breath < song.breathCost) {
          synth.playUiBlip(160);
          return;
        }
        state.player.breath -= song.breathCost;
        this.startSongMiniGame(songId);
      }
      return;
    }

    if (this.phase === 'item_select') {
      if (back) {
        this.phase = 'menu';
        synth.playUiBlip(260);
        return;
      }
      const len = ITEM_ORDER.length;
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.subIndex = (this.subIndex + len - 1) % len;
        synth.playUiBlip(340);
      } else if (code === 'ArrowDown' || code === 'KeyS') {
        this.subIndex = (this.subIndex + 1) % len;
        synth.playUiBlip(340);
      } else if (confirm) {
        const itemId = ITEM_ORDER[this.subIndex];
        this.useItem(itemId, state);
      }
      return;
    }

    if (this.phase === 'minigame' && this.activeSong && confirm) {
      const song = SONGS[this.activeSong];
      if (song.miniGame === 'rhythm') {
        const target = this.rhythmNotes.find(
          (n) => !n.hit && !n.missed && Math.abs(n.pos - 0.5) < 0.14
        );
        if (target) {
          target.hit = true;
          this.rhythmHits++;
          const noteFreq = song.notes[this.rhythmHits % song.notes.length];
          if (song.id === 'fools_march') synth.playBrassNote(noteFreq, 0.18, 0.4);
          else synth.playAcousticNote(noteFreq, 0.18, 0.45);
        } else {
          synth.playNoiseBurst(0.06, 0.08, 600);
        }
      } else if (song.miniGame === 'radio') {
        const dist = Math.abs(this.radioNeedle - this.radioTarget);
        const quality = dist < 0.08 ? 1.45 : dist < 0.18 ? 1.05 : 0.6;
        this.resolveSongEffect(state, quality);
      } else if (song.miniGame === 'chord') {
        const dist = Math.abs(this.chordPhase - 0.95);
        const quality = dist < 0.13 ? 1.45 : dist < 0.28 ? 1.05 : 0.65;
        this.resolveSongEffect(state, quality);
      }
    }
  }

  private startSongMiniGame(songId: SongId): void {
    this.activeSong = songId;
    const song = SONGS[songId];
    this.phase = 'minigame';

    if (song.miniGame === 'rhythm') {
      this.rhythmHits = 0;
      this.rhythmNotes = [
        { pos: 1.05, hit: false, missed: false },
        { pos: 1.42, hit: false, missed: false },
        { pos: 1.79, hit: false, missed: false },
      ];
    } else if (song.miniGame === 'radio') {
      this.radioNeedle = 0.5;
      this.radioTarget = this.enemy.targetFreq;
      this.radioTimer = 4.2;
      synth.playNoiseBurst(0.08, 0.2, 1100);
    } else {
      this.chordPhase = 0.05;
    }
  }

  private checkPhase2(extraRu: string, extraEn: string): boolean {
    if (
      this.enemy.isBoss &&
      !this.phase2Triggered &&
      this.enemy.phase2Line &&
      (this.resonance >= this.enemy.maxResonance * 0.5 ||
        this.staticHp <= this.enemy.maxStaticHp * 0.5)
    ) {
      this.phase2Triggered = true;
      this.mood = 'ecstatic';
      synth.playBrassNote(220, 0.18, 0.7);
      this.message = {
        ru: `${extraRu} ${this.enemy.phase2Line.ru}`,
        en: `${extraEn} ${this.enemy.phase2Line.en}`,
      };
      return true;
    }
    return false;
  }

  private resolveSongEffect(state: GameState, quality: number): void {
    if (!this.activeSong) return;
    const song = SONGS[this.activeSong];
    const stats = getEffectiveStats(state);
    const lvl = state.songLevels[song.id] ?? 1;
    const lvlMult = 1 + (lvl - 1) * 0.25;

    const isCombo = Boolean(song.comboFrom && this.lastSong === song.comboFrom);
    const comboMult = isCombo ? 1.45 : 1.0;
    const moodMult = this.mood === 'nostalgic' ? 1.3 : this.mood === 'ecstatic' ? 1.35 : 1.0;
    const preferredBonus = this.enemy.preferredSong === song.id ? 1.25 : 1.0;

    if (isCombo && song.comboName) {
      synth.playComboFanfare();
      this.comboBanner = { text: song.comboName, timer: 2.6 };
    } else {
      synth.playSongMotif(song.id);
    }

    const baseRes = song.resonancePower + stats.empathy * 1.4;
    const resGain = Math.round(baseRes * quality * lvlMult * comboMult * moodMult * preferredBonus);
    this.resonance = Math.min(this.enemy.maxResonance, this.resonance + resGain);
    this.lastSong = song.id;
    this.spawnEffect(`+${resGain} ♪`, isCombo ? '#ffe07a' : song.color, isCombo ? 22 : 14);

    // Shift dynamic battle music toward Resonance
    if (this.resonance / this.enemy.maxResonance > 0.35) {
      synth.setBattleMood('resonance');
    }

    if (song.inflictsMood) {
      this.mood = song.inflictsMood;
    }

    let extraRu = '';
    let extraEn = '';

    if (song.breathCost === 0) {
      state.player.breath = Math.min(stats.maxBreath, state.player.breath + 4);
      extraRu += ' +4 Дыхания.';
      extraEn += ' +4 Breath.';
    }
    if (song.healPower > 0) {
      const healed = Math.round(song.healPower * quality * lvlMult);
      state.player.hp = Math.min(stats.maxHp, state.player.hp + healed);
      extraRu += ` +${healed} Сердца.`;
      extraEn += ` +${healed} Heart.`;
    }
    if (song.shieldPower > 0) {
      state.player.shield = Math.max(state.player.shield, song.shieldPower);
      extraRu += ' Щит активен.';
      extraEn += ' Shield active.';
    }

    if (this.resonance >= this.enemy.maxResonance) {
      this.outcome = 'resonance';
      this.phase = 'victory';
      this.message = this.enemy.sparedLine;
      synth.setBattleMood('resonance');
      synth.playResonanceChime();
      return;
    }

    const prefixRu = isCombo && song.comboName ? `${song.comboName.ru} ` : '';
    const prefixEn = isCombo && song.comboName ? `${song.comboName.en} ` : '';
    const headerRu = `${prefixRu}(+${resGain} Резонанса.${extraRu})`;
    const headerEn = `${prefixEn}(+${resGain} Resonance.${extraEn})`;

    if (!this.checkPhase2(headerRu, headerEn)) {
      const line =
        this.enemy.resonanceLines[Math.floor(Math.random() * this.enemy.resonanceLines.length)];
      this.message = {
        ru: `${headerRu} ${line.ru}`,
        en: `${headerEn} ${line.en}`,
      };
    }
    this.phase = 'message';
    this.nextPhaseAfterMsg = 'enemy_dodge';
  }

  private doFuzzAttack(state: GameState): void {
    synth.playFuzzBurst();
    synth.setBattleMood('fuzz');
    this.enemyShake = 1;
    const stats = getEffectiveStats(state);
    const bestFuzz = Math.max(
      ...state.songs.map((id) => SONGS[id].fuzzPower * (1 + ((state.songLevels[id] ?? 1) - 1) * 0.2)),
      20
    );
    const moodMult = this.mood === 'ecstatic' ? 1.35 : 1.0;
    const dmg = Math.round((bestFuzz + stats.fuzz * 1.8 + Math.random() * 6) * moodMult);
    this.staticHp = Math.max(0, this.staticHp - dmg);
    this.lastSong = null;
    this.spawnEffect(`-${dmg} ⚡`, '#e05834', 18);

    // Fuzz grants +3 Breath
    state.player.breath = Math.min(stats.maxBreath, state.player.breath + 3);

    if (this.staticHp <= 0) {
      this.outcome = 'fuzz';
      this.phase = 'victory';
      this.message = this.enemy.silencedLine;
      return;
    }

    const headRu = `Перегруз нанёс ${dmg} урона! (+3 Дых.)`;
    const headEn = `Fuzz dealt ${dmg} damage! (+3 Breath)`;
    if (!this.checkPhase2(headRu, headEn)) {
      const line = this.enemy.fuzzLines[0];
      this.message = {
        ru: `${headRu} ${line.ru}`,
        en: `${headEn} ${line.en}`,
      };
    }
    this.phase = 'message';
    this.nextPhaseAfterMsg = 'enemy_dodge';
  }

  private doListen(state: GameState): void {
    const stats = getEffectiveStats(state);
    synth.playListenPing();
    this.knownFreq = true;
    state.player.breath = Math.min(stats.maxBreath, state.player.breath + 7);
    this.resonance = Math.min(this.enemy.maxResonance, this.resonance + 12);
    this.message = {
      ru: `◎ ${this.enemy.checkLine.ru} (+12 Резонанса, +7 Дыхания)`,
      en: `◎ ${this.enemy.checkLine.en} (+12 Resonance, +7 Breath)`,
    };
    this.phase = 'message';
    this.nextPhaseAfterMsg = 'enemy_dodge';
  }

  private useItem(itemId: ItemId, state: GameState): void {
    if (state.items[itemId] <= 0) {
      synth.playUiBlip(160);
      return;
    }
    const stats = getEffectiveStats(state);
    state.items[itemId]--;
    const item = ITEMS[itemId];
    synth.playResonanceChime();

    if (item.healHp) {
      state.player.hp = Math.min(stats.maxHp, state.player.hp + item.healHp);
    }
    if (item.healBreath) {
      state.player.breath = Math.min(stats.maxBreath, state.player.breath + item.healBreath);
    }
    if (item.shieldTurns) {
      state.player.shield += item.shieldTurns;
    }
    if (item.resonanceBoost) {
      this.resonance = Math.min(this.enemy.maxResonance, this.resonance + item.resonanceBoost);
      if (this.resonance >= this.enemy.maxResonance) {
        this.outcome = 'resonance';
        this.phase = 'victory';
        this.message = this.enemy.sparedLine;
        return;
      }
    }

    this.message = {
      ru: `Использовано: ${item.name.ru}. ${item.description.ru}`,
      en: `Used: ${item.name.en}. ${item.description.en}`,
    };
    this.phase = 'message';
    this.nextPhaseAfterMsg = 'enemy_dodge';
  }

  private startDodge(): void {
    this.phase = 'enemy_dodge';
    this.dodgeX = 0;
    this.dodgeY = 0;
    this.dodgeTimer = this.phase2Triggered ? 4.0 : 3.4;
    this.dodgeSpawnTimer = 0.14;
    this.dodgeInvuln = 0;
    this.bullets = [];
  }

  private updateDodge(dt: number, state: GameState, keys: Set<string>): void {
    const stats = getEffectiveStats(state);
    this.dodgeTimer -= dt;
    if (this.dodgeInvuln > 0) this.dodgeInvuln -= dt;

    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      const spd = 168 * stats.dodgeSpeedMult;
      this.dodgeX = Math.max(-105, Math.min(105, this.dodgeX + dx * spd * dt));
      this.dodgeY = Math.max(-56, Math.min(56, this.dodgeY + dy * spd * dt));
    } else if (this.dodgePointer) {
      const px = this.dodgePointer.x - this.dodgeX;
      const py = this.dodgePointer.y - this.dodgeY;
      const dist = Math.hypot(px, py);
      if (dist > 2) {
        const step = Math.min(dist, 240 * stats.dodgeSpeedMult * dt);
        this.dodgeX = Math.max(-105, Math.min(105, this.dodgeX + (px / dist) * step));
        this.dodgeY = Math.max(-56, Math.min(56, this.dodgeY + (py / dist) * step));
      }
    }

    this.dodgeSpawnTimer -= dt;
    if (this.dodgeSpawnTimer <= 0) {
      const pat = this.enemy.attackPattern;
      const p2Mult = this.phase2Triggered ? 0.78 : 1.0;
      const moodSpeed = this.mood === 'anxious' ? 1.18 : 1.0;
      this.dodgeSpawnTimer = (pat === 'time' ? 0.34 : pat === 'flames' ? 0.38 : 0.46) * p2Mult;

      if (pat === 'waves') {
        const fromLeft = Math.random() > 0.5;
        this.bullets.push({
          x: fromLeft ? -120 : 120,
          y: (Math.random() - 0.5) * 105,
          vx: (fromLeft ? 125 : -125) * moodSpeed,
          vy: (Math.random() - 0.5) * 35,
          r: 7,
          kind: 'wave',
        });
      } else if (pat === 'flames') {
        this.bullets.push({
          x: (Math.random() - 0.5) * 190,
          y: 72,
          vx: (Math.random() - 0.5) * 40,
          vy: (-115 - Math.random() * 45) * moodSpeed,
          r: 7,
          kind: 'flame',
        });
      } else if (pat === 'time') {
        const ang = Math.random() * Math.PI * 2;
        const rad = 128;
        this.bullets.push({
          x: Math.cos(ang) * rad,
          y: Math.sin(ang) * (rad * 0.6),
          vx: -Math.cos(ang) * 115 * moodSpeed,
          vy: -Math.sin(ang) * 85 * moodSpeed,
          r: 6.5,
          kind: 'shard',
        });
      } else {
        this.bullets.push({
          x: (Math.random() - 0.5) * 200,
          y: -72,
          vx: (Math.random() - 0.5) * 55,
          vy: (105 + Math.random() * 40) * moodSpeed,
          r: 6.5,
          kind: 'spark',
        });
      }
    }

    for (const b of this.bullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (this.dodgeInvuln <= 0 && Math.hypot(b.x - this.dodgeX, b.y - this.dodgeY) < b.r + 7) {
        this.dodgeInvuln = 0.7;
        this.playerHurtFlash = 1;
        synth.playHitDamage();
        let dmg = this.enemy.attackPower;
        if (this.mood === 'anxious') dmg = Math.round(dmg * 1.2);
        if (state.player.shield > 0) {
          dmg = Math.max(2, Math.round(dmg * 0.5));
          state.player.shield--;
        }
        state.player.hp = Math.max(0, state.player.hp - dmg);
        if (state.player.hp <= 0) {
          state.player.hp = Math.round(stats.maxHp * 0.6);
          this.dodgeTimer = 0;
          this.message = {
            ru: 'Игла в твоём сердце отказывается замолкать! Ты делаешь глубокий вдох и продолжаешь петь.',
            en: 'The needle in your heart refuses to go silent! You take a deep breath and keep singing.',
          };
          this.phase = 'message';
          this.nextPhaseAfterMsg = 'menu';
          return;
        }
      }
    }

    if (this.dodgeTimer <= 0) {
      this.bullets = [];
      this.phase = 'menu';
    }
  }

  private spawnEffect(text: string, color: string, count: number): void {
    this.popups.push({
      text,
      x: 480 + (Math.random() - 0.5) * 60,
      y: 175,
      vy: -38,
      color,
      life: 1.5,
    });
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 125;
      this.sparks.push({
        x: 480,
        y: 205,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        r: 2.2 + Math.random() * 3,
        color,
        life: 0.65 + Math.random() * 0.4,
      });
    }
  }
}
