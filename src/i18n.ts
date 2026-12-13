import { Lang, LocalizedText } from './types';

export function t(text: LocalizedText, lang: Lang): string {
  return text[lang];
}

export const UI_TEXT = {
  titleMain: {
    ru: 'ДВУХГОЛОВЫЙ МАЛЬЧИК',
    en: 'TWO-HEADED BOY',
  },
  titleSub: {
    ru: 'Музыкальная RPG по альбому «In the Aeroplane Over the Sea»',
    en: 'A Song-Bound RPG inspired by "In the Aeroplane Over the Sea"',
  },
  titleQuote: {
    ru: '«Can’t believe how strange it is to be anything at all...»',
    en: '“Can’t believe how strange it is to be anything at all...”',
  },
  pressStart: {
    ru: 'Кликни / Тапни или нажми ПРОБЕЛ, чтобы выбраться из банки',
    en: 'Click / Tap or press SPACE to step out of the glass jar',
  },
  controlsHint: {
    ru: 'Клик/Тап или WASD: Ходить · Клик по объекту / E: Действие · ♪1–5: Песни · [I]: Меню · [L]: RU/EN',
    en: 'Click/Tap or WASD: Move · Tap object / E: Interact · ♪1–5: Field Songs · [I]: Menu · [L]: RU/EN',
  },
  songBoxTitle: {
    ru: 'КОРОБКА С СЕКРЕТНЫМИ ПЕСНЯМИ',
    en: 'BOX OF SECRET SONGS',
  },
  songBoxSub: {
    ru: 'Нажми [1-5] чтобы послушать мотив · [I / ESC] закрыть',
    en: 'Press [1-5] to play motif · [I / ESC] to close',
  },
  itemsTitle: {
    ru: 'КАРМАНЫ ЗИМНЕГО ПАЛЬТО',
    en: 'WINTER COAT POCKETS',
  },
  hpLabel: { ru: 'СЕРДЦЕ', en: 'HEART' },
  resonanceLabel: { ru: 'РЕЗОНАНС', en: 'RESONANCE' },
  staticLabel: { ru: 'ШУМ', en: 'STATIC' },
  battleMenu: {
    sing: { ru: '♪ ПЕТЬ', en: '♪ SING' },
    fuzz: { ru: '⚡ ПЕРЕГРУЗ', en: '⚡ FUZZ' },
    item: { ru: '✦ ВЕЩИ', en: '✦ ITEM' },
    listen: { ru: '◎ СЛУШАТЬ', en: '◎ LISTEN' },
  },
  miniGameHints: {
    rhythm: {
      ru: 'Кликни / Тапни (или ПРОБЕЛ), когда нота попадёт в золотое кольцо!',
      en: 'Click / Tap (or SPACE) when the note hits the golden ring!',
    },
    radio: {
      ru: 'Потяни иглу по шкале (или ◄ ►), затем нажми ЗАФИКСИРОВАТЬ / ПРОБЕЛ!',
      en: 'Drag the needle on the dial (or ◄ ►), then tap LOCK SIGNAL / SPACE!',
    },
    chord: {
      ru: 'Кликни / Тапни (или ПРОБЕЛ) в момент вспышки света!',
      en: 'Click / Tap (or SPACE) as the light blooms!',
    },
    dodge: {
      ru: 'Веди пальцем / мышью (или WASD): уводи иглу сердца от помех!',
      en: 'Drag with finger / mouse (or WASD): steer the heart-needle away from static!',
    },
  },
  interactPrompt: {
    ru: '[Тап / E]',
    en: '[Tap / E]',
  },
  endingRestart: {
    ru: 'Кликни / Тапни или нажми R, чтобы начать путешествие заново',
    en: 'Click / Tap or press R to begin the journey anew',
  },
} as const;
