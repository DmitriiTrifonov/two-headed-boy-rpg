import { EnemyId, EquipId, GameState, PortalDef, SongId, WorldObject, ZoneDef } from '../types';
import { ZONES } from '../data/zones';
import { SONGS } from '../data/songs';
import { EQUIPMENT, getEffectiveStats } from '../data/equipment';
import { JOURNAL_ENTRIES } from '../data/journal';
import { DialogueSystem } from './dialogue';
import { synth } from '../audio/synth';

export interface WorldCallbacks {
  startBattle: (enemyId: EnemyId, onAfter: (outcome: 'resonance' | 'fuzz') => void) => void;
  triggerEnding: () => void;
  showToast: (ru: string, en: string) => void;
  saveGame: () => void;
}

export class WorldSystem {
  private stepTimer = 0;
  public moveTarget: { x: number; y: number; autoInteract?: boolean } | null = null;

  public clearTarget(): void {
    this.moveTarget = null;
  }

  public handlePointerDown(
    x: number,
    y: number,
    state: GameState,
    dialogue: DialogueSystem,
    cb: WorldCallbacks
  ): void {
    if (dialogue.isActive() || state.menuOpen) return;

    // Check clickable Field Song buttons at bottom-left: x = 14 + idx * 54, y = 556..588
    for (let i = 0; i < state.songs.length; i++) {
      const bx = 14 + i * 54;
      const by = 556;
      if (x >= bx && x <= bx + 48 && y >= by && y <= by + 32) {
        this.moveTarget = null;
        this.playFieldSong(state.songs[i], state, dialogue, cb);
        return;
      }
    }

    const zone = this.getCurrentZone(state);

    // Check if user tapped directly on an interactive object
    for (const obj of zone.objects) {
      if (!obj.interact) continue;
      if (obj.hiddenIfFlag && state.flags[obj.hiddenIfFlag]) continue;
      if (obj.showIfFlag && !state.flags[obj.showIfFlag]) continue;
      if (x >= obj.x - 12 && x <= obj.x + obj.w + 12 && y >= obj.y - 12 && y <= obj.y + obj.h + 12) {
        const cx = obj.x + obj.w / 2;
        const cy = obj.y + obj.h / 2;
        if (Math.hypot(state.player.x - cx, state.player.y - cy) < 82) {
          this.moveTarget = null;
          this.runObjectHandler(obj.interact, state, dialogue, cb);
        } else {
          this.moveTarget = { x: cx, y: cy, autoInteract: true };
        }
        return;
      }
    }

    // Check if user tapped directly on a visible portal
    for (const p of zone.portals) {
      if (p.hidden) continue;
      if (p.showIfFlag && !state.flags[p.showIfFlag]) continue;
      if (x >= p.x - 8 && x <= p.x + p.w + 8 && y >= p.y - 8 && y <= p.y + p.h + 8) {
        const cx = p.x + p.w / 2;
        const cy = p.y + p.h / 2;
        if (Math.hypot(state.player.x - cx, state.player.y - cy) < 92) {
          this.moveTarget = null;
          this.interact(state, dialogue, cb);
        } else {
          this.moveTarget = { x: cx, y: cy, autoInteract: true };
        }
        return;
      }
    }

    // Otherwise walk smoothly toward the tapped/clicked point
    this.moveTarget = { x, y, autoInteract: false };
  }

  public handlePointerDrag(x: number, y: number, state: GameState, dialogue: DialogueSystem): void {
    if (dialogue.isActive() || state.menuOpen) return;
    if (y > 550) return; // ignore drags over song bar
    this.moveTarget = { x, y, autoInteract: false };
  }

  public getCurrentZone(state: GameState): ZoneDef {
    return ZONES[state.zoneId];
  }

  public grantXp(state: GameState, amount: number, cb: WorldCallbacks): void {
    state.player.xp += amount;
    while (state.player.xp >= state.player.nextXp) {
      state.player.xp -= state.player.nextXp;
      state.player.level++;
      state.player.nextXp = Math.round(state.player.nextXp * 1.45);
      state.player.empathy += 2;
      state.player.fuzz += 2;
      const stats = getEffectiveStats(state);
      state.player.hp = stats.maxHp;
      state.player.breath = stats.maxBreath;
      synth.playComboFanfare();
      cb.showToast(
        `★ УРОВЕНЬ ${state.player.level}! Сердце и Дыхание выросли!`,
        `★ LEVEL ${state.player.level}! Heart & Breath increased!`
      );
    }
  }

  public unlockJournal(state: GameState, pageId: string, cb: WorldCallbacks): void {
    if (!state.journal.includes(pageId) && JOURNAL_ENTRIES[pageId]) {
      state.journal.push(pageId);
      const entry = JOURNAL_ENTRIES[pageId];
      cb.showToast(
        `📖 Страница дневника: «${entry.title.ru}»`,
        `📖 Journal Page: “${entry.title.en}”`
      );
    }
  }

  public unlockEquipment(state: GameState, equipId: EquipId, cb: WorldCallbacks): void {
    if (!state.ownedEquipment.includes(equipId)) {
      state.ownedEquipment.push(equipId);
      const eq = EQUIPMENT[equipId];
      synth.playResonanceChime();
      cb.showToast(
        `✦ Получено снаряжение: ${eq.name.ru} (в меню [I])`,
        `✦ Gear Found: ${eq.name.en} (equip in [I])`
      );
    }
  }

  public update(
    dt: number,
    state: GameState,
    keys: Set<string>,
    dialogue: DialogueSystem,
    cb?: WorldCallbacks
  ): void {
    if (state.fieldWave) {
      state.fieldWave.r += dt * 260;
      if (state.fieldWave.r >= state.fieldWave.maxR) {
        state.fieldWave = null;
      }
    }
    if (state.transitionAlpha > 0) {
      state.transitionAlpha = Math.max(0, state.transitionAlpha - dt * 2.4);
    }

    if (dialogue.isActive() || state.menuOpen) {
      state.player.vx = 0;
      state.player.vy = 0;
      return;
    }

    let dx = 0;
    let dy = 0;
    if (keys.has('ArrowLeft') || keys.has('KeyA')) dx -= 1;
    if (keys.has('ArrowRight') || keys.has('KeyD')) dx += 1;
    if (keys.has('ArrowUp') || keys.has('KeyW')) dy -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) dy += 1;

    if (dx !== 0 || dy !== 0) {
      this.moveTarget = null;
    } else if (this.moveTarget) {
      const tx = this.moveTarget.x - state.player.x;
      const ty = this.moveTarget.y - state.player.y;
      const dist = Math.hypot(tx, ty);
      const stopRadius = this.moveTarget.autoInteract ? 54 : 8;
      if (dist <= stopRadius) {
        const shouldInteract = this.moveTarget.autoInteract;
        this.moveTarget = null;
        if (shouldInteract && cb) {
          this.interact(state, dialogue, cb);
        }
      } else {
        dx = tx / dist;
        dy = ty / dist;
      }
    }

    const speed = 198;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      if (Math.abs(dx) > Math.abs(dy)) {
        state.player.facing = dx < 0 ? 'left' : 'right';
      } else {
        state.player.facing = dy < 0 ? 'up' : 'down';
      }
      state.player.walkTime += dt;
      this.stepTimer += dt;
      if (this.stepTimer >= 0.28) {
        this.stepTimer = 0;
        synth.playStep();
      }
    } else {
      this.stepTimer = 0.2;
    }

    const zone = this.getCurrentZone(state);
    const nextX = state.player.x + dx * speed * dt;
    const nextY = state.player.y + dy * speed * dt;

    const b = zone.bounds;
    const padX = 20;
    const padY = 24;

    // Check if player is aligned with an active hidden walk-out-of-bounds secret exit!
    const activeHiddenTop = zone.portals.find(
      (p) =>
        p.hidden &&
        (!p.showIfFlag || state.flags[p.showIfFlag]) &&
        (!p.requireFlag || state.flags[p.requireFlag]) &&
        state.player.x >= p.x &&
        state.player.x <= p.x + p.w
    );

    const minY = activeHiddenTop ? b.y - 26 : b.y + padY;

    const clampedX = Math.max(b.x + padX, Math.min(b.x + b.w - padX, nextX));
    if (!this.collidesSolid(clampedX, state.player.y, zone, state)) {
      state.player.x = clampedX;
    }
    const clampedY = Math.max(minY, Math.min(b.y + b.h - padY, nextY));
    if (!this.collidesSolid(state.player.x, clampedY, zone, state)) {
      state.player.y = clampedY;
    }

    // Trigger walk-out-of-bounds transition once player crosses outside the postcard border!
    if (activeHiddenTop && state.player.y <= b.y - 6 && cb) {
      this.moveTarget = null;
      synth.playResonanceChime();
      state.transitionAlpha = 1;
      state.zoneId = activeHiddenTop.targetZone;
      state.player.x = activeHiddenTop.targetX;
      state.player.y = activeHiddenTop.targetY;
      synth.startAmbient(state.zoneId);
      const nextZone = ZONES[state.zoneId];
      cb.showToast(nextZone.title.ru, nextZone.title.en);
      cb.saveGame();
    }
  }

  public playFieldSong(
    songId: SongId,
    state: GameState,
    dialogue: DialogueSystem,
    cb: WorldCallbacks
  ): void {
    const song = SONGS[songId];
    synth.playSongMotif(songId);
    state.fieldWave = {
      x: state.player.x,
      y: state.player.y,
      r: 12,
      maxR: 155,
      color: song.color,
    };

    // Check zone secrets triggered by singing near specific objects!
    const px = state.player.x;
    const py = state.player.y;

    if (
      state.zoneId === 'carrot_garden' &&
      songId === 'carrot_flower' &&
      !state.flags['secret_garden_done'] &&
      Math.hypot(px - 446, py - 203) < 135
    ) {
      state.flags['secret_garden_done'] = true;
      state.player.tapeLoops += 1;
      this.unlockEquipment(state, 'pressed_white_rose', cb);
      this.unlockJournal(state, 'page_carrot', cb);
      this.grantXp(state, 20, cb);
      dialogue.start([
        {
          speaker: { ru: 'Башня Морковных Цветов', en: 'Carrot Flower Tower' },
          portrait: 'journal',
          text: {
            ru: 'От твоей мелодии башня расцветает! Из-под корней появляется Засушенная белая роза и Кассетная петля. Воздух за северной стеной за башней тихо дрогнул...',
            en: 'At your melody, the tower bursts into bloom! Beneath its roots appear a Pressed White Rose and a Tape Loop. The air past the northern wall behind the tower shimmers faintly...',
          },
        },
      ]);
      cb.saveGame();
      return;
    }

    if (
      state.zoneId === 'postcard_sea' &&
      songId === 'signal_dark' &&
      !state.flags['secret_sea_done'] &&
      Math.hypot(px - 268, py - 165) < 135
    ) {
      state.flags['secret_sea_done'] = true;
      state.player.tapeLoops += 1;
      this.unlockEquipment(state, 'fuzz_bass', cb);
      this.unlockJournal(state, 'page_seaweed', cb);
      this.grantXp(state, 25, cb);
      dialogue.start([
        {
          speaker: { ru: 'Радиосигнал из 1929 года', en: 'Radio Signal from 1929' },
          portrait: 'radio',
          text: {
            ru: 'Антенна разбитой машины ловит твой сигнал! Внутри лежат Перегруженный фузз-бас и Кассетная петля. Где-то далеко в северных волнах стих прибой...',
            en: 'The sunken car’s antenna catches your signal! Inside lie an Overdriven Fuzz Bass and a Tape Loop. Far out beyond the northern surf, the tide quietly parts...',
          },
        },
      ]);
      cb.saveGame();
      return;
    }

    if (
      state.zoneId === 'circus_1945' &&
      songId === 'fools_march' &&
      !state.flags['secret_circus_done'] &&
      Math.hypot(px - 267, py - 220) < 140
    ) {
      state.flags['secret_circus_done'] = true;
      state.player.tapeLoops += 1;
      this.unlockEquipment(state, 'fools_horn', cb);
      this.grantXp(state, 30, cb);
      dialogue.start([
        {
          speaker: { ru: 'Трубач Шута', en: 'The Fool’s Trumpeter' },
          portrait: 'brass',
          text: {
            ru: 'Браво!! Ты поймал наш похоронный вальс! Прими мой Медный рожок Шута и Кассетную петлю! Кажется, небо за краем ярмарки стало ближе...',
            en: 'Bravo!! You caught our funeral waltz! Take my Fool’s Brass Horn and a Tape Loop! The sky beyond the fairground’s edge feels strangely close...',
          },
        },
      ]);
      cb.saveGame();
      return;
    }

    if (
      state.zoneId === 'thunder_clouds' &&
      songId === 'white_roses' &&
      !state.flags['secret_clouds_done'] &&
      Math.hypot(px - 248, py - 191) < 145
    ) {
      state.flags['secret_clouds_done'] = true;
      state.player.tapeLoops += 1;
      this.unlockEquipment(state, 'photo_1929', cb);
      this.unlockJournal(state, 'page_ghost_ny', cb);
      this.grantXp(state, 35, cb);
      dialogue.start([
        {
          speaker: { ru: 'Память 1929 года', en: 'Memory of 1929' },
          portrait: 'anna',
          text: {
            ru: 'Поющая пила останавливает летящую газету. В её складках светится Фотография 1929 года и Кассетная петля.',
            en: 'The singing saw stills the blowing newspaper. Tucked inside glows a 1929 Photograph and a Tape Loop.',
          },
        },
      ]);
      cb.saveGame();
      return;
    }

    cb.showToast(
      `♪ Ты сыграл «${song.title.ru}»...`,
      `♪ You played “${song.title.en}”...`
    );
  }

  private collidesSolid(px: number, py: number, zone: ZoneDef, state: GameState): boolean {
    const r = 14;
    for (const obj of zone.objects) {
      if (!obj.solid) continue;
      if (obj.hiddenIfFlag && state.flags[obj.hiddenIfFlag]) continue;
      if (obj.showIfFlag && !state.flags[obj.showIfFlag]) continue;
      if (
        px + r > obj.x + 4 &&
        px - r < obj.x + obj.w - 4 &&
        py + r > obj.y + 8 &&
        py - r < obj.y + obj.h - 4
      ) {
        return true;
      }
    }
    return false;
  }

  public findNearestTarget(
    state: GameState
  ):
    | { type: 'object'; obj: WorldObject; x: number; y: number }
    | { type: 'portal'; portal: PortalDef; x: number; y: number }
    | null {
    const zone = this.getCurrentZone(state);
    let bestDist = 78;
    let best:
      | { type: 'object'; obj: WorldObject; x: number; y: number }
      | { type: 'portal'; portal: PortalDef; x: number; y: number }
      | null = null;

    for (const obj of zone.objects) {
      if (!obj.interact) continue;
      if (obj.hiddenIfFlag && state.flags[obj.hiddenIfFlag]) continue;
      if (obj.showIfFlag && !state.flags[obj.showIfFlag]) continue;
      const cx = obj.x + obj.w / 2;
      const cy = obj.y + obj.h / 2;
      const d = Math.hypot(state.player.x - cx, state.player.y - cy);
      if (d < bestDist) {
        bestDist = d;
        best = { type: 'object', obj, x: cx, y: cy };
      }
    }

    for (const portal of zone.portals) {
      if (portal.hidden) continue;
      if (portal.showIfFlag && !state.flags[portal.showIfFlag]) continue;
      const cx = portal.x + portal.w / 2;
      const cy = portal.y + portal.h / 2;
      const d = Math.hypot(state.player.x - cx, state.player.y - cy);
      if (d < bestDist + 14) {
        bestDist = d;
        best = { type: 'portal', portal, x: cx, y: cy };
      }
    }

    return best;
  }

  public interact(
    state: GameState,
    dialogue: DialogueSystem,
    cb: WorldCallbacks
  ): void {
    const target = this.findNearestTarget(state);
    if (!target) return;

    if (target.type === 'portal') {
      const p = target.portal;
      if (p.requireFlag && !state.flags[p.requireFlag]) {
        synth.playUiBlip(180);
        dialogue.start([
          {
            portrait: 'boy',
            text: p.lockedText ?? { ru: 'Путь пока закрыт.', en: 'The path is still sealed.' },
          },
        ]);
        return;
      }
      synth.playResonanceChime();
      state.transitionAlpha = 1;
      state.zoneId = p.targetZone;
      state.player.x = p.targetX;
      state.player.y = p.targetY;
      synth.startAmbient(state.zoneId);
      const nextZone = ZONES[state.zoneId];
      cb.showToast(nextZone.title.ru, nextZone.title.en);
      cb.saveGame();
      return;
    }

    this.runObjectHandler(target.obj.interact!, state, dialogue, cb);
  }

  private unlockSong(state: GameState, songId: SongId, cb: WorldCallbacks): void {
    if (!state.songs.includes(songId)) {
      state.songs.push(songId);
      synth.playSongMotif(songId);
      const s = SONGS[songId];
      cb.showToast(
        `♪ Новая песня: «${s.title.ru}»!`,
        `♪ New Song Learned: “${s.title.en}”!`
      );
    }
  }

  private runObjectHandler(
    key: string,
    state: GameState,
    dialogue: DialogueSystem,
    cb: WorldCallbacks
  ): void {
    switch (key) {
      case 'inspect_jar':
        dialogue.start([
          {
            speaker: { ru: 'Стеклянная банка', en: 'Glass Jar' },
            portrait: 'boy',
            text: {
              ru: 'Твоя старая банка. Ты так долго стучал по стеклу в темноте, пока кто-то наконец не услышал. Хочешь перевести дух и восстановить силы?',
              en: 'Your old glass jar. You tapped on the glass in the dark until someone finally listened. Rest a moment and restore your strength?',
            },
            choices: [
              {
                label: { ru: 'Прислониться к стеклу (восстановить ♥ и ≈)', en: 'Rest against the glass (restore ♥ & ≈)' },
                onSelect: () => {
                  const st = getEffectiveStats(state);
                  state.player.hp = st.maxHp;
                  state.player.breath = st.maxBreath;
                  synth.playResonanceChime();
                  cb.showToast('Сердце и Дыхание восстановлены!', 'Heart & Breath restored!');
                  cb.saveGame();
                },
              },
              {
                label: { ru: 'Идти дальше', en: 'Keep moving' },
                onSelect: () => {},
              },
            ],
          },
        ]);
        break;

      case 'inspect_radio':
        synth.playNoiseBurst(0.08, 0.2, 1400);
        this.unlockJournal(state, 'page_radio', cb);
        dialogue.start([
          {
            speaker: { ru: 'Радио из блоков и грузиков', en: 'Pulley & Weight Radio' },
            portrait: 'radio',
            text: {
              ru: '«...шшш... если ты слышишь меня сквозь 1945 год... встретимся на облаке над морем...» Как ты ответишь эфиру?',
              en: '“...ksssh... if you can hear me across 1945... meet me on a cloud over the sea...” How do you answer the static?',
            },
            choices: [
              {
                label: { ru: 'Тихо прошептать в микрофон (+2 Эмпатии)', en: 'Whisper softly into the wire (+2 Empathy)' },
                onSelect: () => {
                  if (!state.flags['radio_answered']) {
                    state.flags['radio_answered'] = true;
                    state.player.empathy += 2;
                    cb.showToast('+2 к Эмпатии!', '+2 Empathy!');
                  }
                  dialogue.start([
                    {
                      speaker: { ru: 'Двухголовый мальчик', en: 'Two-Headed Boy' },
                      portrait: 'boy',
                      text: {
                        ru: 'Я найду тебя, Анна. Я починю Аэроплан и принесу все секретные песни.',
                        en: 'I will find you, Anna. I will mend the Aeroplane and bring every secret song.',
                      },
                    },
                  ]);
                },
              },
              {
                label: { ru: 'Выкрутить громкость на максимум (+2 Перегруза)', en: 'Crank the compressor to max (+2 Fuzz)' },
                onSelect: () => {
                  if (!state.flags['radio_answered']) {
                    state.flags['radio_answered'] = true;
                    state.player.fuzz += 2;
                    cb.showToast('+2 к Перегрузу!', '+2 Fuzz!');
                  }
                  dialogue.start([
                    {
                      speaker: { ru: 'Двухголовый мальчик', en: 'Two-Headed Boy' },
                      portrait: 'boy',
                      text: {
                        ru: 'Я прорвусь сквозь это время, даже если придётся заглушить саму историю!',
                        en: 'I will tear through time itself, even if I have to drown out history!',
                      },
                    },
                  ]);
                },
              },
            ],
          },
        ]);
        break;

      case 'inspect_tower':
        dialogue.start([
          {
            speaker: { ru: 'Башня Морковных Цветов', en: 'Carrot Flower Tower' },
            portrait: 'journal',
            text: state.flags['secret_garden_done']
              ? {
                  ru: 'Башня усыпана белыми цветами. Здесь пахнет летом и первой тайной любовью.',
                  en: 'The tower is crowned in white flowers, smelling of summer and secret love.',
                }
              : {
                  ru: 'Башня, которую ты строил ребёнком. Кажется, если сыграть рядом с ней «Морковный цветок» (клавиша [1]), она откликнется...',
                  en: 'The tower you built as a child. It feels like playing “Carrot Flower” (press [1]) right here would awaken something...',
                },
          },
        ]);
        break;

      case 'pickup_coat_1':
        if (!state.flags['got_coat_1']) {
          state.flags['got_coat_1'] = true;
          state.items.winter_coat += 1;
          state.items.tomatoes_wires += 1;
          this.unlockEquipment(state, 'warm_winter_coat', cb);
          dialogue.start([
            {
              portrait: 'journal',
              text: {
                ru: '«Все секреты спят в зимней одежде...» Ты нашёл экипировку «Тёплое зимнее пальто» (+14 Сердца, можно надеть в меню [I]) и припасы!',
                en: '“All secrets sleep in winter clothes...” You found the Warm Winter Coat (+14 Heart, equip in [I]) and supplies!',
              },
            },
          ]);
        } else {
          dialogue.start([
            {
              text: {
                ru: 'От старой вешалки веет теплом зимней шерсти.',
                en: 'The old coat rack still smells of warm winter wool.',
              },
            },
          ]);
        }
        break;

      case 'pickup_signal_song':
        state.flags['got_signal_dark'] = true;
        state.player.tapeLoops += 1;
        this.unlockSong(state, 'signal_dark', cb);
        dialogue.start([
          {
            speaker: { ru: 'Коробка с секретной песней', en: 'Secret Song Box' },
            portrait: 'radio',
            text: {
              ru: 'Внутри конверта лежит песня «Сигнал в темноте» и 1 Кассетная петля! Подсказка: в бою сыграй «Морковный цветок» → «Сигнал в темноте» для ГАРМОНИЧЕСКОГО КОМБО!',
              en: 'Inside lies “Signal in the Dark” and 1 Tape Loop! Tip: in battle, sing “Carrot Flower” → “Signal in the Dark” to trigger a HARMONIC COMBO!',
            },
          },
        ]);
        cb.saveGame();
        break;

      case 'encounter_rattlesnake':
        if (state.resolvedEnemies['rattlesnake']) {
          dialogue.start([
            {
              speaker: { ru: 'Святая Гремучая Змея', en: 'Holy Rattlesnake' },
              portrait: 'rattlesnake',
              text:
                state.resolvedEnemies['rattlesnake'] === 'resonance'
                  ? {
                      ru: 'Змея мирно дремлет под цветами. «Не забудь сыграть [1] у Башни, мальчик.»',
                      en: 'The snake rests beneath the flowers. “Don’t forget to play [1] by the Tower, boy.”',
                    }
                  : {
                      ru: 'Змея прячется в тени башни, боясь громкого шума.',
                      en: 'The snake hides in the tower’s shadow, wary of loud static.',
                    },
            },
          ]);
          return;
        }
        dialogue.start(
          [
            {
              speaker: { ru: 'Святая Гремучая Змея', en: 'Holy Rattlesnake' },
              portrait: 'rattlesnake',
              text: {
                ru: 'Ш-ш-ш! Ты вернулся в сад, но за тобой тянется тень страха. Спой мне — или заглуши меня!',
                en: 'Hsss! You returned to the garden, yet fear trails behind you. Sing to me — or drown me out!',
              },
            },
          ],
          () => {
            cb.startBattle('rattlesnake', (outcome) => {
              state.resolvedEnemies['rattlesnake'] = outcome;
              state.flags['defeated_rattlesnake'] = true;
              this.grantXp(state, 28, cb);
              cb.saveGame();
            });
          }
        );
        break;

      case 'encounter_flying_machine':
        if (state.resolvedEnemies['flying_machine']) {
          dialogue.start([
            {
              speaker: { ru: 'Синтетическая Летающая Машина', en: 'Synthetic Flying Machine' },
              portrait: 'flying_machine',
              text: {
                ru: 'Её крылья тихо поскрипывают на ветру. Тропа к Побережью Открытки открыта.',
                en: 'Its brass wings creak gently in the wind. The path to the Postcard Shore is open.',
              },
            },
          ]);
          return;
        }
        dialogue.start(
          [
            {
              speaker: { ru: 'Синтетическая Летающая Машина', en: 'Synthetic Flying Machine' },
              portrait: 'flying_machine',
              text: {
                ru: 'ВВЕРХ И ЧЕРЕЗ ВОЛНЫ! Я буду кричать, пока они не поймут, что я имею в виду!',
                en: 'UP AND OVER THE UNDERTOW! I will shout until they know what I mean!',
              },
            },
          ],
          () => {
            cb.startBattle('flying_machine', (outcome) => {
              state.resolvedEnemies['flying_machine'] = outcome;
              state.flags['defeated_flying_machine'] = true;
              state.player.tapeLoops += 1;
              this.grantXp(state, 40, cb);
              cb.showToast(
                'Путь к Побережью Открытки открыт! (+1 Кассетная петля)',
                'Path to the Postcard Shore open! (+1 Tape Loop)'
              );
              cb.saveGame();
            });
          }
        );
        break;

      case 'inspect_car':
        dialogue.start([
          {
            speaker: { ru: 'Машина из облаков', en: 'Car from the Clouds' },
            portrait: 'radio',
            text: state.flags['secret_sea_done']
              ? {
                  ru: 'Из динамиков машины тихо льётся шум прибоя 1908 года.',
                  en: 'The gentle surf of 1908 murmurs from the car’s dashboard speaker.',
                }
              : {
                  ru: 'Автомобиль рухнул прямо с неба. Его радиоантенна слабо искрит — попробуй сыграть рядом «Сигнал в темноте» [2]!',
                  en: 'A car careened straight from the clouds. Its antenna sparks faintly — try playing “Signal in the Dark” [2] nearby!',
                },
          },
        ]);
        break;

      case 'inspect_aeroplane':
        dialogue.start([
          {
            speaker: { ru: 'Аэроплан над морем', en: 'The Aeroplane' },
            portrait: 'boy',
            text: state.flags['defeated_drum_woman']
              ? {
                  ru: 'С новым крылом Аэроплан почти готов. Осталось найти Сердце Машины Времени на Ярмарке 1945 года.',
                  en: 'With its new wing, the Aeroplane is nearly ready. Only the Time Machine Core from the 1945 Fair remains.',
                }
              : {
                  ru: 'Старый бумажно-деревянный биплан со сломанным крылом. Женщина с Барабаном знает, как поднять его в небо.',
                  en: 'An old paper-and-wood biplane with a broken wing. The Woman with a Drum Head knows how to lift it.',
                },
          },
        ]);
        break;

      case 'pickup_rose_sea':
        if (!state.flags['got_rose_sea']) {
          state.flags['got_rose_sea'] = true;
          state.items.white_rose_item += 1;
          state.items.tape_reel += 1;
          synth.playResonanceChime();
          dialogue.start([
            {
              portrait: 'journal',
              text: {
                ru: 'Ты бережно срываешь Белую розу и находишь в песке Тёплую кассету (+20 Дыхания в бою).',
                en: 'You gently pluck a White Rose and find a Warm Tape Reel (+20 Breath in battle).',
              },
            },
          ]);
        } else {
          dialogue.start([
            {
              text: {
                ru: 'Куст пахнет солёным ветром и дождём.',
                en: 'The bush smells of salt wind and rain.',
              },
            },
          ]);
        }
        break;

      case 'encounter_drum_woman':
        if (state.resolvedEnemies['drum_woman']) {
          dialogue.start([
            {
              speaker: { ru: 'Женщина с Барабаном', en: 'Woman with a Drum Head' },
              portrait: 'drum_woman',
              text: {
                ru: '«На Ярмарке 1945 года сыграй [3] рядом с Трубачом — духовые откликаются на родной ритм.»',
                en: '“At the 1945 Fair, play [3] near the Trumpeter — brass horns answer their own cadence.”',
              },
            },
          ]);
          return;
        }
        this.unlockJournal(state, 'page_postcard', cb);
        dialogue.start([
          {
            speaker: { ru: 'Женщина с Барабаном', en: 'Woman with a Drum Head' },
            portrait: 'drum_woman',
            text: {
              ru: 'Без лица, но с сердцем из натянутой кожи бубна. Она спрашивает без слов: зачем ты хочешь поднять Аэроплан?',
              en: 'Faceless, yet carrying a heart of stretched drumskin. She asks without words: why do you seek to fly the Aeroplane?',
            },
            choices: [
              {
                label: { ru: '«Чтобы помнить тех, кого забрало время» (+2 Эмпатии)', en: '“To remember those whom time took away” (+2 Empathy)' },
                onSelect: () => {
                  state.player.empathy += 2;
                  cb.startBattle('drum_woman', (outcome) => {
                    state.resolvedEnemies['drum_woman'] = outcome;
                    state.flags['defeated_drum_woman'] = true;
                    this.unlockSong(state, 'fools_march', cb);
                    this.grantXp(state, 55, cb);
                    const st = getEffectiveStats(state);
                    state.player.hp = st.maxHp;
                    state.player.breath = st.maxBreath;
                    cb.saveGame();
                  });
                },
              },
              {
                label: { ru: '«Чтобы сломать саму историю» (+2 Перегруза)', en: '“To shatter history itself” (+2 Fuzz)' },
                onSelect: () => {
                  state.player.fuzz += 2;
                  cb.startBattle('drum_woman', (outcome) => {
                    state.resolvedEnemies['drum_woman'] = outcome;
                    state.flags['defeated_drum_woman'] = true;
                    this.unlockSong(state, 'fools_march', cb);
                    this.grantXp(state, 55, cb);
                    const st = getEffectiveStats(state);
                    state.player.hp = st.maxHp;
                    state.player.breath = st.maxBreath;
                    cb.saveGame();
                  });
                },
              },
            ],
          },
        ]);
        break;

      case 'inspect_wheel':
        dialogue.start([
          {
            speaker: { ru: 'Цирковое колесо', en: 'Circus Wheel' },
            portrait: 'journal',
            text: {
              ru: 'Колесо медленно вращается под серым небом. «Земля выглядит лучше со звезды, прямо над тем местом, где ты сейчас...»',
              en: 'The wheel turns slowly beneath ash-gray skies. “The Earth looks better from a star that’s right above from where you are...”',
            },
          },
        ]);
        break;

      case 'talk_brass':
        if (!state.flags['brass_gift']) {
          state.flags['brass_gift'] = true;
          state.items.tomatoes_wires += 1;
          synth.playBrassNote(196, 0.16, 0.7);
          dialogue.start([
            {
              speaker: { ru: 'Трубач Шута', en: 'The Fool’s Trumpeter' },
              portrait: 'brass',
              text: {
                ru: 'Мы потеряли ритм нашего марша в этом пепле! Если ты знаешь «Марш Шута», сыграй его [3] прямо здесь, рядом со мной — я отдам тебе свой лучший Медный рожок!',
                en: 'We lost the cadence of our march in this ash! If you know “Fool’s March”, play it [3] right here beside me — I’ll gift you my finest Brass Horn!',
              },
            },
          ]);
        } else {
          dialogue.start([
            {
              speaker: { ru: 'Трубач Шута', en: 'The Fool’s Trumpeter' },
              portrait: 'brass',
              text: state.flags['secret_circus_done']
                ? {
                    ru: 'Мой рожок в надёжных руках! Используй комбо «Сигнал в темноте» → «Марш Шута» против Горящего Пианино!',
                    en: 'My horn is in good hands! Use the combo “Signal in the Dark” → “Fool’s March” against the Burning Piano!',
                  }
                : {
                    ru: 'Нажми [3] рядом со мной, чтобы сыграть «Марш Шута»!',
                    en: 'Press [3] right beside me to play “Fool’s March”!',
                  },
            },
          ]);
        }
        break;

      case 'inspect_bed':
        this.unlockJournal(state, 'page_holland', cb);
        dialogue.start([
          {
            speaker: { ru: 'Вмятины на простынях', en: 'Indentions in the Sheets' },
            portrait: 'journal',
            text: {
              ru: 'Здесь спала её мать, и здесь родились братья. Вмятины в простынях, где тела когда-то двигались, но больше не двигаются. Как горько, что мир согласился с этим.',
              en: 'Here is where your mother sleeps, and where your brothers were born. Indentions in the sheets where bodies once moved, but don’t move anymore.',
            },
          },
        ]);
        break;

      case 'encounter_burning_piano':
        if (state.resolvedEnemies['burning_piano']) {
          dialogue.start([
            {
              speaker: { ru: 'Пианино в белых розах', en: 'Piano in White Roses' },
              portrait: 'burning_piano',
              text: {
                ru: 'Из-под крышки доносится чистая нота. Сердце Машины Времени у тебя — путь в Грозовые Облака открыт!',
                en: 'A pure note drifts from under the lid. You hold the Time Machine Core — the way to the Thunder Clouds is open!',
              },
            },
          ]);
          return;
        }
        dialogue.start(
          [
            {
              speaker: { ru: 'Горящее Пианино из Испании', en: 'Burning Piano from Spain' },
              portrait: 'burning_piano',
              text: {
                ru: 'Раз, два, три, четыре! Мы должны упаковать каждый кусочек жизни, которую любили — только бы хватило сил идти дальше!',
                en: 'One, two, three, four! We must pack up every piece of the life we used to love — just to keep enough to carry on!',
              },
            },
          ],
          () => {
            cb.startBattle('burning_piano', (outcome) => {
              state.resolvedEnemies['burning_piano'] = outcome;
              state.flags['defeated_burning_piano'] = true;
              this.unlockSong(state, 'white_roses', cb);
              this.unlockEquipment(state, 'singing_saw_blade', cb);
              this.grantXp(state, 75, cb);
              const st = getEffectiveStats(state);
              state.player.hp = st.maxHp;
              state.player.breath = st.maxBreath;
              cb.saveGame();
            });
          }
        );
        break;

      case 'inspect_newspaper':
        dialogue.start([
          {
            speaker: { ru: 'Утренняя газета 1929', en: 'Morning Paper 1929' },
            portrait: 'journal',
            text: state.flags['secret_clouds_done']
              ? {
                  ru: 'Газета спокойно парит в облаках. Память о 1929 годе сохранена в твоём дневнике.',
                  en: 'The paper floats calmly in the clouds. The memory of 1929 is safe in your journal.',
                }
              : {
                  ru: 'Утренняя газета рвётся в пустоту, где никто не спасётся. Сыграй рядом «Белые розы» [4], чтобы удержать её на ветру!',
                  en: 'The morning paper blows toward a hole where no one can escape. Play “White Roses” [4] nearby to steady it!',
                },
          },
        ]);
        break;

      case 'talk_goldaline':
        this.unlockJournal(state, 'page_comely', cb);
        if (!state.flags['goldaline_gift']) {
          state.flags['goldaline_gift'] = true;
          state.items.white_rose_item += 1;
          state.items.tape_reel += 1;
          this.unlockEquipment(state, 'cloud_cloak', cb);
          synth.playSingingSaw(440, 0.12, 1.0);
          dialogue.start([
            {
              speaker: { ru: 'Голдалина', en: 'Goldaline' },
              portrait: 'goldaline',
              text: {
                ru: 'Далеко отсюда — солнце, весна и вечная зелень. Возьми Плащ из грозовых облаков, Белую розу и Тёплую кассету. Не забудь коробку с последней песней рядом!',
                en: 'Far away from here there is sun and spring and green forever. Take this Thunder-Cloud Cloak, White Rose, and Tape Reel. Don’t miss the final song box nearby!',
              },
            },
          ]);
        } else {
          dialogue.start([
            {
              speaker: { ru: 'Голдалина', en: 'Goldaline' },
              portrait: 'goldaline',
              text: {
                ru: 'Против Тени 1945 года сработает великое комбо: «Белые розы» → «Крылья в позвоночнике»!',
                en: 'Against the Shadow of 1945, try the grand combo: “White Roses” → “Wings in the Spine”!',
              },
            },
          ]);
        }
        break;

      case 'pickup_wings_song':
        state.flags['got_wings_spine'] = true;
        state.player.tapeLoops += 1;
        this.unlockSong(state, 'wings_spine', cb);
        dialogue.start([
          {
            speaker: { ru: 'Финальная коробка с песней', en: 'Final Secret Song Box' },
            portrait: 'anna',
            text: {
              ru: 'Ты нашёл «Крылья в позвоночнике» и Кассетную петлю! Перед финальной битвой загляни в меню [I], чтобы надеть лучшее снаряжение и улучшить песни.',
              en: 'You found “Wings in the Spine” and a Tape Loop! Before the final encounter, open [I] to equip your best gear and upgrade your songs.',
            },
          },
        ]);
        cb.saveGame();
        break;

      case 'encounter_shadow_1945':
        if (state.resolvedEnemies['shadow_1945']) {
          dialogue.start([
            {
              portrait: 'anna',
              text: {
                ru: 'Гроза утихла. Прямо перед тобой сияет тёплый проход на Облако.',
                en: 'The storm has parted. Directly ahead shines the warm passage to the Cloud.',
              },
            },
          ]);
          return;
        }
        dialogue.start(
          [
            {
              speaker: { ru: 'Тень 1945 года', en: 'Shadow of 1945' },
              portrait: 'shadow_1945',
              text: {
                ru: 'Ты принёс сюда самодельное радио, бумажный аэроплан и горстку песен. Неужели ты веришь, что музыка сильнее истории?',
                en: 'You brought a homemade radio, a paper aeroplane, and a handful of songs. Do you truly believe music can outlast history?',
              },
            },
          ],
          () => {
            cb.startBattle('shadow_1945', (outcome) => {
              state.resolvedEnemies['shadow_1945'] = outcome;
              state.flags['defeated_shadow_1945'] = true;
              this.grantXp(state, 100, cb);
              cb.showToast(
                'Тучи расступились — путь на Облако открыт!',
                'The clouds have parted — the way to the Cloud is open!'
              );
              cb.saveGame();
            });
          }
        );
        break;

      case 'inspect_guitar':
        this.unlockJournal(state, 'page_farewell', cb);
        synth.playSongMotif('carrot_flower');
        dialogue.start([
          {
            speaker: { ru: 'Акустическая гитара', en: 'Acoustic Guitar' },
            portrait: 'boy',
            text: {
              ru: 'Тёплое дерево ещё хранит вибрацию последнего аккорда. Скоро её можно будет бережно поставить на пол и выйти из комнаты.',
              en: 'The warm wood still holds the vibration of the final chord. Soon it can be gently set down on the floor.',
            },
          },
        ]);
        break;

      case 'talk_anna_ending': {
        this.unlockJournal(state, 'page_farewell', cb);
        const resCount = Object.values(state.resolvedEnemies).filter((v) => v === 'resonance').length;
        const allSpared = resCount >= 5;
        const deepMemory = state.journal.length >= 7;

        dialogue.start([
          {
            speaker: { ru: 'Призрак Анны', en: 'Anna’s Ghost' },
            portrait: 'anna',
            text: allSpared
              ? {
                  ru: 'Ты услышал каждого, кого встретил на пути, Двухголовый мальчик. Даже само время на мгновение остановилось, чтобы послушать тебя.',
                  en: 'You listened to every soul along the way, Two-Headed Boy. Even time itself paused a moment just to hear you.',
                }
              : {
                  ru: 'Ты прошёл сквозь бурю, огонь и 1945 год. Что ты скажешь мне теперь, когда мы стоим на этом облаке?',
                  en: 'You crossed storms, fire, and 1945. What will you say to me now that we stand upon this cloud?',
                },
            choices: [
              {
                label: {
                  ru: '«Как странно вообще существовать...» (Отпустить с благодарностью)',
                  en: '“How strange it is to be anything at all...” (Let go with awe)',
                },
                onSelect: () => {
                  if (allSpared && deepMemory) {
                    state.flags['ending_true'] = true;
                  }
                  cb.triggerEnding();
                },
              },
              {
                label: {
                  ru: '«Я останусь крутить радио, пока не построю настоящую машину времени»',
                  en: '“I will keep tuning the radio until I build a real time machine”',
                },
                onSelect: () => {
                  state.flags['ending_bittersweet_choice'] = true;
                  cb.triggerEnding();
                },
              },
            ],
          },
        ]);
        break;
      }

      // ---- SECRET LOCATIONS HANDLERS ----

      case 'secret_mirror':
        dialogue.start([
          {
            speaker: { ru: 'Вторая Голова в Зеркале', en: 'Second Head in the Mirror' },
            portrait: 'boy',
            text: {
              ru: 'Мы так долго смотрели на мир вдвоём из одной банки. Какая из наших голов поведёт нас к 1945 году?',
              en: 'We watched the world together from one glass jar for so long. Which of our heads will lead us to 1945?',
            },
            choices: [
              {
                label: { ru: 'Та, что слушает и жалеет (+3 Эмпатии)', en: 'The one that listens and forgives (+3 Empathy)' },
                onSelect: () => {
                  if (!state.flags['mirror_done']) {
                    state.flags['mirror_done'] = true;
                    state.player.empathy += 3;
                    this.grantXp(state, 35, cb);
                    cb.showToast('+3 Эмпатии! Отражение улыбается.', '+3 Empathy! Your reflection smiles.');
                    cb.saveGame();
                  }
                },
              },
              {
                label: { ru: 'Та, что кричит сквозь шум (+3 Перегруза)', en: 'The one that shouts through the static (+3 Fuzz)' },
                onSelect: () => {
                  if (!state.flags['mirror_done']) {
                    state.flags['mirror_done'] = true;
                    state.player.fuzz += 3;
                    this.grantXp(state, 35, cb);
                    cb.showToast('+3 Перегруза! Стекло дрожит от резонанса.', '+3 Fuzz! The mirror glass trembles.');
                    cb.saveGame();
                  }
                },
              },
            ],
          },
        ]);
        break;

      case 'secret_attic_chest':
        state.flags['got_secret_song_box'] = true;
        state.player.tapeLoops += 1;
        state.items.tape_reel += 1;
        this.unlockEquipment(state, 'secret_song_box', cb);
        dialogue.start([
          {
            speaker: { ru: 'Коробка тайных песен', en: 'Box of Secret Songs' },
            portrait: 'journal',
            text: {
              ru: 'Ты нашёл легендарную реликвию «Коробка тайных песен» (+18 стартового Резонанса, +10 Дыхания), Кассетную петлю и Тёплую кассету!',
              en: 'You found the legendary relic “Box of Secret Songs” (+18 start Resonance, +10 Breath), a Tape Loop, and a Warm Tape Reel!',
            },
          },
        ]);
        cb.saveGame();
        break;

      case 'secret_attic_radio':
        synth.playSongMotif('carrot_flower');
        dialogue.start([
          {
            speaker: { ru: 'Ночной проигрыватель', en: 'Midnight Phonograph' },
            portrait: 'radio',
            text: {
              ru: 'Пластинка крутится в тишине чердака. «Секретные песни, завёрнутые в тесные коробки, звучат только ночью, пока ты спишь...»',
              en: 'A record spins in the quiet attic. “Secret songs wrapped in boxes so tight, sounding only at night as you sleep...”',
            },
          },
        ]);
        break;

      case 'secret_bridge_car':
        if (!state.flags['bridge_car_loot']) {
          state.flags['bridge_car_loot'] = true;
          state.items.white_rose_item += 2;
          synth.playResonanceChime();
          dialogue.start([
            {
              portrait: 'journal',
              text: {
                ru: 'На заднем сиденье затонувшего автомобиля лежат 2 Белые розы. Вода вокруг них идеально прозрачна.',
                en: 'On the backseat of the sunken car rest 2 White Roses. The water around them is crystal clear.',
              },
            },
          ]);
        } else {
          dialogue.start([
            {
              text: {
                ru: 'Автомобиль тихо покачивается в подводном течении.',
                en: 'The car sways gently in the underwater current.',
              },
            },
          ]);
        }
        break;

      case 'encounter_communist_daughter':
        if (state.resolvedEnemies['communist_daughter']) {
          dialogue.start([
            {
              speaker: { ru: 'Эхо Скрученного Моста', en: 'Echo of the Twisted Bridge' },
              portrait: 'communist_daughter',
              text: {
                ru: '«Спасибо, что доказал мне, что я существую. Пусть Ирландская волынка ведёт тебя сквозь облака.»',
                en: '“Thank you for proving I still exist. Let the Uilleann Pipes carry you through the clouds.”',
              },
            },
          ]);
          return;
        }
        dialogue.start(
          [
            {
              speaker: { ru: 'Эхо Скрученного Моста', en: 'Echo of the Twisted Bridge' },
              portrait: 'communist_daughter',
              text: {
                ru: 'Мосты скручиваются над водой с водорослями... Ты пришёл услышать забытый трек альбома?',
                en: 'Bridges twist above the sea-weed water... Did you come to hear the album’s hidden trance?',
              },
            },
          ],
          () => {
            cb.startBattle('communist_daughter', (outcome) => {
              state.resolvedEnemies['communist_daughter'] = outcome;
              state.flags['defeated_communist_daughter'] = true;
              state.player.tapeLoops += 2;
              this.unlockEquipment(state, 'uilleann_pipes', cb);
              this.grantXp(state, 70, cb);
              cb.saveGame();
            });
          }
        );
        break;

      case 'talk_spanish_boy':
        dialogue.start([
          {
            speaker: { ru: 'Маленький мальчик в Испании', en: 'Little Boy in Spain' },
            portrait: 'spanish_boy',
            text: state.flags['got_comet_cloak']
              ? {
                  ru: '«Мои клавиши больше не обжигают — они светят! Земля действительно выглядит лучше со звезды.»',
                  en: '“My piano keys no longer burn — they shine! The Earth truly looks better from a star.”',
                }
              : {
                  ru: '«Теперь я маленький мальчик в Испании, играющий на пианино из пламени на пустых кольцах вокруг солнца. Возьми этот Плащ из Кометного Пламени и 2 Кассетные петли!»',
                  en: '“Now I’m a little boy in Spain, playing pianos filled with flames on empty rings around the sun. Take this Comet-Flame Cloak and 2 Tape Loops!”',
                },
          },
        ]);
        if (!state.flags['got_comet_cloak']) {
          state.flags['got_comet_cloak'] = true;
          state.player.tapeLoops += 2;
          this.unlockEquipment(state, 'comet_cloak', cb);
          this.grantXp(state, 50, cb);
          cb.saveGame();
        }
        break;

      case 'talk_dark_brother':
        dialogue.start([
          {
            speaker: { ru: 'Тёмный Брат на Комете', en: 'Dark Brother on a Comet' },
            portrait: 'anna',
            text: {
              ru: 'Завёрнутый в белое, он улыбается со следа кометы: «Хорошо было жить на свете, брат. И как же странно вообще существовать...»',
              en: 'Wrapped in white, he smiles from a comet’s tail: “It was good to be alive, brother. And how strange it is to be anything at all...”',
            },
          },
        ]);
        break;

      case 'use_pier_boat':
        dialogue.start([
          {
            speaker: { ru: 'Лодка у края пирса', en: 'Rowboat at the Pier' },
            portrait: 'radio',
            text: {
              ru: 'Старая деревянная лодка с тёплым фонарём покачивается у пирса. Вдалеке сквозь туман видны огни прибрежного отеля 1908 года. Отплыть туда?',
              en: 'An old wooden rowboat with a warm lantern bobs beside the pier. Through the mist glow the windows of a 1908 seaside hotel. Row out to it?',
            },
            choices: [
              {
                label: { ru: 'Отплыть к Отелю Нейтрального Молока', en: 'Row to the Neutral Milk Hotel' },
                onSelect: () => {
                  synth.playResonanceChime();
                  state.transitionAlpha = 1;
                  state.zoneId = 'secret_hotel';
                  state.player.x = 480;
                  state.player.y = 445;
                  synth.startAmbient('secret_hotel');
                  cb.showToast(
                    '★ Секрет IV: Отель Нейтрального Молока',
                    '★ Secret IV: The Neutral Milk Hotel'
                  );
                  cb.saveGame();
                },
              },
              {
                label: { ru: 'Остаться на берегу', en: 'Stay on the shore' },
                onSelect: () => {},
              },
            ],
          },
        ]);
        break;

      case 'talk_hotel_clerk':
        dialogue.start([
          {
            speaker: { ru: 'Портье из 1908 года', en: 'The 1908 Hotel Clerk' },
            portrait: 'drum_woman',
            text: {
              ru: '«Добро пожаловать в Отель Нейтрального Молока. Здесь останавливаются те, кто забыл собственное имя, и те, кто ищет старые песни. Хочешь отдохнуть в фойе?»',
              en: '“Welcome to the Neutral Milk Hotel. Here stay those who forgot their own name, and those searching for old songs. Would you like to rest in the lobby?”',
            },
            choices: [
              {
                label: { ru: 'Отдохнуть в фойе (полностью восстановить ♥ и ≈)', en: 'Rest in the lobby (fully restore ♥ & ≈)' },
                onSelect: () => {
                  const st = getEffectiveStats(state);
                  state.player.hp = st.maxHp;
                  state.player.breath = st.maxBreath;
                  synth.playResonanceChime();
                  cb.showToast('Сердце и Дыхание полностью восстановлены!', 'Heart & Breath fully restored!');
                  cb.saveGame();
                },
              },
              {
                label: { ru: '«Откуда взялось это место?»', en: '“Where did this place come from?”' },
                onSelect: () => {
                  dialogue.start([
                    {
                      speaker: { ru: 'Портье из 1908 года', en: 'The 1908 Hotel Clerk' },
                      portrait: 'journal',
                      text: {
                        ru: '«Из обрывков старых открыток, перегруженной плёнки студии Pet Sounds в 1998 году и одного сна, в котором никто никогда не исчезает бесследно.»',
                        en: '“From torn 1908 postcards, overdriven tape at Pet Sounds Studio in 1998, and a dream where no one ever vanishes without a trace.”',
                      },
                    },
                  ]);
                },
              },
            ],
          },
        ]);
        break;

      case 'pickup_hotel_key':
        state.flags['got_hotel_key_1908'] = true;
        state.player.tapeLoops += 1;
        state.items.tomatoes_wires += 2;
        this.unlockEquipment(state, 'hotel_key_1908', cb);
        this.grantXp(state, 35, cb);
        dialogue.start([
          {
            speaker: { ru: 'Забытый чемодан', en: 'Forgotten Suitcase' },
            portrait: 'journal',
            text: {
              ru: 'Внутри чемодана лежат латунный «Ключ от Номера 1908» (+14 Сердца, +6 Эмпатии, +6 Дыхания), Кассетная петля и 2 порции Помидоров с проводами!',
              en: 'Inside lies the brass “Room 1908 Key” (+14 Heart, +6 Empathy, +6 Breath), a Tape Loop, and 2 Tomatoes & Radio Wires!',
            },
          },
        ]);
        cb.saveGame();
        break;

      case 'use_hotel_gramophone':
        dialogue.start([
          {
            speaker: { ru: 'Граммофон фойе', en: 'Lobby Gramophone' },
            portrait: 'radio',
            text: {
              ru: 'Какую пластинку поставить на граммофон?',
              en: 'Which record should spin on the gramophone?',
            },
            choices: [
              {
                label: { ru: '♪ Вальс 6/8 (In the Aeroplane Over the Sea)', en: '♪ 6/8 Waltz (In the Aeroplane Over the Sea)' },
                onSelect: () => {
                  synth.startAmbient('postcard_sea');
                  cb.showToast('♪ Играет: Вальс 6/8 (Aeroplane)', '♪ Playing: 6/8 Waltz (Aeroplane)');
                },
              },
              {
                label: { ru: '♪ Похоронный марш духовых (The Fool)', en: '♪ Brass Funeral Waltz (The Fool)' },
                onSelect: () => {
                  synth.startAmbient('circus_1945');
                  cb.showToast('♪ Играет: Марш Шута (The Fool)', '♪ Playing: Brass Waltz (The Fool)');
                },
              },
              {
                label: { ru: '♪ Фолк-панк вихрь (Holland, 1945)', en: '♪ Folk-Punk Surge (Holland, 1945)' },
                onSelect: () => {
                  synth.startBattleMusic('neutral');
                  cb.showToast('♪ Играет: Holland, 1945', '♪ Playing: Holland, 1945');
                },
              },
              {
                label: { ru: '♪ Вальс Отеля 1908', en: '♪ 1908 Hotel Lobby Waltz' },
                onSelect: () => {
                  synth.startAmbient('secret_hotel');
                },
              },
            ],
          },
        ]);
        break;
    }
  }
}
