import { endSentence, formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, max1, count } = formatters('pt');

const days = (n: number) => count(n, { one: 'dia', other: 'dias' });
const nights = (n: number) => count(n, { one: 'noite', other: 'noites' });
const visits = (n: number) => count(n, { one: 'visita', other: 'visitas' });
const trips = (n: number) => count(n, { one: 'trajeto', other: 'trajetos' });
const places = (n: number) => count(n, { one: 'lugar', other: 'lugares' });
const unnamed = (n: number) => count(n, { one: 'lugar sem nome', other: 'lugares sem nome' });
const locations = (n: number) => count(n, { one: 'localização', other: 'localizações' });
const stays = (n: number) => count(n, { one: 'estadia', other: 'estadias' });

const list = new Intl.ListFormat('pt');

const changeWord = (pct: number) => `${pct > 0 ? 'aumentou' : 'diminuiu'} ${Math.abs(pct)}%`;

// 브라질 포르투갈어
export const pt: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'Lugar sem nome',

  common: {
    close: 'Fechar',
    cancel: 'Cancelar',
    later: 'Mais tarde',
    next: 'Avançar',
    prev: 'Voltar',
    today: 'Hoje',
    prevMonth: 'Mês anterior',
    nextMonth: 'Próximo mês',
    noStaysOnDate: 'Nenhuma estadia registrada nesta data',
    noStaysInPeriod: 'Nenhuma estadia registrada neste período',
    noStaysYet: 'As estatísticas começam depois que você fica 10 minutos ou mais em um lugar e sai',
    newGuide: 'Nova dica',
  },

  date: {
    duration: (h, m) => (h > 0 ? (m > 0 ? `${h} h ${m} min` : `${h} h`) : `${m} min`),
    hours: (h) => `${int(h)} h`,
    clockHour: (h) => `${h}:00`,
    daysAgo: (n) => `há ${days(n)}`,
    yesterday: 'ontem',
    withWeekday: (iso, weekday, monthDay) => `${weekday}, ${monthDay} de ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday}, ${monthDay} de ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} de ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (dia anterior)`,
    onNextDay: (time) => `${time} (dia seguinte)`,
    onDay: (time, month, day) => `${time} (${day}/${month})`,
    monthDayWeekday: (monthDay, weekday) => `${weekday}, ${monthDay}`,
  },

  home: {
    todayMark: '(hoje)',
    prevDay: 'Dia anterior',
    nextDay: 'Próximo dia',
    collecting: '● Registrando',
    notCollecting: '○ Sem registrar',
    importing: 'Importando…',
    confirmDelete: 'Excluir esta estadia?',
    myLocation: 'Minha localização',
  },

  nav: {
    label: 'Telas principais',
    home: 'Início',
    stats: 'Dados',
    search: 'Buscar',
    settings: 'Ajustes',
    unseenStats: 'há estatísticas que você ainda não viu',
    importGuide: 'guia de importação disponível',
  },

  settings: {
    title: 'Ajustes',
    import: 'Importar',
    export: 'Exportar',
    storage: 'Armazenamento',
    theme: 'Tema',
    themeHint: 'Escolha uma tela clara ou escura',
    report: 'Relatar um problema',
    about: 'Sobre',
    aboutHint: 'Sobre o app e a versão',
  },

  theme: {
    title: 'Tema',
    system: 'Padrão do sistema',
    systemDesc: 'Segue o modo escuro do celular',
    light: 'Claro',
    lightDesc: 'Sempre usar uma tela clara',
    dark: 'Escuro',
    darkDesc: 'Sempre usar uma tela escura',
  },

  language: {
    system: 'Padrão do sistema',
    systemDesc: 'Segue o idioma do celular. Se ele não estiver disponível, o inglês será usado',
  },

  stay: {
    ongoing: 'agora',
    lasting: (duration) => `${duration} até agora`,
    here: 'Você está aqui',
    hereNamed: (label) => `${label} (local atual)`,
    canName: 'Você pode dar um nome a este lugar',
    tapToName: 'Toque para dar um nome',
    edit: 'Editar',
    delete: 'Excluir',
  },

  label: {
    title: 'Nome do lugar',
    placeholder: 'Ex.: Casa, Trabalho',
    renameAll: (n) => `${visits(n)} vão mudar juntas`,
    renameNearby: (n, r) => `${visits(n)} num raio de ${int(r)} m vão mudar juntas`,
    removeOne: 'Só o nome desta visita será removido',
    removeButton: 'Remover nome',
    merge: (name, n) =>
      parts(
        b(`“${name}”`),
        ` já é usado em ${n === 1 ? 'outra estadia' : `outras ${int(n)} estadias`}. Se você salvar, elas serão reunidas em um só lugar.`,
      ),
    mergeButton: 'Reunir',
    merging: 'Reunindo…',
    save: 'Salvar',
    saving: 'Salvando…',
    suggest: 'Sugerir lugares próximos',
    suggesting: 'Buscando lugares próximos…',
    noSuggestions: 'Nenhum lugar encontrado por perto',
    suggestError: {
      quota: 'O limite de sugestões de hoje foi atingido. Tente novamente amanhã.',
      auth: 'Há um problema na configuração das sugestões.',
      network: 'Não foi possível obter sugestões por causa de um erro de rede.',
      unknown: 'Não foi possível obter sugestões. Digite o nome você mesmo.',
    },
  },

  placeCalendar: {
    none: 'Nenhuma visita neste mês',
    summary: (n, streak) => `${days(n)} com visita neste mês · maior sequência: ${days(streak)}`,
  },

  collector: {
    title: 'Status do registro',
    status: 'Status',
    on: 'Ativado · a cada minuto',
    off: 'Desativado',
    permission: 'Permissão de localização',
    always: 'Permitida o tempo todo',
    whenInUse: 'Permitida só durante o uso do app',
    denied: 'Negada',
    unknown: 'Desconhecida',
    total: 'Localizações registradas',
    points: (n) => count(n, { one: 'ponto', other: 'pontos' }),
    batteryWarning: 'A economia de bateria pode interromper o registro.',
    batteryFix: 'Evitar interrupções',
    start: 'Iniciar registro',
    stop: 'Parar registro',
    stopWarning: 'Se você parar, seus deslocamentos não serão registrados até que você ative de novo.',
    keep: 'Continuar registrando',
    confirmStop: 'Parar',
    webOnly:
      'O registro em segundo plano só funciona em dispositivos Android. A versão web serve para ver a interface.',
  },

  permission: {
    title: 'Registrar sua localização mesmo quando você não estiver usando o app?',
    intro: parts(
      'O Location Tracker ',
      b('coleta dados de localização mesmo quando o app está fechado ou não está em uso'),
      ' para oferecer os recursos abaixo.',
    ),
    uses: [
      'Mostrar seu trajeto diário no mapa',
      'Registrar automaticamente na linha do tempo onde e por quanto tempo você ficou',
      'Estatísticas do tempo passado em cada lugar',
      'Mostrar o lugar atual e o anterior no widget da tela inicial',
    ],
    storage:
      'Sua localização e o horário são salvos neste celular cerca de uma vez por minuto e não são enviados ao desenvolvedor. Você pode desativar quando quiser no status do registro, na parte superior do Início.',
    thirdParty:
      'Ao ver o mapa, a área exibida é enviada ao OpenStreetMap. Ao tocar em “Sugerir lugares próximos”, as coordenadas desse lugar são enviadas ao Kakao.',
    next: parts(
      'Se você concordar, a permissão de localização será solicitada. Para continuar registrando depois de fechar o app, escolha ',
      b('“Permitir o tempo todo”'),
      '.',
    ),
    decline: 'Não concordo',
    accept: 'Concordar e continuar',
    whenInUseNotice:
      'A localização só é permitida durante o uso do app. O registro para quando o app é fechado.',
    deniedNotice: 'Não há permissão de localização, então nada pode ser registrado.',
    requestAgain: 'Pedir permissão novamente',
    manual:
      'Se nenhuma janela aparecer, acesse Configurações > Apps > Location Tracker > Permissões > Localização e escolha “Permitir o tempo todo”.',
  },

  battery: {
    title: 'Registrar sem interrupções',
    body: parts(
      'Para economizar bateria, o Android pode parar os apps que você não está usando. Nesse caso, seus deslocamentos podem ficar sem registro até você abrir o app de novo. Toque em ',
      b('“Permitir” ou “OK”'),
      ' na próxima janela para que o registro possa recomeçar sozinho.',
    ),
    note: 'O registro já está ativado. Para fazer isso mais tarde, toque em “Registrando” na parte superior do Início.',
    continue: 'Continuar',
  },

  about: {
    intro: parts(
      'O ',
      b('Location Tracker'),
      ' ',
      b('registra onde você passa mais tempo', 'blue'),
      ' a cada dia e mostra isso em ',
      b('estatísticas', 'blue'),
      '.',
    ),
    privacy: parts(
      'Não há servidor. Todos os registros ficam ',
      b('salvos somente no seu celular', 'green'),
      '. Porém, estes recursos enviam as informações de que precisam:',
    ),
    sends: [
      'Ver o mapa: a área exibida, ao OpenStreetMap',
      'Tocar em “Sugerir lugares próximos”: as coordenadas desse lugar, ao Kakao',
      'Relatar um problema: o conteúdo do relato, ao GitHub (qualquer pessoa pode ver)',
    ],
    timeline: parts(
      'Você também pode importar sua ',
      b('Linha do Tempo do Google Maps', 'blue'),
      ' e continuar a partir dela.',
    ),
    version: (v) => `Versão ${v}`,
    privacyPolicy: 'Política de privacidade (em inglês)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'Licenças de terceiros',
  },

  licenses: {
    intro:
      'Estas são as bibliotecas de terceiros incluídas no Location Tracker. Toque em um nome para ler a licença. O código do próprio Location Tracker não é coberto por essas licenças, e sim pela PolyForm Noncommercial 1.0.0.',
    failed: 'Não foi possível carregar a lista.',
    loading: 'Carregando…',
  },

  update: {
    title: 'Há uma nova versão disponível',
    keepsData: 'Seu histórico de localização é mantido ao atualizar.',
    latest: 'Você está usando a versão mais recente.',
    downloading: (v) => `Baixando v${v}.`,
    ready: (v) => `A v${v} foi baixada. Se a tela de instalação não aparecer, toque em [Instalar].`,
    checking: 'Verificando…',
    install: 'Instalar',
    update: 'Atualizar',
    checkFailed: 'Não foi possível verificar se há uma nova versão. Confira sua conexão com a internet e tente novamente.',
    downloadFailed: 'Não foi possível baixar. Tente novamente.',
    installFailed: 'Não foi possível abrir a tela de instalação. Tente novamente.',
  },

  import: {
    title: 'Importar a Linha do Tempo do Google',
    stepAlt: (step) => `Etapa ${step} da importação`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'Pesquise “Serviços de localização” nas configurações do Android',
      'Toque em “Serviços de localização” nos resultados',
      'Toque em “Linha do Tempo”',
      'Escolha sua Conta do Google e toque em “Exportar dados da Linha do Tempo” para salvar o arquivo Timeline.json',
      'Toque no botão abaixo e selecione o arquivo Timeline.json que você acabou de salvar. Pronto!',
    ],
    screenshotNote: 'As imagens estão em inglês. Os botões ficam no mesmo lugar.',
    pickFile: 'Escolher arquivo',
    done: (p, s) => `Importação concluída: ${locations(p)} e ${stays(s)}`,
    empty:
      'Este arquivo não tem histórico de localização. Verifique se há registros na Linha do Tempo do Google Maps e exporte novamente.',
    failed: 'Não foi possível importar. Verifique o formato do arquivo.',
  },

  backup: {
    title: 'Backup dos dados',
    intro: 'Exporte todas as suas localizações e estadias em um único arquivo.',
    kept: 'Registros salvos',
    counts: (p, s) => `${locations(p)} · ${stays(s)}`,
    last: 'Última exportação',
    never: 'Nunca',
    exporting: 'Exportando…',
    export: 'Exportar como JSON',
    note: 'Envie para a nuvem ou para um app de mensagens para guardar. Você pode restaurar quando quiser com “Importar”.',
    failed: 'Não foi possível exportar. Verifique o espaço livre.',
  },

  storage: {
    title: 'Armazenamento',
    used: (size) => `Uso atual: ${size}`,
    checking: '(verificando…)',
    unlimited: 'Sem limite',
    unlimitedDesc: 'Nunca excluir registros para economizar espaço',
    limitDesc: (size) => `Excluir as localizações mais antigas ao passar de ${size}`,
    confirm: (used, limit) =>
      `Você está usando ${used}. Se definir um limite de ${limit}, as localizações antigas serão excluídas e não poderão ser recuperadas. Continuar?`,
    note: 'A verificação é feita uma vez por dia, quando você abre o app. Os dias com localizações excluídas não mostram o trajeto no mapa, mas os lugares e as estatísticas são mantidos.',
  },

  report: {
    titles: { 1: 'Qual é o problema?', 2: 'Conte mais', 3: 'Enviar este relato?' },
    categories: {
      record: {
        label: 'Registros ausentes ou incorretos',
        desc: 'Lugares ou trajetos não correspondem à realidade',
      },
      button: { label: 'Um botão não funciona', desc: 'Importar, exportar, salvar etc.' },
      screen: { label: 'A tela está estranha', desc: 'Texto cortado ou sobreposto' },
      other: { label: 'Outro problema', desc: 'Descreva na próxima etapa' },
    },
    fail: {
      network: 'Verifique sua conexão com a internet e envie de novo. O que você escreveu continua aqui.',
      busy: 'Há muitos relatos no momento. Envie de novo em um minuto. O que você escreveu continua aqui.',
      server: 'Há um problema no servidor. Envie de novo mais tarde. O que você escreveu continua aqui.',
    },
    done: 'Relato enviado',
    thanks: 'Obrigado por avisar. Vamos verificar.',
    imagesFailed: 'Não foi possível enviar algumas imagens',
    textDelivered: 'O que você escreveu foi enviado.',
    prompt: 'Conte em que você tocou e o que aconteceu.',
    detail: 'Detalhes',
    publicWarning:
      'Qualquer pessoa pode ver seu relato e as imagens. Não inclua seu endereço nem seu nome. Você também pode deixar em branco.',
    publicNote: 'O conteúdo a seguir ficará público no GitHub. Não é preciso fazer login.',
    rowProblem: 'Problema',
    rowMessage: 'Detalhes',
    rowImages: 'Imagens',
    rowVersion: 'Versão',
    rowDevice: 'Celular',
    rowErrors: 'Erros',
    noMessage: '(em branco)',
    noErrors: '(nenhum)',
    notIncluded: 'Coordenadas, nomes de lugares e horários de visita não são incluídos automaticamente.',
    failTitle: 'Não foi possível enviar o relato',
    submit: 'Enviar',
    submitting: 'Enviando…',
    retry: 'Enviar de novo',
    android: 'Android',
    unknownDevice: 'Desconhecido',
    repeated: (n) => `(${count(n, { one: 'vez', other: 'vezes' })})`,
    images: 'Imagens (opcional)',
    imageAlt: (i) => `Imagem anexada ${i}`,
    imageRemove: (i) => `Remover imagem ${i}`,
    imageAdd: 'Adicionar imagem',
    imageFile: 'Arquivo de imagem',
    add: 'Adicionar',
    adding: 'Adicionando…',
    imageRejected: 'Não foi possível adicionar algumas imagens. Somente PNG, JPG e WebP são aceitos.',
    imageLimit: (max) => `Você pode adicionar até ${max} imagens.`,
  },

  crash: {
    title: 'Não foi possível mostrar a tela',
    desc: 'Toque no botão para enviar os detalhes do erro. Não é preciso escrever nada.',
    publicNote:
      'O que você enviar ficará público para qualquer pessoa. Localizações e nomes de lugares não são incluídos automaticamente.',
    send: 'Enviar erro',
    sending: 'Enviando…',
    resend: 'Enviar de novo',
    restart: 'Reiniciar',
    viewContents: 'Ver o que será enviado',
    contents: 'O que será enviado',
    sent: 'Erro enviado',
    alreadySent: 'Você já enviou este erro. Vamos verificar.',
    failTitle: 'Não foi possível enviar o erro',
    fail: {
      network: 'Verifique sua conexão com a internet e envie de novo.',
      busy: 'Há muitos relatos no momento. Envie de novo em um minuto.',
      server: 'Há um problema no servidor. Envie de novo mais tarde.',
    },
  },

  search: {
    title: 'Buscar lugares',
    placeholder: 'Buscar pelo nome do lugar',
    recent: 'Buscas recentes',
    removeRecent: (label) => `Remover ${label} das buscas recentes`,
    mostVisited: 'Mais visitados',
    noMatch: 'Nenhum lugar correspondente',
    labelMark: 'Nome',
    summary: (n, total) => `${visits(n)} · ${total} no total`,
    lastVisit: (when) => `última visita: ${when.toLowerCase()}`,
    recentVisits: 'Visitas recentes',
    recentVisitsDesc: 'Toque em uma data para abrir a linha do tempo desse dia',
  },

  stats: {
    title: 'Estatísticas',
    units: { day: 'Dia', week: 'Semana', month: 'Mês', year: 'Ano' },
    unseen: (unit) => `${unit} (ainda não visto)`,
    unseenNote: (units) =>
      `Você também pode ver as estatísticas por ${list.format(units.map((u) => u.toLowerCase()))}.`,
    prevPeriod: 'Período anterior',
    nextPeriod: 'Próximo período',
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
      percentPoint: (v) => `${v} p.p.`,
    },
    same: 'Igual',
    change: 'Variação',
    distance: 'Distância',
    moveTime: 'Tempo em trânsito',
    trips: 'Trajetos',
    placesVisited: 'Lugares visitados',
    outTime: 'Tempo fora',
    moving: 'Em trânsito',
    noRecord: 'Sem registro',
    unnamedAndOther: 'Lugares sem nome e outros',
    partlyRecorded: (elapsed, recorded) => `Só há registros de ${recorded} de ${days(elapsed)}.`,
    placesTitle: 'Lugares',
    byDuration: 'Do maior para o menor tempo',
    byVisits: 'Dos mais para os menos visitados',
    tapHint: 'Toque para ver dias e horários',
  },

  day: {
    types: {
      sparse: 'Registros insuficientes',
      far: 'Um dia de longa distância',
      many: 'Um dia em muitos lugares',
      fresh: 'Um dia em um lugar novo',
      still: 'Um dia quase todo no mesmo lugar',
      ongoing: 'Dia em andamento',
      unusual: 'Um dia diferente do normal',
      usual: 'Um dia normal',
    },
    longest: (place, duration) =>
      parts('Entre os lugares com nome, você ficou mais tempo em: ', b(place), ', ', b(duration), '.'),
    noNamed: parts('Você não ficou em nenhum lugar com nome.'),
    moved: (n, distance) => parts('Você fez ', b(trips(n)), ' e percorreu ', b(distance), '.'),
    notMoved: parts('Você não foi a nenhum outro lugar.'),
    kinds: { first: 'Primeira', record: 'Recorde', count: 'Visitas', comeback: 'Retorno' },
    recordTitle: (name, value) => `${name}: ${value}`,
    mostEver: 'O maior valor desde que você começou a registrar.',
    mostThisYear: 'O maior valor deste ano até agora.',
    mostInYear: (year) => `O maior valor de ${year} até esse dia.`,
    mostSince: (monthDay, year) => endSentence(`O maior valor desde ${monthDay}${year ? ` de ${year}` : ''}`),
    firstVisit: 'Sua primeira visita.',
    unnamedCount: unnamed,
    firstArea: 'Você nunca tinha ficado perto daqui.',
    nthVisit: (n) => `Visita número ${n}.`,
    backAfter: (n) => `Sua primeira visita em ${days(n)}.`,
    cutoff: (time) => `Com base nos registros até ${time}. Pode mudar até o fim do dia.`,
    timeline: '24 horas',
    discoveriesToday: 'Destaques de hoje',
    discoveries: 'Destaques do dia',
    usualTitle: 'Diferente do normal',
    usualDesc: (isWeekend) =>
      `A linha vertical é a mediana dos dias ${isWeekend ? 'de fim de semana' : 'úteis'} com visita nos últimos 90 dias`,
    usualDiff: (diff, isLonger) => `${diff} a ${isLonger ? 'mais' : 'menos'}`,
    usualDetail: (duration, usual) => `Neste dia ${duration}, normalmente ${usual}`,
    compareToday: 'Em comparação com ontem',
    comparePast: 'Em comparação com o dia anterior',
    noPrevToday: 'Não há registro de ontem, por isso só hoje é mostrado.',
    noPrevPast: 'Não há registro do dia anterior, por isso só este dia é mostrado.',
    bothUntil: (time) => `Os dois dias das 0:00 às ${time}`,
    yesterday: 'Ontem',
    dayBefore: 'Dia ant.',
    thisDay: 'Este dia',
  },

  week: {
    types: {
      sparse: 'Registros insuficientes',
      ongoing: 'Semana em andamento',
      away: 'Uma semana fora de casa',
      farWeekend: 'Um fim de semana de longa distância',
      farWeekday: 'Longas distâncias nos dias úteis',
      far: 'Uma semana de longa distância',
      home: 'Uma semana quase toda em casa',
      weekendOut: 'Mais tempo fora no fim de semana',
      weekdayOut: 'Mais tempo fora nos dias úteis',
      even: 'Dias úteis e fim de semana parecidos',
    },
    longestOut: (day, duration) => parts('Dia com mais tempo fora: ', b(day), ', ', b(duration), '.'),
    distanceShare: (distance, pct, day) =>
      parts('Você percorreu ', b(distance), '. O dia com mais distância foi ', `${day}, com `, b(`${pct}%`), ' do total.'),
    stayedIn: (names) => parts('Você não foi a nenhum outro lugar nestes dias: ', b(list.format(names)), '.'),
    habit: { more: 'Mais que o normal', none: 'Não nesta semana', less: 'Menos que o normal', same: 'Como sempre' },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `Com base nos registros até ${until}. Pode mudar até o fim da semana.`,
    dayDetail: (d) => `${d.out} fora, ${trips(d.trips)} (${d.distance}), ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}: ${detail}`,
    unknown: 'Desconhecido',
    none: 'Nenhuma',
    habitDetail: (usual, now) => `Normalmente ${days(usual)} por semana, nesta semana ${days(now)}`,
    thisWeek: 'Esta sem.',
    weeksAgo: (n) => `Há ${n} sem.`,
    habitNote: '“Normalmente” é a média das 4 semanas anteriores.',
    timeline: 'Linha do tempo de 7 dias',
    timelineDesc: 'Toque em um dia para ver o registro',
    split: 'Dias úteis e fim de semana',
    splitDesc: 'Média diária. Tempo fora é o tempo longe de onde você dormiu',
    weekday: 'Dias úteis',
    weekend: 'Fim de sem.',
    difference: 'Dif.',
    splitNote: (weekdays, weekend, until) =>
      `Média de ${count(weekdays, { one: 'dia útil', other: 'dias úteis' })} e ${count(weekend, { one: 'dia de fim de semana', other: 'dias de fim de semana' })}, com base nos registros até ${until}.`,
    splitEmpty: 'Aparece quando há registros de pelo menos 3 dias úteis e do fim de semana.',
    firstOut: 'Primeira saída de cada dia',
    firstOutDesc: (median) =>
      `Horário da primeira saída depois das 4:00${median === null ? '' : `. Mediana dos dias úteis: ${median}`}`,
    habits: 'Hábitos por lugar',
    habitsDesc: (until) =>
      `Dias por semana nos lugares que você visita com frequência${until === null ? '' : `. As semanas anteriores também são contadas até ${until}`}`,
    compare: 'Em comparação com as últimas 4 semanas',
    compareUntil: (until) => `As semanas anteriores também são contadas até ${until}`,
    compareDesc: 'Média semanal das 4 semanas anteriores a esta',
    average: 'Média 4 sem.',
    daysOut: 'Dias com saída',
    prevDistances: (distances) =>
      `Distância nas 4 semanas anteriores (da mais antiga para a mais recente): ${distances.join('; ')}`,
    compareEmpty: 'Aparece quando esta semana e as 4 anteriores têm registro completo.',
  },

  month: {
    types: {
      ongoing: 'Mês em andamento',
      sparse: 'Registros insuficientes',
      moved: 'Um mês de mudança de casa',
      far: 'Um mês de longa distância',
      twoHomes: 'Um mês vivendo em dois lugares',
      manyHomes: 'Um mês vivendo em vários lugares',
      home: 'Um mês quase todo em casa',
      usual: 'Um mês normal',
    },
    typeOften: (place) => `Um mês de visitas frequentes: ${place}`,
    movedHome: (from, to) =>
      parts('O lugar onde você mais dormiu mudou: antes ', b(from), ', depois ', b(to), '.'),
    slept: (first, second) =>
      parts(
        'Onde você dormiu: ',
        b(first.place),
        `, ${nights(first.nights)}`,
        ...(second ? ['; ', b(second.place), `, ${nights(second.nights)}`] : []),
        '.',
      ),
    often: (place, n) =>
      parts('Fora os lugares onde dormiu, o que você mais visitou foi: ', b(place), ', ', b(days(n)), '.'),
    top3: (distance, pct) =>
      parts(`Dos ${distance} que você percorreu, `, b(`${pct}%`), ' foram em apenas 3 dias.'),
    keyDay: {
      farthest: 'Maior distância',
      many: 'Mais lugares visitados',
      fresh: 'Mais lugares novos',
      nextFarthest: 'Segunda maior distância',
    },
    newPlaceCount: (n) => count(n, { one: 'lugar novo', other: 'lugares novos' }),
    streakVisit: (place) => `Dias com visita: ${place}`,
    streakSleep: (place) => `Noites: ${place}`,
    streakOut: 'Dias em que você saiu',
    streakIn: 'Dias em que você não saiu',
    sleptAt: (place) => `dormiu em: ${place}`,
    noSleep: 'sem registro de onde dormiu',
    trips: (n, distance) => `${trips(n)}, ${distance}`,
    noTrips: 'nenhum trajeto',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}: ${sleep}, ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}: sem registro`,
    dayLabel: (day, status) => `Dia ${day}: ${status}`,
    future: 'ainda não chegou',
    nights: (place, n) => `${place}: ${nights(n)}`,
    missing: (n) => `Sem registro: ${days(n)}`,
    cutoff: (monthDay) => `${endSentence(`Com base nos registros até ${monthDay}`)} Pode mudar até o fim do mês.`,
    sleep: 'Onde você dormiu',
    sleepDesc: 'Onde você estava às 4:00. Toque em uma data para ver o registro',
    keyDays: 'Dias marcantes deste mês',
    unnamedCount: unnamed,
    routes: 'Rotas frequentes',
    routesDesc: 'Ida e volta somadas, 3 trajetos ou mais',
    routesEmpty: 'Nenhuma rota foi percorrida 3 vezes ou mais.',
    regulars: 'Com que frequência você foi',
    regularsDesc: 'Lugares visitados em 4 dias ou mais. Cada quadrado é um dia',
    regularsEarly: 'Aparece depois de 10 dias.',
    regularsSparse: 'Não foi calculado porque há muitos dias sem registro.',
    regularsEmpty: 'Nenhum lugar foi visitado em 4 dias ou mais.',
    everyDays: (n) => `A cada ${days(n)}`,
    visitedDays: (dates) => `Dias de visita: ${dates.join(', ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `${days(n)} com visita, maior intervalo: ${days(maxGap)}${prevGap === null ? '' : `, no mês passado a cada ${days(prevGap)}`}`,
    streaks: 'Maiores sequências',
    streaksDesc: 'Contadas somente dentro deste mês',
    inARow: (n) => `${days(n)} seguidos`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'Lugares novos',
    newPlacesEmpty: 'Você não visitou nenhum lugar novo.',
    firstVisit: (day) => `Primeira visita: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}: ${d.count}`).join(', ')}${hasMore ? ' e mais' : ''}`,
    compare: 'Em comparação com o mês passado',
    compareDesc: (prev, cur) =>
      `Média dos dias com registro (mês passado: ${days(prev)}, este mês: ${days(cur)})`,
    lastMonth: 'Mês ant.',
    thisMonth: 'Este mês',
    compareEmpty: 'Aparece quando os dois meses têm pelo menos 10 dias com registro.',
    dailyDistance: 'Distância por dia',
    dailyTrips: 'Trajetos por dia',
    dailyPlaces: 'Lugares por dia',
    outRatio: 'Dias em que você saiu',
  },

  year: {
    title: (year) => `Resumo de ${year}`,
    topMoved: (first, second) =>
      parts(
        'No segundo semestre, o lugar onde você passou mais tempo mudou: antes ',
        b(first),
        ', depois ',
        b(second),
        '.',
      ),
    goneLine: (place, n, lastDay) =>
      parts(
        `${place}: você foi ${count(n, { one: 'vez', other: 'vezes' })}, mas `,
        b(endSentence(`não voltou desde ${lastDay}`)),
      ),
    busiest: (month, distance, ratio) =>
      parts('O mês em que você mais se deslocou foi ', b(`${month}, ${distance}`), `. Isso é ${max1(ratio)} vezes a média dos outros meses.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'Em relação ao ano anterior, o número de trajetos por dia ',
        tripsPct === null ? 'ficou quase igual' : b(changeWord(tripsPct)),
        ' e a distância por dia ',
        distancePct === null ? 'ficou quase igual' : b(changeWord(distancePct)),
        '.',
      ),
    dailyDistance: 'Distância média por dia',
    dailyTrips: 'Média de trajetos por dia',
    placeVisits: (name, labelCount) =>
      `Visitas: ${name}${labelCount > 1 ? ` (${places(labelCount)} somados)` : ''}`,
    noNamed: 'Você não deu nome a nenhum lugar.',
    unnamedNote: (n) =>
      `Os lugares sem nome (${visits(n)}) ficam fora da classificação porque misturam lugares diferentes.`,
    rising: 'Novos favoritos',
    risingDesc: 'Lugares muito mais visitados no segundo semestre',
    risingEmpty: 'Nenhum lugar teve aumento significativo.',
    risingNotReady: 'Aparece quando cada semestre tem pelo menos 30 dias com registro.',
    gone: 'Lugares que você deixou de visitar',
    goneDescNow: 'Antes frequentes, mas sem visitas há mais de 90 dias',
    goneDescPast: 'Antes frequentes, mas sem visitas nos últimos 90 dias do ano',
    goneEmpty: 'Não há lugares que você deixou de visitar.',
    goneDetail: (lastDay, year, n) =>
      `Última visita: ${lastDay}, ${visits(n)} ${year === null ? 'neste ano' : `em ${year}`}`,
    monthly: 'Distância por mês',
    monthlyDesc: 'Distância em linha reta entre os lugares onde você ficou, em km',
    sparse: (year, months) =>
      `Em ${year}, alguns meses foram registrados só em parte (${months.map((m) => `${m.month}: ${days(m.days)}`).join(', ')}), por isso a distância real é maior.`,
    compareNow: 'Em comparação com o ano passado',
    comparePast: (year) => `Em comparação com ${year}`,
    compareDesc: (from, to) => `${from} – ${to} nos dois anos`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `As médias diárias são divididas pelo número de dias com registro (${prevYear}: ${days(prevDays)}, ${year}: ${days(curDays)}). As visitas a lugares sem nome não entram nas contagens por lugar.`,
    compareEmpty: 'Aparece quando os dois anos têm pelo menos 30 dias com registro.',
    showTable: 'Ver como tabela',
    monthHead: 'Mês',
  },
};
