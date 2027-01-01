// original silent scenes for «Не тот дубляж», every frame is drawn for shumy
// a scene is checked by validateScene in dub.js before it can be played
const LICENSE = 'Оригинальная иллюстрация, создана для Shumy';

const CLIPS = [
  {
    id: 'dull-razor',
    title: { ru: 'Бритва знает лучше', en: 'The razor knows best' },
    tone: { ru: 'Немая комедия 1900 года. Для авторского дубляжа: попробуй сделать бритьё серьёзными переговорами.', en: 'A silent comedy from 1900. For your dub, turn the shave into a serious negotiation.' },
    asset: {
      file: 'dub/dull-razor.mp4', type: 'video/mp4', durationMs: 20000,
      license: 'Public Domain Mark 1.0; the source copy is marked free of known copyright restrictions on Wikimedia Commons',
      sourceUrl: 'https://www.loc.gov/item/00694191/',
      licenseUrl: 'https://commons.wikimedia.org/wiki/File:A_dull_razor_(1900).webm',
      credit: { ru: '«A Dull Razor» (1900), Edison Manufacturing Co.; копия Библиотеки Конгресса США, Public Domain Mark 1.0.', en: 'A Dull Razor (1900), Edison Manufacturing Co.; Library of Congress copy, Public Domain Mark 1.0.' },
    },
    gapMs: 500,
    segments: [
      { startMs: 0, endMs: 4800, alt: { ru: 'Мужчина готовится бриться.', en: 'A man prepares to shave.' } },
      { startMs: 4800, endMs: 9800, alt: { ru: 'Он проводит бритвой по щеке и морщится.', en: 'He draws the razor across his cheek and grimaces.' } },
      { startMs: 9800, endMs: 14800, alt: { ru: 'Бритьё идёт всё хуже; мужчина пробует снова.', en: 'The shave goes badly, and the man tries again.' } },
      { startMs: 14800, endMs: 20000, alt: { ru: 'Мужчина продолжает бороться с упрямой бритвой.', en: 'The man keeps fighting with the stubborn razor.' } },
    ],
    slots: [
      { id: 'customer', startMs: 900, endMs: 4000, role: { ru: 'Клиент', en: 'Customer' }, cue: { ru: 'Начни бритьё как важное деловое совещание.', en: 'Start the shave like an important business meeting.' }, line: { ru: 'Сегодня закончим быстро и без происшествий.', en: 'Today we finish quickly and without incident.' }, caption: { ru: 'Сегодня закончим быстро и без происшествий.', en: 'Today we finish quickly and without incident.' } },
      { id: 'razor', startMs: 5000, endMs: 8100, role: { ru: 'Бритва', en: 'Razor' }, cue: { ru: 'Ответь так, будто у бритвы есть свои планы.', en: 'Answer as if the razor has plans of its own.' }, line: { ru: 'Быстро — это не мой стиль.', en: 'Fast is not my style.' }, caption: { ru: 'Быстро — это не мой стиль.', en: 'Fast is not my style.' } },
      { id: 'customer-again', startMs: 8900, endMs: 12000, role: { ru: 'Клиент', en: 'Customer' }, cue: { ru: 'Попроси мастера быть повнимательнее.', en: 'Ask the barber to be more careful.' }, line: { ru: 'А можно без этого фирменного рывка?', en: 'Could we skip that signature yank?' }, caption: { ru: 'А можно без этого фирменного рывка?', en: 'Could we skip that signature yank?' } },
      { id: 'razor-again', startMs: 12800, endMs: 16000, role: { ru: 'Бритва', en: 'Razor' }, cue: { ru: 'Уверенно объясни, почему виноват клиент.', en: 'Confidently explain why this is the customer’s fault.' }, line: { ru: 'Не дёргайтесь, и я не буду.', en: 'Stop moving, and I will too.' }, caption: { ru: 'Не дёргайтесь, и я не буду.', en: 'Stop moving, and I will too.' } },
    ],
  },
  {
    id: 'toaster',
    title: { ru: 'Спор с тостером', en: 'The toaster dispute' },
    tone: { ru: 'Бытовая драма. Подходит любой компании', en: 'Kitchen drama. Fine for any group' },
    asset: { file: 'dub/toaster.svg', type: 'image/svg+xml', license: LICENSE, durationMs: 18000 },
    gapMs: 400,
    segments: [
      { startMs: 0, endMs: 1500, frame: 'toaster-1', alt: { ru: 'Утро. Хозяин ждёт у тостера с пустой тарелкой.', en: 'Morning. The owner waits by the toaster with an empty plate.' } },
      { startMs: 1500, endMs: 5300, frame: 'toaster-2', alt: { ru: 'Хозяин сердито показывает на тостер.', en: 'The owner points angrily at the toaster.' } },
      { startMs: 5300, endMs: 9100, frame: 'toaster-3', alt: { ru: 'Тостер невозмутимо отвечает, из него идёт дымок.', en: 'The toaster answers calmly while smoke rises.' } },
      { startMs: 9100, endMs: 12900, frame: 'toaster-4', alt: { ru: 'В спор вмешивается чайник.', en: 'The kettle joins the argument.' } },
      { startMs: 12900, endMs: 18000, frame: 'toaster-5', alt: { ru: 'Из тостера вылетает тост и говорит своё слово.', en: 'A toast flies out and has its say.' } },
    ],
    slots: [
      { id: 'owner', startMs: 1800, endMs: 5000, role: { ru: 'Хозяин', en: 'Owner' }, cue: { ru: 'Обвини тостер в чём-нибудь серьёзном.', en: 'Accuse the toaster of something serious.' }, line: { ru: 'Ты опять сжёг мой завтрак!', en: 'You burned my breakfast again!' }, caption: { ru: 'Ты опять сжёг мой завтрак!', en: 'You burned my breakfast again!' } },
      { id: 'toaster', startMs: 5600, endMs: 8800, role: { ru: 'Тостер', en: 'Toaster' }, cue: { ru: 'Оправдайся как тостер, которому не стыдно.', en: 'Defend yourself as a toaster with no regrets.' }, line: { ru: 'Я художник. Уголь — мой материал.', en: 'I am an artist. Charcoal is my medium.' }, caption: { ru: 'Я художник. Уголь — мой материал.', en: 'I am an artist. Charcoal is my medium.' } },
      { id: 'kettle', startMs: 9400, endMs: 12600, role: { ru: 'Чайник', en: 'Kettle' }, cue: { ru: 'Вмешайся как свидетель, который всё видел.', en: 'Cut in as a witness who saw everything.' }, line: { ru: 'Я всё видел. Хлеб начал первым.', en: 'I saw it all. The bread started it.' }, caption: { ru: 'Я всё видел. Хлеб начал первым.', en: 'I saw it all. The bread started it.' } },
      { id: 'toast', startMs: 13200, endMs: 16400, role: { ru: 'Тост', en: 'Toast' }, cue: { ru: 'Скажи последнее слово от имени тоста.', en: 'Say the last word on behalf of the toast.' }, line: { ru: 'А у меня, между прочим, были планы.', en: 'I had plans, you know.' }, caption: { ru: 'А у меня, между прочим, были планы.', en: 'I had plans, you know.' } },
    ],
  },
  {
    id: 'cookie',
    title: { ru: 'Допрос о пропавшем печенье', en: 'The missing cookie interrogation' },
    tone: { ru: 'Очень серьёзный детектив о сладком', en: 'A very serious detective story about sweets' },
    asset: { file: 'dub/cookie.svg', type: 'image/svg+xml', license: LICENSE, durationMs: 16000 },
    gapMs: 400,
    segments: [
      { startMs: 0, endMs: 1200, frame: 'cookie-1', alt: { ru: 'Тёмная комната. На столе пустая банка из-под печенья.', en: 'A dark room. An empty cookie jar sits on the table.' } },
      { startMs: 1200, endMs: 4800, frame: 'cookie-2', alt: { ru: 'Следователь направляет лампу на подозреваемого.', en: 'The detective turns the lamp on the suspect.' } },
      { startMs: 4800, endMs: 8400, frame: 'cookie-3', alt: { ru: 'Подозреваемый отводит глаза. На нём крошки.', en: 'The suspect looks away, covered in crumbs.' } },
      { startMs: 8400, endMs: 12000, frame: 'cookie-4', alt: { ru: 'Из-за стола выглядывает маленький свидетель.', en: 'A small witness peeks from behind the table.' } },
      { startMs: 12000, endMs: 16000, frame: 'cookie-5', alt: { ru: 'Напарник следователя стоит с печеньем в руке.', en: 'The detective’s partner stands holding a cookie.' } },
    ],
    slots: [
      { id: 'detective', startMs: 1400, endMs: 4600, role: { ru: 'Следователь', en: 'Detective' }, cue: { ru: 'Задай самый строгий вопрос о печенье.', en: 'Ask the sternest question about the cookie.' }, line: { ru: 'Где вы были, когда исчезло печенье?', en: 'Where were you when the cookie vanished?' }, caption: { ru: 'Где вы были, когда исчезло печенье?', en: 'Where were you when the cookie vanished?' } },
      { id: 'suspect', startMs: 5000, endMs: 8200, role: { ru: 'Подозреваемый', en: 'Suspect' }, cue: { ru: 'Придумай неубедительное алиби.', en: 'Offer an unconvincing alibi.' }, line: { ru: 'Я не ем сладкое. С четверга.', en: 'I don’t eat sweets. Since Thursday.' }, caption: { ru: 'Я не ем сладкое. С четверга.', en: 'I don’t eat sweets. Since Thursday.' } },
      { id: 'witness', startMs: 8600, endMs: 11800, role: { ru: 'Свидетель', en: 'Witness' }, cue: { ru: 'Расскажи, что ты заметил.', en: 'Tell them what you noticed.' }, line: { ru: 'Крошки вели прямо к дивану.', en: 'The crumbs led straight to the sofa.' }, caption: { ru: 'Крошки вели прямо к дивану.', en: 'The crumbs led straight to the sofa.' } },
      { id: 'partner', startMs: 12200, endMs: 15400, role: { ru: 'Напарник', en: 'Partner' }, cue: { ru: 'Неожиданно закрой дело.', en: 'Close the case with a twist.' }, line: { ru: 'Дело закрыто. Печенье съел я.', en: 'Case closed. I ate the cookie.' }, caption: { ru: 'Дело закрыто. Печенье съел я.', en: 'Case closed. I ate the cookie.' } },
    ],
  },
  {
    id: 'alien',
    title: { ru: 'Пришелец изучает кухню', en: 'An alien learns the kitchen' },
    tone: { ru: 'Добрая фантастика без страшного', en: 'Gentle sci-fi, nothing scary' },
    asset: { file: 'dub/alien.svg', type: 'image/svg+xml', license: LICENSE, durationMs: 20000 },
    gapMs: 600,
    segments: [
      { startMs: 0, endMs: 2000, frame: 'alien-1', alt: { ru: 'На кухне появляется пришелец с антенной.', en: 'An alien with an antenna appears in the kitchen.' } },
      { startMs: 2000, endMs: 6200, frame: 'alien-2', alt: { ru: 'Пришелец с интересом поднимает губку.', en: 'The alien lifts a sponge with interest.' } },
      { startMs: 6200, endMs: 10400, frame: 'alien-3', alt: { ru: 'Хозяин осторожно забирает губку.', en: 'The host carefully takes the sponge away.' } },
      { startMs: 10400, endMs: 14600, frame: 'alien-4', alt: { ru: 'Пришелец почтительно кланяется холодильнику.', en: 'The alien bows respectfully to the fridge.' } },
      { startMs: 14600, endMs: 20000, frame: 'alien-5', alt: { ru: 'Холодильник смущённо отвечает.', en: 'The fridge answers, embarrassed.' } },
    ],
    slots: [
      { id: 'alien', startMs: 2200, endMs: 5800, role: { ru: 'Пришелец', en: 'Alien' }, cue: { ru: 'Спроси о первом правиле кухни.', en: 'Ask about the first kitchen rule.' }, line: { ru: 'Правило первое: что из этого можно есть?', en: 'Rule one: which of these can be eaten?' }, caption: { ru: 'Правило первое: что из этого можно есть?', en: 'Rule one: which of these can be eaten?' } },
      { id: 'host', startMs: 6400, endMs: 10000, role: { ru: 'Хозяин', en: 'Host' }, cue: { ru: 'Терпеливо объясни про губку.', en: 'Patiently explain the sponge.' }, line: { ru: 'Губку нельзя. Мы это уже обсуждали.', en: 'Not the sponge. We talked about this.' }, caption: { ru: 'Губку нельзя. Мы это уже обсуждали.', en: 'Not the sponge. We talked about this.' } },
      { id: 'alien-again', startMs: 10600, endMs: 14200, role: { ru: 'Пришелец', en: 'Alien' }, cue: { ru: 'Спроси что-нибудь о холодильнике.', en: 'Ask something about the fridge.' }, line: { ru: 'А этот холодный шкаф — ваш вождь?', en: 'And this cold cabinet — is it your leader?' }, caption: { ru: 'А этот холодный шкаф — ваш вождь?', en: 'And this cold cabinet — is it your leader?' } },
      { id: 'fridge', startMs: 14800, endMs: 18400, role: { ru: 'Холодильник', en: 'Fridge' }, cue: { ru: 'Ответь за холодильник.', en: 'Answer for the fridge.' }, line: { ru: 'Я просто стою. Не втягивайте меня.', en: 'I just stand here. Leave me out of it.' }, caption: { ru: 'Я просто стою. Не втягивайте меня.', en: 'I just stand here. Leave me out of it.' } },
    ],
  },
  {
    id: 'dishes',
    title: { ru: 'Суп или пельмени', en: 'Soup or dumplings' },
    tone: { ru: 'Напряжённый выбор за обычным ужином', en: 'A tense choice over an ordinary dinner' },
    asset: { file: 'dub/dishes.svg', type: 'image/svg+xml', license: LICENSE, durationMs: 18000 },
    gapMs: 400,
    segments: [
      { startMs: 0, endMs: 1500, frame: 'dishes-1', alt: { ru: 'Гость сидит перед двумя блюдами.', en: 'A guest sits in front of two dishes.' } },
      { startMs: 1500, endMs: 5300, frame: 'dishes-2', alt: { ru: 'Гость в отчаянии хватается за голову.', en: 'The guest clutches their head in despair.' } },
      { startMs: 5300, endMs: 9100, frame: 'dishes-3', alt: { ru: 'Суп смотрит на гостя с надеждой.', en: 'The soup looks at the guest with hope.' } },
      { startMs: 9100, endMs: 12900, frame: 'dishes-4', alt: { ru: 'Пельмени дружно выстраиваются на тарелке.', en: 'The dumplings line up on the plate.' } },
      { startMs: 12900, endMs: 18000, frame: 'dishes-5', alt: { ru: 'Официант показывает на часы.', en: 'The waiter points at the clock.' } },
    ],
    slots: [
      { id: 'guest', startMs: 1800, endMs: 5000, role: { ru: 'Гость', en: 'Guest' }, cue: { ru: 'Преувеличь трудность выбора.', en: 'Overstate how hard the choice is.' }, line: { ru: 'Это самое трудное решение в моей жизни.', en: 'This is the hardest decision of my life.' }, caption: { ru: 'Это самое трудное решение в моей жизни.', en: 'This is the hardest decision of my life.' } },
      { id: 'soup', startMs: 5600, endMs: 8800, role: { ru: 'Суп', en: 'Soup' }, cue: { ru: 'Уговори выбрать суп.', en: 'Talk them into the soup.' }, line: { ru: 'Выбери меня. Я тёплый и всё понимаю.', en: 'Pick me. I’m warm and I understand.' }, caption: { ru: 'Выбери меня. Я тёплый и всё понимаю.', en: 'Pick me. I’m warm and I understand.' } },
      { id: 'dumplings', startMs: 9400, endMs: 12600, role: { ru: 'Пельмени', en: 'Dumplings' }, cue: { ru: 'Ответь от имени всех пельменей.', en: 'Answer for all the dumplings.' }, line: { ru: 'Нас много. Мы не подведём.', en: 'There are many of us. We won’t let you down.' }, caption: { ru: 'Нас много. Мы не подведём.', en: 'There are many of us. We won’t let you down.' } },
      { id: 'waiter', startMs: 13200, endMs: 16400, role: { ru: 'Официант', en: 'Waiter' }, cue: { ru: 'Поторопи гостя.', en: 'Hurry the guest along.' }, line: { ru: 'Кухня закрывается через минуту.', en: 'The kitchen closes in one minute.' }, caption: { ru: 'Кухня закрывается через минуту.', en: 'The kitchen closes in one minute.' } },
    ],
  },
  {
    id: 'delivery',
    title: { ru: 'Доставка не в ту эпоху', en: 'Delivery to the wrong era' },
    tone: { ru: 'Историческая путаница без сражений', en: 'A historical mix-up with no battles' },
    asset: { file: 'dub/delivery.svg', type: 'image/svg+xml', license: LICENSE, durationMs: 16000 },
    gapMs: 400,
    segments: [
      { startMs: 0, endMs: 1200, frame: 'delivery-1', alt: { ru: 'Курьер с коробкой стоит у ворот замка.', en: 'A courier with a box stands at the castle gate.' } },
      { startMs: 1200, endMs: 4800, frame: 'delivery-2', alt: { ru: 'Курьер протягивает коробку с пиццей.', en: 'The courier holds out the pizza box.' } },
      { startMs: 4800, endMs: 8400, frame: 'delivery-3', alt: { ru: 'Рыцарь недоверчиво разглядывает коробку.', en: 'A knight eyes the box with suspicion.' } },
      { startMs: 8400, endMs: 12000, frame: 'delivery-4', alt: { ru: 'С башни выглядывает король.', en: 'The king looks down from the tower.' } },
      { startMs: 12000, endMs: 16000, frame: 'delivery-5', alt: { ru: 'Конь тянется к пицце.', en: 'The horse reaches for the pizza.' } },
    ],
    slots: [
      { id: 'courier', startMs: 1400, endMs: 4600, role: { ru: 'Курьер', en: 'Courier' }, cue: { ru: 'Объяви заказ как ни в чём не бывало.', en: 'Announce the order as if nothing is odd.' }, line: { ru: 'Заказ на имя Артур. Пицца без ананасов.', en: 'Order for Arthur. Pizza, no pineapple.' }, caption: { ru: 'Заказ на имя Артур. Пицца без ананасов.', en: 'Order for Arthur. Pizza, no pineapple.' } },
      { id: 'knight', startMs: 5000, endMs: 8200, role: { ru: 'Рыцарь', en: 'Knight' }, cue: { ru: 'Удивись незнакомому предмету.', en: 'React to the unknown object.' }, line: { ru: 'Что это за плоский круглый щит?', en: 'What is this flat round shield?' }, caption: { ru: 'Что это за плоский круглый щит?', en: 'What is this flat round shield?' } },
      { id: 'king', startMs: 8600, endMs: 11800, role: { ru: 'Король', en: 'King' }, cue: { ru: 'Распорядись по-королевски.', en: 'Give a royal instruction.' }, line: { ru: 'Оставьте у ворот. Чаевые — репой.', en: 'Leave it at the gate. The tip is in turnips.' }, caption: { ru: 'Оставьте у ворот. Чаевые — репой.', en: 'Leave it at the gate. The tip is in turnips.' } },
      { id: 'horse', startMs: 12200, endMs: 15400, role: { ru: 'Конь', en: 'Horse' }, cue: { ru: 'Скажи мнение коня.', en: 'Give the horse’s opinion.' }, line: { ru: 'А я бы взял с ананасами.', en: 'I would have ordered pineapple.' }, caption: { ru: 'А я бы взял с ананасами.', en: 'I would have ordered pineapple.' } },
    ],
  },
  {
    id: 'party',
    title: { ru: 'План спасения вечеринки', en: 'The plan to save the party' },
    tone: { ru: 'Шпионская серьёзность на домашнем празднике', en: 'Spy-movie gravity at a house party' },
    asset: { file: 'dub/party.svg', type: 'image/svg+xml', license: LICENSE, durationMs: 20000 },
    gapMs: 600,
    segments: [
      { startMs: 0, endMs: 2000, frame: 'party-1', alt: { ru: 'Вечеринка затихла. Колонка молчит.', en: 'The party has gone quiet. The speaker is silent.' } },
      { startMs: 2000, endMs: 6200, frame: 'party-2', alt: { ru: 'Командир показывает на доску с планом.', en: 'The commander points at a board with a plan.' } },
      { startMs: 6200, endMs: 10400, frame: 'party-3', alt: { ru: 'Диджей растерянно держит две ложки.', en: 'The DJ holds two spoons, puzzled.' } },
      { startMs: 10400, endMs: 14600, frame: 'party-4', alt: { ru: 'Гость выносит торт.', en: 'A guest carries in the cake.' } },
      { startMs: 14600, endMs: 20000, frame: 'party-5', alt: { ru: 'Торт оглядывает собравшихся.', en: 'The cake looks around at everyone.' } },
    ],
    slots: [
      { id: 'commander', startMs: 2200, endMs: 5800, role: { ru: 'Командир', en: 'Commander' }, cue: { ru: 'Объяви план серьёзным голосом.', en: 'Announce the plan in a grave voice.' }, line: { ru: 'Музыка кончилась. Действуем по плану.', en: 'The music is over. We follow the plan.' }, caption: { ru: 'Музыка кончилась. Действуем по плану.', en: 'The music is over. We follow the plan.' } },
      { id: 'dj', startMs: 6400, endMs: 10000, role: { ru: 'Диджей', en: 'DJ' }, cue: { ru: 'Доложи о проблеме с музыкой.', en: 'Report the music problem.' }, line: { ru: 'Колонка села. У меня есть только ложки.', en: 'The speaker is dead. All I have is spoons.' }, caption: { ru: 'Колонка села. У меня есть только ложки.', en: 'The speaker is dead. All I have is spoons.' } },
      { id: 'guest', startMs: 10600, endMs: 14200, role: { ru: 'Гость', en: 'Guest' }, cue: { ru: 'Предложи отвлекающий манёвр.', en: 'Suggest a distraction.' }, line: { ru: 'Я могу отвлечь всех тортом.', en: 'I can distract everyone with cake.' }, caption: { ru: 'Я могу отвлечь всех тортом.', en: 'I can distract everyone with cake.' } },
      { id: 'cake', startMs: 14800, endMs: 18400, role: { ru: 'Торт', en: 'Cake' }, cue: { ru: 'Ответь за торт.', en: 'Answer for the cake.' }, line: { ru: 'Я согласен. Только без свечей.', en: 'I’m in. Just no candles.' }, caption: { ru: 'Я согласен. Только без свечей.', en: 'I’m in. Just no candles.' } },
    ],
  },
];

// пропуск в ролике: первая реплика готова, вторую пишут игроки, проверяет validateGap в dub.js
const GAPS = [
  {
    id: 'alien-fridge', clip: 'alien',
    excerpt: { startMs: 10600, gapMs: 14600, endMs: 18600 },
    line: {
      role: { ru: 'Пришелец', en: 'Alien', kk: 'Бөгде ғаламшарлық' },
      text: { ru: 'Этот холодный шкаф — ваш вождь?', en: 'Is this cold cabinet your leader?', kk: 'Мына суық шкаф сендердің көсемдерің бе?' },
      alt: { ru: 'Пришелец почтительно кланяется холодильнику.', en: 'The alien bows respectfully to the fridge.', kk: 'Бөгде ғаламшарлық тоңазытқышқа құрметпен иіледі.' },
    },
    gap: {
      role: { ru: 'Холодильник', en: 'Fridge', kk: 'Тоңазытқыш' },
      task: { ru: 'Ответь за холодильник', en: 'Answer for the fridge', kk: 'Тоңазытқыш болып жауап бер' },
      alt: { ru: 'Холодильник удивлённо открывает рот.', en: 'The fridge opens its mouth in surprise.', kk: 'Тоңазытқыш таңғалып аузын ашады.' },
    },
    hints: [
      { ru: 'Как вождь, приказываю…', en: 'As your leader, I order…', kk: 'Көсем ретінде бұйырамын…' },
      { ru: 'Тише, у меня внутри…', en: 'Quiet, inside me there’s…', kk: 'Ақырын, менің ішімде…' },
      { ru: 'Поклонился? Теперь…', en: 'You bowed? Now…', kk: 'Иілдің бе? Енді…' },
    ],
    spares: [
      { ru: 'Да. Кто взял последний йогурт, выйди вперёд.', en: 'Yes. Whoever took the last yogurt, step forward.', kk: 'Иә. Соңғы йогуртты алған адам алға шықсын.' },
      { ru: 'Вождь в отпуске. Я пока охраняю его суп.', en: 'The leader is on holiday. I am guarding the soup.', kk: 'Көсем демалыста. Мен оның сорпасын күзетіп тұрмын.' },
    ],
  },
];

module.exports = { CLIPS, GAPS };
