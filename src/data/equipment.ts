import { EquipDef, EquipId, GameState } from '../types';

export const EQUIPMENT: Record<EquipId, EquipDef> = {
  // Instruments
  worn_acoustic: {
    id: 'worn_acoustic',
    slot: 'instrument',
    name: { ru: 'Потрёпанная акустика', en: 'Worn Acoustic Guitar' },
    description: {
      ru: 'Тёплая старая гитара с дребезжащей шестой струной. (+2 Эмпатия, +2 Перегруз)',
      en: 'Warm old guitar with a buzzing low E string. (+2 Empathy, +2 Fuzz)',
    },
    bonusEmpathy: 2,
    bonusFuzz: 2,
  },
  fools_horn: {
    id: 'fools_horn',
    slot: 'instrument',
    name: { ru: 'Медный рожок Шута', en: 'The Fool’s Brass Horn' },
    description: {
      ru: 'Поёт сквозь туман ярмарки. (+5 Эмпатия, +6 Дыхание)',
      en: 'Sings straight through the fairground fog. (+5 Empathy, +6 Breath)',
    },
    bonusEmpathy: 5,
    bonusBreath: 6,
  },
  singing_saw_blade: {
    id: 'singing_saw_blade',
    slot: 'instrument',
    name: { ru: 'Поющая пила Костера', en: 'Koster’s Singing Saw' },
    description: {
      ru: 'Призрачный дрожащий звук, пробивающий время. (+8 Эмпатия, +4 Дыхание)',
      en: 'Ghostly wavering wail that pierces time. (+8 Empathy, +4 Breath)',
    },
    bonusEmpathy: 8,
    bonusBreath: 4,
  },
  fuzz_bass: {
    id: 'fuzz_bass',
    slot: 'instrument',
    name: { ru: 'Перегруженный фузз-бас', en: 'Overdriven Fuzz Bass' },
    description: {
      ru: 'Компрессор на пределе, плёнка трещит. (+9 Перегруз, +8 Сердце)',
      en: 'Compressor pushed past the red, tape crackling. (+9 Fuzz, +8 Heart)',
    },
    bonusFuzz: 9,
    bonusHp: 8,
  },
  uilleann_pipes: {
    id: 'uilleann_pipes',
    slot: 'instrument',
    name: { ru: 'Ирландская волынка (Секрет)', en: 'Uilleann Pipes (Secret)' },
    description: {
      ru: 'Легендарный бурдон из «Untitled». (+10 Эмпатия, +10 Дыхание, +6 Перегруз)',
      en: 'Legendary drone from “Untitled”. (+10 Empathy, +10 Breath, +6 Fuzz)',
    },
    bonusEmpathy: 10,
    bonusBreath: 10,
    bonusFuzz: 6,
  },

  // Coats / Clothing
  sunday_shoes: {
    id: 'sunday_shoes',
    slot: 'coat',
    name: { ru: 'Воскресные туфли', en: 'Sunday Shoes' },
    description: {
      ru: 'Чтобы танцевать по комнате под аккордеон. (+10% скорость уклонения)',
      en: 'For dancing round the room to accordion keys. (+10% dodge speed)',
    },
    dodgeSpeedMult: 1.1,
  },
  warm_winter_coat: {
    id: 'warm_winter_coat',
    slot: 'coat',
    name: { ru: 'Тёплое зимнее пальто', en: 'Warm Winter Coat' },
    description: {
      ru: 'В его складках спят все секреты. (+14 Сердце, +2 Эмпатия)',
      en: 'All secrets sleep inside its wool folds. (+14 Heart, +2 Empathy)',
    },
    bonusHp: 14,
    bonusEmpathy: 2,
  },
  cloud_cloak: {
    id: 'cloud_cloak',
    slot: 'coat',
    name: { ru: 'Плащ из грозовых облаков', en: 'Thunder-Cloud Cloak' },
    description: {
      ru: 'Лёгкий, как утренняя газета на ветру. (+10 Дыхание, +25% скорость уклонения)',
      en: 'Light as a morning paper on the wind. (+10 Breath, +25% dodge speed)',
    },
    bonusBreath: 10,
    dodgeSpeedMult: 1.25,
  },
  comet_cloak: {
    id: 'comet_cloak',
    slot: 'coat',
    name: { ru: 'Плащ из Кометного Пламени (Секрет)', en: 'Comet-Flame Cloak (Secret)' },
    description: {
      ru: 'Дар со звезды над Испанией. (+18 Сердце, +8 Эмпатия, +8 Перегруз, +20% уклонение)',
      en: 'Gift from a star above Spain. (+18 Heart, +8 Empathy, +8 Fuzz, +20% dodge)',
    },
    bonusHp: 18,
    bonusEmpathy: 8,
    bonusFuzz: 8,
    dodgeSpeedMult: 1.2,
  },

  // Relics
  jar_shard: {
    id: 'jar_shard',
    slot: 'relic',
    name: { ru: 'Осколок стеклянной банки', en: 'Glass Jar Shard' },
    description: {
      ru: 'Напоминает, каково это — стучать в темноте. (+2 Эмпатия, +2 Перегруз)',
      en: 'Reminds you what it meant to tap in the dark. (+2 Empathy, +2 Fuzz)',
    },
    bonusEmpathy: 2,
    bonusFuzz: 2,
  },
  pressed_white_rose: {
    id: 'pressed_white_rose',
    slot: 'relic',
    name: { ru: 'Засушенная белая роза', en: 'Pressed White Rose' },
    description: {
      ru: 'Начинаешь каждый бой с +14 Резонанса. (+4 Эмпатия)',
      en: 'Begin every encounter with +14 Resonance. (+4 Empathy)',
    },
    bonusEmpathy: 4,
    startResonance: 14,
  },
  photo_1929: {
    id: 'photo_1929',
    slot: 'relic',
    name: { ru: 'Фотография 1929 года', en: '1929 Photograph' },
    description: {
      ru: 'Хрупкий снимок, переживший огонь. (+10 Сердце, +6 Эмпатия, +6 Перегруз, +12 стартового Резонанса)',
      en: 'A fragile snapshot that outlived fire. (+10 Heart, +6 Empathy, +6 Fuzz, +12 start Resonance)',
    },
    bonusHp: 10,
    bonusEmpathy: 6,
    bonusFuzz: 6,
    startResonance: 12,
  },
  secret_song_box: {
    id: 'secret_song_box',
    slot: 'relic',
    name: { ru: 'Коробка тайных песен (Секрет)', en: 'Box of Secret Songs (Secret)' },
    description: {
      ru: 'Звучит только ночью во сне. (+10 Дыхание, +5 Эмпатия, +18 стартового Резонанса)',
      en: 'Sounds only at night as you sleep. (+10 Breath, +5 Empathy, +18 start Resonance)',
    },
    bonusBreath: 10,
    bonusEmpathy: 5,
    startResonance: 18,
  },
  hotel_key_1908: {
    id: 'hotel_key_1908',
    slot: 'relic',
    name: { ru: 'Ключ от Номера 1908 (Секрет)', en: 'Room 1908 Key (Secret)' },
    description: {
      ru: 'Латунный ключ из Отеля Нейтрального Молока. (+14 Сердце, +6 Эмпатия, +6 Дыхание, +12% уклонение)',
      en: 'Brass key from the Neutral Milk Hotel. (+14 Heart, +6 Empathy, +6 Breath, +12% dodge)',
    },
    bonusHp: 14,
    bonusEmpathy: 6,
    bonusBreath: 6,
    dodgeSpeedMult: 1.12,
  },
};

export interface ComputedStats {
  maxHp: number;
  maxBreath: number;
  empathy: number;
  fuzz: number;
  startResonance: number;
  dodgeSpeedMult: number;
}

export function getEffectiveStats(state: GameState): ComputedStats {
  const inst = EQUIPMENT[state.equipment.instrument];
  const coat = EQUIPMENT[state.equipment.coat];
  const relic = EQUIPMENT[state.equipment.relic];
  const list = [inst, coat, relic];

  const baseHp = 40 + (state.player.level - 1) * 8;
  const baseBreath = 20 + (state.player.level - 1) * 4;
  const baseEmp = state.player.empathy;
  const baseFuzz = state.player.fuzz;

  let maxHp = baseHp;
  let maxBreath = baseBreath;
  let empathy = baseEmp;
  let fuzz = baseFuzz;
  let startResonance = 0;
  let dodgeSpeedMult = 1;

  for (const eq of list) {
    maxHp += eq.bonusHp ?? 0;
    maxBreath += eq.bonusBreath ?? 0;
    empathy += eq.bonusEmpathy ?? 0;
    fuzz += eq.bonusFuzz ?? 0;
    startResonance += eq.startResonance ?? 0;
    if (eq.dodgeSpeedMult) dodgeSpeedMult *= eq.dodgeSpeedMult;
  }

  return { maxHp, maxBreath, empathy, fuzz, startResonance, dodgeSpeedMult };
}
