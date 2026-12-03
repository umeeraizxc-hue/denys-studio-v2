import {
  BudgetFilter,
  CardOption,
  CategoryFilter,
  OccasionId,
  PackagingOption,
  PaletteFilter,
  Product
} from '../types/catalog';

const inlineAssetMap = (): Record<string, string> | undefined =>
  typeof window !== 'undefined'
    ? (window as unknown as { __BLOOM_INLINE_ASSETS?: Record<string, string> })
        .__BLOOM_INLINE_ASSETS
    : undefined;

export const bloomAsset = (path: string): string => inlineAssetMap()?.[path] ?? path;

const bouquetImg = (slug: string) => bloomAsset(`/images/${slug}.webp`);

export const CATEGORY_FILTERS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'Усі букети' },
  { id: 'seasonal', label: 'Сезонні букети' },
  { id: 'mono', label: 'Монобукети' },
  { id: 'author', label: 'Авторські композиції' },
  { id: 'box', label: 'Квіти в коробці' }
];

export const BUDGET_FILTERS: Array<{ id: BudgetFilter; label: string }> = [
  { id: 'all', label: 'Будь-який бюджет' },
  { id: 'under-1700', label: 'До 1 700 грн' },
  { id: '1700-2400', label: '1 700 – 2 400 грн' },
  { id: 'over-2400', label: 'Від 2 400 грн' }
];

export const PALETTE_FILTERS: Array<{
  id: PaletteFilter;
  label: string;
  swatch: string;
}> = [
  { id: 'all', label: 'Усі палітри', swatch: 'linear-gradient(135deg, #F6F0E6 0%, #4A2340 50%, #D98C6C 100%)' },
  { id: 'light', label: 'Світла молочно-кремова', swatch: '#F1EAE0' },
  { id: 'plum', label: 'Глибока сливово-бордова', swatch: '#4B213D' },
  { id: 'warm', label: 'Тепла персиково-карамельна', swatch: '#D98566' },
  { id: 'fresh', label: 'Свіжа біло-зелена', swatch: '#6B997B' }
];

export const PACKAGING_OPTIONS: PackagingOption[] = [
  {
    id: 'signature-paper',
    title: 'Фірмове пакування BLOOM',
    description:
      'Дизайнерський вологостійкий крафтовий або матовий папір, тиш’ю молочного тону, фактурна стрічка й транспортувальний аквабокс із водою.',
    price: 0
  },
  {
    id: 'linen-ribbon',
    title: 'Фактурне лляне полотно та довга стрічка',
    description:
      'Драпірування з натурального небіленого льону з живим краєм, бавовняний шнур і захисний кофр від вітру.',
    price: 180
  },
  {
    id: 'vase-set',
    title: 'Подарунковий сет із вазою-циліндром',
    description:
      'Прозора скляна ваза (або керамічна підставка для коробки), підібрана під висоту стебел, і щільна сумка-переноска.',
    price: 420
  }
];

export const CARD_OPTIONS: CardOption[] = [
  {
    id: 'none',
    title: 'Без листівки',
    description: 'Додамо друковану картку з догляду та пакетик підживлення Chrysal.',
    price: 0,
    allowsCustomText: false
  },
  {
    id: 'mini-tag',
    title: 'Фірмова міні-бирка з підписом (безкоштовно)',
    description: 'Лаконічна картка на щільному кремовому папері 350 г/м², прикріплена до стрічки букета.',
    price: 0,
    allowsCustomText: true
  },
  {
    id: 'cotton-envelope',
    title: 'Листівка ручного тиснення в конверті з сургучем',
    description: 'Листівка на бавовняному папері з рельєфним тисненням BLOOM ATELIER і сургучною печаткою.',
    price: 90,
    allowsCustomText: true
  }
];

export const PRODUCTS: Product[] = [
  {
    id: 'velvet-fig',
    atelierCode: 'БИРКА № 01',
    title: 'Оксамитовий інжир',
    category: 'seasonal',
    categoryLabel: 'Сезонні букети',
    palette: 'plum',
    paletteLabel: 'Глибока сливово-бордова',
    paletteSwatch: '#4B213D',
    basePrice: 1850,
    shortComposition: 'Бордові жоржини, темні кали, скабіоза, астранція та евкаліпт у крафтовому папері з лляною стрічкою',
    fullComposition: [
      'Бордово-сливові жоржини Karma Choc — 5 шт.',
      'Темні кали Odessa — 3 шт.',
      'Оксамитова скабіоза Black Knight — 5 шт.',
      'Винна астранція та темні ягоди ожина-брунія — 4 гілки',
      'Сріблястий евкаліпт синерея — 5 гілок',
      'Фактурний крафтовий вологостійкий папір і широка стрічка з натурального льону'
    ],
    story:
      'Виразний сезонний оберемок із глибокими винними й інжирними напівтонами у теплому крафтовому папері з широкою лляною стрічкою. Сріблясте листя евкаліпта підсвічує оксамитову фактуру жоржин і графічний вигин темних кал.',
    careNote:
      'Жоржини та кали люблять прохолодну чисту воду до третини стебла. Підрізайте стебла під кутом 45° кожні два дні.',
    imageCard: bouquetImg('velvet-fig'),
    imageDetail: bouquetImg('velvet-fig'),
    imageAlt:
      'Сезонний букет Оксамитовий інжир із бордових жоржин, темних кал, скабіози, астранції та евкаліпта у крафтовому папері з широкою лляною стрічкою на травертиновому столі',
    occasions: ['birthday', 'romance'],
    quizNote:
      'Має глибоку інжирно-сливову палітру та виразний фактурний силует для особливої події.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Камерний',
        stemsDescription: '15 стебел, легкий комплімент',
        dimensions: 'Висота 42 см · Ø 32 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Стандарт (як на фото)',
        stemsDescription: '22 стебла, насичений об’єм',
        dimensions: 'Висота 48 см · Ø 40 см',
        priceDelta: 450
      },
      L: {
        id: 'L',
        label: 'L · Подарунковий',
        stemsDescription: '33 стебла, великий оберемок',
        dimensions: 'Висота 54 см · Ø 48 см',
        priceDelta: 980
      }
    }
  },
  {
    id: 'apricot-dawn',
    atelierCode: 'БИРКА № 02',
    title: 'Абрикосовий світанок',
    category: 'seasonal',
    categoryLabel: 'Сезонні букети',
    palette: 'warm',
    paletteLabel: 'Тепла персиково-карамельна',
    paletteSwatch: '#E0926B',
    basePrice: 1650,
    shortComposition: 'Півонієподібні троянди Juliet, білі ранункулюси, блакитний дельфініум та запашний горошок',
    fullComposition: [
      'Садові троянди David Austin Juliet — 5 шт.',
      'Біло-кремові ранункулюси — 4 шт.',
      'Ніжно-блакитний дельфініум — 3 гілки',
      'Кремова еустома та запашний горошок — 5 гілок',
      'Ажурна зелень аммі та фісташка — 4 гілки'
    ],
    story:
      'Повітряний садовий букет із вільною асиметричною лінією. Теплі абрикосові розетки троянд Juliet поєднані з білими ранункулюсами та прохолодними блакитними суцвіттями дельфініума.',
    careNote:
      'Поставте букет подалі від прямих сонячних променів і протягів, видаляйте листя, яке торкається води.',
    imageCard: bouquetImg('apricot-dawn'),
    imageDetail: bouquetImg('apricot-dawn'),
    imageAlt:
      'Повітряний сезонний букет Абрикосовий світанок із персикових троянд Джульєтта, білих ранункулюсів та блакитного дельфініума у світлій керамічній вазі',
    occasions: ['birthday', 'thanks', 'just-because'],
    quizNote:
      'Поєднує теплі персикові троянди та легку садову пластику, яка доречна і для свята, і для подяки.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Камерний',
        stemsDescription: '15 стебел, компактна форма',
        dimensions: 'Висота 38 см · Ø 30 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Стандарт (як на фото)',
        stemsDescription: '21 стебло, пишний садовий силует',
        dimensions: 'Висота 44 см · Ø 38 см',
        priceDelta: 420
      },
      L: {
        id: 'L',
        label: 'L · Подарунковий',
        stemsDescription: '31 стебло, святковий розмах',
        dimensions: 'Висота 50 см · Ø 46 см',
        priceDelta: 920
      }
    }
  },
  {
    id: 'caramel-sands',
    atelierCode: 'БИРКА № 03',
    title: 'Карамельний пісок і лагурус',
    category: 'seasonal',
    categoryLabel: 'Сезонні букети',
    palette: 'warm',
    paletteLabel: 'Тепла персиково-карамельна',
    paletteSwatch: '#C8845B',
    basePrice: 1520,
    shortComposition: 'Троянди Toffee та Quicksand, мереживна гвоздика, пухнастий лагурус і евкаліпт',
    fullComposition: [
      'Карамельні троянди Toffee — 4 шт.',
      'Пудрово-лілові троянди Quicksand — 4 шт.',
      'Сортова бежева гвоздика Антигуа — 5 шт.',
      'Колоски пухнастого лагурусу та скабіоза — 7 шт.',
      'Евкаліпт популюс — 4 гілки'
    ],
    story:
      'Спокійна природна палітра піщаних, карамельних і попелясто-рожевих відтінків. Стійкі сорти троянд та сухоцвіти лагурусу зберігають свіжість до двох тижнів.',
    careNote:
      'Сортові гвоздики та троянди Toffee чудово стоять у прохолодній воді з додаванням підживлення Chrysal.',
    imageCard: bouquetImg('caramel-sands'),
    imageDetail: bouquetImg('caramel-sands'),
    imageAlt:
      'Сезонний букет Карамельний пісок і лагурус із карамельних троянд тоффі, попелястих троянд, бежевої гвоздики, лагурусу та евкаліпта',
    occasions: ['thanks', 'just-because'],
    quizNote:
      'Стійкий букет у спокійних карамельно-піщаних тонах, який довго прикрашає дім чи робочий стіл.',
    defaultSize: 'S',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Камерний',
        stemsDescription: '16 стебел, затишний формат',
        dimensions: 'Висота 36 см · Ø 28 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Стандарт (як на фото)',
        stemsDescription: '24 стебла, об’ємна форма',
        dimensions: 'Висота 40 см · Ø 35 см',
        priceDelta: 380
      },
      L: {
        id: 'L',
        label: 'L · Подарунковий',
        stemsDescription: '34 стебла, виразна композиція',
        dimensions: 'Висота 45 см · Ø 42 см',
        priceDelta: 840
      }
    }
  },
  {
    id: 'white-ranunculus',
    atelierCode: 'БИРКА № 04',
    title: 'Білий ранункулюс Ханой',
    category: 'mono',
    categoryLabel: 'Монобукети',
    palette: 'light',
    paletteLabel: 'Світла молочно-кремова',
    paletteSwatch: '#F3ECE2',
    basePrice: 2150,
    shortComposition: 'Монобукет із багатопелюсткових біло-кремових ранункулюсів сорту Hanoi зі сливовою стрічкою',
    fullComposition: [
      'Ранункулюс клоновий Hanoi (Італія / Нідерланди) — 15 / 19 / 27 стебел залежно від розміру',
      'Фірмова молочна матова калька та широка сливова сатинова стрічка'
    ],
    story:
      'Чиста класика сучасної флористики. Бутони сорту Hanoi складаються з десятків тонких шовковистих пелюсток молочного кольору з ледь помітним пудровим серцем і розкриваються поступово впродовж 10 днів.',
    careNote:
      'Наливайте у вазу не більше 5–7 см прохолодної води — у ранункулюсів порожнисте ніжне стебло, яке не любить глибокої води.',
    imageCard: bouquetImg('white-ranunculus'),
    imageDetail: bouquetImg('white-ranunculus'),
    imageAlt:
      'Монобукет із дев’ятнадцяти біло-кремових ранункулюсів сорту Ханой у білому папері, перев’язаний глибокою сливовою стрічкою',
    occasions: ['birthday', 'romance', 'thanks'],
    quizNote:
      'Бездоганний світлий монобукет із шовковистих ранункулюсів — делікатний і водночас урочистий жест.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · 15 ранункулюсів',
        stemsDescription: '15 добірних стебел клонового сорту Hanoi',
        dimensions: 'Висота 36 см · Ø 26 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · 19 ранункулюсів (як на фото)',
        stemsDescription: '19 великих бутонів, щільна куляста шапка',
        dimensions: 'Висота 38 см · Ø 32 см',
        priceDelta: 520
      },
      L: {
        id: 'L',
        label: 'L · 27 ранункулюсів',
        stemsDescription: '27 преміальних стебел для особливої події',
        dimensions: 'Висота 40 см · Ø 38 см',
        priceDelta: 1150
      }
    }
  },
  {
    id: 'plum-callas',
    atelierCode: 'БИРКА № 05',
    title: 'Сливовий оксамит',
    category: 'mono',
    categoryLabel: 'Монобукети',
    palette: 'plum',
    paletteLabel: 'Глибока сливово-бордова',
    paletteSwatch: '#36172D',
    basePrice: 1780,
    shortComposition: 'Темно-сливові кали сорту Odessa з довгим пружним стеблом у напівпрозорій кальці',
    fullComposition: [
      'Темно-сливові кали сорту Odessa — 11 / 15 / 21 стебло залежно від розміру',
      'Темно-графітова матова калька та вузька атласна стрічка'
    ],
    story:
      'Лаконічний архітектурний монобукет без зайвих деталей. Глибокий чорнильно-сливовий відтінок бутонів і пружні зелені стебла створюють виразну вертикаль.',
    careNote:
      'Кали потребують лише 6–8 см холодної води та рівного прямого зрізу стебла гострим ножем.',
    imageCard: bouquetImg('plum-callas'),
    imageDetail: bouquetImg('plum-callas'),
    imageAlt:
      'Монобукет Сливовий оксамит із п’ятнадцяти темно-сливових кал сорту Odessa у темній матовій напівпрозорій кальці в руках флориста',
    occasions: ['birthday', 'thanks', 'just-because'],
    quizNote:
      'Стриманий графічний монобукет у фірмовому сливовому кольорі для поціновувачів мінімалізму.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · 11 кал',
        stemsDescription: '11 високих стебел сорту Odessa',
        dimensions: 'Висота 52 см · Ø 24 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · 15 кал (як на фото)',
        stemsDescription: '15 стебел, виразний скульптурний пучок',
        dimensions: 'Висота 55 см · Ø 28 см',
        priceDelta: 460
      },
      L: {
        id: 'L',
        label: 'L · 21 кала',
        stemsDescription: '21 стебло, галерейний масштаб',
        dimensions: 'Висота 58 см · Ø 34 см',
        priceDelta: 980
      }
    }
  },
  {
    id: 'coral-peonies',
    atelierCode: 'БИРКА № 06',
    title: 'Коралові півонії Coral Charm',
    category: 'mono',
    categoryLabel: 'Монобукети',
    palette: 'warm',
    paletteLabel: 'Тепла персиково-карамельна',
    paletteSwatch: '#E4725E',
    basePrice: 2450,
    shortComposition: 'Монобукет із великих напіврозкритих коралово-персикових півоній Coral Charm у лляному папері',
    fullComposition: [
      'Півонії преміум-класу Coral Charm — 7 / 11 / 17 стебел залежно від розміру',
      'Фактурний папір кольору теплого льону, джутовий шнур та теракотова стрічка'
    ],
    story:
      'Сорт Coral Charm відомий тим, що змінює відтінок просто у вазі: від насиченого коралового в перші дні до ніжного персиково-кремового під час повного розкриття бутона діаметром до 16 см.',
    careNote:
      'Півонії п’ють багато води: наповнюйте вазу на 2/3 висоти стебла та оновлюйте воду щодня.',
    imageCard: bouquetImg('coral-peonies'),
    imageDetail: bouquetImg('coral-peonies'),
    imageAlt:
      'Монобукет із одинадцяти великих коралово-персикових півоній Coral Charm із золотистою серединкою у фактурному лляному папері',
    occasions: ['birthday', 'romance'],
    quizNote:
      'Вражаючий монобукет із великих півоній, які щодня розкриваються ширше та змінюють відтінок.',
    defaultSize: 'M',
    defaultPackaging: 'linen-ribbon',
    sizes: {
      S: {
        id: 'S',
        label: 'S · 7 півоній',
        stemsDescription: '7 великих бутонів із листям',
        dimensions: 'Висота 45 см · Ø 32 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · 11 півоній (як на фото)',
        stemsDescription: '11 добірних півоній, розкішна шапка',
        dimensions: 'Висота 48 см · Ø 40 см',
        priceDelta: 650
      },
      L: {
        id: 'L',
        label: 'L · 17 півоній',
        stemsDescription: '17 бутонів максимального об’єму',
        dimensions: 'Висота 52 см · Ø 48 см',
        priceDelta: 1450
      }
    }
  },
  {
    id: 'architectural-anthurium',
    atelierCode: 'БИРКА № 07',
    title: 'Бурштинова орхідея та антуріум',
    category: 'author',
    categoryLabel: 'Авторські композиції',
    palette: 'warm',
    paletteLabel: 'Тепла персиково-карамельна',
    paletteSwatch: '#B45D38',
    basePrice: 2650,
    shortComposition: 'Карамельно-теракотовий антуріум, бронзова орхідея цимбідіум, коробочки лотоса та листя магнолії',
    fullComposition: [
      'Теракотово-карамельний антуріум Terra — 3 великі квітки',
      'Гілка тигрової орхідеї цимбідіум у бронзовому відтінку — 2 гілки',
      'Натуральні коробочки сухоцвіту лотоса — 4 шт.',
      'Глянсове двоколірне листя магнолії — 6 гілок'
    ],
    story:
      'Скульптурна авторська робота в інтер’єрному стилі. Глянсові форми антуріума, оксамитова зворотна сторона листя магнолії та екзотична орхідея зберігають свіжість до 2,5–3 тижнів.',
    careNote:
      'Екзотичні квіти не люблять крижаної води — використовуйте відстояну воду кімнатної температури.',
    imageCard: bouquetImg('architectural-anthurium'),
    imageDetail: bouquetImg('architectural-anthurium'),
    imageAlt:
      'Авторська асиметрична композиція Бурштинова орхідея та антуріум із карамельних антуріумів, бронзового цимбідіуму, лотоса та листя магнолії',
    occasions: ['birthday', 'thanks'],
    quizNote:
      'Інтер’єрна авторська композиція з тропічних квітів, яка тримає форму та свіжість до трьох тижнів.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Камерний',
        stemsDescription: '3 антуріуми, 1 гілка орхідеї, лотос та магнолія',
        dimensions: 'Висота 50 см · Ø 36 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Авторський (як на фото)',
        stemsDescription: '4 антуріуми, 2 гілки цимбідіуму, 4 лотоси та магнолія',
        dimensions: 'Висота 56 см · Ø 42 см',
        priceDelta: 550
      },
      L: {
        id: 'L',
        label: 'L · Галерейний',
        stemsDescription: '6 антуріумів, 3 гілки орхідеї та розлога крона магнолії',
        dimensions: 'Висота 62 см · Ø 50 см',
        priceDelta: 1200
      }
    }
  },
  {
    id: 'nordic-moss',
    atelierCode: 'БИРКА № 08',
    title: 'Тиша саду',
    category: 'author',
    categoryLabel: 'Авторські композиції',
    palette: 'light',
    paletteLabel: 'Світла молочно-кремова',
    paletteSwatch: '#E9E3D7',
    basePrice: 1950,
    shortComposition: 'Білі гортензії, ароматні кремові троянди O’Hara, срібляста брунія та гілки оливи',
    fullComposition: [
      'Білосніжна сортова гортензія Verena — 2 великі шапки',
      'Садові ароматні троянди White O’Hara — 5 шт.',
      'Сріблясті кульки брунії — 4 гілки',
      'Живі гілки середземноморської оливи — 6 гілок'
    ],
    story:
      'Світла гармонійна композиція з тонким ароматом садової троянди O’Hara. Пишні суцвіття білої гортензії обрамлені графічними гілками оливи та матовими сріблястими ягодами брунії.',
    careNote:
      'Гортензія п’є воду не лише стеблом, а й пелюстками: наливайте повну вазу води та злегка обприскуйте суцвіття з пульверизатора.',
    imageCard: bouquetImg('nordic-moss'),
    imageDetail: bouquetImg('nordic-moss'),
    imageAlt:
      'Світла авторська композиція Тиша саду з білих гортензій, кремових троянд Охара, сріблястої брунії та гілок оливи у молочному папері',
    occasions: ['birthday', 'thanks', 'romance'],
    quizNote:
      'Повітряна біло-кремова композиція з ароматними садовими трояндами та оливковою гілкою.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Камерний',
        stemsDescription: '1 гортензія, 3 троянди O’Hara, брунія та олива',
        dimensions: 'Висота 40 см · Ø 34 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Стандарт (як на фото)',
        stemsDescription: '2 гортензії, 5 троянди O’Hara, брунія та олива',
        dimensions: 'Висота 45 см · Ø 42 см',
        priceDelta: 480
      },
      L: {
        id: 'L',
        label: 'L · Подарунковий',
        stemsDescription: '3 гортензії, 9 троянд O’Hara та густе оливкове обрамлення',
        dimensions: 'Висота 50 см · Ø 50 см',
        priceDelta: 1050
      }
    }
  },
  {
    id: 'twilight-garden',
    atelierCode: 'БИРКА № 09',
    title: 'Вечірній сад у сутінках',
    category: 'author',
    categoryLabel: 'Авторські композиції',
    palette: 'plum',
    paletteLabel: 'Глибока сливово-бордова',
    paletteSwatch: '#5C3152',
    basePrice: 1480,
    shortComposition: 'Ароматні лілові фрезії, темно-фіолетова еустома, бордова гвоздика та свіжа папороть',
    fullComposition: [
      'Лілова запашна фрезія — 6 гілок',
      'Махрова темно-фіолетова еустома Rosita — 4 гілки',
      'Оксамитова бордова гвоздика — 5 шт.',
      'Ажурне листя лісової папороті та евкаліпт — 6 гілок'
    ],
    story:
      'Контрастне поєднання ніжно-бузкових ароматних фрезій, глибоких фіолетових еустом і свіжої різьбленої зелені папороті в димчасто-сливовому папері.',
    careNote:
      'Бутони фрезії розкриваються по черзі від основи до верхівки; прибирайте відцвілі нижні квітки, щоб дати силу верхнім.',
    imageCard: bouquetImg('twilight-garden'),
    imageDetail: bouquetImg('twilight-garden'),
    imageAlt:
      'Авторський букет Вечірній сад у сутінках із лілових фрезій, фіолетової еустоми, бордової гвоздики та зеленої папороті в сливовому папері',
    occasions: ['just-because', 'thanks', 'birthday'],
    quizNote:
      'Ароматний букет із фрезіями та глибокими фіолетово-винними акцентами за збалансованою ціною.',
    defaultSize: 'S',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Камерний',
        stemsDescription: '15 стебел із живим ароматом фрезії',
        dimensions: 'Висота 38 см · Ø 30 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Стандарт (як на фото)',
        stemsDescription: '21 стебло, пишна лісова фактура',
        dimensions: 'Висота 42 см · Ø 36 см',
        priceDelta: 390
      },
      L: {
        id: 'L',
        label: 'L · Подарунковий',
        stemsDescription: '31 стебло, великий ароматний букет',
        dimensions: 'Висота 46 см · Ø 44 см',
        priceDelta: 820
      }
    }
  },
  {
    id: 'milk-box-roses',
    atelierCode: 'БИРКА № 10',
    title: 'Молочна коробка Лате',
    category: 'box',
    categoryLabel: 'Квіти в коробці',
    palette: 'light',
    paletteLabel: 'Світла молочно-кремова',
    paletteSwatch: '#E8DDD0',
    basePrice: 1920,
    shortComposition: 'Кавові троянди Cappuccino, біла еустома, коробочки натуральної бавовни та евкаліпт у капелюшній коробці',
    fullComposition: [
      'Троянди сорту Cappuccino — 7 шт.',
      'Біла махрова еустома — 5 гілок',
      'Натуральні пухнасті суцвіття бавовни — 4 шт.',
      'Евкаліпт парвіфолія та флористичний оазис у матовій молочній коробці'
    ],
    story:
      'Композиція в капелюшній коробці не потребує вази: стебла живляться водою зі спеціальної флористичної губки всередині. Ідеальний вибір для вручення в ресторані, офісі або під час подорожі.',
    careNote:
      'Раз на 2 дні обережно доливайте 100–150 мл прохолодної води тонкою цівкою прямо в центр коробки між квітами.',
    imageCard: bouquetImg('milk-box-roses'),
    imageDetail: bouquetImg('milk-box-roses'),
    imageAlt:
      'Квіти в круглій молочній капелюшній коробці Лате: кавові троянди капучино, біла еустома, пухнаста бавовна та евкаліпт',
    occasions: ['thanks', 'birthday', 'just-because'],
    quizNote:
      'Зручний формат у молочній коробці, який не потребує вази — ідеально для подарунка поза домом.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Коробка Ø 16 см',
        stemsDescription: '15 стебел та бавовна в компактному боксі',
        dimensions: 'Висота 26 см · Ø 24 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Коробка Ø 20 см (як на фото)',
        stemsDescription: '21 стебло, розлога шапка квітів',
        dimensions: 'Висота 32 см · Ø 32 см',
        priceDelta: 450
      },
      L: {
        id: 'L',
        label: 'L · Коробка Ø 25 см',
        stemsDescription: '31 стебло у великій подарунковій коробці',
        dimensions: 'Висота 38 см · Ø 40 см',
        priceDelta: 960
      }
    }
  },
  {
    id: 'berry-hatbox',
    atelierCode: 'БИРКА № 11',
    title: 'Винна шкатулка',
    category: 'box',
    categoryLabel: 'Квіти в коробці',
    palette: 'plum',
    paletteLabel: 'Глибока сливово-бордова',
    paletteSwatch: '#4C1E3B',
    basePrice: 2280,
    shortComposition: 'Оксамитові бордові півонієподібні троянди, ягідні ранункулюси, гіперікум та евкаліпт у сливовій коробці',
    fullComposition: [
      'Бордові півонієподібні троянди Red Piano / Tess — 5 шт.',
      'Ягідно-малинові ранункулюси — 5 шт.',
      'Глянцеві ягоди бордового гіперікуму — 5 гілок',
      'Евкаліпт гунні та фісташка у матовій сливовій коробці'
    ],
    story:
      'Насичена композиція у фірмовій матовій коробці глибокого сливового кольору. Багатошарові розетки садових троянд і ранункулюсів підкреслені блиском ягід гіперікуму.',
    careNote:
      'Не виймайте квіти з коробки — підливайте трохи чистої води в оазис кожні 48 годин, уникаючи потрапляння крапель на бутони.',
    imageCard: bouquetImg('berry-hatbox'),
    imageDetail: bouquetImg('berry-hatbox'),
    imageAlt:
      'Квіти в матовій сливовій коробці Винна шкатулка: бордові півонієподібні троянди, ягідні ранункулюси, гіперікум та евкаліпт',
    occasions: ['birthday', 'romance'],
    quizNote:
      'Виразний подарунковий бокс у глибоких винних і сливових тонах, готовий до вручення без вази.',
    defaultSize: 'M',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Коробка Ø 16 см',
        stemsDescription: '15 стебел у компактній сливовій коробці',
        dimensions: 'Висота 26 см · Ø 26 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Коробка Ø 20 см (як на фото)',
        stemsDescription: '21 стебло, насичена симетрична форма',
        dimensions: 'Висота 32 см · Ø 34 см',
        priceDelta: 490
      },
      L: {
        id: 'L',
        label: 'L · Коробка Ø 25 см',
        stemsDescription: '31 стебло, великий святковий формат',
        dimensions: 'Висота 38 см · Ø 42 см',
        priceDelta: 1080
      }
    }
  },
  {
    id: 'spring-mint-box',
    atelierCode: 'БИРКА № 12',
    title: 'Фісташковий бокс із гортензією',
    category: 'box',
    categoryLabel: 'Квіти в коробці',
    palette: 'fresh',
    paletteLabel: 'Свіжа біло-зелена',
    paletteSwatch: '#6D9B7C',
    basePrice: 1590,
    shortComposition: 'Фісташково-зелена та біла гортензія, кремові кущові троянди й італійський рускус у молочній коробці',
    fullComposition: [
      'Свіжо-зелена гортензія Mojito — 1 велика шапка',
      'Біла гортензія — 1 велика шапка',
      'Кремова кущова троянда Bombastic — 5 гілок (15–18 бутонів)',
      'Глянцевий зелений італійський рускус у світлій коробці'
    ],
    story:
      'Свіжа ботанічна композиція у відтінках ранкової роси, м’яти й пряженого молока. Хрустка зелень рускусу та лаймова гортензія створюють відчуття прохолоди й чистоти.',
    careNote:
      'Гортензії в оазисі особливо люблять вологу: перевіряйте вологість губки щодня й доливайте 120 мл води біля основи стебел.',
    imageCard: bouquetImg('spring-mint-box'),
    imageDetail: bouquetImg('spring-mint-box'),
    imageAlt:
      'Свіжа біло-зелена композиція Фісташковий бокс із гортензією та кремовими кущовими трояндами у світлій круглій коробці',
    occasions: ['thanks', 'just-because', 'birthday'],
    quizNote:
      'Освіжаюча біло-фісташкова гама в коробці дарує відчуття легкості й не потребує пошуку вази.',
    defaultSize: 'S',
    defaultPackaging: 'signature-paper',
    sizes: {
      S: {
        id: 'S',
        label: 'S · Коробка Ø 16 см',
        stemsDescription: '1 зелена гортензія, 4 гілки кущової троянди та рускус',
        dimensions: 'Висота 25 см · Ø 26 см',
        priceDelta: 0
      },
      M: {
        id: 'M',
        label: 'M · Коробка Ø 20 см (як на фото)',
        stemsDescription: '2 гортензії, 5 гілок кущової троянди та рускус',
        dimensions: 'Висота 30 см · Ø 34 см',
        priceDelta: 410
      },
      L: {
        id: 'L',
        label: 'L · Коробка Ø 25 см',
        stemsDescription: '3 гортензії, 8 гілок кущової троянди та пишна зелень',
        dimensions: 'Висота 35 см · Ø 42 см',
        priceDelta: 890
      }
    }
  }
];

export interface CuratedCollection {
  id: OccasionId;
  numeral: string;
  badge: string;
  title: string;
  subtitle: string;
  paletteLabel: string;
  paletteSwatches: string[];
  budgetLabel: string;
  botanicalNotes: string;
  productIds: string[];
}

export const CURATED_COLLECTIONS: CuratedCollection[] = [
  {
    id: 'birthday',
    numeral: '01',
    badge: 'СЦЕНАРІЙ СВЯТА',
    title: 'На день народження',
    subtitle:
      'Об’ємні садові оберемки, сортові півонії та скульптурні авторські форми, які створюють ефект події з першої секунди.',
    paletteLabel: 'Коралово-персикова, інжирно-сливова та бурштинова',
    paletteSwatches: ['#E4725E', '#4B213D', '#B45D38', '#4C1E3B'],
    budgetLabel: 'від 1 850 до 2 650 грн',
    botanicalNotes: 'Півонії Coral Charm · Жоржини Karma Choc · Антуріум Terra',
    productIds: ['coral-peonies', 'velvet-fig', 'architectural-anthurium', 'berry-hatbox']
  },
  {
    id: 'thanks',
    numeral: '02',
    badge: 'ЖЕСТ ВДЯЧНОСТІ',
    title: 'Подякувати делікатно',
    subtitle:
      'Шовковисті білі ранункулюси, повітряні гортензії та охайні капелюшні коробки, які зручно вручити в офісі чи ресторані без пошуку вази.',
    paletteLabel: 'Молочно-кремова, фісташкова та оливкова',
    paletteSwatches: ['#F3ECE2', '#E8DDD0', '#E9E3D7', '#6D9B7C'],
    budgetLabel: 'від 1 590 до 2 150 грн',
    botanicalNotes: 'Ранункулюс Hanoi · Троянди O’Hara · Гортензія Mojito',
    productIds: ['white-ranunculus', 'milk-box-roses', 'nordic-moss', 'spring-mint-box']
  },
  {
    id: 'just-because',
    numeral: '03',
    badge: 'ДЛЯ ДОМУ Й ТЕПЛА',
    title: 'Без приводу',
    subtitle:
      'Ароматні сезонні квіти для ранкового столу й камерного настрою: графічні кали, запашні фрезії та стійкі карамельні троянди.',
    paletteLabel: 'Абрикосова, карамельно-піщана та сутінково-лілова',
    paletteSwatches: ['#E0926B', '#36172D', '#5C3152', '#C8845B'],
    budgetLabel: 'від 1 480 до 1 780 грн',
    botanicalNotes: 'Троянди Juliet та Toffee · Кали Odessa · Лілова фрезія',
    productIds: ['apricot-dawn', 'plum-callas', 'twilight-garden', 'caramel-sands']
  }
];

export const CARE_STEPS = [
  {
    step: '01',
    title: 'Свіжий косий зріз перед водою',
    text: 'Перед тим як поставити букет у вазу, підріжте кожне стебло гострим ножем або секатором під кутом 45° на 1,5–2 см.'
  },
  {
    step: '02',
    title: 'Чиста прохолодна вода та Chrysal',
    text: 'Вимийте вазу з милом, налийте прохолодну воду та розчиніть пакетик підживлення Chrysal, який ми додаємо до кожного замовлення.'
  },
  {
    step: '03',
    title: 'Жодного листя нижче рівня води',
    text: 'Слідкуйте, щоб нижнє листя не опинялося у воді — так вода залишається прозорою, а стебла довше проводять вологу.'
  },
  {
    step: '04',
    title: 'Окремий догляд для квітів у коробці',
    text: 'Композиції в коробці не виймають із основи: раз на два дні обережно доливайте 100–150 мл води тонкою цівкою в центр оазису.'
  }
];

export const FAQ_ITEMS = [
  {
    id: 'faq-photo',
    question: 'Чи буде букет точно таким, як на фотографії?',
    answer:
      'Ми збираємо букети за авторською рецептурою BLOOM і суворо дотримуємося заявленої палітри, форми та кількості стебел. Перед передачею кур’єру флорист знімає готовий букет при денному світлі у майстерні й надсилає вам живе фото у Telegram або Instagram.'
  },
  {
    id: 'faq-size',
    question: 'Чим відрізняються розміри S, M та L у картці букета?',
    answer:
      'На фотографіях у каталозі показано стандартний приклад виконання (переважно розмір M). Розмір S — камерний комплімент (11–16 стебел), M — класичний збалансований об’єм (19–24 стебла), а L — розкішний святковий оберемок (27–34 стебла). Точну кількість стебел і діаметр вказано у вікні кожної композиції.'
  },
  {
    id: 'faq-transport',
    question: 'Як квіти переносять дорогу в холодну або спекотну погоду?',
    answer:
      'Кожен зрізаний букет подорожує у герметичному аквабоксі з водою, щоб стебла не втрачали тургор у дорозі, а зверху закривається захисним крафтовим або утепленим кофром. Кур’єри доставляють замовлення на авто з клімат-контролем.'
  },
  {
    id: 'faq-box',
    question: 'Як доглядати за квітами в капелюшній коробці?',
    answer:
      'Виймати квіти з коробки не потрібно: всередині розміщена флористична губка, просочена водою з поживним розчином. Достатньо раз на два дні обережно доливати 100–150 мл прохолодної води між стеблами прямо в центр основи.'
  },
  {
    id: 'faq-card',
    question: 'Чи підписуєте ви вітальні листівки від руки?',
    answer:
      'Так. Ви можете безкоштовно додати фірмову міні-бирку або обрати листівку ручного тиснення у конверті з сургучною печаткою BLOOM. Текст привітання переноситься каліграфічним почерком і захищається від вологи конвертом.'
  }
];
