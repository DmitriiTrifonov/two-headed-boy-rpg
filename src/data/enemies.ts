import { EnemyDef, EnemyId } from '../types';

export const ENEMIES: Record<EnemyId, EnemyDef> = {
  rattlesnake: {
    id: 'rattlesnake',
    name: {
      ru: 'Святая Гремучая Змея',
      en: 'Holy Rattlesnake',
    },
    subtitle: {
      ru: 'Упала к ногам у башни из морковных цветов',
      en: 'Fell all around your feet by the carrot flower tower',
    },
    trackRef: 'King of Carrot Flowers, Pt. 1',
    maxStaticHp: 60,
    maxResonance: 80,
    attackPower: 6,
    xpReward: 28,
    initialMood: 'anxious',
    preferredSong: 'carrot_flower',
    targetFreq: 0.35,
    introLine: {
      ru: 'Змея обвивает башню из белых цветов. Она шипит от Тревоги в такт ссорам за стеной.',
      en: 'A rattlesnake coils around the tower of white flowers, hissing with Anxiety to the shouting indoors.',
    },
    checkLine: {
      ru: 'Её чешуя дрожит от страха. «Морковный цветок» навеет Ностальгию (+30% Резонанса) и даст Щит!',
      en: 'Its scales tremble with fear. “Carrot Flower” evokes Nostalgia (+30% Resonance) and grants a Shield!',
    },
    resonanceLines: [
      {
        ru: 'Змея замирает, слушая тёплый перебор струн. Над её головой распускается цветок.',
        en: 'The snake stills at the warm strum of strings. A white flower blooms above its head.',
      },
      {
        ru: 'Шипение стихает — теперь оно похоже на колыбельную из тайной комнаты.',
        en: 'Its hiss softens until it sounds like a lullaby from the secret room.',
      },
    ],
    fuzzLines: [
      {
        ru: 'Перегруженный шум бьёт по стенам комнаты! Змея в испуге сворачивается в клубок.',
        en: 'Overdriven static slams the room! The snake recoils into a trembling coil.',
      },
    ],
    sparedLine: {
      ru: 'Святая Гремучая Змея мирно сворачивается у корней башни и пропускает тебя к морю.',
      en: 'The Holy Rattlesnake curls peacefully at the tower’s roots and lets you pass.',
    },
    silencedLine: {
      ru: 'Шум заглушил змею. В саду стало неестественно тихо.',
      en: 'The distortion silenced the snake. The garden grows unnaturally quiet.',
    },
    attackPattern: 'sparks',
    spriteType: 'rattlesnake',
  },

  flying_machine: {
    id: 'flying_machine',
    name: {
      ru: 'Синтетическая Летающая Машина',
      en: 'Synthetic Flying Machine',
    },
    subtitle: {
      ru: 'Поёт голосом мёртвого пса сквозь волны',
      en: 'The marriage of a dead dog singing and a flying machine',
    },
    trackRef: 'King of Carrot Flowers, Pts. 2–3',
    maxStaticHp: 85,
    maxResonance: 105,
    attackPower: 8,
    xpReward: 40,
    initialMood: 'anxious',
    preferredSong: 'signal_dark',
    targetFreq: 0.68,
    introLine: {
      ru: 'Механизм из латуни и крыльев рвётся сквозь прибой, выкрикивая обрывки радиоволн!',
      en: 'A contraption of brass and wings tears through the undertow, shouting fragments of radio waves!',
    },
    checkLine: {
      ru: 'Попробуй комбо: «Морковный цветок» → «Сигнал в темноте» для взрыва Резонанса!',
      en: 'Try the combo: “Carrot Flower” → “Signal in the Dark” for a huge Resonance surge!',
    },
    resonanceLines: [
      {
        ru: 'Игла твоего радио находит нужную волну — скрежет превращается в чистый аккорд!',
        en: 'Your radio needle finds its wave — the screeching turns into a clear chord!',
      },
      {
        ru: 'Машина снижается и тихо гудит, словно старый проигрыватель.',
        en: 'The machine descends and hums softly like an old phonograph.',
      },
    ],
    fuzzLines: [
      {
        ru: 'Ты заглушаешь её ревущим фуззом! Шестерёнки искрят и разлетаются.',
        en: 'You drown it out with roaring fuzz! Brass gears spark and scatter.',
      },
    ],
    sparedLine: {
      ru: 'Летающая машина склоняет крылья и открывает тебе тропу к Побережью Открытки.',
      en: 'The flying machine bows its wings and opens the path to the Postcard Sea.',
    },
    silencedLine: {
      ru: 'Машина рухнула в траву, замолкнув навсегда. Путь к морю свободен.',
      en: 'The machine crashes into the grass, silent forever. The path to the sea is clear.',
    },
    attackPattern: 'waves',
    spriteType: 'flying_machine',
  },

  drum_woman: {
    id: 'drum_woman',
    name: {
      ru: 'Женщина с Барабаном',
      en: 'Woman with a Drum Head',
    },
    subtitle: {
      ru: 'Сошедшая с выцветшей открытки 1908 года',
      en: 'Stepped straight out of a faded 1908 postcard',
    },
    trackRef: 'In the Aeroplane Over the Sea',
    maxStaticHp: 110,
    maxResonance: 130,
    attackPower: 9,
    xpReward: 55,
    initialMood: 'calm',
    preferredSong: 'signal_dark',
    targetFreq: 0.52,
    introLine: {
      ru: 'Она поднимает руку, приветствуя тебя с берега. Вместо лица — натянутая кожа бубна, дрожащая от ветра.',
      en: 'She raises her hand in greeting from the shore. Where her face should be, a drumhead trembles in the sea breeze.',
    },
    checkLine: {
      ru: 'Хранительница ритма памяти. Комбо «Морковный цветок» → «Сигнал в темноте» пробудит её отклик.',
      en: 'Keeper of memory’s rhythm. The combo “Carrot Flower” → “Signal in the Dark” will awaken her pulse.',
    },
    phase2Line: {
      ru: '★ ФАЗА 2: Бубен гремит громче прибоя! «Если мы умрём однажды, наш пепел полетит с аэроплана над морем...»',
      en: '★ PHASE 2: The drumhead thunders over the surf! “One day we will die, and our ashes will fly from the aeroplane over the sea...”',
    },
    resonanceLines: [
      {
        ru: 'Колокольчики на её бубне звенят в унисон с твоей иглой в сердце!',
        en: 'The jingles on her tambourine ring in unison with the needle in your heart!',
      },
      {
        ru: '«Как странно вообще существовать...» — шепчет море в такт её шагам.',
        en: '“How strange it is to be anything at all...” the sea whispers in time with her steps.',
      },
    ],
    fuzzLines: [
      {
        ru: 'Кожа барабана болезненно гудит от перегруза. Открытка вокруг темнеет.',
        en: 'The drum skin groans under the distortion. The postcard shore darkens.',
      },
    ],
    sparedLine: {
      ru: 'Женщина с Барабаном кивает и дарит тебе Крыло Аэроплана и ноты «Марша Шута».',
      en: 'The Drum Woman nods and gifts you the Aeroplane Wing and the sheet music for “Fool’s March”.',
    },
    silencedLine: {
      ru: 'Бубен умолк. Ты забираешь Крыло Аэроплана и партитуру «Марша Шута» с холодного песка.',
      en: 'The drum falls silent. You claim the Aeroplane Wing and “Fool’s March” from the cold sand.',
    },
    attackPattern: 'waves',
    spriteType: 'drum_woman',
    isBoss: true,
  },

  burning_piano: {
    id: 'burning_piano',
    name: {
      ru: 'Горящее Пианино из Испании',
      en: 'Burning Piano from Spain',
    },
    subtitle: {
      ru: 'На пустых кольцах вокруг солнца, 1945',
      en: 'On empty rings around the sun, 1945',
    },
    trackRef: 'Holland, 1945',
    maxStaticHp: 135,
    maxResonance: 160,
    attackPower: 11,
    xpReward: 75,
    initialMood: 'anxious',
    preferredSong: 'fools_march',
    targetFreq: 0.78,
    introLine: {
      ru: 'Клавиши сами бьют в неистовом фолк-панк ритме, а из деки вырываются языки пламени и искры!',
      en: 'The keys hammer themselves in a frantic rhythm as flames and sparks erupt from the soundboard!',
    },
    checkLine: {
      ru: 'Оно охвачено Тревогой 1945 года. Усмири пламя комбо «Сигнал в темноте» → «Марш Шута»!',
      en: 'Consumed by the Anxiety of 1945. Tame the fire with “Signal in the Dark” → “Fool’s March”!',
    },
    phase2Line: {
      ru: '★ ФАЗА 2: Пламя взметается до циркового колеса! «Земля выглядит лучше со звезды, прямо над тем местом, где ты сейчас!»',
      en: '★ PHASE 2: Flames roar up to the circus wheel! “The Earth looks better from a star that’s right above from where you are!”',
    },
    resonanceLines: [
      {
        ru: 'Духовые подхватывают мелодию пианино! Из пепла прорастают белые розы.',
        en: 'The brass horns catch the piano’s melody! White roses sprout from the ash.',
      },
      {
        ru: 'Пламя становится тёплым золотым светом. Маленький мальчик в Испании улыбается.',
        en: 'The flames soften into golden light. A little boy in Spain smiles.',
      },
    ],
    fuzzLines: [
      {
        ru: 'Перегруз рвёт струны пианино! Вокруг разлетаются угли и чёрный дым.',
        en: 'Fuzz snaps the piano strings! Embers and black smoke burst across the fairground.',
      },
    ],
    sparedLine: {
      ru: 'Пианино утихает, укрытое белыми розами. Ты получаешь песню «Белые розы» и Поющую пилу Костера!',
      en: 'The piano rests in white roses. You receive “White Roses” and Koster’s Singing Saw!',
    },
    silencedLine: {
      ru: 'Обугленные клавиши молчат. Среди пепла ты находишь «Белые розы» и Поющую пилу Костера.',
      en: 'The charred keys fall silent. In the ash you find “White Roses” and Koster’s Singing Saw.',
    },
    attackPattern: 'flames',
    spriteType: 'burning_piano',
    isBoss: true,
  },

  shadow_1945: {
    id: 'shadow_1945',
    name: {
      ru: 'Тень 1945 года',
      en: 'The Shadow of 1945',
    },
    subtitle: {
      ru: 'Холод забвения, который нельзя победить силой',
      en: 'The cold of forgetting that force alone cannot undo',
    },
    trackRef: 'Oh Comely / Ghost',
    maxStaticHp: 175,
    maxResonance: 210,
    attackPower: 13,
    xpReward: 100,
    initialMood: 'anxious',
    preferredSong: 'wings_spine',
    targetFreq: 0.22,
    introLine: {
      ru: 'Стрелки часов крутятся вспять. «Ты правда думал, что машина времени сможет спасти её?» — гремит Тень.',
      en: 'Clock hands spin backward. “Did you truly think a time machine could save her?” the Shadow thunders.',
    },
    checkLine: {
      ru: 'Время нельзя сломать — его можно наполнить памятью. Используй великое комбо: «Белые розы» → «Крылья в позвоночнике»!',
      en: 'Time cannot be broken — only filled with memory. Sing the grand combo: “White Roses” → “Wings in the Spine”!',
    },
    phase2Line: {
      ru: '★ ФАЗА 2: Циферблат раскалывается светом! «Вспомнит ли она меня пятьдесят лет спустя?!»',
      en: '★ PHASE 2: The clockface fractures with light! “Will she remember me fifty years later?!”',
    },
    resonanceLines: [
      {
        ru: 'Волынка и поющая пила разрывают тучи. В глазах Тени расцветают белые розы.',
        en: 'Pipes and singing saw part the storm clouds. White roses bloom in the Shadow’s eyes.',
      },
      {
        ru: '«Она будет жить вечно... пока ты помнишь её голос.»',
        en: '“She will live forever... as long as you remember her voice.”',
      },
    ],
    fuzzLines: [
      {
        ru: 'Твой яростный перегруз раскалывает циферблат! Но осколки времени режут воздух.',
        en: 'Your furious fuzz shatters the clockface! Shards of time tear through the clouds.',
      },
    ],
    sparedLine: {
      ru: 'Тень 1945 года растворяется в утреннем свете. Впереди открывается дверь в Тихую Комнату.',
      en: 'The Shadow of 1945 dissolves into morning light. Ahead opens the door to the Quiet Room.',
    },
    silencedLine: {
      ru: 'Тень рассыпалась пеплом по ветру. Аэроплан выносит тебя к Тихой Комнате.',
      en: 'The Shadow scatters as ash on the wind. The aeroplane carries you to the Quiet Room.',
    },
    attackPattern: 'time',
    spriteType: 'shadow_1945',
    isBoss: true,
  },

  communist_daughter: {
    id: 'communist_daughter',
    name: {
      ru: 'Эхо Скрученного Моста',
      en: 'Echo of the Twisted Bridge',
    },
    subtitle: {
      ru: 'Стоит на воде с водорослями, где рушатся мосты',
      en: 'Standing on the sea-weed water where bridges burst and twist',
    },
    trackRef: 'Communist Daughter / Untitled',
    maxStaticHp: 120,
    maxResonance: 140,
    attackPower: 10,
    xpReward: 70,
    initialMood: 'nostalgic',
    preferredSong: 'signal_dark',
    targetFreq: 0.44,
    introLine: {
      ru: 'Под зелёными волнами силуэт на скрученном мосту шепчет: «Докажи мне, что я всё ещё существую...»',
      en: 'Beneath emerald waves, a silhouette on a twisted bridge whispers: “Prove to me that I still exist...”',
    },
    checkLine: {
      ru: 'Её тянет в транс одиночества. Настройся на её волну через «Сигнал в темноте» или «Марш Шута»!',
      en: 'She is drifting in a lonely trance. Tune into her wave with “Signal in the Dark” or “Fool’s March”!',
    },
    phase2Line: {
      ru: '★ ФАЗА 2: Волынка «Untitled» закручивает воду в ритуальный вихрь!',
      en: '★ PHASE 2: The pipes of “Untitled” spin the seaweed water into a ritual whirlpool!',
    },
    resonanceLines: [
      {
        ru: 'Твоя мелодия согревает холодную воду. Скрученный мост выпрямляется.',
        en: 'Your melody warms the cold water. The twisted bridge straightens beneath her feet.',
      },
      {
        ru: '«Я чувствую тепло... значит, я всё ещё здесь.»',
        en: '“I feel something warm and moving... so I must still exist.”',
      },
    ],
    fuzzLines: [
      {
        ru: 'Шум раскалывает арки моста! Вода темнеет от ила и водорослей.',
        en: 'Distortion cracks the bridge arches! The water darkens with silt and seaweed.',
      },
    ],
    sparedLine: {
      ru: 'Эхо Моста улыбается и дарит тебе легендарную Ирландскую волынку (Uilleann Pipes) и 2 Кассетные петли!',
      en: 'The Bridge Echo smiles and gifts you the legendary Uilleann Pipes and 2 Tape Loops!',
    },
    silencedLine: {
      ru: 'Мост затих. На мокром камне осталась лежать Ирландская волынка и 2 Кассетные петли.',
      en: 'The bridge grows silent. Upon the wet stone lie the Uilleann Pipes and 2 Tape Loops.',
    },
    attackPattern: 'waves',
    spriteType: 'communist_daughter',
    isBoss: true,
  },
};
