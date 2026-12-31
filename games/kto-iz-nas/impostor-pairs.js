const PAIRS = [
  {
    id: 'umbrella-raincoat',
    a: { ru: 'зонт', en: 'umbrella', kk: 'қолшатыр' },
    b: { ru: 'дождевик', en: 'raincoat', kk: 'плащ' },
    decoys: [
      { ru: 'капюшон', en: 'hood', kk: 'капюшон' },
      { ru: 'сапоги', en: 'boots', kk: 'етік' },
      { ru: 'навес', en: 'canopy', kk: 'бастырма' },
    ],
  },
  {
    id: 'scooter-bicycle',
    a: { ru: 'самокат', en: 'scooter', kk: 'самокат' },
    b: { ru: 'велосипед', en: 'bicycle', kk: 'велосипед' },
    decoys: [
      { ru: 'мопед', en: 'moped', kk: 'мопед' },
      { ru: 'скейтборд', en: 'skateboard', kk: 'скейтборд' },
      { ru: 'ролики', en: 'roller skates', kk: 'роликті коньки' },
    ],
  },
  {
    id: 'snow-sugar',
    a: { ru: 'снег', en: 'snow', kk: 'қар' },
    b: { ru: 'сахар', en: 'sugar', kk: 'қант' },
    decoys: [
      { ru: 'соль', en: 'salt', kk: 'тұз' },
      { ru: 'мел', en: 'chalk', kk: 'бор' },
      { ru: 'вата', en: 'cotton', kk: 'мақта' },
    ],
  },
  {
    id: 'alarm-rooster',
    a: { ru: 'будильник', en: 'alarm clock', kk: 'оятқыш' },
    b: { ru: 'петух', en: 'rooster', kk: 'әтеш' },
    decoys: [
      { ru: 'звонок', en: 'doorbell', kk: 'қоңырау' },
      { ru: 'соловей', en: 'nightingale', kk: 'бұлбұл' },
      { ru: 'кофеварка', en: 'coffee maker', kk: 'кофеқайнатқыш' },
    ],
  },
  {
    id: 'lighthouse-traffic-light',
    a: { ru: 'маяк', en: 'lighthouse', kk: 'маяк' },
    b: { ru: 'светофор', en: 'traffic light', kk: 'бағдаршам' },
    decoys: [
      { ru: 'прожектор', en: 'spotlight', kk: 'прожектор' },
      { ru: 'сирена', en: 'siren', kk: 'сирена' },
      { ru: 'фонарь', en: 'street lamp', kk: 'көше шамы' },
    ],
  },
  {
    id: 'watermelon-melon',
    a: { ru: 'арбуз', en: 'watermelon', kk: 'қарбыз' },
    b: { ru: 'дыня', en: 'melon', kk: 'қауын' },
    decoys: [
      { ru: 'тыква', en: 'pumpkin', kk: 'асқабақ' },
      { ru: 'ананас', en: 'pineapple', kk: 'ананас' },
      { ru: 'манго', en: 'mango', kk: 'манго' },
    ],
  },
  {
    id: 'elevator-escalator',
    a: { ru: 'лифт', en: 'elevator', kk: 'лифт' },
    b: { ru: 'эскалатор', en: 'escalator', kk: 'эскалатор' },
    decoys: [
      { ru: 'турникет', en: 'turnstile', kk: 'турникет' },
      { ru: 'лестница', en: 'staircase', kk: 'баспалдақ' },
      { ru: 'фуникулёр', en: 'funicular', kk: 'фуникулёр' },
    ],
  },
  {
    id: 'cat-dog',
    a: { ru: 'кошка', en: 'cat', kk: 'мысық' },
    b: { ru: 'собака', en: 'dog', kk: 'ит' },
    decoys: [
      { ru: 'кролик', en: 'rabbit', kk: 'қоян' },
      { ru: 'черепаха', en: 'turtle', kk: 'тасбақа' },
      { ru: 'попугай', en: 'parrot', kk: 'тоты' },
    ],
  },
  {
    id: 'museum-library',
    a: { ru: 'музей', en: 'museum', kk: 'мұражай' },
    b: { ru: 'библиотека', en: 'library', kk: 'кітапхана' },
    decoys: [
      { ru: 'галерея', en: 'gallery', kk: 'галерея' },
      { ru: 'театр', en: 'theater', kk: 'театр' },
      { ru: 'школа', en: 'school', kk: 'мектеп' },
    ],
  },
  {
    id: 'hedgehog-cactus',
    a: { ru: 'ёж', en: 'hedgehog', kk: 'кірпі' },
    b: { ru: 'кактус', en: 'cactus', kk: 'кактус' },
    decoys: [
      { ru: 'роза', en: 'rose', kk: 'раушан' },
      { ru: 'ёлка', en: 'spruce', kk: 'шырша' },
      { ru: 'дикобраз', en: 'porcupine', kk: 'жайра' },
    ],
  },
  {
    id: 'globe-compass',
    a: { ru: 'глобус', en: 'globe', kk: 'глобус' },
    b: { ru: 'компас', en: 'compass', kk: 'компас' },
    decoys: [
      { ru: 'карта', en: 'map', kk: 'карта' },
      { ru: 'телескоп', en: 'telescope', kk: 'телескоп' },
      { ru: 'бинокль', en: 'binoculars', kk: 'дүрбі' },
    ],
  },
  {
    id: 'pillow-blanket',
    a: { ru: 'подушка', en: 'pillow', kk: 'жастық' },
    b: { ru: 'одеяло', en: 'blanket', kk: 'көрпе' },
    decoys: [
      { ru: 'матрас', en: 'mattress', kk: 'матрас' },
      { ru: 'пижама', en: 'pajamas', kk: 'пижама' },
      { ru: 'кресло', en: 'armchair', kk: 'кресло' },
    ],
  },
  {
    id: 'lightning-fireworks',
    a: { ru: 'молния', en: 'lightning', kk: 'найзағай' },
    b: { ru: 'фейерверк', en: 'fireworks', kk: 'отшашу' },
    decoys: [
      { ru: 'радуга', en: 'rainbow', kk: 'кемпірқосақ' },
      { ru: 'комета', en: 'comet', kk: 'комета' },
      { ru: 'костёр', en: 'campfire', kk: 'алау' },
    ],
  },
  {
    id: 'spoon-fork',
    a: { ru: 'ложка', en: 'spoon', kk: 'қасық' },
    b: { ru: 'вилка', en: 'fork', kk: 'шанышқы' },
    decoys: [
      { ru: 'поварёшка', en: 'ladle', kk: 'ожау' },
      { ru: 'палочки', en: 'chopsticks', kk: 'таяқша' },
      { ru: 'нож', en: 'knife', kk: 'пышақ' },
    ],
  },
  {
    id: 'key-password',
    a: { ru: 'ключ', en: 'key', kk: 'кілт' },
    b: { ru: 'пароль', en: 'password', kk: 'құпиясөз' },
    decoys: [
      { ru: 'замок', en: 'lock', kk: 'құлып' },
      { ru: 'пропуск', en: 'access pass', kk: 'рұқсатнама' },
      { ru: 'подпись', en: 'signature', kk: 'қолтаңба' },
    ],
  },
  {
    id: 'bee-butterfly',
    a: { ru: 'пчела', en: 'bee', kk: 'ара' },
    b: { ru: 'бабочка', en: 'butterfly', kk: 'көбелек' },
    decoys: [
      { ru: 'муха', en: 'fly', kk: 'шыбын' },
      { ru: 'стрекоза', en: 'dragonfly', kk: 'инелік' },
      { ru: 'жук', en: 'beetle', kk: 'қоңыз' },
    ],
  },
  {
    id: 'tent-hammock',
    a: { ru: 'палатка', en: 'tent', kk: 'шатыр' },
    b: { ru: 'гамак', en: 'hammock', kk: 'гамак' },
    decoys: [
      { ru: 'спальник', en: 'sleeping bag', kk: 'ұйықтау қабы' },
      { ru: 'шезлонг', en: 'deck chair', kk: 'шезлонг' },
      { ru: 'раскладушка', en: 'folding bed', kk: 'жиналмалы төсек' },
    ],
  },
  {
    id: 'rain-shower',
    a: { ru: 'дождь', en: 'rain', kk: 'жаңбыр' },
    b: { ru: 'душ', en: 'shower', kk: 'душ' },
    decoys: [
      { ru: 'фонтан', en: 'fountain', kk: 'субұрқақ' },
      { ru: 'водопад', en: 'waterfall', kk: 'сарқырама' },
      { ru: 'роса', en: 'dew', kk: 'шық' },
    ],
  },
  {
    id: 'train-bus',
    a: { ru: 'поезд', en: 'train', kk: 'пойыз' },
    b: { ru: 'автобус', en: 'bus', kk: 'автобус' },
    decoys: [
      { ru: 'трамвай', en: 'tram', kk: 'трамвай' },
      { ru: 'метро', en: 'subway', kk: 'метро' },
      { ru: 'самолёт', en: 'airplane', kk: 'ұшақ' },
    ],
  },
  {
    id: 'honey-jam',
    a: { ru: 'мёд', en: 'honey', kk: 'бал' },
    b: { ru: 'варенье', en: 'jam', kk: 'тосап' },
    decoys: [
      { ru: 'сироп', en: 'syrup', kk: 'сироп' },
      { ru: 'карамель', en: 'caramel', kk: 'карамель' },
      { ru: 'мороженое', en: 'ice cream', kk: 'балмұздақ' },
    ],
  },
  {
    id: 'penguin-seal',
    a: { ru: 'пингвин', en: 'penguin', kk: 'пингвин' },
    b: { ru: 'тюлень', en: 'seal', kk: 'итбалық' },
    decoys: [
      { ru: 'морж', en: 'walrus', kk: 'морж' },
      { ru: 'чайка', en: 'seagull', kk: 'шағала' },
      { ru: 'дельфин', en: 'dolphin', kk: 'дельфин' },
    ],
  },
  {
    id: 'chess-football',
    a: { ru: 'шахматы', en: 'chess', kk: 'шахмат' },
    b: { ru: 'футбол', en: 'football', kk: 'футбол' },
    decoys: [
      { ru: 'теннис', en: 'tennis', kk: 'теннис' },
      { ru: 'хоккей', en: 'hockey', kk: 'хоккей' },
      { ru: 'шашки', en: 'checkers', kk: 'дойбы' },
    ],
  },
  {
    id: 'moon-pancake',
    a: { ru: 'луна', en: 'moon', kk: 'ай' },
    b: { ru: 'блин', en: 'pancake', kk: 'құймақ' },
    decoys: [
      { ru: 'тарелка', en: 'plate', kk: 'тәрелке' },
      { ru: 'сыр', en: 'cheese', kk: 'ірімшік' },
      { ru: 'солнце', en: 'sun', kk: 'күн' },
    ],
  },
  {
    id: 'flashlight-candle',
    a: { ru: 'фонарик', en: 'flashlight', kk: 'қолшам' },
    b: { ru: 'свеча', en: 'candle', kk: 'балауыз шам' },
    decoys: [
      { ru: 'гирлянда', en: 'string lights', kk: 'гирлянда' },
      { ru: 'костёр', en: 'campfire', kk: 'алау' },
      { ru: 'лампа', en: 'lamp', kk: 'үстел шамы' },
    ],
  },
  {
    id: 'guitar-violin',
    a: { ru: 'гитара', en: 'guitar', kk: 'гитара' },
    b: { ru: 'скрипка', en: 'violin', kk: 'скрипка' },
    decoys: [
      { ru: 'арфа', en: 'harp', kk: 'арфа' },
      { ru: 'виолончель', en: 'cello', kk: 'виолончель' },
      { ru: 'домбра', en: 'dombra', kk: 'домбыра' },
    ],
  },
  {
    id: 'suitcase-backpack',
    a: { ru: 'чемодан', en: 'suitcase', kk: 'чемодан' },
    b: { ru: 'рюкзак', en: 'backpack', kk: 'рюкзак' },
    decoys: [
      { ru: 'портфель', en: 'briefcase', kk: 'портфель' },
      { ru: 'коробка', en: 'box', kk: 'қорап' },
      { ru: 'сумка', en: 'bag', kk: 'сөмке' },
    ],
  },
  {
    id: 'beach-pool',
    a: { ru: 'пляж', en: 'beach', kk: 'жағажай' },
    b: { ru: 'бассейн', en: 'pool', kk: 'бассейн' },
    decoys: [
      { ru: 'аквапарк', en: 'water park', kk: 'аквапарк' },
      { ru: 'озеро', en: 'lake', kk: 'көл' },
      { ru: 'причал', en: 'pier', kk: 'айлақ' },
    ],
  },
  {
    id: 'ice-cream-snowman',
    a: { ru: 'мороженое', en: 'ice cream', kk: 'балмұздақ' },
    b: { ru: 'снеговик', en: 'snowman', kk: 'аққала' },
    decoys: [
      { ru: 'сосулька', en: 'icicle', kk: 'сүңгі' },
      { ru: 'холодильник', en: 'fridge', kk: 'тоңазытқыш' },
      { ru: 'молоко', en: 'milk', kk: 'сүт' },
    ],
  },
  {
    id: 'space-ocean',
    a: { ru: 'космос', en: 'space', kk: 'ғарыш' },
    b: { ru: 'океан', en: 'ocean', kk: 'мұхит' },
    decoys: [
      { ru: 'небо', en: 'sky', kk: 'аспан' },
      { ru: 'пустыня', en: 'desert', kk: 'шөл' },
      { ru: 'остров', en: 'island', kk: 'арал' },
    ],
  },
  {
    id: 'keyboard-piano',
    a: { ru: 'клавиатура', en: 'keyboard', kk: 'пернетақта' },
    b: { ru: 'рояль', en: 'piano', kk: 'рояль' },
    decoys: [
      { ru: 'калькулятор', en: 'calculator', kk: 'калькулятор' },
      { ru: 'арфа', en: 'harp', kk: 'арфа' },
      { ru: 'аккордеон', en: 'accordion', kk: 'аккордеон' },
    ],
  },
  {
    id: 'tea-coffee',
    a: { ru: 'чай', en: 'tea', kk: 'шай' },
    b: { ru: 'кофе', en: 'coffee', kk: 'кофе' },
    decoys: [
      { ru: 'какао', en: 'cocoa', kk: 'какао' },
      { ru: 'компот', en: 'fruit punch', kk: 'компот' },
      { ru: 'сок', en: 'juice', kk: 'шырын' },
    ],
  },
  {
    id: 'shadow-echo',
    a: { ru: 'тень', en: 'shadow', kk: 'көлеңке' },
    b: { ru: 'эхо', en: 'echo', kk: 'жаңғырық' },
    decoys: [
      { ru: 'след', en: 'footprint', kk: 'із' },
      { ru: 'отражение', en: 'reflection', kk: 'шағылысу' },
      { ru: 'тишина', en: 'silence', kk: 'тыныштық' },
    ],
  },
  {
    id: 'rink-hill',
    a: { ru: 'каток', en: 'ice rink', kk: 'мұз айдыны' },
    b: { ru: 'горка', en: 'slide', kk: 'сырғанақ' },
    decoys: [
      { ru: 'лыжня', en: 'ski trail', kk: 'шаңғы жолы' },
      { ru: 'хоккей', en: 'hockey', kk: 'хоккей' },
      { ru: 'аквапарк', en: 'water park', kk: 'аквапарк' },
    ],
  },
  {
    id: 'shark-dolphin',
    a: { ru: 'акула', en: 'shark', kk: 'акула' },
    b: { ru: 'дельфин', en: 'dolphin', kk: 'дельфин' },
    decoys: [
      { ru: 'кит', en: 'whale', kk: 'кит' },
      { ru: 'осьминог', en: 'octopus', kk: 'сегізаяқ' },
      { ru: 'медуза', en: 'jellyfish', kk: 'медуза' },
    ],
  },
  {
    id: 'letter-postcard',
    a: { ru: 'письмо', en: 'letter', kk: 'хат' },
    b: { ru: 'открытка', en: 'postcard', kk: 'ашықхат' },
    decoys: [
      { ru: 'записка', en: 'note', kk: 'жазба' },
      { ru: 'посылка', en: 'parcel', kk: 'сәлемдеме' },
      { ru: 'сообщение', en: 'message', kk: 'хабарлама' },
    ],
  },
  {
    id: 'hair-dryer-fan',
    a: { ru: 'фен', en: 'hair dryer', kk: 'фен' },
    b: { ru: 'вентилятор', en: 'fan', kk: 'желдеткіш' },
    decoys: [
      { ru: 'утюг', en: 'iron', kk: 'үтік' },
      { ru: 'кондиционер', en: 'air conditioner', kk: 'кондиционер' },
      { ru: 'пылесос', en: 'vacuum', kk: 'шаңсорғыш' },
    ],
  },
  {
    id: 'forest-park',
    a: { ru: 'лес', en: 'forest', kk: 'орман' },
    b: { ru: 'парк', en: 'park', kk: 'саябақ' },
    decoys: [
      { ru: 'сад', en: 'garden', kk: 'бақ' },
      { ru: 'поле', en: 'field', kk: 'дала' },
      { ru: 'луг', en: 'meadow', kk: 'шалғын' },
    ],
  },
  {
    id: 'camera-mirror',
    a: { ru: 'фотоаппарат', en: 'camera', kk: 'фотоаппарат' },
    b: { ru: 'зеркало', en: 'mirror', kk: 'айна' },
    decoys: [
      { ru: 'картина', en: 'painting', kk: 'сурет' },
      { ru: 'экран', en: 'screen', kk: 'экран' },
      { ru: 'окно', en: 'window', kk: 'терезе' },
    ],
  },
  {
    id: 'apple-tomato',
    a: { ru: 'яблоко', en: 'apple', kk: 'алма' },
    b: { ru: 'помидор', en: 'tomato', kk: 'қызанақ' },
    decoys: [
      { ru: 'перец', en: 'pepper', kk: 'бұрыш' },
      { ru: 'гранат', en: 'pomegranate', kk: 'анар' },
      { ru: 'авокадо', en: 'avocado', kk: 'авокадо' },
    ],
  },
  {
    id: 'airport-station',
    a: { ru: 'аэропорт', en: 'airport', kk: 'әуежай' },
    b: { ru: 'вокзал', en: 'station', kk: 'вокзал' },
    decoys: [
      { ru: 'порт', en: 'seaport', kk: 'порт' },
      { ru: 'гостиница', en: 'hotel', kk: 'қонақүй' },
      { ru: 'таможня', en: 'customs', kk: 'кеден' },
    ],
  },
  {
    id: 'ball-balloon',
    a: { ru: 'мяч', en: 'ball', kk: 'доп' },
    b: { ru: 'шарик', en: 'balloon', kk: 'шар' },
    decoys: [
      { ru: 'апельсин', en: 'orange', kk: 'апельсин' },
      { ru: 'глобус', en: 'globe', kk: 'глобус' },
      { ru: 'пузырь', en: 'bubble', kk: 'сабын көпіршігі' },
    ],
  },
  {
    id: 'lesson-meeting',
    a: { ru: 'урок', en: 'lesson', kk: 'сабақ' },
    b: { ru: 'собрание', en: 'meeting', kk: 'жиналыс' },
    decoys: [
      { ru: 'лекция', en: 'lecture', kk: 'дәріс' },
      { ru: 'экзамен', en: 'exam', kk: 'емтихан' },
      { ru: 'соревнование', en: 'competition', kk: 'жарыс' },
    ],
  },
  {
    id: 'snake-hose',
    a: { ru: 'змея', en: 'snake', kk: 'жылан' },
    b: { ru: 'шланг', en: 'hose', kk: 'шланг' },
    decoys: [
      { ru: 'верёвка', en: 'rope', kk: 'арқан' },
      { ru: 'червяк', en: 'worm', kk: 'құрт' },
      { ru: 'хвост', en: 'tail', kk: 'құйрық' },
    ],
  },
  {
    id: 'pencil-brush',
    a: { ru: 'карандаш', en: 'pencil', kk: 'қарындаш' },
    b: { ru: 'кисть', en: 'paintbrush', kk: 'қылқалам' },
    decoys: [
      { ru: 'маркер', en: 'marker', kk: 'маркер' },
      { ru: 'мел', en: 'chalk', kk: 'бор' },
      { ru: 'ручка', en: 'pen', kk: 'қалам' },
    ],
  },
  {
    id: 'giraffe-ladder',
    a: { ru: 'жираф', en: 'giraffe', kk: 'керік' },
    b: { ru: 'лестница', en: 'ladder', kk: 'саты' },
    decoys: [
      { ru: 'страус', en: 'ostrich', kk: 'түйеқұс' },
      { ru: 'пальма', en: 'palm tree', kk: 'пальма' },
      { ru: 'столб', en: 'pole', kk: 'бағана' },
    ],
  },
  {
    id: 'popcorn-chips',
    a: { ru: 'попкорн', en: 'popcorn', kk: 'попкорн' },
    b: { ru: 'чипсы', en: 'potato chips', kk: 'чипс' },
    decoys: [
      { ru: 'орехи', en: 'nuts', kk: 'жаңғақ' },
      { ru: 'семечки', en: 'sunflower seeds', kk: 'шемішке' },
      { ru: 'крекер', en: 'crackers', kk: 'крекер' },
    ],
  },
  {
    id: 'mountain-tower',
    a: { ru: 'гора', en: 'mountain', kk: 'тау' },
    b: { ru: 'башня', en: 'tower', kk: 'мұнара' },
    decoys: [
      { ru: 'скала', en: 'cliff', kk: 'жартас' },
      { ru: 'крыша', en: 'roof', kk: 'төбе' },
      { ru: 'маяк', en: 'lighthouse', kk: 'маяк' },
    ],
  },
  {
    id: 'gloves-socks',
    a: { ru: 'перчатки', en: 'gloves', kk: 'қолғап' },
    b: { ru: 'носки', en: 'socks', kk: 'шұлық' },
    decoys: [
      { ru: 'тапочки', en: 'slippers', kk: 'тәпішке' },
      { ru: 'сапоги', en: 'boots', kk: 'етік' },
      { ru: 'наушники', en: 'headphones', kk: 'құлаққап' },
    ],
  },
  {
    id: 'carousel-swing',
    a: { ru: 'карусель', en: 'carousel', kk: 'карусель' },
    b: { ru: 'качели', en: 'swing', kk: 'әткеншек' },
    decoys: [
      { ru: 'батут', en: 'trampoline', kk: 'батут' },
      { ru: 'горка', en: 'slide', kk: 'сырғанақ' },
      { ru: 'ролики', en: 'roller skates', kk: 'роликті коньки' },
    ],
  },
  {
    id: 'airplane-bird',
    a: { ru: 'самолёт', en: 'airplane', kk: 'ұшақ' },
    b: { ru: 'птица', en: 'bird', kk: 'құс' },
    decoys: [
      { ru: 'вертолёт', en: 'helicopter', kk: 'тікұшақ' },
      { ru: 'ракета', en: 'rocket', kk: 'зымыран' },
      { ru: 'бабочка', en: 'butterfly', kk: 'көбелек' },
    ],
  },
  {
    id: 'lemon-onion',
    a: { ru: 'лимон', en: 'lemon', kk: 'лимон' },
    b: { ru: 'лук', en: 'onion', kk: 'пияз' },
    decoys: [
      { ru: 'чеснок', en: 'garlic', kk: 'сарымсақ' },
      { ru: 'имбирь', en: 'ginger', kk: 'зімбір' },
      { ru: 'грейпфрут', en: 'grapefruit', kk: 'грейпфрут' },
    ],
  },
  {
    id: 'dough-plasticine',
    a: { ru: 'тесто', en: 'dough', kk: 'қамыр' },
    b: { ru: 'пластилин', en: 'plasticine', kk: 'ермексаз' },
    decoys: [
      { ru: 'глина', en: 'clay', kk: 'саз' },
      { ru: 'воск', en: 'wax', kk: 'балауыз' },
      { ru: 'масло', en: 'butter', kk: 'сары май' },
    ],
  },
  {
    id: 'scissors-stapler',
    a: { ru: 'ножницы', en: 'scissors', kk: 'қайшы' },
    b: { ru: 'степлер', en: 'stapler', kk: 'степлер' },
    decoys: [
      { ru: 'клей', en: 'glue', kk: 'желім' },
      { ru: 'скрепки', en: 'paper clips', kk: 'қыстырғыш' },
      { ru: 'дырокол', en: 'hole punch', kk: 'тескіш' },
    ],
  },
  {
    id: 'zoo-circus',
    a: { ru: 'зоопарк', en: 'zoo', kk: 'зообақ' },
    b: { ru: 'цирк', en: 'circus', kk: 'цирк' },
    decoys: [
      { ru: 'ферма', en: 'farm', kk: 'ферма' },
      { ru: 'аквариум', en: 'aquarium', kk: 'аквариум' },
      { ru: 'заповедник', en: 'nature reserve', kk: 'қорық' },
    ],
  },
  {
    id: 'anchor-brake',
    a: { ru: 'якорь', en: 'anchor', kk: 'зәкір' },
    b: { ru: 'тормоз', en: 'brake', kk: 'тежегіш' },
    decoys: [
      { ru: 'парашют', en: 'parachute', kk: 'парашют' },
      { ru: 'шлагбаум', en: 'barrier', kk: 'шлагбаум' },
      { ru: 'узел', en: 'knot', kk: 'түйін' },
    ],
  },
  {
    id: 'cake-gift',
    a: { ru: 'торт', en: 'cake', kk: 'торт' },
    b: { ru: 'подарок', en: 'gift', kk: 'сыйлық' },
    decoys: [
      { ru: 'букет', en: 'bouquet', kk: 'гүл шоғы' },
      { ru: 'конфеты', en: 'candy', kk: 'кәмпит' },
      { ru: 'шарик', en: 'balloon', kk: 'шар' },
    ],
  },
  {
    id: 'river-road',
    a: { ru: 'река', en: 'river', kk: 'өзен' },
    b: { ru: 'дорога', en: 'road', kk: 'жол' },
    decoys: [
      { ru: 'мост', en: 'bridge', kk: 'көпір' },
      { ru: 'тропинка', en: 'path', kk: 'соқпақ' },
      { ru: 'канал', en: 'canal', kk: 'канал' },
    ],
  },
  {
    id: 'phone-watch',
    a: { ru: 'телефон', en: 'phone', kk: 'телефон' },
    b: { ru: 'часы', en: 'watch', kk: 'сағат' },
    decoys: [
      { ru: 'планшет', en: 'tablet', kk: 'планшет' },
      { ru: 'очки', en: 'glasses', kk: 'көзілдірік' },
      { ru: 'фотоаппарат', en: 'camera', kk: 'фотоаппарат' },
    ],
  },
  {
    id: 'cloud-foam',
    a: { ru: 'облако', en: 'cloud', kk: 'бұлт' },
    b: { ru: 'пена', en: 'foam', kk: 'көбік' },
    decoys: [
      { ru: 'туман', en: 'fog', kk: 'тұман' },
      { ru: 'перо', en: 'feather', kk: 'қауырсын' },
      { ru: 'подушка', en: 'pillow', kk: 'жастық' },
    ],
  },
  {
    id: 'spring-morning',
    a: { ru: 'весна', en: 'spring', kk: 'көктем' },
    b: { ru: 'утро', en: 'morning', kk: 'таң' },
    decoys: [
      { ru: 'лето', en: 'summer', kk: 'жаз' },
      { ru: 'осень', en: 'autumn', kk: 'күз' },
      { ru: 'вечер', en: 'evening', kk: 'кеш' },
    ],
  },
];

module.exports = { PAIRS };
