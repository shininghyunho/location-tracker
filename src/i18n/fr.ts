import { endSentence, formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, max1, count } = formatters('fr');

const days = (n: number) => count(n, { one: 'jour', other: 'jours' });
const nights = (n: number) => count(n, { one: 'nuit', other: 'nuits' });
const visits = (n: number) => count(n, { one: 'visite', other: 'visites' });
const trips = (n: number) => count(n, { one: 'trajet', other: 'trajets' });
const places = (n: number) => count(n, { one: 'lieu', other: 'lieux' });
const unnamed = (n: number) => count(n, { one: 'lieu sans nom', other: 'lieux sans nom' });
const positions = (n: number) => count(n, { one: 'position', other: 'positions' });
const stays = (n: number) => count(n, { one: 'arrêt', other: 'arrêts' });

const list = new Intl.ListFormat('fr');

const changeWord = (pct: number) => `${pct > 0 ? 'augmenté' : 'diminué'} de ${Math.abs(pct)}\u00a0%`;

// 물음표·쌍점 앞의 \u00a0은 프랑스어 표기에 쓰는, 줄이 바뀌지 않는 띄어쓰기다
export const fr: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'Lieu sans nom',

  common: {
    close: 'Fermer',
    cancel: 'Annuler',
    later: 'Plus tard',
    next: 'Suivant',
    prev: 'Retour',
    today: 'Aujourd’hui',
    prevMonth: 'Mois précédent',
    nextMonth: 'Mois suivant',
    noStaysOnDate: 'Aucun arrêt enregistré à cette date',
    noStaysInPeriod: 'Aucun arrêt enregistré sur cette période',
    noStaysYet: 'Les statistiques démarrent après un arrêt de 10 minutes ou plus au même endroit, une fois que vous repartez',
    newGuide: 'Nouvelle astuce',
  },

  date: {
    duration: (h, m) => (h > 0 ? (m > 0 ? `${h} h ${m} min` : `${h} h`) : `${m} min`),
    hours: (h) => `${int(h)} h`,
    clockHour: (h) => `${h} h`,
    daysAgo: (n) => `il y a ${days(n)}`,
    yesterday: 'hier',
    withWeekday: (iso, weekday, monthDay) => `${weekday} ${monthDay} ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday} ${monthDay} ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (la veille)`,
    onNextDay: (time) => `${time} (le lendemain)`,
    onDay: (time, month, day) => `${time} (${day}/${month})`,
    monthDayWeekday: (monthDay, weekday) => `${weekday} ${monthDay}`,
  },

  home: {
    todayMark: '(aujourd’hui)',
    prevDay: 'Jour précédent',
    nextDay: 'Jour suivant',
    collecting: '● Actif',
    notCollecting: '○ Inactif',
    importing: 'Importation…',
    confirmDelete: 'Supprimer cet arrêt\u00a0?',
    myLocation: 'Ma position',
  },

  nav: {
    label: 'Écrans principaux',
    home: 'Accueil',
    stats: 'Stats',
    search: 'Recherche',
    settings: 'Réglages',
    unseenStats: 'statistiques pas encore consultées',
    importGuide: 'guide d’importation disponible',
  },

  settings: {
    title: 'Réglages',
    import: 'Importer',
    export: 'Exporter',
    storage: 'Stockage',
    theme: 'Thème',
    themeHint: 'Choisir un écran clair ou sombre',
    report: 'Signaler un problème',
    about: 'À propos',
    aboutHint: 'Présentation de l’application et version',
  },

  theme: {
    title: 'Thème',
    system: 'Paramètre du système',
    systemDesc: 'Suit le mode sombre de votre téléphone',
    light: 'Clair',
    lightDesc: 'Toujours utiliser un écran clair',
    dark: 'Sombre',
    darkDesc: 'Toujours utiliser un écran sombre',
  },

  language: {
    system: 'Paramètre du système',
    systemDesc: 'Suit la langue de votre téléphone. Si elle n’est pas disponible, l’anglais est utilisé',
  },

  stay: {
    ongoing: 'maintenant',
    lasting: (duration) => `depuis ${duration}`,
    here: 'Vous êtes ici',
    hereNamed: (label) => `${label} (position actuelle)`,
    canName: 'Vous pouvez nommer ce lieu',
    tapToName: 'Appuyez pour nommer',
    edit: 'Modifier',
    delete: 'Supprimer',
  },

  label: {
    title: 'Nom du lieu',
    placeholder: 'Ex.\u00a0: Maison, Travail',
    renameAll: (n) => `${visits(n)} seront modifiées ensemble`,
    renameNearby: (n, r) => `${visits(n)} dans un rayon de ${int(r)}\u00a0m seront modifiées ensemble`,
    removeOne: 'Seul le nom de cette visite sera supprimé',
    removeButton: 'Supprimer le nom',
    merge: (name, n) =>
      parts(
        b(`«\u00a0${name}\u00a0»`),
        ` est déjà utilisé pour ${count(n, { one: 'autre arrêt', other: 'autres arrêts' })}. Si vous enregistrez, ils seront regroupés en un seul lieu.`,
      ),
    mergeButton: 'Regrouper',
    merging: 'Regroupement…',
    save: 'Enregistrer',
    saving: 'Enregistrement…',
    suggest: 'Suggérer des lieux proches',
    suggesting: 'Recherche de lieux proches…',
    noSuggestions: 'Aucun lieu trouvé à proximité',
    suggestError: {
      quota: 'La limite de suggestions du jour est atteinte. Réessayez demain.',
      auth: 'La configuration des suggestions pose un problème.',
      network: 'Impossible d’obtenir des suggestions en raison d’une erreur réseau.',
      unknown: 'Impossible d’obtenir des suggestions. Saisissez le nom vous-même.',
    },
  },

  placeCalendar: {
    none: 'Aucune visite ce mois-ci',
    summary: (n, streak) => `${days(n)} de visite ce mois-ci · plus longue série\u00a0: ${days(streak)}`,
  },

  collector: {
    title: 'État de l’enregistrement',
    status: 'État',
    on: 'Activé · chaque minute',
    off: 'Désactivé',
    permission: 'Accès à la position',
    always: 'Toujours autorisé',
    whenInUse: 'Autorisé seulement pendant l’utilisation',
    denied: 'Refusé',
    unknown: 'Inconnu',
    total: 'Positions enregistrées',
    points: positions,
    batteryWarning: 'L’économie de batterie peut interrompre l’enregistrement.',
    batteryFix: 'Éviter les interruptions',
    start: 'Démarrer l’enregistrement',
    stop: 'Arrêter l’enregistrement',
    stopWarning: 'Si vous arrêtez, vos déplacements ne seront plus enregistrés jusqu’à la réactivation.',
    keep: 'Continuer',
    confirmStop: 'Arrêter',
    webOnly:
      'L’enregistrement en arrière-plan ne fonctionne que sur un appareil Android. La version web sert à voir l’interface.',
  },

  permission: {
    title: 'Enregistrer votre position même lorsque vous n’utilisez pas l’application\u00a0?',
    intro: parts(
      'Location Tracker ',
      b('collecte des données de position même lorsque l’application est fermée ou n’est pas utilisée'),
      ' pour proposer les fonctionnalités suivantes.',
    ),
    uses: [
      'Afficher votre parcours quotidien sur la carte',
      'Enregistrer automatiquement dans la chronologie où et combien de temps vous êtes resté',
      'Statistiques sur le temps passé dans chaque lieu',
      'Afficher le lieu actuel et le précédent dans le widget de l’écran d’accueil',
    ],
    storage:
      'Votre position et l’heure sont enregistrées sur ce téléphone environ une fois par minute et ne sont pas envoyées au développeur. Vous pouvez désactiver l’enregistrement à tout moment depuis son état, en haut de l’Accueil.',
    thirdParty:
      'Lorsque vous consultez la carte, la zone affichée est envoyée à OpenStreetMap. Lorsque vous appuyez sur «\u00a0Suggérer des lieux proches\u00a0», les coordonnées de ce lieu sont envoyées à Kakao.',
    next: parts(
      'Si vous acceptez, l’accès à la position vous sera demandé. Pour continuer l’enregistrement après la fermeture de l’application, choisissez ',
      b('«\u00a0Toujours autoriser\u00a0»'),
      '.',
    ),
    decline: 'Refuser',
    accept: 'Accepter et continuer',
    whenInUseNotice:
      'La position n’est autorisée que pendant l’utilisation de l’application. L’enregistrement s’arrête à sa fermeture.',
    deniedNotice: 'L’accès à la position est refusé\u00a0: rien ne peut être enregistré.',
    requestAgain: 'Redemander l’autorisation',
    manual:
      'Si aucune fenêtre n’apparaît, ouvrez Paramètres > Applications > Location Tracker > Autorisations > Position et choisissez «\u00a0Toujours autoriser\u00a0».',
  },

  battery: {
    title: 'Enregistrer sans interruption',
    body: parts(
      'Pour économiser la batterie, Android peut arrêter les applications que vous n’utilisez pas. Vos déplacements risquent alors de ne pas être enregistrés jusqu’à la prochaine ouverture de l’application. Appuyez sur ',
      b('«\u00a0Autoriser\u00a0» ou «\u00a0OK\u00a0»'),
      ' dans la fenêtre suivante pour que l’enregistrement puisse reprendre tout seul.',
    ),
    note: 'L’enregistrement est déjà activé. Pour le faire plus tard, appuyez sur «\u00a0Actif\u00a0» en haut de l’Accueil.',
    continue: 'Continuer',
  },

  about: {
    intro: parts(
      b('Location Tracker'),
      ' ',
      b('enregistre où vous passez le plus de temps', 'blue'),
      ' chaque jour et le présente sous forme de ',
      b('statistiques', 'blue'),
      '.',
    ),
    privacy: parts(
      'Il n’y a pas de serveur. Toutes les données sont ',
      b('stockées uniquement sur votre téléphone', 'green'),
      '. Toutefois, ces fonctionnalités envoient les informations dont elles ont besoin\u00a0:',
    ),
    sends: [
      'Consulter la carte\u00a0: la zone affichée, à OpenStreetMap',
      'Appuyer sur «\u00a0Suggérer des lieux proches\u00a0»\u00a0: les coordonnées de ce lieu, à Kakao',
      'Signaler un problème\u00a0: le contenu du signalement, à GitHub (visible par tous)',
    ],
    timeline: parts(
      'Vous pouvez aussi importer ',
      b('Vos trajets Google Maps', 'blue'),
      ' et continuer à partir de là.',
    ),
    version: (v) => `Version ${v}`,
    privacyPolicy: 'Règles de confidentialité (en anglais)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'Licences tierces',
  },

  licenses: {
    intro:
      'Voici les bibliothèques tierces incluses dans Location Tracker. Appuyez sur un nom pour lire sa licence. Le code de Location Tracker lui-même n’est pas couvert par ces licences, mais par PolyForm Noncommercial 1.0.0.',
    failed: 'Impossible de charger la liste.',
    loading: 'Chargement…',
  },

  update: {
    title: 'Une nouvelle version est disponible',
    keepsData: 'Votre historique de positions est conservé lors de la mise à jour.',
    latest: 'Vous utilisez la dernière version.',
    downloading: (v) => `Téléchargement de la v${v}.`,
    ready: (v) =>
      `La v${v} est téléchargée. Si l’écran d’installation n’apparaît pas, appuyez sur [Installer].`,
    checking: 'Vérification…',
    install: 'Installer',
    update: 'Mettre à jour',
    checkFailed:
      'Impossible de vérifier s’il existe une nouvelle version. Vérifiez votre connexion Internet et réessayez.',
    downloadFailed: 'Le téléchargement a échoué. Réessayez.',
    installFailed: 'Impossible d’ouvrir l’écran d’installation. Réessayez.',
  },

  import: {
    title: 'Importer Vos trajets Google',
    stepAlt: (step) => `Étape ${step} de l’importation`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'Recherchez «\u00a0Services de localisation\u00a0» dans les paramètres Android',
      'Appuyez sur «\u00a0Services de localisation\u00a0» dans les résultats',
      'Appuyez sur «\u00a0Vos trajets\u00a0»',
      'Choisissez votre compte Google, puis appuyez sur «\u00a0Exporter Vos trajets\u00a0» pour enregistrer le fichier Timeline.json',
      'Appuyez sur le bouton ci-dessous et sélectionnez le fichier Timeline.json que vous venez d’enregistrer. C’est tout\u00a0!',
    ],
    screenshotNote: 'Les images sont en anglais. Les boutons sont au même endroit.',
    pickFile: 'Choisir un fichier',
    done: (p, s) => `Importation terminée\u00a0: ${positions(p)} et ${stays(s)}`,
    empty:
      'Ce fichier ne contient aucun historique de positions. Vérifiez que «\u00a0Vos trajets\u00a0» contient des données dans Google Maps, puis exportez de nouveau.',
    failed: 'L’importation a échoué. Vérifiez le format du fichier.',
  },

  backup: {
    title: 'Sauvegarder les données',
    intro: 'Exportez toutes vos positions et tous vos arrêts dans un seul fichier.',
    kept: 'Données enregistrées',
    counts: (p, s) => `${positions(p)} · ${stays(s)}`,
    last: 'Dernière exportation',
    never: 'Jamais',
    exporting: 'Exportation…',
    export: 'Exporter en JSON',
    note: 'Envoyez le fichier vers un cloud ou une messagerie pour le conserver. Vous pouvez le restaurer à tout moment avec «\u00a0Importer\u00a0».',
    failed: 'L’exportation a échoué. Vérifiez l’espace libre.',
  },

  storage: {
    title: 'Stockage',
    used: (size) => `Utilisation actuelle\u00a0: ${size}`,
    checking: '(vérification…)',
    unlimited: 'Sans limite',
    unlimitedDesc: 'Ne jamais supprimer de données pour gagner de la place',
    limitDesc: (size) => `Supprimer les positions les plus anciennes au-delà de ${size}`,
    confirm: (used, limit) =>
      `Vous utilisez ${used}. Avec une limite de ${limit}, les anciennes positions seront supprimées définitivement. Continuer\u00a0?`,
    note: 'La vérification a lieu une fois par jour, à l’ouverture de l’application. Les jours dont les positions sont supprimées n’affichent plus de parcours sur la carte, mais les lieux et les statistiques sont conservés.',
  },

  report: {
    titles: { 1: 'Quel est le problème\u00a0?', 2: 'Dites-nous en plus', 3: 'Envoyer ce signalement\u00a0?' },
    categories: {
      record: {
        label: 'Des données manquent ou sont fausses',
        desc: 'Les lieux ou trajets ne correspondent pas à la réalité',
      },
      button: { label: 'Un bouton ne fonctionne pas', desc: 'Importer, exporter, enregistrer, etc.' },
      screen: { label: 'L’affichage est incorrect', desc: 'Du texte est coupé ou se chevauche' },
      other: { label: 'Autre problème', desc: 'Décrivez-le à l’étape suivante' },
    },
    fail: {
      network: 'Vérifiez votre connexion Internet et renvoyez. Votre texte est toujours là.',
      busy: 'Il y a beaucoup de signalements en ce moment. Renvoyez dans une minute. Votre texte est toujours là.',
      server: 'Le serveur rencontre un problème. Renvoyez plus tard. Votre texte est toujours là.',
    },
    done: 'Signalement envoyé',
    thanks: 'Merci de nous avoir prévenus. Nous allons vérifier.',
    imagesFailed: 'Certaines images n’ont pas pu être envoyées',
    textDelivered: 'Votre texte a bien été transmis.',
    prompt: 'Dites-nous sur quoi vous avez appuyé et ce qui s’est passé.',
    detail: 'Détails',
    publicWarning:
      'Tout le monde peut voir votre signalement et vos images. N’indiquez ni votre adresse ni votre nom. Vous pouvez aussi laisser ce champ vide.',
    publicNote: 'Les éléments suivants seront publics sur GitHub. Aucune connexion n’est nécessaire.',
    rowProblem: 'Problème',
    rowMessage: 'Détails',
    rowImages: 'Images',
    rowVersion: 'Version',
    rowDevice: 'Téléphone',
    rowErrors: 'Erreurs',
    noMessage: '(vide)',
    noErrors: '(aucune)',
    notIncluded:
      'Les coordonnées, les noms de lieux et les heures de visite ne sont pas inclus automatiquement.',
    failTitle: 'Impossible d’envoyer le signalement',
    submit: 'Envoyer',
    submitting: 'Envoi…',
    retry: 'Renvoyer',
    android: 'Android',
    unknownDevice: 'Inconnu',
    repeated: (n) => `(${n} fois)`,
    images: 'Images (facultatif)',
    imageAlt: (i) => `Image jointe ${i}`,
    imageRemove: (i) => `Retirer l’image ${i}`,
    imageAdd: 'Ajouter une image',
    imageFile: 'Fichier image',
    add: 'Ajouter',
    adding: 'Ajout…',
    imageRejected:
      'Certaines images n’ont pas pu être ajoutées. Seuls les formats PNG, JPG et WebP sont acceptés.',
    imageLimit: (max) => `Vous pouvez ajouter jusqu’à ${max} images.`,
  },

  crash: {
    title: 'Impossible d’afficher l’écran',
    desc: 'Appuyez sur le bouton pour envoyer les détails de l’erreur. Vous n’avez rien à écrire.',
    publicNote:
      'Ce que vous envoyez sera public et visible par tous. Les positions et les noms de lieux ne sont pas inclus automatiquement.',
    send: 'Envoyer l’erreur',
    sending: 'Envoi…',
    resend: 'Renvoyer',
    restart: 'Redémarrer',
    viewContents: 'Voir ce qui sera envoyé',
    contents: 'Ce qui sera envoyé',
    sent: 'Erreur envoyée',
    alreadySent: 'Vous avez déjà envoyé cette erreur. Nous allons vérifier.',
    failTitle: 'Impossible d’envoyer l’erreur',
    fail: {
      network: 'Vérifiez votre connexion Internet et renvoyez.',
      busy: 'Il y a beaucoup de signalements en ce moment. Renvoyez dans une minute.',
      server: 'Le serveur rencontre un problème. Renvoyez plus tard.',
    },
  },

  search: {
    title: 'Rechercher un lieu',
    placeholder: 'Rechercher par nom de lieu',
    recent: 'Recherches récentes',
    removeRecent: (label) => `Retirer ${label} des recherches récentes`,
    mostVisited: 'Les plus visités',
    noMatch: 'Aucun lieu correspondant',
    labelMark: 'Nom',
    summary: (n, total) => `${visits(n)} · ${total} au total`,
    lastVisit: (when) => `dernière visite\u00a0: ${when.toLowerCase()}`,
    recentVisits: 'Visites récentes',
    recentVisitsDesc: 'Appuyez sur une date pour ouvrir la chronologie de ce jour',
  },

  stats: {
    title: 'Statistiques',
    units: { day: 'Jour', week: 'Semaine', month: 'Mois', year: 'Année' },
    unseen: (unit) => `${unit} (pas encore consulté)`,
    unseenNote: (units) =>
      `Vous pouvez aussi voir les statistiques par ${list.format(units.map((u) => u.toLowerCase()))}.`,
    prevPeriod: 'Période précédente',
    nextPeriod: 'Période suivante',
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
      daysPerWeek: (v) => `${v}/sem.`,
      percentPoint: (v) => `${v} pts`,
    },
    same: 'Égal',
    change: 'Écart',
    distance: 'Distance',
    moveTime: 'Temps de trajet',
    trips: 'Trajets',
    placesVisited: 'Lieux visités',
    outTime: 'Temps dehors',
    moving: 'En déplacement',
    noRecord: 'Aucune donnée',
    unnamedAndOther: 'Lieux sans nom et autres',
    partlyRecorded: (elapsed, recorded) => `Données disponibles pour ${recorded} sur ${days(elapsed)} seulement.`,
    placesTitle: 'Lieux',
    byDuration: 'Du plus long au plus court',
    byVisits: 'Du plus au moins visité',
    tapHint: 'Appuyez pour voir jours et heures',
  },

  day: {
    types: {
      sparse: 'Données insuffisantes',
      far: 'Une journée de longue distance',
      many: 'Une journée dans de nombreux lieux',
      fresh: 'Une journée dans un lieu nouveau',
      still: 'Une journée presque au même endroit',
      ongoing: 'Journée en cours',
      unusual: 'Une journée différente d’habitude',
      usual: 'Une journée habituelle',
    },
    longest: (place, duration) =>
      parts('Parmi vos lieux nommés, celui où vous êtes resté le plus longtemps est ', b(place), '\u00a0: ', b(duration), '.'),
    noNamed: parts('Vous n’êtes resté dans aucun lieu nommé.'),
    moved: (n, distance) => parts('Vous avez fait ', b(trips(n)), ' et parcouru ', b(distance), '.'),
    notMoved: parts('Vous n’êtes allé nulle part ailleurs.'),
    kinds: { first: 'Première', record: 'Record', count: 'Visites', comeback: 'Retour' },
    recordTitle: (name, value) => `${name}\u00a0: ${value}`,
    mostEver: 'La valeur la plus élevée depuis le début de l’enregistrement.',
    mostThisYear: 'La valeur la plus élevée de l’année en cours.',
    mostInYear: (year) => `La valeur la plus élevée de ${year} jusqu’à ce jour-là.`,
    mostSince: (monthDay, year) =>
      endSentence(`La valeur la plus élevée depuis le ${monthDay}${year ? ` ${year}` : ''}`),
    firstVisit: 'Votre première visite.',
    unnamedCount: unnamed,
    firstArea: 'Vous n’étiez jamais resté près d’ici.',
    nthVisit: (n) => `Visite numéro ${n}.`,
    backAfter: (n) => `Votre première visite en ${days(n)}.`,
    cutoff: (time) => `D’après les données jusqu’à ${time}. Cela peut changer d’ici la fin de la journée.`,
    timeline: '24 heures',
    discoveriesToday: 'Les points forts du jour',
    discoveries: 'Les points forts de ce jour',
    usualTitle: 'Différent d’habitude',
    usualDesc: (isWeekend) =>
      `Le trait vertical est la médiane des jours de ${isWeekend ? 'week-end' : 'semaine'} avec visite sur les 90 derniers jours`,
    usualDiff: (diff, isLonger) => `${diff} de ${isLonger ? 'plus' : 'moins'}`,
    usualDetail: (duration, usual) => `Ce jour-là ${duration}, d’habitude ${usual}`,
    compareToday: 'Par rapport à hier',
    comparePast: 'Par rapport à la veille',
    noPrevToday: 'Il n’y a pas de données pour hier\u00a0: seul aujourd’hui est affiché.',
    noPrevPast: 'Il n’y a pas de données pour la veille\u00a0: seul ce jour est affiché.',
    bothUntil: (time) => `Les deux jours de 0:00 à ${time}`,
    yesterday: 'Hier',
    dayBefore: 'Veille',
    thisDay: 'Ce jour',
  },

  week: {
    types: {
      sparse: 'Données insuffisantes',
      ongoing: 'Semaine en cours',
      away: 'Une semaine loin de chez vous',
      farWeekend: 'Un week-end de longue distance',
      farWeekday: 'De longues distances en semaine',
      far: 'Une semaine de longue distance',
      home: 'Une semaine surtout à la maison',
      weekendOut: 'Plus de temps dehors le week-end',
      weekdayOut: 'Plus de temps dehors en semaine',
      even: 'Semaine et week-end similaires',
    },
    longestOut: (day, duration) =>
      parts('Le jour où vous êtes resté le plus longtemps dehors est ', b(day), '\u00a0: ', b(duration), '.'),
    distanceShare: (distance, pct, day) =>
      parts('Vous avez parcouru ', b(distance), ', dont ', b(`${pct}\u00a0%`), ` ${day}.`),
    stayedIn: (names) => parts('Vous n’êtes allé nulle part ailleurs ces jours-là\u00a0: ', b(list.format(names)), '.'),
    habit: { more: 'Plus que d’habitude', none: 'Pas cette semaine', less: 'Moins que d’habitude', same: 'Comme d’habitude' },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `D’après les données jusqu’à ${until}. Cela peut changer d’ici la fin de la semaine.`,
    dayDetail: (d) => `${d.out} dehors, ${trips(d.trips)} (${d.distance}), ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}\u00a0: ${detail}`,
    unknown: 'Inconnu',
    none: 'Aucune',
    habitDetail: (usual, now) => `D’habitude ${days(usual)} par semaine, cette semaine ${days(now)}`,
    thisWeek: 'Cette sem.',
    weeksAgo: (n) => `Il y a ${n} sem.`,
    habitNote: '«\u00a0D’habitude\u00a0» correspond à la moyenne des 4 semaines précédentes.',
    timeline: 'Chronologie sur 7 jours',
    timelineDesc: 'Appuyez sur un jour pour voir ses données',
    split: 'Semaine et week-end',
    splitDesc: 'Moyenne par jour. Le temps dehors est le temps passé loin du lieu où vous avez dormi',
    weekday: 'Semaine',
    weekend: 'Week-end',
    difference: 'Écart',
    splitNote: (weekdays, weekend, until) =>
      `Moyenne de ${count(weekdays, { one: 'jour de semaine', other: 'jours de semaine' })} et ${count(weekend, { one: 'jour de week-end', other: 'jours de week-end' })}, d’après les données jusqu’à ${until}.`,
    splitEmpty: 'S’affiche avec des données pour au moins 3 jours de semaine et le week-end.',
    firstOut: 'Première sortie de chaque jour',
    firstOutDesc: (median) =>
      `Heure de la première sortie après 4:00${median === null ? '' : `. Médiane en semaine\u00a0: ${median}`}`,
    habits: 'Habitudes par lieu',
    habitsDesc: (until) =>
      `Jours par semaine dans les lieux que vous fréquentez souvent${until === null ? '' : `. Les semaines précédentes sont aussi comptées jusqu’à ${until}`}`,
    compare: 'Par rapport aux 4 dernières semaines',
    compareUntil: (until) => `Les semaines précédentes sont aussi comptées jusqu’à ${until}`,
    compareDesc: 'Moyenne hebdomadaire des 4 semaines précédant celle-ci',
    average: 'Moy. 4 sem.',
    daysOut: 'Jours de sortie',
    prevDistances: (distances) =>
      `Distance des 4 semaines précédentes (de la plus ancienne à la plus récente)\u00a0: ${distances.join('\u00a0; ')}`,
    compareEmpty: 'S’affiche lorsque cette semaine et les 4 précédentes sont entièrement enregistrées.',
  },

  month: {
    types: {
      ongoing: 'Mois en cours',
      sparse: 'Données insuffisantes',
      moved: 'Un mois de changement de domicile',
      far: 'Un mois de longue distance',
      twoHomes: 'Un mois passé entre deux lieux',
      manyHomes: 'Un mois passé dans plusieurs lieux',
      home: 'Un mois surtout à la maison',
      usual: 'Un mois habituel',
    },
    typeOften: (place) => `Un mois de visites fréquentes\u00a0: ${place}`,
    movedHome: (from, to) =>
      parts('Le lieu où vous dormez le plus a changé\u00a0: avant ', b(from), ', ensuite ', b(to), '.'),
    slept: (first, second) =>
      parts(
        'Où vous avez dormi\u00a0: ',
        b(first.place),
        `, ${nights(first.nights)}`,
        ...(second ? ['\u00a0; ', b(second.place), `, ${nights(second.nights)}`] : []),
        '.',
      ),
    often: (place, n) =>
      parts('En dehors des lieux où vous avez dormi, celui que vous avez le plus fréquenté est ', b(place), '\u00a0: ', b(days(n)), '.'),
    top3: (distance, pct) =>
      parts(`Sur les ${distance} parcourus, `, b(`${pct}\u00a0%`), ' l’ont été en seulement 3 jours.'),
    keyDay: {
      farthest: 'Plus longue distance',
      many: 'Plus grand nombre de lieux',
      fresh: 'Plus de nouveaux lieux',
      nextFarthest: 'Deuxième plus longue distance',
    },
    newPlaceCount: (n) => count(n, { one: 'nouveau lieu', other: 'nouveaux lieux' }),
    streakVisit: (place) => `Jours de visite\u00a0: ${place}`,
    streakSleep: (place) => `Nuits\u00a0: ${place}`,
    streakOut: 'Jours où vous êtes sorti',
    streakIn: 'Jours où vous n’êtes pas sorti',
    sleptAt: (place) => `nuit à ${place}`,
    noSleep: 'lieu de la nuit inconnu',
    trips: (n, distance) => `${trips(n)}, ${distance}`,
    noTrips: 'aucun trajet',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}\u00a0: ${sleep}, ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}\u00a0: aucune donnée`,
    dayLabel: (day, status) => `Jour ${day}\u00a0: ${status}`,
    future: 'à venir',
    nights: (place, n) => `${place}\u00a0: ${nights(n)}`,
    missing: (n) => `Aucune donnée\u00a0: ${days(n)}`,
    cutoff: (monthDay) =>
      `${endSentence(`D’après les données jusqu’au ${monthDay}`)} Cela peut changer d’ici la fin du mois.`,
    sleep: 'Où vous avez dormi',
    sleepDesc: 'Où vous étiez à 4:00. Appuyez sur une date pour voir ses données',
    keyDays: 'Jours marquants du mois',
    unnamedCount: unnamed,
    routes: 'Trajets fréquents',
    routesDesc: 'Aller et retour cumulés, 3 trajets ou plus',
    routesEmpty: 'Aucun trajet n’a été effectué 3 fois ou plus.',
    regulars: 'Fréquence de vos visites',
    regularsDesc: 'Lieux visités 4 jours ou plus. Chaque case est un jour',
    regularsEarly: 'S’affiche après 10 jours.',
    regularsSparse: 'Non calculé, car trop de jours sont sans données.',
    regularsEmpty: 'Aucun lieu n’a été visité 4 jours ou plus.',
    everyDays: (n) => (n === 1 ? 'Tous les jours' : `Tous les ${days(n)}`),
    visitedDays: (dates) => `Jours de visite\u00a0: ${dates.join(', ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `${days(n)} de visite, plus long intervalle\u00a0: ${days(maxGap)}${prevGap === null ? '' : `, le mois dernier tous les ${days(prevGap)}`}`,
    streaks: 'Plus longues séries',
    streaksDesc: 'Comptées uniquement dans ce mois',
    inARow: (n) => `${days(n)} de suite`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'Nouveaux lieux',
    newPlacesEmpty: 'Vous n’avez visité aucun nouveau lieu.',
    firstVisit: (day) => `Première visite\u00a0: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}\u00a0: ${d.count}`).join(', ')}${hasMore ? ', etc.' : ''}`,
    compare: 'Par rapport au mois dernier',
    compareDesc: (prev, cur) =>
      `Moyenne des jours avec données (mois dernier\u00a0: ${days(prev)}, ce mois\u00a0: ${days(cur)})`,
    lastMonth: 'Mois préc.',
    thisMonth: 'Ce mois',
    compareEmpty: 'S’affiche lorsque les deux mois ont au moins 10 jours de données.',
    dailyDistance: 'Distance par jour',
    dailyTrips: 'Trajets par jour',
    dailyPlaces: 'Lieux par jour',
    outRatio: 'Jours de sortie',
  },

  year: {
    title: (year) => `Résumé de ${year}`,
    topMoved: (first, second) =>
      parts(
        'Au second semestre, le lieu où vous passez le plus de temps a changé\u00a0: avant ',
        b(first),
        ', ensuite ',
        b(second),
        '.',
      ),
    goneLine: (place, n, lastDay) =>
      parts(`${place}\u00a0: vous y êtes allé ${int(n)} fois, mais `, b(endSentence(`plus depuis le ${lastDay}`))),
    busiest: (month, distance, ratio) =>
      parts('Le mois où vous vous êtes le plus déplacé est ', b(`${month}, ${distance}`), `. C’est ${max1(ratio)} fois la moyenne des autres mois.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'Par rapport à l’année précédente, le nombre de trajets par jour ',
        ...(tripsPct === null ? ['est resté presque identique'] : ['a ', b(changeWord(tripsPct))]),
        ' et la distance par jour ',
        ...(distancePct === null ? ['est restée presque identique'] : ['a ', b(changeWord(distancePct))]),
        '.',
      ),
    dailyDistance: 'Distance moyenne par jour',
    dailyTrips: 'Trajets par jour en moyenne',
    placeVisits: (name, labelCount) =>
      `Visites\u00a0: ${name}${labelCount > 1 ? ` (${places(labelCount)} cumulés)` : ''}`,
    noNamed: 'Vous n’avez nommé aucun lieu.',
    unnamedNote: (n) =>
      `Les lieux sans nom (${visits(n)}) sont exclus du classement, car ils mélangent des lieux différents.`,
    rising: 'Nouveaux favoris',
    risingDesc: 'Lieux bien plus visités au second semestre',
    risingEmpty: 'Aucun lieu n’a nettement progressé.',
    risingNotReady: 'S’affiche lorsque chaque semestre a au moins 30 jours de données.',
    gone: 'Lieux que vous ne visitez plus',
    goneDescNow: 'Autrefois fréquents, mais sans visite depuis plus de 90 jours',
    goneDescPast: 'Autrefois fréquents, mais sans visite les 90 derniers jours de l’année',
    goneEmpty: 'Il n’y a aucun lieu que vous avez cessé de visiter.',
    goneDetail: (lastDay, year, n) =>
      `Dernière visite\u00a0: ${lastDay}, ${visits(n)} ${year === null ? 'cette année' : `en ${year}`}`,
    monthly: 'Distance par mois',
    monthlyDesc: 'Distance à vol d’oiseau entre les lieux où vous êtes resté, en km',
    sparse: (year, months) =>
      `En ${year}, certains mois n’ont été enregistrés qu’en partie (${months.map((m) => `${m.month}\u00a0: ${days(m.days)}`).join(', ')})\u00a0: la distance réelle est donc plus longue.`,
    compareNow: 'Par rapport à l’année dernière',
    comparePast: (year) => `Par rapport à ${year}`,
    compareDesc: (from, to) => `${from} – ${to} pour les deux années`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `Les moyennes par jour sont calculées sur le nombre de jours avec données (${prevYear}\u00a0: ${days(prevDays)}, ${year}\u00a0: ${days(curDays)}). Les visites de lieux sans nom ne sont pas comptées par lieu.`,
    compareEmpty: 'S’affiche lorsque les deux années ont au moins 30 jours de données.',
    showTable: 'Afficher en tableau',
    monthHead: 'Mois',
  },
};
