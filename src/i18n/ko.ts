import { formatters } from './formatters';
import { josa } from './josa';
import { b, parts } from './richText';

const { int, fixed1, max1 } = formatters('ko');

const changeWord = (pct: number) => `${Math.abs(pct)}% ${pct > 0 ? '늘었' : '줄었'}`;

// 문구의 기준. 다른 언어 파일은 이 모양(Messages)을 따르므로 빠진 문구가 있으면 빌드가 실패한다.
// 문장은 조각을 이어 붙이지 않고 여기서 통째로 만든다. 언어마다 어순과 단수·복수가 다르기 때문이다
export const ko = {
  appName: '위치트래커',
  unnamedPlace: '이름 없는 장소',

  common: {
    close: '닫기',
    cancel: '취소',
    later: '나중에',
    next: '다음',
    prev: '이전',
    today: '오늘',
    prevMonth: '이전 달',
    nextMonth: '다음 달',
    noStaysOnDate: '이 날짜의 체류 기록이 없습니다',
    noStaysInPeriod: '이 기간의 체류 기록이 없습니다',
    noStaysYet: '한 곳에 10분 이상 머물고 이동하면 통계가 시작돼요',
    newGuide: '새 안내 있음',
  },

  // iso는 'YYYY-MM-DD', weekday는 짧은 요일, monthDay는 '7월 5일' 모양
  date: {
    duration: (h: number, m: number) => (h > 0 ? (m > 0 ? `${h}시간 ${m}분` : `${h}시간`) : `${m}분`),
    hours: (h: number) => `${int(h)}시간`,
    clockHour: (h: number) => `${h}시`,
    daysAgo: (n: number) => `${n}일 전`,
    yesterday: '어제',
    withWeekday: (iso: string, weekday: string, _monthDay: string) => `${iso} (${weekday}요일)`,
    periodDay: (iso: string, weekday: string, _monthDay: string) => `${iso} (${weekday})`,
    periodWeek: (fromIso: string, toIso: string, _from: string, _to: string) =>
      fromIso.slice(0, 4) === toIso.slice(0, 4)
        ? `${fromIso} ~ ${toIso.slice(5)}`
        : `${fromIso} ~ ${toIso}`,
    month: (iso: string, _monthName: string) => iso.slice(0, 7),
    year: (y: number) => `${y}년`,
    onYesterday: (time: string) => `${time}(어제)`,
    onNextDay: (time: string) => `${time}(다음날)`,
    onDay: (time: string, month: number, day: number) => `${time}(${month}/${day})`,
    monthDayWeekday: (monthDay: string, weekday: string) => `${monthDay} (${weekday})`,
  },

  home: {
    todayMark: '(오늘)',
    prevDay: '전날',
    nextDay: '다음날',
    collecting: '● 수집 중',
    notCollecting: '○ 수집 꺼짐',
    importing: '가져오는 중…',
    confirmDelete: '이 체류 기록을 삭제할까요?',
    myLocation: '내 위치',
  },

  nav: {
    label: '주요 화면',
    home: '홈',
    stats: '통계',
    search: '검색',
    settings: '설정',
    unseenStats: '안 본 통계 있음',
    importGuide: '가져오기 안내 있음',
  },

  settings: {
    title: '설정',
    import: '가져오기',
    export: '내보내기',
    storage: '저장 용량',
    theme: '테마',
    themeHint: '밝은 화면과 어두운 화면 고르기',
    report: '버그 신고',
    about: '앱 정보',
    aboutHint: '앱 소개와 버전 확인',
  },

  theme: {
    title: '테마',
    system: '시스템 설정',
    systemDesc: '폰의 다크 모드 설정을 따라가요',
    light: '라이트 모드',
    lightDesc: '항상 밝은 화면으로 보여요',
    dark: '다크 모드',
    darkDesc: '항상 어두운 화면으로 보여요',
  },

  language: {
    system: '시스템 설정',
    systemDesc: '폰의 언어를 따라가요. 지원하지 않는 언어면 영어로 보여요',
  },

  stay: {
    ongoing: '진행 중',
    lasting: (duration: string) => `${duration}째`,
    here: '지금 여기',
    hereNamed: (label: string) => `${label}(현재 위치)`,
    canName: '이름을 붙일 수 있음',
    tapToName: '눌러서 이름 붙이기',
    edit: '수정',
    delete: '삭제',
  },

  label: {
    title: '장소 이름',
    placeholder: '예: 집, 회사',
    renameAll: (count: number) => `방문 ${count}건이 함께 바뀌어요`,
    renameNearby: (count: number, radius: number) => `반경 ${radius}m 안 방문 ${count}건이 함께 바뀌어요`,
    removeOne: '이 방문의 이름만 지워져요',
    removeButton: '이름 지우기',
    merge: (name: string, count: number) =>
      parts(
        b(`'${name}'`),
        `${josa(name, '은는')} 이미 다른 기록 ${count}개가 쓰는 이름이에요. 저장하면 같은 장소로 합쳐져요.`,
      ),
    mergeButton: '합치기',
    merging: '합치는 중…',
    save: '저장',
    saving: '저장 중…',
    suggest: '주변 장소 추천',
    suggesting: '주변 장소 찾는 중…',
    noSuggestions: '주변에서 찾은 장소가 없어요',
    suggestError: {
      quota: '오늘 추천 한도를 다 썼어요. 내일 다시 시도해 주세요.',
      auth: '추천 기능 설정에 문제가 있어요.',
      network: '네트워크 오류로 추천을 가져오지 못했어요.',
      unknown: '추천을 가져오지 못했어요. 이름을 직접 입력해 주세요.',
    },
  },

  placeCalendar: {
    none: '이달 방문 없음',
    summary: (days: number, streak: number) => `이달 ${days}일 방문 · 최고 ${streak}일 연속`,
  },

  collector: {
    title: '수집 상태',
    status: '상태',
    on: '켜짐 · 1분 간격',
    off: '꺼짐',
    permission: '위치 권한',
    always: '항상 허용',
    whenInUse: '앱 사용 중만 허용',
    denied: '거부됨',
    unknown: '미확인',
    total: '누적 위치',
    points: (n: number) => `${int(n)}개`,
    batteryWarning: '배터리 절약 때문에 기록이 끊길 수 있어요.',
    batteryFix: '끊기지 않게 설정',
    start: '수집 시작',
    stop: '수집 중지',
    stopWarning: '중지하면 다시 켤 때까지 이동이 기록되지 않아요.',
    keep: '계속 수집',
    confirmStop: '정말 중지',
    webOnly: '백그라운드 수집은 기기(Android)에서만 동작합니다. 웹은 UI 확인용.',
  },

  // 구글 플레이 심사 대상 문구(docs/04). '위치 데이터', '앱이 닫혀 있거나 사용 중이 아닐 때',
  // 사용하는 기능 목록은 어느 언어에서도 빼지 않는다
  permission: {
    title: '앱을 쓰지 않을 때도 위치를 기록할까요?',
    intro: parts(
      '위치트래커는 ',
      b('앱이 닫혀 있거나 사용 중이 아닐 때도 위치 데이터를 수집'),
      '해 아래 기능에 사용해요.',
    ),
    uses: [
      '하루 이동 경로를 지도에 표시',
      '머문 곳과 시간을 타임라인에 자동 기록',
      '장소별 머문 시간 통계',
      '홈 화면 위젯에 지금 장소와 이전 장소 표시',
    ],
    storage:
      '약 1분마다 위치와 시각을 이 폰에 저장하고, 개발자에게 보내지 않아요. 홈 위쪽의 수집 상태에서 언제든 끌 수 있어요.',
    thirdParty:
      '지도를 볼 때는 보고 있는 지역이 OpenStreetMap에, 주변 장소 추천을 누르면 그 장소의 좌표가 카카오에 전달돼요.',
    next: parts('동의하면 위치 권한을 물어요. 앱을 닫아도 기록하려면 ', b('‘항상 허용’'), '을 골라 주세요.'),
    decline: '동의 안 함',
    accept: '동의하고 계속',
    whenInUseNotice: '‘앱 사용 중에만 허용’ 상태예요. 앱이 꺼지면 기록이 끊깁니다.',
    deniedNotice: '위치 권한이 꺼져 있어 기록할 수 없어요.',
    requestAgain: '권한 다시 요청',
    manual: '창이 안 뜨면 설정 > 앱 > 위치트래커 > 권한 > 위치에서 ‘항상 허용’으로 바꿔주세요.',
  },

  battery: {
    title: '기록이 끊기지 않게 해 주세요',
    body: parts(
      '안드로이드는 배터리를 아끼려고 쓰지 않는 앱을 멈출 수 있어요. 그러면 앱을 다시 열 때까지 이동이 기록되지 않을 수 있어요. 다음 창에서 ',
      b('‘허용’ 또는 ‘확인’'),
      '을 누르면 멈춘 기록을 자동으로 다시 시작할 수 있어요.',
    ),
    note: '수집은 이미 켜졌어요. 나중에 하려면 홈 위쪽의 ‘수집 중’을 눌러 설정할 수 있어요.',
    continue: '계속',
  },

  about: {
    intro: parts(
      b('위치트래커'),
      '는 내가 하루 중 ',
      b('어디에 가장 오래 머무는지 기록', 'blue'),
      '하고 ',
      b('통계', 'blue'),
      '로 보여주는 앱이에요.',
    ),
    privacy: parts(
      '모든 기록은 서버 없이 ',
      b('내 폰 안에만 저장', 'green'),
      '돼요. 다만 아래 기능을 쓸 때는 필요한 내용을 밖으로 보내요.',
    ),
    sends: [
      '지도를 볼 때: 보고 있는 지역을 OpenStreetMap에',
      '주변 장소 추천을 누를 때: 그 장소의 좌표를 카카오에',
      '버그 신고를 보낼 때: 신고 내용을 GitHub에 (누구나 볼 수 있어요)',
    ],
    timeline: parts(b('구글 지도의 타임라인', 'blue'), ' 기록을 가져와서 이어볼 수도 있어요.'),
    version: (v: string) => `버전 ${v}`,
    privacyPolicy: '개인정보처리방침',
    privacyFile: '03_개인정보처리방침.md', // docs 폴더의 문서 이름. 번역한 문서가 없는 언어는 영어 문서를 적는다
    licenses: '외부 라이브러리 라이선스',
  },

  licenses: {
    intro:
      '위치트래커에 들어 있는 외부 라이브러리예요. 이름을 누르면 라이선스 내용을 볼 수 있어요. 위치트래커 자체의 코드에는 이 라이선스가 아니라 PolyForm Noncommercial 1.0.0이 적용돼요.',
    failed: '목록을 불러오지 못했어요.',
    loading: '불러오는 중…',
  },

  update: {
    title: '새 버전이 나왔어요',
    keepsData: '업데이트해도 위치 기록은 그대로 남아요.',
    latest: '최신 버전을 쓰고 있어요.',
    downloading: (v: string) => `v${v} 버전을 내려받고 있어요.`,
    ready: (v: string) => `v${v} 버전을 다 받았어요. 설치 화면이 안 보이면 [설치]를 눌러주세요.`,
    checking: '확인 중…',
    install: '설치',
    update: '업데이트',
    checkFailed: '새 버전을 확인하지 못했어요. 인터넷 연결을 확인하고 다시 눌러주세요.',
    downloadFailed: '내려받지 못했어요. 다시 눌러주세요.',
    installFailed: '설치 화면을 열지 못했어요. 다시 눌러주세요.',
  },

  import: {
    title: '구글 타임라인 가져오기',
    stepAlt: (step: number) => `가져오기 ${step}단계`,
    // public/guide의 화면 사진. 이 언어로 찍은 사진이 없으면 영어 사진을 적는다
    images: ['tl01.webp', 'tl02.webp', 'tl03.webp', 'tl04.webp', 'tl05.webp'],
    // 화면 사진과 순서가 같다
    captions: [
      '안드로이드 설정에서 "위치 서비스"를 검색해요',
      '검색 결과에서 "위치 서비스"를 눌러요',
      '"타임라인"을 눌러요',
      '구글 계정을 고른 뒤 "타임라인 데이터 내보내기"로 타임라인.json을 저장해요',
      '아래 버튼을 눌러 방금 저장한 타임라인.json을 선택하면 끝!',
    ],
    screenshotNote: null as string | null, // 화면 사진이 이 언어가 아닐 때의 안내
    pickFile: '파일 선택',
    done: (points: number, stays: number) =>
      `가져오기 완료: 위치 ${int(points)}건 · 체류 ${int(stays)}건 추가`,
    empty:
      '이 파일에는 위치 기록이 없어요. 구글 지도의 내 타임라인에 기록이 있는지 확인한 뒤 다시 내보내 주세요.',
    failed: '가져오기 실패 — 파일 형식을 확인해주세요',
  },

  backup: {
    title: '데이터 백업',
    intro: '위치와 체류 기록 전체를 파일 하나로 내보내요.',
    kept: '보관 중인 기록',
    counts: (points: number, stays: number) => `위치 ${int(points)}건 · 체류 ${int(stays)}건`,
    last: '마지막 내보내기',
    never: '없음',
    exporting: '내보내는 중…',
    export: 'JSON으로 내보내기',
    note: '드라이브나 메신저로 보내 보관하세요. ‘가져오기’로 언제든 복원할 수 있어요.',
    failed: '내보내기 실패 — 저장 공간을 확인해주세요',
  },

  storage: {
    title: '저장 용량',
    used: (size: string) => `현재 사용량 ${size}`,
    checking: '확인 중…',
    unlimited: '제한 없음',
    unlimitedDesc: '용량 때문에 기록을 지우지 않아요',
    limitDesc: (size: string) => `${size}를 넘으면 오래된 위치부터 지워요`,
    confirm: (used: string, limit: string) =>
      `지금 ${used}를 쓰고 있어요. ${limit}로 제한하면 오래된 위치가 지워지고 되돌릴 수 없어요. 계속할까요?`,
    note: '앱을 열 때 하루 한 번 확인해요. 위치를 지운 날은 지도에 이동 경로가 나오지 않지만, 머문 장소와 통계는 남아요.',
  },

  report: {
    titles: { 1: '어떤 문제인가요?', 2: '자세히 알려주세요', 3: '이대로 제출할까요?' },
    categories: {
      record: { label: '기록이 안 되거나 틀려요', desc: '머문 곳이나 이동이 실제와 달라요' },
      button: { label: '버튼을 눌러도 안 돼요', desc: '가져오기, 내보내기, 저장 등' },
      screen: { label: '화면이 이상해요', desc: '글자가 잘리거나 겹쳐 보여요' },
      other: { label: '그 밖의 문제', desc: '다음 단계에서 직접 적어요' },
    },
    fail: {
      network: '인터넷 연결을 확인하고 다시 제출해 주세요. 적은 내용은 그대로 있어요.',
      busy: '지금은 신고가 많아요. 1분 뒤에 다시 제출해 주세요. 적은 내용은 그대로 있어요.',
      server: '서버에 문제가 있어요. 잠시 뒤에 다시 제출해 주세요. 적은 내용은 그대로 있어요.',
    },
    done: '신고를 제출했어요',
    thanks: '알려주셔서 고마워요. 확인하고 고칠게요.',
    imagesFailed: '올리지 못한 이미지가 있어요',
    textDelivered: '적은 내용은 잘 전달됐어요.',
    prompt: '무엇을 눌렀고, 어떻게 됐는지 적어 주세요.',
    detail: '자세한 내용',
    publicWarning:
      '신고 내용과 이미지는 누구나 볼 수 있어요. 집 주소나 이름은 적지 마세요. 적지 않고 넘어가도 돼요.',
    publicNote: '아래 내용이 GitHub에 공개돼요. 로그인은 필요 없어요.',
    rowProblem: '문제',
    rowMessage: '내용',
    rowImages: '이미지',
    rowVersion: '앱 버전',
    rowDevice: '폰',
    rowErrors: '오류 기록',
    noMessage: '(적지 않음)',
    noErrors: '(없음)',
    notIncluded: '좌표, 장소 이름, 방문 시각은 자동으로 넣지 않아요.',
    failTitle: '제출하지 못했어요',
    submit: '제출하기',
    submitting: '제출하는 중…',
    retry: '다시 제출하기',
    android: '안드로이드',
    unknownDevice: '알 수 없음',
    repeated: (n: number) => `(${n}번)`,
    images: '이미지 (선택)',
    imageAlt: (i: number) => `첨부 이미지 ${i}`,
    imageRemove: (i: number) => `이미지 ${i} 빼기`,
    imageAdd: '이미지 추가',
    imageFile: '이미지 파일',
    add: '추가',
    adding: '넣는 중…',
    imageRejected: '추가하지 못한 이미지가 있어요. PNG, JPG, WebP만 넣을 수 있어요.',
    imageLimit: (max: number) => `이미지는 ${max}장까지 넣을 수 있어요.`,
  },

  // 화면을 그리다가 오류가 났을 때 보이는 화면
  crash: {
    title: '화면을 표시하지 못했어요',
    desc: '버튼만 누르면 오류 내용이 전달돼요. 따로 적을 것은 없어요.',
    publicNote: '보낸 내용은 누구나 볼 수 있게 공개돼요. 위치와 장소 이름은 자동으로 넣지 않아요.',
    send: '오류 보내기',
    sending: '보내는 중…',
    resend: '다시 보내기',
    restart: '다시 시작',
    viewContents: '보낼 내용 보기',
    contents: '보낼 내용',
    sent: '오류를 보냈어요',
    alreadySent: '이미 보낸 오류예요. 확인하고 고칠게요.',
    failTitle: '오류를 보내지 못했어요',
    fail: {
      network: '인터넷 연결을 확인하고 다시 보내 주세요.',
      busy: '지금은 신고가 많아요. 1분 뒤에 다시 보내 주세요.',
      server: '서버에 문제가 있어요. 잠시 뒤에 다시 보내 주세요.',
    },
  },

  search: {
    title: '장소 검색',
    placeholder: '장소 이름으로 검색',
    recent: '최근 검색',
    removeRecent: (label: string) => `${label} 검색 기록 삭제`,
    mostVisited: '최다 방문',
    noMatch: '일치하는 장소가 없습니다',
    labelMark: '라벨',
    summary: (visits: number, total: string) => `방문 ${int(visits)}회 · 총 ${total}`,
    lastVisit: (when: string) => `마지막 방문 ${when}`,
    recentVisits: '최근 방문',
    recentVisitsDesc: '날짜를 누르면 그 날 타임라인으로 이동해요',
  },

  stats: {
    title: '통계',
    units: { day: '일', week: '주', month: '월', year: '연' },
    unseen: (unit: string) => `${unit} (아직 안 본 통계)`,
    unseenNote: (units: string[]) => `${units.join('·')} 통계도 볼 수 있어요.`,
    prevPeriod: '이전 기간',
    nextPeriod: '다음 기간',
    visits: (n: number) => `${int(n)}회`,
    placeCount: (n: number) => `${int(n)}곳`,
    dayCount: (n: number) => `${max1(n)}일`,
    km: (m: number) => `${fixed1(m / 1000)}km`,
    kmInt: (m: number) => `${int(Math.round(m / 1000))}km`,
    // 비교 표의 칸. 이미 표기한 숫자에 단위만 붙인다
    cell: {
      km: (v: string) => `${v}km`,
      times: (v: string) => `${v}회`,
      places: (v: string) => `${v}곳`,
      days: (v: string) => `${v}일`,
      daysPerWeek: (v: string) => `주 ${v}일`,
      percentPoint: (v: string) => `${v}%p`,
    },
    same: '같음',
    change: '변화',
    distance: '이동 거리',
    moveTime: '이동 시간',
    trips: '이동 횟수',
    placesVisited: '들른 곳',
    outTime: '외출 시간',
    moving: '이동',
    noRecord: '기록 없음',
    unnamedAndOther: '이름 없는 장소·기타',
    partlyRecorded: (elapsed: number, recorded: number) =>
      `${elapsed}일 중 ${recorded}일만 기록되어 있습니다.`,
    placesTitle: '머문 곳',
    byDuration: '오래 머문 순서',
    byVisits: '많이 간 순서',
    tapHint: '눌러서 방문한 날과 시간대 보기',
  },

  day: {
    types: {
      sparse: '기록이 부족한 날',
      far: '멀리 이동한 날',
      many: '여러 곳을 들른 날',
      fresh: '새로운 곳에 간 날',
      still: '한곳에 오래 머문 날',
      ongoing: '아직 진행 중인 하루',
      unusual: '평소와 다르게 보낸 날',
      usual: '평소와 비슷한 날',
    },
    longest: (place: string, duration: string) =>
      parts('이름 붙인 곳 중 ', b(place), '에 가장 오래, ', b(duration), ' 머물렀습니다.'),
    noNamed: parts('이름을 붙인 장소에는 머물지 않았습니다.'),
    moved: (trips: number, distance: string) =>
      parts(b(`${trips}번`), ' 이동했고, 이동 거리는 ', b(distance), '입니다.'),
    notMoved: parts('다른 곳으로 이동하지 않았습니다.'),
    kinds: { first: '처음', record: '기록', count: '횟수', comeback: '오랜만' },
    recordTitle: (name: string, value: string) => `${name} ${value}`,
    mostEver: '기록을 시작한 뒤 가장 많습니다.',
    mostThisYear: '올해 들어 가장 많습니다.',
    mostInYear: (year: string) => `${year}년 들어 가장 많습니다.`,
    mostSince: (monthDay: string, year: string | null) =>
      `${year ? `${year}년 ` : ''}${monthDay} 이후 가장 많습니다.`,
    firstVisit: '처음 방문한 곳입니다.',
    unnamedCount: (n: number) => `이름 없는 장소 ${n}곳`,
    firstArea: '근처에도 머문 기록이 없던 곳입니다.',
    nthVisit: (n: number) => `${n}번째 방문입니다.`,
    backAfter: (days: number) => `${days}일 만에 다시 갔습니다.`,
    cutoff: (time: string) => `${time}까지의 기록입니다. 하루가 끝나면 달라질 수 있습니다.`,
    timeline: '하루 24시간',
    discoveriesToday: '오늘의 발견',
    discoveries: '이날의 발견',
    usualTitle: '평소와 다르게 머문 곳',
    usualDesc: (isWeekend: boolean) => `세로선은 최근 90일 중 간 ${isWeekend ? '주말' : '평일'}의 중앙값`,
    usualDiff: (diff: string, isLonger: boolean) => `${diff} ${isLonger ? '더 오래' : '더 짧게'}`,
    usualDetail: (duration: string, usual: string) => `이날 ${duration}, 평소 ${usual}`,
    compareToday: '어제와 비교',
    comparePast: '전날과 비교',
    noPrevToday: '어제 기록이 없어 오늘 값만 보여줍니다.',
    noPrevPast: '전날 기록이 없어 이날 값만 보여줍니다.',
    bothUntil: (time: string) => `두 날 모두 0시~${time}`,
    yesterday: '어제',
    dayBefore: '전날',
    thisDay: '이날',
  },

  // until은 week.until이 만든 '수요일 14:00까지'
  week: {
    types: {
      sparse: '기록이 부족한 주',
      ongoing: '아직 진행 중인 한 주',
      away: '집이 아닌 곳에서 지낸 주',
      farWeekend: '주말에 멀리 이동한 주',
      farWeekday: '평일에 멀리 이동한 주',
      far: '멀리 이동한 주',
      home: '외출이 적은 주',
      weekendOut: '주말 외출이 길었던 주',
      weekdayOut: '평일 외출이 길었던 주',
      even: '평일과 주말이 비슷한 주',
    },
    longestOut: (day: string, duration: string) =>
      parts(b(day), '에 ', b(duration), '으로 가장 오래 외출했습니다.'),
    distanceShare: (distance: string, pct: number, day: string) =>
      parts('이동 거리는 ', b(distance), '이고, 그중 ', b(`${pct}%`), `를 ${day}에 이동했습니다.`),
    stayedIn: (days: string[]) => parts(b(days.join(', ')), '에는 다른 곳으로 이동하지 않았습니다.'),
    habit: {
      more: '평소보다 자주 감',
      none: '이번 주는 안 감',
      less: '평소보다 덜 감',
      same: '평소만큼 감',
    },
    until: (weekday: string, time: string) => `${weekday}요일 ${time}까지`,
    cutoff: (until: string) => `${until}의 기록입니다. 한 주가 끝나면 달라질 수 있습니다.`,
    dayDetail: (d: { out: string; trips: number; distance: string; places: number }) =>
      `외출 ${d.out}, 이동 ${d.trips}번 ${d.distance}, 들른 곳 ${d.places}곳`,
    dayDetailLine: (day: string, detail: string) => `${day}: ${detail}`,
    unknown: '모름',
    none: '없음',
    habitDetail: (usual: number, now: number) => `평소 주 ${max1(usual)}일, 이번 주 ${now}일`,
    thisWeek: '이번 주',
    weeksAgo: (n: number) => `${n}주 전`,
    habitNote: '평소는 직전 4주의 평균입니다.',
    timeline: '7일 시간표',
    timelineDesc: '요일을 누르면 그날의 기록 표시',
    split: '평일과 주말',
    splitDesc: '하루 평균, 외출 시간은 잔 곳을 떠나 있던 시간',
    weekday: '평일',
    weekend: '주말',
    difference: '차이',
    splitNote: (weekdays: number, weekend: number, until: string) =>
      `평일 ${weekdays}일, 주말 ${weekend}일의 평균이며 ${until}의 기록입니다.`,
    splitEmpty: '평일 3일 이상과 주말 기록이 있으면 보여줍니다.',
    firstOut: '요일별 첫 외출',
    firstOutDesc: (median: string | null) =>
      `새벽 4시 이후 처음 이동을 시작한 시각${median === null ? '' : `, 평일 중앙값 ${median}`}`,
    habits: '장소별 습관',
    habitsDesc: (until: string | null) =>
      `자주 가는 곳에 한 주 동안 간 날 수${until === null ? '' : `, 지난 주들도 ${until}만 계산`}`,
    compare: '최근 4주 평균과 비교',
    compareUntil: (until: string) => `지난 주들도 ${until}만 계산`,
    compareDesc: '이번 주 바로 앞 4주의 한 주 평균',
    average: '4주 평균',
    daysOut: '외출한 날',
    prevDistances: (distances: string[]) => `앞선 4주의 이동 거리(오래된 순): ${distances.join(', ')}`,
    compareEmpty: '이번 주와 앞선 4주의 기록이 모두 있으면 보여줍니다.',
  },

  month: {
    types: {
      ongoing: '아직 진행 중인 달',
      sparse: '기록이 부족한 달',
      moved: '지내는 곳이 바뀐 달',
      far: '멀리 이동한 달',
      twoHomes: '두 곳에서 지낸 달',
      manyHomes: '여러 곳에서 지낸 달',
      home: '외출이 적은 달',
      usual: '평소와 비슷한 달',
    },
    typeOften: (place: string) => `${place}에 자주 간 달`,
    movedHome: (from: string, to: string) =>
      parts('가장 많이 잔 곳이 ', b(`${from}에서 ${to}${josa(to, '으로')}`), ' 바뀌었습니다.'),
    slept: (first: { place: string; nights: number }, second: { place: string; nights: number } | null) =>
      parts(
        b(first.place),
        `에서 ${first.nights}일`,
        ...(second ? [', ', b(second.place), `에서 ${second.nights}일`] : []),
        ' 잤습니다.',
      ),
    often: (place: string, days: number) =>
      parts('지낸 곳을 빼면 ', b(place), '에 가장 자주, ', b(`${days}일`), ' 갔습니다.'),
    top3: (distance: string, pct: number) =>
      parts(`이동 거리 ${distance} 중 `, b(`${pct}%`), '를 3일 동안 이동했습니다.'),
    keyDay: {
      farthest: '가장 멀리 이동한 날',
      many: '여러 곳에 들른 날',
      fresh: '새로운 곳에 많이 간 날',
      nextFarthest: '그다음 멀리 이동한 날',
    },
    newPlaceCount: (n: number) => `새로운 곳 ${n}곳`,
    streakVisit: (place: string) => `${place}에 간 날`,
    streakSleep: (place: string) => `${place}에서 잔 날`,
    streakOut: '외출한 날',
    streakIn: '외출하지 않은 날',
    sleptAt: (place: string) => `${place}에서 잠`,
    noSleep: '잔 곳 기록 없음',
    trips: (n: number, distance: string) => `${n}번 이동, ${distance}`,
    noTrips: '이동 없음',
    dayDetail: (monthDay: string, sleep: string, trips: string) => `${monthDay}: ${sleep}, ${trips}`,
    dayNoRecord: (monthDay: string) => `${monthDay}: 기록 없음`,
    dayLabel: (day: number, status: string) => `${day}일 ${status}`,
    future: '아직 오지 않은 날',
    nights: (place: string, nights: number) => `${place} ${nights}일`,
    missing: (days: number) => `기록 없음 ${days}일`,
    cutoff: (monthDay: string) => `${monthDay}까지의 기록입니다. 달이 끝나면 달라질 수 있습니다.`,
    sleep: '잔 곳',
    sleepDesc: '새벽 4시에 머문 곳, 날짜를 누르면 그날의 기록 표시',
    keyDays: '이 달의 주요 날',
    unnamedCount: (n: number) => `이름 없는 장소 ${n}곳`,
    routes: '자주 오간 길',
    routesDesc: '두 방향을 합친 횟수, 3회 이상',
    routesEmpty: '3회 이상 오간 길이 없습니다.',
    regulars: '얼마나 자주 갔나',
    regularsDesc: '4일 이상 간 곳, 칸 하나가 하루',
    regularsEarly: '10일이 지나면 보여줍니다.',
    regularsSparse: '기록이 빠진 날이 많아 계산하지 않았습니다.',
    regularsEmpty: '4일 이상 간 곳이 없습니다.',
    everyDays: (days: number) => `평균 ${max1(days)}일에 한 번`,
    visitedDays: (days: number[]) => `간 날 ${days.join(', ')}일`,
    regularDetail: (days: number, maxGap: number, prevGap: number | null) =>
      `${days}일 방문, 가장 길게 쉰 간격 ${maxGap}일${prevGap === null ? '' : `, 지난달 평균 ${max1(prevGap)}일`}`,
    streaks: '가장 길게 이어진 기록',
    streaksDesc: '이 달 안에서만 셈',
    inARow: (days: number) => `${days}일 연속`,
    streakRange: (from: string, _to: string, toDay: number) => `${from}~${toDay}일`,
    newPlaces: '새로 간 곳',
    newPlacesEmpty: '새로 간 곳이 없습니다.',
    firstVisit: (day: string) => `${day}에 처음 방문`,
    unnamedByDay: (days: { day: number; monthDay: string; count: number }[], hasMore: boolean) =>
      `${days.map((d) => `${d.day}일 ${d.count}곳`).join(', ')}${hasMore ? ' 등' : ''}`,
    compare: '지난달과 비교',
    compareDesc: (prev: number, cur: number) =>
      `기록이 있는 날의 평균 (지난달 ${prev}일, 이 달 ${cur}일)`,
    lastMonth: '지난달',
    thisMonth: '이 달',
    compareEmpty: '두 달 모두 기록이 10일 이상 있으면 보여줍니다.',
    dailyDistance: '하루 이동 거리',
    dailyTrips: '하루 이동 횟수',
    dailyPlaces: '하루 들른 곳',
    outRatio: '외출한 날 비율',
  },

  // year는 date.year가 만든 '2026년'
  year: {
    title: (year: string) => `${year} 요약`,
    topMoved: (first: string, second: string) =>
      parts(
        '하반기에 가장 오래 머문 곳이 ',
        b(`${first}에서 ${second}${josa(second, '으로')}`),
        ' 바뀌었습니다.',
      ),
    goneLine: (place: string, visits: number, lastDay: string) =>
      parts(`${place}${josa(place, '은는')} ${visits}번 갔지만 `, b(`${lastDay} 이후로는 가지 않았습니다.`)),
    busiest: (month: string, distance: string, ratio: number) =>
      parts('가장 많이 이동한 달은 ', b(`${month}, ${distance}`), `입니다. 나머지 달 평균의 ${max1(ratio)}배입니다.`),
    // 변화율(%). 크게 다르지 않으면 null
    changed: (trips: number | null, distance: number | null) =>
      parts(
        '전년보다 하루 이동 횟수는 ',
        trips === null ? '비슷하고' : b(`${changeWord(trips)}고`),
        ', 하루 이동 거리는 ',
        distance === null ? '비슷합니다.' : b(`${changeWord(distance)}습니다.`),
      ),
    dailyDistance: '하루 평균 이동 거리',
    dailyTrips: '하루 평균 이동 횟수',
    placeVisits: (name: string, labelCount: number) =>
      `${name} 방문${labelCount > 1 ? ` (${labelCount}곳 합계)` : ''}`,
    noNamed: '이름을 붙인 장소가 없습니다.',
    unnamedNote: (visits: number) =>
      `이름 없는 장소 ${int(visits)}회는 여러 장소가 섞여 있어 순위에서 뺐습니다.`,
    rising: '새로 자주 가는 곳',
    risingDesc: '상반기보다 하반기에 크게 늘어난 곳',
    risingEmpty: '크게 늘어난 곳이 없습니다.',
    risingNotReady: '상반기와 하반기 기록이 각각 30일 이상 있으면 보여줍니다.',
    gone: '발길이 끊긴 곳',
    goneDescNow: '자주 갔지만 90일 넘게 안 간 곳',
    goneDescPast: '자주 갔지만 연말까지 90일 넘게 안 간 곳',
    goneEmpty: '발길이 끊긴 곳이 없습니다.',
    goneDetail: (lastDay: string, year: string | null, visits: number) =>
      `마지막 방문 ${lastDay}, ${year ?? '올해'} ${visits}회`,
    monthly: '월별 이동 거리',
    monthlyDesc: '체류한 장소 사이의 직선거리, km',
    sparse: (year: string, months: { month: string; days: number }[]) =>
      `${year} ${months.map((m) => `${m.month}은 ${m.days}일`).join(', ')}만 기록되어 실제보다 적습니다.`,
    compareNow: '작년과 비교',
    comparePast: (year: string) => `${year}과 비교`,
    compareDesc: (from: string, to: string) => `두 해 모두 ${from}~${to}`,
    compareNote: (prevYear: string, prevDays: number, year: string, days: number) =>
      `하루 평균은 기록이 있는 날(${prevYear} ${prevDays}일, ${year} ${days}일)로 나눴습니다. 이름을 붙이지 않은 방문은 장소별 횟수에 들어가지 않습니다.`,
    compareEmpty: '두 해 모두 기록이 30일 이상 있으면 보여줍니다.',
    showTable: '표로 보기',
    monthHead: '월',
  },
};

export type Messages = typeof ko;
