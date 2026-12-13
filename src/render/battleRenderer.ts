import { GameState, MoodId } from '../types';
import { BattleSystem } from '../systems/battle';
import { t, UI_TEXT } from '../i18n';
import { SEPIA, drawEngravedBox, drawPostcardFrame } from './palette';
import { drawEnemyPortrait } from './sprites';
import { SONGS } from '../data/songs';
import { ITEMS, ITEM_ORDER } from '../data/items';
import { getEffectiveStats } from '../data/equipment';

const MOOD_LABELS: Record<MoodId, { ru: string; en: string; color: string }> = {
  calm: { ru: 'ТИШИНА', en: 'CALM', color: '#9bb3aa' },
  nostalgic: { ru: 'НОСТАЛЬГИЯ (+30% Рез.)', en: 'NOSTALGIC (+30% Res)', color: '#d8b25c' },
  anxious: { ru: 'ТРЕВОГА (+20% Атака)', en: 'ANXIOUS (+20% Atk)', color: '#c95b3c' },
  ecstatic: { ru: 'ЭКСТАЗ (+35% Сила)', en: 'ECSTATIC (+35% Power)', color: '#efe2c6' },
};

export function renderBattle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: GameState,
  battle: BattleSystem,
  time: number
): void {
  const lang = state.lang;
  const stats = getEffectiveStats(state);

  const grad = ctx.createRadialGradient(w / 2, h * 0.34, 30, w / 2, h / 2, w * 0.68);
  grad.addColorStop(0, battle.phase2Triggered ? '#522e22' : '#402f20');
  grad.addColorStop(1, '#120c08');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Vintage penny-arcade / theatre velvet curtains on left & right
  ctx.save();
  for (const side of [-1, 1]) {
    const cxEdge = side === -1 ? 0 : w;
    const cGrad = ctx.createLinearGradient(cxEdge, 0, cxEdge - side * 95, 0);
    cGrad.addColorStop(0, '#2a1410');
    cGrad.addColorStop(0.65, '#472119');
    cGrad.addColorStop(1, 'rgba(71, 33, 25, 0)');
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(cxEdge, 0);
    ctx.lineTo(cxEdge - side * 92, 0);
    ctx.quadraticCurveTo(cxEdge - side * 56, h * 0.45, cxEdge - side * 80, h);
    ctx.lineTo(cxEdge, h);
    ctx.closePath();
    ctx.fill();
  }

  // Warm theatre spotlight beam from above onto the creature
  const spotGrad = ctx.createLinearGradient(w / 2, 40, w / 2, 325);
  spotGrad.addColorStop(0, 'rgba(248, 224, 158, 0.19)');
  spotGrad.addColorStop(1, 'rgba(248, 224, 158, 0.01)');
  ctx.fillStyle = spotGrad;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 48, 40);
  ctx.lineTo(w / 2 + 48, 40);
  ctx.lineTo(w / 2 + 195, 325);
  ctx.lineTo(w / 2 - 195, 325);
  ctx.closePath();
  ctx.fill();

  // Live animated oscilloscope waveform reacting to battle mood
  const waveAmp = battle.mood === 'anxious' ? 22 : battle.mood === 'ecstatic' ? 28 : 11;
  const waveFreq = battle.mood === 'anxious' ? 0.055 : 0.028;
  ctx.strokeStyle =
    battle.mood === 'nostalgic'
      ? 'rgba(216, 178, 92, 0.28)'
      : battle.mood === 'anxious'
        ? 'rgba(209, 79, 43, 0.28)'
        : 'rgba(220, 210, 185, 0.22)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let x = 90; x <= w - 90; x += 6) {
    const env = Math.sin(((x - 90) / (w - 180)) * Math.PI);
    const wy =
      210 +
      Math.sin(x * waveFreq + time * 5) * waveAmp * env +
      Math.cos(x * waveFreq * 2.1 - time * 3.2) * (waveAmp * 0.4) * env;
    if (x === 90) ctx.moveTo(x, wy);
    else ctx.lineTo(x, wy);
  }
  ctx.stroke();

  // Subtle decorative postcard arcs behind enemy
  ctx.strokeStyle = 'rgba(207, 160, 69, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(w / 2, 204, 125 + Math.sin(time * 2) * 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(w / 2, 204, 165, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  const enemy = battle.enemy;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = SEPIA.paperLight;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText(t(enemy.name, lang), w / 2, 36);

  // Mood badge
  const moodInfo = MOOD_LABELS[battle.mood];
  ctx.fillStyle = moodInfo.color;
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText(
    `${lang === 'ru' ? 'НАСТРОЕНИЕ' : 'MOOD'}: ${moodInfo[lang]}${battle.phase2Triggered ? '  ·  ★ PHASE II' : ''}`,
    w / 2,
    56
  );

  const barW = 240;
  const resRatio = Math.min(1, battle.resonance / enemy.maxResonance);
  const hpRatio = Math.max(0, battle.staticHp / enemy.maxStaticHp);

  drawMeter(
    ctx,
    w / 2 - barW - 22,
    68,
    barW,
    14,
    resRatio,
    SEPIA.gold,
    `${t(UI_TEXT.resonanceLabel, lang)} ${Math.round(resRatio * 100)}%`
  );
  drawMeter(
    ctx,
    w / 2 + 22,
    68,
    barW,
    14,
    hpRatio,
    '#a84432',
    `${t(UI_TEXT.staticLabel, lang)} ${battle.staticHp}/${enemy.maxStaticHp}`
  );
  ctx.restore();

  const shakeX = battle.enemyShake > 0 ? Math.sin(time * 55) * 8 * battle.enemyShake : 0;
  const calmed = battle.resonance >= enemy.maxResonance * 0.65 || battle.outcome === 'resonance';
  drawEnemyPortrait(ctx, enemy.spriteType, w / 2 + shakeX, 208, 1.32, time, calmed);

  // Hit & Resonance burst particles + floating popups
  ctx.save();
  for (const s of battle.sparks) {
    ctx.globalAlpha = Math.max(0, Math.min(1, s.life * 1.4));
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of battle.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.font = 'bold 24px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = SEPIA.ink;
    ctx.fillText(p.text, p.x + 2, p.y + 2);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.restore();

  // Combo flash banner
  if (battle.comboBanner) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = SEPIA.gold;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.fillText(t(battle.comboBanner.text, lang), w / 2, 314);
    ctx.restore();
  }

  const boxX = 52;
  const boxY = 328;
  const boxW = w - 104;
  const boxH = 198;

  drawEngravedBox(
    ctx,
    boxX,
    boxY,
    boxW,
    boxH,
    'rgba(24, 17, 12, 0.94)',
    battle.playerHurtFlash > 0 ? SEPIA.flame : '#c9b48c'
  );

  if (battle.phase === 'intro' || battle.phase === 'message' || battle.phase === 'victory') {
    const msgText = t(battle.message, lang);
    const useCompact = msgText.length > 155;
    drawWrappedText(
      ctx,
      msgText,
      boxX + 24,
      boxY + 36,
      boxW - 48,
      useCompact ? 21 : 24,
      useCompact ? '15.5px Georgia, serif' : '17.5px Georgia, serif',
      '#f3e8d2'
    );
    ctx.save();
    ctx.fillStyle = SEPIA.gold;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      lang === 'ru' ? '▼ КЛИК / ТАП / ПРОБЕЛ' : '▼ CLICK / TAP / SPACE',
      boxX + boxW - 22,
      boxY + boxH - 16
    );
    ctx.restore();
  } else if (battle.phase === 'menu') {
    const comboHint =
      battle.lastSong
        ? lang === 'ru'
          ? `Последняя песня: «${SONGS[battle.lastSong].title.ru}» — можно продолжить КОМБО!`
          : `Last song: “${SONGS[battle.lastSong].title.en}” — chain a COMBO!`
        : lang === 'ru'
          ? 'Спой песню для Резонанса, заглуши Перегрузом или прислушайся (+Дыхание).'
          : 'Sing a song for Resonance, strike with Fuzz, or Listen (+Breath).';

    drawWrappedText(ctx, comboHint, boxX + 26, boxY + 38, boxW - 52, 23, '16px Georgia, serif', '#d4c4a6');

    const options = [
      UI_TEXT.battleMenu.sing,
      UI_TEXT.battleMenu.fuzz,
      UI_TEXT.battleMenu.item,
      UI_TEXT.battleMenu.listen,
    ];
    const btnW = 182;
    const gap = 16;
    const startX = w / 2 - (btnW * 4 + gap * 3) / 2;
    const btnY = boxY + 104;

    options.forEach((opt, idx) => {
      const selected = idx === battle.menuIndex;
      const bx = startX + idx * (btnW + gap);
      ctx.save();
      ctx.fillStyle = selected ? '#4d3824' : '#261b12';
      ctx.strokeStyle = selected ? SEPIA.gold : '#78634a';
      ctx.lineWidth = selected ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.roundRect(bx, btnY, btnW, 50, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = selected ? '#fff5df' : '#d2c2a4';
      ctx.font = 'bold 16px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText(t(opt, lang), bx + btnW / 2, btnY + 31);
      ctx.restore();
    });
  } else if (battle.phase === 'song_select') {
    ctx.save();
    ctx.fillStyle = SEPIA.gold;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(
      lang === 'ru'
        ? 'ВЫБЕРИ ПЕСНЮ (клик или ↑↓ · ПРОБЕЛ):'
        : 'CHOOSE A SONG (click/tap or ↑↓ · SPACE):',
      boxX + 22,
      boxY + 26
    );
    // Clickable Back button
    ctx.fillStyle = '#3b241c';
    ctx.strokeStyle = SEPIA.gold;
    ctx.fillRect(boxX + boxW - 102, boxY + 10, 84, 24);
    ctx.strokeRect(boxX + boxW - 102, boxY + 10, 84, 24);
    ctx.fillStyle = '#fff5dc';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'ru' ? '← НАЗАД' : '← BACK', boxX + boxW - 60, boxY + 26);
    ctx.textAlign = 'left';

    state.songs.forEach((songId, idx) => {
      const s = SONGS[songId];
      const lvl = state.songLevels[songId] ?? 1;
      const canAfford = state.player.breath >= s.breathCost;
      const isComboReady = Boolean(s.comboFrom && battle.lastSong === s.comboFrom);
      const selected = idx === battle.subIndex;
      const y = boxY + 54 + idx * 27;
      ctx.fillStyle = !canAfford
        ? '#6b5748'
        : isComboReady
          ? '#ffd875'
          : selected
            ? '#fff3d4'
            : '#b7a689';
      ctx.font = selected ? 'bold 14px Georgia, serif' : '13.5px Georgia, serif';
      const costStr = s.breathCost === 0 ? '+4≈' : `-${s.breathCost}≈`;
      const comboMark = isComboReady ? ' ★COMBO!' : '';
      const lvlLabel = lang === 'ru' ? `Ур.${lvl}` : `Lv.${lvl}`;
      ctx.fillText(
        `${selected ? '▶ ' : '   '}♪ ${t(s.title, lang)} [${lvlLabel}] (${costStr})${comboMark}`,
        boxX + 20,
        y,
        455
      );
    });

    const curSong = SONGS[state.songs[battle.subIndex]];
    drawWrappedText(
      ctx,
      t(curSong.description, lang),
      boxX + 486,
      boxY + 56,
      boxW - 506,
      20,
      'italic 13.5px Georgia, serif',
      '#dfd1b4'
    );
    ctx.restore();
  } else if (battle.phase === 'item_select') {
    ctx.save();
    ctx.fillStyle = SEPIA.gold;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(
      lang === 'ru'
        ? 'КАРМАНЫ ЗИМНЕГО ПАЛЬТО (клик или ↑↓):'
        : 'WINTER COAT POCKETS (click/tap or ↑↓):',
      boxX + 22,
      boxY + 26
    );
    ctx.fillStyle = '#3b241c';
    ctx.strokeStyle = SEPIA.gold;
    ctx.fillRect(boxX + boxW - 102, boxY + 10, 84, 24);
    ctx.strokeRect(boxX + boxW - 102, boxY + 10, 84, 24);
    ctx.fillStyle = '#fff5dc';
    ctx.textAlign = 'center';
    ctx.fillText(lang === 'ru' ? '← НАЗАД' : '← BACK', boxX + boxW - 60, boxY + 26);
    ctx.textAlign = 'left';

    ITEM_ORDER.forEach((itemId, idx) => {
      const item = ITEMS[itemId];
      const qty = state.items[itemId];
      const selected = idx === battle.subIndex;
      const y = boxY + 58 + idx * 31;
      ctx.fillStyle = qty <= 0 ? '#6e5e4b' : selected ? '#fff3d4' : '#c5b496';
      ctx.font = selected ? 'bold 15px Georgia, serif' : '14px Georgia, serif';
      ctx.fillText(`${selected ? '▶ ' : '   '}${t(item.name, lang)} (×${qty})`, boxX + 22, y);
    });

    const curItem = ITEMS[ITEM_ORDER[battle.subIndex]];
    drawWrappedText(
      ctx,
      t(curItem.description, lang),
      boxX + 410,
      boxY + 62,
      boxW - 434,
      22,
      'italic 14px Georgia, serif',
      '#dfd1b4'
    );
    ctx.restore();
  } else if (battle.phase === 'minigame' && battle.activeSong) {
    renderSongMiniGame(ctx, boxX, boxY, boxW, boxH, battle, lang);
  } else if (battle.phase === 'enemy_dodge') {
    renderDodgeBox(ctx, w, boxY, boxH, battle, lang);
  }

  // Player Status Footer (Heart + Breath + Shield)
  ctx.save();
  const footY = h - 34;
  ctx.fillStyle = '#efe2c6';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(`♥ ${state.player.hp}/${stats.maxHp}`, 58, footY);

  const hpBarW = 150;
  const hpR = Math.max(0, Math.min(1, state.player.hp / stats.maxHp));
  ctx.fillStyle = '#38271c';
  ctx.fillRect(148, footY - 12, hpBarW, 13);
  ctx.fillStyle = '#c44b37';
  ctx.fillRect(148, footY - 12, hpBarW * hpR, 13);
  ctx.strokeStyle = '#c9b48c';
  ctx.strokeRect(148, footY - 12, hpBarW, 13);

  // Breath bar
  ctx.fillStyle = '#c9e2de';
  ctx.fillText(`≈ ${state.player.breath}/${stats.maxBreath}`, 322, footY);
  const brBarW = 140;
  const brR = Math.max(0, Math.min(1, state.player.breath / stats.maxBreath));
  ctx.fillStyle = '#202d2c';
  ctx.fillRect(410, footY - 12, brBarW, 13);
  ctx.fillStyle = '#6da19b';
  ctx.fillRect(410, footY - 12, brBarW * brR, 13);
  ctx.strokeStyle = '#c9b48c';
  ctx.strokeRect(410, footY - 12, brBarW, 13);

  if (state.player.shield > 0) {
    ctx.fillStyle = SEPIA.gold;
    ctx.fillText(
      lang === 'ru' ? `✦ Щит: ${state.player.shield}` : `✦ Shield: ${state.player.shield}`,
      575,
      footY
    );
  }
  ctx.restore();

  drawPostcardFrame(ctx, w, h, time);
}

function renderSongMiniGame(
  ctx: CanvasRenderingContext2D,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  battle: BattleSystem,
  lang: 'ru' | 'en'
): void {
  const song = SONGS[battle.activeSong!];
  const cx = boxX + boxW / 2;
  const cy = boxY + boxH / 2 + 12;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = SEPIA.gold;
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(
    `♪ ${t(song.title, lang)} — ${t(UI_TEXT.miniGameHints[song.miniGame], lang)}`,
    cx,
    boxY + 28,
    boxW - 36
  );

  if (song.miniGame === 'rhythm') {
    const left = boxX + 90;
    const right = boxX + boxW - 90;
    const targetX = left + (right - left) * 0.5;
    ctx.strokeStyle = 'rgba(201, 180, 140, 0.45)';
    ctx.lineWidth = 2;
    for (let s = -16; s <= 16; s += 8) {
      ctx.beginPath();
      ctx.moveTo(left, cy + s);
      ctx.lineTo(right, cy + s);
      ctx.stroke();
    }

    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(targetX, cy, 24, 0, Math.PI * 2);
    ctx.stroke();

    for (const n of battle.rhythmNotes) {
      if (n.hit) continue;
      const nx = left + (right - left) * n.pos;
      if (nx < left - 20 || nx > right + 20) continue;
      ctx.fillStyle = n.missed ? '#6d5748' : song.color;
      ctx.strokeStyle = SEPIA.ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, cy, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = SEPIA.ink;
      ctx.font = 'bold 16px Georgia';
      ctx.fillText('♪', nx, cy + 5);
    }
  } else if (song.miniGame === 'radio') {
    const left = boxX + 120;
    const dialW = boxW - 240;

    ctx.fillStyle = '#332518';
    ctx.strokeStyle = '#c9b48c';
    ctx.lineWidth = 2;
    ctx.fillRect(left, cy - 26, dialW, 52);
    ctx.strokeRect(left, cy - 26, dialW, 52);

    const targetX = left + dialW * battle.radioTarget;
    const dist = Math.abs(battle.radioNeedle - battle.radioTarget);
    const signalAlpha = battle.knownFreq ? 0.55 : Math.max(0.15, 0.7 - dist * 1.4);
    ctx.fillStyle = `rgba(201, 155, 66, ${signalAlpha})`;
    ctx.fillRect(targetX - 24, cy - 24, 48, 48);

    ctx.strokeStyle = 'rgba(241, 230, 204, 0.45)';
    for (let i = 0; i <= 20; i++) {
      const tx = left + (dialW * i) / 20;
      ctx.beginPath();
      ctx.moveTo(tx, cy - 26);
      ctx.lineTo(tx, cy - (i % 5 === 0 ? 10 : 18));
      ctx.stroke();
    }

    const needleX = left + dialW * battle.radioNeedle;
    ctx.strokeStyle = dist < 0.08 ? '#f6f0e2' : SEPIA.flame;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(needleX, cy - 32);
    ctx.lineTo(needleX, cy + 32);
    ctx.stroke();

    // Clickable LOCK SIGNAL button below radio dial
    ctx.fillStyle = '#4a3622';
    ctx.strokeStyle = SEPIA.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx - 105, cy + 38, 210, 28, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText(
      `${lang === 'ru' ? '◎ ЗАФИКСИРОВАТЬ' : '◎ LOCK SIGNAL'} (${battle.radioTimer.toFixed(1)}s)`,
      cx,
      cy + 56
    );
  } else {
    ctx.strokeStyle = SEPIA.rose;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 48, 0, Math.PI * 2);
    ctx.stroke();

    const curR = Math.max(4, battle.chordPhase * 50);
    ctx.strokeStyle = Math.abs(battle.chordPhase - 0.95) < 0.14 ? SEPIA.gold : song.color;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, curR, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function renderDodgeBox(
  ctx: CanvasRenderingContext2D,
  w: number,
  boxY: number,
  boxH: number,
  battle: BattleSystem,
  lang: 'ru' | 'en'
): void {
  const cx = w / 2;
  const cy = boxY + boxH / 2 + 10;
  const arenaW = 230;
  const arenaH = 132;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6d7b9';
  ctx.font = 'bold 13.5px Georgia, serif';
  ctx.fillText(t(UI_TEXT.miniGameHints.dodge, lang), cx, boxY + 24, 820);

  ctx.fillStyle = '#140e09';
  ctx.strokeStyle = '#c9b48c';
  ctx.lineWidth = 2;
  ctx.fillRect(cx - arenaW / 2, cy - arenaH / 2, arenaW, arenaH);
  ctx.strokeRect(cx - arenaW / 2, cy - arenaH / 2, arenaW, arenaH);

  ctx.fillStyle =
    battle.dodgeInvuln > 0 && Math.floor(battle.dodgeTimer * 18) % 2 === 0 ? '#ffffff' : SEPIA.gold;
  ctx.beginPath();
  ctx.arc(cx + battle.dodgeX, cy + battle.dodgeY, 7, 0, Math.PI * 2);
  ctx.fill();

  for (const b of battle.bullets) {
    ctx.fillStyle =
      b.kind === 'flame'
        ? SEPIA.flame
        : b.kind === 'wave'
          ? '#7da19c'
          : b.kind === 'shard'
            ? SEPIA.rose
            : '#d48b3c';
    ctx.beginPath();
    ctx.arc(cx + b.x, cy + b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawMeter(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  ratio: number,
  color: string,
  label: string
): void {
  ctx.fillStyle = '#2d2117';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * ratio, h);
  ctx.strokeStyle = '#c9b48c';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, w, h);

  ctx.fillStyle = '#f3e8d2';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + h + 14);
}

function drawWrappedText(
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
