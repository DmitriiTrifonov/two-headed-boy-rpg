import { JournalEntryDef, QuestDef } from '../types';

export const JOURNAL_ENTRIES: Record<string, JournalEntryDef> = {
  page_carrot: {
    id: 'page_carrot',
    trackRef: 'King of Carrot Flowers, Pt. 1',
    title: { ru: 'I. Башня среди деревьев', en: 'I. Tower Tumbling Through the Trees' },
    body: {
      ru: 'Когда за дверью летят вилки и мусор, дети строят башни из белых морковных цветов. В тайной комнате однажды днём рождается первая нежность, которой не страшен чужой гнев.',
      en: 'When forks and garbage fly behind closed doors, children build towers of white carrot flowers. In a secret room one afternoon, a quiet tenderness is born that no anger can erase.',
    },
  },
  page_radio: {
    id: 'page_radio',
    trackRef: 'Two-Headed Boy',
    title: { ru: 'II. Радио из блоков и грузиков', en: 'II. Radio of Pulleys & Weights' },
    body: {
      ru: 'Собранное в темноте из обрывков проводов и серебряных динамиков, это радио ловит не станции, а чужую тоску. Если настроить иглу в сердце точно, можно услышать голоса сквозь десятилетия.',
      en: 'Built in the dark from scrap wire and silver speakers, this radio tunes not to stations, but to longing. Align the needle in your heart and voices carry across decades.',
    },
  },
  page_postcard: {
    id: 'page_postcard',
    trackRef: 'In the Aeroplane Over the Sea',
    title: { ru: 'III. Открытка 1908 года', en: 'III. The 1908 Postcard' },
    body: {
      ru: 'Выцветшая европейская открытка с купальщиками на берегу. Кто-то вклеил вместо лица женщины натянутый бубен — и с тех пор она стала хранительницей ритма, соединяющего живых и ушедших.',
      en: 'A faded European resort postcard. Someone pasted a drumhead over the bather’s face — turning her into the keeper of the rhythm that binds the living and the lost.',
    },
  },
  page_seaweed: {
    id: 'page_seaweed',
    trackRef: 'Communist Daughter',
    title: { ru: 'IV. Машины из облаков', en: 'IV. Cars Careening from the Clouds' },
    body: {
      ru: 'Над водой с водорослями скручиваются мосты, а с неба падают автомобили. В мире сна всё непрочно — остаётся лишь держаться за что-то тёплое и живое, чтобы доказать самому себе: я всё ещё здесь.',
      en: 'Over sea-weed water, bridges twist and cars careen from the clouds. In a dream everything fractures — leaving only the urge to hold something warm and moving to prove you still exist.',
    },
  },
  page_holland: {
    id: 'page_holland',
    trackRef: 'Holland, 1945',
    title: { ru: 'V. Белые розы в глазах', en: 'V. White Roses in Their Eyes' },
    body: {
      ru: 'Весна 1945 года, всего за несколько недель до тишины. Вмятины на пустых простынях хранят форму ушедших тел. Но в другом сне она — маленький мальчик в Испании за горящим пианино на кольцах вокруг солнца.',
      en: 'Spring 1945, only weeks before the guns fell silent. Indentions in empty sheets remember bodies long gone. Yet in another dream she is a little boy in Spain playing pianos filled with flames.',
    },
  },
  page_ghost_ny: {
    id: 'page_ghost_ny',
    trackRef: 'Ghost (1929 / New York)',
    title: { ru: 'VI. Четырнадцать этажей и 1929 год', en: 'VI. Fourteen Stories & 1929' },
    body: {
      ru: 'Рождённая в 1929 году с крыльями между позвонками. И девушка в Нью-Йорке, шагнувшая с горящей крыши — когда её дух покинул тело, он расколол солнце. Она будет жить вечно.',
      en: 'Born in 1929 with wings between her spine. And a girl in New York falling fourteen stories from a burning roof — when her spirit left her body, it split the sun. She will live forever.',
    },
  },
  page_comely: {
    id: 'page_comely',
    trackRef: 'Oh Comely',
    title: { ru: 'VII. Сон о Машине Времени', en: 'VII. Dream of a Time Machine' },
    body: {
      ru: '«Вспомнит ли она меня пятьдесят лет спустя? Я мечтал спасти её в какой-нибудь машине времени.» Пусть прошлое нельзя переписать, эмпатия — единственная машина, способная дотянуться до 1945 года.',
      en: '“Will she remember me fifty years later? I wished I could save her in some sort of time machine.” Though history cannot be rewritten, radical empathy is the only machine that reaches 1945.',
    },
  },
  page_farewell: {
    id: 'page_farewell',
    trackRef: 'Two-Headed Boy, Pt. 2',
    title: { ru: 'VIII. Помидоры, провода и прощание', en: 'VIII. Tomatoes, Wires & Farewell' },
    body: {
      ru: 'Секретные песни, спрятанные в тесных коробках, звучат только ночью. Когда всё ломается, мы ждём своего чуда — а потом бережно ставим гитару на пол и выходим из комнаты.',
      en: 'Secret songs wrapped in boxes so tight, sounding only at night. When we break we wait for our miracle — then gently set the guitar down and walk out of the room.',
    },
  },
};

export const JOURNAL_ORDER = Object.keys(JOURNAL_ENTRIES);

export const QUESTS: QuestDef[] = [
  {
    id: 'q_aeroplane',
    title: { ru: 'Починить Аэроплан над морем', en: 'Mend the Aeroplane Over the Sea' },
    description: {
      ru: 'Добудь Крыло у Женщины с Барабаном (Побережье) и Сердце Машины Времени у Горящего Пианино (Ярмарка 1945).',
      en: 'Claim the Wing from the Drum Woman (Shore) and the Time Machine Core from the Burning Piano (1945 Fair).',
    },
    doneFlag: 'defeated_burning_piano',
  },
  {
    id: 'q_garden_secret',
    title: { ru: 'Тайна Морковной Башни', en: 'Secret of the Carrot Tower' },
    description: {
      ru: 'Сыграй песню «Морковный цветок» [1] рядом с Башней в Саду, чтобы пробудить спрятанную реликвию.',
      en: 'Play “Carrot Flower” [1] near the Tower in the Garden to awaken a hidden relic.',
    },
    doneFlag: 'secret_garden_done',
  },
  {
    id: 'q_sea_signal',
    title: { ru: 'Призрачный сигнал 1929 года', en: 'Ghostly Signal of 1929' },
    description: {
      ru: 'Сыграй «Сигнал в темноте» [2] у Машины из облаков на Побережье Открытки.',
      en: 'Play “Signal in the Dark” [2] near the Car from the Clouds on the Postcard Shore.',
    },
    doneFlag: 'secret_sea_done',
  },
  {
    id: 'q_brass_march',
    title: { ru: 'Потерянный такт Шута', en: 'The Fool’s Lost Cadence' },
    description: {
      ru: 'Сыграй «Марш Шута» [3] рядом с Трубачом на Ярмарке 1945 года, чтобы получить его Медный рожок.',
      en: 'Play “Fool’s March” [3] near the Trumpeter at the 1945 Fair to earn his Brass Horn.',
    },
    doneFlag: 'secret_circus_done',
  },
  {
    id: 'q_cloud_roses',
    title: { ru: 'Четырнадцать этажей памяти', en: 'Fourteen Stories of Memory' },
    description: {
      ru: 'Сыграй «Белые розы» [4] у Утренней газеты 1929 в Грозовых Облаках.',
      en: 'Play “White Roses” [4] by the 1929 Morning Paper in the Thunder Clouds.',
    },
    doneFlag: 'secret_clouds_done',
  },
  {
    id: 'q_anna',
    title: { ru: 'Встреча на облаке', en: 'Meet on a Cloud' },
    description: {
      ru: 'Преодолей Тень 1945 года и поднимись в Тихую Комнату к Призраку Анны.',
      en: 'Overcome the Shadow of 1945 and ascend to the Quiet Room to meet Anna’s Ghost.',
    },
    doneFlag: 'defeated_shadow_1945',
  },
];
