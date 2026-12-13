import { EquipId, GameState } from '../types';
import { t } from '../i18n';
import { SEPIA } from './palette';
import { SONGS } from '../data/songs';
import { EQUIPMENT, getEffectiveStats } from '../data/equipment';
import { JOURNAL_ENTRIES, JOURNAL_ORDER, QUESTS } from '../data/journal';
import { synth } from '../audio/synth';

export class RpgMenuSystem {
  public cursor = 0;

  public handlePointer(
    x: number,
    y: number,
    w: number,
    h: number,
    state: GameState,
    showToast: (ru: string, en: string) => void,
    saveGame: () => void
  ): void {
    const bx = 64;
    const by = 48;
    const bw = w - 128;
    const bh = h - 96;

    // Click outside menu or on top-right close button [✕]
    if (x < bx || x > bx + bw || y < by || y > by + bh || (x >= bx + bw - 34 && y <= by + 34)) {
      state.menuOpen = false;
      synth.playUiBlip(280);
      return;
    }

    // 4 Tabs click
    const tabW = (bw - 52) / 4;
    if (y >= by + 12 && y <= by + 48) {
      for (let idx = 0; idx < 4; idx++) {
        const tx = bx + 12 + idx * tabW;
        if (x >= tx && x <= tx + tabW - 6) {
          state.menuTab = idx as 0 | 1 | 2 | 3;
          this.cursor = 0;
          synth.playUiBlip(340);
          return;
        }
      }
    }

    const contentY = by + 72;
    if (state.menuTab === 0) {
      // Songs & upgrade rows
      for (let idx = 0; idx < state.songs.length; idx++) {
        const ry = contentY + 14 + idx * 66;
        if (y >= ry && y <= ry + 58) {
          this.cursor = idx;
          this.handleKey('Space', state, showToast, saveGame);
          return;
        }
      }
    } else if (state.menuTab === 1) {
      // Gear chest rows on right column
      const rx = bx + 384;
      if (x >= rx) {
        for (let idx = 0; idx < state.ownedEquipment.length; idx++) {
          const ry = contentY + 12 + idx * 30;
          if (y >= ry && y <= ry + 26) {
            this.cursor = idx;
            this.handleKey('Space', state, showToast, saveGame);
            return;
          }
        }
      }
    } else if (state.menuTab === 2) {
      // Journal list on left column
      if (x <= bx + 345) {
        for (let idx = 0; idx < JOURNAL_ORDER.length; idx++) {
          const ry = contentY - 6 + idx * 34;
          if (y >= ry && y <= ry + 28) {
            this.cursor = idx;
            synth.playUiBlip(340);
            return;
          }
        }
      }
    }
  }

  public handleKey(
    code: string,
    state: GameState,
    showToast: (ru: string, en: string) => void,
    saveGame: () => void
  ): void {
    if (code === 'Escape' || code === 'KeyI' || code === 'Tab') {
      state.menuOpen = false;
      synth.playUiBlip(280);
      return;
    }

    if (code === 'ArrowLeft' || code === 'KeyA') {
      state.menuTab = ((state.menuTab + 3) % 4) as 0 | 1 | 2 | 3;
      this.cursor = 0;
      synth.playUiBlip(340);
      return;
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      state.menuTab = ((state.menuTab + 1) % 4) as 0 | 1 | 2 | 3;
      this.cursor = 0;
      synth.playUiBlip(340);
      return;
    }

    const listLen =
      state.menuTab === 0
        ? state.songs.length
        : state.menuTab === 1
          ? state.ownedEquipment.length
          : state.menuTab === 2
            ? JOURNAL_ORDER.length
            : QUESTS.length;

    if (listLen > 0) {
      if (code === 'ArrowUp' || code === 'KeyW') {
        this.cursor = (this.cursor + listLen - 1) % listLen;
        synth.playUiBlip(320);
        return;
      }
      if (code === 'ArrowDown' || code === 'KeyS') {
        this.cursor = (this.cursor + 1) % listLen;
        synth.playUiBlip(320);
        return;
      }
    }

    const confirm = code === 'Space' || code === 'Enter' || code === 'KeyE';
    if (!confirm) return;

    if (state.menuTab === 0 && state.songs[this.cursor]) {
      const songId = state.songs[this.cursor];
      const curLvl = state.songLevels[songId] ?? 1;
      if (curLvl < 3 && state.player.tapeLoops > 0) {
        state.player.tapeLoops--;
        state.songLevels[songId] = curLvl + 1;
        synth.playComboFanfare();
        showToast(
          `♪ «${SONGS[songId].title.ru}» улучшена до Ур.${curLvl + 1}!`,
          `♪ “${SONGS[songId].title.en}” upgraded to Lv.${curLvl + 1}!`
        );
        saveGame();
      } else {
        synth.playSongMotif(songId);
      }
    } else if (state.menuTab === 1 && state.ownedEquipment[this.cursor]) {
      const eqId: EquipId = state.ownedEquipment[this.cursor];
      const eq = EQUIPMENT[eqId];
      state.equipment[eq.slot] = eqId;
      const stats = getEffectiveStats(state);
      state.player.hp = Math.min(stats.maxHp, state.player.hp);
      state.player.breath = Math.min(stats.maxBreath, state.player.breath);
      synth.playResonanceChime();
      showToast(`✦ Надето: ${eq.name.ru}`, `✦ Equipped: ${eq.name.en}`);
      saveGame();
    }
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number, state: GameState): void {
    const lang = state.lang;
    ctx.save();
    ctx.fillStyle = 'rgba(16, 11, 7, 0.84)';
    ctx.fillRect(0, 0, w, h);

    const bx = 64;
    const by = 48;
    const bw = w - 128;
    const bh = h - 96;

    ctx.fillStyle = '#221810';
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 6);
    ctx.fill();
    ctx.stroke();

    // 4 Tabs header + Close [✕] button
    const tabs = [
      { ru: '♪ ПЕСНИ И АПГРЕЙД', en: '♪ SONGS & UPGRADES' },
      { ru: '✦ ГЕРОЙ И СНАРЯЖЕНИЕ', en: '✦ HERO & GEAR' },
      { ru: `📖 ДНЕВНИК (${state.journal.length}/8)`, en: `📖 JOURNAL (${state.journal.length}/8)` },
      { ru: '◎ ЗАДАНИЯ', en: '◎ QUESTS' },
    ];
    const tabW = (bw - 52) / 4;
    tabs.forEach((tb, idx) => {
      const active = state.menuTab === idx;
      const tx = bx + 12 + idx * tabW;
      ctx.fillStyle = active ? '#4a3622' : '#1b130c';
      ctx.strokeStyle = active ? SEPIA.gold : '#66523c';
      ctx.lineWidth = active ? 2 : 1;
      ctx.fillRect(tx, by + 12, tabW - 6, 36);
      ctx.strokeRect(tx, by + 12, tabW - 6, 36);

      ctx.fillStyle = active ? '#fff5dc' : '#b2a082';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(tb[lang], tx + (tabW - 6) / 2, by + 35);
    });

    // Close [✕] button
    ctx.fillStyle = '#3b241c';
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 1.5;
    ctx.fillRect(bx + bw - 36, by + 12, 26, 36);
    ctx.strokeRect(bx + bw - 36, by + 12, 26, 36);
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('✕', bx + bw - 23, by + 35);

    ctx.textAlign = 'left';
    const contentY = by + 72;

    if (state.menuTab === 0) {
      ctx.fillStyle = SEPIA.gold;
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(
        lang === 'ru'
          ? `Кассетные петли: ${state.player.tapeLoops}   (Клик/Тап по песне или ПРОБЕЛ: улучшить / послушать)`
          : `Tape Loops: ${state.player.tapeLoops}   (Click/Tap a song or SPACE: upgrade / listen)`,
        bx + 26,
        contentY
      );

      state.songs.forEach((songId, idx) => {
        const s = SONGS[songId];
        const lvl = state.songLevels[songId] ?? 1;
        const selected = idx === this.cursor;
        const y = contentY + 34 + idx * 66;

        if (selected) {
          ctx.fillStyle = 'rgba(201, 155, 66, 0.16)';
          ctx.fillRect(bx + 20, y - 20, bw - 40, 58);
        }

        ctx.fillStyle = selected ? '#fff5dc' : s.color;
        ctx.font = 'bold 15px Georgia, serif';
        const upTag =
          lvl >= 3
            ? ' [MAX]'
            : state.player.tapeLoops > 0
              ? lang === 'ru'
                ? ' [Клик/ПРОБЕЛ: +Ур за 1 петлю]'
                : ' [Tap/SPACE: +Lv for 1 Tape]'
              : '';
        const lvlLabel = lang === 'ru' ? `Ур.${lvl}` : `Lv.${lvl}`;
        ctx.fillText(
          `${selected ? '▶ ' : '   '}♪ ${t(s.title, lang)} — ${lvlLabel} (${t(s.instrument, lang)})${upTag}`,
          bx + 24,
          y,
          bw - 52
        );

        drawWrap(ctx, t(s.description, lang), bx + 44, y + 18, bw - 72, 16, '12.5px Georgia, serif', '#d3c2a3');
        ctx.fillStyle = '#9db4ae';
        ctx.font = 'italic 11.5px Georgia, serif';
        ctx.fillText(`${lang === 'ru' ? 'В мире:' : 'Field:'} ${t(s.fieldHint, lang)}`, bx + 44, y + 48, bw - 72);
      });
    } else if (state.menuTab === 1) {
      const stats = getEffectiveStats(state);
      // Left column: Stats & equipped slots
      ctx.fillStyle = SEPIA.gold;
      ctx.font = 'bold 16px Georgia, serif';
      ctx.fillText(
        lang === 'ru'
          ? `ДВУХГОЛОВЫЙ МАЛЬЧИК — Уровень ${state.player.level}`
          : `TWO-HEADED BOY — Level ${state.player.level}`,
        bx + 26,
        contentY
      );

      ctx.fillStyle = '#efe2c6';
      ctx.font = '14px Georgia, serif';
      const statLines = [
        lang === 'ru'
          ? `Память (XP): ${state.player.xp} / ${state.player.nextXp}`
          : `Memory (XP): ${state.player.xp} / ${state.player.nextXp}`,
        lang === 'ru'
          ? `♥ Сердце: ${state.player.hp} / ${stats.maxHp}    ≈ Дыхание: ${state.player.breath} / ${stats.maxBreath}`
          : `♥ Heart: ${state.player.hp} / ${stats.maxHp}    ≈ Breath: ${state.player.breath} / ${stats.maxBreath}`,
        lang === 'ru'
          ? `♪ Эмпатия: ${stats.empathy}    ⚡ Перегруз: ${stats.fuzz}`
          : `♪ Empathy: ${stats.empathy}    ⚡ Fuzz: ${stats.fuzz}`,
      ];
      statLines.forEach((l, i) => ctx.fillText(l, bx + 26, contentY + 28 + i * 24));

      ctx.fillStyle = SEPIA.gold;
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(lang === 'ru' ? 'НАДЕТО СЕЙЧАС:' : 'CURRENTLY EQUIPPED:', bx + 26, contentY + 116);

      const slots = [
        { k: 'instrument' as const, label: lang === 'ru' ? 'Инструмент' : 'Instrument' },
        { k: 'coat' as const, label: lang === 'ru' ? 'Одежда' : 'Clothing' },
        { k: 'relic' as const, label: lang === 'ru' ? 'Реликвия' : 'Relic' },
      ];
      slots.forEach((sl, i) => {
        const eq = EQUIPMENT[state.equipment[sl.k]];
        ctx.fillStyle = '#f2e8d2';
        ctx.font = '14px Georgia, serif';
        ctx.fillText(`${sl.label}: ${t(eq.name, lang)}`, bx + 26, contentY + 142 + i * 24);
      });

      // Right column: Owned equipment selector
      const rx = bx + 390;
      ctx.fillStyle = SEPIA.gold;
      ctx.font = 'bold 14px Georgia, serif';
      ctx.fillText(
        lang === 'ru' ? 'СУНДУК СНАРЯЖЕНИЯ (Клик/Тап — надеть):' : 'GEAR CHEST (Click/Tap to equip):',
        rx,
        contentY
      );

      state.ownedEquipment.forEach((eqId, idx) => {
        const eq = EQUIPMENT[eqId];
        const isEquipped = state.equipment[eq.slot] === eqId;
        const selected = idx === this.cursor;
        const y = contentY + 28 + idx * 30;
        if (selected) {
          ctx.fillStyle = 'rgba(201, 155, 66, 0.16)';
          ctx.fillRect(rx - 6, y - 16, bw - 410, 24);
        }
        ctx.fillStyle = selected ? '#fff5dc' : isEquipped ? SEPIA.gold : '#c8b89a';
        ctx.font = selected ? 'bold 13.5px Georgia, serif' : '13.5px Georgia, serif';
        ctx.fillText(
          `${selected ? '▶ ' : '   '}${t(eq.name, lang)}${isEquipped ? ' ★' : ''}`,
          rx,
          y,
          bw - 420
        );
      });

      const curEq = EQUIPMENT[state.ownedEquipment[this.cursor]];
      if (curEq) {
        drawWrap(ctx, t(curEq.description, lang), bx + 26, contentY + 245, bw - 52, 22, 'italic 14px Georgia, serif', '#dfd1b4');
      }
    } else if (state.menuTab === 2) {
      // Journal list + detail
      JOURNAL_ORDER.forEach((id, idx) => {
        const unlocked = state.journal.includes(id);
        const entry = JOURNAL_ENTRIES[id];
        const selected = idx === this.cursor;
        const y = contentY + 12 + idx * 34;
        if (selected) {
          ctx.fillStyle = 'rgba(201, 155, 66, 0.18)';
          ctx.fillRect(bx + 18, y - 18, 320, 28);
        }
        ctx.fillStyle = !unlocked ? '#6e5e4b' : selected ? '#fff5dc' : '#d5c5a7';
        ctx.font = selected ? 'bold 14px Georgia, serif' : '14px Georgia, serif';
        ctx.fillText(
          `${selected ? '▶ ' : '   '}${unlocked ? t(entry.title, lang) : '???'}`,
          bx + 24,
          y
        );
      });

      const selId = JOURNAL_ORDER[this.cursor];
      const unlocked = state.journal.includes(selId);
      const entry = JOURNAL_ENTRIES[selId];
      const dx = bx + 364;
      const dw = bw - 392;

      if (unlocked) {
        ctx.fillStyle = SEPIA.gold;
        ctx.font = 'bold 18px Georgia, serif';
        ctx.fillText(t(entry.title, lang), dx, contentY + 14);
        ctx.fillStyle = '#a8967a';
        ctx.font = 'italic 13px Georgia, serif';
        ctx.fillText(`♪ ${entry.trackRef}`, dx, contentY + 36);
        drawWrap(ctx, t(entry.body, lang), dx, contentY + 72, dw, 25, '16px Georgia, serif', '#f2e8d2');
      } else {
        drawWrap(
          ctx,
          lang === 'ru'
            ? 'Эта страница ещё не найдена. Исследуй мир и играй песни [1–5] рядом с тайниками.'
            : 'This page is still missing. Explore the world and play field songs [1–5] near landmarks.',
          dx,
          contentY + 60,
          dw,
          24,
          'italic 15px Georgia, serif',
          '#8b7961'
        );
      }
    } else {
      // Quests tab (word-wrapped so Russian descriptions never clip!)
      QUESTS.forEach((q, idx) => {
        const done = Boolean(state.flags[q.doneFlag]);
        const y = contentY + 8 + idx * 62;
        ctx.fillStyle = done ? '#8fb39b' : SEPIA.gold;
        ctx.font = 'bold 15px Georgia, serif';
        ctx.fillText(`${done ? '✓' : '◎'} ${t(q.title, lang)}`, bx + 26, y, bw - 52);
        drawWrap(
          ctx,
          t(q.description, lang),
          bx + 46,
          y + 19,
          bw - 76,
          18,
          '13px Georgia, serif',
          done ? '#919e95' : '#dfd1b4'
        );
      });
    }

    ctx.fillStyle = '#a8967a';
    ctx.font = '12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      lang === 'ru'
        ? 'Клик/Тап по вкладкам и строкам (или ◄► ↑↓ · ПРОБЕЛ)  ·  [✕] Закрыть'
        : 'Click/Tap tabs & rows (or ◄► ↑↓ · SPACE)  ·  [✕] Close',
      w / 2,
      by + bh - 16
    );
    ctx.restore();
  }
}

function drawWrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  font: string,
  color: string
): void {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'left';
  const words = text.split(' ');
  let curr = '';
  let cy = y;
  for (const word of words) {
    const test = curr ? `${curr} ${word}` : word;
    if (ctx.measureText(test).width > maxW) {
      ctx.fillText(curr, x, cy);
      curr = word;
      cy += lineH;
    } else {
      curr = test;
    }
  }
  if (curr) ctx.fillText(curr, x, cy);
  ctx.restore();
}
