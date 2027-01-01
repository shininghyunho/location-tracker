import { endSentence, formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, max1, count } = formatters('de');

const days = (n: number) => count(n, { one: 'Tag', other: 'Tage' });
const inDays = (n: number) => count(n, { one: 'Tag', other: 'Tagen' }); // 전치사 뒤에 쓰는 모양
const nights = (n: number) => count(n, { one: 'Nacht', other: 'Nächte' });
const visits = (n: number) => count(n, { one: 'Besuch', other: 'Besuche' });
const trips = (n: number) => count(n, { one: 'Fahrt', other: 'Fahrten' });
const places = (n: number) => count(n, { one: 'Ort', other: 'Orte' });
const unnamed = (n: number) => count(n, { one: 'unbenannter Ort', other: 'unbenannte Orte' });
const positions = (n: number) => count(n, { one: 'Standort', other: 'Standorte' });
const stays = (n: number) => count(n, { one: 'Aufenthalt', other: 'Aufenthalte' });

const list = new Intl.ListFormat('de');

const changeWord = (pct: number) => `${pct > 0 ? 'gestiegen' : 'gesunken'} (${Math.abs(pct)} %)`;

export const de: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'Unbenannter Ort',

  common: {
    close: 'Schließen',
    cancel: 'Abbrechen',
    later: 'Später',
    next: 'Weiter',
    prev: 'Zurück',
    today: 'Heute',
    prevMonth: 'Voriger Monat',
    nextMonth: 'Nächster Monat',
    noStaysOnDate: 'Keine Aufenthalte an diesem Datum aufgezeichnet',
    noStaysInPeriod: 'Keine Aufenthalte in diesem Zeitraum aufgezeichnet',
    noStaysYet: 'Die Statistik beginnt, sobald du mindestens 10 Minuten an einem Ort bleibst und dann weitergehst',
    newGuide: 'Neuer Tipp',
  },

  date: {
    duration: (h, m) => (h > 0 ? (m > 0 ? `${h} Std. ${m} Min.` : `${h} Std.`) : `${m} Min.`),
    hours: (h) => `${int(h)} Std.`,
    clockHour: (h) => `${h} Uhr`,
    daysAgo: (n) => `vor ${inDays(n)}`,
    yesterday: 'gestern',
    withWeekday: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (Vortag)`,
    onNextDay: (time) => `${time} (Folgetag)`,
    onDay: (time, month, day) => `${time} (${day}.${month}.)`,
    monthDayWeekday: (monthDay, weekday) => `${weekday}, ${monthDay}`,
  },

  home: {
    todayMark: '(heute)',
    prevDay: 'Voriger Tag',
    nextDay: 'Nächster Tag',
    collecting: '● Aktiv',
    notCollecting: '○ Inaktiv',
    importing: 'Wird importiert…',
    confirmDelete: 'Diesen Aufenthalt löschen?',
    myLocation: 'Mein Standort',
  },

  nav: {
    label: 'Hauptbildschirme',
    home: 'Start',
    stats: 'Statistik',
    search: 'Suche',
    settings: 'Optionen',
    unseenStats: 'noch nicht angesehene Statistiken',
    importGuide: 'Importanleitung verfügbar',
  },

  settings: {
    title: 'Optionen',
    import: 'Importieren',
    export: 'Exportieren',
    storage: 'Speicher',
    theme: 'Design',
    themeHint: 'Hellen oder dunklen Bildschirm wählen',
    report: 'Problem melden',
    about: 'Über die App',
    aboutHint: 'Informationen zur App und Version',
  },

  theme: {
    title: 'Design',
    system: 'Systemeinstellung',
    systemDesc: 'Richtet sich nach dem Dunkelmodus deines Smartphones',
    light: 'Hell',
    lightDesc: 'Immer einen hellen Bildschirm verwenden',
    dark: 'Dunkel',
    darkDesc: 'Immer einen dunklen Bildschirm verwenden',
  },

  language: {
    system: 'Systemeinstellung',
    systemDesc: 'Richtet sich nach der Sprache deines Smartphones. Wird sie nicht unterstützt, erscheint Englisch',
  },

  stay: {
    ongoing: 'jetzt',
    lasting: (duration) => `bisher ${duration}`,
    here: 'Du bist hier',
    hereNamed: (label) => `${label} (aktueller Standort)`,
    canName: 'Du kannst diesen Ort benennen',
    tapToName: 'Zum Benennen tippen',
    edit: 'Bearbeiten',
    delete: 'Löschen',
  },

  label: {
    title: 'Name des Ortes',
    placeholder: 'z. B. Zuhause, Arbeit',
    renameAll: (n) => `${visits(n)} werden gemeinsam geändert`,
    renameNearby: (n, r) => `${visits(n)} im Umkreis von ${int(r)} m werden gemeinsam geändert`,
    removeOne: 'Nur der Name dieses Besuchs wird entfernt',
    removeButton: 'Namen entfernen',
    merge: (name, n) =>
      parts(
        b(`„${name}“`),
        ` wird bereits für ${count(n, { one: 'weiteren Aufenthalt', other: 'weitere Aufenthalte' })} verwendet. Beim Speichern werden sie zu einem Ort zusammengefasst.`,
      ),
    mergeButton: 'Zusammenfassen',
    merging: 'Wird zusammengefasst…',
    save: 'Speichern',
    saving: 'Wird gespeichert…',
    suggest: 'Orte in der Nähe vorschlagen',
    suggesting: 'Orte in der Nähe werden gesucht…',
    noSuggestions: 'Keine Orte in der Nähe gefunden',
    suggestError: {
      quota: 'Das heutige Limit für Vorschläge ist erreicht. Versuche es morgen noch einmal.',
      auth: 'Bei der Einrichtung der Vorschläge ist ein Problem aufgetreten.',
      network: 'Wegen eines Netzwerkfehlers konnten keine Vorschläge abgerufen werden.',
      unknown: 'Es konnten keine Vorschläge abgerufen werden. Gib den Namen selbst ein.',
    },
  },

  placeCalendar: {
    none: 'Keine Besuche in diesem Monat',
    summary: (n, streak) => `Besuche an ${inDays(n)} in diesem Monat · längste Serie: ${days(streak)}`,
  },

  collector: {
    title: 'Aufzeichnungsstatus',
    status: 'Status',
    on: 'Ein · jede Minute',
    off: 'Aus',
    permission: 'Standortberechtigung',
    always: 'Immer zugelassen',
    whenInUse: 'Nur während der Nutzung der App zugelassen',
    denied: 'Abgelehnt',
    unknown: 'Unbekannt',
    total: 'Aufgezeichnete Standorte',
    points: (n) => count(n, { one: 'Punkt', other: 'Punkte' }),
    batteryWarning: 'Der Energiesparmodus kann die Aufzeichnung unterbrechen.',
    batteryFix: 'Unterbrechungen verhindern',
    start: 'Aufzeichnung starten',
    stop: 'Aufzeichnung beenden',
    stopWarning: 'Wenn du sie beendest, werden deine Wege erst wieder aufgezeichnet, wenn du sie erneut einschaltest.',
    keep: 'Weiter aufzeichnen',
    confirmStop: 'Beenden',
    webOnly:
      'Die Aufzeichnung im Hintergrund funktioniert nur auf Android-Geräten. Die Webversion dient zum Ansehen der Oberfläche.',
  },

  permission: {
    title: 'Deinen Standort auch aufzeichnen, wenn du die App nicht verwendest?',
    intro: parts(
      'Location Tracker ',
      b('erhebt Standortdaten auch dann, wenn die App geschlossen ist oder nicht verwendet wird'),
      ', um die folgenden Funktionen zu ermöglichen.',
    ),
    uses: [
      'Deine tägliche Route auf der Karte anzeigen',
      'Automatisch in der Zeitachse aufzeichnen, wo und wie lange du warst',
      'Statistiken zur Aufenthaltsdauer an jedem Ort',
      'Den aktuellen und den vorherigen Ort im Widget auf dem Startbildschirm anzeigen',
    ],
    storage:
      'Dein Standort und die Uhrzeit werden etwa einmal pro Minute auf diesem Smartphone gespeichert und nicht an den Entwickler gesendet. Du kannst dies jederzeit über den Aufzeichnungsstatus oben auf „Start“ ausschalten.',
    thirdParty:
      'Wenn du die Karte ansiehst, wird der angezeigte Bereich an OpenStreetMap gesendet. Wenn du auf „Orte in der Nähe vorschlagen“ tippst, werden die Koordinaten dieses Ortes an Kakao gesendet.',
    next: parts(
      'Wenn du zustimmst, wirst du nach der Standortberechtigung gefragt. Damit die Aufzeichnung nach dem Schließen der App weiterläuft, wähle ',
      b('„Immer zulassen“'),
      '.',
    ),
    decline: 'Nicht zustimmen',
    accept: 'Zustimmen und weiter',
    whenInUseNotice:
      'Der Standort ist nur während der Nutzung der App zugelassen. Beim Schließen der App stoppt die Aufzeichnung.',
    deniedNotice: 'Ohne Standortberechtigung kann nichts aufgezeichnet werden.',
    requestAgain: 'Berechtigung erneut anfragen',
    manual:
      'Wenn kein Fenster erscheint, öffne Einstellungen > Apps > Location Tracker > Berechtigungen > Standort und wähle „Immer zulassen“.',
  },

  battery: {
    title: 'Ohne Unterbrechung aufzeichnen',
    body: parts(
      'Um Akku zu sparen, kann Android Apps beenden, die du gerade nicht verwendest. Deine Wege werden dann möglicherweise erst wieder aufgezeichnet, wenn du die App öffnest. Tippe im nächsten Fenster auf ',
      b('„Zulassen“ oder „OK“'),
      ', damit die Aufzeichnung von selbst neu starten kann.',
    ),
    note: 'Die Aufzeichnung ist bereits eingeschaltet. Wenn du dies später erledigen möchtest, tippe oben auf „Start“ auf „Aktiv“.',
    continue: 'Weiter',
  },

  about: {
    intro: parts(
      b('Location Tracker'),
      ' ',
      b('zeichnet auf, wo du die meiste Zeit verbringst', 'blue'),
      ', und zeigt es dir als ',
      b('Statistik', 'blue'),
      '.',
    ),
    privacy: parts(
      'Es gibt keinen Server. Alle Aufzeichnungen werden ',
      b('nur auf deinem Smartphone gespeichert', 'green'),
      '. Diese Funktionen senden jedoch die Informationen, die sie benötigen:',
    ),
    sends: [
      'Karte ansehen: der angezeigte Bereich, an OpenStreetMap',
      'Auf „Orte in der Nähe vorschlagen“ tippen: die Koordinaten dieses Ortes, an Kakao',
      'Problem melden: der Inhalt der Meldung, an GitHub (für alle sichtbar)',
    ],
    timeline: parts(
      'Du kannst auch deine ',
      b('Google Maps-Zeitachse', 'blue'),
      ' importieren und dort weitermachen.',
    ),
    version: (v) => `Version ${v}`,
    privacyPolicy: 'Datenschutzerklärung (Englisch)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'Lizenzen von Drittanbietern',
  },

  licenses: {
    intro:
      'Dies sind die in Location Tracker enthaltenen Bibliotheken von Drittanbietern. Tippe auf einen Namen, um die Lizenz zu lesen. Für den eigenen Code von Location Tracker gelten nicht diese Lizenzen, sondern PolyForm Noncommercial 1.0.0.',
    failed: 'Die Liste konnte nicht geladen werden.',
    loading: 'Wird geladen…',
  },

  update: {
    title: 'Eine neue Version ist verfügbar',
    keepsData: 'Dein Standortverlauf bleibt beim Update erhalten.',
    latest: 'Du verwendest die neueste Version.',
    downloading: (v) => `v${v} wird heruntergeladen.`,
    ready: (v) =>
      `v${v} wurde heruntergeladen. Wenn der Installationsbildschirm nicht erscheint, tippe auf [Installieren].`,
    checking: 'Wird geprüft…',
    install: 'Installieren',
    update: 'Aktualisieren',
    checkFailed:
      'Es konnte nicht nach einer neuen Version gesucht werden. Prüfe deine Internetverbindung und versuche es noch einmal.',
    downloadFailed: 'Der Download ist fehlgeschlagen. Versuche es noch einmal.',
    installFailed: 'Der Installationsbildschirm konnte nicht geöffnet werden. Versuche es noch einmal.',
  },

  import: {
    title: 'Google-Zeitachse importieren',
    stepAlt: (step) => `Importschritt ${step}`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'Suche in den Android-Einstellungen nach „Standortdienste“',
      'Tippe in den Ergebnissen auf „Standortdienste“',
      'Tippe auf „Zeitachse“',
      'Wähle dein Google-Konto und tippe auf „Zeitachsendaten exportieren“, um die Datei Timeline.json zu speichern',
      'Tippe unten auf die Schaltfläche und wähle die soeben gespeicherte Datei Timeline.json aus. Fertig!',
    ],
    screenshotNote: 'Die Bilder sind auf Englisch. Die Schaltflächen befinden sich an derselben Stelle.',
    pickFile: 'Datei auswählen',
    done: (p, s) => `Import abgeschlossen: ${positions(p)} und ${stays(s)} hinzugefügt`,
    empty:
      'Diese Datei enthält keinen Standortverlauf. Prüfe, ob die Zeitachse in Google Maps Einträge hat, und exportiere sie erneut.',
    failed: 'Der Import ist fehlgeschlagen. Prüfe das Dateiformat.',
  },

  backup: {
    title: 'Daten sichern',
    intro: 'Exportiere alle Standorte und Aufenthalte in einer einzigen Datei.',
    kept: 'Gespeicherte Daten',
    counts: (p, s) => `${positions(p)} · ${stays(s)}`,
    last: 'Letzter Export',
    never: 'Nie',
    exporting: 'Wird exportiert…',
    export: 'Als JSON exportieren',
    note: 'Bewahre die Datei in einer Cloud oder einem Messenger auf. Mit „Importieren“ kannst du sie jederzeit wiederherstellen.',
    failed: 'Der Export ist fehlgeschlagen. Prüfe den freien Speicherplatz.',
  },

  storage: {
    title: 'Speicher',
    used: (size) => `Aktuell belegt: ${size}`,
    checking: '(wird geprüft…)',
    unlimited: 'Kein Limit',
    unlimitedDesc: 'Daten nie löschen, um Platz zu sparen',
    limitDesc: (size) => `Älteste Standorte löschen, wenn ${size} überschritten werden`,
    confirm: (used, limit) =>
      `Du verwendest ${used}. Bei einem Limit von ${limit} werden alte Standorte gelöscht und können nicht wiederhergestellt werden. Fortfahren?`,
    note: 'Dies wird einmal am Tag beim Öffnen der App geprüft. Tage mit gelöschten Standorten zeigen keine Route auf der Karte, aber Orte und Statistiken bleiben erhalten.',
  },

  report: {
    titles: { 1: 'Was ist das Problem?', 2: 'Beschreibe es genauer', 3: 'Diese Meldung senden?' },
    categories: {
      record: {
        label: 'Daten fehlen oder sind falsch',
        desc: 'Orte oder Fahrten stimmen nicht mit der Realität überein',
      },
      button: { label: 'Eine Schaltfläche funktioniert nicht', desc: 'Importieren, Exportieren, Speichern usw.' },
      screen: { label: 'Die Anzeige sieht falsch aus', desc: 'Text ist abgeschnitten oder überlappt' },
      other: { label: 'Etwas anderes', desc: 'Beschreibe es im nächsten Schritt' },
    },
    fail: {
      network: 'Prüfe deine Internetverbindung und sende erneut. Dein Text ist noch da.',
      busy: 'Im Moment gibt es viele Meldungen. Sende in einer Minute erneut. Dein Text ist noch da.',
      server: 'Es gibt ein Problem mit dem Server. Sende später erneut. Dein Text ist noch da.',
    },
    done: 'Meldung gesendet',
    thanks: 'Danke für den Hinweis. Wir sehen uns das an.',
    imagesFailed: 'Einige Bilder konnten nicht hochgeladen werden',
    textDelivered: 'Dein Text wurde übermittelt.',
    prompt: 'Beschreibe, worauf du getippt hast und was passiert ist.',
    detail: 'Details',
    publicWarning:
      'Alle können deine Meldung und die Bilder sehen. Gib weder deine Adresse noch deinen Namen an. Du kannst das Feld auch leer lassen.',
    publicNote: 'Folgendes wird auf GitHub öffentlich. Du musst dich nicht anmelden.',
    rowProblem: 'Problem',
    rowMessage: 'Details',
    rowImages: 'Bilder',
    rowVersion: 'Version',
    rowDevice: 'Gerät',
    rowErrors: 'Fehler',
    noMessage: '(leer)',
    noErrors: '(keine)',
    notIncluded: 'Koordinaten, Ortsnamen und Besuchszeiten werden nicht automatisch hinzugefügt.',
    failTitle: 'Die Meldung konnte nicht gesendet werden',
    submit: 'Senden',
    submitting: 'Wird gesendet…',
    retry: 'Erneut senden',
    android: 'Android',
    unknownDevice: 'Unbekannt',
    repeated: (n) => `(${n}-mal)`,
    images: 'Bilder (optional)',
    imageAlt: (i) => `Angehängtes Bild ${i}`,
    imageRemove: (i) => `Bild ${i} entfernen`,
    imageAdd: 'Bild hinzufügen',
    imageFile: 'Bilddatei',
    add: 'Hinzufügen',
    adding: 'Wird hinzugefügt…',
    imageRejected: 'Einige Bilder konnten nicht hinzugefügt werden. Nur PNG, JPG und WebP werden unterstützt.',
    imageLimit: (max) => `Du kannst bis zu ${max} Bilder hinzufügen.`,
  },

  crash: {
    title: 'Die Ansicht konnte nicht angezeigt werden',
    desc: 'Tippe auf die Schaltfläche, um die Fehlerdetails zu senden. Du musst nichts schreiben.',
    publicNote:
      'Was du sendest, wird öffentlich und ist für alle sichtbar. Standorte und Ortsnamen werden nicht automatisch hinzugefügt.',
    send: 'Fehler senden',
    sending: 'Wird gesendet…',
    resend: 'Erneut senden',
    restart: 'Neu starten',
    viewContents: 'Ansehen, was gesendet wird',
    contents: 'Was gesendet wird',
    sent: 'Fehler gesendet',
    alreadySent: 'Du hast diesen Fehler bereits gesendet. Wir sehen uns das an.',
    failTitle: 'Der Fehler konnte nicht gesendet werden',
    fail: {
      network: 'Prüfe deine Internetverbindung und sende erneut.',
      busy: 'Im Moment gibt es viele Meldungen. Sende in einer Minute erneut.',
      server: 'Es gibt ein Problem mit dem Server. Sende später erneut.',
    },
  },

  search: {
    title: 'Orte suchen',
    placeholder: 'Nach Ortsnamen suchen',
    recent: 'Letzte Suchanfragen',
    removeRecent: (label) => `${label} aus den letzten Suchanfragen entfernen`,
    mostVisited: 'Am häufigsten besucht',
    noMatch: 'Keine passenden Orte',
    labelMark: 'Name',
    summary: (n, total) => `${visits(n)} · insgesamt ${total}`,
    lastVisit: (when) => `letzter Besuch: ${when.toLowerCase()}`,
    recentVisits: 'Letzte Besuche',
    recentVisitsDesc: 'Tippe auf ein Datum, um die Zeitachse dieses Tages zu öffnen',
  },

  stats: {
    title: 'Statistik',
    units: { day: 'Tag', week: 'Woche', month: 'Monat', year: 'Jahr' },
    unseen: (unit) => `${unit} (noch nicht angesehen)`,
    unseenNote: (units) => `Statistiken gibt es auch für: ${list.format(units)}.`,
    prevPeriod: 'Voriger Zeitraum',
    nextPeriod: 'Nächster Zeitraum',
    visits,
    placeCount: places,
    dayCount: days,
    km: (m) => `${fixed1(m / 1000)} km`,
    kmInt: (m) => `${int(Math.round(m / 1000))} km`,
    cell: {
      km: (v) => `${v} km`,
      times: (v) => v,
      places: (v) => v,
      days: (v) => v,
      daysPerWeek: (v) => `${v}/Wo.`,
      percentPoint: (v) => `${v} PP`,
    },
    same: 'Gleich',
    change: 'Diff.',
    distance: 'Entfernung',
    moveTime: 'Fahrzeit',
    trips: 'Fahrten',
    placesVisited: 'Besuchte Orte',
    outTime: 'Unterwegs',
    moving: 'In Bewegung',
    noRecord: 'Keine Daten',
    unnamedAndOther: 'Unbenannte und andere Orte',
    partlyRecorded: (elapsed, recorded) => `Nur ${recorded} von ${inDays(elapsed)} wurden aufgezeichnet.`,
    placesTitle: 'Orte',
    byDuration: 'Längster Aufenthalt zuerst',
    byVisits: 'Meiste Besuche zuerst',
    tapHint: 'Tippen für Besuchstage und Uhrzeiten',
  },

  day: {
    types: {
      sparse: 'Nicht genug Daten',
      far: 'Ein Tag mit weiter Strecke',
      many: 'Ein Tag an vielen Orten',
      fresh: 'Ein Tag an einem neuen Ort',
      still: 'Ein Tag fast nur an einem Ort',
      ongoing: 'Laufender Tag',
      unusual: 'Ein anderer Tag als sonst',
      usual: 'Ein gewöhnlicher Tag',
    },
    longest: (place, duration) =>
      parts('Von deinen benannten Orten warst du hier am längsten: ', b(place), ', ', b(duration)),
    noNamed: parts('Du warst an keinem benannten Ort.'),
    moved: (n, distance) => parts('Du hast ', b(trips(n)), ' gemacht und ', b(distance), ' zurückgelegt.'),
    notMoved: parts('Du warst an keinem anderen Ort.'),
    kinds: { first: 'Neu', record: 'Rekord', count: 'Anzahl', comeback: 'Zurück' },
    recordTitle: (name, value) => `${name}: ${value}`,
    mostEver: 'Der höchste Wert seit Beginn der Aufzeichnung.',
    mostThisYear: 'Der bisher höchste Wert in diesem Jahr.',
    mostInYear: (year) => `Der höchste Wert im Jahr ${year} bis zu diesem Tag.`,
    mostSince: (monthDay, year) =>
      endSentence(`Der höchste Wert seit dem ${monthDay}${year ? ` ${year}` : ''}`),
    firstVisit: 'Dein erster Besuch.',
    unnamedCount: unnamed,
    firstArea: 'Hier in der Nähe warst du noch nie.',
    nthVisit: (n) => `Besuch Nummer ${n}.`,
    backAfter: (n) => `Dein erster Besuch seit ${inDays(n)}.`,
    cutoff: (time) => `Basiert auf Daten bis ${time}. Das kann sich bis zum Ende des Tages ändern.`,
    timeline: '24 Stunden',
    discoveriesToday: 'Highlights von heute',
    discoveries: 'Highlights des Tages',
    usualTitle: 'Anders als sonst',
    usualDesc: (isWeekend) =>
      `Die senkrechte Linie ist der Median der ${isWeekend ? 'Wochenendtage' : 'Werktage'} mit Besuch in den letzten 90 Tagen`,
    usualDiff: (diff, isLonger) => `${diff} ${isLonger ? 'länger' : 'kürzer'}`,
    usualDetail: (duration, usual) => `An diesem Tag ${duration}, sonst ${usual}`,
    compareToday: 'Im Vergleich zu gestern',
    comparePast: 'Im Vergleich zum Vortag',
    noPrevToday: 'Für gestern gibt es keine Daten, daher wird nur heute angezeigt.',
    noPrevPast: 'Für den Vortag gibt es keine Daten, daher wird nur dieser Tag angezeigt.',
    bothUntil: (time) => `Beide Tage von 0:00 bis ${time}`,
    yesterday: 'Gestern',
    dayBefore: 'Vortag',
    thisDay: 'Dieser Tag',
  },

  week: {
    types: {
      sparse: 'Nicht genug Daten',
      ongoing: 'Laufende Woche',
      away: 'Eine Woche nicht zu Hause',
      farWeekend: 'Ein Wochenende mit weiter Strecke',
      farWeekday: 'Weite Strecken an Werktagen',
      far: 'Eine Woche mit weiter Strecke',
      home: 'Eine Woche meist zu Hause',
      weekendOut: 'Am Wochenende länger unterwegs',
      weekdayOut: 'An Werktagen länger unterwegs',
      even: 'Werktage und Wochenende ähnlich',
    },
    longestOut: (day, duration) => parts('Am längsten unterwegs warst du am ', b(day), ': ', b(duration)),
    distanceShare: (distance, pct, day) =>
      parts('Du hast ', b(distance), ' zurückgelegt, davon ', b(`${pct} %`), ` am ${day}.`),
    stayedIn: (names) => parts('An diesen Tagen warst du an keinem anderen Ort: ', b(list.format(names)), '.'),
    habit: { more: 'Öfter als sonst', none: 'Diese Woche nicht', less: 'Seltener als sonst', same: 'Wie sonst' },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `Basiert auf Daten bis ${until}. Das kann sich bis zum Ende der Woche ändern.`,
    dayDetail: (d) => `${d.out} unterwegs, ${trips(d.trips)} (${d.distance}), ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}: ${detail}`,
    unknown: 'Unbekannt',
    none: 'Keine',
    habitDetail: (usual, now) => `Sonst ${days(usual)} pro Woche, diese Woche ${days(now)}`,
    thisWeek: 'Diese Wo.',
    weeksAgo: (n) => `Vor ${n} Wo.`,
    habitNote: '„Sonst“ ist der Durchschnitt der vorigen 4 Wochen.',
    timeline: '7-Tage-Zeitachse',
    timelineDesc: 'Tippe auf einen Tag, um seine Daten zu sehen',
    split: 'Werktage und Wochenende',
    splitDesc: 'Tagesdurchschnitt. „Unterwegs“ ist die Zeit außerhalb deines Schlafortes',
    weekday: 'Werktage',
    weekend: 'Wochenende',
    difference: 'Diff.',
    splitNote: (weekdays, weekend, until) =>
      `Durchschnitt aus ${count(weekdays, { one: 'Werktag', other: 'Werktagen' })} und ${count(weekend, { one: 'Wochenendtag', other: 'Wochenendtagen' })}, basiert auf Daten bis ${until}.`,
    splitEmpty: 'Wird angezeigt, wenn Daten für mindestens 3 Werktage und das Wochenende vorliegen.',
    firstOut: 'Erster Aufbruch pro Tag',
    firstOutDesc: (median) =>
      `Wann du nach 4:00 zum ersten Mal aufgebrochen bist${median === null ? '' : `. Median an Werktagen: ${median}`}`,
    habits: 'Gewohnheiten nach Ort',
    habitsDesc: (until) =>
      `Tage pro Woche an Orten, die du oft besuchst${until === null ? '' : `. Auch frühere Wochen zählen nur bis ${until}`}`,
    compare: 'Im Vergleich zu den letzten 4 Wochen',
    compareUntil: (until) => `Auch frühere Wochen zählen nur bis ${until}`,
    compareDesc: 'Wochendurchschnitt der 4 Wochen vor dieser',
    average: 'Ø 4 Wo.',
    daysOut: 'Tage unterwegs',
    prevDistances: (distances) => `Entfernung in den vorigen 4 Wochen (älteste zuerst): ${distances.join('; ')}`,
    compareEmpty: 'Wird angezeigt, wenn diese Woche und die vorigen 4 Wochen vollständig aufgezeichnet sind.',
  },

  month: {
    types: {
      ongoing: 'Laufender Monat',
      sparse: 'Nicht genug Daten',
      moved: 'Ein Monat mit Wohnortwechsel',
      far: 'Ein Monat mit weiter Strecke',
      twoHomes: 'Ein Monat an zwei Wohnorten',
      manyHomes: 'Ein Monat an mehreren Wohnorten',
      home: 'Ein Monat meist zu Hause',
      usual: 'Ein gewöhnlicher Monat',
    },
    typeOften: (place) => `Ein Monat mit vielen Besuchen: ${place}`,
    movedHome: (from, to) =>
      parts('Dein häufigster Schlafort hat sich geändert: vorher ', b(from), ', danach ', b(to), '.'),
    slept: (first, second) =>
      parts(
        'Hier hast du geschlafen: ',
        b(first.place),
        `, ${nights(first.nights)}`,
        ...(second ? ['; ', b(second.place), `, ${nights(second.nights)}`] : []),
        '.',
      ),
    often: (place, n) =>
      parts('Abgesehen von deinen Schlaforten warst du hier am häufigsten: ', b(place), ', an ', b(inDays(n)), '.'),
    top3: (distance, pct) =>
      parts(`Von den ${distance} hast du `, b(`${pct} %`), ' an nur 3 Tagen zurückgelegt.'),
    keyDay: {
      farthest: 'Weiteste Strecke',
      many: 'Meiste besuchte Orte',
      fresh: 'Meiste neue Orte',
      nextFarthest: 'Zweitweiteste Strecke',
    },
    newPlaceCount: (n) => count(n, { one: 'neuer Ort', other: 'neue Orte' }),
    streakVisit: (place) => `Besuchstage: ${place}`,
    streakSleep: (place) => `Nächte: ${place}`,
    streakOut: 'Tage unterwegs',
    streakIn: 'Tage zu Hause',
    sleptAt: (place) => `geschlafen: ${place}`,
    noSleep: 'Schlafort nicht aufgezeichnet',
    trips: (n, distance) => `${trips(n)}, ${distance}`,
    noTrips: 'keine Fahrten',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}: ${sleep}, ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}: keine Daten`,
    dayLabel: (day, status) => `Tag ${day}: ${status}`,
    future: 'in der Zukunft',
    nights: (place, n) => `${place}: ${nights(n)}`,
    missing: (n) => `Keine Daten: ${days(n)}`,
    cutoff: (monthDay) =>
      `${endSentence(`Basiert auf Daten bis ${monthDay}`)} Das kann sich bis zum Ende des Monats ändern.`,
    sleep: 'Wo du geschlafen hast',
    sleepDesc: 'Wo du um 4:00 warst. Tippe auf ein Datum, um seine Daten zu sehen',
    keyDays: 'Besondere Tage in diesem Monat',
    unnamedCount: unnamed,
    routes: 'Häufige Strecken',
    routesDesc: 'Hin- und Rückweg zusammen, ab 3 Fahrten',
    routesEmpty: 'Keine Strecke wurde 3-mal oder öfter zurückgelegt.',
    regulars: 'Wie oft du dort warst',
    regularsDesc: 'Orte mit Besuchen an 4 oder mehr Tagen. Jedes Feld ist ein Tag',
    regularsEarly: 'Wird nach 10 Tagen angezeigt.',
    regularsSparse: 'Nicht berechnet, weil für zu viele Tage Daten fehlen.',
    regularsEmpty: 'Kein Ort wurde an 4 oder mehr Tagen besucht.',
    everyDays: (n) => (n === 1 ? 'Jeden Tag' : `Alle ${days(n)}`),
    visitedDays: (dates) => `Besuchstage: ${dates.join(', ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `Besuche an ${inDays(n)}, längste Pause: ${days(maxGap)}${prevGap === null ? '' : `, im Vormonat alle ${days(prevGap)}`}`,
    streaks: 'Längste Serien',
    streaksDesc: 'Nur innerhalb dieses Monats gezählt',
    inARow: (n) => `${days(n)} in Folge`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'Neue Orte',
    newPlacesEmpty: 'Du hast keine neuen Orte besucht.',
    firstVisit: (day) => `Erster Besuch: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}: ${d.count}`).join(', ')}${hasMore ? ' u. a.' : ''}`,
    compare: 'Im Vergleich zum Vormonat',
    compareDesc: (prev, cur) =>
      `Durchschnitt der Tage mit Daten (Vormonat: ${days(prev)}, dieser Monat: ${days(cur)})`,
    lastMonth: 'Vormonat',
    thisMonth: 'Aktuell',
    compareEmpty: 'Wird angezeigt, wenn beide Monate mindestens 10 Tage mit Daten haben.',
    dailyDistance: 'Entfernung pro Tag',
    dailyTrips: 'Fahrten pro Tag',
    dailyPlaces: 'Orte pro Tag',
    outRatio: 'Tage unterwegs',
  },

  year: {
    title: (year) => `Rückblick ${year}`,
    topMoved: (first, second) =>
      parts(
        'In der zweiten Jahreshälfte hat sich der Ort geändert, an dem du die meiste Zeit verbringst: vorher ',
        b(first),
        ', danach ',
        b(second),
        '.',
      ),
    goneLine: (place, n, lastDay) =>
      parts(`${place}: Du warst ${int(n)}-mal dort, aber `, b(endSentence(`nicht mehr seit dem ${lastDay}`))),
    busiest: (month, distance, ratio) =>
      parts('Am meisten unterwegs warst du im Monat ', b(`${month}: ${distance}`), `. Das ist das ${max1(ratio)}-Fache des Durchschnitts der übrigen Monate.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'Im Vergleich zum Vorjahr ist die Zahl der Fahrten pro Tag ',
        tripsPct === null ? 'etwa gleich geblieben' : b(changeWord(tripsPct)),
        ' und die Entfernung pro Tag ',
        distancePct === null ? 'etwa gleich geblieben' : b(changeWord(distancePct)),
        '.',
      ),
    dailyDistance: 'Ø Entfernung pro Tag',
    dailyTrips: 'Ø Fahrten pro Tag',
    placeVisits: (name, labelCount) =>
      `Besuche: ${name}${labelCount > 1 ? ` (${places(labelCount)} zusammen)` : ''}`,
    noNamed: 'Du hast noch keine Orte benannt.',
    unnamedNote: (n) =>
      `Unbenannte Orte (${visits(n)}) fehlen in der Rangliste, weil sie verschiedene Orte vermischen.`,
    rising: 'Neue Lieblingsorte',
    risingDesc: 'Orte, die du in der zweiten Jahreshälfte viel öfter besucht hast',
    risingEmpty: 'Kein Ort hat deutlich zugelegt.',
    risingNotReady: 'Wird angezeigt, wenn jede Jahreshälfte mindestens 30 Tage mit Daten hat.',
    gone: 'Nicht mehr besuchte Orte',
    goneDescNow: 'Früher häufig, aber seit über 90 Tagen nicht besucht',
    goneDescPast: 'Früher häufig, aber in den letzten 90 Tagen des Jahres nicht besucht',
    goneEmpty: 'Es gibt keine Orte, die du nicht mehr besuchst.',
    goneDetail: (lastDay, year, n) =>
      `Letzter Besuch: ${lastDay}, ${visits(n)} ${year === null ? 'in diesem Jahr' : `im Jahr ${year}`}`,
    monthly: 'Entfernung pro Monat',
    monthlyDesc: 'Luftlinie zwischen den Orten, an denen du warst, in km',
    sparse: (year, months) =>
      `Im Jahr ${year} wurden einige Monate nur teilweise aufgezeichnet (${months.map((m) => `${m.month}: ${days(m.days)}`).join(', ')}), daher ist die tatsächliche Entfernung größer.`,
    compareNow: 'Im Vergleich zum Vorjahr',
    comparePast: (year) => `Im Vergleich zu ${year}`,
    compareDesc: (from, to) => `${from} – ${to} in beiden Jahren`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `Tagesdurchschnitte werden durch die Anzahl der Tage mit Daten geteilt (${prevYear}: ${days(prevDays)}, ${year}: ${days(curDays)}). Besuche an unbenannten Orten zählen nicht zu den Werten pro Ort.`,
    compareEmpty: 'Wird angezeigt, wenn beide Jahre mindestens 30 Tage mit Daten haben.',
    showTable: 'Als Tabelle anzeigen',
    monthHead: 'Monat',
  },
};
