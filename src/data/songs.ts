import { SongDef, SongId } from '../types';

export const SONGS: Record<SongId, SongDef> = {
  carrot_flower: {
    id: 'carrot_flower',
    title: {
      ru: 'Морковный цветок',
      en: 'Carrot Flower',
    },
    trackRef: 'The King of Carrot Flowers',
    instrument: {
      ru: 'Акустическая гитара',
      en: 'Lo-Fi Acoustic Guitar',
    },
    description: {
      ru: '0 Дых. Восстанавливает +4 Дыхания, укрывает щитом и навевает Ностальгию (+30% к Резонансу).',
      en: '0 Breath. Restores +4 Breath, grants a Shield, and evokes Nostalgia (+30% Resonance).',
    },
    fieldHint: {
      ru: 'Пробуждает скрытые воспоминания детства в саду.',
      en: 'Awakens hidden childhood memories in the garden.',
    },
    miniGame: 'rhythm',
    breathCost: 0,
    resonancePower: 26,
    healPower: 5,
    shieldPower: 1,
    fuzzPower: 18,
    inflictsMood: 'nostalgic',
    notes: [196.0, 246.94, 293.66, 392.0, 329.63, 293.66],
    color: '#d48b3c',
  },
  signal_dark: {
    id: 'signal_dark',
    title: {
      ru: 'Сигнал в темноте',
      en: 'Signal in the Dark',
    },
    trackRef: 'Two-Headed Boy',
    instrument: {
      ru: 'Аккордеон и Радио',
      en: 'Accordion & Radio',
    },
    description: {
      ru: '4 Дых. Точная настройка радиочастоты. КОМБО после «Морковного цветка»: Ночной Эфир (+45% Резонанса)!',
      en: '4 Breath. Tunes into enemy frequency. COMBO after “Carrot Flower”: Midnight Broadcast (+45% Resonance)!',
    },
    fieldHint: {
      ru: 'Проявляет скрытые радиосигналы прошлого на Побережье.',
      en: 'Reveals hidden radio signals from the past on the Shore.',
    },
    miniGame: 'radio',
    breathCost: 4,
    resonancePower: 38,
    healPower: 0,
    shieldPower: 0,
    fuzzPower: 22,
    comboFrom: 'carrot_flower',
    comboName: { ru: '★ КОМБО: НОЧНОЙ ЭФИР!', en: '★ COMBO: MIDNIGHT BROADCAST!' },
    notes: [220.0, 261.63, 329.63, 293.66, 261.63, 220.0],
    color: '#7da19c',
  },
  fools_march: {
    id: 'fools_march',
    title: {
      ru: 'Марш Шута',
      en: 'Fool’s March',
    },
    trackRef: 'The Fool',
    instrument: {
      ru: 'Духовой оркестр',
      en: 'Brass Band Horns',
    },
    description: {
      ru: '6 Дых. Сбивает Тревогу врага, даёт Щит. КОМБО после «Сигнала в темноте»: Балканский Вальс!',
      en: '6 Breath. Calms enemy Anxiety and grants Shield. COMBO after “Signal in the Dark”: Brass Waltz!',
    },
    fieldHint: {
      ru: 'Откликается эхом на Ярмарке 1945 года.',
      en: 'Echoes across the 1945 Fairground.',
    },
    miniGame: 'rhythm',
    breathCost: 6,
    resonancePower: 44,
    healPower: 0,
    shieldPower: 1,
    fuzzPower: 28,
    inflictsMood: 'calm',
    comboFrom: 'signal_dark',
    comboName: { ru: '★ КОМБО: БАЛКАНСКИЙ ВАЛЬС!', en: '★ COMBO: BRASS WALTZ!' },
    notes: [146.83, 174.61, 220.0, 207.65, 174.61, 146.83],
    color: '#c9a24b',
  },
  white_roses: {
    id: 'white_roses',
    title: {
      ru: 'Белые розы',
      en: 'White Roses',
    },
    trackRef: 'Holland, 1945',
    instrument: {
      ru: 'Поющая пила',
      en: 'Singing Saw',
    },
    description: {
      ru: '7 Дых. Сильно лечит Сердце и очищает память. КОМБО после «Марша Шута»: Сад из Пепла!',
      en: '7 Breath. Strongly heals Heart and clears ash. COMBO after “Fool’s March”: Garden from Ash!',
    },
    fieldHint: {
      ru: 'Рассеивает пепел и открывает память 1929 года в Облаках.',
      en: 'Clears ash and reveals 1929 memories in the Clouds.',
    },
    miniGame: 'chord',
    breathCost: 7,
    resonancePower: 46,
    healPower: 18,
    shieldPower: 0,
    fuzzPower: 24,
    inflictsMood: 'nostalgic',
    comboFrom: 'fools_march',
    comboName: { ru: '★ КОМБО: САД ИЗ ПЕПЛА!', en: '★ COMBO: GARDEN FROM ASH!' },
    notes: [329.63, 392.0, 440.0, 493.88, 440.0, 392.0],
    color: '#efe7d6',
  },
  wings_spine: {
    id: 'wings_spine',
    title: {
      ru: 'Крылья в позвоночнике',
      en: 'Wings in the Spine',
    },
    trackRef: 'Ghost / Oh Comely',
    instrument: {
      ru: 'Ирландская волынка и хор',
      en: 'Uilleann Pipes & Choir',
    },
    description: {
      ru: '9 Дых. Грандиозный финал. КОМБО после «Белых роз»: Расколотое Солнце (+55% Резонанса)!',
      en: '9 Breath. Grand finale. COMBO after “White Roses”: Split the Sun (+55% Resonance)!',
    },
    fieldHint: {
      ru: 'Звучит как молитва о бессмертии духа.',
      en: 'Rings out as a hymn to the undying spirit.',
    },
    miniGame: 'chord',
    breathCost: 9,
    resonancePower: 62,
    healPower: 12,
    shieldPower: 1,
    fuzzPower: 38,
    inflictsMood: 'ecstatic',
    comboFrom: 'white_roses',
    comboName: { ru: '★ КОМБО: РАСКОЛОТОЕ СОЛНЦЕ!', en: '★ COMBO: SPLIT THE SUN!' },
    notes: [261.63, 329.63, 392.0, 523.25, 493.88, 392.0],
    color: '#d96b43',
  },
};

export const SONG_ORDER: SongId[] = [
  'carrot_flower',
  'signal_dark',
  'fools_march',
  'white_roses',
  'wings_spine',
];
