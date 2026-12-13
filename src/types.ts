export type Lang = 'ru' | 'en';

export interface LocalizedText {
  ru: string;
  en: string;
}

export type SongId =
  | 'carrot_flower'
  | 'signal_dark'
  | 'fools_march'
  | 'white_roses'
  | 'wings_spine';

export type ItemId = 'tomatoes_wires' | 'winter_coat' | 'white_rose_item' | 'tape_reel';

export type EquipSlot = 'instrument' | 'coat' | 'relic';

export type EquipId =
  | 'worn_acoustic'
  | 'fools_horn'
  | 'singing_saw_blade'
  | 'fuzz_bass'
  | 'uilleann_pipes'
  | 'sunday_shoes'
  | 'warm_winter_coat'
  | 'cloud_cloak'
  | 'comet_cloak'
  | 'jar_shard'
  | 'pressed_white_rose'
  | 'photo_1929'
  | 'secret_song_box'
  | 'hotel_key_1908';

export type MoodId = 'calm' | 'nostalgic' | 'anxious' | 'ecstatic';

export type ZoneId =
  | 'carrot_garden'
  | 'postcard_sea'
  | 'circus_1945'
  | 'thunder_clouds'
  | 'farewell_room'
  | 'secret_attic'
  | 'secret_bridge'
  | 'secret_spain_star'
  | 'secret_hotel';

export type EnemyId =
  | 'rattlesnake'
  | 'flying_machine'
  | 'drum_woman'
  | 'burning_piano'
  | 'shadow_1945'
  | 'communist_daughter';

export type PortraitId =
  | 'boy'
  | 'radio'
  | 'rattlesnake'
  | 'flying_machine'
  | 'drum_woman'
  | 'brass'
  | 'burning_piano'
  | 'goldaline'
  | 'shadow_1945'
  | 'anna'
  | 'journal'
  | 'communist_daughter'
  | 'spanish_boy';

export type MiniGameType = 'rhythm' | 'radio' | 'chord';

export interface SongDef {
  id: SongId;
  title: LocalizedText;
  trackRef: string;
  instrument: LocalizedText;
  description: LocalizedText;
  fieldHint: LocalizedText;
  miniGame: MiniGameType;
  breathCost: number;
  resonancePower: number;
  healPower: number;
  shieldPower: number;
  fuzzPower: number;
  inflictsMood?: MoodId;
  comboFrom?: SongId;
  comboName?: LocalizedText;
  notes: number[];
  color: string;
}

export interface ItemDef {
  id: ItemId;
  name: LocalizedText;
  description: LocalizedText;
  healHp?: number;
  healBreath?: number;
  resonanceBoost?: number;
  shieldTurns?: number;
}

export interface EquipDef {
  id: EquipId;
  slot: EquipSlot;
  name: LocalizedText;
  description: LocalizedText;
  bonusHp?: number;
  bonusBreath?: number;
  bonusEmpathy?: number;
  bonusFuzz?: number;
  startResonance?: number;
  dodgeSpeedMult?: number;
}

export interface JournalEntryDef {
  id: string;
  trackRef: string;
  title: LocalizedText;
  body: LocalizedText;
}

export interface QuestDef {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  doneFlag: string;
}

export interface EnemyDef {
  id: EnemyId;
  name: LocalizedText;
  subtitle: LocalizedText;
  trackRef: string;
  maxStaticHp: number;
  maxResonance: number;
  attackPower: number;
  xpReward: number;
  initialMood: MoodId;
  preferredSong: SongId;
  targetFreq: number;
  introLine: LocalizedText;
  checkLine: LocalizedText;
  phase2Line?: LocalizedText;
  resonanceLines: LocalizedText[];
  fuzzLines: LocalizedText[];
  sparedLine: LocalizedText;
  silencedLine: LocalizedText;
  attackPattern: 'sparks' | 'waves' | 'flies' | 'flames' | 'time';
  spriteType: EnemyId;
  isBoss?: boolean;
}

export interface WorldObject {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  solid?: boolean;
  sprite:
    | 'glass_jar'
    | 'carrot_tower'
    | 'radio_bench'
    | 'rattlesnake'
    | 'flying_machine'
    | 'drum_woman'
    | 'aeroplane_wreck'
    | 'falling_car'
    | 'circus_wheel'
    | 'empty_bed'
    | 'burning_piano'
    | 'song_box'
    | 'winter_coat_rack'
    | 'newspaper'
    | 'goldaline'
    | 'shadow_1945'
    | 'anna_ghost'
    | 'acoustic_guitar'
    | 'portal'
    | 'rose_bush'
    | 'brass_player'
    | 'secret_shrine'
    | 'mirror_self'
    | 'communist_daughter'
    | 'spanish_boy'
    | 'dark_brother'
    | 'pier_boat'
    | 'hotel_clerk'
    | 'gramophone';
  label?: LocalizedText;
  interact?: string;
  hiddenIfFlag?: string;
  showIfFlag?: string;
  floating?: boolean;
  secretSong?: SongId; // playing this song nearby reveals/triggers a secret!
}

export interface PortalDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  targetZone: ZoneId;
  targetX: number;
  targetY: number;
  requireFlag?: string;
  showIfFlag?: string;
  hidden?: boolean; // walk-out-of-bounds secret exit with no explicit sign
  lockedText?: LocalizedText;
  label: LocalizedText;
}

export interface ZoneDef {
  id: ZoneId;
  title: LocalizedText;
  subtitle: LocalizedText;
  trackRef: string;
  palette: {
    bg: string;
    ground: string;
    groundAccent: string;
    border: string;
    accent: string;
    ambient: 'dust' | 'sea' | 'ash' | 'clouds' | 'warm';
  };
  spawnX: number;
  spawnY: number;
  bounds: { x: number; y: number; w: number; h: number };
  objects: WorldObject[];
  portals: PortalDef[];
}

export interface DialogueChoice {
  label: LocalizedText;
  onSelect: () => void;
}

export interface DialogueLine {
  speaker?: LocalizedText;
  text: LocalizedText;
  portrait?: PortraitId;
  choices?: DialogueChoice[];
}

export type EndingType = 'true_time_machine' | 'harmony' | 'bittersweet' | 'ashes';

export interface GameState {
  mode: 'title' | 'world' | 'battle' | 'ending';
  lang: Lang;
  zoneId: ZoneId;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 'down' | 'up' | 'left' | 'right';
    walkTime: number;
    level: number;
    xp: number;
    nextXp: number;
    hp: number;
    maxHp: number;
    breath: number;
    maxBreath: number;
    empathy: number;
    fuzz: number;
    shield: number;
    tapeLoops: number;
  };
  equipment: {
    instrument: EquipId;
    coat: EquipId;
    relic: EquipId;
  };
  ownedEquipment: EquipId[];
  songs: SongId[];
  songLevels: Record<SongId, number>;
  items: Record<ItemId, number>;
  journal: string[];
  flags: Record<string, boolean>;
  resolvedEnemies: Record<string, 'resonance' | 'fuzz'>;
  menuOpen: boolean;
  menuTab: 0 | 1 | 2 | 3; // 0: Songs, 1: Hero & Gear, 2: Journal, 3: Quests
  muted: boolean;
  toast: { text: LocalizedText; timer: number } | null;
  fieldWave: { x: number; y: number; r: number; maxR: number; color: string } | null;
  transitionAlpha: number;
  endingType: EndingType | null;
}
