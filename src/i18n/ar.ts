import { formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, max1, count } = formatters('ar');

// 오른쪽에서 왼쪽으로 쓰는 문장에 영어나 숫자를 넣으면 괄호와 부호의 자리가 바뀐다. 그 부분만 따로 배치하게 한다
const ltr = (text: string) => `\u2066${text}\u2069`; // 늘 왼쪽부터 쓰는 것: 버전, 용량
const name = (text: string) => `\u2068${text}\u2069`; // 사용자가 붙인 이름. 방향은 첫 글자를 따른다

// 1과 2는 숫자 없이 단어만 쓴다. few는 3~10, many는 11~99, other는 100과 1.5 같은 소수에 쓴다
const counted = (n: number, one: string, two: string, few: string, many: string, other: string) =>
  n === 1 ? one : n === 2 ? two : count(n, { few, many, other });

const days = (n: number) => counted(n, 'يوم واحد', 'يومان', 'أيام', 'يومًا', 'يوم');
const inDays = (n: number) => counted(n, 'يوم واحد', 'يومين', 'أيام', 'يومًا', 'يوم'); // 전치사나 동사 뒤에 쓰는 모양
const nights = (n: number) => counted(n, 'ليلة واحدة', 'ليلتان', 'ليالٍ', 'ليلة', 'ليلة');
const visits = (n: number) => counted(n, 'زيارة واحدة', 'زيارتان', 'زيارات', 'زيارة', 'زيارة');
const trips = (n: number) => counted(n, 'رحلة واحدة', 'رحلتان', 'رحلات', 'رحلة', 'رحلة');
const places = (n: number) => counted(n, 'مكان واحد', 'مكانان', 'أماكن', 'مكانًا', 'مكان');
const unnamed = (n: number) =>
  counted(n, 'مكان واحد بلا اسم', 'مكانان بلا اسم', 'أماكن بلا اسم', 'مكانًا بلا اسم', 'مكان بلا اسم');

const list = new Intl.ListFormat('ar');

const changeWord = (pct: number) => `${pct > 0 ? 'زاد' : 'انخفض'} بنسبة ${Math.abs(pct)}%`;

export const ar: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'مكان بلا اسم',

  common: {
    close: 'إغلاق',
    cancel: 'إلغاء',
    later: 'لاحقًا',
    next: 'التالي',
    prev: 'السابق',
    today: 'اليوم',
    prevMonth: 'الشهر السابق',
    nextMonth: 'الشهر التالي',
    noStaysOnDate: 'لا توجد إقامات مسجّلة في هذا اليوم',
    noStaysInPeriod: 'لا توجد إقامات مسجّلة في هذه الفترة',
    noStaysYet: 'تبدأ الإحصاءات بعد أن تقيم 10 دقائق أو أكثر في مكان واحد ثم تغادره',
    newGuide: 'إرشاد جديد',
  },

  date: {
    duration: (h, m) => (h > 0 ? (m > 0 ? `${h} س ${m} د` : `${h} س`) : `${m} د`),
    hours: (h) => `${int(h)} س`,
    clockHour: (h) => `${h}:00`,
    daysAgo: (n) => `قبل ${inDays(n)}`,
    yesterday: 'أمس',
    withWeekday: (iso, weekday, monthDay) => `${weekday}، ${monthDay} ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday}، ${monthDay} ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (اليوم السابق)`,
    onNextDay: (time) => `${time} (اليوم التالي)`,
    onDay: (time, month, day) => `${time} (${day}/${month})`,
    monthDayWeekday: (monthDay, weekday) => `${weekday}، ${monthDay}`,
  },

  home: {
    todayMark: '(اليوم)',
    prevDay: 'اليوم السابق',
    nextDay: 'اليوم التالي',
    collecting: '● جارٍ التسجيل',
    notCollecting: '○ التسجيل متوقف',
    importing: 'جارٍ الاستيراد…',
    confirmDelete: 'هل تريد حذف هذه الإقامة؟',
    myLocation: 'موقعي',
  },

  nav: {
    label: 'الشاشات الرئيسية',
    home: 'الرئيسية',
    stats: 'الإحصاءات',
    search: 'البحث',
    settings: 'الإعدادات',
    unseenStats: 'توجد إحصاءات لم تطّلع عليها بعد',
    importGuide: 'يتوفر دليل للاستيراد',
  },

  settings: {
    title: 'الإعدادات',
    import: 'استيراد',
    export: 'تصدير',
    storage: 'مساحة التخزين',
    theme: 'المظهر',
    themeHint: 'اختيار شاشة فاتحة أو داكنة',
    report: 'الإبلاغ عن مشكلة',
    about: 'حول التطبيق',
    aboutHint: 'نبذة عن التطبيق وإصداره',
  },

  theme: {
    title: 'المظهر',
    system: 'إعداد النظام',
    systemDesc: 'حسب إعداد الوضع الداكن في هاتفك',
    light: 'فاتح',
    lightDesc: 'استخدام شاشة فاتحة دائمًا',
    dark: 'داكن',
    darkDesc: 'استخدام شاشة داكنة دائمًا',
  },

  language: {
    system: 'إعداد النظام',
    systemDesc: 'حسب لغة هاتفك. تُستخدم الإنجليزية إذا لم تكن اللغة متوفرة',
  },

  stay: {
    ongoing: 'الآن',
    lasting: (duration) => `منذ ${duration}`,
    here: 'أنت هنا',
    hereNamed: (label) => `${name(label)} (الموقع الحالي)`,
    canName: 'يمكنك تسمية هذا المكان',
    tapToName: 'انقر للتسمية',
    edit: 'تعديل',
    delete: 'حذف',
  },

  label: {
    title: 'اسم المكان',
    placeholder: 'مثال: المنزل، العمل',
    renameAll: (n) => `ستتغير معًا (عدد الزيارات: ${int(n)})`,
    renameNearby: (n, r) => `ستتغير معًا الزيارات ضمن ${int(r)} م (عدد الزيارات: ${int(n)})`,
    removeOne: 'سيُحذف اسم هذه الزيارة فقط',
    removeButton: 'حذف الاسم',
    merge: (label, n) =>
      parts(
        'الاسم ',
        b(`"${name(label)}"`),
        ` مستخدم من قبل (عدد الإقامات الأخرى: ${int(n)}). عند الحفظ، ستُدمج كلها في مكان واحد.`,
      ),
    mergeButton: 'دمج',
    merging: 'جارٍ الدمج…',
    save: 'حفظ',
    saving: 'جارٍ الحفظ…',
    suggest: 'اقتراح أماكن قريبة',
    suggesting: 'جارٍ البحث عن أماكن قريبة…',
    noSuggestions: 'لم يُعثر على أماكن قريبة',
    suggestError: {
      quota: 'تم بلوغ حدّ الاقتراحات لهذا اليوم. يُرجى إعادة المحاولة غدًا.',
      auth: 'توجد مشكلة في إعداد ميزة الاقتراحات.',
      network: 'تعذّر الحصول على اقتراحات بسبب خطأ في الشبكة.',
      unknown: 'تعذّر الحصول على اقتراحات. يُرجى كتابة الاسم بنفسك.',
    },
  },

  placeCalendar: {
    none: 'لا توجد زيارات هذا الشهر',
    summary: (n, streak) => `أيام الزيارة هذا الشهر: ${int(n)} · أطول مدة متتالية: ${days(streak)}`,
  },

  collector: {
    title: 'حالة التسجيل',
    status: 'الحالة',
    on: 'مفعّل · كل دقيقة',
    off: 'متوقف',
    permission: 'إذن الموقع الجغرافي',
    always: 'مسموح به طوال الوقت',
    whenInUse: 'مسموح به أثناء استخدام التطبيق فقط',
    denied: 'مرفوض',
    unknown: 'غير معروف',
    total: 'المواقع المسجّلة',
    points: (n) => int(n),
    batteryWarning: 'قد يؤدي توفير البطارية إلى انقطاع التسجيل.',
    batteryFix: 'منع الانقطاع',
    start: 'بدء التسجيل',
    stop: 'إيقاف التسجيل',
    stopWarning: 'عند الإيقاف، لن تُسجَّل تنقلاتك حتى تعيد تفعيل التسجيل.',
    keep: 'متابعة التسجيل',
    confirmStop: 'إيقاف',
    webOnly: 'لا يعمل التسجيل في الخلفية إلا على أجهزة Android. نسخة الويب مخصّصة لمعاينة الشاشات.',
  },

  permission: {
    title: 'هل تريد تسجيل موقعك حتى عندما لا تستخدم التطبيق؟',
    intro: parts(
      'يجمع Location Tracker ',
      b('بيانات الموقع الجغرافي حتى عندما يكون التطبيق مغلقًا أو غير مستخدَم'),
      '، وذلك لتوفير الميزات التالية.',
    ),
    uses: [
      'عرض مسارك اليومي على الخريطة',
      'التسجيل التلقائي للأماكن التي أقمت فيها ومدة الإقامة في المخطط الزمني',
      'إحصاءات الوقت الذي قضيته في كل مكان',
      'عرض المكان الحالي والمكان السابق في أداة الشاشة الرئيسية',
    ],
    storage:
      'يُحفظ موقعك والوقت على هذا الهاتف مرة كل دقيقة تقريبًا، ولا يُرسلان إلى المطوّر. يمكنك إيقاف ذلك في أي وقت من حالة التسجيل أعلى الشاشة الرئيسية.',
    thirdParty:
      'عند عرض الخريطة، تُرسل المنطقة المعروضة إلى OpenStreetMap. وعند النقر على "اقتراح أماكن قريبة"، تُرسل إحداثيات ذلك المكان إلى Kakao.',
    next: parts(
      'عند الموافقة، سيُطلب منك إذن الموقع الجغرافي. لمواصلة التسجيل بعد إغلاق التطبيق، اختر ',
      b('"السماح طوال الوقت"'),
      '.',
    ),
    decline: 'لا أوافق',
    accept: 'أوافق وأتابع',
    whenInUseNotice: 'الموقع الجغرافي مسموح به أثناء استخدام التطبيق فقط. يتوقف التسجيل عند إغلاق التطبيق.',
    deniedNotice: 'إذن الموقع الجغرافي غير ممنوح، لذلك لا يمكن التسجيل.',
    requestAgain: 'طلب الإذن مجددًا',
    manual:
      'إذا لم تظهر أي نافذة، فانتقل إلى الإعدادات > التطبيقات > Location Tracker > الأذونات > الموقع الجغرافي، واختر "السماح طوال الوقت".',
  },

  battery: {
    title: 'تسجيل بلا انقطاع',
    body: parts(
      'لتوفير البطارية، قد يوقف Android التطبيقات التي لا تستخدمها. وعندها قد لا تُسجَّل تنقلاتك حتى تفتح التطبيق مجددًا. انقر على ',
      b('"السماح" أو "حسنًا"'),
      ' في النافذة التالية ليتمكن التسجيل من العودة تلقائيًا.',
    ),
    note: 'التسجيل مفعّل بالفعل. لضبط ذلك لاحقًا، انقر على "جارٍ التسجيل" أعلى الشاشة الرئيسية.',
    continue: 'متابعة',
  },

  about: {
    intro: parts(
      'يسجّل ',
      b('Location Tracker'),
      ' ',
      b('الأماكن التي تقضي فيها معظم وقتك', 'blue'),
      ' كل يوم، ويعرضها على شكل ',
      b('إحصاءات', 'blue'),
      '.',
    ),
    privacy: parts(
      'لا يوجد خادم. كل السجلات ',
      b('محفوظة على هاتفك فقط', 'green'),
      '. لكن الميزات التالية ترسل المعلومات التي تحتاج إليها:',
    ),
    sends: [
      'عرض الخريطة: المنطقة المعروضة، إلى OpenStreetMap',
      'النقر على "اقتراح أماكن قريبة": إحداثيات ذلك المكان، إلى Kakao',
      'الإبلاغ عن مشكلة: محتوى البلاغ، إلى GitHub (يمكن لأي شخص رؤيته)',
    ],
    timeline: parts(
      'يمكنك أيضًا استيراد سجلّ ',
      b('المخطط الزمني في خرائط Google', 'blue'),
      ' والمتابعة من حيث توقف.',
    ),
    version: (v) => `الإصدار ${ltr(v)}`,
    privacyPolicy: 'سياسة الخصوصية (بالإنجليزية)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'تراخيص الجهات الخارجية',
  },

  licenses: {
    intro:
      'هذه مكتبات الجهات الخارجية المضمّنة في Location Tracker. انقر على أي اسم لقراءة ترخيصه. لا تشمل هذه التراخيص شفرة Location Tracker نفسه، بل يسري عليها ترخيص PolyForm Noncommercial 1.0.0.',
    failed: 'تعذّر تحميل القائمة.',
    loading: 'جارٍ التحميل…',
  },

  update: {
    title: 'يتوفر إصدار جديد',
    keepsData: 'يبقى سجلّ مواقعك محفوظًا عند التحديث.',
    latest: 'أنت تستخدم أحدث إصدار.',
    downloading: (v) => `جارٍ تنزيل ${ltr(`v${v}`)}.`,
    ready: (v) => `تم تنزيل ${ltr(`v${v}`)}. إذا لم تظهر شاشة التثبيت، فانقر على [تثبيت].`,
    checking: 'جارٍ التحقق…',
    install: 'تثبيت',
    update: 'تحديث',
    checkFailed: 'تعذّر التحقق من وجود إصدار جديد. تحقّق من اتصالك بالإنترنت وأعد المحاولة.',
    downloadFailed: 'تعذّر التنزيل. يُرجى إعادة المحاولة.',
    installFailed: 'تعذّر فتح شاشة التثبيت. يُرجى إعادة المحاولة.',
  },

  import: {
    title: 'استيراد المخطط الزمني من Google',
    stepAlt: (step) => `خطوة الاستيراد ${step}`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'ابحث عن "خدمات الموقع الجغرافي" في إعدادات Android',
      'انقر على "خدمات الموقع الجغرافي" في النتائج',
      'انقر على "المخطط الزمني"',
      'اختر حسابك على Google، ثم انقر على "تصدير بيانات المخطط الزمني" لحفظ ملف Timeline.json',
      'انقر على الزر أدناه واختر ملف Timeline.json الذي حفظته للتو. هذا كل شيء!',
    ],
    screenshotNote: 'الصور من شاشة باللغة الإنجليزية. في الشاشة العربية، تظهر العناصر بالترتيب نفسه.',
    pickFile: 'اختيار ملف',
    done: (points, stays) => `اكتمل الاستيراد. المواقع المضافة: ${int(points)}، الإقامات المضافة: ${int(stays)}`,
    empty:
      'لا يحتوي هذا الملف على سجلّ مواقع. تأكّد من وجود سجلات في المخطط الزمني في خرائط Google، ثم صدّره مجددًا.',
    failed: 'تعذّر الاستيراد. يُرجى التحقق من تنسيق الملف.',
  },

  backup: {
    title: 'الاحتفاظ بنسخة احتياطية',
    intro: 'تصدير كل المواقع والإقامات في ملف واحد.',
    kept: 'السجلات المحفوظة',
    counts: (points, stays) => `المواقع: ${int(points)} · الإقامات: ${int(stays)}`,
    last: 'آخر تصدير',
    never: 'لم يحدث بعد',
    exporting: 'جارٍ التصدير…',
    export: 'تصدير بتنسيق JSON',
    note: 'أرسل الملف إلى خدمة تخزين سحابي أو تطبيق مراسلة للاحتفاظ به. يمكنك استعادته في أي وقت من خلال "استيراد".',
    failed: 'تعذّر التصدير. يُرجى التحقق من مساحة التخزين المتاحة.',
  },

  storage: {
    title: 'مساحة التخزين',
    used: (size) => `المساحة المستخدمة حاليًا: ${ltr(size)}`,
    checking: '(جارٍ التحقق…)',
    unlimited: 'بلا حدّ',
    unlimitedDesc: 'عدم حذف أي سجلات لتوفير المساحة',
    limitDesc: (size) => `حذف أقدم المواقع عند تجاوز ${ltr(size)}`,
    confirm: (used, limit) =>
      `المساحة المستخدمة حاليًا: ${ltr(used)}. إذا ضبطت الحدّ على ${ltr(limit)}، فستُحذف المواقع القديمة ولن يمكن استعادتها. هل تريد المتابعة؟`,
    note: 'يجري التحقق مرة في اليوم عند فتح التطبيق. لن يظهر المسار على الخريطة في الأيام التي حُذفت مواقعها، لكن الأماكن والإحصاءات تبقى محفوظة.',
  },

  report: {
    titles: { 1: 'ما المشكلة؟', 2: 'أخبرنا بالمزيد', 3: 'هل تريد إرسال هذا البلاغ؟' },
    categories: {
      record: { label: 'السجلات ناقصة أو غير صحيحة', desc: 'الأماكن أو الرحلات لا تطابق ما حدث فعلًا' },
      button: { label: 'أحد الأزرار لا يعمل', desc: 'الاستيراد والتصدير والحفظ وغيرها' },
      screen: { label: 'الشاشة لا تظهر بشكل صحيح', desc: 'النص مقطوع أو متداخل' },
      other: { label: 'مشكلة أخرى', desc: 'يمكنك وصفها في الخطوة التالية' },
    },
    fail: {
      network: 'تحقّق من اتصالك بالإنترنت وأعد الإرسال. ما كتبته لا يزال هنا.',
      busy: 'توجد بلاغات كثيرة الآن. أعد الإرسال بعد دقيقة. ما كتبته لا يزال هنا.',
      server: 'توجد مشكلة في الخادم. أعد الإرسال لاحقًا. ما كتبته لا يزال هنا.',
    },
    done: 'تم إرسال البلاغ',
    thanks: 'شكرًا على إبلاغنا. سنتحقق من الأمر.',
    imagesFailed: 'تعذّر تحميل بعض الصور',
    textDelivered: 'وصل إلينا ما كتبته.',
    prompt: 'أخبرنا بما نقرت عليه وبما حدث.',
    detail: 'التفاصيل',
    publicWarning:
      'يمكن لأي شخص رؤية بلاغك وصورك. لا تكتب عنوان منزلك أو اسمك. يمكنك أيضًا ترك هذا الحقل فارغًا.',
    publicNote: 'ستكون المعلومات التالية علنية على GitHub. لا يلزم تسجيل الدخول.',
    rowProblem: 'المشكلة',
    rowMessage: 'التفاصيل',
    rowImages: 'الصور',
    rowVersion: 'الإصدار',
    rowDevice: 'الهاتف',
    rowErrors: 'سجلّ الأخطاء',
    noMessage: '(فارغ)',
    noErrors: '(لا يوجد)',
    notIncluded: 'لا تُضاف الإحداثيات وأسماء الأماكن وأوقات الزيارة تلقائيًا.',
    failTitle: 'تعذّر إرسال البلاغ',
    submit: 'إرسال',
    submitting: 'جارٍ الإرسال…',
    retry: 'إعادة الإرسال',
    android: 'Android',
    unknownDevice: 'غير معروف',
    repeated: (n) => `(عدد المرات: ${n})`,
    images: 'الصور (اختياري)',
    imageAlt: (i) => `الصورة المرفقة ${i}`,
    imageRemove: (i) => `إزالة الصورة ${i}`,
    imageAdd: 'إضافة صورة',
    imageFile: 'ملف صورة',
    add: 'إضافة',
    adding: 'جارٍ الإضافة…',
    imageRejected: 'تعذّرت إضافة بعض الصور. الصيغ المتوافقة هي PNG وJPG وWebP فقط.',
    imageLimit: (max) => `الحدّ الأقصى لعدد الصور: ${max}.`,
  },

  crash: {
    title: 'تعذّر عرض الشاشة',
    desc: 'انقر على الزر لإرسال تفاصيل الخطأ. لا يلزم كتابة أي شيء.',
    publicNote: 'سيكون ما ترسله علنيًا ويمكن لأي شخص رؤيته. لا تُضاف المواقع وأسماء الأماكن تلقائيًا.',
    send: 'إرسال الخطأ',
    sending: 'جارٍ الإرسال…',
    resend: 'إعادة الإرسال',
    restart: 'إعادة التشغيل',
    viewContents: 'عرض ما سيتم إرساله',
    contents: 'ما سيتم إرساله',
    sent: 'تم إرسال الخطأ',
    alreadySent: 'سبق أن أرسلت هذا الخطأ. سنتحقق من الأمر.',
    failTitle: 'تعذّر إرسال الخطأ',
    fail: {
      network: 'تحقّق من اتصالك بالإنترنت وأعد الإرسال.',
      busy: 'توجد بلاغات كثيرة الآن. أعد الإرسال بعد دقيقة.',
      server: 'توجد مشكلة في الخادم. أعد الإرسال لاحقًا.',
    },
  },

  search: {
    title: 'البحث عن أماكن',
    placeholder: 'البحث باسم المكان',
    recent: 'عمليات البحث الأخيرة',
    removeRecent: (label) => `إزالة ${name(label)} من عمليات البحث الأخيرة`,
    mostVisited: 'الأكثر زيارة',
    noMatch: 'لا توجد أماكن مطابقة',
    labelMark: 'اسم',
    summary: (n, total) => `${visits(n)} · المجموع ${total}`,
    lastVisit: (when) => `آخر زيارة: ${when}`,
    recentVisits: 'الزيارات الأخيرة',
    recentVisitsDesc: 'انقر على تاريخ لفتح المخطط الزمني لذلك اليوم',
  },

  stats: {
    title: 'الإحصاءات',
    units: { day: 'يوم', week: 'أسبوع', month: 'شهر', year: 'سنة' },
    unseen: (unit) => `${unit} (لم تطّلع عليها بعد)`,
    unseenNote: (units) => `يمكنك أيضًا عرض الإحصاءات حسب: ${list.format(units)}.`,
    prevPeriod: 'الفترة السابقة',
    nextPeriod: 'الفترة التالية',
    visits,
    placeCount: places,
    dayCount: days,
    km: (m) => `${fixed1(m / 1000)} كم`,
    kmInt: (m) => `${int(Math.round(m / 1000))} كم`,
    cell: {
      km: (v) => `${v} كم`,
      times: (v) => v,
      places: (v) => v,
      days: (v) => v,
      daysPerWeek: (v) => `${v}/أسبوع`,
      percentPoint: (v) => `${v} نقطة مئوية`,
    },
    same: 'لا تغيير',
    change: 'التغيير',
    distance: 'المسافة',
    moveTime: 'وقت التنقل',
    trips: 'الرحلات',
    placesVisited: 'الأماكن المزورة',
    outTime: 'الوقت في الخارج',
    moving: 'تنقل',
    noRecord: 'لا سجلّ',
    unnamedAndOther: 'أماكن بلا اسم وأماكن أخرى',
    partlyRecorded: (elapsed, recorded) => `الأيام المسجّلة: ${recorded} فقط من أصل ${elapsed}.`,
    placesTitle: 'الأماكن',
    byDuration: 'الأطول إقامة أولًا',
    byVisits: 'الأكثر زيارة أولًا',
    tapHint: 'انقر لعرض أيام الزيارة وأوقاتها',
  },

  day: {
    types: {
      sparse: 'السجلات غير كافية',
      far: 'يوم بمسافات طويلة',
      many: 'يوم بأماكن كثيرة',
      fresh: 'يوم في مكان جديد',
      still: 'يوم في مكان واحد تقريبًا',
      ongoing: 'اليوم لم ينتهِ بعد',
      unusual: 'يوم مختلف عن المعتاد',
      usual: 'يوم معتاد',
    },
    longest: (place, duration) =>
      parts('من بين الأماكن التي سمّيتها، كانت أطول إقامة في ', b(name(place)), '، لمدة ', b(duration), '.'),
    noNamed: parts('لم تُقم في أي مكان له اسم.'),
    moved: (n, distance) => parts('عدد رحلاتك: ', b(int(n)), '، والمسافة المقطوعة: ', b(distance), '.'),
    notMoved: parts('لم تذهب إلى أي مكان آخر.'),
    kinds: { first: 'أول مرة', record: 'رقم قياسي', count: 'العدد', comeback: 'عودة' },
    recordTitle: (title, value) => `${title}: ${value}`,
    mostEver: 'الأعلى منذ بدء التسجيل.',
    mostThisYear: 'الأعلى هذا العام حتى الآن.',
    mostInYear: (year) => `الأعلى في ${year} حتى ذلك اليوم.`,
    mostSince: (monthDay, year) => `الأعلى منذ ${monthDay}${year ? ` ${year}` : ''}.`,
    firstVisit: 'زيارتك الأولى.',
    unnamedCount: unnamed,
    firstArea: 'لم يسبق لك الإقامة بالقرب من هنا.',
    nthVisit: (n) => `الزيارة رقم ${n}.`,
    backAfter: (n) => `أول زيارة منذ ${inDays(n)}.`,
    cutoff: (time) => `استنادًا إلى السجلات حتى ${time}. قد يتغيّر هذا مع نهاية اليوم.`,
    timeline: '24 ساعة',
    discoveriesToday: 'أبرز ما في اليوم',
    discoveries: 'أبرز ما في ذلك اليوم',
    usualTitle: 'مختلف عن المعتاد',
    usualDesc: (isWeekend) =>
      `الخط العمودي هو وسيط ${isWeekend ? 'أيام السبت والأحد' : 'الأيام من الاثنين إلى الجمعة'} التي زرت فيها المكان خلال آخر 90 يومًا`,
    usualDiff: (diff, isLonger) => `${isLonger ? 'أطول' : 'أقصر'} بمقدار ${diff}`,
    usualDetail: (duration, usual) => `ذلك اليوم ${duration}، والمعتاد ${usual}`,
    compareToday: 'مقارنةً بالأمس',
    comparePast: 'مقارنةً باليوم السابق',
    noPrevToday: 'لا يوجد سجلّ للأمس، لذلك يظهر اليوم فقط.',
    noPrevPast: 'لا يوجد سجلّ لليوم السابق، لذلك يظهر هذا اليوم فقط.',
    bothUntil: (time) => `كلا اليومين من 0:00 إلى ${time}`,
    yesterday: 'أمس',
    dayBefore: 'اليوم السابق',
    thisDay: 'هذا اليوم',
  },

  week: {
    types: {
      sparse: 'السجلات غير كافية',
      ongoing: 'الأسبوع لم ينتهِ بعد',
      away: 'أسبوع بعيدًا عن المنزل',
      farWeekend: 'مسافات طويلة يومي السبت والأحد',
      farWeekday: 'مسافات طويلة من الاثنين إلى الجمعة',
      far: 'أسبوع بمسافات طويلة',
      home: 'أسبوع في المنزل غالبًا',
      weekendOut: 'وقت أطول في الخارج يومي السبت والأحد',
      weekdayOut: 'وقت أطول في الخارج من الاثنين إلى الجمعة',
      even: 'أسبوع بأيام متقاربة',
    },
    longestOut: (day, duration) =>
      parts('كان أطول وقت قضيته في الخارج يوم ', b(day), '، لمدة ', b(duration), '.'),
    distanceShare: (distance, pct, day) =>
      parts('قطعت مسافة ', b(distance), '، منها ', b(`${pct}%`), ` يوم ${day}.`),
    stayedIn: (names) => parts('لم تذهب إلى أي مكان آخر في هذه الأيام: ', b(list.format(names)), '.'),
    habit: {
      more: 'أكثر من المعتاد',
      none: 'ليس هذا الأسبوع',
      less: 'أقل من المعتاد',
      same: 'كالمعتاد',
    },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `استنادًا إلى السجلات حتى ${until}. قد يتغيّر هذا مع نهاية الأسبوع.`,
    dayDetail: (d) => `${d.out} في الخارج، ${trips(d.trips)} (${d.distance})، ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}: ${detail}`,
    unknown: 'غير معروف',
    none: 'لا يوجد',
    habitDetail: (usual, now) => `المعتاد ${days(usual)} في الأسبوع، وهذا الأسبوع ${days(now)}`,
    thisWeek: 'هذا الأسبوع',
    weeksAgo: (n) => `قبل ${counted(n, 'أسبوع', 'أسبوعين', 'أسابيع', 'أسبوعًا', 'أسبوع')}`,
    habitNote: '"المعتاد" هو متوسط الأسابيع الأربعة السابقة.',
    timeline: 'المخطط الزمني لسبعة أيام',
    timelineDesc: 'انقر على يوم لعرض سجلّه',
    split: 'أيام الأسبوع',
    splitDesc: 'المتوسط اليومي. الوقت في الخارج هو الوقت بعيدًا عن مكان نومك',
    weekday: 'الاثنين–الجمعة',
    weekend: 'السبت والأحد',
    difference: 'الفرق',
    splitNote: (weekdays, weekend, until) =>
      `متوسط الأيام المسجّلة: ${days(weekdays)} من الاثنين إلى الجمعة، و${days(weekend)} من السبت والأحد، استنادًا إلى السجلات حتى ${until}.`,
    splitEmpty: 'يظهر عند توفر سجلات لثلاثة أيام على الأقل من الاثنين إلى الجمعة، وليومي السبت والأحد.',
    firstOut: 'أول خروج في كل يوم',
    firstOutDesc: (median) =>
      `وقت أول خروج بعد 4:00${median === null ? '' : `. الوسيط من الاثنين إلى الجمعة: ${median}`}`,
    habits: 'عادات الأماكن',
    habitsDesc: (until) =>
      `عدد الأيام في الأسبوع في الأماكن التي تزورها كثيرًا${until === null ? '' : `. تُحسب الأسابيع السابقة أيضًا حتى ${until}`}`,
    compare: 'مقارنةً بآخر 4 أسابيع',
    compareUntil: (until) => `تُحسب الأسابيع السابقة أيضًا حتى ${until}`,
    compareDesc: 'المتوسط الأسبوعي للأسابيع الأربعة قبل هذا الأسبوع',
    average: 'المتوسط',
    daysOut: 'أيام الخروج',
    prevDistances: (distances) => `المسافة في الأسابيع الأربعة السابقة (من الأقدم): ${distances.join('، ')}`,
    compareEmpty: 'يظهر عندما تكتمل سجلات هذا الأسبوع والأسابيع الأربعة السابقة.',
  },

  month: {
    types: {
      ongoing: 'الشهر لم ينتهِ بعد',
      sparse: 'السجلات غير كافية',
      moved: 'شهر تغيّر فيه مكان السكن',
      far: 'شهر بمسافات طويلة',
      twoHomes: 'شهر من الإقامة في مكانين',
      manyHomes: 'شهر من الإقامة في عدة أماكن',
      home: 'شهر في المنزل غالبًا',
      usual: 'شهر معتاد',
    },
    typeOften: (place) => `شهر بزيارات كثيرة إلى ${name(place)}`,
    movedHome: (from, to) =>
      parts('تغيّر المكان الذي نمت فيه أكثر من غيره من ', b(name(from)), ' إلى ', b(name(to)), '.'),
    slept: (first, second) =>
      parts(
        'أماكن نومك: ',
        b(name(first.place)),
        ` (${nights(first.nights)})`,
        ...(second ? ['، ثم ', b(name(second.place)), ` (${nights(second.nights)})`] : []),
        '.',
      ),
    often: (place, n) =>
      parts('إلى جانب مكان نومك، كان أكثر مكان ذهبت إليه هو ', b(name(place)), '، خلال ', b(inDays(n)), '.'),
    top3: (distance, pct) =>
      parts(`من أصل ${distance} قطعتها، كانت نسبة `, b(`${pct}%`), ' في 3 أيام فقط.'),
    keyDay: {
      farthest: 'أطول مسافة',
      many: 'أكثر الأماكن المزورة',
      fresh: 'أكثر الأماكن الجديدة',
      nextFarthest: 'ثاني أطول مسافة',
    },
    newPlaceCount: (n) =>
      counted(n, 'مكان جديد واحد', 'مكانان جديدان', 'أماكن جديدة', 'مكانًا جديدًا', 'مكان جديد'),
    streakVisit: (place) => `أيام زيارة ${name(place)}`,
    streakSleep: (place) => `ليالي النوم في ${name(place)}`,
    streakOut: 'أيام خرجت فيها',
    streakIn: 'أيام لم تخرج فيها',
    sleptAt: (place) => `النوم في ${name(place)}`,
    noSleep: 'لا سجلّ لمكان النوم',
    trips: (n, distance) => `${trips(n)}، ${distance}`,
    noTrips: 'لا رحلات',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}: ${sleep}، ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}: لا سجلّ`,
    dayLabel: (day, status) => `اليوم ${day}: ${status}`,
    future: 'لم يأتِ بعد',
    nights: (place, n) => `${name(place)}: ${nights(n)}`,
    missing: (n) => `لا سجلّ: ${days(n)}`,
    cutoff: (monthDay) => `استنادًا إلى السجلات حتى ${monthDay}. قد يتغيّر هذا مع نهاية الشهر.`,
    sleep: 'أماكن النوم',
    sleepDesc: 'مكانك عند الساعة 4:00. انقر على تاريخ لعرض سجلّه',
    keyDays: 'أبرز أيام هذا الشهر',
    unnamedCount: unnamed,
    routes: 'المسارات المتكررة',
    routesDesc: 'الاتجاهان معًا، 3 رحلات أو أكثر',
    routesEmpty: 'لا يوجد مسار تكرر 3 مرات أو أكثر.',
    regulars: 'معدل الزيارة',
    regularsDesc: 'الأماكن التي زرتها في 4 أيام أو أكثر. كل مربع يمثّل يومًا',
    regularsEarly: 'يظهر بعد 10 أيام.',
    regularsSparse: 'لم يُحسب لأن أيامًا كثيرة بلا سجلّ.',
    regularsEmpty: 'لا يوجد مكان زرته في 4 أيام أو أكثر.',
    everyDays: (n) => `كل ${inDays(n)}`,
    visitedDays: (dates) => `أيام الزيارة: ${dates.join('، ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `أيام الزيارة: ${int(n)}، أطول انقطاع: ${days(maxGap)}${prevGap === null ? '' : `، الشهر الماضي: كل ${inDays(prevGap)}`}`,
    streaks: 'أطول المدد المتتالية',
    streaksDesc: 'تُحسب داخل هذا الشهر فقط',
    inARow: (n) => `${days(n)} على التوالي`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'أماكن جديدة',
    newPlacesEmpty: 'لم تزر أي مكان جديد.',
    firstVisit: (day) => `أول زيارة: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}: ${max1(d.count)}`).join('، ')}${hasMore ? ' وغير ذلك' : ''}`,
    compare: 'مقارنةً بالشهر الماضي',
    compareDesc: (prev, cur) =>
      `متوسط الأيام المسجّلة (الشهر الماضي: ${days(prev)}، هذا الشهر: ${days(cur)})`,
    lastMonth: 'الشهر الماضي',
    thisMonth: 'هذا الشهر',
    compareEmpty: 'يظهر عندما يكون في كل من الشهرين 10 أيام مسجّلة على الأقل.',
    dailyDistance: 'المسافة في اليوم',
    dailyTrips: 'الرحلات في اليوم',
    dailyPlaces: 'الأماكن في اليوم',
    outRatio: 'أيام الخروج',
  },

  year: {
    title: (year) => `ملخّص ${year}`,
    topMoved: (first, second) =>
      parts(
        'في النصف الثاني من السنة، تغيّر المكان الذي قضيت فيه أطول وقت من ',
        b(name(first)),
        ' إلى ',
        b(name(second)),
        '.',
      ),
    goneLine: (place, n, lastDay) =>
      parts(`عدد زياراتك إلى ${name(place)}: ${int(n)}، لكنك `, b(`لم تذهب إليه منذ ${lastDay}.`)),
    busiest: (month, distance, ratio) =>
      parts('أكثر شهر تنقلت فيه: ', b(`${month}، ${distance}`), `. هذا يعادل متوسط الأشهر الأخرى مضروبًا في ${max1(ratio)}.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'مقارنةً بالسنة السابقة، عدد الرحلات اليومية ',
        tripsPct === null ? 'بقي كما هو تقريبًا' : b(changeWord(tripsPct)),
        '، ومعدل المسافة اليومية ',
        distancePct === null ? 'بقي كما هو تقريبًا' : b(changeWord(distancePct)),
        '.',
      ),
    dailyDistance: 'متوسط المسافة في اليوم',
    dailyTrips: 'متوسط الرحلات في اليوم',
    placeVisits: (place, labelCount) =>
      `زيارات ${name(place)}${labelCount > 1 ? ` (${places(labelCount)} معًا)` : ''}`,
    noNamed: 'لم تُسمِّ أي مكان بعد.',
    unnamedNote: (n) => `الأماكن بلا اسم (${visits(n)}) غير مدرجة في الترتيب لأنها تجمع أماكن مختلفة.`,
    rising: 'أماكن مفضّلة جديدة',
    risingDesc: 'أماكن زادت زياراتها كثيرًا في النصف الثاني من السنة',
    risingEmpty: 'لا يوجد مكان زادت زياراته بشكل ملحوظ.',
    risingNotReady: 'يظهر عندما يكون في كل نصف من السنة 30 يومًا مسجّلًا على الأقل.',
    gone: 'أماكن توقفت عن زيارتها',
    goneDescNow: 'كنت تزورها كثيرًا، لكنك لم تزرها منذ أكثر من 90 يومًا',
    goneDescPast: 'كنت تزورها كثيرًا، لكنك لم تزرها في آخر 90 يومًا من السنة',
    goneEmpty: 'لا توجد أماكن توقفت عن زيارتها.',
    goneDetail: (lastDay, year, n) => `آخر زيارة ${lastDay}، ${visits(n)} ${year === null ? 'هذا العام' : `في ${year}`}`,
    monthly: 'المسافة حسب الشهر',
    monthlyDesc: 'المسافة المستقيمة بين الأماكن التي أقمت فيها، بالكيلومتر',
    sparse: (year, months) =>
      `في ${year}، سُجّلت بعض الأشهر جزئيًا فقط (${months.map((m) => `${m.month}: ${days(m.days)}`).join('، ')})، لذلك فالمسافة الفعلية أطول.`,
    compareNow: 'مقارنةً بالعام الماضي',
    comparePast: (year) => `مقارنةً بعام ${year}`,
    compareDesc: (from, to) => `${from} – ${to} في كلتا السنتين`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `تُحسب المتوسطات اليومية بالقسمة على عدد الأيام المسجّلة (${prevYear}: ${days(prevDays)}، ${year}: ${days(curDays)}). لا تُحتسب زيارات الأماكن بلا اسم ضمن الأعداد حسب المكان.`,
    compareEmpty: 'يظهر عندما يكون في كل من السنتين 30 يومًا مسجّلًا على الأقل.',
    showTable: 'عرض كجدول',
    monthHead: 'الشهر',
  },
};
