(() => {
  const texts = {
    ru: {
      title: "Шуми. Игры для компании",
      description: "Шуми. Присоединяйся с телефона или открой игру на общем экране как ведущий.",
      brand: "<span class=\"brand-syllable\">Шу<span class=\"brand-stress\" aria-hidden=\"true\">´</span></span><span>ми</span>",
      brandLabel: "Шуми",
      source: "Открытый код",
      language: "Язык",
      theme: "Тема оформления",
      lightTheme: "Светлая тема",
      darkTheme: "Тёмная тема",
      lightMode: "Светлая",
      darkMode: "Тёмная",
      closeDialog: "Закрыть игру",
      mascotButton: "Пощекотать Шуми",
      start: "Начать игру",
      format: "Ведущий открывает игру на телевизоре или ноутбуке. Игроки подключаются с телефонов по QR-коду или коду комнаты.",
      playerTitle: "Я игрок",
      playerText: "Введи код комнаты и своё имя.",
      hostTitle: "Я ведущий",
      hostText: "Открой комнату и выбери игру.",
      games: "Игры",
      chooseInRoom: "Игру выбирает ведущий в комнате.",
      moreGames: "Ещё игры",
      twoPlayers: "От 2 игроков",
      threePlayers: "От 3 игроков",
      telephonePlayers: "4–8 игроков",
      fakePlayers: "3–8 игроков",
      telephoneTitle: "Телефон без слов",
      telephoneText: "Нарисуй фразу или подпиши рисунок соседа. В конце на общем экране увидишь, как изменилась фраза.",
      drawTitle: "Рисуй и угадывай",
      drawText: "Один рисует секретное слово на телефоне, остальные видят рисунок на общем экране и отправляют догадки.",
      duelTitle: "Дуэль нелепых ответов",
      duelText: "Двое придумывают ответы на один вопрос. Остальные голосуют за тот, что смешнее.",
      fakeTitle: "Фальшивое определение",
      fakeText: "Придумай убедительное значение редкого слова и угадай настоящее среди ответов друзей.",
      voteTitle: "Кто из нас?",
      voteText: "Тайно выбери, кто из друзей лучше подходит под вопрос. На общем экране увидишь, кто набрал больше всего голосов.",
      dubTitle: "Не тот дубляж",
      dubText: "Озвучь немую сцену или напиши реплику без микрофона.",
      crowdTitle: "Угадай зал",
      crowdText: "Ответь на вопрос и предскажи самый популярный ответ.",
      quizTitle: "Квиз с уверенностью",
      quizText: "Ответь на вопрос и реши, сколько очков поставить на ответ.",
      dictationTitle: "Рисуй по словам",
      dictationText: "Один вслух объясняет, что рисовать. Остальные рисуют и угадывают слово.",
      showTitle: "Покажи, не говори",
      showText: "Покажи слово жестами, пока остальные угадывают.",
      impostorTitle: "Самозванец",
      impostorText: "Дай подсказку и вычисли того, кому досталась другая тема.",
      towerTitle: "Спаси башню",
      towerText: "Отвечай на вопросы вместе с командой, чтобы достроить башню.",
      monsterTitle: "Монстр на подиуме",
      monsterText: "Собери монстра и проголосуй за любимый образ.",
    },
    en: {
      title: "Shumy. Party games",
      description: "Shumy. Join from your phone or host a game on the shared screen.",
      brand: "<span class=\"brand-syllable\">Shu<span class=\"brand-stress\" aria-hidden=\"true\">´</span></span><span>my</span>",
      brandLabel: "Shumy",
      source: "Open source",
      language: "Language",
      theme: "Theme",
      lightTheme: "Light theme",
      darkTheme: "Dark theme",
      lightMode: "Light",
      darkMode: "Dark",
      closeDialog: "Close game",
      mascotButton: "Tickle Shumy",
      start: "Start a game",
      format: "The host opens the game on a TV or laptop. Players join on their phones with the QR code or room code.",
      playerTitle: "I’m a player",
      playerText: "Enter the room code and your name.",
      hostTitle: "I’m the host",
      hostText: "Open a room and choose a game.",
      games: "Games",
      chooseInRoom: "The host picks the game in the room.",
      moreGames: "More games",
      twoPlayers: "2 or more players",
      threePlayers: "3 or more players",
      telephonePlayers: "4–8 players",
      fakePlayers: "3–8 players",
      telephoneTitle: "Telephone Without Words",
      telephoneText: "Draw a phrase or caption the previous player’s drawing. See how the phrase changed on the shared screen.",
      drawTitle: "Draw and Guess",
      drawText: "One player draws a secret word on their phone. Everyone else watches the shared screen and sends guesses.",
      duelTitle: "Duel of Absurd Answers",
      duelText: "Two players answer the same question. Everyone else votes for the funnier answer.",
      fakeTitle: "Fake Definition",
      fakeText: "Invent a believable meaning for an unusual word, then pick the real definition from the group’s answers.",
      voteTitle: "Who’s Most Likely?",
      voteText: "Secretly pick the friend who best fits the prompt. See who got the most votes on the shared screen.",
      dubTitle: "Wrong Dub",
      dubText: "Record a line for a silent scene or type it without a microphone.",
      crowdTitle: "Guess the Crowd",
      crowdText: "Answer a question and predict the most popular answer.",
      quizTitle: "Confident Quiz",
      quizText: "Answer the question and decide how many points to stake on it.",
      dictationTitle: "Draw by Directions",
      dictationText: "One player gives directions out loud. Everyone else draws and guesses the word.",
      showTitle: "Show, Don’t Tell",
      showText: "Act out a word while everyone else guesses.",
      impostorTitle: "The Impostor",
      impostorText: "Give a clue and figure out who got a different topic.",
      towerTitle: "Save the Tower",
      towerText: "Answer questions with your team to finish building the tower.",
      monsterTitle: "Monster Runway",
      monsterText: "Build a monster and vote for your favorite look.",
    },
    kk: {
      title: "Шуми. Компанияға арналған ойындар",
      description: "Шуми. Телефоннан қосыл немесе ортақ экранда жүргізуші бол.",
      brand: "<span class=\"brand-syllable\">Шу<span class=\"brand-stress\" aria-hidden=\"true\">´</span></span><span>ми</span>",
      brandLabel: "Шуми",
      source: "Ашық код",
      language: "Тіл",
      theme: "Тақырып",
      lightTheme: "Ашық тақырып",
      darkTheme: "Қараңғы тақырып",
      lightMode: "Ашық",
      darkMode: "Қараңғы",
      closeDialog: "Ойынды жабу",
      mascotButton: "Шумиді қытықтау",
      start: "Ойынды бастау",
      format: "Жүргізуші ойынды теледидарда немесе ноутбукте ашады. Ойыншылар телефоннан QR код не бөлме коды арқылы қосылады.",
      playerTitle: "Мен ойыншымын",
      playerText: "Бөлме кодын және атыңды енгіз.",
      hostTitle: "Мен жүргізушімін",
      hostText: "Бөлме ашып, ойынды таңда.",
      games: "Ойындар",
      chooseInRoom: "Ойынды бөлмеде жүргізуші таңдайды.",
      moreGames: "Басқа ойындар",
      twoPlayers: "Кемінде 2 ойыншы",
      threePlayers: "Кемінде 3 ойыншы",
      telephonePlayers: "4–8 ойыншы",
      fakePlayers: "3–8 ойыншы",
      telephoneTitle: "Сөзсіз телефон",
      telephoneText: "Сөйлемді суретке сал немесе алдыңғы ойыншының суретін сөзбен сипатта. Соңында сөйлемнің қалай өзгергенін ортақ экраннан көресің.",
      drawTitle: "Сурет сал да тап",
      drawText: "Бір ойыншы жасырын сөзді телефонында суретке салады. Қалғандары суретті ортақ экраннан көріп, жауабын жібереді.",
      duelTitle: "Күлкілі жауаптар жекпе-жегі",
      duelText: "Екі ойыншы бір сұраққа жауап ойлап табады. Қалғандары күлкілі жауапқа дауыс береді.",
      fakeTitle: "Жалған анықтама",
      fakeText: "Сирек сөзге нанымды анықтама ойлап тап. Сосын достарыңның жауаптарының арасынан шын анықтаманы тап.",
      voteTitle: "Кім көбірек?",
      voteText: "Сұраққа ең сай келетін досыңды жасырын таңда. Кім ең көп дауыс жинағанын ортақ экраннан көресің.",
      dubTitle: "Қате дубляж",
      dubText: "Дыбыссыз көріністі дыбыста немесе микрофонсыз мәтін жаз.",
      crowdTitle: "Көпшілікті тап",
      crowdText: "Сұраққа жауап бер де, ең көп таңдалатын жауапты болжа.",
      quizTitle: "Сенімді квиз",
      quizText: "Сұраққа жауап бер де, жауабыңа қанша ұпай тігетініңді шеш.",
      dictationTitle: "Айтқандай сал",
      dictationText: "Бір ойыншы не салу керегін дауыстап түсіндіреді. Қалғандары сурет салып, сөзді табады.",
      showTitle: "Көрсет, айтпа",
      showText: "Сөзді қимылмен көрсет, қалғандары тапсын.",
      impostorTitle: "Жалған ойыншы",
      impostorText: "Тақырыбыңа ишара бер де, кімге басқа тақырып түскенін тап.",
      towerTitle: "Мұнараны құтқар",
      towerText: "Мұнараны салып бітіру үшін командаңмен бірге сұрақтарға жауап бер.",
      monsterTitle: "Монстрлар подиумы",
      monsterText: "Монстр құрастыр да, ұнаған бейнеге дауыс бер.",
    },
  };
  const switcher = document.querySelector(".languages");
  const buttons = switcher.querySelectorAll("button");

  function readSaved() {
    try { return localStorage.getItem("shumy-language"); } catch { return null; }
  }

  function apply(language, scope = document) {
    const dictionary = texts[language] || texts.ru;
    if (scope === document) {
      document.documentElement.lang = language;
      document.title = dictionary.title;
      document.querySelector('meta[name="description"]').content = dictionary.description;
    }
    const hostLink = scope.querySelector(".entry-card.host");
    if (hostLink) {
      const hostUrl = new URL(hostLink.href);
      hostUrl.searchParams.set("shumyLang", language);
      hostLink.href = hostUrl.href;
    }
    const brand = scope.querySelector(".brand-name");
    brand.innerHTML = dictionary.brand;
    brand.setAttribute("aria-label", dictionary.brandLabel);
    scope.querySelectorAll("[data-i18n]").forEach(element => { element.innerHTML = dictionary[element.dataset.i18n]; });
    scope.querySelectorAll("[data-i18n-label]").forEach(element => element.setAttribute("aria-label", dictionary[element.dataset.i18nLabel]));
    scope.querySelectorAll("[data-language]").forEach(button => button.setAttribute("aria-pressed", String(button.dataset.language === language)));
  }

  buttons.forEach(button => button.addEventListener("click", () => {
    const language = button.dataset.language;
    const commit = () => apply(language);
    if (language === document.documentElement.lang) return;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches && window.shumyRevealLanguage) {
      window.shumyRevealLanguage(language, preview => apply(language, preview), commit);
    } else {
      commit();
    }
    try { localStorage.setItem("shumy-language", language); } catch {}
  }));

  switcher.hidden = false;
  const saved = readSaved();
  apply(texts[saved] ? saved : "ru");
})();
