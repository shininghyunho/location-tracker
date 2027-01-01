import { endSentence, formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, max1, count } = formatters('es');

const days = (n: number) => count(n, { one: 'día', other: 'días' });
const nights = (n: number) => count(n, { one: 'noche', other: 'noches' });
const visits = (n: number) => count(n, { one: 'visita', other: 'visitas' });
const trips = (n: number) => count(n, { one: 'trayecto', other: 'trayectos' });
const places = (n: number) => count(n, { one: 'lugar', other: 'lugares' });
const unnamed = (n: number) => count(n, { one: 'lugar sin nombre', other: 'lugares sin nombre' });

const list = new Intl.ListFormat('es');

const changeWord = (pct: number) => `${pct > 0 ? 'subió' : 'bajó'} un ${Math.abs(pct)} %`;

export const es: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'Lugar sin nombre',

  common: {
    close: 'Cerrar',
    cancel: 'Cancelar',
    later: 'Más tarde',
    next: 'Siguiente',
    prev: 'Atrás',
    today: 'Hoy',
    prevMonth: 'Mes anterior',
    nextMonth: 'Mes siguiente',
    noStaysOnDate: 'No hay estancias registradas en esta fecha',
    noStaysInPeriod: 'No hay estancias registradas en este periodo',
    noStaysYet: 'Las estadísticas empiezan cuando pasas 10 minutos o más en un lugar y te vas',
    newGuide: 'Nuevo consejo',
  },

  date: {
    duration: (h, m) => (h > 0 ? (m > 0 ? `${h} h ${m} min` : `${h} h`) : `${m} min`),
    hours: (h) => `${int(h)} h`,
    clockHour: (h) => `${h}:00`,
    daysAgo: (n) => `hace ${days(n)}`,
    yesterday: 'ayer',
    withWeekday: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (día anterior)`,
    onNextDay: (time) => `${time} (día siguiente)`,
    onDay: (time, month, day) => `${time} (${day}/${month})`,
    monthDayWeekday: (monthDay, weekday) => `${weekday}, ${monthDay}`,
  },

  home: {
    todayMark: '(hoy)',
    prevDay: 'Día anterior',
    nextDay: 'Día siguiente',
    collecting: '● Registrando',
    notCollecting: '○ Sin registrar',
    importing: 'Importando…',
    confirmDelete: '¿Eliminar esta estancia?',
    myLocation: 'Mi ubicación',
  },

  nav: {
    label: 'Pantallas principales',
    home: 'Inicio',
    stats: 'Datos',
    search: 'Buscar',
    settings: 'Ajustes',
    unseenStats: 'hay estadísticas que aún no has visto',
    importGuide: 'guía de importación disponible',
  },

  settings: {
    title: 'Ajustes',
    import: 'Importar',
    export: 'Exportar',
    storage: 'Almacenamiento',
    theme: 'Tema',
    themeHint: 'Elige una pantalla clara u oscura',
    report: 'Informar de un problema',
    about: 'Acerca de',
    aboutHint: 'Información de la aplicación y versión',
  },

  theme: {
    title: 'Tema',
    system: 'Ajuste del sistema',
    systemDesc: 'Sigue el modo oscuro de tu teléfono',
    light: 'Claro',
    lightDesc: 'Usar siempre una pantalla clara',
    dark: 'Oscuro',
    darkDesc: 'Usar siempre una pantalla oscura',
  },

  language: {
    system: 'Ajuste del sistema',
    systemDesc: 'Sigue el idioma de tu teléfono. Si no está disponible, se usa el inglés',
  },

  stay: {
    ongoing: 'ahora',
    lasting: (duration) => `${duration} hasta ahora`,
    here: 'Estás aquí',
    hereNamed: (label) => `${label} (ubicación actual)`,
    canName: 'Puedes poner nombre a este lugar',
    tapToName: 'Toca para poner nombre',
    edit: 'Editar',
    delete: 'Eliminar',
  },

  label: {
    title: 'Nombre del lugar',
    placeholder: 'p. ej., Casa, Trabajo',
    renameAll: (n) => `${visits(n)} cambiarán a la vez`,
    renameNearby: (n, r) => `${visits(n)} a menos de ${int(r)} m cambiarán a la vez`,
    removeOne: 'Solo se borrará el nombre de esta visita',
    removeButton: 'Borrar nombre',
    merge: (name, n) =>
      parts(
        b(`«${name}»`),
        ` ya se usa en ${n === 1 ? 'otra estancia' : `otras ${int(n)} estancias`}. Si guardas, se combinarán en un solo lugar.`,
      ),
    mergeButton: 'Combinar',
    merging: 'Combinando…',
    save: 'Guardar',
    saving: 'Guardando…',
    suggest: 'Sugerir lugares cercanos',
    suggesting: 'Buscando lugares cercanos…',
    noSuggestions: 'No se han encontrado lugares cercanos',
    suggestError: {
      quota: 'Se ha alcanzado el límite de sugerencias de hoy. Inténtalo de nuevo mañana.',
      auth: 'Hay un problema con la configuración de las sugerencias.',
      network: 'No se han podido obtener sugerencias por un error de red.',
      unknown: 'No se han podido obtener sugerencias. Escribe el nombre tú mismo.',
    },
  },

  placeCalendar: {
    none: 'Sin visitas este mes',
    summary: (n, streak) => `${days(n)} con visita este mes · racha más larga: ${days(streak)}`,
  },

  collector: {
    title: 'Estado del registro',
    status: 'Estado',
    on: 'Activado · cada minuto',
    off: 'Desactivado',
    permission: 'Permiso de ubicación',
    always: 'Permitido siempre',
    whenInUse: 'Permitido solo mientras se usa la aplicación',
    denied: 'Denegado',
    unknown: 'Desconocido',
    total: 'Ubicaciones registradas',
    points: (n) => count(n, { one: 'punto', other: 'puntos' }),
    batteryWarning: 'El ahorro de batería puede interrumpir el registro.',
    batteryFix: 'Evitar interrupciones',
    start: 'Iniciar registro',
    stop: 'Detener registro',
    stopWarning: 'Si lo detienes, tus movimientos no se registrarán hasta que lo vuelvas a activar.',
    keep: 'Seguir registrando',
    confirmStop: 'Detener',
    webOnly:
      'El registro en segundo plano solo funciona en dispositivos Android. La versión web sirve para ver la interfaz.',
  },

  permission: {
    title: '¿Registrar tu ubicación incluso cuando no usas la aplicación?',
    intro: parts(
      'Location Tracker ',
      b('recoge datos de ubicación incluso cuando la aplicación está cerrada o no se está usando'),
      ' para ofrecer las siguientes funciones.',
    ),
    uses: [
      'Mostrar tu recorrido diario en el mapa',
      'Registrar automáticamente en la cronología dónde y cuánto tiempo has estado',
      'Estadísticas del tiempo que pasas en cada lugar',
      'Mostrar el lugar actual y el anterior en el widget de la pantalla de inicio',
    ],
    storage:
      'Tu ubicación y la hora se guardan en este teléfono aproximadamente una vez por minuto y no se envían al desarrollador. Puedes desactivarlo cuando quieras en el estado del registro, en la parte superior de Inicio.',
    thirdParty:
      'Al ver el mapa, la zona que ves se envía a OpenStreetMap. Al tocar «Sugerir lugares cercanos», las coordenadas de ese lugar se envían a Kakao.',
    next: parts(
      'Si aceptas, se te pedirá el permiso de ubicación. Para seguir registrando después de cerrar la aplicación, elige ',
      b('«Permitir siempre»'),
      '.',
    ),
    decline: 'No acepto',
    accept: 'Aceptar y continuar',
    whenInUseNotice:
      'La ubicación solo está permitida mientras se usa la aplicación. El registro se detiene al cerrarla.',
    deniedNotice: 'No hay permiso de ubicación, así que no se puede registrar nada.',
    requestAgain: 'Volver a pedir permiso',
    manual:
      'Si no aparece ninguna ventana, ve a Ajustes > Aplicaciones > Location Tracker > Permisos > Ubicación y elige «Permitir siempre».',
  },

  battery: {
    title: 'Registrar sin interrupciones',
    body: parts(
      'Para ahorrar batería, Android puede detener las aplicaciones que no usas. En ese caso, es posible que tus movimientos no se registren hasta que vuelvas a abrir la aplicación. Toca ',
      b('«Permitir» o «Aceptar»'),
      ' en la siguiente ventana para que el registro pueda reanudarse solo.',
    ),
    note: 'El registro ya está activado. Para hacerlo más tarde, toca «Registrando» en la parte superior de Inicio.',
    continue: 'Continuar',
  },

  about: {
    intro: parts(
      b('Location Tracker'),
      ' ',
      b('registra dónde pasas más tiempo', 'blue'),
      ' cada día y lo muestra en forma de ',
      b('estadísticas', 'blue'),
      '.',
    ),
    privacy: parts(
      'No hay ningún servidor. Todos los registros se ',
      b('guardan solo en tu teléfono', 'green'),
      '. Sin embargo, estas funciones envían la información que necesitan:',
    ),
    sends: [
      'Ver el mapa: la zona que ves, a OpenStreetMap',
      'Tocar «Sugerir lugares cercanos»: las coordenadas de ese lugar, a Kakao',
      'Informar de un problema: el contenido del informe, a GitHub (cualquiera puede verlo)',
    ],
    timeline: parts(
      'También puedes importar tu ',
      b('cronología de Google Maps', 'blue'),
      ' y continuar a partir de ahí.',
    ),
    version: (v) => `Versión ${v}`,
    privacyPolicy: 'Política de privacidad (en inglés)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'Licencias de terceros',
  },

  licenses: {
    intro:
      'Estas son las bibliotecas de terceros incluidas en Location Tracker. Toca un nombre para leer su licencia. El código propio de Location Tracker no está sujeto a estas licencias, sino a PolyForm Noncommercial 1.0.0.',
    failed: 'No se ha podido cargar la lista.',
    loading: 'Cargando…',
  },

  update: {
    title: 'Hay una nueva versión disponible',
    keepsData: 'Tu historial de ubicaciones se conserva al actualizar.',
    latest: 'Estás usando la última versión.',
    downloading: (v) => `Descargando v${v}.`,
    ready: (v) => `Se ha descargado v${v}. Si no ves la pantalla de instalación, toca [Instalar].`,
    checking: 'Comprobando…',
    install: 'Instalar',
    update: 'Actualizar',
    checkFailed:
      'No se ha podido comprobar si hay una nueva versión. Revisa tu conexión a internet e inténtalo de nuevo.',
    downloadFailed: 'No se ha podido descargar. Inténtalo de nuevo.',
    installFailed: 'No se ha podido abrir la pantalla de instalación. Inténtalo de nuevo.',
  },

  import: {
    title: 'Importar la cronología de Google',
    stepAlt: (step) => `Paso ${step} de la importación`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'Busca «Servicios de ubicación» en los ajustes de Android',
      'Toca «Servicios de ubicación» en los resultados',
      'Toca «Cronología»',
      'Elige tu cuenta de Google y toca «Exportar datos de la cronología» para guardar el archivo Timeline.json',
      'Toca el botón de abajo y selecciona el archivo Timeline.json que acabas de guardar. ¡Listo!',
    ],
    screenshotNote: 'Las imágenes están en inglés. Los botones están en el mismo sitio.',
    pickFile: 'Elegir archivo',
    done: (points, stays) =>
      `Importación completada: ${count(points, { one: 'ubicación', other: 'ubicaciones' })} y ${count(stays, { one: 'estancia', other: 'estancias' })}`,
    empty:
      'Este archivo no contiene historial de ubicaciones. Comprueba que la cronología de Google Maps tenga registros y vuelve a exportarla.',
    failed: 'No se ha podido importar. Comprueba el formato del archivo.',
  },

  backup: {
    title: 'Copia de seguridad',
    intro: 'Exporta todas tus ubicaciones y estancias en un solo archivo.',
    kept: 'Registros guardados',
    counts: (points, stays) =>
      `${count(points, { one: 'ubicación', other: 'ubicaciones' })} · ${count(stays, { one: 'estancia', other: 'estancias' })}`,
    last: 'Última exportación',
    never: 'Nunca',
    exporting: 'Exportando…',
    export: 'Exportar como JSON',
    note: 'Envíalo a la nube o a una aplicación de mensajería para conservarlo. Puedes restaurarlo cuando quieras con «Importar».',
    failed: 'No se ha podido exportar. Comprueba el espacio libre.',
  },

  storage: {
    title: 'Almacenamiento',
    used: (size) => `Uso actual: ${size}`,
    checking: '(comprobando…)',
    unlimited: 'Sin límite',
    unlimitedDesc: 'No eliminar nunca registros para ahorrar espacio',
    limitDesc: (size) => `Eliminar las ubicaciones más antiguas al superar ${size}`,
    confirm: (used, limit) =>
      `Estás usando ${used}. Si pones un límite de ${limit}, se eliminarán las ubicaciones antiguas y no se podrán recuperar. ¿Continuar?`,
    note: 'Se comprueba una vez al día al abrir la aplicación. Los días con ubicaciones eliminadas no mostrarán el recorrido en el mapa, pero se conservan los lugares y las estadísticas.',
  },

  report: {
    titles: { 1: '¿Cuál es el problema?', 2: 'Cuéntanos más', 3: '¿Enviar este informe?' },
    categories: {
      record: {
        label: 'Faltan registros o son incorrectos',
        desc: 'Los lugares o trayectos no coinciden con la realidad',
      },
      button: { label: 'Un botón no funciona', desc: 'Importar, exportar, guardar, etc.' },
      screen: { label: 'La pantalla se ve mal', desc: 'El texto aparece cortado o superpuesto' },
      other: { label: 'Otro problema', desc: 'Descríbelo en el siguiente paso' },
    },
    fail: {
      network: 'Comprueba tu conexión a internet y vuelve a enviarlo. Lo que has escrito sigue aquí.',
      busy: 'Hay muchos informes en este momento. Vuelve a enviarlo dentro de un minuto. Lo que has escrito sigue aquí.',
      server: 'Hay un problema con el servidor. Vuelve a enviarlo más tarde. Lo que has escrito sigue aquí.',
    },
    done: 'Informe enviado',
    thanks: 'Gracias por avisarnos. Lo revisaremos.',
    imagesFailed: 'No se han podido subir algunas imágenes',
    textDelivered: 'Lo que has escrito se ha enviado.',
    prompt: 'Cuéntanos qué has tocado y qué ha pasado.',
    detail: 'Detalles',
    publicWarning:
      'Cualquiera puede ver tu informe y las imágenes. No incluyas tu dirección ni tu nombre. También puedes dejarlo en blanco.',
    publicNote: 'Lo siguiente será público en GitHub. No hace falta iniciar sesión.',
    rowProblem: 'Problema',
    rowMessage: 'Detalles',
    rowImages: 'Imágenes',
    rowVersion: 'Versión',
    rowDevice: 'Teléfono',
    rowErrors: 'Errores',
    noMessage: '(en blanco)',
    noErrors: '(ninguno)',
    notIncluded:
      'Las coordenadas, los nombres de los lugares y las horas de visita no se incluyen automáticamente.',
    failTitle: 'No se ha podido enviar el informe',
    submit: 'Enviar',
    submitting: 'Enviando…',
    retry: 'Volver a enviar',
    android: 'Android',
    unknownDevice: 'Desconocido',
    repeated: (n) => `(${count(n, { one: 'vez', other: 'veces' })})`,
    images: 'Imágenes (opcional)',
    imageAlt: (i) => `Imagen adjunta ${i}`,
    imageRemove: (i) => `Quitar la imagen ${i}`,
    imageAdd: 'Añadir imagen',
    imageFile: 'Archivo de imagen',
    add: 'Añadir',
    adding: 'Añadiendo…',
    imageRejected: 'No se han podido añadir algunas imágenes. Solo se admiten PNG, JPG y WebP.',
    imageLimit: (max) => `Puedes añadir hasta ${max} imágenes.`,
  },

  crash: {
    title: 'No se ha podido mostrar la pantalla',
    desc: 'Toca el botón para enviar los detalles del error. No tienes que escribir nada.',
    publicNote:
      'Lo que envíes será público y cualquiera podrá verlo. Las ubicaciones y los nombres de los lugares no se incluyen automáticamente.',
    send: 'Enviar error',
    sending: 'Enviando…',
    resend: 'Volver a enviar',
    restart: 'Reiniciar',
    viewContents: 'Ver lo que se enviará',
    contents: 'Lo que se enviará',
    sent: 'Error enviado',
    alreadySent: 'Ya has enviado este error. Lo revisaremos.',
    failTitle: 'No se ha podido enviar el error',
    fail: {
      network: 'Comprueba tu conexión a internet y vuelve a enviarlo.',
      busy: 'Hay muchos informes en este momento. Vuelve a enviarlo dentro de un minuto.',
      server: 'Hay un problema con el servidor. Vuelve a enviarlo más tarde.',
    },
  },

  search: {
    title: 'Buscar lugares',
    placeholder: 'Buscar por nombre del lugar',
    recent: 'Búsquedas recientes',
    removeRecent: (label) => `Quitar ${label} de las búsquedas recientes`,
    mostVisited: 'Más visitados',
    noMatch: 'No hay lugares que coincidan',
    labelMark: 'Nombre',
    summary: (n, total) => `${visits(n)} · ${total} en total`,
    lastVisit: (when) => `última visita: ${when.toLowerCase()}`,
    recentVisits: 'Visitas recientes',
    recentVisitsDesc: 'Toca una fecha para abrir la cronología de ese día',
  },

  stats: {
    title: 'Estadísticas',
    units: { day: 'Día', week: 'Semana', month: 'Mes', year: 'Año' },
    unseen: (unit) => `${unit} (aún sin ver)`,
    unseenNote: (units) =>
      `También puedes ver las estadísticas por ${list.format(units.map((u) => u.toLowerCase()))}.`,
    prevPeriod: 'Periodo anterior',
    nextPeriod: 'Periodo siguiente',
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
      percentPoint: (v) => `${v} pp`,
    },
    same: 'Igual',
    change: 'Cambio',
    distance: 'Distancia',
    moveTime: 'Tiempo en ruta',
    trips: 'Trayectos',
    placesVisited: 'Lugares visitados',
    outTime: 'Tiempo fuera',
    moving: 'En movimiento',
    noRecord: 'Sin registro',
    unnamedAndOther: 'Lugares sin nombre y otros',
    partlyRecorded: (elapsed, recorded) => `Solo hay registros de ${recorded} de ${days(elapsed)}.`,
    placesTitle: 'Lugares',
    byDuration: 'De mayor a menor tiempo',
    byVisits: 'De más a menos visitas',
    tapHint: 'Toca para ver los días y las horas',
  },

  day: {
    types: {
      sparse: 'Registros insuficientes',
      far: 'Un día de larga distancia',
      many: 'Un día en muchos lugares',
      fresh: 'Un día en un lugar nuevo',
      still: 'Un día casi en un solo lugar',
      ongoing: 'Día en curso',
      unusual: 'Un día distinto de lo habitual',
      usual: 'Un día habitual',
    },
    longest: (place, duration) =>
      parts('De los lugares con nombre, donde más tiempo estuviste fue ', b(place), ': ', b(duration), '.'),
    noNamed: parts('No estuviste en ningún lugar con nombre.'),
    moved: (n, distance) => parts('Hiciste ', b(trips(n)), ' y recorriste ', b(distance), '.'),
    notMoved: parts('No fuiste a ningún otro sitio.'),
    kinds: { first: 'Primera', record: 'Récord', count: 'Visitas', comeback: 'Regreso' },
    recordTitle: (name, value) => `${name}: ${value}`,
    mostEver: 'El valor más alto desde que empezaste a registrar.',
    mostThisYear: 'El valor más alto en lo que va de año.',
    mostInYear: (year) => `El valor más alto de ${year} hasta ese día.`,
    mostSince: (monthDay, year) => `El valor más alto desde el ${monthDay}${year ? ` de ${year}` : ''}.`,
    firstVisit: 'Tu primera visita.',
    unnamedCount: unnamed,
    firstArea: 'Nunca habías estado cerca de aquí.',
    nthVisit: (n) => `Visita número ${n}.`,
    backAfter: (n) => `Tu primera visita en ${days(n)}.`,
    cutoff: (time) => `Con los registros hasta las ${time}. Puede cambiar al terminar el día.`,
    timeline: '24 horas',
    discoveriesToday: 'Lo destacado de hoy',
    discoveries: 'Lo destacado del día',
    usualTitle: 'Distinto de lo habitual',
    usualDesc: (isWeekend) =>
      `La línea vertical es la mediana de los días ${isWeekend ? 'de fin de semana' : 'laborables'} con visita en los últimos 90 días`,
    usualDiff: (diff, isLonger) => `${diff} ${isLonger ? 'más' : 'menos'}`,
    usualDetail: (duration, usual) => `Este día ${duration}, normalmente ${usual}`,
    compareToday: 'Comparado con ayer',
    comparePast: 'Comparado con el día anterior',
    noPrevToday: 'No hay registro de ayer, así que solo se muestra hoy.',
    noPrevPast: 'No hay registro del día anterior, así que solo se muestra este día.',
    bothUntil: (time) => `Ambos días de 0:00 a ${time}`,
    yesterday: 'Ayer',
    dayBefore: 'Día ant.',
    thisDay: 'Este día',
  },

  week: {
    types: {
      sparse: 'Registros insuficientes',
      ongoing: 'Semana en curso',
      away: 'Una semana fuera de casa',
      farWeekend: 'Un fin de semana de larga distancia',
      farWeekday: 'Largas distancias entre semana',
      far: 'Una semana de larga distancia',
      home: 'Una semana casi siempre en casa',
      weekendOut: 'Más tiempo fuera el fin de semana',
      weekdayOut: 'Más tiempo fuera entre semana',
      even: 'Entre semana y fin de semana similares',
    },
    longestOut: (day, duration) => parts('El día que más tiempo estuviste fuera fue el ', b(day), ': ', b(duration), '.'),
    distanceShare: (distance, pct, day) =>
      parts('Recorriste ', b(distance), ', y el ', b(`${pct} %`), ` fue el ${day}.`),
    stayedIn: (names) => parts('No fuiste a ningún otro sitio estos días: ', b(list.format(names)), '.'),
    habit: { more: 'Más de lo habitual', none: 'Esta semana no', less: 'Menos de lo habitual', same: 'Como siempre' },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `Con los registros hasta el ${until}. Puede cambiar al terminar la semana.`,
    dayDetail: (d) => `${d.out} fuera, ${trips(d.trips)} (${d.distance}), ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}: ${detail}`,
    unknown: 'Desconocido',
    none: 'Ninguna',
    habitDetail: (usual, now) => `Normalmente ${days(usual)} por semana, esta semana ${days(now)}`,
    thisWeek: 'Esta sem.',
    weeksAgo: (n) => `Hace ${n} sem.`,
    habitNote: '«Normalmente» es la media de las 4 semanas anteriores.',
    timeline: 'Cronología de 7 días',
    timelineDesc: 'Toca un día para ver su registro',
    split: 'Entre semana y fin de semana',
    splitDesc: 'Media diaria. El tiempo fuera es el que pasas lejos de donde dormiste',
    weekday: 'Laborables',
    weekend: 'Finde',
    difference: 'Dif.',
    splitNote: (weekdays, weekend, until) =>
      `Media de ${count(weekdays, { one: 'día laborable', other: 'días laborables' })} y ${count(weekend, { one: 'día de fin de semana', other: 'días de fin de semana' })}, con los registros hasta el ${until}.`,
    splitEmpty: 'Se muestra cuando hay registros de al menos 3 días laborables y del fin de semana.',
    firstOut: 'Primera salida de cada día',
    firstOutDesc: (median) =>
      `Hora de la primera salida después de las 4:00${median === null ? '' : `. Mediana de los días laborables: ${median}`}`,
    habits: 'Hábitos por lugar',
    habitsDesc: (until) =>
      `Días por semana en los lugares que visitas a menudo${until === null ? '' : `. Las semanas anteriores también se cuentan hasta el ${until}`}`,
    compare: 'Comparado con las últimas 4 semanas',
    compareUntil: (until) => `Las semanas anteriores también se cuentan hasta el ${until}`,
    compareDesc: 'Media semanal de las 4 semanas anteriores a esta',
    average: 'Media 4 sem.',
    daysOut: 'Días con salida',
    prevDistances: (distances) =>
      `Distancia en las 4 semanas anteriores (de la más antigua a la más reciente): ${distances.join('; ')}`,
    compareEmpty: 'Se muestra cuando esta semana y las 4 anteriores están registradas por completo.',
  },

  month: {
    types: {
      ongoing: 'Mes en curso',
      sparse: 'Registros insuficientes',
      moved: 'Un mes con cambio de casa',
      far: 'Un mes de larga distancia',
      twoHomes: 'Un mes viviendo en dos lugares',
      manyHomes: 'Un mes viviendo en varios lugares',
      home: 'Un mes casi siempre en casa',
      usual: 'Un mes habitual',
    },
    typeOften: (place) => `Un mes de visitas frecuentes: ${place}`,
    movedHome: (from, to) =>
      parts('El lugar donde más dormiste cambió: antes ', b(from), ' y después ', b(to), '.'),
    slept: (first, second) =>
      parts(
        `Dormiste ${nights(first.nights)} en `,
        b(first.place),
        ...(second ? [` y ${nights(second.nights)} en `, b(second.place)] : []),
        '.',
      ),
    often: (place, n) =>
      parts('Aparte de donde dormiste, el lugar al que más fuiste es ', b(place), ': ', b(days(n)), '.'),
    top3: (distance, pct) =>
      parts(`De los ${distance} que recorriste, el `, b(`${pct} %`), ' se concentró en solo 3 días.'),
    keyDay: {
      farthest: 'Mayor distancia',
      many: 'Más lugares visitados',
      fresh: 'Más lugares nuevos',
      nextFarthest: 'Segunda mayor distancia',
    },
    newPlaceCount: (n) => count(n, { one: 'lugar nuevo', other: 'lugares nuevos' }),
    streakVisit: (place) => `Días en ${place}`,
    streakSleep: (place) => `Noches en ${place}`,
    streakOut: 'Días que saliste',
    streakIn: 'Días que no saliste',
    sleptAt: (place) => `dormiste en ${place}`,
    noSleep: 'sin registro de dónde dormiste',
    trips: (n, distance) => `${trips(n)}, ${distance}`,
    noTrips: 'sin trayectos',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}: ${sleep}, ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}: sin registro`,
    dayLabel: (day, status) => `Día ${day}: ${status}`,
    future: 'aún no ha llegado',
    nights: (place, n) => `${place}: ${nights(n)}`,
    missing: (n) => `Sin registro: ${days(n)}`,
    cutoff: (monthDay) => `Con los registros hasta el ${monthDay}. Puede cambiar al terminar el mes.`,
    sleep: 'Dónde dormiste',
    sleepDesc: 'Dónde estabas a las 4:00. Toca una fecha para ver su registro',
    keyDays: 'Días clave de este mes',
    unnamedCount: unnamed,
    routes: 'Rutas frecuentes',
    routesDesc: 'Ida y vuelta juntas, 3 trayectos o más',
    routesEmpty: 'No hay rutas recorridas 3 veces o más.',
    regulars: 'Con qué frecuencia fuiste',
    regularsDesc: 'Lugares visitados 4 días o más. Cada casilla es un día',
    regularsEarly: 'Se muestra a partir de 10 días.',
    regularsSparse: 'No se ha calculado porque hay demasiados días sin registro.',
    regularsEmpty: 'No hay lugares visitados 4 días o más.',
    everyDays: (n) => `Cada ${days(n)}`,
    visitedDays: (dates) => `Días de visita: ${dates.join(', ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `${days(n)} con visita, pausa más larga: ${days(maxGap)}${prevGap === null ? '' : `, el mes pasado cada ${days(prevGap)}`}`,
    streaks: 'Rachas más largas',
    streaksDesc: 'Solo se cuentan dentro de este mes',
    inARow: (n) => `${days(n)} seguidos`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'Lugares nuevos',
    newPlacesEmpty: 'No visitaste ningún lugar nuevo.',
    firstVisit: (day) => `Primera visita: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}: ${d.count}`).join(', ')}${hasMore ? ' y más' : ''}`,
    compare: 'Comparado con el mes pasado',
    compareDesc: (prev, cur) =>
      `Media de los días con registro (mes pasado: ${days(prev)}, este mes: ${days(cur)})`,
    lastMonth: 'Mes ant.',
    thisMonth: 'Este mes',
    compareEmpty: 'Se muestra cuando ambos meses tienen al menos 10 días con registro.',
    dailyDistance: 'Distancia por día',
    dailyTrips: 'Trayectos por día',
    dailyPlaces: 'Lugares por día',
    outRatio: 'Días que saliste',
  },

  year: {
    title: (year) => `Resumen de ${year}`,
    topMoved: (first, second) =>
      parts(
        'En la segunda mitad del año cambió el lugar donde pasaste más tiempo: antes ',
        b(first),
        ' y después ',
        b(second),
        '.',
      ),
    goneLine: (place, n, lastDay) =>
      parts(
        `${place}: fuiste ${count(n, { one: 'vez', other: 'veces' })}, pero `,
        b(endSentence(`no has vuelto desde el ${lastDay}`)),
      ),
    busiest: (month, distance, ratio) =>
      parts('El mes en que más te moviste fue ', b(`${month}: ${distance}`), `. Es ${max1(ratio)} veces la media de los demás meses.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'Respecto al año anterior, el número de trayectos diarios ',
        tripsPct === null ? 'se mantuvo casi igual' : b(changeWord(tripsPct)),
        ' y la distancia diaria ',
        distancePct === null ? 'se mantuvo casi igual' : b(changeWord(distancePct)),
        '.',
      ),
    dailyDistance: 'Distancia media por día',
    dailyTrips: 'Trayectos de media por día',
    placeVisits: (name, labelCount) =>
      `Visitas: ${name}${labelCount > 1 ? ` (${places(labelCount)} en conjunto)` : ''}`,
    noNamed: 'No has puesto nombre a ningún lugar.',
    unnamedNote: (n) =>
      `Los lugares sin nombre (${visits(n)}) no entran en la clasificación porque mezclan lugares distintos.`,
    rising: 'Nuevos favoritos',
    risingDesc: 'Lugares mucho más visitados en la segunda mitad del año',
    risingEmpty: 'Ningún lugar ha aumentado de forma notable.',
    risingNotReady: 'Se muestra cuando cada mitad del año tiene al menos 30 días con registro.',
    gone: 'Lugares que dejaste de visitar',
    goneDescNow: 'Antes frecuentes, pero sin visitas desde hace más de 90 días',
    goneDescPast: 'Antes frecuentes, pero sin visitas en los últimos 90 días del año',
    goneEmpty: 'No hay lugares que hayas dejado de visitar.',
    goneDetail: (lastDay, year, n) =>
      `Última visita: ${lastDay}, ${visits(n)} ${year === null ? 'este año' : `en ${year}`}`,
    monthly: 'Distancia por mes',
    monthlyDesc: 'Distancia en línea recta entre los lugares donde estuviste, en km',
    sparse: (year, months) =>
      `En ${year}, algunos meses solo se registraron en parte (${months.map((m) => `${m.month}: ${days(m.days)}`).join(', ')}), así que la distancia real es mayor.`,
    compareNow: 'Comparado con el año pasado',
    comparePast: (year) => `Comparado con ${year}`,
    compareDesc: (from, to) => `${from} – ${to} en ambos años`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `Las medias diarias se dividen por el número de días con registro (${prevYear}: ${days(prevDays)}, ${year}: ${days(curDays)}). Las visitas a lugares sin nombre no se incluyen en los recuentos por lugar.`,
    compareEmpty: 'Se muestra cuando ambos años tienen al menos 30 días con registro.',
    showTable: 'Ver como tabla',
    monthHead: 'Mes',
  },
};
