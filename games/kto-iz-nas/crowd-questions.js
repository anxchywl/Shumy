// правильного ответа нет: каждый вариант должен иметь шанс набрать голоса
const QUESTIONS = [
  {
    id: 'weather-voice',
    text: { ru: 'Кто будет читать прогноз погоды?', en: 'Who should read the weather forecast?', kk: 'Ауа райы болжамын кім оқысын?' },
    options: [
      { ru: 'Медведь', en: 'A bear', kk: 'Аю' },
      { ru: 'Сова', en: 'An owl', kk: 'Жапалақ' },
      { ru: 'Жираф', en: 'A giraffe', kk: 'Керік' },
      { ru: 'Пингвин', en: 'A penguin', kk: 'Пингвин' },
    ],
  },
  {
    id: 'time-museum',
    text: { ru: 'Что покажет музей нашего времени?', en: 'What will a museum of our time put on display?', kk: 'Біздің заманның музейіне не қойылады?' },
    options: [
      { ru: 'Зарядник', en: 'A charger', kk: 'Зарядтағыш' },
      { ru: 'Тапочки', en: 'Slippers', kk: 'Тәпішке' },
      { ru: 'Пульт', en: 'A remote', kk: 'Пульт' },
      { ru: 'Пакет', en: 'A plastic bag', kk: 'Пакет' },
    ],
  },
  {
    id: 'puddle-bridge',
    text: { ru: 'Из чего построить мост через лужу?', en: 'What would you build a bridge over a puddle from?', kk: 'Шалшықтан өтетін көпірді неден саламыз?' },
    options: [
      { ru: 'Из вафель', en: 'Waffles', kk: 'Вафлиден' },
      { ru: 'Из книг', en: 'Books', kk: 'Кітаптан' },
      { ru: 'Из подушек', en: 'Pillows', kk: 'Жастықтан' },
      { ru: 'Из лыж', en: 'Skis', kk: 'Шаңғыдан' },
    ],
  },
  {
    id: 'penguin-guest',
    text: { ru: 'Пингвин пришёл в гости. С чего начать?', en: 'A penguin comes to visit. What do you start with?', kk: 'Пингвин қонаққа келді. Неден бастайсың?' },
    options: [
      { ru: 'С мультика', en: 'A cartoon', kk: 'Мультфильмнен' },
      { ru: 'С чая', en: 'Some tea', kk: 'Шайдан' },
      { ru: 'С ванны', en: 'A bath', kk: 'Ваннадан' },
      { ru: 'С пазла', en: 'A puzzle', kk: 'Пазлдан' },
    ],
  },
  {
    id: 'life-button',
    text: { ru: 'Какой кнопки не хватает в жизни?', en: 'Which button is missing from real life?', kk: 'Өмірде қандай түйме жетіспейді?' },
    options: [
      { ru: 'Паузы', en: 'Pause', kk: 'Кідірту' },
      { ru: 'Повтора', en: 'Replay', kk: 'Қайталау' },
      { ru: 'Субтитров', en: 'Subtitles', kk: 'Субтитр' },
      { ru: 'Перемотки', en: 'Fast-forward', kk: 'Жылдамдату' },
    ],
  },
  {
    id: 'yard-monument',
    text: { ru: 'Чему поставить памятник во дворе?', en: 'What deserves a monument in the yard?', kk: 'Аулада ненің ескерткішін қоямыз?' },
    options: [
      { ru: 'Санкам', en: 'The sled', kk: 'Шананың' },
      { ru: 'Лавочке', en: 'The bench', kk: 'Орындықтың' },
      { ru: 'Качелям', en: 'The swing', kk: 'Әткеншектің' },
      { ru: 'Фонарю', en: 'The lamppost', kk: 'Шамның' },
    ],
  },
  {
    id: 'book-smell',
    text: { ru: 'Чем должны пахнуть новые книги?', en: 'What should new books smell like?', kk: 'Жаңа кітаптан ненің иісі шықсын?' },
    options: [
      { ru: 'Дождём', en: 'Rain', kk: 'Жаңбырдың' },
      { ru: 'Ванилью', en: 'Vanilla', kk: 'Ванильдің' },
      { ru: 'Лесом', en: 'A forest', kk: 'Орманның' },
      { ru: 'Апельсином', en: 'Oranges', kk: 'Апельсиннің' },
    ],
  },
  {
    id: 'snow-color',
    text: { ru: 'Какого цвета сделать снег на один день?', en: 'What color should snow be for one day?', kk: 'Қар бір күнге қандай түсті болсын?' },
    options: [
      { ru: 'Зелёного', en: 'Green', kk: 'Жасыл' },
      { ru: 'Розового', en: 'Pink', kk: 'Қызғылт' },
      { ru: 'Синего', en: 'Blue', kk: 'Көк' },
      { ru: 'Лилового', en: 'Purple', kk: 'Күлгін' },
    ],
  },
  {
    id: 'school-skill',
    text: { ru: 'Чему стоило учить в школе?', en: 'What should school have taught us?', kk: 'Мектепте нені үйрету керек еді?' },
    options: [
      { ru: 'Выбирать арбуз', en: 'Picking a watermelon', kk: 'Қарбыз таңдауды' },
      { ru: 'Складывать простыню', en: 'Folding a sheet', kk: 'Жайма бүктеуді' },
      { ru: 'Чинить молнию', en: 'Fixing a zipper', kk: 'Сыдырма жөндеуді' },
      { ru: 'Варить рис', en: 'Cooking rice', kk: 'Күріш пісіруді' },
    ],
  },
  {
    id: 'kettle-hum',
    text: { ru: 'О чём шумит чайник?', en: 'What is the kettle humming about?', kk: 'Шәйнек не туралы ызыңдайды?' },
    options: [
      { ru: 'О море', en: 'The sea', kk: 'Теңіз туралы' },
      { ru: 'О поездах', en: 'Trains', kk: 'Пойыз туралы' },
      { ru: 'О погоде', en: 'The weather', kk: 'Ауа райы туралы' },
      { ru: 'О тишине', en: 'Silence', kk: 'Тыныштық туралы' },
    ],
  },
  {
    id: 'cat-diary',
    text: { ru: 'Кот завёл дневник. О чём первая запись?', en: 'The cat starts a diary. What is the first entry about?', kk: 'Мысық күнделік бастады. Алғашқы жазбасы не туралы?' },
    options: [
      { ru: 'О птицах', en: 'Birds', kk: 'Құстар туралы' },
      { ru: 'О диване', en: 'The sofa', kk: 'Диван туралы' },
      { ru: 'О коробке', en: 'A box', kk: 'Қорап туралы' },
      { ru: 'О луне', en: 'The Moon', kk: 'Ай туралы' },
    ],
  },
  {
    id: 'hero-cape',
    text: { ru: 'Что супергерою надеть вместо плаща?', en: 'What should a superhero wear instead of a cape?', kk: 'Суперқаһарман плащтың орнына не жамылсын?' },
    options: [
      { ru: 'Плед', en: 'A blanket', kk: 'Көрпе' },
      { ru: 'Штору', en: 'A curtain', kk: 'Перде' },
      { ru: 'Гамак', en: 'A hammock', kk: 'Гамак' },
      { ru: 'Парашют', en: 'A parachute', kk: 'Парашют' },
    ],
  },
  {
    id: 'planet-name',
    text: { ru: 'Как назвать новую планету?', en: 'What should we name a new planet?', kk: 'Жаңа ғаламшарды қалай атаймыз?' },
    options: [
      { ru: 'Кнопка', en: 'Button', kk: 'Түйме' },
      { ru: 'Пельмень', en: 'Dumpling', kk: 'Тұшпара' },
      { ru: 'Тишина', en: 'Silence', kk: 'Тыныштық' },
      { ru: 'Вторник', en: 'Tuesday', kk: 'Сейсенбі' },
    ],
  },
  {
    id: 'kitchen-concert',
    text: { ru: 'На чём сыграть кухонный концерт?', en: 'What would you play in a kitchen concert?', kk: 'Ас үй концертін немен ойнаймыз?' },
    options: [
      { ru: 'На кастрюлях', en: 'Saucepans', kk: 'Кастрөлмен' },
      { ru: 'На ложках', en: 'Spoons', kk: 'Қасықпен' },
      { ru: 'На тёрке', en: 'A grater', kk: 'Үккішпен' },
      { ru: 'На банках', en: 'Jars', kk: 'Банкамен' },
    ],
  },
  {
    id: 'drawer-gnome',
    text: { ru: 'В тумбочке живёт гном. Чем он занят?', en: 'A gnome lives in your drawer. What is it doing?', kk: 'Тартпада гном тұрады. Ол не істеп отыр?' },
    options: [
      { ru: 'Вяжет шарф', en: 'Knitting a scarf', kk: 'Шарф тоқып отыр' },
      { ru: 'Читает сказки', en: 'Reading fairy tales', kk: 'Ертегі оқып отыр' },
      { ru: 'Чинит часы', en: 'Fixing a clock', kk: 'Сағат жөндеп отыр' },
      { ru: 'Печёт пирог', en: 'Baking a pie', kk: 'Бәліш пісіріп отыр' },
    ],
  },
  {
    id: 'city-flight',
    text: { ru: 'На чём полетишь над городом?', en: 'What would you fly over the city on?', kk: 'Қаланың үстімен немен ұшасың?' },
    options: [
      { ru: 'На облаке', en: 'A cloud', kk: 'Бұлтпен' },
      { ru: 'На зонте', en: 'An umbrella', kk: 'Қолшатырмен' },
      { ru: 'На ковре', en: 'A carpet', kk: 'Кілеммен' },
      { ru: 'На шариках', en: 'Balloons', kk: 'Шарлармен' },
    ],
  },
  {
    id: 'box-noise',
    text: { ru: 'Из коробки донёсся шорох. Кто там?', en: 'Something rustles in a box. Who is in there?', kk: 'Қораптан сыбдыр естілді. Ішінде кім бар?' },
    options: [
      { ru: 'Сверчок', en: 'A cricket', kk: 'Шырылдауық' },
      { ru: 'Хомяк', en: 'A hamster', kk: 'Атжалман' },
      { ru: 'Ёж', en: 'A hedgehog', kk: 'Кірпі' },
      { ru: 'Краб', en: 'A crab', kk: 'Теңіз шаяны' },
    ],
  },
  {
    id: 'moon-return',
    text: { ru: 'Что оставишь на Луне, чтобы вернуться?', en: 'What would you leave on the Moon so you can go back?', kk: 'Айға қайта бару үшін онда не қалдырасың?' },
    options: [
      { ru: 'Шарф', en: 'A scarf', kk: 'Шарф' },
      { ru: 'Кружку', en: 'A mug', kk: 'Кружка' },
      { ru: 'Книгу', en: 'A book', kk: 'Кітап' },
      { ru: 'Гитару', en: 'A guitar', kk: 'Гитара' },
    ],
  },
  {
    id: 'veggie-race',
    text: { ru: 'Какой овощ победит в забеге?', en: 'Which vegetable would win a race?', kk: 'Жарыста қай көкөніс озып келеді?' },
    options: [
      { ru: 'Огурец', en: 'The cucumber', kk: 'Қияр' },
      { ru: 'Репа', en: 'The turnip', kk: 'Шалқан' },
      { ru: 'Горошина', en: 'The pea', kk: 'Бұршақ' },
      { ru: 'Морковь', en: 'The carrot', kk: 'Сәбіз' },
    ],
  },
  {
    id: 'purple-light',
    text: { ru: 'Что значит лиловый сигнал светофора?', en: 'What does a purple traffic light mean?', kk: 'Бағдаршамның күлгін шамы нені білдіреді?' },
    options: [
      { ru: 'Спой', en: 'Sing', kk: 'Ән айт' },
      { ru: 'Станцуй', en: 'Dance', kk: 'Биле' },
      { ru: 'Помаши', en: 'Wave', kk: 'Қол бұлға' },
      { ru: 'Улыбнись', en: 'Smile', kk: 'Күлімде' },
    ],
  },
  {
    id: 'stone-age-ride',
    text: { ru: 'На чём поедешь в каменный век?', en: 'What would you ride into the Stone Age?', kk: 'Тас дәуіріне немен барасың?' },
    options: [
      { ru: 'На самокате', en: 'A scooter', kk: 'Самокатпен' },
      { ru: 'На тележке', en: 'A shopping cart', kk: 'Арбамен' },
      { ru: 'На санках', en: 'A sled', kk: 'Шанамен' },
      { ru: 'На диване', en: 'A sofa', kk: 'Диванмен' },
    ],
  },
  {
    id: 'dino-hobby',
    text: { ru: 'Динозавр ищет хобби. Что посоветуешь?', en: 'A dinosaur wants a hobby. What do you suggest?', kk: 'Динозавр хобби іздеп жүр. Не ұсынасың?' },
    options: [
      { ru: 'Сёрфинг', en: 'Surfing', kk: 'Серфинг' },
      { ru: 'Шахматы', en: 'Chess', kk: 'Шахмат' },
      { ru: 'Вязание', en: 'Knitting', kk: 'Тоқу' },
      { ru: 'Хор', en: 'A choir', kk: 'Хор' },
    ],
  },
  {
    id: 'extra-room',
    text: { ru: 'Дома появилась новая комната. Что там?', en: 'A new room appears in your home. What is in it?', kk: 'Үйде жаңа бөлме пайда болды. Онда не бар?' },
    options: [
      { ru: 'Оранжерея', en: 'A greenhouse', kk: 'Жылыжай' },
      { ru: 'Кинозал', en: 'A movie theater', kk: 'Кинозал' },
      { ru: 'Мастерская', en: 'A workshop', kk: 'Шеберхана' },
      { ru: 'Библиотека', en: 'A library', kk: 'Кітапхана' },
    ],
  },
  {
    id: 'sock-trip',
    text: { ru: 'Куда пропадают носки?', en: 'Where do missing socks go?', kk: 'Жоғалған шұлықтар қайда кетеді?' },
    options: [
      { ru: 'В космос', en: 'To space', kk: 'Ғарышқа' },
      { ru: 'В цирк', en: 'To the circus', kk: 'Циркке' },
      { ru: 'На море', en: 'To the beach', kk: 'Теңізге' },
      { ru: 'На праздник', en: 'To a party', kk: 'Мерекеге' },
    ],
  },
  {
    id: 'odd-rain',
    text: { ru: 'Какой дождь закажешь на завтра?', en: 'What should it rain tomorrow?', kk: 'Ертең аспаннан не жаусын?' },
    options: [
      { ru: 'Из конфетти', en: 'Confetti', kk: 'Конфетти' },
      { ru: 'Из попкорна', en: 'Popcorn', kk: 'Попкорн' },
      { ru: 'Из лепестков', en: 'Petals', kk: 'Гүл күлтесі' },
      { ru: 'Из пузырей', en: 'Bubbles', kk: 'Көпіршік' },
    ],
  },
  {
    id: 'extra-floor',
    text: { ru: 'Какой этаж добавить в каждый дом?', en: 'What kind of floor should every building have?', kk: 'Әр үйге қандай қабат қосамыз?' },
    options: [
      { ru: 'Летний', en: 'A summer one', kk: 'Жазғы' },
      { ru: 'Зимний', en: 'A winter one', kk: 'Қысқы' },
      { ru: 'Музыкальный', en: 'A musical one', kk: 'Әуенді' },
      { ru: 'Тихий', en: 'A quiet one', kk: 'Тыныш' },
    ],
  },
  {
    id: 'mitten-key',
    text: { ru: 'В варежке нашёлся ключ. Что он открывает?', en: 'You find a key in a mitten. What does it open?', kk: 'Қолғаптан кілт табылды. Ол нені ашады?' },
    options: [
      { ru: 'Сундук', en: 'A treasure chest', kk: 'Сандықты' },
      { ru: 'Калитку', en: 'A garden gate', kk: 'Қақпаны' },
      { ru: 'Шкатулку', en: 'A keepsake box', kk: 'Қобдишаны' },
      { ru: 'Башню', en: 'A tower', kk: 'Мұнараны' },
    ],
  },
  {
    id: 'night-tea',
    text: { ru: 'Кого позовёшь на чай в три часа ночи?', en: 'Who would you invite for tea at 3 a.m.?', kk: 'Түнгі үште кімді шайға шақырасың?' },
    options: [
      { ru: 'Сову', en: 'An owl', kk: 'Жапалақты' },
      { ru: 'Барсука', en: 'A badger', kk: 'Борсықты' },
      { ru: 'Летучую мышь', en: 'A bat', kk: 'Жарқанатты' },
      { ru: 'Ёжика', en: 'A hedgehog', kk: 'Кірпіні' },
    ],
  },
  {
    id: 'dropped-wand',
    text: { ru: 'Волшебная палочка упала. Что случилось?', en: 'A magic wand hits the floor. What happens?', kk: 'Сиқырлы таяқша түсіп кетті. Не болды?' },
    options: [
      { ru: 'Пошёл снег', en: 'It starts to snow', kk: 'Қар жауды' },
      { ru: 'Запел шкаф', en: 'The wardrobe sings', kk: 'Шкаф ән салды' },
      { ru: 'Ожил коврик', en: 'The rug wakes up', kk: 'Кілемше тірілді' },
      { ru: 'Погасла луна', en: 'The moon goes out', kk: 'Ай сөнді' },
    ],
  },
  {
    id: 'whale-question',
    text: { ru: 'О чём спросишь кита?', en: 'What would you ask a whale?', kk: 'Киттен не сұрайсың?' },
    options: [
      { ru: '«Там глубоко?»', en: '“Is it deep there?”', kk: '«Су терең бе?»' },
      { ru: '«Не скучно?»', en: '“Are you bored?”', kk: '«Іш пыспай ма?»' },
      { ru: '«Споёшь нам?»', en: '“Will you sing?”', kk: '«Ән саласың ба?»' },
      { ru: '«Куда плывёшь?»', en: '“Where are you going?”', kk: '«Қайда барасың?»' },
    ],
  },
  {
    id: 'pasta-shape',
    text: { ru: 'Какие макароны самые весёлые?', en: 'Which pasta shape is the most fun?', kk: 'Қай макарон ең көңілді?' },
    options: [
      { ru: 'Звёздочки', en: 'Stars', kk: 'Жұлдызша' },
      { ru: 'Бантики', en: 'Bows', kk: 'Көбелек' },
      { ru: 'Буквы', en: 'Letters', kk: 'Әріп' },
      { ru: 'Ракушки', en: 'Shells', kk: 'Бақалшақ' },
    ],
  },
  {
    id: 'fridge-night',
    text: { ru: 'Что делает холодильник по ночам?', en: 'What does a fridge do at night?', kk: 'Тоңазытқыш түнде не істейді?' },
    options: [
      { ru: 'Поёт', en: 'Sings songs', kk: 'Ән салады' },
      { ru: 'Мечтает', en: 'Daydreams', kk: 'Армандайды' },
      { ru: 'Считает сыр', en: 'Counts cheese', kk: 'Ірімшік санайды' },
      { ru: 'Танцует', en: 'Dances', kk: 'Билейді' },
    ],
  },
  {
    id: 'snowman-summer',
    text: { ru: 'Где снеговику провести лето?', en: 'Where should a snowman spend the summer?', kk: 'Аққала жазды қайда өткізсін?' },
    options: [
      { ru: 'В горах', en: 'In the mountains', kk: 'Тауда' },
      { ru: 'В морозилке', en: 'In a freezer', kk: 'Мұздатқышта' },
      { ru: 'На льдине', en: 'On an ice floe', kk: 'Мұз үстінде' },
      { ru: 'В пещере', en: 'In a cave', kk: 'Үңгірде' },
    ],
  },
  {
    id: 'cricket-concert',
    text: { ru: 'Где сверчкам дать концерт?', en: 'Where should the crickets hold a concert?', kk: 'Шырылдауықтар концертті қайда берсін?' },
    options: [
      { ru: 'В саду', en: 'In the garden', kk: 'Бақта' },
      { ru: 'На крыше', en: 'On the roof', kk: 'Шатырда' },
      { ru: 'В подвале', en: 'In the basement', kk: 'Жертөледе' },
      { ru: 'На мосту', en: 'On the bridge', kk: 'Көпірде' },
    ],
  },
  {
    id: 'backpack-bottom',
    text: { ru: 'Что всегда лежит на дне рюкзака?', en: 'What is always at the bottom of a backpack?', kk: 'Рюкзактың түбінде әрқашан не жатады?' },
    options: [
      { ru: 'Фантик', en: 'A wrapper', kk: 'Қаптама' },
      { ru: 'Скрепка', en: 'A paper clip', kk: 'Қыстырғыш' },
      { ru: 'Ручка', en: 'A pen', kk: 'Қалам' },
      { ru: 'Провод', en: 'A cable', kk: 'Сым' },
    ],
  },
  {
    id: 'detour',
    text: { ru: 'Ради чего стоит свернуть с дороги?', en: 'What is worth a detour?', kk: 'Не үшін жолдан бұрылуға болады?' },
    options: [
      { ru: 'Ради пекарни', en: 'A bakery', kk: 'Наубайхана үшін' },
      { ru: 'Ради кота', en: 'A cat', kk: 'Мысық үшін' },
      { ru: 'Ради книг', en: 'Books', kk: 'Кітап үшін' },
      { ru: 'Ради фонтана', en: 'A fountain', kk: 'Субұрқақ үшін' },
    ],
  },
  {
    id: 'better-alarm',
    text: { ru: 'Какой звук приятнее будильника?', en: 'Which sound beats an alarm clock?', kk: 'Қай дыбыс оятқыштан жағымды?' },
    options: [
      { ru: 'Шум дождя', en: 'Falling rain', kk: 'Жаңбыр сыбдыры' },
      { ru: 'Пение птиц', en: 'Birdsong', kk: 'Құс әні' },
      { ru: 'Плеск волн', en: 'Ocean waves', kk: 'Толқын дыбысы' },
      { ru: 'Шипение оладий', en: 'Frying pancakes', kk: 'Құймақ шыжылы' },
    ],
  },
  {
    id: 'dead-phone',
    text: { ru: 'Телефон сел, ты в очереди. Что сделаешь?', en: 'Your phone dies in a long line. What do you do?', kk: 'Кезекте телефон сөніп қалды. Не істейсің?' },
    options: [
      { ru: 'Посчитаю плитки', en: 'Count the tiles', kk: 'Плитка санаймын' },
      { ru: 'Прочту вывески', en: 'Read the signs', kk: 'Маңдайша оқимын' },
      { ru: 'Напою мелодию', en: 'Hum a tune', kk: 'Ән ыңылдаймын' },
      { ru: 'Сочиню сказку', en: 'Make up a story', kk: 'Ертегі шығарамын' },
    ],
  },
  {
    id: 'lost-remote',
    text: { ru: 'Где сначала искать пульт?', en: 'Where do you look for the remote first?', kk: 'Пультті алдымен қайдан іздейсің?' },
    options: [
      { ru: 'Под пледом', en: 'Under the blanket', kk: 'Көрпенің астынан' },
      { ru: 'За подушкой', en: 'Behind a cushion', kk: 'Жастықтың артынан' },
      { ru: 'На кухне', en: 'In the kitchen', kk: 'Ас үйден' },
      { ru: 'Под котом', en: 'Under the cat', kk: 'Мысықтың астынан' },
    ],
  },
  {
    id: 'first-snow',
    text: { ru: 'Выпал первый снег. Что сделаешь?', en: 'The first snow falls. What do you do?', kk: 'Алғашқы қар жауды. Не істейсің?' },
    options: [
      { ru: 'Слеплю снеговика', en: 'Build a snowman', kk: 'Аққала соғамын' },
      { ru: 'Сниму видео', en: 'Film a video', kk: 'Видео түсіремін' },
      { ru: 'Поймаю снежинку', en: 'Catch a snowflake', kk: 'Қар ұшқынын ұстаймын' },
      { ru: 'Пойду на горку', en: 'Go sledding', kk: 'Сырғанақ тебемін' },
    ],
  },
  {
    id: 'camping-flag',
    text: { ru: 'Что нарисуешь на флаге похода?', en: 'What would you draw on your camping flag?', kk: 'Жорық туына не саласың?' },
    options: [
      { ru: 'Ежа', en: 'A hedgehog', kk: 'Кірпі' },
      { ru: 'Котелок', en: 'A cooking pot', kk: 'Қазан' },
      { ru: 'Компас', en: 'A compass', kk: 'Компас' },
      { ru: 'Комету', en: 'A comet', kk: 'Комета' },
    ],
  },
  {
    id: 'game-piece',
    text: { ru: 'Какую фишку возьмёшь в настольной игре?', en: 'Which board game piece would you pick?', kk: 'Үстел ойынында қай фишканы аласың?' },
    options: [
      { ru: 'Кота', en: 'The cat', kk: 'Мысықты' },
      { ru: 'Ракету', en: 'The rocket', kk: 'Зымыранды' },
      { ru: 'Чайник', en: 'The teapot', kk: 'Шәйнекті' },
      { ru: 'Кактус', en: 'The cactus', kk: 'Кактусты' },
    ],
  },
  {
    id: 'urgent-invention',
    text: { ru: 'Что пора изобрести?', en: 'What should someone finally invent?', kk: 'Нені ойлап табатын кез келді?' },
    options: [
      { ru: 'Тихий пылесос', en: 'A silent vacuum', kk: 'Үнсіз шаңсорғышты' },
      { ru: 'Вечную ручку', en: 'An endless pen', kk: 'Таусылмас қаламды' },
      { ru: 'Летающий зонт', en: 'A flying umbrella', kk: 'Ұшатын қолшатырды' },
      { ru: 'Тёплую лавочку', en: 'A heated bench', kk: 'Жылы орындықты' },
    ],
  },
  {
    id: 'best-memoir',
    text: { ru: 'Какая вещь написала бы лучшие мемуары?', en: 'Which object would write the best memoir?', kk: 'Қай зат ең қызық естелік жазар еді?' },
    options: [
      { ru: 'Чемодан', en: 'A suitcase', kk: 'Чемодан' },
      { ru: 'Фонарь', en: 'A street lamp', kk: 'Көше шамы' },
      { ru: 'Диван', en: 'A sofa', kk: 'Диван' },
      { ru: 'Велосипед', en: 'A bicycle', kk: 'Велосипед' },
    ],
  },
  {
    id: 'hide-seek',
    text: { ru: 'Кто выиграет в прятки?', en: 'Who would win at hide-and-seek?', kk: 'Жасырынбақта кім ұтады?' },
    options: [
      { ru: 'Енот', en: 'The raccoon', kk: 'Жанат' },
      { ru: 'Лиса', en: 'The fox', kk: 'Түлкі' },
      { ru: 'Осьминог', en: 'The octopus', kk: 'Сегізаяқ' },
      { ru: 'Мышь', en: 'The mouse', kk: 'Тышқан' },
    ],
  },
  {
    id: 'animal-band',
    text: { ru: 'Кто споёт в звериной рок-группе?', en: 'Who should sing in an animal rock band?', kk: 'Жануарлардың рок-тобында кім ән салады?' },
    options: [
      { ru: 'Волк', en: 'The wolf', kk: 'Қасқыр' },
      { ru: 'Тюлень', en: 'The seal', kk: 'Итбалық' },
      { ru: 'Лягушка', en: 'The frog', kk: 'Бақа' },
      { ru: 'Чайка', en: 'The seagull', kk: 'Шағала' },
    ],
  },
  {
    id: 'new-holiday',
    text: { ru: 'Какой праздник добавить в календарь?', en: 'Which holiday should we add to the calendar?', kk: 'Күнтізбеге қандай мереке қосамыз?' },
    options: [
      { ru: 'День пледа', en: 'Blanket Day', kk: 'Көрпе күні' },
      { ru: 'День вафель', en: 'Waffle Day', kk: 'Вафли күні' },
      { ru: 'День луж', en: 'Puddle Day', kk: 'Шалшық күні' },
      { ru: 'День пижамы', en: 'Pajama Day', kk: 'Пижама күні' },
    ],
  },
  {
    id: 'cinema-seats',
    text: { ru: 'Что поставить в кинозал вместо кресел?', en: 'What should movie theaters have instead of seats?', kk: 'Кинозалға креслоның орнына не қоямыз?' },
    options: [
      { ru: 'Гамаки', en: 'Hammocks', kk: 'Гамак' },
      { ru: 'Качели', en: 'Swings', kk: 'Әткеншек' },
      { ru: 'Пуфики', en: 'Beanbags', kk: 'Пуфик' },
      { ru: 'Троны', en: 'Thrones', kk: 'Тақ' },
    ],
  },
  {
    id: 'fun-collection',
    text: { ru: 'Что веселее всего собирать?', en: 'What is the most fun to collect?', kk: 'Не жинаған ең қызық?' },
    options: [
      { ru: 'Ракушки', en: 'Seashells', kk: 'Бақалшақ' },
      { ru: 'Марки', en: 'Stamps', kk: 'Марка' },
      { ru: 'Магниты', en: 'Magnets', kk: 'Магнит' },
      { ru: 'Наклейки', en: 'Stickers', kk: 'Жапсырма' },
    ],
  },
  {
    id: 'bottle-message',
    text: { ru: 'Что напишешь в послании в бутылке?', en: 'What would you write in a message in a bottle?', kk: 'Бөтелкедегі хатқа не деп жазасың?' },
    options: [
      { ru: '«Привет всем»', en: '“Hi, everyone”', kk: '«Бәріңе сәлем»' },
      { ru: '«Как погода?»', en: '“How is the weather?”', kk: '«Ауа райы қалай?»' },
      { ru: '«Тут хорошо»', en: '“It is nice here”', kk: '«Мұнда жақсы»' },
      { ru: '«Жду ответа»', en: '“Please reply”', kk: '«Жауап күтемін»' },
    ],
  },
  {
    id: 'submarine-crew',
    text: { ru: 'Кого возьмёшь в экипаж подлодки?', en: 'Who would you pick for your submarine crew?', kk: 'Сүңгуір қайық экипажына кімді аласың?' },
    options: [
      { ru: 'Белку', en: 'A squirrel', kk: 'Тиінді' },
      { ru: 'Попугая', en: 'A parrot', kk: 'Тотыны' },
      { ru: 'Панду', en: 'A panda', kk: 'Панданы' },
      { ru: 'Хамелеона', en: 'A chameleon', kk: 'Хамелеонды' },
    ],
  },
  {
    id: 'blank-wall',
    text: { ru: 'Что сделаешь с пустой стеной?', en: 'What would you do with a blank wall?', kk: 'Бос қабырғаны не істейсің?' },
    options: [
      { ru: 'Нарисую кита', en: 'Paint a whale', kk: 'Кит саламын' },
      { ru: 'Повешу карту', en: 'Hang a map', kk: 'Карта ілемін' },
      { ru: 'Прибью полку', en: 'Put up a shelf', kk: 'Сөре қағамын' },
      { ru: 'Оставлю так', en: 'Leave it blank', kk: 'Солай қалдырамын' },
    ],
  },
  {
    id: 'walk-weather',
    text: { ru: 'Какую погоду включишь для прогулки?', en: 'What weather would you switch on for a walk?', kk: 'Серуенге қандай ауа райын қосасың?' },
    options: [
      { ru: 'Снегопад', en: 'Snowfall', kk: 'Жапалақ қар' },
      { ru: 'Туман', en: 'Thick fog', kk: 'Қою тұман' },
      { ru: 'Тёплый ветер', en: 'Warm breeze', kk: 'Жылы жел' },
      { ru: 'Мелкий дождь', en: 'Light rain', kk: 'Майда жаңбыр' },
    ],
  },
  {
    id: 'moon-made',
    text: { ru: 'Из чего сделана Луна?', en: 'What is the Moon made of?', kk: 'Ай неден жасалған?' },
    options: [
      { ru: 'Из мела', en: 'Chalk', kk: 'Бордан' },
      { ru: 'Из сахара', en: 'Sugar', kk: 'Қанттан' },
      { ru: 'Из ваты', en: 'Cotton', kk: 'Мақтадан' },
      { ru: 'Из зефира', en: 'Marshmallow', kk: 'Зефирден' },
    ],
  },
  {
    id: 'boat-name',
    text: { ru: 'Как назовёшь надувную лодку?', en: 'What would you name an inflatable boat?', kk: 'Үрлемелі қайықты қалай атайсың?' },
    options: [
      { ru: '«Титан»', en: 'Titan', kk: '«Алып»' },
      { ru: '«Ракета»', en: 'Rocket', kk: '«Зымыран»' },
      { ru: '«Пончик»', en: 'Donut', kk: '«Тоқаш»' },
      { ru: '«Ураган»', en: 'Hurricane', kk: '«Дауыл»' },
    ],
  },
  {
    id: 'sleepless-lion',
    text: { ru: 'Лев не может уснуть. Как поможешь?', en: 'A lion cannot sleep. How do you help?', kk: 'Арыстан ұйықтай алмай жатыр. Не істейсің?' },
    options: [
      { ru: 'Спою песню', en: 'Sing a song', kk: 'Ән айтамын' },
      { ru: 'Дам подушку', en: 'Bring a pillow', kk: 'Жастық беремін' },
      { ru: 'Посчитаю овец', en: 'Count sheep', kk: 'Қой санаймын' },
      { ru: 'Почитаю вслух', en: 'Read aloud', kk: 'Дауыстап оқимын' },
    ],
  },
  {
    id: 'snail-housewarming',
    text: { ru: 'Что подаришь улитке на новоселье?', en: 'What would you bring to a snail’s housewarming?', kk: 'Ұлудың қоныстойына не апарасың?' },
    options: [
      { ru: 'Коврик', en: 'A doormat', kk: 'Кілемше' },
      { ru: 'Торт', en: 'A cake', kk: 'Торт' },
      { ru: 'Звонок', en: 'A doorbell', kk: 'Қоңырау' },
      { ru: 'Лампу', en: 'A lamp', kk: 'Шам' },
    ],
  },
  {
    id: 'giraffe-wind',
    text: { ru: 'Чем закрыть жирафа от ветра?', en: 'What would you use to keep the wind off a giraffe?', kk: 'Керікті желден немен қорғайсың?' },
    options: [
      { ru: 'Шарфом', en: 'A scarf', kk: 'Шарфпен' },
      { ru: 'Забором', en: 'A fence', kk: 'Дуалмен' },
      { ru: 'Палаткой', en: 'A tent', kk: 'Шатырмен' },
      { ru: 'Парусом', en: 'A sail', kk: 'Желкенмен' },
    ],
  },
  {
    id: 'mars-trip',
    text: { ru: 'Чем займёшься по дороге на Марс?', en: 'What would you do on the way to Mars?', kk: 'Марсқа дейін жолда немен айналысасың?' },
    options: [
      { ru: 'Вязанием', en: 'Knit', kk: 'Тоқумен' },
      { ru: 'Пением', en: 'Sing', kk: 'Ән салумен' },
      { ru: 'Рисованием', en: 'Draw', kk: 'Сурет салумен' },
      { ru: 'Чтением', en: 'Read', kk: 'Кітап оқумен' },
    ],
  },
  {
    id: 'under-hill',
    text: { ru: 'Что спрятано под холмом?', en: 'What is hidden under the hill?', kk: 'Төбенің астында не жасырылған?' },
    options: [
      { ru: 'Дракон', en: 'A dragon', kk: 'Айдаһар' },
      { ru: 'Библиотека', en: 'A library', kk: 'Кітапхана' },
      { ru: 'Метро', en: 'A subway', kk: 'Метро' },
      { ru: 'Озеро', en: 'A lake', kk: 'Көл' },
    ],
  },
];

module.exports = { QUESTIONS };
