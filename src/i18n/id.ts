import { formatters } from './formatters';
import type { Messages } from './ko';
import { b, parts } from './richText';

const { int, fixed1, max1 } = formatters('id');

// 인도네시아어는 수에 따라 단어가 바뀌지 않는다
const days = (n: number) => `${max1(n)} hari`;
const nights = (n: number) => `${int(n)} malam`;
const visits = (n: number) => `${int(n)} kunjungan`;
const trips = (n: number) => `${int(n)} perjalanan`;
const places = (n: number) => `${int(n)} tempat`;
const unnamed = (n: number) => `${int(n)} tempat tanpa nama`;

const list = new Intl.ListFormat('id');

const changeWord = (pct: number) => `${pct > 0 ? 'naik' : 'turun'} ${Math.abs(pct)}%`;

export const id: Messages = {
  appName: 'Location Tracker',
  unnamedPlace: 'Tempat tanpa nama',

  common: {
    close: 'Tutup',
    cancel: 'Batal',
    later: 'Nanti',
    next: 'Lanjut',
    prev: 'Kembali',
    today: 'Hari ini',
    prevMonth: 'Bulan sebelumnya',
    nextMonth: 'Bulan berikutnya',
    noStaysOnDate: 'Tidak ada persinggahan yang tercatat pada tanggal ini',
    noStaysInPeriod: 'Tidak ada persinggahan yang tercatat pada periode ini',
    noStaysYet: 'Statistik dimulai setelah Anda singgah 10 menit atau lebih di satu tempat lalu pergi',
    newGuide: 'Tips baru',
  },

  date: {
    duration: (h, m) => (h > 0 ? `${h} j ${m} mnt` : `${m} mnt`),
    hours: (h) => `${int(h)} jam`,
    clockHour: (h) => `${h}.00`,
    daysAgo: (n) => `${days(n)} lalu`,
    yesterday: 'kemarin',
    withWeekday: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodDay: (iso, weekday, monthDay) => `${weekday}, ${monthDay} ${iso.slice(0, 4)}`,
    periodWeek: (_fromIso, toIso, from, to) => `${from} – ${to} ${toIso.slice(0, 4)}`,
    month: (iso, monthName) => `${monthName} ${iso.slice(0, 4)}`,
    year: (y) => String(y),
    onYesterday: (time) => `${time} (hari sebelumnya)`,
    onNextDay: (time) => `${time} (hari berikutnya)`,
    onDay: (time, month, day) => `${time} (${day}/${month})`,
    monthDayWeekday: (monthDay, weekday) => `${weekday}, ${monthDay}`,
  },

  home: {
    todayMark: '(hari ini)',
    prevDay: 'Hari sebelumnya',
    nextDay: 'Hari berikutnya',
    collecting: '● Merekam',
    notCollecting: '○ Tidak merekam',
    importing: 'Mengimpor…',
    confirmDelete: 'Hapus persinggahan ini?',
    myLocation: 'Lokasi saya',
  },

  nav: {
    label: 'Layar utama',
    home: 'Beranda',
    stats: 'Statistik',
    search: 'Cari',
    settings: 'Setelan',
    unseenStats: 'ada statistik yang belum dilihat',
    importGuide: 'panduan impor tersedia',
  },

  settings: {
    title: 'Setelan',
    import: 'Impor',
    export: 'Ekspor',
    storage: 'Penyimpanan',
    theme: 'Tema',
    themeHint: 'Pilih layar terang atau gelap',
    report: 'Laporkan masalah',
    about: 'Tentang',
    aboutHint: 'Tentang aplikasi dan versinya',
  },

  theme: {
    title: 'Tema',
    system: 'Setelan sistem',
    systemDesc: 'Mengikuti setelan mode gelap ponsel Anda',
    light: 'Terang',
    lightDesc: 'Selalu gunakan layar terang',
    dark: 'Gelap',
    darkDesc: 'Selalu gunakan layar gelap',
  },

  language: {
    system: 'Setelan sistem',
    systemDesc: 'Mengikuti bahasa ponsel Anda. Jika tidak didukung, bahasa Inggris digunakan',
  },

  stay: {
    ongoing: 'sekarang',
    lasting: (duration) => `sudah ${duration}`,
    here: 'Anda di sini',
    hereNamed: (label) => `${label} (lokasi saat ini)`,
    canName: 'Anda dapat memberi nama tempat ini',
    tapToName: 'Ketuk untuk memberi nama',
    edit: 'Edit',
    delete: 'Hapus',
  },

  label: {
    title: 'Nama tempat',
    placeholder: 'mis. Rumah, Kantor',
    renameAll: (n) => `${visits(n)} akan berubah bersamaan`,
    merge: (name, n) =>
      parts(
        b(`“${name}”`),
        ` sudah dipakai oleh ${int(n)} persinggahan lain. Jika disimpan, semuanya digabungkan menjadi satu tempat.`,
      ),
    mergeButton: 'Gabungkan',
    merging: 'Menggabungkan…',
    save: 'Simpan',
    saving: 'Menyimpan…',
    suggest: 'Sarankan tempat terdekat',
    suggesting: 'Mencari tempat terdekat…',
    noSuggestions: 'Tidak ada tempat yang ditemukan di sekitar',
    suggestError: {
      quota: 'Batas saran hari ini sudah tercapai. Coba lagi besok.',
      auth: 'Ada masalah pada pengaturan saran.',
      network: 'Saran tidak dapat diambil karena kesalahan jaringan.',
      unknown: 'Saran tidak dapat diambil. Ketik namanya sendiri.',
    },
  },

  placeCalendar: {
    none: 'Tidak ada kunjungan bulan ini',
    summary: (n, streak) => `Dikunjungi ${days(n)} bulan ini · terlama ${days(streak)} berturut-turut`,
  },

  collector: {
    title: 'Status perekaman',
    status: 'Status',
    on: 'Aktif · setiap menit',
    off: 'Nonaktif',
    permission: 'Izin lokasi',
    always: 'Selalu diizinkan',
    whenInUse: 'Hanya diizinkan saat aplikasi digunakan',
    denied: 'Ditolak',
    unknown: 'Tidak diketahui',
    total: 'Lokasi yang direkam',
    points: (n) => `${int(n)} titik`,
    batteryWarning: 'Penghemat baterai dapat menghentikan perekaman.',
    batteryFix: 'Cegah gangguan',
    start: 'Mulai merekam',
    stop: 'Berhenti merekam',
    stopWarning: 'Jika dihentikan, pergerakan Anda tidak akan direkam sampai Anda mengaktifkannya lagi.',
    keep: 'Tetap merekam',
    confirmStop: 'Berhenti',
    webOnly:
      'Perekaman di latar belakang hanya berfungsi di perangkat Android. Versi web hanya untuk melihat tampilan.',
  },

  permission: {
    title: 'Rekam lokasi Anda meskipun aplikasi tidak digunakan?',
    intro: parts(
      'Location Tracker ',
      b('mengumpulkan data lokasi meskipun aplikasi ditutup atau tidak digunakan'),
      ' untuk menyediakan fitur berikut.',
    ),
    uses: [
      'Menampilkan rute harian Anda di peta',
      'Mencatat secara otomatis di linimasa di mana dan berapa lama Anda singgah',
      'Statistik waktu yang dihabiskan di setiap tempat',
      'Menampilkan tempat saat ini dan sebelumnya di widget layar utama',
    ],
    storage:
      'Lokasi dan waktu Anda disimpan di ponsel ini sekitar sekali per menit dan tidak dikirim ke pengembang. Anda dapat menonaktifkannya kapan saja dari status perekaman di bagian atas Beranda.',
    thirdParty:
      'Saat Anda melihat peta, area yang dilihat dikirim ke OpenStreetMap. Saat Anda mengetuk “Sarankan tempat terdekat”, koordinat tempat itu dikirim ke Kakao.',
    next: parts(
      'Jika Anda setuju, izin lokasi akan diminta. Agar perekaman berlanjut setelah aplikasi ditutup, pilih ',
      b('“Selalu izinkan”'),
      '.',
    ),
    decline: 'Tidak setuju',
    accept: 'Setuju dan lanjutkan',
    whenInUseNotice:
      'Lokasi hanya diizinkan saat aplikasi digunakan. Perekaman berhenti ketika aplikasi ditutup.',
    deniedNotice: 'Izin lokasi tidak aktif, jadi tidak ada yang dapat direkam.',
    requestAgain: 'Minta izin lagi',
    manual:
      'Jika tidak ada jendela yang muncul, buka Setelan > Aplikasi > Location Tracker > Izin > Lokasi, lalu pilih “Selalu izinkan”.',
  },

  battery: {
    title: 'Merekam tanpa terputus',
    body: parts(
      'Untuk menghemat baterai, Android dapat menghentikan aplikasi yang tidak sedang digunakan. Akibatnya, pergerakan Anda mungkin tidak direkam sampai aplikasi dibuka lagi. Ketuk ',
      b('“Izinkan” atau “Oke”'),
      ' di jendela berikutnya agar perekaman dapat dimulai kembali dengan sendirinya.',
    ),
    note: 'Perekaman sudah aktif. Untuk melakukannya nanti, ketuk “Merekam” di bagian atas Beranda.',
    continue: 'Lanjutkan',
  },

  about: {
    intro: parts(
      b('Location Tracker'),
      ' ',
      b('mencatat di mana Anda menghabiskan waktu paling lama', 'blue'),
      ' setiap hari dan menampilkannya sebagai ',
      b('statistik', 'blue'),
      '.',
    ),
    privacy: parts(
      'Tidak ada server. Semua catatan ',
      b('hanya disimpan di ponsel Anda', 'green'),
      '. Namun, fitur berikut mengirim informasi yang diperlukan:',
    ),
    sends: [
      'Melihat peta: area yang dilihat, ke OpenStreetMap',
      'Mengetuk “Sarankan tempat terdekat”: koordinat tempat itu, ke Kakao',
      'Melaporkan masalah: isi laporan, ke GitHub (dapat dilihat siapa saja)',
    ],
    timeline: parts(
      'Anda juga dapat mengimpor ',
      b('Linimasa Google Maps', 'blue'),
      ' dan melanjutkannya dari sana.',
    ),
    version: (v) => `Versi ${v}`,
    privacyPolicy: 'Kebijakan privasi (bahasa Inggris)',
    privacyFile: '03_privacy_policy.en.md',
    licenses: 'Lisensi pihak ketiga',
  },

  licenses: {
    intro:
      'Ini adalah pustaka pihak ketiga yang disertakan dalam Location Tracker. Ketuk nama untuk membaca lisensinya. Kode Location Tracker sendiri tidak tercakup dalam lisensi ini, melainkan dalam PolyForm Noncommercial 1.0.0.',
    failed: 'Daftar tidak dapat dimuat.',
    loading: 'Memuat…',
  },

  update: {
    title: 'Versi baru tersedia',
    keepsData: 'Riwayat lokasi Anda tetap tersimpan saat memperbarui.',
    latest: 'Anda menggunakan versi terbaru.',
    downloading: (v) => `Mengunduh v${v}.`,
    ready: (v) => `v${v} sudah diunduh. Jika layar pemasangan tidak muncul, ketuk [Pasang].`,
    checking: 'Memeriksa…',
    install: 'Pasang',
    update: 'Perbarui',
    checkFailed: 'Versi baru tidak dapat diperiksa. Periksa koneksi internet Anda, lalu coba lagi.',
    downloadFailed: 'Tidak dapat mengunduh. Coba lagi.',
    installFailed: 'Layar pemasangan tidak dapat dibuka. Coba lagi.',
  },

  import: {
    title: 'Impor Linimasa Google',
    stepAlt: (step) => `Langkah impor ${step}`,
    images: ['tl01.en.webp', 'tl02.en.webp', 'tl03.en.webp', 'tl04.en.webp', 'tl05.en.webp'],
    captions: [
      'Cari “Layanan lokasi” di Setelan Android',
      'Ketuk “Layanan lokasi” di hasil pencarian',
      'Ketuk “Linimasa”',
      'Pilih Akun Google Anda, lalu ketuk “Ekspor data Linimasa” untuk menyimpan file Timeline.json',
      'Ketuk tombol di bawah dan pilih file Timeline.json yang baru saja disimpan. Selesai!',
    ],
    screenshotNote: 'Gambar menggunakan bahasa Inggris. Letak tombolnya sama.',
    pickFile: 'Pilih file',
    done: (points, stays) => `Impor selesai: ${int(points)} lokasi dan ${int(stays)} persinggahan ditambahkan`,
    empty:
      'File ini tidak berisi riwayat lokasi. Pastikan Linimasa di Google Maps memiliki catatan, lalu ekspor lagi.',
    failed: 'Impor gagal. Periksa format file.',
  },

  backup: {
    title: 'Cadangkan data',
    intro: 'Ekspor semua lokasi dan persinggahan Anda dalam satu file.',
    kept: 'Catatan tersimpan',
    counts: (points, stays) => `${int(points)} lokasi · ${int(stays)} persinggahan`,
    last: 'Ekspor terakhir',
    never: 'Belum pernah',
    exporting: 'Mengekspor…',
    export: 'Ekspor sebagai JSON',
    note: 'Kirim ke penyimpanan cloud atau aplikasi pesan agar aman. Anda dapat memulihkannya kapan saja dengan “Impor”.',
    failed: 'Ekspor gagal. Periksa ruang penyimpanan yang tersisa.',
  },

  storage: {
    title: 'Penyimpanan',
    used: (size) => `Saat ini terpakai ${size}`,
    checking: '(memeriksa…)',
    unlimited: 'Tanpa batas',
    unlimitedDesc: 'Jangan pernah menghapus catatan untuk menghemat ruang',
    limitDesc: (size) => `Hapus lokasi terlama jika melebihi ${size}`,
    confirm: (used, limit) =>
      `Anda memakai ${used}. Jika batasnya ${limit}, lokasi lama akan dihapus dan tidak dapat dipulihkan. Lanjutkan?`,
    note: 'Pemeriksaan dilakukan sekali sehari saat aplikasi dibuka. Hari dengan lokasi yang dihapus tidak menampilkan rute di peta, tetapi tempat dan statistik tetap ada.',
  },

  report: {
    titles: { 1: 'Apa masalahnya?', 2: 'Ceritakan lebih lanjut', 3: 'Kirim laporan ini?' },
    categories: {
      record: { label: 'Catatan hilang atau salah', desc: 'Tempat atau perjalanan tidak sesuai kenyataan' },
      button: { label: 'Tombol tidak berfungsi', desc: 'Impor, ekspor, simpan, dan sebagainya' },
      screen: { label: 'Tampilan layar salah', desc: 'Teks terpotong atau tumpang tindih' },
      other: { label: 'Lainnya', desc: 'Jelaskan di langkah berikutnya' },
    },
    fail: {
      network: 'Periksa koneksi internet Anda, lalu kirim lagi. Tulisan Anda masih ada.',
      busy: 'Saat ini ada banyak laporan. Kirim lagi dalam satu menit. Tulisan Anda masih ada.',
      server: 'Ada masalah pada server. Kirim lagi nanti. Tulisan Anda masih ada.',
    },
    done: 'Laporan terkirim',
    thanks: 'Terima kasih sudah memberi tahu kami. Kami akan memeriksanya.',
    imagesFailed: 'Beberapa gambar tidak dapat diunggah',
    textDelivered: 'Tulisan Anda sudah terkirim.',
    prompt: 'Ceritakan apa yang Anda ketuk dan apa yang terjadi.',
    detail: 'Detail',
    publicWarning:
      'Siapa saja dapat melihat laporan dan gambar Anda. Jangan sertakan alamat rumah atau nama Anda. Bagian ini juga boleh dikosongkan.',
    publicNote: 'Hal berikut akan dipublikasikan di GitHub. Anda tidak perlu login.',
    rowProblem: 'Masalah',
    rowMessage: 'Detail',
    rowImages: 'Gambar',
    rowVersion: 'Versi',
    rowDevice: 'Ponsel',
    rowErrors: 'Log error',
    noMessage: '(kosong)',
    noErrors: '(tidak ada)',
    notIncluded: 'Koordinat, nama tempat, dan waktu kunjungan tidak disertakan secara otomatis.',
    failTitle: 'Laporan tidak dapat dikirim',
    submit: 'Kirim',
    submitting: 'Mengirim…',
    retry: 'Kirim lagi',
    android: 'Android',
    unknownDevice: 'Tidak diketahui',
    repeated: (n) => `(${n} kali)`,
    images: 'Gambar (opsional)',
    imageAlt: (i) => `Gambar terlampir ${i}`,
    imageRemove: (i) => `Hapus gambar ${i}`,
    imageAdd: 'Tambahkan gambar',
    imageFile: 'File gambar',
    add: 'Tambah',
    adding: 'Menambahkan…',
    imageRejected: 'Beberapa gambar tidak dapat ditambahkan. Hanya PNG, JPG, dan WebP yang didukung.',
    imageLimit: (max) => `Anda dapat menambahkan hingga ${max} gambar.`,
  },

  crash: {
    title: 'Layar tidak dapat ditampilkan',
    desc: 'Ketuk tombol untuk mengirim detail error. Anda tidak perlu menulis apa pun.',
    publicNote:
      'Yang Anda kirim akan dipublikasikan dan dapat dilihat siapa saja. Lokasi dan nama tempat tidak disertakan secara otomatis.',
    send: 'Kirim error',
    sending: 'Mengirim…',
    resend: 'Kirim lagi',
    restart: 'Mulai ulang',
    viewContents: 'Lihat yang akan dikirim',
    contents: 'Yang akan dikirim',
    sent: 'Error terkirim',
    alreadySent: 'Anda sudah mengirim error ini. Kami akan memeriksanya.',
    failTitle: 'Error tidak dapat dikirim',
    fail: {
      network: 'Periksa koneksi internet Anda, lalu kirim lagi.',
      busy: 'Saat ini ada banyak laporan. Kirim lagi dalam satu menit.',
      server: 'Ada masalah pada server. Kirim lagi nanti.',
    },
  },

  search: {
    title: 'Cari tempat',
    placeholder: 'Cari berdasarkan nama tempat',
    recent: 'Pencarian terbaru',
    removeRecent: (label) => `Hapus ${label} dari pencarian terbaru`,
    mostVisited: 'Paling sering dikunjungi',
    noMatch: 'Tidak ada tempat yang cocok',
    labelMark: 'Nama',
    summary: (n, total) => `${visits(n)} · total ${total}`,
    lastVisit: (when) => `kunjungan terakhir: ${when.toLowerCase()}`,
    recentVisits: 'Kunjungan terbaru',
    recentVisitsDesc: 'Ketuk tanggal untuk membuka linimasa hari itu',
  },

  stats: {
    title: 'Statistik',
    units: { day: 'Hari', week: 'Minggu', month: 'Bulan', year: 'Tahun' },
    unseen: (unit) => `${unit} (belum dilihat)`,
    unseenNote: (units) =>
      `Anda juga dapat melihat statistik per ${list.format(units.map((u) => u.toLowerCase()))}.`,
    prevPeriod: 'Periode sebelumnya',
    nextPeriod: 'Periode berikutnya',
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
      daysPerWeek: (v) => `${v}/minggu`,
      percentPoint: (v) => `${v} poin`,
    },
    same: 'Sama',
    change: 'Selisih',
    distance: 'Jarak',
    moveTime: 'Waktu perjalanan',
    trips: 'Perjalanan',
    placesVisited: 'Tempat dikunjungi',
    outTime: 'Waktu di luar',
    moving: 'Bergerak',
    noRecord: 'Tidak ada catatan',
    unnamedAndOther: 'Tempat tanpa nama dan lainnya',
    partlyRecorded: (elapsed, recorded) => `Hanya ${recorded} dari ${days(elapsed)} yang tercatat.`,
    placesTitle: 'Tempat',
    byDuration: 'Dari yang terlama',
    byVisits: 'Dari yang tersering',
    tapHint: 'Ketuk untuk melihat hari dan jam',
  },

  day: {
    types: {
      sparse: 'Catatan tidak cukup',
      far: 'Hari dengan perjalanan jauh',
      many: 'Hari dengan banyak tempat',
      fresh: 'Hari di tempat baru',
      still: 'Hari yang sebagian besar di satu tempat',
      ongoing: 'Hari masih berjalan',
      unusual: 'Hari yang berbeda dari biasanya',
      usual: 'Hari seperti biasa',
    },
    longest: (place, duration) =>
      parts('Di antara tempat yang diberi nama, Anda paling lama berada di ', b(place), ', selama ', b(duration), '.'),
    noNamed: parts('Anda tidak singgah di tempat yang diberi nama.'),
    moved: (n, distance) => parts('Anda melakukan ', b(trips(n)), ' dengan jarak ', b(distance), '.'),
    notMoved: parts('Anda tidak pergi ke tempat lain.'),
    kinds: { first: 'Pertama', record: 'Rekor', count: 'Jumlah', comeback: 'Kembali' },
    recordTitle: (name, value) => `${name}: ${value}`,
    mostEver: 'Tertinggi sejak Anda mulai merekam.',
    mostThisYear: 'Tertinggi sejauh ini pada tahun ini.',
    mostInYear: (year) => `Tertinggi pada ${year} sampai hari itu.`,
    mostSince: (monthDay, year) => `Tertinggi sejak ${monthDay}${year ? ` ${year}` : ''}.`,
    firstVisit: 'Kunjungan pertama Anda.',
    unnamedCount: unnamed,
    firstArea: 'Anda belum pernah singgah di sekitar sini.',
    nthVisit: (n) => `Kunjungan ke-${n}.`,
    backAfter: (n) => `Kunjungan pertama dalam ${days(n)}.`,
    cutoff: (time) => `Berdasarkan catatan sampai ${time}. Dapat berubah di akhir hari.`,
    timeline: '24 jam',
    discoveriesToday: 'Sorotan hari ini',
    discoveries: 'Sorotan hari itu',
    usualTitle: 'Berbeda dari biasanya',
    usualDesc: (isWeekend) =>
      `Garis vertikal adalah median ${isWeekend ? 'akhir pekan' : 'hari kerja'} dengan kunjungan dalam 90 hari terakhir`,
    usualDiff: (diff, isLonger) => `${diff} lebih ${isLonger ? 'lama' : 'singkat'}`,
    usualDetail: (duration, usual) => `Hari ini ${duration}, biasanya ${usual}`,
    compareToday: 'Dibandingkan dengan kemarin',
    comparePast: 'Dibandingkan dengan hari sebelumnya',
    noPrevToday: 'Tidak ada catatan kemarin, jadi hanya hari ini yang ditampilkan.',
    noPrevPast: 'Tidak ada catatan hari sebelumnya, jadi hanya hari itu yang ditampilkan.',
    bothUntil: (time) => `Kedua hari dari 0:00 sampai ${time}`,
    yesterday: 'Kemarin',
    dayBefore: 'Sebelumnya',
    thisDay: 'Hari itu',
  },

  week: {
    types: {
      sparse: 'Catatan tidak cukup',
      ongoing: 'Minggu masih berjalan',
      away: 'Seminggu jauh dari rumah',
      farWeekend: 'Perjalanan jauh di akhir pekan',
      farWeekday: 'Perjalanan jauh di hari kerja',
      far: 'Minggu dengan perjalanan jauh',
      home: 'Minggu yang sebagian besar di rumah',
      weekendOut: 'Lebih lama di luar saat akhir pekan',
      weekdayOut: 'Lebih lama di luar saat hari kerja',
      even: 'Hari kerja dan akhir pekan serupa',
    },
    longestOut: (day, duration) =>
      parts('Anda paling lama berada di luar pada hari ', b(day), ', selama ', b(duration), '.'),
    distanceShare: (distance, pct, day) =>
      parts('Anda menempuh ', b(distance), ', dan ', b(`${pct}%`), ` di antaranya pada hari ${day}.`),
    stayedIn: (names) => parts('Anda tidak pergi ke tempat lain pada hari ', b(list.format(names)), '.'),
    habit: { more: 'Lebih sering', none: 'Tidak minggu ini', less: 'Lebih jarang', same: 'Seperti biasa' },
    until: (weekday, time) => `${weekday} ${time}`,
    cutoff: (until) => `Berdasarkan catatan sampai ${until}. Dapat berubah di akhir minggu.`,
    dayDetail: (d) => `${d.out} di luar, ${trips(d.trips)} (${d.distance}), ${places(d.places)}`,
    dayDetailLine: (day, detail) => `${day}: ${detail}`,
    unknown: 'Tidak diketahui',
    none: 'Tidak ada',
    habitDetail: (usual, now) => `Biasanya ${days(usual)} seminggu, minggu ini ${days(now)}`,
    thisWeek: 'Mgg ini',
    weeksAgo: (n) => `${n} mgg lalu`,
    habitNote: '“Biasanya” adalah rata-rata 4 minggu sebelumnya.',
    timeline: 'Linimasa 7 hari',
    timelineDesc: 'Ketuk hari untuk melihat catatannya',
    split: 'Hari kerja dan akhir pekan',
    splitDesc: 'Rata-rata per hari. Waktu di luar adalah waktu jauh dari tempat Anda tidur',
    weekday: 'Hari kerja',
    weekend: 'Akhir pekan',
    difference: 'Selisih',
    splitNote: (weekdays, weekend, until) =>
      `Rata-rata dari ${int(weekdays)} hari kerja dan ${int(weekend)} hari akhir pekan, berdasarkan catatan sampai ${until}.`,
    splitEmpty: 'Ditampilkan jika ada catatan untuk minimal 3 hari kerja dan akhir pekan.',
    firstOut: 'Keluar pertama setiap hari',
    firstOutDesc: (median) =>
      `Waktu pertama kali Anda pergi setelah 4:00${median === null ? '' : `. Median hari kerja: ${median}`}`,
    habits: 'Kebiasaan per tempat',
    habitsDesc: (until) =>
      `Jumlah hari per minggu di tempat yang sering dikunjungi${until === null ? '' : `. Minggu sebelumnya juga dihitung sampai ${until}`}`,
    compare: 'Dibandingkan dengan 4 minggu terakhir',
    compareUntil: (until) => `Minggu sebelumnya juga dihitung sampai ${until}`,
    compareDesc: 'Rata-rata mingguan dari 4 minggu sebelum minggu ini',
    average: 'Rata² 4 mgg',
    daysOut: 'Hari keluar',
    prevDistances: (distances) =>
      `Jarak dalam 4 minggu sebelumnya (dari yang terlama): ${distances.join('; ')}`,
    compareEmpty: 'Ditampilkan jika minggu ini dan 4 minggu sebelumnya tercatat lengkap.',
  },

  month: {
    types: {
      ongoing: 'Bulan masih berjalan',
      sparse: 'Catatan tidak cukup',
      moved: 'Bulan pindah tempat tinggal',
      far: 'Bulan dengan perjalanan jauh',
      twoHomes: 'Bulan tinggal di dua tempat',
      manyHomes: 'Bulan tinggal di beberapa tempat',
      home: 'Bulan yang sebagian besar di rumah',
      usual: 'Bulan seperti biasa',
    },
    typeOften: (place) => `Bulan sering ke ${place}`,
    movedHome: (from, to) =>
      parts('Tempat Anda paling sering tidur berubah dari ', b(from), ' menjadi ', b(to), '.'),
    slept: (first, second) =>
      parts(
        `Anda tidur ${nights(first.nights)} di `,
        b(first.place),
        ...(second ? [` dan ${nights(second.nights)} di `, b(second.place)] : []),
        '.',
      ),
    often: (place, n) =>
      parts('Selain tempat tidur, Anda paling sering ke ', b(place), ', selama ', b(days(n)), '.'),
    top3: (distance, pct) =>
      parts(`Dari ${distance} yang ditempuh, `, b(`${pct}%`), ' terjadi hanya dalam 3 hari.'),
    keyDay: {
      farthest: 'Jarak terjauh',
      many: 'Tempat terbanyak',
      fresh: 'Tempat baru terbanyak',
      nextFarthest: 'Jarak terjauh kedua',
    },
    newPlaceCount: (n) => `${int(n)} tempat baru`,
    streakVisit: (place) => `Hari di ${place}`,
    streakSleep: (place) => `Malam di ${place}`,
    streakOut: 'Hari Anda keluar',
    streakIn: 'Hari Anda tidak keluar',
    sleptAt: (place) => `tidur di ${place}`,
    noSleep: 'tidak ada catatan tempat tidur',
    trips: (n, distance) => `${trips(n)}, ${distance}`,
    noTrips: 'tidak ada perjalanan',
    dayDetail: (monthDay, sleep, moved) => `${monthDay}: ${sleep}, ${moved}`,
    dayNoRecord: (monthDay) => `${monthDay}: tidak ada catatan`,
    dayLabel: (day, status) => `Tanggal ${day}: ${status}`,
    future: 'belum tiba',
    nights: (place, n) => `${place}: ${nights(n)}`,
    missing: (n) => `Tidak ada catatan: ${days(n)}`,
    cutoff: (monthDay) => `Berdasarkan catatan sampai ${monthDay}. Dapat berubah di akhir bulan.`,
    sleep: 'Tempat Anda tidur',
    sleepDesc: 'Posisi Anda pada 4:00. Ketuk tanggal untuk melihat catatannya',
    keyDays: 'Hari penting bulan ini',
    unnamedCount: unnamed,
    routes: 'Rute yang sering dilalui',
    routesDesc: 'Pulang pergi digabung, 3 perjalanan atau lebih',
    routesEmpty: 'Tidak ada rute yang dilalui 3 kali atau lebih.',
    regulars: 'Seberapa sering Anda pergi',
    regularsDesc: 'Tempat yang dikunjungi 4 hari atau lebih. Setiap kotak adalah satu hari',
    regularsEarly: 'Ditampilkan setelah 10 hari.',
    regularsSparse: 'Tidak dihitung karena terlalu banyak hari tanpa catatan.',
    regularsEmpty: 'Tidak ada tempat yang dikunjungi 4 hari atau lebih.',
    everyDays: (n) => `Setiap ${days(n)}`,
    visitedDays: (dates) => `Tanggal kunjungan: ${dates.join(', ')}`,
    regularDetail: (n, maxGap, prevGap) =>
      `Dikunjungi ${days(n)}, jeda terlama ${days(maxGap)}${prevGap === null ? '' : `, bulan lalu setiap ${days(prevGap)}`}`,
    streaks: 'Rentetan terpanjang',
    streaksDesc: 'Dihitung hanya dalam bulan ini',
    inARow: (n) => `${days(n)} berturut-turut`,
    streakRange: (from, to) => `${from} – ${to}`,
    newPlaces: 'Tempat baru',
    newPlacesEmpty: 'Anda tidak mengunjungi tempat baru.',
    firstVisit: (day) => `Kunjungan pertama: ${day}`,
    unnamedByDay: (items, hasMore) =>
      `${items.map((d) => `${d.monthDay}: ${d.count}`).join(', ')}${hasMore ? ', dan lainnya' : ''}`,
    compare: 'Dibandingkan dengan bulan lalu',
    compareDesc: (prev, cur) =>
      `Rata-rata hari yang tercatat (bulan lalu ${days(prev)}, bulan ini ${days(cur)})`,
    lastMonth: 'Bln lalu',
    thisMonth: 'Bln ini',
    compareEmpty: 'Ditampilkan jika kedua bulan memiliki minimal 10 hari catatan.',
    dailyDistance: 'Jarak per hari',
    dailyTrips: 'Perjalanan per hari',
    dailyPlaces: 'Tempat per hari',
    outRatio: 'Hari Anda keluar',
  },

  year: {
    title: (year) => `Ringkasan ${year}`,
    topMoved: (first, second) =>
      parts('Pada paruh kedua tahun ini, tempat Anda menghabiskan waktu terlama berubah dari ', b(first), ' menjadi ', b(second), '.'),
    goneLine: (place, n, lastDay) =>
      parts(`Anda pergi ke ${place} ${int(n)} kali, tetapi `, b(`tidak lagi sejak ${lastDay}.`)),
    busiest: (month, distance, ratio) =>
      parts('Anda paling banyak bepergian pada ', b(`${month}, ${distance}`), `. Itu ${max1(ratio)} kali rata-rata bulan lainnya.`),
    changed: (tripsPct, distancePct) =>
      parts(
        'Dibandingkan dengan tahun sebelumnya, perjalanan per hari ',
        tripsPct === null ? 'hampir sama' : b(changeWord(tripsPct)),
        ' dan jarak per hari ',
        distancePct === null ? 'hampir sama' : b(changeWord(distancePct)),
        '.',
      ),
    dailyDistance: 'Rata-rata jarak per hari',
    dailyTrips: 'Rata-rata perjalanan per hari',
    placeVisits: (name, labelCount) =>
      `Kunjungan ke ${name}${labelCount > 1 ? ` (gabungan ${places(labelCount)})` : ''}`,
    noNamed: 'Anda belum memberi nama tempat apa pun.',
    unnamedNote: (n) =>
      `Tempat tanpa nama (${visits(n)}) tidak masuk peringkat karena mencampur tempat yang berbeda.`,
    rising: 'Favorit baru',
    risingDesc: 'Tempat yang jauh lebih sering dikunjungi pada paruh kedua tahun',
    risingEmpty: 'Tidak ada tempat yang meningkat tajam.',
    risingNotReady: 'Ditampilkan jika setiap paruh tahun memiliki minimal 30 hari catatan.',
    gone: 'Tempat yang tidak lagi dikunjungi',
    goneDescNow: 'Dulu sering, tetapi tidak dikunjungi lebih dari 90 hari',
    goneDescPast: 'Dulu sering, tetapi tidak dikunjungi dalam 90 hari terakhir tahun itu',
    goneEmpty: 'Tidak ada tempat yang berhenti Anda kunjungi.',
    goneDetail: (lastDay, year, n) =>
      `Kunjungan terakhir ${lastDay}, ${visits(n)} ${year === null ? 'tahun ini' : `pada ${year}`}`,
    monthly: 'Jarak per bulan',
    monthlyDesc: 'Jarak garis lurus antara tempat yang Anda singgahi, dalam km',
    sparse: (year, months) =>
      `Pada ${year}, beberapa bulan hanya tercatat sebagian (${months.map((m) => `${m.month}: ${days(m.days)}`).join(', ')}), jadi jarak sebenarnya lebih jauh.`,
    compareNow: 'Dibandingkan dengan tahun lalu',
    comparePast: (year) => `Dibandingkan dengan ${year}`,
    compareDesc: (from, to) => `${from} – ${to} di kedua tahun`,
    compareNote: (prevYear, prevDays, year, curDays) =>
      `Rata-rata harian dibagi dengan jumlah hari yang tercatat (${prevYear}: ${days(prevDays)}, ${year}: ${days(curDays)}). Kunjungan ke tempat tanpa nama tidak termasuk dalam hitungan per tempat.`,
    compareEmpty: 'Ditampilkan jika kedua tahun memiliki minimal 30 hari catatan.',
    showTable: 'Tampilkan sebagai tabel',
    monthHead: 'Bulan',
  },
};
