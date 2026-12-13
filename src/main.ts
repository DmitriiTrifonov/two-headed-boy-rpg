import { EndingType, GameState } from './types';
import { t, UI_TEXT } from './i18n';
import { synth } from './audio/synth';
import { ZONES } from './data/zones';
import { SEPIA, drawEngravedBox, drawPostcardFrame } from './render/palette';
import { drawEnemyPortrait, drawTwoHeadedBoy } from './render/sprites';
import { renderWorld } from './render/worldRenderer';
import { renderBattle } from './render/battleRenderer';
import { RpgMenuSystem } from './render/menuRenderer';
import { DialogueSystem } from './systems/dialogue';
import { WorldSystem } from './systems/world';
import { BattleSystem } from './systems/battle';

const SAVE_KEY = 'two_headed_boy_rpg_save_v2';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const W = 960;
const H = 600;
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * dpr;
canvas.height = H * dpr;
ctx.scale(dpr, dpr);

const btnLang = document.getElementById('btn-lang') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
const btnSongs = document.getElementById('btn-songs') as HTMLButtonElement;
const controlsHint = document.getElementById('controls-hint') as HTMLSpanElement;

function createInitialState(lang: 'ru' | 'en' = 'ru'): GameState {
  const startZone = ZONES.carrot_garden;
  return {
    mode: 'title',
    lang,
    zoneId: 'carrot_garden',
    player: {
      x: startZone.spawnX,
      y: startZone.spawnY,
      vx: 0,
      vy: 0,
      facing: 'down',
      walkTime: 0,
      level: 1,
      xp: 0,
      nextXp: 35,
      hp: 40,
      maxHp: 40,
      breath: 20,
      maxBreath: 20,
      empathy: 4,
      fuzz: 4,
      shield: 0,
      tapeLoops: 0,
    },
    equipment: {
      instrument: 'worn_acoustic',
      coat: 'sunday_shoes',
      relic: 'jar_shard',
    },
    ownedEquipment: ['worn_acoustic', 'sunday_shoes', 'jar_shard'],
    songs: ['carrot_flower'],
    songLevels: {
      carrot_flower: 1,
      signal_dark: 1,
      fools_march: 1,
      white_roses: 1,
      wings_spine: 1,
    },
    items: {
      tomatoes_wires: 2,
      winter_coat: 1,
      white_rose_item: 1,
      tape_reel: 1,
    },
    journal: [],
    flags: {},
    resolvedEnemies: {},
    menuOpen: false,
    menuTab: 0,
    muted: false,
    toast: null,
    fieldWave: null,
    transitionAlpha: 0,
    endingType: null,
  };
}

let state: GameState = createInitialState('ru');
const keys = new Set<string>();
const dialogue = new DialogueSystem();
const world = new WorldSystem();
const battle = new BattleSystem();
const menu = new RpgMenuSystem();

function hasSave(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

function saveGame(): void {
  try {
    const snapshot = {
      zoneId: state.zoneId,
      lang: state.lang,
      player: state.player,
      equipment: state.equipment,
      ownedEquipment: state.ownedEquipment,
      songs: state.songs,
      songLevels: state.songLevels,
      items: state.items,
      journal: state.journal,
      flags: state.flags,
      resolvedEnemies: state.resolvedEnemies,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
  } catch {
    // ignore storage errors on restricted file:// origins
  }
}

function loadGame(): boolean {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    const fresh = createInitialState(data.lang ?? state.lang);
    state = {
      ...fresh,
      ...data,
      mode: 'world',
      menuOpen: false,
      muted: state.muted,
      toast: null,
      fieldWave: null,
      transitionAlpha: 0.8,
      endingType: null,
    };
    synth.unlock();
    synth.startAmbient(state.zoneId);
    updateHudButtons();
    showToast('Сохранение загружено!', 'Saved journey loaded!');
    return true;
  } catch {
    return false;
  }
}

function showToast(ru: string, en: string): void {
  state.toast = { text: { ru, en }, timer: 3.4 };
}

function updateHudButtons(): void {
  btnLang.textContent = state.lang === 'ru' ? 'ЯЗЫК: RU' : 'LANG: EN';
  btnMute.textContent = state.muted ? '♪ OFF' : '♪ ON';
  btnSongs.textContent = state.lang === 'ru' ? '♫ МЕНЮ [I]' : '♫ MENU [I]';
  controlsHint.textContent = t(UI_TEXT.controlsHint, state.lang);
}

function toggleLang(): void {
  state.lang = state.lang === 'ru' ? 'en' : 'ru';
  synth.playUiBlip(420);
  updateHudButtons();
}

function toggleMute(): void {
  state.muted = !state.muted;
  synth.setMuted(state.muted);
  updateHudButtons();
}

function toggleMenu(): void {
  if (state.mode !== 'world' || dialogue.isActive()) return;
  state.menuOpen = !state.menuOpen;
  menu.cursor = 0;
  synth.playUiBlip(state.menuOpen ? 480 : 300);
}

function startNewGame(): void {
  const lang = state.lang;
  const muted = state.muted;
  state = createInitialState(lang);
  state.muted = muted;
  synth.unlock();
  state.mode = 'world';
  state.transitionAlpha = 0.85;
  synth.startAmbient(state.zoneId);
  synth.playSongMotif('carrot_flower');

  dialogue.start([
    {
      speaker: { ru: 'Двухголовый мальчик', en: 'Two-Headed Boy' },
      portrait: 'boy',
      text: {
        ru: 'Солнце село, и стекло банки стало темнее ночи. Но сквозь темноту доносится сигнал — голос Анны из 1945 года.',
        en: 'The sun has passed, and the glass jar is blacker than black. Yet a signal sounds in the dark — Anna’s voice from 1945.',
      },
    },
    {
      speaker: { ru: 'Двухголовый мальчик', en: 'Two-Headed Boy' },
      portrait: 'boy',
      text: {
        ru: 'Кликай/тапай по земле чтобы идти, нажимай на объекты, кнопки ♪1–5 внизу для песен в мире и ♫ МЕНЮ сверху для снаряжения и Дневника.',
        en: 'Click/tap anywhere to walk, tap objects to interact, tap ♪1–5 below for field songs, and ♫ MENU above for Gear & Journal.',
      },
    },
  ]);
}

function triggerEnding(): void {
  const resCount = Object.values(state.resolvedEnemies).filter((v) => v === 'resonance').length;
  let ending: EndingType;
  if (state.flags['ending_true']) {
    ending = 'true_time_machine';
  } else if (state.flags['ending_bittersweet_choice']) {
    ending = 'bittersweet';
  } else if (resCount >= 3) {
    ending = 'harmony';
  } else {
    ending = 'ashes';
  }
  state.endingType = ending;
  state.mode = 'ending';
  synth.startAmbient('farewell_room');
  synth.playSongMotif(ending === 'true_time_machine' ? 'wings_spine' : 'white_roses');
}

btnLang.addEventListener('click', toggleLang);
btnMute.addEventListener('click', toggleMute);
btnSongs.addEventListener('click', toggleMenu);

function getCanvasCoords(e: PointerEvent): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - rect.left) / rect.width) * W,
    y: ((e.clientY - rect.top) / rect.height) * H,
  };
}

let pointerDown = false;

canvas.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  canvas.setPointerCapture(e.pointerId);
  pointerDown = true;
  const { x, y } = getCanvasCoords(e);

  if (state.mode === 'title') {
    if (hasSave() && y >= 352 && y <= 386) {
      loadGame();
    } else {
      startNewGame();
    }
    return;
  }

  if (state.mode === 'ending') {
    const lang = state.lang;
    const muted = state.muted;
    state = createInitialState(lang);
    state.muted = muted;
    synth.stopAmbient();
    updateHudButtons();
    return;
  }

  if (state.mode === 'battle') {
    battle.handlePointerDown(x, y, W, state);
    return;
  }

  if (state.mode === 'world') {
    if (dialogue.isActive()) {
      dialogue.handlePointer(x, y, W, H, state.lang);
      return;
    }
    if (state.menuOpen) {
      menu.handlePointer(x, y, W, H, state, showToast, saveGame);
      return;
    }
    world.handlePointerDown(x, y, state, dialogue, worldCallbacks);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointerDown) return;
  const { x, y } = getCanvasCoords(e);
  if (state.mode === 'world') {
    world.handlePointerDrag(x, y, state, dialogue);
  } else if (state.mode === 'battle') {
    battle.handlePointerMove(x, y, W);
  }
});

canvas.addEventListener('pointerup', () => {
  pointerDown = false;
  battle.handlePointerUp();
});

canvas.addEventListener('pointercancel', () => {
  pointerDown = false;
  battle.handlePointerUp();
});

const worldCallbacks = {
  startBattle: (enemyId: Parameters<typeof battle.start>[0], onAfter: (o: 'resonance' | 'fuzz') => void) => {
    battle.start(enemyId, state, onAfter);
  },
  triggerEnding,
  showToast,
  saveGame,
};

function handleKeyAction(code: string): void {
  if (code === 'KeyL') {
    toggleLang();
    return;
  }
  if (code === 'KeyM') {
    toggleMute();
    return;
  }

  if (state.mode === 'title') {
    if (code === 'KeyC' && hasSave()) {
      loadGame();
      return;
    }
    if (code === 'Enter' || code === 'Space' || code === 'KeyE') {
      startNewGame();
    }
    return;
  }

  if (state.mode === 'ending') {
    if (code === 'KeyR' || code === 'Space' || code === 'Enter') {
      const lang = state.lang;
      const muted = state.muted;
      state = createInitialState(lang);
      state.muted = muted;
      synth.stopAmbient();
      updateHudButtons();
    }
    return;
  }

  if (state.mode === 'battle') {
    battle.handleKey(code, state);
    return;
  }

  if (state.mode === 'world') {
    if (dialogue.isActive()) {
      dialogue.handleKey(code, state.lang);
      return;
    }

    if (state.menuOpen) {
      menu.handleKey(code, state, showToast, saveGame);
      return;
    }

    if (code === 'KeyI' || code === 'Tab') {
      toggleMenu();
      return;
    }

    // Play Field Songs directly in the world with keys 1-5!
    if (code.startsWith('Digit')) {
      const idx = Number(code.replace('Digit', '')) - 1;
      if (idx >= 0 && idx < state.songs.length) {
        world.playFieldSong(state.songs[idx], state, dialogue, worldCallbacks);
        return;
      }
    }

    if (code === 'Space' || code === 'Enter' || code === 'KeyE') {
      world.interact(state, dialogue, worldCallbacks);
    }
  }
}

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);
  handleKeyAction(e.code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

// Wire up Game Boy on-screen portrait controls
let gbSongCycle = 0;
document.querySelectorAll<HTMLButtonElement>('#gb-controls .gb-btn').forEach((btn) => {
  const keyCode = btn.dataset.key;
  if (!keyCode) return;

  const press = (e: PointerEvent) => {
    e.preventDefault();
    btn.classList.add('pressed');
    synth.unlock();
    if (keyCode === 'Digit1' && state.mode === 'world' && !dialogue.isActive() && !state.menuOpen) {
      const songIdx = gbSongCycle % state.songs.length;
      gbSongCycle++;
      world.playFieldSong(state.songs[songIdx], state, dialogue, worldCallbacks);
      return;
    }
    keys.add(keyCode);
    handleKeyAction(keyCode);
  };

  const release = (e: PointerEvent) => {
    e.preventDefault();
    btn.classList.remove('pressed');
    keys.delete(keyCode);
  };

  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

function renderTitle(time: number): void {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, H);
  skyGrad.addColorStop(0, '#cbb792');
  skyGrad.addColorStop(0.56, '#e7dab9');
  skyGrad.addColorStop(0.57, '#647972');
  skyGrad.addColorStop(1, '#31403b');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, W, H);

  // Rotating vintage lithograph sunburst rays behind the sun
  ctx.save();
  ctx.translate(W / 2, 185);
  ctx.rotate(time * 0.045);
  for (let r = 0; r < 16; r++) {
    ctx.rotate((Math.PI * 2) / 16);
    ctx.fillStyle = r % 2 === 0 ? 'rgba(248, 240, 214, 0.14)' : 'rgba(207, 160, 69, 0.05)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-22, -460);
    ctx.lineTo(22, -460);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  ctx.fillStyle = 'rgba(248, 242, 224, 0.8)';
  ctx.beginPath();
  ctx.arc(W / 2, 185, 82 + Math.sin(time * 1.5) * 4, 0, Math.PI * 2);
  ctx.fill();

  // Painterly drifting horizon clouds
  ctx.fillStyle = 'rgba(246, 238, 218, 0.45)';
  for (let c = 0; c < 4; c++) {
    const cx = ((c * 290 + time * 11) % (W + 220)) - 110;
    const cy = 245 + (c % 2) * 32;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 92, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 38, cy + 8, 55, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Shimmering sun reflection on the sea
  for (let s = 0; s < 6; s++) {
    const ry = 355 + s * 36;
    const rw = 120 - s * 14 + Math.sin(time * 2.5 + s) * 10;
    ctx.fillStyle = `rgba(248, 236, 198, ${0.22 - s * 0.025})`;
    ctx.fillRect(W / 2 - rw / 2, ry, rw, 5);
  }

  const planeX = ((time * 55) % (W + 180)) - 90;
  const planeY = 122 + Math.sin(time * 2.2) * 10;
  ctx.save();
  ctx.translate(planeX, planeY);
  ctx.fillStyle = '#3b2b1d';
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-6, -16, 10, 32);
  ctx.restore();

  ctx.strokeStyle = 'rgba(241, 230, 204, 0.35)';
  ctx.lineWidth = 1.5;
  for (let y = 365; y < H; y += 34) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const wy = y + Math.sin(x * 0.025 + time * 1.6 + y) * 4;
      if (x === 0) ctx.moveTo(x, wy);
      else ctx.lineTo(x, wy);
    }
    ctx.stroke();
  }

  drawEnemyPortrait(ctx, 'drum_woman', W * 0.2, 415, 1.15, time, true);
  drawTwoHeadedBoy(ctx, W * 0.8, 428, time * 0.6, 'left', 2.2);

  // Classic 1908 Postcard top header typography
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(33, 23, 16, 0.62)';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('✦   P O S T   C A R D   ·   C A R T E   P O S T A L E   ·   1 9 0 8   ✦', W / 2, 44);
  ctx.strokeStyle = 'rgba(33, 23, 16, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, 54);
  ctx.lineTo(W / 2 + 220, 54);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawEngravedBox(ctx, W / 2 - 320, 182, 640, 204, 'rgba(26, 18, 12, 0.91)', SEPIA.gold);

  ctx.textAlign = 'center';
  ctx.fillStyle = SEPIA.paperLight;
  ctx.font = 'bold 40px Georgia, serif';
  ctx.fillText(t(UI_TEXT.titleMain, state.lang), W / 2, 238);

  ctx.fillStyle = SEPIA.gold;
  ctx.font = '16px Georgia, serif';
  ctx.fillText(t(UI_TEXT.titleSub, state.lang), W / 2, 270);

  ctx.fillStyle = '#cfc0a2';
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(t(UI_TEXT.titleQuote, state.lang), W / 2, 304);

  const blink = 0.55 + Math.sin(time * 4) * 0.45;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#fff5dc';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText(t(UI_TEXT.pressStart, state.lang), W / 2, 342);
  ctx.globalAlpha = 1;

  if (hasSave()) {
    ctx.fillStyle = SEPIA.gold;
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText(
      state.lang === 'ru'
        ? '▶ Тапни сюда или нажми [C] — Продолжить сохранение'
        : '▶ Tap here or press [C] — Continue Saved Journey',
      W / 2,
      370
    );
  }
  ctx.restore();

  drawPostcardFrame(ctx, W, H, time);
}

function renderEnding(time: number): void {
  const end = state.endingType ?? 'harmony';
  const lang = state.lang;
  const isBright = end === 'true_time_machine' || end === 'harmony';

  const grad = ctx.createLinearGradient(0, 0, 0, H);
  if (end === 'true_time_machine') {
    grad.addColorStop(0, '#f4ebd4');
    grad.addColorStop(1, '#b8965d');
  } else if (end === 'harmony') {
    grad.addColorStop(0, '#e9dcc0');
    grad.addColorStop(1, '#9f8762');
  } else {
    grad.addColorStop(0, '#362a21');
    grad.addColorStop(1, '#19120c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  const ax = W / 2 + Math.sin(time * 0.7) * 155;
  const ay = 92 + Math.cos(time * 1.1) * 10;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.fillStyle = isBright ? SEPIA.ink : SEPIA.paper;
  ctx.beginPath();
  ctx.ellipse(0, 0, 28, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-7, -18, 12, 36);
  ctx.restore();

  // Illustrated cloud bank at bottom with Two-Headed Boy silhouette
  ctx.save();
  ctx.fillStyle = isBright ? 'rgba(250, 244, 228, 0.65)' : 'rgba(62, 48, 36, 0.55)';
  for (let c = 0; c < 6; c++) {
    ctx.beginPath();
    ctx.ellipse(120 + c * 155, H - 24 + Math.sin(time + c) * 4, 110, 42, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawTwoHeadedBoy(ctx, 130, H - 64, time * 0.3, 'right', 1.5);
  ctx.restore();

  const resCount = Object.values(state.resolvedEnemies).filter((v) => v === 'resonance').length;
  const totalCount = Object.keys(state.resolvedEnemies).length;

  const titles: Record<EndingType, { ru: string; en: string }> = {
    true_time_machine: {
      ru: 'ИСТИННЫЙ ФИНАЛ: «МАШИНА ВРЕМЕНИ ЭМПАТИИ»',
      en: 'TRUE ENDING: “THE TIME MACHINE OF EMPATHY”',
    },
    harmony: {
      ru: 'ФИНАЛ II: «СТРАННО ВООБЩЕ СУЩЕСТВОВАТЬ»',
      en: 'ENDING II: “HOW STRANGE IT IS TO BE ANYTHING AT ALL”',
    },
    bittersweet: {
      ru: 'ФИНАЛ III: «СИГНАЛ В ТЕМНОТЕ»',
      en: 'ENDING III: “SIGNAL IN THE DARK”',
    },
    ashes: {
      ru: 'ФИНАЛ IV: «ПЕПЕЛ НАД МОРЕМ»',
      en: 'ENDING IV: “ASHES OVER THE SEA”',
    },
  };

  const bodies: Record<EndingType, { ru: string[]; en: string[] }> = {
    true_time_machine: {
      ru: [
        'Ты собрал почти все страницы памяти и услышал каждое существо от сада до грозовых облаков.',
        'Над морем в унисон звучат акустика, духовые, волынка и поющая пила — прошлое больше не одиноко.',
        'Гитара мягко ложится на пол. Анна улыбается в белых розах: «Мы встретились на облаке».',
      ],
      en: [
        'You gathered nearly every page of memory and listened to every soul from garden to storm clouds.',
        'Acoustic strings, brass, pipes, and singing saw ring in unison — the past is no longer alone.',
        'The guitar rests gently on the floor. Anna smiles in white roses: “We met upon a cloud.”',
      ],
    },
    harmony: {
      ru: [
        'Ты услышал голоса тех, кого мир хотел забыть.',
        'Акустическая гитара тихо опускается на пол, и ты выходишь из комнаты.',
        'В небе над морем кружит бумажный аэроплан — и в глазах расцветают белые розы.',
      ],
      en: [
        'You listened to the voices the world wished to forget.',
        'The acoustic guitar is gently set down on the floor as you step out of the room.',
        'Above the sea a paper aeroplane circles — and white roses bloom in every eye.',
      ],
    },
    bittersweet: {
      ru: [
        'Ты не готов отпустить — и остаёшься рядом с радио из блоков и грузиков.',
        'Ночь за ночью игла в твоём сердце ловит обрывки 1929 и 1945 годов.',
        'Может быть, однажды эта машина времени действительно сработает...',
      ],
      en: [
        'Unwilling to let go, you stay beside the radio of pulleys and weights.',
        'Night after night, the needle in your heart catches fragments of 1929 and 1945.',
        'Perhaps one day this time machine really will carry someone home...',
      ],
    },
    ashes: {
      ru: [
        'Твой перегруз прорвал бурю, но тишина после него оказалась горькой.',
        'Время нельзя сломать силой — его можно лишь пережить и запомнить.',
        'Ты ставишь гитару на пол. Где-то далеко в темноте всё ещё ловит сигнал радио.',
      ],
      en: [
        'Your distortion tore through the storm, leaving a bittersweet silence behind.',
        'Time cannot be shattered by force — only endured and remembered.',
        'You set the guitar down. Somewhere in the dark, a radio still catches a signal.',
      ],
    },
  };

  ctx.save();
  ctx.fillStyle = 'rgba(24, 17, 12, 0.9)';
  ctx.strokeStyle = SEPIA.gold;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(96, 165, W - 192, 336, 6);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = SEPIA.gold;
  ctx.font = 'bold 23px Georgia, serif';
  ctx.fillText(titles[end][lang], W / 2, 218, W - 230);

  ctx.fillStyle = '#f2e7cf';
  ctx.font = '15.5px Georgia, serif';
  bodies[end][lang].forEach((line, i) => {
    ctx.fillText(line, W / 2, 270 + i * 32, W - 236);
  });

  ctx.fillStyle = SEPIA.gold;
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText(
    lang === 'ru'
      ? `Уровень: ${state.player.level}  ·  Песен: ${state.songs.length}/5  ·  Резонанс: ${resCount}/${totalCount}  ·  Дневник: ${state.journal.length}/8`
      : `Level: ${state.player.level}  ·  Songs: ${state.songs.length}/5  ·  Resonance: ${resCount}/${totalCount}  ·  Journal: ${state.journal.length}/8`,
    W / 2,
    404,
    W - 230
  );

  ctx.fillStyle = '#d8c8a9';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(t(UI_TEXT.endingRestart, lang), W / 2, 464, W - 230);
  ctx.restore();

  drawPostcardFrame(ctx, W, H, time);
}

let lastTime = performance.now();

function loop(now: number): void {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const time = now / 1000;

  if (state.toast) {
    state.toast.timer -= dt;
    if (state.toast.timer <= 0) state.toast = null;
  }

  if (state.mode === 'title') {
    renderTitle(time);
  } else if (state.mode === 'world') {
    world.update(dt, state, keys, dialogue, worldCallbacks);
    dialogue.update(dt, state.lang);
    const zone = world.getCurrentZone(state);
    const nearest = !dialogue.isActive() && !state.menuOpen ? world.findNearestTarget(state) : null;
    const promptTarget = nearest
      ? {
          x: nearest.x,
          y: nearest.y,
          label: nearest.type === 'object' ? nearest.obj.label : nearest.portal.label,
        }
      : null;

    renderWorld(ctx, W, H, state, zone, promptTarget, time, dt, world.moveTarget);
    if (dialogue.isActive()) {
      dialogue.render(ctx, W, H, state.lang, time);
    }
    if (state.menuOpen) {
      menu.render(ctx, W, H, state);
    }
  } else if (state.mode === 'battle') {
    battle.update(dt, state, keys);
    renderBattle(ctx, W, H, state, battle, time);
  } else if (state.mode === 'ending') {
    renderEnding(time);
  }

  requestAnimationFrame(loop);
}

updateHudButtons();

// Optional hash preview for capturing showcase screenshots (#shot=shore|battle|circus|hotel)
const shotHash = window.location.hash;
if (shotHash === '#shot=shore') {
  state.mode = 'world';
  state.zoneId = 'postcard_sea';
  state.player.x = 340;
  state.player.y = 290;
  state.songs = ['carrot_flower', 'signal_dark', 'fools_march'];
} else if (shotHash === '#shot=circus') {
  state.mode = 'world';
  state.zoneId = 'circus_1945';
  state.player.x = 415;
  state.player.y = 325;
  state.songs = ['carrot_flower', 'signal_dark', 'fools_march', 'white_roses'];
} else if (shotHash === '#shot=battle') {
  state.songs = ['carrot_flower', 'signal_dark', 'fools_march', 'white_roses'];
  battle.start('burning_piano', state, () => {});
  battle.phase = 'menu';
  battle.resonance = 68;
} else if (shotHash === '#shot=hotel') {
  state.mode = 'world';
  state.zoneId = 'secret_hotel';
  state.player.x = 480;
  state.player.y = 330;
  state.songs = ['carrot_flower', 'signal_dark', 'fools_march'];
}

requestAnimationFrame(loop);
