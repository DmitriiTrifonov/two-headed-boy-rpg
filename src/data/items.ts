import { ItemDef, ItemId } from '../types';

export const ITEMS: Record<ItemId, ItemDef> = {
  tomatoes_wires: {
    id: 'tomatoes_wires',
    name: {
      ru: 'Помидоры и провода',
      en: 'Tomatoes & Radio Wires',
    },
    description: {
      ru: '+22 Сердца и +6 Дыхания. «She will feed you tomatoes and radio wires...»',
      en: '+22 Heart and +6 Breath. “She will feed you tomatoes and radio wires...”',
    },
    healHp: 22,
    healBreath: 6,
  },
  winter_coat: {
    id: 'winter_coat',
    name: {
      ru: 'Зимнее пальто',
      en: 'Winter Coat',
    },
    description: {
      ru: 'Укрывает от 2 следующих атак (-50% урона) и восстанавливает +8 Дыхания.',
      en: 'Shields against the next 2 attacks (-50% damage) and restores +8 Breath.',
    },
    shieldTurns: 2,
    healBreath: 8,
  },
  white_rose_item: {
    id: 'white_rose_item',
    name: {
      ru: 'Белая роза',
      en: 'White Rose',
    },
    description: {
      ru: '+32 Резонанса и +10 Сердца. Память сильнее мух.',
      en: '+32 Resonance and +10 Heart. Memory outlives the flies.',
    },
    healHp: 10,
    resonanceBoost: 32,
  },
  tape_reel: {
    id: 'tape_reel',
    name: {
      ru: 'Тёплая кассета',
      en: 'Warm Tape Reel',
    },
    description: {
      ru: 'Полностью восстанавливает Дыхание (+20) и дарит +12 Резонанса.',
      en: 'Restores +20 Breath and grants +12 Resonance.',
    },
    healBreath: 20,
    resonanceBoost: 12,
  },
};

export const ITEM_ORDER: ItemId[] = [
  'tomatoes_wires',
  'winter_coat',
  'white_rose_item',
  'tape_reel',
];
