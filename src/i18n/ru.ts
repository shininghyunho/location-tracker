import { endSentence, formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, count } = formatters('ru');

// other는 1,5 같은 소수에 쓴다
const days = (n: number) => count(n, { one: 'день', few: 'дня', many: 'дней', other: 'дня' });
const nights = (n: number) => count(n, { one: 'ночь', few: 'ночи', many: 'ночей', other: 'ночи' });
const visits = (n: number) => count(n, { one: 'визит', few: 'визита', many: 'визитов', other: 'визита' });
const trips = (n: number) => count(n, { one: 'поездка', few: 'поездки', many: 'поездок', other: 'поездки' });
const places = (n: number) => count(n, { one: 'место', few: 'места', many: 'мест', other: 'места' });
const times = (n: number) => count(n, { one: 'раз', few: 'раза', many: 'раз', other: 'раза' });
const unnamed = (n: number) =>
  count(n, { one: 'место без названия', few: 'места без названия', many: 'мест без названия', other: 'места без названия' });
const points = (n: number) => count(n, { one: 'точка', few: 'точки', many: 'точек', other: 'точки' });
const stays = (n: number) =>
  count(n, { one: 'остановка', few: 'остановки', many: 'остановок', other: 'остановки' });

const list = new Intl.ListFormat('ru');

const changeWord = (pct: number) => `${pct > 0 ? 'больше' : 'меньше'} на ${Math.abs(pct)} %`;

export const ru: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'Место без названия',

  common: {
    close: 'Закрыть',
    cancel: 'Отмена',
    later: 'Позже',
    next: 'Далее',
    prev: 'Назад',
    today: 'Сегодня',
    prevMonth: 'Предыдущий месяц',
    nextMonth: 'Следующий месяц',
    noStaysOnDate: 'За эту дату остановок не записано',
    noStaysInPeriod: 'За этот период остановок не записано',
    noStaysYet: 'Статистика появится, когда вы пробудете в одном месте не меньше 10 минут и уйдёте',
    newGuide: 'Новая подсказка',
  },

  date: {
    duration: (h, m) => (h > 0 ? (m > 0 ? `${h} ч ${m} мин` : `${h} ч`) : `${m} мин`),
    hours: (h) => `${int(h)} ч`,
    clockHour: (h) => `${h}:00`,
    daysAgo: (n) => `${days(n)} назад`,
    yesterday: 'вчера',
    withWeekday: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (накануне)`,
    onNextDay: (time) => `${time} (на след. день)`,
    onDay: (time, month, day) => `${time} (${day}.${String(month).padStart(2, '0')})`,
    monthDayWeekday: (monthDay, weekday) => `${weekday}, ${monthDay}`,
  },

  home: {
    todayMark: '(сегодня)',
    prevDay: 'Предыдущий день',
    nextDay: 'Следующий день',
    collecting: '● Запись',
    notCollecting: '○ Нет записи',
    importing: 'Импорт…',
    confirmDelete: 'Удалить эту остановку?',
    myLocation: 'Моё местоположение',
  },

  nav: {
    label: 'Основные экраны',
    home: 'Главная',
    stats: 'Данные',
    search: 'Поиск',
    settings: 'Настройки',
    unseenStats: 'есть непросмотренная статистика',
    importGuide: 'доступна инструкция по импорту',
  },

  settings: {
    title: 'Настройки',
    import: 'Импорт',
    export: 'Экспорт',
    storage: 'Хранилище',
    theme: 'Тема',
    themeHint: 'Выберите светлый или тёмный экран',
    report: 'Сообщить о проблеме',
    about: 'О приложении',
    aboutHint: 'Описание приложения и версия',
  },

  theme: {
    title: 'Тема',
    system: 'Как в системе',
    systemDesc: 'Соответствует тёмному режиму телефона',
    light: 'Светлая',
    lightDesc: 'Всегда использовать светлый экран',
    dark: 'Тёмная',
    darkDesc: 'Всегда использовать тёмный экран',
  },

  language: {
    system: 'Как в системе',
    systemDesc: 'Соответствует языку телефона. Если он не поддерживается, используется английский',
  },

  stay: {
    ongoing: 'сейчас',
    lasting: (duration) => `уже ${duration}`,
    here: 'Вы здесь',
    hereNamed: (label) => `${label} (текущее место)`,
    canName: 'Вы можете дать этому месту название',
    tapToName: 'Нажмите, чтобы назвать',
    edit: 'Изменить',
    delete: 'Удалить',
  },

  label: {
    title: 'Название места',
    placeholder: 'Например: Дом, Работа',
    renameAll: (n) => `Изменятся вместе: ${visits(n)}`,
    renameNearby: (n, r) => `Изменятся вместе в радиусе ${int(r)} м: ${visits(n)}`,
    removeOne: 'Название удалится только у этого визита',
    removeButton: 'Удалить название',
    merge: (name, n) =>
      parts(
        b(`«${name}»`),
        ` уже используется: ${stays(n)}. Если сохранить, они будут объединены в одно место.`,
      ),
    mergeButton: 'Объединить',
    merging: 'Объединение…',
    save: 'Сохранить',
    saving: 'Сохранение…',
    suggest: 'Предложить места рядом',
    suggesting: 'Поиск мест рядом…',
    noSuggestions: 'Рядом ничего не найдено',
    suggestError: {
      quota: 'Достигнут дневной лимит подсказок. Попробуйте завтра.',
      auth: 'Возникла проблема с настройкой подсказок.',
      network: 'Не удалось получить подсказки из-за ошибки сети.',
      unknown: 'Не удалось получить подсказки. Введите название сами.',
    },
  },

  placeCalendar: {
    none: 'В этом месяце визитов нет',
    summary: (n, streak) => `Дней с визитами в этом месяце: ${n} · самая длинная серия: ${days(streak)}`,
  },

  collector: {
    title: 'Состояние записи',
    status: 'Состояние',
    on: 'Включена · каждую минуту',
    off: 'Выключена',
    permission: 'Доступ к геоданным',
    always: 'Разрешён в любом режиме',
    whenInUse: 'Разрешён только при использовании приложения',
    denied: 'Запрещён',
    unknown: 'Неизвестно',
    total: 'Записано точек',
    points: (n) => int(n),
    batteryWarning: 'Экономия заряда может прерывать запись.',
    batteryFix: 'Не допускать прерываний',
    start: 'Начать запись',
    stop: 'Остановить запись',
    stopWarning: 'Если остановить запись, перемещения не будут сохраняться, пока вы не включите её снова.',
    keep: 'Продолжить запись',
    confirmStop: 'Остановить',
    webOnly: 'Запись в фоновом режиме работает только на устройствах Android. Веб-версия нужна для просмотра интерфейса.',
  },

  permission: {
    title: 'Записывать местоположение, даже когда вы не пользуетесь приложением?',
    intro: parts(
      'Location Tracker ',
      b('собирает данные о местоположении, даже когда приложение закрыто или не используется'),
      ', чтобы работали следующие функции.',
    ),
    uses: [
      'Показ вашего маршрута за день на карте',
      'Автоматическая запись в хронологию, где и сколько времени вы провели',
      'Статистика времени, проведённого в каждом месте',
      'Показ текущего и предыдущего места в виджете на главном экране',
    ],
    storage:
      'Ваше местоположение и время сохраняются на этом телефоне примерно раз в минуту и не отправляются разработчику. Запись можно выключить в любой момент: её состояние показано вверху экрана «Главная».',
    thirdParty:
      'Когда вы смотрите карту, видимая область отправляется в OpenStreetMap. Когда вы нажимаете «Предложить места рядом», координаты этого места отправляются в Kakao.',
    next: parts(
      'Если вы согласитесь, появится запрос на доступ к геоданным. Чтобы запись продолжалась после закрытия приложения, выберите ',
      b('«Разрешить в любом режиме»'),
      '.',
    ),
    decline: 'Не согласен(на)',
    accept: 'Согласиться и продолжить',
    whenInUseNotice:
      'Доступ к геоданным разрешён только при использовании приложения. После его закрытия запись останавливается.',
    deniedNotice: 'Нет доступа к геоданным, поэтому запись невозможна.',
    requestAgain: 'Запросить доступ снова',
    manual:
      'Если окно не появилось, откройте Настройки > Приложения > Location Tracker > Разрешения > Местоположение и выберите «Разрешить в любом режиме».',
  },

  battery: {
    title: 'Запись без прерываний',
    body: parts(
      'Чтобы экономить заряд, Android может останавливать приложения, которыми вы не пользуетесь. Тогда перемещения могут не записываться, пока вы снова не откроете приложение. Нажмите ',
      b('«Разрешить» или «ОК»'),
      ' в следующем окне, чтобы запись могла возобновляться сама.',
    ),
    note: 'Запись уже включена. Чтобы сделать это позже, нажмите «Запись» вверху экрана «Главная».',
    continue: 'Продолжить',
  },

  about: {
    intro: parts(
      b('Location Tracker'),
      ' каждый день ',
      b('записывает, где вы проводите больше всего времени', 'blue'),
      ', и показывает это в виде ',
      b('статистики', 'blue'),
      '.',
    ),
    privacy: parts(
      'Сервера нет. Все записи ',
      b('хранятся только на вашем телефоне', 'green'),
      '. Однако эти функции отправляют нужные им данные:',
    ),
    sends: [
      'Просмотр карты: видимая область — в OpenStreetMap',
      'Нажатие «Предложить места рядом»: координаты этого места — в Kakao',
      'Сообщение о проблеме: его содержание — в GitHub (доступно всем)',
    ],
    timeline: parts(
      'Вы также можете импортировать ',
      b('хронологию Google Карт', 'blue'),
      ' и продолжить с неё.',
    ),
    version: (v) => `Версия ${v}`,
    privacyPolicy: 'Политика конфиденциальности (на английском)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'Сторонние лицензии',
  },

  licenses: {
    intro:
      'Это сторонние библиотеки, входящие в Location Tracker. Нажмите на название, чтобы прочитать лицензию. На собственный код Location Tracker распространяются не эти лицензии, а PolyForm Noncommercial 1.0.0.',
    failed: 'Не удалось загрузить список.',
    loading: 'Загрузка…',
  },

  update: {
    title: 'Доступна новая версия',
    keepsData: 'При обновлении история местоположений сохранится.',
    latest: 'У вас последняя версия.',
    downloading: (v) => `Загружается v${v}.`,
    ready: (v) => `Версия v${v} загружена. Если экран установки не появился, нажмите [Установить].`,
    checking: 'Проверка…',
    install: 'Установить',
    update: 'Обновить',
    checkFailed: 'Не удалось проверить наличие новой версии. Проверьте подключение к интернету и повторите попытку.',
    downloadFailed: 'Не удалось загрузить. Повторите попытку.',
    installFailed: 'Не удалось открыть экран установки. Повторите попытку.',
  },

  import: {
    title: 'Импорт хронологии Google',
    stepAlt: (step) => `Импорт, шаг ${step}`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'Найдите «Сервисы геолокации» в настройках Android',
      'Нажмите «Сервисы геолокации» в результатах поиска',
      'Нажмите «Хронология»',
      'Выберите аккаунт Google и нажмите «Экспортировать хронологию», чтобы сохранить файл Timeline.json',
      'Нажмите кнопку ниже и выберите сохранённый файл Timeline.json. Готово!',
    ],
    screenshotNote: 'Изображения на английском языке. Кнопки расположены там же.',
    pickFile: 'Выбрать файл',
    done: (p, s) => `Импорт завершён, добавлено: ${points(p)} и ${stays(s)}`,
    empty:
      'В этом файле нет истории местоположений. Убедитесь, что в хронологии Google Карт есть записи, и экспортируйте её снова.',
    failed: 'Не удалось импортировать. Проверьте формат файла.',
  },

  backup: {
    title: 'Резервная копия',
    intro: 'Экспортируйте все точки и остановки в один файл.',
    kept: 'Сохранено',
    counts: (p, s) => `${points(p)} · ${stays(s)}`,
    last: 'Последний экспорт',
    never: 'Никогда',
    exporting: 'Экспорт…',
    export: 'Экспортировать в JSON',
    note: 'Отправьте файл в облако или мессенджер, чтобы сохранить его. Восстановить данные можно в любой момент через «Импорт».',
    failed: 'Не удалось экспортировать. Проверьте свободное место.',
  },

  storage: {
    title: 'Хранилище',
    used: (size) => `Сейчас занято: ${size}`,
    checking: '(проверка…)',
    unlimited: 'Без ограничений',
    unlimitedDesc: 'Никогда не удалять записи ради экономии места',
    limitDesc: (size) => `Удалять самые старые точки, если занято больше ${size}`,
    confirm: (used, limit) =>
      `Сейчас занято ${used}. Если установить лимит ${limit}, старые точки будут удалены без возможности восстановления. Продолжить?`,
    note: 'Проверка выполняется раз в день при открытии приложения. За дни с удалёнными точками маршрут на карте не показывается, но места и статистика сохраняются.',
  },

  report: {
    titles: { 1: 'В чём проблема?', 2: 'Расскажите подробнее', 3: 'Отправить это сообщение?' },
    categories: {
      record: {
        label: 'Записи отсутствуют или неверны',
        desc: 'Места или поездки не соответствуют действительности',
      },
      button: { label: 'Кнопка не работает', desc: 'Импорт, экспорт, сохранение и другое' },
      screen: { label: 'Экран выглядит неправильно', desc: 'Текст обрезан или перекрывается' },
      other: { label: 'Другое', desc: 'Опишите на следующем шаге' },
    },
    fail: {
      network: 'Проверьте подключение к интернету и отправьте снова. Ваш текст сохранён.',
      busy: 'Сейчас много сообщений. Отправьте снова через минуту. Ваш текст сохранён.',
      server: 'Проблема на сервере. Отправьте снова позже. Ваш текст сохранён.',
    },
    done: 'Сообщение отправлено',
    thanks: 'Спасибо, что сообщили. Мы проверим.',
    imagesFailed: 'Некоторые изображения не удалось загрузить',
    textDelivered: 'Ваш текст доставлен.',
    prompt: 'Расскажите, что вы нажали и что произошло.',
    detail: 'Подробности',
    publicWarning:
      'Ваше сообщение и изображения увидят все. Не указывайте домашний адрес и имя. Поле можно оставить пустым.',
    publicNote: 'Следующее будет опубликовано на GitHub. Входить в аккаунт не нужно.',
    rowProblem: 'Проблема',
    rowMessage: 'Описание',
    rowImages: 'Фото',
    rowVersion: 'Версия',
    rowDevice: 'Телефон',
    rowErrors: 'Ошибки',
    noMessage: '(пусто)',
    noErrors: '(нет)',
    notIncluded: 'Координаты, названия мест и время визитов автоматически не добавляются.',
    failTitle: 'Не удалось отправить сообщение',
    submit: 'Отправить',
    submitting: 'Отправка…',
    retry: 'Отправить снова',
    android: 'Android',
    unknownDevice: 'Неизвестно',
    repeated: (n) => `(${times(n)})`,
    images: 'Изображения (необязательно)',
    imageAlt: (i) => `Прикреплённое изображение ${i}`,
    imageRemove: (i) => `Убрать изображение ${i}`,
    imageAdd: 'Добавить изображение',
    imageFile: 'Файл изображения',
    add: 'Добавить',
    adding: 'Добавление…',
    imageRejected: 'Некоторые изображения не удалось добавить. Поддерживаются только PNG, JPG и WebP.',
    imageLimit: (max) => `Максимальное число изображений: ${max}.`,
  },

  crash: {
    title: 'Не удалось показать экран',
    desc: 'Нажмите кнопку, чтобы отправить сведения об ошибке. Писать ничего не нужно.',
    publicNote:
      'Отправленное будет опубликовано, и его увидят все. Местоположение и названия мест автоматически не добавляются.',
    send: 'Отправить ошибку',
    sending: 'Отправка…',
    resend: 'Отправить снова',
    restart: 'Перезапустить',
    viewContents: 'Посмотреть, что будет отправлено',
    contents: 'Что будет отправлено',
    sent: 'Ошибка отправлена',
    alreadySent: 'Вы уже отправили эту ошибку. Мы проверим.',
    failTitle: 'Не удалось отправить ошибку',
    fail: {
      network: 'Проверьте подключение к интернету и отправьте снова.',
      busy: 'Сейчас много сообщений. Отправьте снова через минуту.',
      server: 'Проблема на сервере. Отправьте снова позже.',
    },
  },

  search: {
    title: 'Поиск мест',
    placeholder: 'Поиск по названию места',
    recent: 'Недавние запросы',
    removeRecent: (label) => `Убрать «${label}» из недавних запросов`,
    mostVisited: 'Самые посещаемые',
    noMatch: 'Подходящих мест нет',
    labelMark: 'Название',
    summary: (n, total) => `${visits(n)} · всего ${total}`,
    lastVisit: (when) => `последний визит: ${when.toLowerCase()}`,
    recentVisits: 'Недавние визиты',
    recentVisitsDesc: 'Нажмите на дату, чтобы открыть хронологию за этот день',
  },

  stats: {
    title: 'Статистика',
    units: { day: 'День', week: 'Неделя', month: 'Месяц', year: 'Год' },
    unseen: (unit) => `${unit} (ещё не просмотрено)`,
    unseenNote: (units) => `Также доступна статистика: ${list.format(units.map((u) => u.toLowerCase()))}.`,
    prevPeriod: 'Предыдущий период',
    nextPeriod: 'Следующий период',
    visits,
    placeCount: places,
    dayCount: days,
    km: (m) => `${fixed1(m / 1000)} км`,
    kmInt: (m) => `${int(Math.round(m / 1000))} км`,
    cell: {
      km: (v) => `${v} км`,
      times: (v) => v,
      places: (v) => v,
      days: (v) => v,
      daysPerWeek: (v) => `${v}/нед.`,
      percentPoint: (v) => `${v} п. п.`,
    },
    same: 'Так же',
    change: 'Разница',
    distance: 'Расстояние',
    moveTime: 'Время в пути',
    trips: 'Поездки',
    placesVisited: 'Посещено мест',
    outTime: 'Время вне дома',
    moving: 'В пути',
    noRecord: 'Нет данных',
    unnamedAndOther: 'Места без названия и другие',
    partlyRecorded: (elapsed, recorded) => `Записано дней: ${recorded} из ${elapsed}.`,
    placesTitle: 'Места',
    byDuration: 'Сначала самые долгие',
    byVisits: 'Сначала самые посещаемые',
    tapHint: 'Нажмите, чтобы увидеть дни и часы',
  },

  day: {
    types: {
      sparse: 'Недостаточно данных',
      far: 'День дальних поездок',
      many: 'День во многих местах',
      fresh: 'День в новом месте',
      still: 'День почти в одном месте',
      ongoing: 'День ещё идёт',
      unusual: 'Не такой день, как обычно',
      usual: 'Обычный день',
    },
    longest: (place, duration) =>
      parts('Из мест с названием дольше всего вы были здесь: ', b(place), ', ', b(duration), '.'),
    noNamed: parts('Вы не были ни в одном месте с названием.'),
    moved: (n, distance) => parts('За день: ', b(trips(n)), ', расстояние — ', b(distance), '.'),
    notMoved: parts('Вы больше никуда не ездили.'),
    kinds: { first: 'Впервые', record: 'Рекорд', count: 'Счёт', comeback: 'Снова' },
    recordTitle: (name, value) => `${name}: ${value}`,
    mostEver: 'Наибольшее значение с начала записи.',
    mostThisYear: 'Наибольшее значение с начала этого года.',
    mostInYear: (year) => `Наибольшее значение за ${year} год на тот день.`,
    mostSince: (monthDay, year) => endSentence(`Наибольшее значение с ${monthDay}${year ? ` ${year}` : ''}`),
    firstVisit: 'Ваш первый визит.',
    unnamedCount: unnamed,
    firstArea: 'Раньше вы никогда не останавливались поблизости.',
    nthVisit: (n) => `Визит номер ${n}.`,
    backAfter: (n) => `Перерыв между визитами: ${days(n)}.`,
    cutoff: (time) => `По данным до ${time}. К концу дня может измениться.`,
    timeline: '24 часа',
    discoveriesToday: 'Главное за сегодня',
    discoveries: 'Главное за день',
    usualTitle: 'Не так, как обычно',
    usualDesc: (isWeekend) =>
      `Вертикальная линия — медиана по ${isWeekend ? 'выходным' : 'будням'} с визитами за последние 90 дней`,
    usualDiff: (diff, isLonger) => `на ${diff} ${isLonger ? 'дольше' : 'меньше'}`,
    usualDetail: (duration, usual) => `В этот день ${duration}, обычно ${usual}`,
    compareToday: 'По сравнению со вчерашним днём',
    comparePast: 'По сравнению с предыдущим днём',
    noPrevToday: 'За вчера данных нет, поэтому показан только сегодняшний день.',
    noPrevPast: 'За предыдущий день данных нет, поэтому показан только этот день.',
    bothUntil: (time) => `Оба дня с 0:00 до ${time}`,
    yesterday: 'Вчера',
    dayBefore: 'Накануне',
    thisDay: 'Этот день',
  },

  week: {
    types: {
      sparse: 'Недостаточно данных',
      ongoing: 'Неделя ещё идёт',
      away: 'Неделя вне дома',
      farWeekend: 'Дальние поездки в выходные',
      farWeekday: 'Дальние поездки в будни',
      far: 'Неделя дальних поездок',
      home: 'Неделя в основном дома',
      weekendOut: 'Больше времени вне дома в выходные',
      weekdayOut: 'Больше времени вне дома в будни',
      even: 'Будни и выходные похожи',
    },
    longestOut: (day, duration) => parts('День, когда вы дольше всего были вне дома: ', b(day), ', ', b(duration), '.'),
    distanceShare: (distance, pct, day) =>
      parts('Общее расстояние — ', b(distance), `. Самый дальний день: ${day}, `, b(`${pct} %`), ' пути.'),
    stayedIn: (names) => parts('Дни, когда вы никуда не ездили: ', b(list.format(names)), '.'),
    habit: { more: 'Чаще обычного', none: 'Не на этой неделе', less: 'Реже обычного', same: 'Как обычно' },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `По данным до: ${until}. К концу недели может измениться.`,
    dayDetail: (d) => `вне дома ${d.out}, ${trips(d.trips)} (${d.distance}), ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}: ${detail}`,
    unknown: 'Неизвестно',
    none: 'Нет',
    habitDetail: (usual, now) => `Обычно ${days(usual)} в неделю, на этой неделе ${days(now)}`,
    thisWeek: 'Эта нед.',
    weeksAgo: (n) => `${n} нед. назад`,
    habitNote: '«Обычно» — среднее за предыдущие 4 недели.',
    timeline: 'Хронология за 7 дней',
    timelineDesc: 'Нажмите на день, чтобы увидеть его данные',
    split: 'Будни и выходные',
    splitDesc: 'В среднем за день. Время вне дома — время вдали от места ночлега',
    weekday: 'Будни',
    weekend: 'Выходные',
    difference: 'Разн.',
    splitNote: (weekdays, weekend, until) =>
      `Среднее по дням (будни: ${weekdays}, выходные: ${weekend}), по данным до: ${until}.`,
    splitEmpty: 'Появится, когда будут данные минимум за 3 будних дня и выходные.',
    firstOut: 'Первый выход каждого дня',
    firstOutDesc: (median) =>
      `Когда вы впервые вышли после 4:00${median === null ? '' : `. Медиана по будням: ${median}`}`,
    habits: 'Привычки по местам',
    habitsDesc: (until) =>
      `Дней в неделю в местах, где вы часто бываете${until === null ? '' : `. Прошлые недели тоже считаются до: ${until}`}`,
    compare: 'По сравнению с последними 4 неделями',
    compareUntil: (until) => `Прошлые недели тоже считаются до: ${until}`,
    compareDesc: 'Среднее за неделю по 4 предыдущим неделям',
    average: 'Сред. 4 нед.',
    daysOut: 'Дней с выходом',
    prevDistances: (distances) =>
      `Расстояние за предыдущие 4 недели (от старых к новым): ${distances.join('; ')}`,
    compareEmpty: 'Появится, когда эта и 4 предыдущие недели будут записаны полностью.',
  },

  month: {
    types: {
      ongoing: 'Месяц ещё идёт',
      sparse: 'Недостаточно данных',
      moved: 'Месяц смены жилья',
      far: 'Месяц дальних поездок',
      twoHomes: 'Месяц жизни в двух местах',
      manyHomes: 'Месяц жизни в нескольких местах',
      home: 'Месяц в основном дома',
      usual: 'Обычный месяц',
    },
    typeOften: (place) => `Месяц частых визитов: ${place}`,
    movedHome: (from, to) =>
      parts('Место, где вы чаще всего ночуете, изменилось: раньше ', b(from), ', теперь ', b(to), '.'),
    slept: (first, second) =>
      parts(
        'Где вы ночевали: ',
        b(first.place),
        `, ${nights(first.nights)}`,
        ...(second ? ['; ', b(second.place), `, ${nights(second.nights)}`] : []),
        '.',
      ),
    often: (place, n) =>
      parts('Кроме мест ночлега, чаще всего вы бывали здесь: ', b(place), ', ', b(days(n)), '.'),
    top3: (distance, pct) => parts(`Из ${distance} пути `, b(`${pct} %`), ' пришлось всего на 3 дня.'),
    keyDay: {
      farthest: 'Самое большое расстояние',
      many: 'Больше всего мест',
      fresh: 'Больше всего новых мест',
      nextFarthest: 'Второе по величине расстояние',
    },
    newPlaceCount: (n) =>
      count(n, { one: 'новое место', few: 'новых места', many: 'новых мест', other: 'нового места' }),
    streakVisit: (place) => `Дни с визитами: ${place}`,
    streakSleep: (place) => `Ночи: ${place}`,
    streakOut: 'Дни, когда вы выходили',
    streakIn: 'Дни, когда вы не выходили',
    sleptAt: (place) => `ночлег: ${place}`,
    noSleep: 'нет данных о ночлеге',
    trips: (n, distance) => `${trips(n)}, ${distance}`,
    noTrips: 'без поездок',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}: ${sleep}, ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}: нет данных`,
    dayLabel: (day, status) => `День ${day}: ${status}`,
    future: 'ещё не наступил',
    nights: (place, n) => `${place}: ${nights(n)}`,
    missing: (n) => `Нет данных: ${days(n)}`,
    cutoff: (monthDay) => `${endSentence(`По данным до ${monthDay}`)} К концу месяца может измениться.`,
    sleep: 'Где вы ночевали',
    sleepDesc: 'Где вы были в 4:00. Нажмите на дату, чтобы увидеть её данные',
    keyDays: 'Главные дни месяца',
    unnamedCount: unnamed,
    routes: 'Частые маршруты',
    routesDesc: 'Туда и обратно вместе, от 3 поездок',
    routesEmpty: 'Нет маршрутов с 3 и более поездками.',
    regulars: 'Как часто вы там бывали',
    regularsDesc: 'Места с визитами в 4 и более дня. Каждая клетка — один день',
    regularsEarly: 'Появится через 10 дней.',
    regularsSparse: 'Не рассчитано: слишком много дней без данных.',
    regularsEmpty: 'Нет мест с визитами в 4 и более дня.',
    everyDays: (n) => `Раз в ${days(n)}`,
    visitedDays: (dates) => `Дни визитов: ${dates.join(', ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `Дней с визитами: ${n}, самый долгий перерыв: ${days(maxGap)}${prevGap === null ? '' : `, в прошлом месяце раз в ${days(prevGap)}`}`,
    streaks: 'Самые длинные серии',
    streaksDesc: 'Считаются только в пределах этого месяца',
    inARow: (n) => `${days(n)} подряд`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'Новые места',
    newPlacesEmpty: 'Новых мест не было.',
    firstVisit: (day) => `Первый визит: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}: ${d.count}`).join(', ')}${hasMore ? ' и другие' : ''}`,
    compare: 'По сравнению с прошлым месяцем',
    compareDesc: (prev, cur) =>
      `Среднее по дням с данными (прошлый месяц: ${days(prev)}, этот месяц: ${days(cur)})`,
    lastMonth: 'Прошлый',
    thisMonth: 'Этот',
    compareEmpty: 'Появится, когда в обоих месяцах будет минимум 10 дней с данными.',
    dailyDistance: 'Расстояние в день',
    dailyTrips: 'Поездок в день',
    dailyPlaces: 'Мест в день',
    outRatio: 'Доля дней с выходом',
  },

  year: {
    title: (year) => `Итоги ${year} года`,
    topMoved: (first, second) =>
      parts(
        'Во втором полугодии изменилось место, где вы проводите больше всего времени: раньше ',
        b(first),
        ', теперь ',
        b(second),
        '.',
      ),
    goneLine: (place, n, lastDay) =>
      parts(`${place}: вы были там ${times(n)}, но `, b(`последний визит — ${endSentence(lastDay)}`)),
    busiest: (month, distance, ratio) =>
      parts('Больше всего вы перемещались в этом месяце: ', b(`${month} — ${distance}`), `. Это в ${times(ratio)} больше среднего за остальные месяцы.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'По сравнению с предыдущим годом: поездок в день ',
        tripsPct === null ? 'примерно столько же' : b(changeWord(tripsPct)),
        ', расстояние в день ',
        distancePct === null ? 'примерно такое же' : b(changeWord(distancePct)),
        '.',
      ),
    dailyDistance: 'Среднее расстояние в день',
    dailyTrips: 'В среднем поездок в день',
    placeVisits: (name, labelCount) =>
      `Визиты: ${name}${labelCount > 1 ? ` (${places(labelCount)} вместе)` : ''}`,
    noNamed: 'Вы не дали названия ни одному месту.',
    unnamedNote: (n) =>
      `Места без названия (${visits(n)}) не входят в рейтинг, так как это разные места.`,
    rising: 'Новые любимые места',
    risingDesc: 'Места, где во втором полугодии вы бывали намного чаще',
    risingEmpty: 'Мест с заметным ростом нет.',
    risingNotReady: 'Появится, когда в каждом полугодии будет минимум 30 дней с данными.',
    gone: 'Места, где вы больше не бываете',
    goneDescNow: 'Раньше бывали часто, но не были более 90 дней',
    goneDescPast: 'Раньше бывали часто, но не были в последние 90 дней года',
    goneEmpty: 'Таких мест нет.',
    goneDetail: (lastDay, year, n) =>
      `Последний визит: ${lastDay}, ${year === null ? 'в этом году' : `за ${year} год`}: ${visits(n)}`,
    monthly: 'Расстояние по месяцам',
    monthlyDesc: 'Расстояние по прямой между местами остановок, в км',
    sparse: (year, months) =>
      `В ${year} году некоторые месяцы записаны частично (${months.map((m) => `${m.month}: ${days(m.days)}`).join(', ')}), поэтому реальное расстояние больше.`,
    compareNow: 'По сравнению с прошлым годом',
    comparePast: (year) => `По сравнению с ${year} годом`,
    compareDesc: (from, to) => `${from} – ${to} в оба года`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `Средние значения за день делятся на число дней с данными (${prevYear}: ${days(prevDays)}, ${year}: ${days(curDays)}). Визиты в места без названия не учитываются в подсчёте по местам.`,
    compareEmpty: 'Появится, когда в обоих годах будет минимум 30 дней с данными.',
    showTable: 'Показать таблицей',
    monthHead: 'Месяц',
  },
};
