'use strict';

// `text` is the start of a phrase, everything else continues it in the same language
// `starters` open an answer for a stuck guest, `words` are the hints, `ready` are finished answers
// a final has up to six writers: the first four who are silent get a ready answer, the rest are skipped
// an answer from another prompt does not fit, each one is written for its own phrase
const PROMPTS = [
  {
    id: 'fridge-night',
    text: { ru: 'Ночью холодильник тихо говорит сыру…', en: 'At night the fridge quietly tells the cheese…', kk: 'Түнде тоңазытқыш ірімшікке сыбырлайды…' },
    starters: {
      ru: ['я всё видел, и', 'держись, утром придёт'],
      en: ['I saw everything, and', 'hold on, by morning'],
      kk: ['мен бәрін көрдім,', 'шыда, таңертең'],
    },
    words: {
      ru: ['полка', 'свет', 'дверца', 'кефир', 'тайна', 'хозяин'],
      en: ['shelf', 'light', 'door', 'pickle', 'secret', 'midnight'],
      kk: ['сөре', 'жарық', 'есік', 'айран', 'құпия', 'түн'],
    },
    ready: [
      { ru: 'свет гаснет, а мы остаёмся', en: 'the light goes out, but we remain', kk: 'шам сөнеді, ал біз қаламыз' },
      { ru: 'тебя опять выбрали, крепись', en: 'they picked you again, be brave', kk: 'тағы сені таңдады, мықты бол' },
      { ru: 'прячься за капусту, туда никто не смотрит', en: 'hide behind the cabbage, nobody looks there', kk: 'қырыққабаттың артына тығыл, оған ешкім қарамайды' },
      { ru: 'тот йогурт живёт здесь дольше меня', en: 'that yogurt has lived here longer than me', kk: 'анау йогурт мұнда менен көп тұрды' },
    ],
  },
  {
    id: 'elevator-stuck',
    text: { ru: 'Лифт застрял между этажами и попросил…', en: 'The elevator stopped between floors and asked for…', kk: 'Лифт екі қабаттың арасында тұрып алып, өтінді…' },
    starters: {
      ru: ['чтобы все хором', 'хотя бы пять минут'],
      en: ['just five minutes of', 'someone to finally'],
      kk: ['бәріңіз қосылып', 'тым болмаса бес минут'],
    },
    words: {
      ru: ['кнопка', 'зеркало', 'этаж', 'музыка', 'тишина', 'диспетчер'],
      en: ['button', 'mirror', 'floor', 'music', 'silence', 'stairs'],
      kk: ['түйме', 'айна', 'қабат', 'әуен', 'тыныштық', 'баспалдақ'],
    },
    ready: [
      { ru: 'рассказать, что там, на улице', en: 'some news from outside', kk: 'далада не болып жатқанын айтыңдаршы' },
      { ru: 'не нажимать, ему щекотно', en: 'a break from the button pushing, it tickles', kk: 'түймені баспаңдар, қытығым келеді' },
      { ru: 'хоть раз спросить, куда хочет он', en: 'someone to ask where it wants to go', kk: 'менің қайда барғым келетінін де сұраңдар' },
      { ru: 'познакомить его с эскалатором', en: 'an introduction to the escalator', kk: 'мені эскалатормен таныстырыңдар' },
    ],
  },
  {
    id: 'socks-escape',
    text: { ru: 'Второй носок не потерялся, он…', en: 'The missing sock isn\'t lost, it…', kk: 'Шұлықтың сыңары жоғалған жоқ, ол…' },
    starters: {
      ru: ['просто переехал к', 'уже год живёт'],
      en: ['just moved in with', 'has spent a year'],
      kk: ['жай ғана көшіп кетті', 'бір жылдан бері'],
    },
    words: {
      ru: ['барабан', 'пара', 'свобода', 'ящик', 'письмо', 'море'],
      en: ['dryer', 'pair', 'freedom', 'drawer', 'postcard', 'beach'],
      kk: ['жұп', 'бостандық', 'тартпа', 'хат', 'теңіз', 'кір'],
    },
    ready: [
      { ru: 'нашёл пару по любви', en: 'found a match it actually likes', kk: 'жүрегі қалаған жұбын тапты' },
      { ru: 'работает варежкой в другом городе', en: 'works as a mitten in another city', kk: 'басқа қалада қолғап болып істейді' },
      { ru: 'ждёт, пока ты извинишься перед первым', en: 'is waiting for you to apologize to the left one', kk: 'сенің кешірім сұрағаныңды күтіп жүр' },
      { ru: 'вышел на сушке и не вернулся', en: 'got off at the spin cycle and never came back', kk: 'кір жайғанда қашып шықты' },
    ],
  },
  {
    id: 'moon-review',
    text: { ru: 'Луна оставила отзыв о Земле…', en: 'The moon left a review of Earth…', kk: 'Ай Жер туралы пікір қалдырды…' },
    starters: {
      ru: ['вид хороший, но', 'приходила ночью, а там'],
      en: ['nice view, but', 'I came by at night and'],
      kk: ['көрінісі жақсы, бірақ', 'түнде келсем,'],
    },
    words: {
      ru: ['звезда', 'ночь', 'океан', 'собака', 'фонарь', 'соседи'],
      en: ['star', 'night', 'ocean', 'dog', 'streetlight', 'neighbors'],
      kk: ['жұлдыз', 'түн', 'мұхит', 'ит', 'шам', 'көрші'],
    },
    ready: [
      { ru: 'шумно, зато собаки поют мне лично', en: 'noisy, but the dogs sing just for me', kk: 'шу көп, есесіне иттер маған ән салады' },
      { ru: 'кручусь рядом давно, внутрь не зовут', en: 'been circling for ages, still not invited in', kk: 'қашаннан айналып жүрмін, үйге шақырмайды' },
      { ru: 'приливы делаю я, а хвалят море', en: 'I do the tides and the sea gets the credit', kk: 'суды көтеретін мен, мақтау теңізге кетеді' },
      { ru: 'одного гостя запомнила, он прыгал', en: 'one visitor came by once and mostly jumped', kk: 'бір рет қонақ келді, секіре берді' },
    ],
  },
  {
    id: 'cat-meeting',
    text: { ru: 'Кот провёл собрание и объявил, что с понедельника…', en: 'The cat held a meeting and announced that from Monday…', kk: 'Мысық жиналыс өткізіп, дүйсенбіден бастап былай деді…' },
    starters: {
      ru: ['все двери', 'никто больше не'],
      en: ['all doors', 'nobody may'],
      kk: ['барлық есік', 'енді ешкім'],
    },
    words: {
      ru: ['миска', 'подоконник', 'клубок', 'шкаф', 'тишина', 'коробка'],
      en: ['bowl', 'windowsill', 'yarn', 'box', 'silence', 'vase'],
      kk: ['табақ', 'терезе', 'жіп', 'қорап', 'тыныштық', 'шкаф'],
    },
    ready: [
      { ru: 'коробки сначала осматривает он', en: 'all boxes go through him first', kk: 'қорапты алдымен мен тексеремін' },
      { ru: 'диван переходит в его управление', en: 'the sofa is under new management', kk: 'диван менің қарамағыма өтеді' },
      { ru: 'обед начинается, когда он посмотрит', en: 'dinner starts when he stares', kk: 'мен қарасам, түскі ас басталды деген сөз' },
      { ru: 'будильник отменён, есть лапа', en: 'alarms are canceled, there will be a paw', kk: 'оятқыш керек емес, табаным бар' },
    ],
  },
  {
    id: 'ghost-flat',
    text: { ru: 'Привидение съехало из квартиры, потому что…', en: 'The ghost moved out of the apartment because…', kk: 'Елес пәтерден көшіп кетті, өйткені…' },
    starters: {
      ru: ['соседи сверху', 'ночью там'],
      en: ['the upstairs neighbors', 'at night there was'],
      kk: ['жоғарғы көршілер', 'түнде ол жақта'],
    },
    words: {
      ru: ['паркет', 'цепь', 'ремонт', 'скрип', 'чемодан', 'шторы'],
      en: ['floorboard', 'chain', 'drill', 'creak', 'suitcase', 'curtain'],
      kk: ['еден', 'шынжыр', 'жөндеу', 'сықыр', 'чемодан', 'перде'],
    },
    ready: [
      { ru: 'устало пугать тех, кто не отрывается от телефона', en: 'nobody looked up from their phone', kk: 'телефоннан бас көтермейтіндерді қорқыту қиын' },
      { ru: 'само стало бояться дрели', en: 'the neighbor\'s drill was scarier', kk: 'көршінің бұрғысынан өзі қорқатын болды' },
      { ru: 'жильцы начали здороваться и звать к чаю', en: 'the tenants started saving it a cup of tea', kk: 'тұрғындар амандасып, шайға шақыра бастады' },
      { ru: 'в шкафу не осталось места от зимних вещей', en: 'the closet was full of winter coats', kk: 'шкафта қысқы киімнен орын қалмады' },
    ],
  },
  {
    id: 'museum-everyday',
    text: { ru: 'В музее будущего под стеклом лежит…', en: 'In the museum of the future, under glass, lies…', kk: 'Болашақ мұражайында шыны астында жатқан зат…' },
    starters: {
      ru: ['последний в мире', 'загадочный предмет:'],
      en: ['the world\'s last', 'a mysterious object:'],
      kk: ['әлемдегі соңғы', 'жұмбақ нәрсе:'],
    },
    words: {
      ru: ['табличка', 'экскурсия', 'пыль', 'зарядка', 'пульт', 'пакет'],
      en: ['label', 'tour', 'dust', 'charger', 'remote', 'bag'],
      kk: ['тақтайша', 'экскурсия', 'шаң', 'қуаттағыш', 'пульт', 'пакет'],
    },
    ready: [
      { ru: 'пакет с пакетами, полная коллекция', en: 'a bag full of bags, complete collection', kk: 'іші пакетке толы пакет, толық жинақ' },
      { ru: 'провод, который ни к чему не подошёл', en: 'a cable that never fit anything', kk: 'ешқайда сәйкес келмеген сым' },
      { ru: 'пульт, найденный с первого раза', en: 'a remote that was found on the first try', kk: 'бірден табылған пульт' },
      { ru: 'контейнер, у которого нашлась крышка', en: 'a container that still has its lid', kk: 'қақпағы жоғалмаған контейнер' },
    ],
  },
  {
    id: 'umbrella-life',
    text: { ru: 'Зонт мечтает хотя бы раз…', en: 'An umbrella dreams of just once…', kk: 'Қолшатырдың бір арманы бар…' },
    starters: {
      ru: ['остаться дома, когда', 'увидеть'],
      en: ['staying home while', 'getting to see'],
      kk: ['үйде қалып,', 'бір күн болса да'],
    },
    words: {
      ru: ['дождь', 'солнце', 'трамвай', 'крючок', 'ветер', 'лужа'],
      en: ['rain', 'sunshine', 'bus', 'hook', 'wind', 'puddle'],
      kk: ['жаңбыр', 'күн', 'автобус', 'ілгіш', 'жел', 'шалшық'],
    },
    ready: [
      { ru: 'вернуться с хозяином, а не с трамваем', en: 'going home with its owner instead of the bus', kk: 'автобуста емес, иесімен үйге қайту' },
      { ru: 'побывать на пляже в хорошую погоду', en: 'having a nice day out in nice weather', kk: 'жағажайға ашық күні бару' },
      { ru: 'раскрыться как личность', en: 'opening up about its feelings', kk: 'өзі ашылып, бар сырын айту' },
      { ru: 'улететь по-настоящему, как в кино', en: 'flying off properly, like in the movies', kk: 'кинодағыдай шынымен ұшып кету' },
    ],
  },
  {
    id: 'snail-express',
    text: { ru: 'Улитка открыла курьерскую службу. На сайте написано…', en: 'A snail started a courier service. The website says…', kk: 'Ұлу жеткізу қызметін ашты. Сайтында былай жазылған…' },
    starters: {
      ru: ['ваш заказ уже', 'мы гордимся тем, что'],
      en: ['your order is already', 'we are proud that'],
      kk: ['тапсырысыңыз қазір', 'біздің мақтанышымыз:'],
    },
    words: {
      ru: ['дорожка', 'лист', 'панцирь', 'посылка', 'дождь', 'звонок'],
      en: ['path', 'leaf', 'shell', 'parcel', 'rain', 'doorbell'],
      kk: ['жол', 'жапырақ', 'бақалшақ', 'сәлемдеме', 'жаңбыр', 'қоңырау'],
    },
    ready: [
      { ru: 'доставим внукам прямо в руки', en: 'we deliver straight to your grandchildren', kk: 'тапсырысты немереңіздің қолына береміз' },
      { ru: 'курьер выехал, не ждите сегодня', en: 'your courier has left, please don\'t wait up', kk: 'курьер шықты, бүгін күтпеңіз' },
      { ru: 'пицца приедет холодной, но мудрой', en: 'your pizza will arrive cold but wise', kk: 'пицца суып жетеді, бірақ ақылы кіреді' },
      { ru: 'свой дом всегда с собой, переночуем у двери', en: 'we bring our own house and can sleep at your door', kk: 'үйіміз арқамызда, есігіңіздің алдына қона саламыз' },
    ],
  },
  {
    id: 'houseplant-diary',
    text: { ru: 'Из дневника комнатного цветка: сегодня…', en: 'From a houseplant\'s diary: today…', kk: 'Бөлме гүлінің күнделігінен: бүгін…' },
    starters: {
      ru: ['она снова', 'я впервые'],
      en: ['she once again', 'for the first time I'],
      kk: ['ол тағы да', 'мен бірінші рет'],
    },
    words: {
      ru: ['лейка', 'окно', 'горшок', 'тень', 'лист', 'отпуск'],
      en: ['watering can', 'window', 'pot', 'shade', 'leaf', 'vacation'],
      kk: ['су', 'терезе', 'құмыра', 'көлеңке', 'жапырақ', 'демалыс'],
    },
    ready: [
      { ru: 'пересох ради внимания, сработало', en: 'I drooped for attention and it worked', kk: 'назар аударсын деп солып едім, көмектесті' },
      { ru: 'опять полили чаем, не могу уснуть', en: 'they gave me cold tea again, can\'t sleep', kk: 'маған тағы шай құйды, ұйқым қашты' },
      { ru: 'новый лист показал всем, заметила муха', en: 'I showed off my new leaf and only a fly noticed', kk: 'жаңа жапырағымды тек шыбын байқады' },
      { ru: 'хозяева в отпуске, начинаю новую жизнь', en: 'the owners left on vacation, so I begin again', kk: 'иелерім демалысқа кетті, жаңа өмір бастаймын' },
    ],
  },
  {
    id: 'alarm-clock',
    text: { ru: 'Будильник признался, что каждое утро…', en: 'The alarm clock admitted that every morning it…', kk: 'Оятқыштың мойындауынша, ол күн сайын таңертең…' },
    starters: {
      ru: ['сам еле', 'втайне надеется'],
      en: ['can barely', 'secretly hopes'],
      kk: ['өзі әрең', 'іштей үміттенеді:'],
    },
    words: {
      ru: ['подушка', 'кнопка', 'шторы', 'кофе', 'петух', 'понедельник'],
      en: ['pillow', 'button', 'curtains', 'coffee', 'rooster', 'Monday'],
      kk: ['жастық', 'түйме', 'перде', 'кофе', 'қораз', 'дүйсенбі'],
    },
    ready: [
      { ru: 'звонит из вредности, а не по расписанию', en: 'rings out of spite, not on schedule', kk: 'кестемен емес, қырсыққанынан шырылдайды' },
      { ru: 'принимает «ещё пять минут» на свой счёт', en: 'takes "five more minutes" personally', kk: '«тағы бес минут» дегенді көңіліне алады' },
      { ru: 'завидует выходным больше всех', en: 'envies weekends more than anyone', kk: 'демалыс күндерге бәрінен қатты қызығады' },
      { ru: 'ставит себе другой будильник', en: 'has to be woken by another alarm clock', kk: 'өзі басқа оятқышпен оянады' },
    ],
  },
  {
    id: 'yeti-photo',
    text: { ru: 'Снежный человек объяснил, почему все его фото размытые…', en: 'Bigfoot explained why all his photos are blurry…', kk: 'Қар адамы суреттерінің неге бұлыңғыр екенін түсіндірді…' },
    starters: {
      ru: ['фотограф каждый раз', 'дело в том, что'],
      en: ['the photographer always', 'the thing is,'],
      kk: ['фотограф үнемі', 'мәселе мынада:'],
    },
    words: {
      ru: ['лес', 'камера', 'сугроб', 'след', 'турист', 'поза'],
      en: ['forest', 'camera', 'snow', 'footprint', 'hiker', 'pose'],
      kk: ['орман', 'камера', 'қар', 'із', 'турист', 'сурет'],
    },
    ready: [
      { ru: 'я вежливо машу, а они бегут', en: 'I wave politely and they start running', kk: 'мен қол бұлғаймын, олар қашады' },
      { ru: 'чёткие я прошу удалить', en: 'I ask them to delete the sharp ones', kk: 'анық шыққанын өшіртіп тастаймын' },
      { ru: 'это не фото, это я такой', en: 'the photos are fine, I\'m the blurry one', kk: 'сурет дұрыс, бұлыңғыр мен өзіммін' },
      { ru: 'никто не говорит «улыбочку»', en: 'nobody ever says "cheese"', kk: 'ешкім «күлімде» деп айтпайды' },
    ],
  },
  {
    id: 'gps-tired',
    text: { ru: 'Навигатор обиделся и теперь ведёт нас…', en: 'The navigator took offense and now leads us…', kk: 'Навигатор өкпелеп қалды, енді бізді апаратын жері…' },
    starters: {
      ru: ['прямо к', 'только через'],
      en: ['straight to', 'only through'],
      kk: ['тура', 'тек қана'],
    },
    words: {
      ru: ['поворот', 'мост', 'тупик', 'пробка', 'голос', 'карта'],
      en: ['turn', 'bridge', 'dead end', 'traffic', 'voice', 'map'],
      kk: ['бұрылыс', 'көпір', 'тұйық', 'кептеліс', 'дауыс', 'карта'],
    },
    ready: [
      { ru: 'туда, где сам давно мечтал побывать', en: 'to places it has always wanted to see', kk: 'өзі көптен көргісі келіп жүрген қала' },
      { ru: 'кругами, пока кто-нибудь не извинится', en: 'around in circles until somebody apologizes', kk: 'біреу кешірім сұрағанша айналма жол' },
      { ru: 'за соседней машиной, там ему говорят спасибо', en: 'behind another car, they say thank you in there', kk: 'көрші көліктің соңы, онда рақмет айтады екен' },
      { ru: 'на завод, знакомиться с мамой', en: 'to the factory, to meet its mother', kk: 'зауыт, анасымен таныстырмақшы' },
    ],
  },
  {
    id: 'wizard-intern',
    text: { ru: 'Волшебник на испытательном сроке случайно превратил принтер…', en: 'A trainee wizard accidentally turned the printer into…', kk: 'Тәжірибесі аз сиқыршы принтерді байқамай мынаған айналдырды…' },
    starters: {
      ru: ['в большую', 'обратно в'],
      en: ['a very large', 'the only'],
      kk: ['үлкен бір', 'қайтадан'],
    },
    words: {
      ru: ['палочка', 'бумага', 'лягушка', 'картридж', 'искра', 'шляпа'],
      en: ['wand', 'paper', 'frog', 'cartridge', 'spark', 'hat'],
      kk: ['таяқша', 'қағаз', 'бақа', 'бояу', 'ұшқын', 'қалпақ'],
    },
    ready: [
      { ru: 'в дракона, но бумагу он жуёт так же', en: 'a dragon, and it still jams on page two', kk: 'айдаһарға, бірақ қағазды бұрынғыдай шайнайды' },
      { ru: 'в лес, из которого делали бумагу', en: 'the forest the paper came from', kk: 'қағаз жасалған орманға' },
      { ru: 'в принтер, который работает, все испугались', en: 'a printer that works, and everyone screamed', kk: 'жұмыс істейтін принтерге, бәрі шошыды' },
      { ru: 'в голубя, теперь письма доходят', en: 'a pigeon, and now the letters arrive', kk: 'көгершінге, енді хат жететін болды' },
    ],
  },
  {
    id: 'pigeon-tour',
    text: { ru: 'Голубь водит экскурсии по площади и всегда говорит…', en: 'A pigeon gives tours of the square and always says…', kk: 'Көгершін алаңда экскурсия жүргізіп, үнемі айтады…' },
    starters: {
      ru: ['посмотрите налево, там', 'а вот здесь однажды'],
      en: ['on your left you\'ll see', 'right here, one day,'],
      kk: ['сол жаққа қараңыздар,', 'дәл осы жерде бірде'],
    },
    words: {
      ru: ['крошка', 'памятник', 'фонтан', 'скамейка', 'семечки', 'крыша'],
      en: ['crumb', 'statue', 'fountain', 'bench', 'seeds', 'roof'],
      kk: ['нан', 'ескерткіш', 'субұрқақ', 'орындық', 'шемішке', 'шатыр'],
    },
    ready: [
      { ru: 'на этой скамейке в мае уронили целую булку', en: 'on this bench, one May, a whole bun was dropped', kk: 'осы орындықта мамырда бүтін тоқаш құлаған' },
      { ru: 'памятник поставили, чтобы мне было где сидеть', en: 'the statue was built so I could sit down', kk: 'ескерткішті мен отыратын жер болсын деп қойған' },
      { ru: 'руками не трогать, ногами не топать', en: 'no touching, no stomping', kk: 'қолмен ұстамаңыз, аяқпен тепсінбеңіз' },
      { ru: 'дальше пешком, летать лень', en: 'we\'ll walk from here, flying is a bother', kk: 'ары қарай жаяу жүреміз, ұшуға ерініп тұрмын' },
    ],
  },
  {
    id: 'mammoth-back',
    text: { ru: 'Мамонта оживили, и он первым делом спросил…', en: 'They brought back a mammoth, and the first thing it asked was…', kk: 'Мамонтты тірілтіп еді, ол бірден сұрады…' },
    starters: {
      ru: ['где тут', 'кто съел'],
      en: ['where can I', 'who ate'],
      kk: ['мұнда қай жерде', 'кім жеп қойды'],
    },
    words: {
      ru: ['лёд', 'хобот', 'шуба', 'трава', 'пещера', 'вентилятор'],
      en: ['ice', 'trunk', 'coat', 'grass', 'cave', 'fan'],
      kk: ['мұз', 'тұмсық', 'тон', 'шөп', 'үңгір', 'желдеткіш'],
    },
    ready: [
      { ru: 'кто выключил зиму', en: 'who turned off the winter', kk: 'қысты кім өшіріп тастады' },
      { ru: 'почему слон ходит без шубы', en: 'why the elephant goes out without a coat', kk: 'піл неге тонсыз жүр' },
      { ru: 'кто всё это время присматривал за ледником', en: 'who had been looking after its glacier', kk: 'мұздығыма кім қарап жүрді' },
      { ru: 'нельзя ли обратно, там было тихо', en: 'to go back, because it was quieter there', kk: 'қайтып кетсем бола ма, ол жақ тыныш еді' },
    ],
  },
  {
    id: 'soup-letters',
    text: { ru: 'В буквенном супе вдруг сложилось слово…', en: 'The alphabet soup suddenly spelled out…', kk: 'Әріп салған сорпада кенет мынадай сөз шықты…' },
    starters: {
      ru: ['а потом ещё', 'и все поняли, что'],
      en: ['and then also', 'and everyone realized'],
      kk: ['содан кейін тағы', 'сонда бәрі түсінді:'],
    },
    words: {
      ru: ['ложка', 'буква', 'лапша', 'тарелка', 'намёк', 'добавка'],
      en: ['spoon', 'letter', 'noodle', 'bowl', 'hint', 'seconds'],
      kk: ['қасық', 'әріп', 'кеспе', 'тәрелке', 'ишара', 'қосымша'],
    },
    ready: [
      { ru: '«помешай», суп любит порядок', en: '"stir me", because it likes things neat', kk: '«араластыр», сорпа тәртіпті ұнатады' },
      { ru: '«опять», и ложка всё поняла', en: '"again?", and the spoon understood', kk: '«тағы ма», қасық бәрін түсінді' },
      { ru: '«ау», и на дне кто-то откликнулся', en: '"hello", and something at the bottom said hi', kk: '«ау», түбінен біреу жауап берді' },
      { ru: '«спасибк», одной буквы не хватило', en: '"thnk you", since someone ate the A', kk: '«рақме», бір әрпін біреу жеп қойыпты' },
    ],
  },
  {
    id: 'robot-dance',
    text: { ru: 'Робот научился танцевать, но теперь…', en: 'The robot learned to dance, but now it…', kk: 'Робот билеуді үйренді, бірақ енді…' },
    starters: {
      ru: ['каждый раз, когда', 'никак не'],
      en: ['keeps', 'refuses to'],
      kk: ['әр жолы', 'еш тоқтамай'],
    },
    words: {
      ru: ['шуруп', 'ритм', 'батарейка', 'колено', 'музыка', 'зеркало'],
      en: ['screw', 'rhythm', 'battery', 'knee', 'music', 'mirror'],
      kk: ['бұранда', 'ырғақ', 'батарея', 'тізе', 'музыка', 'айна'],
    },
    ready: [
      { ru: 'заряжается только под вальс', en: 'only charges to a waltz', kk: 'тек вальспен қуатталады' },
      { ru: 'зовёт на медленный танец кофеварку', en: 'keeps asking the coffee maker for a slow dance', kk: 'баяу биге кофеқайнатқышты шақырады' },
      { ru: 'после припева уходит обновляться', en: 'leaves for an update after every chorus', kk: 'әр қайырмадан кейін жаңартуға кетіп қалады' },
      { ru: 'просит звать его по сценическому имени', en: 'answers only to its stage name', kk: 'сахналық атымен ғана шақыртады' },
    ],
  },
  {
    id: 'bear-wakes',
    text: { ru: 'Медведь проснулся в марте и увидел…', en: 'The bear woke up in March and found…', kk: 'Аю наурызда оянып, көргені…' },
    starters: {
      ru: ['что соседи', 'под дверью'],
      en: ['that the neighbors', 'under the door'],
      kk: ['көршілері', 'есіктің алдында'],
    },
    words: {
      ru: ['берлога', 'сугроб', 'мёд', 'весна', 'записка', 'одеяло'],
      en: ['den', 'snow', 'honey', 'spring', 'note', 'blanket'],
      kk: ['апан', 'қар', 'бал', 'көктем', 'хат', 'көрпе'],
    },
    ready: [
      { ru: 'что подписка на мёд закончилась', en: 'that his honey subscription had run out', kk: 'бал жазылымының мерзімі бітіп қалыпты' },
      { ru: 'три тысячи сообщений в лесном чате', en: 'three thousand messages in the forest chat', kk: 'орман чатында үш мың хабарлама тұр' },
      { ru: 'чужие тапки у входа в берлогу', en: 'somebody else\'s slippers by the den', kk: 'апанның аузында бөтен тәпішке жатыр' },
      { ru: 'что лёг спать с включённым чайником', en: 'he had left the kettle on since November', kk: 'шәйнек күзден бері қосулы қалыпты' },
    ],
  },
  {
    id: 'weather-forecast',
    text: { ru: 'Самый честный прогноз погоды: завтра…', en: 'The most honest weather forecast: tomorrow…', kk: 'Ең шыншыл ауа райы болжамы: ертең…' },
    starters: {
      ru: ['возможно,', 'берите с собой'],
      en: ['possibly', 'be sure to take'],
      kk: ['мүмкін,', 'өзіңізбен бірге'],
    },
    words: {
      ru: ['облако', 'зонт', 'ветер', 'солнце', 'шапка', 'окно'],
      en: ['cloud', 'umbrella', 'wind', 'sunshine', 'hat', 'window'],
      kk: ['бұлт', 'қолшатыр', 'жел', 'күн', 'бөрік', 'терезе'],
    },
    ready: [
      { ru: 'высуньте руку и расскажите нам', en: 'stick your hand out and let us know', kk: 'қолыңызды терезеден шығарып, бізге айтыңыз' },
      { ru: 'дождь начнётся, как только вымоете окна', en: 'it will rain once you\'ve washed the windows', kk: 'терезе жусаңыз, бірден жаңбыр жауады' },
      { ru: 'будет погода, это мы гарантируем', en: 'there will be weather, that we guarantee', kk: 'ауа райы болады, оған кепілдік береміз' },
      { ru: 'утром зима, в обед лето, шапку носите в руках', en: 'winter at breakfast, summer by lunch, carry the hat', kk: 'таңертең қыс, түсте жаз, бөрікті қолға ұстаңыз' },
    ],
  },
  {
    id: 'shop-of-lost-time',
    text: { ru: 'В магазине потерянного времени можно вернуть…', en: 'At the shop of lost time you can get back…', kk: 'Жоғалған уақыт дүкенінен мынаны қайтарып алуға болады…' },
    starters: {
      ru: ['только те часы, когда', 'одну'],
      en: ['only the hours when', 'one single'],
      kk: ['тек мына сағатты:', 'бір ғана'],
    },
    words: {
      ru: ['чек', 'полка', 'минута', 'очередь', 'будильник', 'касса'],
      en: ['receipt', 'shelf', 'minute', 'queue', 'alarm', 'cashier'],
      kk: ['чек', 'сөре', 'минут', 'кезек', 'оятқыш', 'касса'],
    },
    ready: [
      { ru: 'вечер, ушедший на выбор фильма', en: 'the evening you spent choosing a movie', kk: 'кино таңдауға кеткен кешті' },
      { ru: 'час, проведённый в очереди в этот же магазин', en: 'the hour you spent in line at this very shop', kk: 'осы дүкеннің кезегінде тұрған сағатты' },
      { ru: 'пять минут, выпрошенные у будильника', en: 'those five more minutes you asked for', kk: '«тағы бес минут» деген таңды' },
      { ru: 'всё лето, но только с чеком', en: 'a whole summer, but only with a receipt', kk: 'бүкіл жазды, бірақ чегі болса' },
    ],
  },
  {
    id: 'penguin-hot',
    text: { ru: 'Пингвин переехал в пустыню и теперь…', en: 'A penguin moved to the desert and now it…', kk: 'Пингвин шөлге көшіп барып, енді…' },
    starters: {
      ru: ['всем рассказывает, что', 'по утрам'],
      en: ['tells everyone that', 'spends its mornings'],
      kk: ['бәріне айтады:', 'таң сайын'],
    },
    words: {
      ru: ['песок', 'лёд', 'верблюд', 'веер', 'кактус', 'фрак'],
      en: ['sand', 'ice', 'camel', 'fan', 'cactus', 'tuxedo'],
      kk: ['құм', 'мұз', 'түйе', 'желпуіш', 'кактус', 'көйлек'],
    },
    ready: [
      { ru: 'лепит снеговиков из песка, морковку носит с собой', en: 'builds sandmen and brings its own carrots', kk: 'құмнан аққала жасап, сәбізін өзімен алып жүреді' },
      { ru: 'учит верблюда скользить на животе', en: 'is teaching a camel to belly slide', kk: 'түйеге ішпен сырғанауды үйретіп жүр' },
      { ru: 'единственный, кто одет на вечер', en: 'is always the only one dressed for dinner', kk: 'кешкі асқа сәнді киінген жалғыз өзі' },
      { ru: 'обнимает кондиционер и зовёт его мамой', en: 'hugs the air conditioner and calls it Mom', kk: 'салқындатқышты құшақтап, «апа» дейді' },
    ],
  },
  {
    id: 'ufo-landing',
    text: { ru: 'Летающая тарелка села на крышу, и оттуда попросили…', en: 'A flying saucer landed on the roof, and the crew asked for…', kk: 'Шатырға ұшатын тәрелке қонды да, ішіндегілер өтінді…' },
    starters: {
      ru: ['всего один', 'передать'],
      en: ['just one', 'a little help with'],
      kk: ['бір ғана', 'көмектесіп жіберіңізші,'],
    },
    words: {
      ru: ['люк', 'антенна', 'свет', 'переводчик', 'зелёный', 'розетка'],
      en: ['hatch', 'antenna', 'light', 'translator', 'green', 'socket'],
      kk: ['есік', 'антенна', 'жарық', 'аудармашы', 'жасыл', 'розетка'],
    },
    ready: [
      { ru: 'зарядку, любую, хоть старую', en: 'a charger, any charger at all', kk: 'кез келген қуаттағыш беріңізші' },
      { ru: 'говорить тише, экипаж спит', en: 'some quiet, the captain is asleep', kk: 'ақырын сөйлеңіздер, экипаж ұйықтап жатыр' },
      { ru: 'сфотографировать их на фоне города', en: 'a photo with the city behind them', kk: 'қаланың алдында бізді суретке түсіріңіз' },
      { ru: 'дорогу до совсем другой планеты', en: 'directions to a completely different planet', kk: 'мүлде басқа планетаға жол көрсетіңізші' },
    ],
  },
  {
    id: 'key-hiding',
    text: { ru: 'Ключи каждый раз прячутся, чтобы…', en: 'Keys always hide in order to…', kk: 'Кілттер әр жолы не үшін тығылады? Олар…' },
    starters: {
      ru: ['посмотреть, как', 'хозяин наконец'],
      en: ['watch you', 'finally make you'],
      kk: ['сенің қалай', 'ақыры иесінің'],
    },
    words: {
      ru: ['карман', 'сумка', 'замок', 'связка', 'коридор', 'вешалка'],
      en: ['pocket', 'bag', 'lock', 'hallway', 'hook', 'couch'],
      kk: ['қалта', 'сөмке', 'құлып', 'дәліз', 'ілгіш', 'диван'],
    },
    ready: [
      { ru: 'послушать, как ты с ними разговариваешь', en: 'hear you talk to them nicely', kk: 'сенің өздерімен сөйлескеніңді тыңдағысы келеді' },
      { ru: 'найтись там, где уже искали', en: 'turn up in the place you already checked', kk: 'сен қарап қойған жерден табылғанды ұнатады' },
      { ru: 'проверить, умеешь ли ты лазить в окно', en: 'see whether you can climb through a window', kk: 'терезеден кіре аласың ба, соны тексереді' },
      { ru: 'узнать, кого ты обвинишь первым', en: 'find out who you blame first', kk: 'алдымен кімді кінәлайтыныңды білгісі келеді' },
    ],
  },
  {
    id: 'hamster-wheel',
    text: { ru: 'Хомяк десять лет бежал в колесе и добежал до…', en: 'The hamster ran in its wheel for ten years and finally reached…', kk: 'Атжалман дөңгелекте он жыл жүгіріп, ақыры жеткен жері…' },
    starters: {
      ru: ['того самого', 'места, где'],
      en: ['the very same', 'the place where'],
      kk: ['сол баяғы', 'бір орын, онда'],
    },
    words: {
      ru: ['опилки', 'клетка', 'семечко', 'пробежка', 'круг', 'карта'],
      en: ['sawdust', 'cage', 'seed', 'jog', 'circle', 'map'],
      kk: ['үгінді', 'тор', 'шемішке', 'жүгіру', 'шеңбер', 'карта'],
    },
    ready: [
      { ru: 'того же места, зато в отличной форме', en: 'the exact same spot, but in great shape', kk: 'баяғы орны, бірақ өзі шынығып қалыпты' },
      { ru: 'края света, там стоит миска', en: 'the edge of the world, there\'s a food bowl there', kk: 'дүниенің шеті, онда жем салған ыдыс тұр екен' },
      { ru: 'соседней комнаты, колесо плохо закрепили', en: 'the next room, the wheel had come loose', kk: 'көрші бөлме, дөңгелек босап кетіпті' },
      { ru: 'мысли, что надо было свернуть налево', en: 'the conclusion that it should have turned left', kk: '«солға бұрылу керек еді» деген ой' },
    ],
  },
  {
    id: 'sea-message',
    text: { ru: 'В бутылке из моря нашли записку. Там было написано…', en: 'A bottle washed up with a note inside. It said…', kk: 'Теңізден шыққан бөтелкеде хат бар екен. Онда жазылғаны…' },
    starters: {
      ru: ['если вы это читаете, то', 'срочно передайте'],
      en: ['if you are reading this,', 'please tell'],
      kk: ['мұны оқып тұрсаңыз,', 'тезірек жеткізіңіз:'],
    },
    words: {
      ru: ['волна', 'песок', 'пробка', 'почерк', 'остров', 'чайка'],
      en: ['wave', 'sand', 'cork', 'handwriting', 'island', 'seagull'],
      kk: ['толқын', 'құм', 'тығын', 'жазу', 'арал', 'шағала'],
    },
    ready: [
      { ru: 'ваш номер в очереди восемьсот два', en: 'you are number 802 in the queue', kk: 'кезектегі нөміріңіз сегіз жүз екі' },
      { ru: 'остров отличный, не спасайте', en: 'great island, please don\'t rescue me', kk: 'арал керемет, мені құтқармаңыздар' },
      { ru: 'проверка связи, раз, раз', en: 'testing, testing, one, two', kk: 'байланысты тексеру, бір, екі' },
      { ru: 'переверните, инструкция на другой стороне', en: 'see other side for instructions', kk: 'екінші бетін қараңыз, нұсқаулық сонда' },
    ],
  },
  {
    id: 'dragon-hobby',
    text: { ru: 'Дракон записался на кружок, где учат…', en: 'The dragon signed up for a class on…', kk: 'Айдаһар үйірмеге жазылды, онда үйрететіні…' },
    starters: {
      ru: ['как правильно', 'не'],
      en: ['how to', 'the gentle art of'],
      kk: ['қалай дұрыс', 'ешкімді'],
    },
    words: {
      ru: ['пламя', 'хвост', 'кружка', 'свеча', 'тесто', 'вязание'],
      en: ['flame', 'tail', 'mug', 'candle', 'dough', 'knitting'],
      kk: ['жалын', 'құйрық', 'кесе', 'шам', 'қамыр', 'тоқу'],
    },
    ready: [
      { ru: 'задувать свечи, а не наоборот', en: 'blowing candles out instead of lighting them', kk: 'шамды жақпай, үрлеп сөндіру' },
      { ru: 'вязать шарф на такую шею', en: 'knitting a scarf for a very long neck', kk: 'сондай ұзын мойынға шарф тоқу' },
      { ru: 'делать суши, их не надо жарить', en: 'sushi, the one dish it can\'t overcook', kk: 'суши жасау, оны қуырмайды' },
      { ru: 'шептать, не поджигая собеседника', en: 'whispering without setting anyone on fire', kk: 'сыбырлағанда ешкімді күйдіріп алмау' },
    ],
  },
  {
    id: 'sofa-swallow',
    text: { ru: 'Диван наконец вернул всё, что проглотил, и среди вещей был…', en: 'The sofa finally gave back everything it had swallowed, including…', kk: 'Диван жұтқанының бәрін қайтарды, арасынан табылғаны…' },
    starters: {
      ru: ['чей-то', 'потерянный ещё'],
      en: ['somebody\'s', 'the long-lost'],
      kk: ['біреудің', 'баяғыда жоғалған'],
    },
    words: {
      ru: ['подушка', 'крошки', 'пульт', 'монета', 'щель', 'пружина'],
      en: ['cushion', 'crumbs', 'remote', 'coin', 'gap', 'spring'],
      kk: ['жастық', 'қиқым', 'пульт', 'тиын', 'саңылау', 'серіппе'],
    },
    ready: [
      { ru: 'второй диван, поменьше', en: 'a second, smaller sofa', kk: 'кішірек тағы бір диван' },
      { ru: 'гость с новогоднего вечера', en: 'a guest from the New Year\'s party', kk: 'былтырғы Жаңа жылдан қалған қонақ' },
      { ru: 'пульт от телевизора, которого больше нет', en: 'the remote to a TV we no longer own', kk: 'баяғыда лақтырылған теледидардың пульті' },
      { ru: 'конец истории, которую никто не дослушал', en: 'the end of a story nobody stayed to hear', kk: 'ешкім соңына дейін тыңдамаған әңгіменің аяғы' },
    ],
  },
  {
    id: 'superhero-small',
    text: { ru: 'У самого скромного супергероя есть суперсила…', en: 'The world\'s most modest superhero has the power to…', kk: 'Ең қарапайым суперқаһарманның күші мынада…' },
    starters: {
      ru: ['он всегда', 'одним взглядом'],
      en: ['always', 'with a single glance'],
      kk: ['ол үнемі', 'бір қарағаннан'],
    },
    words: {
      ru: ['плащ', 'маска', 'чайник', 'пакет', 'лифт', 'розетка'],
      en: ['cape', 'mask', 'kettle', 'bag', 'elevator', 'socket'],
      kk: ['шапан', 'маска', 'шәйнек', 'пакет', 'лифт', 'розетка'],
    },
    ready: [
      { ru: 'вставлять флешку с первого раза', en: 'plug in a USB the right way first time', kk: 'флешканы бірінші реттен дұрыс салады' },
      { ru: 'открывать пакет в магазине без слюней и слёз', en: 'open a produce bag without a struggle', kk: 'дүкендегі пакетті қиналмай ашады' },
      { ru: 'угадывать, чья это кружка', en: 'tell whose mug it is by looking', kk: 'кесенің кімдікі екенін қарап-ақ біледі' },
      { ru: 'приходить ровно тогда, когда чайник вскипел', en: 'arrive exactly when the kettle boils', kk: 'шай қайнаған сәтте дәл келіп тұрады' },
    ],
  },
  {
    id: 'library-whisper',
    text: { ru: 'В библиотеке после закрытия книги…', en: 'After the library closes, the books…', kk: 'Кітапхана жабылған соң кітаптар…' },
    starters: {
      ru: ['спорят о том,', 'по очереди'],
      en: ['argue about', 'take turns'],
      kk: ['өзара дауласады:', 'кезек-кезек'],
    },
    words: {
      ru: ['закладка', 'полка', 'словарь', 'лампа', 'пыль', 'сказка'],
      en: ['bookmark', 'shelf', 'dictionary', 'lamp', 'dust', 'fairy tale'],
      kk: ['бетбелгі', 'сөре', 'сөздік', 'шам', 'шаң', 'ертегі'],
    },
    ready: [
      { ru: 'шепчут, а словарь всех поправляет', en: 'gossip while the dictionary corrects everyone', kk: 'сыбырласады, сөздік бәрін түзетіп отырады' },
      { ru: 'хвастаются, кого взяли на море', en: 'brag about who got taken to the beach', kk: 'теңізге кімді алып барғанын айтып мақтанады' },
      { ru: 'уговаривают детектив не рассказывать конец', en: 'beg the mystery not to spoil the ending', kk: 'детективке соңын айтпашы деп жалынады' },
      { ru: 'будят ту, которую не брали с прошлого века', en: 'wake the one nobody has borrowed in years', kk: 'көптен бері ешкім алмаған кітапты оятады' },
    ],
  },
  {
    id: 'dog-phone',
    text: { ru: 'Собака дозвонилась до мячика и сказала…', en: 'The dog finally got the ball on the phone and said…', kk: 'Ит допқа телефон соғып, былай деді…' },
    starters: {
      ru: ['я уже', 'только не'],
      en: ['I am already', 'please don\'t'],
      kk: ['мен қазірдің өзінде', 'тек қана'],
    },
    words: {
      ru: ['будка', 'хвост', 'трубка', 'двор', 'гудок', 'лапа'],
      en: ['kennel', 'tail', 'receiver', 'yard', 'dial tone', 'paw'],
      kk: ['үйшік', 'құйрық', 'тұтқа', 'аула', 'гудок', 'табан'],
    },
    ready: [
      { ru: 'лети домой, я всё простила', en: 'come home, all is forgiven', kk: 'үйге қайт, бәрін кешірдім' },
      { ru: 'кто хороший мальчик, ты хороший мальчик', en: 'who\'s a good ball, you\'re a good ball', kk: 'кім жақсы доп, сен жақсы допсың' },
      { ru: 'я под диваном, ты где', en: 'I\'m under the couch, where are you', kk: 'мен диванның астындамын, сен қайдасың' },
      { ru: 'не клади трубку, я сейчас её принесу', en: 'don\'t hang up, I\'ll fetch the phone', kk: 'тұтқаны қойма, қазір өзім әкелемін' },
    ],
  },
  {
    id: 'time-traveler',
    text: { ru: 'Гость из прошлого больше всего удивился, что…', en: 'A visitor from the past was most surprised that…', kk: 'Өткен заманнан келген қонақтың ең таңғалғаны…' },
    starters: {
      ru: ['мы до сих пор', 'никто не'],
      en: ['we still', 'nobody ever'],
      kk: ['біз әлі күнге дейін', 'ешкім'],
    },
    words: {
      ru: ['карета', 'свеча', 'экран', 'рынок', 'письмо', 'лошадь'],
      en: ['carriage', 'candle', 'screen', 'market', 'letter', 'horse'],
      kk: ['күйме', 'шырақ', 'экран', 'базар', 'хат', 'ат'],
    },
    ready: [
      { ru: 'в кармане есть все знания мира, а мы смотрим котов', en: 'we carry all human knowledge and watch cats', kk: 'қалтада бүкіл білім бар, ал біз мысық көреміз' },
      { ru: 'люди бегут на месте и никуда не опаздывают', en: 'people run in place without being chased', kk: 'адамдар бір орында жүгіреді, ешкім қумайды' },
      { ru: 'вода течёт из стены, а мы её покупаем', en: 'water comes out of the wall and we buy it anyway', kk: 'су қабырғадан ағады, бірақ бәрібір сатып аламыз' },
      { ru: 'лошадей нет, а пробки остались', en: 'the horses are gone but the traffic stayed', kk: 'ат жоқ, ал кептеліс қалыпты' },
    ],
  },
  {
    id: 'spider-net',
    text: { ru: 'Паук жалуется, что в его сети…', en: 'A spider complains that its web…', kk: 'Өрмекші өз торына шағымданады…' },
    starters: {
      ru: ['опять одни', 'третий день'],
      en: ['is full of', 'for three days now'],
      kk: ['тағы да тек', 'үш күннен бері'],
    },
    words: {
      ru: ['паутина', 'угол', 'муха', 'роса', 'пароль', 'веник'],
      en: ['corner', 'fly', 'dew', 'password', 'broom', 'signal'],
      kk: ['бұрыш', 'шыбын', 'шық', 'құпиясөз', 'сыпырғыш', 'байланыс'],
    },
    ready: [
      { ru: 'все заходят и никто не остаётся', en: 'gets plenty of visitors, and nobody stays', kk: 'кіретін көп, қалатын жоқ' },
      { ru: 'муха спросила пароль и улетела', en: 'had a fly ask for the password and leave', kk: 'шыбын құпиясөзді сұрап, ұшып кетті' },
      { ru: 'сигнал ловится только в углу', en: 'only has a signal in the corner', kk: 'байланыс тек бұрышта ұстайды' },
      { ru: 'после уборки пропали все контакты', en: 'lost all its contacts after spring cleaning', kk: 'үй жиналған соң барлық контакт жоғалды' },
    ],
  },
  {
    id: 'hat-rabbit',
    text: { ru: 'Кролик вылез из шляпы посреди номера и заявил…', en: 'The rabbit climbed out of the hat mid-show and declared…', kk: 'Қоян сахнада қалпақтан шығып, мәлімдеді…' },
    starters: {
      ru: ['дальше без меня,', 'в этой шляпе'],
      en: ['you can go on without me,', 'inside this hat'],
      kk: ['ары қарай менсіз,', 'бұл қалпақтың ішінде'],
    },
    words: {
      ru: ['фокусник', 'афиша', 'занавес', 'морковь', 'аплодисменты', 'ухо'],
      en: ['magician', 'poster', 'curtain', 'carrot', 'applause', 'ear'],
      kk: ['сиқыршы', 'афиша', 'перде', 'сәбіз', 'қошемет', 'құлақ'],
    },
    ready: [
      { ru: 'там ещё двенадцать наших, и всем тесно', en: 'there are twelve of us in there and one window', kk: 'ішінде тағы он екі қоян бар, тар болып кетті' },
      { ru: 'хватит тянуть за уши, есть дверь', en: 'enough with the ears, try knocking', kk: 'құлақтан тартпай, есік қақсаңыз қайтеді' },
      { ru: 'теперь моя очередь доставать фокусника', en: 'now it\'s my turn to pull out a magician', kk: 'енді сиқыршыны мен шығарамын' },
      { ru: 'я на обед, распилите пока кого-нибудь', en: 'I\'m off to lunch, saw someone in half till I\'m back', kk: 'түскі асқа кеттім, әзірге біреуді екіге бөле тұрыңыз' },
    ],
  },
  {
    id: 'volcano-shy',
    text: { ru: 'Вулкан не извергался сто лет, потому что…', en: 'The volcano hasn\'t erupted in a hundred years because…', kk: 'Жанартау жүз жыл атқылаған жоқ, өйткені…' },
    starters: {
      ru: ['стеснялся', 'всё ждал, пока'],
      en: ['it was too shy to', 'it kept waiting for'],
      kk: ['ұялып,', 'үнемі күтті:'],
    },
    words: {
      ru: ['лава', 'кратер', 'пепел', 'туристы', 'дым', 'гора'],
      en: ['lava', 'crater', 'ash', 'tourists', 'smoke', 'mountain'],
      kk: ['лава', 'кратер', 'күл', 'турист', 'түтін', 'тау'],
    },
    ready: [
      { ru: 'туристы так хорошо сели для фото', en: 'the tourists had just found a nice spot to sit', kk: 'туристер суретке түсуге жаңа ғана жайғасты' },
      { ru: 'забыл, на чём остановился', en: 'it forgot where it left off', kk: 'қай жерге тоқтағанын ұмытып қалды' },
      { ru: 'считал до десяти и сбился', en: 'it was counting to ten and lost its place', kk: 'онға дейін санап, жаңылып кетті' },
      { ru: 'никто вежливо не попросил', en: 'nobody asked it nicely', kk: 'ешкім жақсылап сұраған жоқ' },
    ],
  },
  {
    id: 'tea-bag',
    text: { ru: 'Чайный пакетик перед прыжком в кружку сказал…', en: 'Just before jumping into the mug, the tea bag said…', kk: 'Шай пакетігі кесеге секірер алдында былай деді…' },
    starters: {
      ru: ['передайте остальным, что', 'вода сегодня'],
      en: ['tell the others', 'the water today'],
      kk: ['басқаларына айтыңдар:', 'бүгін су'],
    },
    words: {
      ru: ['нитка', 'кипяток', 'ложка', 'лимон', 'пар', 'коробка'],
      en: ['string', 'steam', 'spoon', 'lemon', 'box', 'biscuit'],
      kk: ['жіп', 'қайнаған су', 'қасық', 'лимон', 'бу', 'қорап'],
    },
    ready: [
      { ru: 'держите меня за нитку', en: 'somebody hold my string', kk: 'жібімнен ұстап тұрыңдаршы' },
      { ru: 'говорили, будет тёплое море', en: 'they promised me a warm sea', kk: 'жылы теңіз болады деп еді' },
      { ru: 'а печенье точно прыгает следом', en: 'and the biscuit is definitely coming too, right', kk: 'печенье де артымнан секіреді, солай ма' },
      { ru: 'не достанете через пять минут, стану горьким', en: 'if I\'m not out in five minutes, I\'ll be bitter', kk: 'бес минутта шығармасаңдар, ащы боламын' },
    ],
  },
  {
    id: 'castle-rent',
    text: { ru: 'В объявлении о сдаче замка честно указали…', en: 'The ad for renting a castle honestly mentioned that…', kk: 'Қамалды жалға беру туралы хабарландыруда ашық жазылған…' },
    starters: {
      ru: ['кроме того, что', 'в башне'],
      en: ['apart from the', 'in the tower'],
      kk: ['оған қоса', 'мұнарада'],
    },
    words: {
      ru: ['ров', 'дракон', 'факел', 'сквозняк', 'рыцарь', 'подвал'],
      en: ['moat', 'dragon', 'torch', 'draft', 'knight', 'cellar'],
      kk: ['ор', 'айдаһар', 'шырағдан', 'желөткел', 'рыцарь', 'жертөле'],
    },
    ready: [
      { ru: 'дракон спокойный, если не шуметь после десяти', en: 'the dragon is fine if you\'re quiet after ten', kk: 'түнгі оннан кейін шуламасаңыз, айдаһар тыныш' },
      { ru: 'до туалета два дня верхом', en: 'the bathroom is two days away on horseback', kk: 'дәретхана атпен екі күндік жерде' },
      { ru: 'интернет есть в северной башне, лестница без перил', en: 'there is wifi, but only in the north tower', kk: 'интернет бар, бірақ тек солтүстік мұнарада' },
      { ru: 'прежний рыцарь ещё ищет выход', en: 'the last knight is still looking for the exit', kk: 'бұрынғы рыцарь әлі шығар жолды іздеп жүр' },
    ],
  },
  {
    id: 'bee-holiday',
    text: { ru: 'Пчела взяла выходной и весь день…', en: 'The bee took a day off and spent it…', kk: 'Ара демалыс алып, күні бойы…' },
    starters: {
      ru: ['старалась не', 'вместо мёда'],
      en: ['trying not to', 'instead of making honey,'],
      kk: ['ешнәрсеге', 'бал орнына'],
    },
    words: {
      ru: ['улей', 'цветок', 'полоска', 'жало', 'гамак', 'варенье'],
      en: ['hive', 'flower', 'stripe', 'sting', 'hammock', 'jam'],
      kk: ['ұя', 'гүл', 'жолақ', 'тозаң', 'әткеншек', 'тосап'],
    },
    ready: [
      { ru: 'лежала на цветке и ничего не трогала', en: 'lying on a flower and touching nothing', kk: 'гүлдің үстінде жатып, ештеңеге тиіспеді' },
      { ru: 'жужжала просто так, для себя', en: 'buzzing just for fun', kk: 'өзі үшін ғана ызыңдады' },
      { ru: 'ела варенье и никому не сказала', en: 'eating jam and telling no one', kk: 'тосап жеп, ешкімге айтпады' },
      { ru: 'объясняла всем, что она не оса', en: 'explaining to people that it\'s not a wasp', kk: 'өзінің сона емес екенін түсіндірумен болды' },
    ],
  },
  {
    id: 'pirate-map',
    text: { ru: 'Старый пират двадцать лет копал по карте и нашёл…', en: 'The old pirate followed the map for twenty years and dug up…', kk: 'Кәрі қарақшы картамен жиырма жыл қазып, тапқаны…' },
    starters: {
      ru: ['другого', 'только записку:'],
      en: ['another', 'nothing but a note:'],
      kk: ['тағы бір', 'тек мынадай хат:'],
    },
    words: {
      ru: ['сундук', 'крест', 'лопата', 'попугай', 'остров', 'компас'],
      en: ['chest', 'cross', 'shovel', 'parrot', 'island', 'compass'],
      kk: ['сандық', 'крест', 'күрек', 'тотықұс', 'арал', 'компас'],
    },
    ready: [
      { ru: 'того, кто рисовал карту, он тоже заблудился', en: 'the mapmaker, who was lost too', kk: 'картаны салған адам, ол да адасып жүр екен' },
      { ru: 'вторую карту, поменьше', en: 'a second, slightly smaller map', kk: 'кішірек тағы бір карта' },
      { ru: 'лопату, которую потерял в первый же год', en: 'the shovel he lost in year one', kk: 'бірінші жылы жоғалтқан күрегі' },
      { ru: 'воду, теперь у него лучший колодец на острове', en: 'water, and now he has the best well on the island', kk: 'су, енді аралдағы ең жақсы құдық сонікі' },
    ],
  },
  {
    id: 'traffic-light',
    text: { ru: 'Светофор устал и включил четвёртый цвет. Он означает…', en: 'The traffic light got tired and added a fourth color. It means…', kk: 'Бағдаршам шаршап, төртінші түсті қосты. Оның мағынасы…' },
    starters: {
      ru: ['всем срочно', 'можно, но'],
      en: ['everyone must', 'go, but'],
      kk: ['бәрі дереу', 'болады, бірақ'],
    },
    words: {
      ru: ['пешеход', 'зебра', 'перекрёсток', 'жёлтый', 'гудок', 'регулировщик'],
      en: ['pedestrian', 'crossing', 'corner', 'yellow', 'horn', 'whistle'],
      kk: ['жаяу жүргінші', 'жолақ', 'қиылыс', 'сары', 'гудок', 'ысқырық'],
    },
    ready: [
      { ru: 'решайте сами, вы взрослые', en: 'you\'re all grown-ups, work it out', kk: 'үлкен адамсыздар ғой, өздеріңіз шешіңіздер' },
      { ru: 'все меняются машинами', en: 'everybody swap cars', kk: 'бәрі көлігін ауыстырсын' },
      { ru: 'стоим и думаем о своём поведении', en: 'stop and think about what you\'ve done', kk: 'тұрып, жүріс-тұрысымызды ойлаймыз' },
      { ru: 'помашите друг другу и разъезжайтесь', en: 'wave to each other and carry on', kk: 'бір-біріңізге қол бұлғап, тарқаңыздар' },
    ],
  },
  {
    id: 'teapot-orchestra',
    text: { ru: 'На кухне собрался оркестр. Солирует…', en: 'The kitchen has formed an orchestra. The soloist is…', kk: 'Асүйде оркестр құрылды. Жеке орындайтын…' },
    starters: {
      ru: ['лучше всех', 'под управлением'],
      en: ['best of all', 'conducted by'],
      kk: ['бәрінен мықты', 'дирижері'],
    },
    words: {
      ru: ['чайник', 'крышка', 'половник', 'тёрка', 'кастрюля', 'свисток'],
      en: ['kettle', 'lid', 'ladle', 'grater', 'pot', 'whistle'],
      kk: ['шәйнек', 'қақпақ', 'ожау', 'үккіш', 'кәстрөл', 'ысқырық'],
    },
    ready: [
      { ru: 'микроволновка, но всегда на одной ноте', en: 'the microwave, though it only knows one note', kk: 'микротолқынды пеш, бірақ білетіні бір ғана нота' },
      { ru: 'лук на тёрке, весь зал в слезах', en: 'an onion on the grater, not a dry eye in the house', kk: 'үккіштегі пияз, бүкіл зал жылап отыр' },
      { ru: 'холодильник, он гудит с самого детства', en: 'the fridge, humming since the day we met', kk: 'тоңазытқыш, туғалы ыңылдап келеді' },
      { ru: 'крышка, упавшая в три часа ночи', en: 'a lid dropped at three in the morning', kk: 'түнгі үште жерге түскен қақпақ' },
    ],
  },
  {
    id: 'giraffe-hide',
    text: { ru: 'Жираф играет в прятки и каждый раз…', en: 'The giraffe plays hide-and-seek and every time…', kk: 'Керік жасырынбақ ойнайды, бірақ әр жолы…' },
    starters: {
      ru: ['выбирает', 'его выдаёт'],
      en: ['it picks', 'what gives it away is'],
      kk: ['таңдайтыны', 'оны білдіріп қоятын'],
    },
    words: {
      ru: ['шея', 'куст', 'пятно', 'облако', 'дерево', 'труба'],
      en: ['neck', 'bush', 'spot', 'cloud', 'tree', 'chimney'],
      kk: ['мойын', 'бұта', 'теңбіл', 'бұлт', 'ағаш', 'мұржа'],
    },
    ready: [
      { ru: 'находит всех раньше, чем они спрятались', en: 'it finds everyone before they\'ve hidden', kk: 'басқалар тығылып үлгермей, бәрін тауып алады' },
      { ru: 'прячется за фонарным столбом и совершенно спокоен', en: 'it stands behind a lamppost, feeling confident', kk: 'шамның бағанасына тығылып, сенімді тұрады' },
      { ru: 'закрывает глаза и считает, что его нет', en: 'it shuts its eyes and assumes it\'s gone', kk: 'көзін жұмып алып, мені көрмейді деп ойлайды' },
      { ru: 'просит играть лёжа', en: 'it asks if we could play lying down', kk: 'жатып ойнайықшы деп сұрайды' },
    ],
  },
  {
    id: 'door-mat',
    text: { ru: 'Новый коврик у двери вместо «Добро пожаловать» говорит…', en: 'The new doormat doesn\'t say "Welcome", it says…', kk: 'Есік алдындағы жаңа кілемше «Қош келдіңіз» орнына былай дейді…' },
    starters: {
      ru: ['сначала', 'а вы точно'],
      en: ['first,', 'are you sure'],
      kk: ['алдымен', 'сіз шынымен'],
    },
    words: {
      ru: ['порог', 'ботинки', 'звонок', 'щётка', 'грязь', 'гости'],
      en: ['doorstep', 'boots', 'doorbell', 'brush', 'mud', 'guests'],
      kk: ['табалдырық', 'етік', 'қоңырау', 'щётка', 'балшық', 'қонақ'],
    },
    ready: [
      { ru: 'пароль', en: 'password, please', kk: 'құпиясөзді айт' },
      { ru: 'опять ты, ну заходи', en: 'oh, it\'s you again, come in', kk: 'тағы сен бе, кір енді' },
      { ru: 'вытирай лучше, я всё чувствую', en: 'wipe harder, I can feel everything', kk: 'аяғыңды жақсылап сүрт, бәрін сеземін' },
      { ru: 'хозяева дома, но притворяются, что нет', en: 'they\'re home, they\'re just pretending not to be', kk: 'үйде адам бар, бірақ жоқ болып отыр' },
    ],
  },
  {
    id: 'octopus-gloves',
    text: { ru: 'Осьминог зашёл за перчатками и вышел…', en: 'The octopus went in for gloves and came out…', kk: 'Сегізаяқ қолғап алуға кіріп, дүкеннен…' },
    starters: {
      ru: ['с одной', 'ещё более'],
      en: ['with only one', 'even more'],
      kk: ['бір ғана', 'бұрынғыдан да'],
    },
    words: {
      ru: ['пара', 'рука', 'витрина', 'присоска', 'океан', 'примерочная'],
      en: ['pair', 'arm', 'window', 'sucker', 'ocean', 'fitting room'],
      kk: ['жұп', 'қол', 'сөре', 'сорғыш', 'мұхит', 'айна'],
    },
    ready: [
      { ru: 'в шарфе, так было быстрее', en: 'in a scarf, it was quicker', kk: 'шарфпен шықты, солай тезірек екен' },
      { ru: 'с четырьмя парами и одним вопросом', en: 'with four pairs and one question', kk: 'төрт жұп қолғап пен бір сұрақпен шықты' },
      { ru: 'через два дня, мерил', en: 'two days later, still trying them on', kk: 'екі күннен кейін шықты, киіп көріпті' },
      { ru: 'владельцем магазина, пожал всем руки сразу', en: 'as the owner, having shaken every hand at once', kk: 'қожайын болып шықты, бәріне бірден қол беріпті' },
    ],
  },
  {
    id: 'echo-reply',
    text: { ru: 'Эхо в горах устало повторять и ответило…', en: 'The mountain echo got tired of repeating things and answered…', kk: 'Таудағы жаңғырық қайталаудан жалығып, былай деді…' },
    starters: {
      ru: ['а сам', 'давайте'],
      en: ['why don\'t you', 'how about we'],
      kk: ['өзің неге', 'кәне,'],
    },
    words: {
      ru: ['скала', 'голос', 'ущелье', 'турист', 'тишина', 'рюкзак'],
      en: ['cliff', 'voice', 'canyon', 'hiker', 'silence', 'backpack'],
      kk: ['жартас', 'дауыс', 'шатқал', 'турист', 'тыныштық', 'рюкзак'],
    },
    ready: [
      { ru: 'абонент временно недоступен', en: 'the echo you are calling is not available', kk: 'абонент уақытша қолжетімсіз' },
      { ru: 'а поновее что-нибудь есть', en: 'got anything newer', kk: 'жаңарақ сөз жоқ па' },
      { ru: 'сам такой, такой, такой', en: 'I heard you the first time, time, time', kk: 'бірінші реттен-ақ естідім, естідім, естідім' },
      { ru: 'я на обеде, кричите после двух', en: 'I\'m at lunch, please shout after two', kk: 'түскі астамын, екіден кейін айқайлаңыз' },
    ],
  },
  {
    id: 'scarecrow-friends',
    text: { ru: 'Пугало подружилось с воронами, и теперь они вместе…', en: 'The scarecrow made friends with the crows, and now together they…', kk: 'Қарақшы қарғалармен достасып алды, енді олар бірге…' },
    starters: {
      ru: ['каждый вечер', 'никому не'],
      en: ['every evening', 'never tell'],
      kk: ['кеш сайын', 'ешкімге'],
    },
    words: {
      ru: ['огород', 'шляпа', 'кукуруза', 'солома', 'закат', 'забор'],
      en: ['garden', 'hat', 'corn', 'straw', 'sunset', 'fence'],
      kk: ['бақша', 'қалпақ', 'жүгері', 'сабан', 'күн батуы', 'шарбақ'],
    },
    ready: [
      { ru: 'пугают хозяина', en: 'scare the farmer', kk: 'қожайынды қорқытады' },
      { ru: 'обсуждают, кто во что одет на соседнем поле', en: 'review the outfits in the next field', kk: 'көрші егістіктегілердің киімін талқылайды' },
      { ru: 'начинают праздновать урожай заранее', en: 'celebrate the harvest, starting early', kk: 'өнім мейрамын ертерек бастап жібереді' },
      { ru: 'сидят на заборе и ни на кого не каркают', en: 'sit on the fence and caw at nobody', kk: 'шарбақта отырып, ешкімге қарқылдамайды' },
    ],
  },
  {
    id: 'sandwich-fall',
    text: { ru: 'Бутерброд падает маслом вниз, потому что…', en: 'Toast always lands butter side down because…', kk: 'Бутерброд әрқашан майлы жағымен құлайды, өйткені…' },
    starters: {
      ru: ['наверху', 'он с детства'],
      en: ['from up there', 'ever since it was a slice,'],
      kk: ['жоғарыдан', 'кішкентайынан'],
    },
    words: {
      ru: ['пол', 'масло', 'хлеб', 'закон', 'ковёр', 'сыр'],
      en: ['floor', 'butter', 'bread', 'law', 'rug', 'jam'],
      kk: ['еден', 'май', 'нан', 'заң', 'кілем', 'ірімшік'],
    },
    ready: [
      { ru: 'хочет обнять ковёр', en: 'it wants to hug the rug', kk: 'кілемді құшақтағысы келеді' },
      { ru: 'пол тоже что-то ест', en: 'the floor has to eat something too', kk: 'еденнің де қарны ашады' },
      { ru: 'тренировался, и сегодня у него получилось', en: 'it practiced, and today it finally nailed it', kk: 'көп жаттықты, бүгін ақыры қолынан келді' },
      { ru: 'стесняется, что на него смотрят', en: 'it\'s shy when people look at it', kk: 'жұрт қараса, ұялып кетеді' },
    ],
  },
  {
    id: 'invisible-man',
    text: { ru: 'Человек-невидимка жалуется, что…', en: 'The Invisible Man complains that…', kk: 'Көрінбейтін адамның шағымы бар…' },
    starters: {
      ru: ['в автобусе на него', 'никто не'],
      en: ['on the bus, people', 'nobody ever'],
      kk: ['автобуста оған', 'ешкім'],
    },
    words: {
      ru: ['пальто', 'автобус', 'зеркало', 'шаги', 'шарф', 'дверь'],
      en: ['coat', 'bus', 'mirror', 'footsteps', 'scarf', 'door'],
      kk: ['пальто', 'автобус', 'айна', 'аяқ дыбысы', 'шарф', 'есік'],
    },
    ready: [
      { ru: 'автоматические двери его не признают', en: 'automatic doors refuse to believe in him', kk: 'автоматты есік мені мойындамайды' },
      { ru: 'в прятки его больше не зовут', en: 'he\'s banned from hide-and-seek', kk: 'жасырынбаққа енді шақырмайтын болды' },
      { ru: 'он отлично вышел на групповом фото, а все молчат', en: 'he looked great in the group photo and no one said so', kk: 'топтық суретте керемет түстім, ешкім айтпады' },
      { ru: 'официант третий час его не замечает', en: 'the waiter has been ignoring him since noon', kk: 'даяшы мені түстен бері байқамай жүр' },
    ],
  },
  {
    id: 'snowman-summer',
    text: { ru: 'Снеговик на лето уезжает…', en: 'For the summer, the snowman moves to…', kk: 'Аққала жазда кететін жер…' },
    starters: {
      ru: ['туда, где', 'подальше от'],
      en: ['somewhere that', 'as far as possible from'],
      kk: ['ол жақта', 'алыста, қайда'],
    },
    words: {
      ru: ['морковка', 'ведро', 'метла', 'чемодан', 'солнце', 'ручей'],
      en: ['carrot', 'bucket', 'broom', 'suitcase', 'sunshine', 'stream'],
      kk: ['сәбіз', 'шелек', 'сыпырғыш', 'чемодан', 'күн', 'бұлақ'],
    },
    ready: [
      { ru: 'в морозилку к дальним родственникам', en: 'a freezer, with some distant relatives', kk: 'мұздатқыш, алыс туыстары сонда тұрады' },
      { ru: 'в океан, частями', en: 'the ocean, one drop at a time', kk: 'мұхит, бірақ тамшылап барады' },
      { ru: 'в облака, работает там удалённо', en: 'the clouds, he works remotely from there', kk: 'бұлт, сол жақтан қашықтан істейді' },
      { ru: 'в стеклянный шар с видом на море', en: 'a snow globe with a sea view', kk: 'теңізге қарайтын шыны шардың іші' },
    ],
  },
  {
    id: 'clouds-gossip',
    text: { ru: 'Два облака весь день ходили за одним прохожим, потому что…', en: 'Two clouds followed one man around all day because…', kk: 'Екі бұлт күні бойы бір адамның соңынан қалмады, өйткені…' },
    starters: {
      ru: ['он забыл', 'им понравился'],
      en: ['he had forgotten', 'they liked his'],
      kk: ['ол ұмытып кеткен', 'оларға ұнағаны'],
    },
    words: {
      ru: ['крыша', 'дождь', 'ветер', 'самолёт', 'зонт', 'радуга'],
      en: ['roof', 'rain', 'wind', 'plane', 'umbrella', 'rainbow'],
      kk: ['шатыр', 'жаңбыр', 'жел', 'ұшақ', 'қолшатыр', 'кемпірқосақ'],
    },
    ready: [
      { ru: 'он только что помыл машину', en: 'he had just washed his car', kk: 'ол жаңа ғана көлігін жуған еді' },
      { ru: 'спорили, на что он похож', en: 'they couldn\'t agree on what he looked like', kk: 'оның неге ұқсайтынын айтып таласып жүрді' },
      { ru: 'он один взял зонт, неудобно было подвести', en: 'he was the only one with an umbrella, why waste it', kk: 'жалғыз соның қолшатыры бар, ұят болмасын деді' },
      { ru: 'ветер сказал «за мной», а они перепутали', en: 'the wind said "follow me" and they got mixed up', kk: 'жел «соңымнан ер» деген, олар шатастырып алды' },
    ],
  },
  {
    id: 'bookmark-page',
    text: { ru: 'Закладка застряла на двенадцатой странице и думает…', en: 'The bookmark has been stuck on page twelve and thinks…', kk: 'Бетбелгі он екінші бетте тұрып қалып, ойланады…' },
    starters: {
      ru: ['интересно, чем', 'наверное, хозяин'],
      en: ['I wonder how', 'maybe my owner'],
      kk: ['қызық, соңында', 'мүмкін, иесі'],
    },
    words: {
      ru: ['глава', 'полка', 'герой', 'пыль', 'сюжет', 'обложка'],
      en: ['chapter', 'shelf', 'hero', 'dust', 'plot', 'cover'],
      kk: ['тарау', 'сөре', 'кейіпкер', 'шаң', 'сюжет', 'мұқаба'],
    },
    ready: [
      { ru: 'главный герой уже третий год открывает дверь', en: 'the hero has been opening that door for three years', kk: 'кейіпкер сол есікті үш жылдан бері ашып тұр' },
      { ru: 'может, это и есть конец', en: 'perhaps this is the ending', kk: 'мүмкін, соңы осы шығар' },
      { ru: 'книгу купили ради обложки, я тоже ради неё пришла', en: 'they bought it for the cover, and honestly so did I', kk: 'кітапты мұқабасы үшін алған, мен де сол үшін келгем' },
      { ru: 'ещё одно «завтра почитаю», и я уйду в блокнот', en: 'one more "I\'ll read tomorrow" and I\'m joining a notebook', kk: 'тағы бір «ертең оқимын» десе, дәптерге кетемін' },
    ],
  },
  {
    id: 'chess-pawn',
    text: { ru: 'Пешка дошла до конца доски и вместо ферзя попросилась стать…', en: 'The pawn crossed the whole board and, instead of a queen, asked to become…', kk: 'Пешка тақтаның шетіне жетіп, уәзір емес, басқа болғысы келді…' },
    starters: {
      ru: ['кем угодно, лишь бы', 'той, кто'],
      en: ['anything, as long as', 'the one who'],
      kk: ['кім болса да, тек', 'мынадай біреу:'],
    },
    words: {
      ru: ['клетка', 'корона', 'конь', 'часы', 'ход', 'доска'],
      en: ['square', 'crown', 'knight', 'clock', 'move', 'board'],
      kk: ['шаршы', 'тәж', 'ат', 'сағат', 'жүріс', 'тақта'],
    },
    ready: [
      { ru: 'пешкой, но в отпуске', en: 'a pawn on vacation', kk: 'демалыстағы пешка' },
      { ru: 'шашкой, там хотя бы прыгают', en: 'a checkers piece, at least they get to jump', kk: 'дойбының тасы, олар тым болмаса секіреді' },
      { ru: 'часами, на них все смотрят', en: 'the clock, everybody looks at the clock', kk: 'сағат, жұрттың бәрі соған қарайды' },
      { ru: 'зрителем и сесть с краю', en: 'a spectator with a good seat', kk: 'шеткі орындықтағы көрермен' },
    ],
  },
  {
    id: 'wolf-choir',
    text: { ru: 'Волк пришёл в хор и предупредил…', en: 'The wolf joined the choir and warned everyone…', kk: 'Қасқыр хорға келіп, ескертті…' },
    starters: {
      ru: ['я пою только', 'если выйдет луна,'],
      en: ['I only sing', 'if the moon comes out,'],
      kk: ['мен тек', 'ай шықса,'],
    },
    words: {
      ru: ['луна', 'ноты', 'бас', 'зайцы', 'сцена', 'дирижёр'],
      en: ['moon', 'sheet music', 'bass', 'rabbits', 'stage', 'conductor'],
      kk: ['ай', 'нота', 'дауыс', 'қоян', 'сахна', 'дирижёр'],
    },
    ready: [
      { ru: 'на высокой ноте прошу никого не бежать', en: 'please don\'t run when I hit the high note', kk: 'жоғары нотаға шыққанда ешкім қашпасын' },
      { ru: 'солирую раз в месяц, по графику луны', en: 'I do one solo a month, ask the moon', kk: 'айына бір рет жеке айтамын, кестесі айда' },
      { ru: 'трёх поросят в первый ряд не сажать', en: 'the three little pigs should sit at the back', kk: 'үш торайды бірінші қатарға отырғызбаңыздар' },
      { ru: 'я не голодный, я распеваюсь', en: 'that\'s not hunger, that\'s my warm-up', kk: 'қарным ашқан жоқ, даусымды баптап тұрмын' },
    ],
  },
  {
    id: 'pillow-dreams',
    text: { ru: 'Подушка знает все твои сны и просит…', en: 'Your pillow knows all your dreams and would like…', kk: 'Жастық барлық түсіңді біледі, сондықтан өтінеді…' },
    starters: {
      ru: ['хоть раз', 'больше не'],
      en: ['just once', 'no more'],
      kk: ['бір рет болса да', 'енді'],
    },
    words: {
      ru: ['перо', 'ночь', 'одеяло', 'сюжет', 'будильник', 'храп'],
      en: ['feather', 'night', 'blanket', 'plot', 'alarm', 'snore'],
      kk: ['қауырсын', 'түн', 'көрпе', 'сюжет', 'оятқыш', 'қорыл'],
    },
    ready: [
      { ru: 'досмотреть тот, про поезд, она переживает', en: 'to know how the one with the train ends', kk: 'пойыз туралы түстің соңын көрейікші' },
      { ru: 'не приводить туда столько незнакомых людей', en: 'fewer strangers and more snacks', kk: 'түсіңе сонша бөтен адам әкелмеші' },
      { ru: 'хотя бы краткое содержание прошлой серии', en: 'a quick recap before each episode', kk: 'алдыңғы бөлімде не болғанын қысқаша айтшы' },
      { ru: 'перевернуть её, с этой стороны слишком страшно', en: 'to be flipped, this side is too scary', kk: 'мені аударып жатшы, бұл жағы тым қорқынышты' },
    ],
  },
  {
    id: 'ocean-complaint',
    text: { ru: 'Рыбы написали жалобу на аквариум…', en: 'The fish filed a complaint about the aquarium…', kk: 'Балықтар аквариумға шағым жазды…' },
    starters: {
      ru: ['в замке', 'каждый раз, когда'],
      en: ['inside the castle', 'every time'],
      kk: ['қамалдың ішінде', 'әр жолы'],
    },
    words: {
      ru: ['стекло', 'ракушка', 'корм', 'пузырёк', 'водоросль', 'кот'],
      en: ['glass', 'shell', 'flakes', 'bubble', 'seaweed', 'cat'],
      kk: ['шыны', 'бақалшақ', 'жем', 'көпіршік', 'балдыр', 'мысық'],
    },
    ready: [
      { ru: 'кот смотрит нас без перерыва на рекламу', en: 'the cat watches us with no commercial breaks', kk: 'мысық бізді жарнамасыз күні бойы көреді' },
      { ru: 'вид из окна не менялся с прошлого ремонта', en: 'the view hasn\'t changed since we moved in', kk: 'терезеден көрініс көшіп келгелі өзгерген жоқ' },
      { ru: 'в замке никто не живёт, мы проверяли', en: 'nobody lives in the castle, we checked', kk: 'қамалда ешкім тұрмайды, тексердік' },
      { ru: 'улитка моет стекло и всё слышит', en: 'the snail cleans the windows and hears everything', kk: 'ұлу шыны жуып жүріп, бәрін естиді' },
    ],
  },
  {
    id: 'mirror-day-off',
    text: { ru: 'Утром зеркало показало не отражение, а…', en: 'This morning, instead of a reflection, the mirror showed…', kk: 'Таңертең айна бейненің орнына мынаны көрсетті…' },
    starters: {
      ru: ['надпись:', 'кого-то, кто'],
      en: ['a sign that said', 'someone who'],
      kk: ['мынадай жазу:', 'біреуді, ол'],
    },
    words: {
      ru: ['рама', 'ванная', 'щётка', 'пар', 'понедельник', 'взгляд'],
      en: ['frame', 'bathroom', 'toothbrush', 'steam', 'Monday', 'look'],
      kk: ['жақтау', 'жуынатын бөлме', 'щётка', 'бу', 'дүйсенбі', 'көзқарас'],
    },
    ready: [
      { ru: 'мой затылок, ему тоже не хотелось смотреть', en: 'the back of my head, it couldn\'t face me either', kk: 'желкемді, оның да маған қарағысы келмепті' },
      { ru: 'вчерашнюю запись, сегодня у него выходной', en: 'a rerun from yesterday, it\'s off today', kk: 'кешегі жазба, айна бүгін демалыста' },
      { ru: 'дорогу обратно в кровать', en: 'directions back to bed', kk: 'төсекке қайту жолы' },
      { ru: 'того, кто уже выпил кофе', en: 'someone who\'d already had coffee', kk: 'кофесін ішіп алған басқа біреу' },
    ],
  },
  {
    id: 'caterpillar-plan',
    text: { ru: 'Гусеница завернулась в кокон и повесила табличку…', en: 'The caterpillar wrapped itself up and hung out a sign…', kk: 'Жұлдызқұрт піллаға оранып, тақтайша іліп қойды…' },
    starters: {
      ru: ['не будить до', 'внутри идёт'],
      en: ['do not wake until', 'currently inside:'],
      kk: ['оятпаңыздар,', 'ішінде қазір'],
    },
    words: {
      ru: ['лист', 'крыло', 'нитка', 'ветка', 'весна', 'ремонт'],
      en: ['leaf', 'wing', 'thread', 'twig', 'spring', 'renovation'],
      kk: ['жапырақ', 'қанат', 'жіп', 'бұтақ', 'көктем', 'жөндеу'],
    },
    ready: [
      { ru: 'ушла в себя, вернусь другой', en: 'back soon, don\'t expect to recognize me', kk: 'кеттім, басқа болып ораламын' },
      { ru: 'осторожно, здесь собирают крылья', en: 'careful, wings being assembled', kk: 'абайлаңыз, ішінде қанат құрастырылып жатыр' },
      { ru: 'на звонки отвечает бабочка', en: 'please direct all calls to the butterfly', kk: 'қоңырауға көбелек жауап береді' },
      { ru: 'ремонт затянулся, цвет выбираем', en: 'running late, still choosing a color', kk: 'кешігіп жатырмын, түсін таңдай алмадым' },
    ],
  },
  {
    id: 'picnic-ants',
    text: { ru: 'Муравьи прислали приглашение на пикник. Внизу мелким шрифтом…', en: 'The ants sent us a picnic invitation. In small print it says…', kk: 'Құмырсқалар серуенге шақыру жіберді. Астында ұсақ әріппен…' },
    starters: {
      ru: ['просьба', 'всё, что упадёт,'],
      en: ['kindly', 'anything that falls'],
      kk: ['өтініш:', 'жерге түскеннің бәрі'],
    },
    words: {
      ru: ['плед', 'крошка', 'арбуз', 'корзина', 'тропинка', 'муравейник'],
      en: ['blanket', 'crumb', 'watermelon', 'basket', 'trail', 'anthill'],
      kk: ['көрпе', 'қиқым', 'қарбыз', 'себет', 'соқпақ', 'илеу'],
    },
    ready: [
      { ru: 'еду несёте вы, уносим мы', en: 'you bring the food, we take it away', kk: 'тамақты сіздер әкелесіздер, біз алып кетеміз' },
      { ru: 'арбуз режьте помельче, нам далеко', en: 'slice the watermelon small, it\'s a long walk home', kk: 'қарбызды ұсақтап турасаңыздар, жолымыз алыс' },
      { ru: 'нас будет немного, тысяч сорок', en: 'just a few of us, about forty thousand', kk: 'көп емеспіз, қырық мыңдай ғана' },
      { ru: 'плед стелите прямо на вход, так удобнее', en: 'put the blanket right on the door, it\'s easier', kk: 'көрпені тура есігіміздің үстіне төсеңіздер' },
    ],
  },
  {
    id: 'moving-house',
    text: { ru: 'Дом на курьих ножках ушёл от Бабы-яги и поселился…', en: 'A house on chicken legs walked away from its witch and settled…', kk: 'Тауық аяқты үйшік иесінен кетіп, қоныстанған жері…' },
    starters: {
      ru: ['поближе к', 'там, где'],
      en: ['closer to', 'somewhere that'],
      kk: ['жақынырақ', 'ондай жерде'],
    },
    words: {
      ru: ['печь', 'лес', 'крыльцо', 'насест', 'метла', 'дорога'],
      en: ['stove', 'forest', 'porch', 'perch', 'broom', 'road'],
      kk: ['пеш', 'орман', 'баспалдақ', 'қона', 'сыпырғыш', 'жол'],
    },
    ready: [
      { ru: 'на парковке, занял два места', en: 'in a parking lot, across two spaces', kk: 'көлік тұрағы, екі орынды алып тұр' },
      { ru: 'у моря, стоит по колено в воде', en: 'by the sea, up to its knees in water', kk: 'теңіз жағасы, тізеден суда тұрады' },
      { ru: 'рядом с птицефабрикой, показывает всем, что так можно', en: 'next to a henhouse, as a role model', kk: 'тауық қораның қасы, бәріне үлгі болып жүр' },
      { ru: 'в хорошем районе, машет соседям ногой', en: 'in a nice suburb, where it waves a leg at the neighbors', kk: 'жақсы аудан, көршілерге аяғын бұлғайды' },
    ],
  },
  {
    id: 'sloth-race',
    text: { ru: 'Ленивец выиграл забег, потому что…', en: 'The sloth won the race because…', kk: 'Жалқауаң жарыста жеңді, өйткені…' },
    starters: {
      ru: ['остальные', 'он стартовал ещё'],
      en: ['everyone else', 'it had started'],
      kk: ['қалғандары', 'сөреден'],
    },
    words: {
      ru: ['финиш', 'ветка', 'медаль', 'секундомер', 'болельщик', 'лента'],
      en: ['finish line', 'branch', 'medal', 'stopwatch', 'fan', 'ribbon'],
      kk: ['мәре', 'бұтақ', 'медаль', 'секундомер', 'жанкүйер', 'таспа'],
    },
    ready: [
      { ru: 'начал бежать на прошлогоднем', en: 'it was still running last year\'s', kk: 'былтырғы жарыстан бері жүгіріп келе жатқан' },
      { ru: 'финишная лента сама устала ждать', en: 'the finish line got tired and came to it', kk: 'мәре күтуден шаршап, өзі келді' },
      { ru: 'судья уснул, а потом поверил ему на слово', en: 'the judge nodded off and took its word for it', kk: 'төреші ұйықтап қалып, сөзіне сенді' },
      { ru: 'все остановились посмотреть, шевелится ли он', en: 'the others stopped to check if it was moving', kk: 'бәрі ол қозғалып тұр ма деп тоқтап қалды' },
    ],
  },
  {
    id: 'magic-carpet',
    text: { ru: 'Ковёр-самолёт сел раньше времени, потому что пассажир…', en: 'The flying carpet landed early because the passenger…', kk: 'Ұшатын кілем ертерек қонды, өйткені жолаушы…' },
    starters: {
      ru: ['забыл', 'всю дорогу'],
      en: ['forgot to', 'kept'],
      kk: ['ұмытып кетіпті:', 'жол бойы'],
    },
    words: {
      ru: ['облако', 'бахрома', 'посадка', 'пылесос', 'чай', 'сквозняк'],
      en: ['cloud', 'fringe', 'landing', 'vacuum', 'tea', 'breeze'],
      kk: ['бұлт', 'шашақ', 'қону', 'шаңсорғыш', 'шай', 'жел'],
    },
    ready: [
      { ru: 'попросил место у окна', en: 'asked for a window seat', kk: 'терезе жақтан орын сұрады' },
      { ru: 'пролил чай и начал тереть', en: 'spilled tea and started scrubbing', kk: 'шай төгіп алып, ысқылай бастады' },
      { ru: 'произнёс слово «пылесос»', en: 'mentioned the word "vacuum"', kk: '«шаңсорғыш» деген сөзді айтып қойды' },
      { ru: 'не захотел разуваться', en: 'wouldn\'t take off their shoes', kk: 'аяқ киімін шешпей отырды' },
    ],
  },
  {
    id: 'spoon-drawer',
    text: { ru: 'В ящике со столовыми приборами скандал…', en: 'There\'s a scandal in the cutlery drawer…', kk: 'Ас құралдары жатқан тартпада дау шықты…' },
    starters: {
      ru: ['вилки', 'ложку опять'],
      en: ['the forks', 'once again the spoon'],
      kk: ['шанышқылар', 'қасықты тағы да'],
    },
    words: {
      ru: ['нож', 'вилка', 'ложка', 'половник', 'венчик', 'лоток'],
      en: ['knife', 'fork', 'spoon', 'ladle', 'whisk', 'tray'],
      kk: ['пышақ', 'шанышқы', 'қасық', 'ожау', 'бұлғауыш', 'тартпа'],
    },
    ready: [
      { ru: 'чайная ложка вернулась с дачи с чужой фамилией', en: 'a teaspoon came back from a picnic with a new family', kk: 'шай қасық саяжайдан басқа фамилиямен қайтты' },
      { ru: 'вилки требуют суп хотя бы по пятницам', en: 'the forks demand soup at least on Fridays', kk: 'шанышқылар жұмаға сорпа берсін деп талап етеді' },
      { ru: 'половник не влезает и считает, что тесно им', en: 'the ladle won\'t fit and says the drawer is the problem', kk: 'ожау сыймай жатыр, бірақ кінәлі тартпа дейді' },
      { ru: 'палочки молчат, но всё записывают', en: 'the chopsticks say nothing and write it all down', kk: 'таяқшалар үндемейді, бәрін жазып отыр' },
    ],
  },
  {
    id: 'statue-night',
    text: { ru: 'Ночью памятник слезает с пьедестала, чтобы…', en: 'At night the statue climbs down from its pedestal to…', kk: 'Түнде ескерткіш тұғырынан түседі. Ондағы мақсаты…' },
    starters: {
      ru: ['наконец', 'пока никто'],
      en: ['finally', 'do something nobody'],
      kk: ['ақыры', 'ешкім көрмегенде'],
    },
    words: {
      ru: ['постамент', 'голубь', 'площадь', 'фонарь', 'скамейка', 'плащ'],
      en: ['pedestal', 'pigeon', 'square', 'lamp', 'bench', 'cape'],
      kk: ['тұғыр', 'көгершін', 'алаң', 'шам', 'орындық', 'шапан'],
    },
    ready: [
      { ru: 'размять руку, сто лет показывает на вокзал', en: 'rest the arm it\'s been pointing with for a century', kk: 'жүз жыл вокзалды көрсеткен қолын демалту' },
      { ru: 'проверить, что там за спиной', en: 'see what\'s been behind it all this time', kk: 'артында не бар екенін көру' },
      { ru: 'сменить позу, но каждый раз возвращается к старой', en: 'try a new pose, though it always goes back', kk: 'басқа қалып байқап көру, бірақ ескісіне қайтады' },
      { ru: 'поговорить с голубем как взрослые люди', en: 'have a serious talk with that pigeon', kk: 'көгершінмен ересек адамша сөйлесу' },
    ],
  },
  {
    id: 'rainbow-end',
    text: { ru: 'На конце радуги вместо сокровища оказалась…', en: 'At the end of the rainbow, instead of treasure, there was…', kk: 'Кемпірқосақтың соңында қазынаның орнына мынау жатыр екен…' },
    starters: {
      ru: ['большая', 'обычная'],
      en: ['a very large', 'just an ordinary'],
      kk: ['үлкен бір', 'кәдімгі'],
    },
    words: {
      ru: ['краска', 'лужа', 'дождь', 'дверь', 'табличка', 'ведро'],
      en: ['paint', 'puddle', 'rain', 'door', 'sign', 'bucket'],
      kk: ['бояу', 'шалшық', 'жаңбыр', 'есік', 'тақтайша', 'шелек'],
    },
    ready: [
      { ru: 'дверь с надписью «вход с другого конца»', en: 'a door saying "please use the other end"', kk: '«кіру екінші жағынан» деген есік' },
      { ru: 'кисточка и записка «дорисуй сам»', en: 'a brush and a note: "finish it yourself"', kk: 'қылқалам мен «өзің аяқта» деген хат' },
      { ru: 'лужа, зато семи цветов', en: 'a puddle, but in seven colors', kk: 'шалшық, бірақ жеті түсті' },
      { ru: 'табличка «ждите следующую радугу»', en: 'a sign saying "please wait for the next rainbow"', kk: '«келесі кемпірқосақты күтіңіз» деген тақтайша' },
    ],
  },
  {
    id: 'lost-planet',
    text: { ru: 'На планете, где живут пропавшие вещи, правят…', en: 'On the planet of lost things, the rulers are…', kk: 'Жоғалған заттар планетасын басқаратындар…' },
    starters: {
      ru: ['самые', 'те, кого'],
      en: ['the most', 'those who'],
      kk: ['ең', 'мынандайлар:'],
    },
    words: {
      ru: ['перчатка', 'зонт', 'крышка', 'заколка', 'ручка', 'трон'],
      en: ['glove', 'umbrella', 'lid', 'hairpin', 'pen', 'throne'],
      kk: ['қолғап', 'қолшатыр', 'қақпақ', 'түйреуіш', 'қалам', 'тақ'],
    },
    ready: [
      { ru: 'одинокие перчатки, пары остались у хозяев', en: 'the gloves, still waiting for their other halves', kk: 'сыңар қолғаптар, жұптары иесінде қалып қойған' },
      { ru: 'крышки от контейнеров, гордые и одинокие', en: 'container lids, proud and single', kk: 'контейнер қақпақтары, тәкаппар әрі жалғыз' },
      { ru: 'ручки, которые дали «на секунду»', en: 'all the pens someone borrowed "for a second"', kk: '«бір секундқа» деп алған қаламдар' },
      { ru: 'зонты, у них лучшая территория под дождём', en: 'umbrellas, since they own the rainy side', kk: 'қолшатырлар, жаңбырлы жақ солардікі' },
    ],
  },
  {
    id: 'frog-prince',
    text: { ru: 'Царевна поцеловала лягушку, и на болоте…', en: 'The princess kissed the frog, and in the swamp…', kk: 'Ханшайым бақаны сүйіп еді, батпақта…' },
    starters: {
      ru: ['сразу', 'никто не'],
      en: ['right away', 'nobody'],
      kk: ['бірден', 'ешкім'],
    },
    words: {
      ru: ['болото', 'корона', 'кувшинка', 'стрела', 'комар', 'замок'],
      en: ['swamp', 'crown', 'lily pad', 'arrow', 'mosquito', 'castle'],
      kk: ['батпақ', 'тәж', 'тұңғиық гүлі', 'жебе', 'маса', 'қамал'],
    },
    ready: [
      { ru: 'выстроилась очередь из комаров', en: 'a line of mosquitoes formed behind her', kk: 'масалар кезекке тұра қалды' },
      { ru: 'заквакали «бис», пришлось повторить', en: 'everyone croaked "encore", so she did it again', kk: 'бәрі «тағы бір рет» деп бақылдап қоя берді' },
      { ru: 'обиделся принц, он сидел на соседней кувшинке', en: 'the real prince sulked one lily pad over', kk: 'нағыз ханзада көрші жапырақта өкпелеп қалды' },
      { ru: 'всё по-старому, только корона теперь у лягушки', en: 'nothing changed, except who was wearing the crown', kk: 'бәрі баяғыдай, тек тәж енді бақаның басында' },
    ],
  },
  {
    id: 'shadow-late',
    text: { ru: 'Твоя тень сегодня опоздала и объяснила, что…', en: 'Your shadow showed up late today and explained that…', kk: 'Көлеңкең бүгін кешігіп келіп, түсіндірді…' },
    starters: {
      ru: ['по дороге', 'утром было'],
      en: ['on the way', 'this morning'],
      kk: ['жолда', 'таңертең'],
    },
    words: {
      ru: ['фонарь', 'стена', 'полдень', 'солнце', 'асфальт', 'угол'],
      en: ['lamppost', 'wall', 'noon', 'sunshine', 'sidewalk', 'corner'],
      kk: ['шам', 'қабырға', 'түс', 'күн', 'асфальт', 'бұрыш'],
    },
    ready: [
      { ru: 'зацепилась за чужую, еле разошлись', en: 'it got tangled up with somebody else\'s', kk: 'біреудің көлеңкесіне шырмалып қалдым' },
      { ru: 'пока солнце не встанет, ей тоже не подняться', en: 'it\'s hard to get going before the sun does', kk: 'күн шықпай, орнымнан тұру қиын' },
      { ru: 'споткнулась о бордюр, а ты идёшь дальше', en: 'it tripped on a curb and you just kept walking', kk: 'жиекке сүріндім, сен байқамадың да' },
      { ru: 'шла за другим, у вас похожие куртки', en: 'it had followed the wrong person, same jacket', kk: 'басқа біреуге еріп кетіппін, күртелерің бірдей' },
    ],
  },
  {
    id: 'broken-compass',
    text: { ru: 'Компас сломался и теперь показывает…', en: 'The compass broke, and now it points to…', kk: 'Компас бұзылды, енді оның көрсететіні…' },
    starters: {
      ru: ['только', 'всегда туда, где'],
      en: ['nothing but', 'wherever'],
      kk: ['тек қана', 'үнемі сол жақты:'],
    },
    words: {
      ru: ['стрелка', 'север', 'лес', 'рюкзак', 'тропа', 'холодильник'],
      en: ['needle', 'north', 'forest', 'backpack', 'trail', 'fridge'],
      kk: ['тіл', 'солтүстік', 'орман', 'рюкзак', 'соқпақ', 'тоңазытқыш'],
    },
    ready: [
      { ru: 'на холодильник, но очень уверенно', en: 'the fridge, and very confidently', kk: 'тоңазытқыш, өзі өте сенімді' },
      { ru: 'на того, кто сказал «я знаю короткую дорогу»', en: 'whoever said "I know a shortcut"', kk: '«төте жол білемін» деген адам' },
      { ru: 'на юг, говорит, что замёрз', en: 'the south, it says it\'s cold', kk: 'оңтүстік, тоңып қалдым дейді' },
      { ru: 'туда, где лучше, ищем вторую неделю', en: 'somewhere better, we have been looking for two weeks', kk: 'жақсырақ жер, екі апта іздеп жүрміз' },
    ],
  },
  {
    id: 'last-cookie',
    text: { ru: 'Последнее печенье в коробке держалось до вечера, потому что…', en: 'The last cookie in the box survived until evening because…', kk: 'Қораптағы соңғы печенье кешке дейін аман қалды, өйткені…' },
    starters: {
      ru: ['все вежливо', 'на нём'],
      en: ['everyone politely', 'there was'],
      kk: ['бәрі сыпайы', 'оның үстінде'],
    },
    words: {
      ru: ['крошка', 'коробка', 'чай', 'тарелка', 'взгляд', 'половинка'],
      en: ['crumb', 'box', 'tea', 'plate', 'glance', 'half'],
      kk: ['қиқым', 'қорап', 'шай', 'тәрелке', 'көзқарас', 'жарты'],
    },
    ready: [
      { ru: 'каждый откусывал только половину остатка', en: 'each person took only half of what was left', kk: 'әркім қалғанының жартысын ғана алды' },
      { ru: 'притворилось крекером', en: 'it pretended to be a cracker', kk: 'өзін нан қылып көрсетті' },
      { ru: 'рядом лежала записка «я считал»', en: 'the note next to it said "I counted"', kk: 'қасында «санап қойғам» деген хат тұрды' },
      { ru: 'все говорили «нет, ты бери»', en: 'everybody kept saying "no, you have it"', kk: 'бәрі «жоқ, сен ал» дей берді' },
    ],
  },
  {
    id: 'kite-freedom',
    text: { ru: 'Воздушный змей оборвал нитку и прислал открытку…', en: 'The kite snapped its string and sent back a postcard…', kk: 'Батпырауық жібін үзіп кетіп, ашық хат жіберді…' },
    starters: {
      ru: ['тут наверху', 'передай верёвке, что'],
      en: ['up here', 'tell the string'],
      kk: ['мұнда, жоғарыда', 'жіпке айт,'],
    },
    words: {
      ru: ['ветер', 'хвост', 'облако', 'катушка', 'крыша', 'марка'],
      en: ['wind', 'tail', 'cloud', 'spool', 'roof', 'stamp'],
      kk: ['жел', 'құйрық', 'бұлт', 'шумақ', 'шатыр', 'марка'],
    },
    ready: [
      { ru: 'долетел, кормят ветром', en: 'arrived safely, the wind is delicious', kk: 'аман жеттім, жел дәмді екен' },
      { ru: 'теперь я сам кого-то держу, это птица', en: 'I\'m flying a bird now, so I know how you felt', kk: 'енді өзім бір құсты ұшырып жүрмін' },
      { ru: 'нитку не ищи, нам нужно побыть отдельно', en: 'the string and I are taking some time apart', kk: 'жіп екеуміз біраз бөлек тұрамыз' },
      { ru: 'вид отличный, жаль, что ты бегаешь только внизу', en: 'lovely view, you look very busy down there', kk: 'көрініс керемет, сен төменде әлі жүгіріп жүрсің' },
    ],
  },
];

// pairs for «Что смешнее?», shown to those who wait
const WARMUPS = [
  {
    id: 'bus-stop',
    text: { ru: 'Автобус не приехал, потому что…', en: 'The bus never came because…', kk: 'Автобус келмеді, өйткені…' },
    ready: [
      { ru: 'уехал в отпуск по своему же маршруту', en: 'it went on vacation along its own route', kk: 'өз бағытымен демалысқа кетіп қалды' },
      { ru: 'ждал нас на другой остановке', en: 'it was waiting for us at another stop', kk: 'бізді басқа аялдамада күтіп тұр' },
      { ru: 'решил, что пешком полезнее', en: 'it thought we could use the walk', kk: 'жаяу жүрген пайдалы деп шешті' },
      { ru: 'его никто не вышел встретить, и он обиделся', en: 'nobody came out to meet it, and it took offense', kk: 'алдынан ешкім шықпады деп өкпеледі' },
    ],
  },
  {
    id: 'new-planet',
    text: { ru: 'Новую планету назвали…', en: 'The new planet was named…', kk: 'Жаңа планетаның аты…' },
    ready: [
      { ru: '«Потом разберёмся»', en: '"We\'ll Fix It Later"', kk: '«Кейін көре жатармыз»' },
      { ru: '«Планета 2, финал, точно финал»', en: '"Planet, final version, final final"', kk: '«Планета 2, соңғысы, нақты соңғысы»' },
      { ru: 'в честь кота астронома', en: 'after the astronomer\'s cat', kk: 'астрономның мысығының атымен қойылды' },
      { ru: 'так, что назвать вслух пока никто не смог', en: 'something nobody has managed to say out loud', kk: 'сондай қиын, әлі ешкім дауыстап айта алмады' },
    ],
  },
  {
    id: 'duck-advice',
    text: { ru: 'Уточка для ванны даёт совет…', en: 'The rubber duck\'s advice is…', kk: 'Ваннадағы резеңке үйректің кеңесі…' },
    ready: [
      { ru: 'не можешь плыть, просто покачивайся', en: 'if you can\'t swim, just bob', kk: 'жүзе алмасаң, жай ғана қалқып жүр' },
      { ru: 'всегда держись мыльной стороны', en: 'always stay on the bubbly side', kk: 'әрқашан көбік жаққа жақын бол' },
      { ru: 'пищи, если что', en: 'squeak up for yourself', kk: 'бірдеңе болса, шиқылда' },
      { ru: 'главное, вовремя выдернуть пробку', en: 'know when to pull the plug', kk: 'тығынды дер кезінде суыра біл' },
    ],
  },
  {
    id: 'toaster',
    text: { ru: 'Тостер выстрелил хлебом, чтобы…', en: 'The toaster launched the bread to…', kk: 'Тостер нанды атып жіберді. Ондағы ойы…' },
    ready: [
      { ru: 'все наконец проснулись', en: 'wake up the whole kitchen', kk: 'бүкіл асүйді ояту' },
      { ru: 'попасть в книгу рекордов по высоте', en: 'set a household altitude record', kk: 'үй ішінде биіктік рекордын жасау' },
      { ru: 'хлеб увидел мир', en: 'let the bread see the world', kk: 'нанға дүние көрсету' },
      { ru: 'проверить реакцию кота', en: 'test the cat\'s reflexes', kk: 'мысықтың сақтығын тексеру' },
    ],
  },
  {
    id: 'hedgehog',
    text: { ru: 'Ёжик на массаже попросил…', en: 'At the spa, the hedgehog asked for…', kk: 'Кірпі массажға келіп, өтінді…' },
    ready: [
      { ru: 'только без резких движений, ради вас же', en: 'no sudden moves, for your own sake', kk: 'қатты қозғалмаңыз, өзіңізге жақсы болады' },
      { ru: 'начать с животика', en: 'the belly side, please', kk: 'қарын жағымнан бастаңызшы' },
      { ru: 'перчатки потолще', en: 'thicker gloves', kk: 'қалыңырақ қолғап киіңіз' },
      { ru: 'музыку леса, но без лисы', en: 'forest sounds, but without the fox', kk: 'орман әуенін қосыңыз, бірақ түлкісіз' },
    ],
  },
  {
    id: 'tv-remote',
    text: { ru: 'Пульт пропал, а нашёлся…', en: 'The remote went missing and turned up…', kk: 'Пульт жоғалып кетіп, табылған жері…' },
    ready: [
      { ru: 'в холодильнике, рядом с маслом', en: 'in the fridge, next to the butter', kk: 'тоңазытқыштың іші, майдың қасы' },
      { ru: 'в руке у того, кто громче всех искал', en: 'in the hand of whoever was yelling about it', kk: 'ең қатты іздеген адамның өз қолы' },
      { ru: 'под котом, и кот был против', en: 'under the cat, and the cat objected', kk: 'мысықтың асты, мысық қарсы болды' },
      { ru: 'у соседей, и никто не знает, как', en: 'at the neighbors\', and nobody knows how', kk: 'көршінің үйі, қалай барғаны белгісіз' },
    ],
  },
  {
    id: 'cactus-hug',
    text: { ru: 'Кактус тоже хочет обниматься, поэтому…', en: 'The cactus wants hugs too, so it…', kk: 'Кактус та құшақтасқысы келеді, сондықтан…' },
    ready: [
      { ru: 'завёл дружбу с подушечкой для иголок', en: 'made friends with a pincushion', kk: 'ине жастықшамен достасып алды' },
      { ru: 'начинает со слов «только осторожно»', en: 'always opens with "gently, please"', kk: 'сөзін «тек абайлап» деп бастайды' },
      { ru: 'тренируется на воздушных шариках', en: 'practices on balloons, badly', kk: 'әуе шарларымен жаттығып жүр' },
      { ru: 'зимой носит свитер, и шерстью наружу', en: 'wears a very thick sweater', kk: 'қалың жемпір киіп алды' },
    ],
  },
  {
    id: 'train-snack',
    text: { ru: 'В поезде дальше всех пахнет…', en: 'On a long train ride, nothing travels farther than the smell of…', kk: 'Пойызда иісі ең алысқа жететін нәрсе…' },
    ready: [
      { ru: 'чужая курица из фольги', en: 'someone else\'s chicken in foil', kk: 'біреудің фольгаға ораған тауығы' },
      { ru: 'лапша через два вагона', en: 'instant noodles two cars away', kk: 'екі вагон арыдағы кеспе' },
      { ru: 'мандарин, который чистят на верхней полке', en: 'a tangerine being peeled up in the top bunk', kk: 'үстіңгі сөреде аршып жатқан мандарин' },
      { ru: 'чай проводника в четыре утра', en: 'the conductor\'s tea at four in the morning', kk: 'жолсеріктің таңғы төрттегі шайы' },
    ],
  },
  {
    id: 'genie',
    text: { ru: 'Джинн из термоса исполняет…', en: 'The genie in the thermos grants…', kk: 'Термостан шыққан жынның орындайтыны…' },
    ready: [
      { ru: 'одно желание, зато горячее', en: 'one wish, but it stays warm for hours', kk: 'бір ғана тілек, бірақ ыстық күйінде' },
      { ru: 'всё, что поместится в триста миллилитров', en: 'anything that fits in twelve ounces', kk: 'үш жүз миллилитрге сыйғанның бәрі' },
      { ru: 'желания только по рабочим дням', en: 'wishes on weekdays only', kk: 'тек жұмыс күнгі тілектер' },
      { ru: 'чужие желания, ваши закончились', en: 'other people\'s wishes, yours ran out', kk: 'басқалардың тілегі, сенікі таусылыпты' },
    ],
  },
  {
    id: 'goose-boss',
    text: { ru: 'Гусь перекрыл дорожку в парке и требует…', en: 'A goose has blocked the park path and demands…', kk: 'Қаз саябақ жолын жауып алып, талап етіп тұр…' },
    ready: [
      { ru: 'пароль, вчерашний не подходит', en: 'the password, and yesterday\'s won\'t do', kk: 'құпиясөзді айтыңдар, кешегісі жарамайды' },
      { ru: 'хлеб сейчас, объяснения потом', en: 'bread now, questions later', kk: 'алдымен нан, сұрақ кейін' },
      { ru: 'посмотреть ему в глаза и извиниться', en: 'eye contact and an apology', kk: 'көзіме қарап, кешірім сұраңдар' },
      { ru: 'уступить, и он сам пока не знает что', en: 'that you step aside, though it can\'t say why', kk: 'жол беріңдер, не үшін екенін өзім де білмеймін' },
    ],
  },
  {
    id: 'washing-machine',
    text: { ru: 'Стиральная машина прыгает по ванной, потому что…', en: 'The washing machine is hopping around because…', kk: 'Кіржуғыш ваннада секіріп жүр, өйткені…' },
    ready: [
      { ru: 'услышала свою песню', en: 'they\'re playing its song', kk: 'сүйікті әні қосылды' },
      { ru: 'хочет посмотреть квартиру', en: 'it wants to see the rest of the house', kk: 'үйдің қалған жағын көргісі келеді' },
      { ru: 'ей дали кроссовки, а она не бегает', en: 'you gave it sneakers, what did you expect', kk: 'кроссовка салып бердің, енді жүгірмей қайтсін' },
      { ru: 'сбегает вслед за носком', en: 'it\'s going after that sock', kk: 'қашып кеткен шұлықтың соңынан түсті' },
    ],
  },
  {
    id: 'secret-door',
    text: { ru: 'За секретной дверью в подвале нашли…', en: 'Behind the secret door in the basement was…', kk: 'Жертөледегі құпия есіктің артынан табылғаны…' },
    ready: [
      { ru: 'ещё одну дверь и ключ не от неё', en: 'another door and the wrong key', kk: 'тағы бір есік пен басқа кілт' },
      { ru: 'лыжи всех, кто здесь когда-либо жил', en: 'everyone\'s skis since the building opened', kk: 'осы үйде тұрғандардың бәрінің шаңғысы' },
      { ru: 'соседа, он думал, это лифт', en: 'a neighbor who thought it was the elevator', kk: 'көрші, ол мұны лифт деп ойлапты' },
      { ru: 'комнату, где хранится тишина', en: 'the room where they keep the quiet', kk: 'тыныштық сақталатын бөлме' },
    ],
  },
  {
    id: 'crocodile',
    text: { ru: 'Крокодил пришёл на фотосессию и…', en: 'The crocodile came to the photo shoot and…', kk: 'Қолтырауын суретке түсуге келіп…' },
    ready: [
      { ru: 'улыбнулся, теперь его снимают из дома напротив', en: 'smiled, so now they\'re shooting from across the street', kk: 'күліп еді, енді оны қарсы үйден түсіріп жатыр' },
      { ru: 'не поместился, фото пришлют в двух частях', en: 'didn\'t fit, the picture will come in two parts', kk: 'кадрға сыймады, сурет екі бөлек болып шығады' },
      { ru: 'съел птичку, которая должна была вылететь', en: 'ate the birdie everyone was told to watch', kk: 'ұшып шығатын құсты жеп қойды' },
      { ru: 'полдня выбирал удачный бок, их длина мешает', en: 'took hours to find its good side, there\'s a lot of side', kk: 'әдемі жағын жарты күн іздеді, жағы ұзын екен' },
    ],
  },
  {
    id: 'karaoke-fish',
    text: { ru: 'Рыба пришла в караоке и выбрала…', en: 'The fish went to karaoke and picked…', kk: 'Балық караокеге келіп, таңдағаны…' },
    ready: [
      { ru: 'паузу между песнями', en: 'the pause between songs', kk: 'әндердің арасындағы үзіліс' },
      { ru: 'минус, зато какой глубокий', en: 'the instrumental, and nailed it', kk: 'сөзсіз әуен, керемет орындады' },
      { ru: 'песню про сушу, сидела и вздыхала', en: 'a ballad about dry land', kk: 'құрғақ жер туралы мұңды ән' },
      { ru: 'дуэт с тем, кто тоже забыл слова', en: 'a duet with someone who forgot the words too', kk: 'сөзін ұмытқан адаммен қосылып айтатын ән' },
    ],
  },
  {
    id: 'parrot-news',
    text: { ru: 'Попугай целый день слушал разговоры и вечером выдал…', en: 'The parrot listened all day and by evening came out with…', kk: 'Тоты күні бойы тыңдап, кешке айтып салды…' },
    ready: [
      { ru: '«это не я» голосом хозяина', en: '"it wasn\'t me" in its owner\'s voice', kk: 'иесінің даусымен «мен емес»' },
      { ru: 'звук микроволновки в самый тихий момент', en: 'a perfect microwave beep in a silent room', kk: 'тып-тыныш бөлмеде микротолқынды пештің дыбысын' },
      { ru: 'рецепт пирога, без одного ингредиента', en: 'a pie recipe with one ingredient missing', kk: 'бәліштің рецептін, бір қоспасын жасырып қалды' },
      { ru: '«перезвоню» и действительно перезвонил', en: '"I\'ll call you back", and then it did', kk: '«қайта хабарласамын» деді де, шынымен хабарласты' },
    ],
  },
  {
    id: 'balloon',
    text: { ru: 'Воздушный шарик после праздника…', en: 'The balloon, three days after the party…', kk: 'Мерекеден кейінгі әуе шары…' },
    ready: [
      { ru: 'ходит по комнате на уровне коленей и грустит', en: 'drifts around at knee height, sighing', kk: 'тізе тұсында мұңайып қалқып жүреді' },
      { ru: 'ждёт в коридоре, чтобы напугать тебя ночью', en: 'waits in the hallway to scare you at night', kk: 'түнде сені шошыту үшін дәлізде күтіп тұрады' },
      { ru: 'просит убрать кактус в другую комнату', en: 'begs you to move the cactus to another room', kk: 'кактусты басқа бөлмеге апарыңдаршы деп жалынады' },
      { ru: 'ходит за всеми из комнаты в комнату', en: 'has started following people from room to room', kk: 'бөлмеден бөлмеге адамдардың соңынан ереді' },
    ],
  },
  {
    id: 'recipe',
    text: { ru: 'В бабушкином рецепте было написано…', en: 'Grandma\'s recipe card said…', kk: 'Әжемнің рецептінде жазылғаны…' },
    ready: [
      { ru: 'муки сколько возьмёт, а она берёт и берёт', en: 'flour until it feels right, and it never does', kk: 'ұнды қанша алса, сонша сал, ал ол ала береді' },
      { ru: 'печь до готовности, готовность не описана', en: 'bake until done, no further details', kk: 'піскенше пісір, қашан пісетіні айтылмаған' },
      { ru: 'добавить то самое, ты знаешь', en: 'add the usual, you know what I mean', kk: 'анау бар ғой, соны қос, өзің білесің' },
      { ru: 'и ещё чуть-чуть, но не столько', en: 'a little more than that, but not so much', kk: 'тағы сәл қос, бірақ онша көп емес' },
    ],
  },
  {
    id: 'knight-rain',
    text: { ru: 'Рыцарь попал под дождь и теперь…', en: 'The knight got caught in the rain, and now he…', kk: 'Рыцарь жаңбырдың астында қалып, енді…' },
    ready: [
      { ru: 'скрипит в такт собственным мыслям', en: 'squeaks in time with his own thoughts', kk: 'өз ойының ырғағымен сықырлайды' },
      { ru: 'просит масла, но не к хлебу', en: 'asks for oil, and not on a salad', kk: 'май сұрайды, бірақ нанға жағуға емес' },
      { ru: 'сушится на батарее по частям', en: 'is drying on the radiator in pieces', kk: 'батареяда бөлшектеліп кеуіп жатыр' },
      { ru: 'звучит как кухня в час ужина', en: 'sounds like a kitchen at dinnertime', kk: 'кешкі ас кезіндегі асүйдей салдырлайды' },
    ],
  },
  {
    id: 'tortoise-party',
    text: { ru: 'Черепаха пришла на вечеринку…', en: 'The tortoise showed up to the party…', kk: 'Тасбақа кешке келді, бірақ…' },
    ready: [
      { ru: 'на прошлогоднюю', en: 'the one from last year', kk: 'былтырғы кешке' },
      { ru: 'со своим домом и сразу легла спать', en: 'with its own house and went straight to bed', kk: 'өз үйін ала келіп, бірден ұйықтап қалды' },
      { ru: 'вовремя, и все решили, что часы сломались', en: 'on time, so everyone checked their clocks', kk: 'дәл уақытында, бәрі сағат бұзылды деп ойлады' },
      { ru: 'и не спешит уходить, лет сто', en: 'and is in no hurry to leave this century', kk: 'кетуге асығар емес, жүз жылсыз қозғалмайды' },
    ],
  },
  {
    id: 'magnet',
    text: { ru: 'Магнит на холодильнике гордится тем, что…', en: 'The fridge magnet is proud that…', kk: 'Тоңазытқыштағы магнит мақтанады…' },
    ready: [
      { ru: 'держит на себе весь план на неделю', en: 'it\'s holding the whole week together', kk: 'бүкіл аптаның жоспарын мен ұстап тұрмын' },
      { ru: 'единственный из семьи был на море', en: 'it\'s the only one here who\'s been to the beach', kk: 'осы үйден теңізге барған жалғыз менмін' },
      { ru: 'ни разу не упал, если не хлопать', en: 'it has never fallen, unless you slam the door', kk: 'есікті тарс жаппаса, ешқашан құламаймын' },
      { ru: 'однажды удержал кота', en: 'it once held the cat', kk: 'бірде мысықты да ұстап тұрғанмын' },
    ],
  },
  {
    id: 'mosquito',
    text: { ru: 'Комар в три часа ночи хочет сказать…', en: 'At three in the morning, the mosquito just wants to say…', kk: 'Түнгі үште маса айтқысы келеді…' },
    ready: [
      { ru: 'я не кусаться, я поговорить', en: 'I\'m not here to bite, I\'m here to talk', kk: 'мен шағуға емес, сөйлесуге келдім' },
      { ru: 'свет горит, а я уже в другом месте', en: 'you turned on the light and I\'ve already moved', kk: 'шамды жақтың, ал мен басқа жердемін' },
      { ru: 'спой со мной, одному скучно', en: 'sing along, it\'s lonely up here', kk: 'қосылып айтшы, жалғыз зерігіп кеттім' },
      { ru: 'подушка на голове не аргумент', en: 'a pillow over the ear is not an answer', kk: 'басыңа жастық басқаның дәлел емес' },
    ],
  },
  {
    id: 'suitcase',
    text: { ru: 'Чемодан не закрывается, потому что…', en: 'The suitcase won\'t close because…', kk: 'Чемодан жабылмай тұр, өйткені…' },
    ready: [
      { ru: 'в нём едет кот, и он не выйдет', en: 'the cat is going too, end of discussion', kk: 'ішінде мысық отыр, шықпайды' },
      { ru: 'внутри утюг «на всякий случай»', en: 'you packed an iron "just in case"', kk: '«керек болып қалар» деп үтік салдың' },
      { ru: 'сам ещё не решил, едет ли', en: 'it hasn\'t decided whether it\'s coming', kk: 'баратынын өзі әлі шешкен жоқ' },
      { ru: 'свитер вдохнул и держит воздух', en: 'a sweater took a deep breath and held it', kk: 'жемпір дем алып, жібермей тұр' },
    ],
  },
  {
    id: 'lamp',
    text: { ru: 'Настольная лампа моргнула дважды. Это значит…', en: 'The desk lamp blinked twice. That means…', kk: 'Үстел шамы екі рет жыпылықтады. Мұның мәні…' },
    ready: [
      { ru: '«да», а вопрос тебе известен', en: '"yes", and you know the question', kk: '«иә», ал сұрағын өзің білесің' },
      { ru: 'пора спать, и это не просьба', en: 'go to bed, and it isn\'t asking', kk: 'ұйықтайтын уақыт болды, бұл өтініш емес' },
      { ru: 'она подмигивала торшеру, не тебе', en: 'it was winking at the floor lamp, not you', kk: 'ол саған емес, еденшамға көз қысты' },
      { ru: 'внутри заступила ночная смена', en: 'the night shift has just started inside', kk: 'ішінде түнгі ауысым жұмысқа кірісті' },
    ],
  },
  {
    id: 'puddle',
    text: { ru: 'Лужа у подъезда существует так давно, что…', en: 'The puddle by the entrance has been there so long that…', kk: 'Кіреберістегі шалшықтың тұрғанына көп болды, тіпті…' },
    ready: [
      { ru: 'её нанесли на карту', en: 'it\'s on the map now', kk: 'картаға түсіріп қойды' },
      { ru: 'утки передают её по наследству', en: 'ducks pass it down through the family', kk: 'үйректер оны ұрпағына мұра етіп береді' },
      { ru: 'у неё есть свой прогноз погоды', en: 'it has its own weather forecast', kk: 'өзінің бөлек ауа райы болжамы бар' },
      { ru: 'дети старожилов помнят, где глубже', en: 'the locals know where the deep end is', kk: 'қай жері терең екенін бүкіл аула біледі' },
    ],
  },
  {
    id: 'fortune',
    text: { ru: 'В печенье с предсказанием лежала бумажка…', en: 'The fortune cookie said…', kk: 'Болжамы бар печеньенің ішінен шыққан қағаз…' },
    ready: [
      { ru: '«доедай, потом поговорим»', en: '"finish chewing and we\'ll talk"', kk: '«жеп бол, сосын сөйлесеміз»' },
      { ru: '«предыдущее предсказание неверно»', en: '"please ignore the previous cookie"', kk: '«алдыңғы болжам қате»' },
      { ru: '«оглянись, там тоже печенье»', en: '"look behind you, more cookies"', kk: '«артыңа қара, онда да печенье бар»' },
      { ru: '«помогите, тут очень тесно»', en: '"help, I\'m in a very small room"', kk: '«көмектесіңдер, мұнда өте тар»' },
    ],
  },
  {
    id: 'astronaut',
    text: { ru: 'Космонавт забыл дома…', en: 'The astronaut left at home…', kk: 'Ғарышкердің үйде ұмытып кеткені…' },
    ready: [
      { ru: 'бутерброд, теперь смотрит на него с орбиты', en: 'a sandwich, and can almost see it from orbit', kk: 'бутерброд, енді оған орбитадан қарап отыр' },
      { ru: 'выключить свет, и его видно из космоса', en: 'the lights on, and yes, they\'re visible from space', kk: 'шамды сөндіру, жарығы ғарыштан көрініп тұр' },
      { ru: 'ключи, но дверь всё равно в четырёхстах километрах', en: 'the keys, though the door is 250 miles down', kk: 'кілт, бірақ есік бәрібір төрт жүз шақырым төменде' },
      { ru: 'тапочки, хотя пола тут нет', en: 'the slippers, not that there\'s a floor', kk: 'тәпішке, әйтпесе мұнда еден де жоқ' },
    ],
  },
  {
    id: 'hen-egg',
    text: { ru: 'Курица и яйцо наконец решили, кто был первым…', en: 'The chicken and the egg finally settled who came first…', kk: 'Тауық пен жұмыртқа кім бірінші екенін ақыры шешті…' },
    ready: [
      { ru: 'омлет, он всегда приходит раньше', en: 'the omelet, it always gets there before both', kk: 'омлет, бәрінен бұрын сол келеді' },
      { ru: 'тот, кто задал этот вопрос', en: 'whoever asked the question', kk: 'осы сұрақты қойған адам' },
      { ru: 'петух, но его никто не спрашивал', en: 'the rooster, but nobody consulted him', kk: 'қораз, бірақ одан ешкім сұраған жоқ' },
      { ru: 'договорились на ничью', en: 'they agreed to call it a tie', kk: 'екеуі тең деп келісті' },
    ],
  },
  {
    id: 'ice-cream',
    text: { ru: 'Мороженое растаяло, и от него остались…', en: 'The ice cream melted, and all that\'s left is…', kk: 'Балмұздақ еріп кетті, одан қалғаны…' },
    ready: [
      { ru: 'невиновный рожок и две салфетки', en: 'an innocent cone and two napkins', kk: 'жазықсыз вафли мен екі майлық' },
      { ru: 'сладкие следы, ведут прямо к коту', en: 'a sweet trail leading straight to the cat', kk: 'тура мысыққа апаратын тәтті із' },
      { ru: 'воспоминания, в основном на рукаве', en: 'a memory, mostly on my sleeve', kk: 'жеңіме жабысқан естелік' },
      { ru: 'лужа и один очень счастливый муравей', en: 'a puddle and one very happy ant', kk: 'шалшық пен өте бақытты бір құмырсқа' },
    ],
  },
  {
    id: 'pyramid',
    text: { ru: 'Археологи открыли пирамиду, а там записка…', en: 'Archaeologists opened the pyramid and found a note…', kk: 'Археологтар пирамиданы ашса, ішінде хат жатыр…' },
    ready: [
      { ru: 'скоро буду, подождите пару тысяч лет', en: 'back soon, give me a few thousand years', kk: 'жақында келемін, екі-үш мың жыл күте тұрыңыздар' },
      { ru: 'уберите за собой песок', en: 'please sweep up the sand when you leave', kk: 'құмды өздеріңіз сыпырып кетіңіздер' },
      { ru: 'опять вы, мы же закрывали', en: 'you again, we had just locked up', kk: 'тағы сіздер ме, жаңа ғана жауып едік' },
      { ru: 'вход был с другой стороны, но молодцы', en: 'the entrance was on the other side, but well done', kk: 'есігі екінші жақта еді, бірақ жарайсыздар' },
    ],
  },
  {
    id: 'swing',
    text: { ru: 'Качели во дворе скрипят по ночам, потому что…', en: 'The swing outside creaks at night because…', kk: 'Ауладағы әткеншек түнде сықырлайды, өйткені…' },
    ready: [
      { ru: 'луна тоже любит покачаться', en: 'the moon likes a turn too', kk: 'айдың да тербелгісі келеді' },
      { ru: 'рассказывают горке, кто сегодня боялся', en: 'it\'s telling the slide who got scared today', kk: 'бүгін кім қорыққанын сырғанаққа айтып жатыр' },
      { ru: 'ветер сел и не слезает', en: 'the wind got on and won\'t get off', kk: 'жел мініп алып, түспей отыр' },
      { ru: 'зовут тебя, был уговор ещё на разок', en: 'you did promise it one more go', kk: 'тағы бір тебемін деп уәде бергенсің' },
    ],
  },
  {
    id: 'invisible-ink',
    text: { ru: 'Агент написал донесение невидимыми чернилами, и начальство…', en: 'The spy wrote the report in invisible ink, and headquarters…', kk: 'Тыңшы хабарын көрінбейтін сиямен жазып еді, орталық…' },
    ready: [
      { ru: 'похвалило за краткость', en: 'praised it for being concise', kk: 'қысқа жазғаны үшін мақтады' },
      { ru: 'три дня искало вторую страницу', en: 'spent three days looking for page two', kk: 'екінші бетін үш күн іздеді' },
      { ru: 'ответило тем же, переписка идёт отлично', en: 'wrote back the same way, and it\'s going great', kk: 'өзі де солай жауап берді, хат алмасу тамаша' },
      { ru: 'поставило печать, её тоже не видно', en: 'stamped it, and the stamp is invisible too', kk: 'мөр басты, ол да көрінбейді' },
    ],
  },
  {
    id: 'tree-house',
    text: { ru: 'Белка сдаёт дупло. Условия такие…', en: 'A squirrel is renting out her tree hollow. The rules are…', kk: 'Тиін ағаш қуысын жалға береді. Шарты мынадай…' },
    ready: [
      { ru: 'орехи не трогать, орехи считаны', en: 'don\'t touch the nuts, the nuts are counted', kk: 'жаңғаққа тиіспеңіз, бәрі санаулы' },
      { ru: 'тихие жильцы, желательно с хвостом', en: 'quiet tenants, tail preferred', kk: 'тыныш жалдаушы керек, құйрықты болса жақсы' },
      { ru: 'дятел приходит в шесть утра, это не обсуждается', en: 'the woodpecker starts at six, non-negotiable', kk: 'тоқылдақ таңғы алтыда келеді, талқыланбайды' },
      { ru: 'вид на лес, другого нет', en: 'forest view, there is no other view', kk: 'терезеден орман көрінеді, басқа көрініс жоқ' },
    ],
  },
  {
    id: 'drum-violin',
    text: { ru: 'Барабан и скрипка поселились вместе, и соседи…', en: 'The drum and the violin moved in together, and the neighbors…', kk: 'Барабан мен скрипка бір пәтерге көшіп келді, енді көршілер…' },
    ready: [
      { ru: 'просят их завести хотя бы арфу', en: 'are begging them to adopt a harp', kk: 'арфа да алыңдаршы деп жалынып жүр' },
      { ru: 'теперь засыпают под счёт', en: 'now fall asleep to a count of four', kk: '«бір, екі, үш» деп санап ұйықтайды' },
      { ru: 'аплодируют, но в стену', en: 'do applaud, but on the wall', kk: 'қол шапалақтайды, бірақ қабырғаға' },
      { ru: 'узнали, какие в доме тонкие стены', en: 'finally learned how thin the walls are', kk: 'қабырғаның жұқа екенін біліп алды' },
    ],
  },
  {
    id: 'last-page',
    text: { ru: 'Шкаф собрали точно по инструкции, и получился…', en: 'They followed the manual step by step and built…', kk: 'Шкафты нұсқаулық бойынша жинап еді, шыққаны…' },
    ready: [
      { ru: 'стол, но очень гордый', en: 'a table, though a very proud one', kk: 'үстел, бірақ өте тәкаппар' },
      { ru: 'шкаф и ещё полшкафа из лишних деталей', en: 'a wardrobe, plus half of another from spare parts', kk: 'бір шкаф, артық бөлшектен тағы жарты шкаф' },
      { ru: 'шкаф, который открывается только изнутри', en: 'a wardrobe that only opens from the inside', kk: 'тек іштен ашылатын шкаф' },
      { ru: 'хороший вечер и плохая полка', en: 'one good evening and one bad shelf', kk: 'жақсы кеш пен қисық сөре' },
    ],
  },
  {
    id: 'kangaroo',
    text: { ru: 'Кенгуру потеряла в сумке…', en: 'Somewhere in her pouch, the kangaroo has lost…', kk: 'Кенгурудың қалтасынан таппай жүргені…' },
    ready: [
      { ru: 'ключи, бутерброд и младшего', en: 'the keys, a sandwich and the youngest', kk: 'кілті, бутерброды және кенжесі' },
      { ru: 'чек с прошлой зимы', en: 'a receipt from last winter', kk: 'былтырғы қыстың чегі' },
      { ru: 'чужой телефон, он там звонит третий день', en: 'a phone, and it isn\'t even hers', kk: 'біреудің телефоны, үш күннен бері шырылдап жатыр' },
      { ru: 'конфету, теперь она часть сумки', en: 'a piece of candy that is now part of the pouch', kk: 'кәмпиті, ол қазір қалтаға жабысып қалған' },
    ],
  },
  {
    id: 'moon-rover',
    text: { ru: 'Луноход прислал домой первое сообщение…', en: 'The moon rover sent home its first message…', kk: 'Айға барған аппарат үйге алғашқы хабарын жіберді…' },
    ready: [
      { ru: 'пусто, сыра нет', en: 'it\'s empty, and there\'s no cheese', kk: 'бос жатыр, ірімшік жоқ' },
      { ru: 'колесо в пыли, можно я не буду мыть', en: 'wheels dusty, not washing them', kk: 'дөңгелегім шаң болды, жумай-ақ қояйыншы' },
      { ru: 'кто-то уже наследил', en: 'somebody has already walked here', kk: 'мұнда біреу жүріп өтіпті' },
      { ru: 'а обратно я на чём', en: 'quick question, how do I get back', kk: 'ал мен қалай қайтамын' },
    ],
  },
];

module.exports = { PROMPTS, WARMUPS };
