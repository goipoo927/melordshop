export type AppLanguage = 'en' | 'ru' | 'uz' | 'es' | 'de' | 'fr';

export const LANGUAGE_STORAGE_KEY = 'boredhumans_v2_lang';

export const SUPPORTED_LANGUAGES: Array<{ code: AppLanguage; label: string; native: string }> = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'ru', label: 'Russian', native: 'Русский' },
  { code: 'uz', label: 'Uzbek', native: 'Oʻzbekcha' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'fr', label: 'French', native: 'Français' },
];

export const CATEGORY_TRANSLATIONS: Record<AppLanguage, Record<string, string>> = {
  en: {},
  ru: {
    All: 'Все',
    'Physics and Simulations': 'Физика и симуляции',
    'AI Games': 'ИИ и игры',
    'AI Image Studio': 'Фотостудия ИИ',
    'YouTube and Media Discovery': 'Видео и медиа',
    'AI Chat and Characters': 'ИИ-чат и персонажи',
    'AI Writing': 'Тексты и сценарии',
    'AI Video Tools': 'ИИ Видео-студия',
    'AI Music and Audio': 'Музыка и аудио',
    'AI Education': 'Обучение и тесты',
    'AI Productivity': 'Продуктивность ИИ',
    'AI Experiments': 'Эксперименты ИИ',
    'Creative Generators': 'Креативные генераторы',
    'Fun and Entertainment': 'Юмор и развлечения',
    'Developer Tools': 'Инструменты кода',
    'Random Generators': 'Случайные генераторы',
  },
  uz: {
    All: 'Barchasi',
    'Physics and Simulations': 'Fizika va simulyatsiya',
    'AI Games': 'AI Oʻyinlar',
    'AI Image Studio': 'AI Rasm Studiyasi',
    'YouTube and Media Discovery': 'Video va Media',
    'AI Chat and Characters': 'AI Suhbat va Rollar',
    'AI Writing': 'Matn va Hikoya',
    'AI Video Tools': 'AI Video Vositalar',
    'AI Music and Audio': 'Musiqa va Audio',
    'AI Education': 'Taʼlim va Testlar',
    'AI Productivity': 'Samaradorlik',
    'AI Experiments': 'AI Tajribalar',
    'Creative Generators': 'Ijodiy Generatorlar',
    'Fun and Entertainment': 'Koʻngilochar',
    'Developer Tools': 'Dasturchi Vositalari',
    'Random Generators': 'Tasodifiy Generatorlar',
  },
  es: {
    All: 'Todo',
    'Physics and Simulations': 'Física y Simulaciones',
    'AI Games': 'Juegos IA',
    'AI Image Studio': 'Estudio de Imagen IA',
    'YouTube and Media Discovery': 'Video y Descubrimiento',
    'AI Chat and Characters': 'Chat y Personajes IA',
    'AI Writing': 'Escritura IA',
    'AI Video Tools': 'Herramientas de Video IA',
    'AI Music and Audio': 'Música y Audio IA',
    'AI Education': 'Educación IA',
    'AI Productivity': 'Productividad IA',
    'AI Experiments': 'Experimentos IA',
    'Creative Generators': 'Generadores Creativos',
    'Fun and Entertainment': 'Humor y Ocio',
    'Developer Tools': 'Herramientas Dev',
    'Random Generators': 'Generadores al Azar',
  },
  de: {
    All: 'Alle',
    'Physics and Simulations': 'Physik & Simulation',
    'AI Games': 'KI-Spiele',
    'AI Image Studio': 'KI-Bildstudio',
    'YouTube and Media Discovery': 'Video & Medien',
    'AI Chat and Characters': 'KI-Chat & Rollen',
    'AI Writing': 'KI-Text & Story',
    'AI Video Tools': 'KI-Videotools',
    'AI Music and Audio': 'Musik & Audio',
    'AI Education': 'Bildung & Quiz',
    'AI Productivity': 'Produktivität',
    'AI Experiments': 'KI-Experimente',
    'Creative Generators': 'Kreativ-Generatoren',
    'Fun and Entertainment': 'Spaß & Unterhaltung',
    'Developer Tools': 'Entwickler-Tools',
    'Random Generators': 'Zufallsgeneratoren',
  },
  fr: {
    All: 'Tout',
    'Physics and Simulations': 'Physique & Simulation',
    'AI Games': 'Jeux IA',
    'AI Image Studio': 'Studio Image IA',
    'YouTube and Media Discovery': 'Vidéo & Découverte',
    'AI Chat and Characters': 'Chat & Personnages IA',
    'AI Writing': 'Écriture IA',
    'AI Video Tools': 'Outils Vidéo IA',
    'AI Music and Audio': 'Musique & Audio',
    'AI Education': 'Éducation IA',
    'AI Productivity': 'Productivité IA',
    'AI Experiments': 'Expériences IA',
    'Creative Generators': 'Générateurs Créatifs',
    'Fun and Entertainment': 'Divertissement',
    'Developer Tools': 'Outils Dev',
    'Random Generators': 'Aléatoire',
  },
};

export interface UiDictionary {
  navDirectory: string;
  navGames: string;
  navStudio: string;
  navSaved: string;
  navAccount: string;
  signInUp: string;
  askAssistant: string;
  settings: string;
  heroEyebrow: string;
  heroTitleMidnight: string;
  heroTitleEditorial: string;
  heroSubtitleMidnight: string;
  heroSubtitleEditorial: string;
  variantMidnight: string;
  variantEditorial: string;
  surpriseMe: string;
  sandLabPro: string;
  recentLabel: string;
  searchPlaceholder: string;
  quickJump: string;
  sortFeatured: string;
  sortPopular: string;
  sortAlpha: string;
  sortCategory: string;
  favorites: string;
  starredOnly: string;
  featuredStudios: string;
  arcadeShowcase: string;
  viewAllGames: string;
  showingTools: string;
  showAll: string;
  collapseTop: string;
  tryItNow: string;
  openTool: string;
  backToDirectory: string;
  nextRandomTool: string;
  relatedExperiments: string;
  replayIntro: string;
  skipIntro: string;
  enterPlatform: string;
  introBadge: string;
  heroHint: string;
  offlineBanner: string;
  installApp: string;
  installIOS: string;
  installedBadge: string;
  settingsTitle: string;
  settingsSubtitle: string;
  languageLabel: string;
  themeLabel: string;
  offlineReadyLabel: string;
  offlineReadyDesc: string;
  close: string;
  savedTitle: string;
  savedEmpty: string;
  delete: string;
  watchHere: string;
  saveOffline: string;
  savedOffline: string;
  download: string;
  offlineVaultTab: string;
  watchlistTab: string;
  discoverTab: string;
  importVideoFile: string;
  cacheVideoUrl: string;
  playOffline: string;
  chessCoachTitle: string;
  chessCoachHint: string;
  chessHideHint: string;
  chessEvalLabel: string;
  chessCustomElo: string;
  splitView: string;
  splitWorkspace: string;
  scratchpad: string;
  searchesLabel: string;
  noToolsMatched: string;
  showAllTools: string;
  openAlongside: string;
  launchSplit: string;
  swapPanes: string;
  exitSplit: string;
}

const EN_DICT: UiDictionary = {
  navDirectory: 'Directory',
  navGames: 'AI Games',
  navStudio: 'Picture Studio',
  navSaved: 'Saved',
  navAccount: 'Account',
  signInUp: 'Sign In / Sign Up',
  askAssistant: 'Melord AI',
  settings: 'Settings',
  heroEyebrow: 'Tools · Categories · Offline PWA Ready',
  heroTitleMidnight: 'Interactive AI Toys, Games & Creative Studios',
  heroTitleEditorial: 'Curated AI Playground, Built for Curious Minds',
  heroSubtitleMidnight:
    'Simulate 57 interacting materials in Falling Sand Pro, generate artwork and edit layers in Picture Studio, play Chess & arcade boards, or watch & archive videos offline.',
  heroSubtitleEditorial:
    'Explore the Midnight Arcade or this daylight Editorial Lab — every simulator, creative studio, game engine, and offline lab runs right here.',
  variantMidnight: 'Midnight Arcade',
  variantEditorial: 'Editorial Lab',
  surpriseMe: 'Surprise Me',
  sandLabPro: 'Sand Lab Pro',
  recentLabel: 'Recent:',
  searchPlaceholder: 'Search tools by name, tag, or capability...',
  quickJump: '⌘K · AI Router',
  sortFeatured: 'Sort: Featured',
  sortPopular: 'Sort: Popular',
  sortAlpha: 'Sort: A–Z',
  sortCategory: 'Sort: Category',
  favorites: 'Favorites',
  starredOnly: 'Starred Tools Only',
  featuredStudios: 'Featured Studios & Labs',
  arcadeShowcase: 'Arcade & AI Games Showcase',
  viewAllGames: 'View all games',
  showingTools: 'Showing',
  showAll: 'Show All',
  collapseTop: 'Collapse to Top',
  tryItNow: 'Try it now',
  openTool: 'Open Tool',
  backToDirectory: 'Back to Directory',
  nextRandomTool: 'Next Random Tool',
  relatedExperiments: 'Related Experiments',
  replayIntro: 'Replay 3D Intro',
  skipIntro: 'Skip Intro',
  enterPlatform: 'Enter Platform',
  introBadge: 'Singularity Core · Move Pointer to Steer',
  heroHint: 'Interactive Black Hole · Click to Launch Sand Lab',
  offlineBanner: 'Offline Mode — Cached tools, games & offline videos remain ready.',
  installApp: 'Install Offline App',
  installIOS: 'Install on iOS',
  installedBadge: 'Installed as Offline App',
  settingsTitle: 'Platform Settings & Offline',
  settingsSubtitle: 'Switch site language, theme variant, or install for offline use.',
  languageLabel: 'Site Language / Translation',
  themeLabel: 'Visual Theme Variant',
  offlineReadyLabel: 'Offline PWA & Local Media Cache',
  offlineReadyDesc:
    'Static tools, Falling Sand, Chess/Checkers, Arcade games, and videos saved in your Offline Library work without internet.',
  close: 'Close',
  savedTitle: 'Saved Creations',
  savedEmpty: 'No saved creations yet',
  delete: 'Delete',
  watchHere: 'Watch Here',
  saveOffline: 'Save Offline',
  savedOffline: 'Saved Offline',
  download: 'Download',
  offlineVaultTab: 'Offline Library',
  watchlistTab: 'Watchlist',
  discoverTab: 'Video Discovery Studio',
  importVideoFile: 'Import Video File (.mp4 / .webm)',
  cacheVideoUrl: 'Save Direct Video URL Offline',
  playOffline: 'Play Offline',
  chessCoachTitle: 'Coach / Bot ELO (Chess.com style)',
  chessCoachHint: 'Coach Hint',
  chessHideHint: 'Hide Hint',
  chessEvalLabel: 'Position Eval',
  chessCustomElo: 'Custom ELO',
  splitView: 'Split View',
  splitWorkspace: 'Split Workspace',
  scratchpad: 'Scratchpad',
  searchesLabel: 'Searches:',
  noToolsMatched: 'No tools matched your current filter.',
  showAllTools: 'Show All Tools',
  openAlongside: 'Open Alongside Another Studio',
  launchSplit: 'Launch Split',
  swapPanes: 'Swap Panes',
  exitSplit: 'Exit Split',
};

const TRANSLATIONS: Record<AppLanguage, UiDictionary> = {
  en: EN_DICT,
  ru: {
    navDirectory: 'Каталог',
    navGames: 'ИИ Игры',
    navStudio: 'Фотостудия',
    navSaved: 'Сохранённое',
    navAccount: 'Аккаунт',
    signInUp: 'Войти / Регистрация',
    askAssistant: 'Melord ИИ',
    settings: 'Настройки',
    heroEyebrow: 'Инструменты · Категории · Оффлайн-режим PWA',
    heroTitleMidnight: 'Интерактивные ИИ-инструменты, Игры и 3D-лаборатория',
    heroTitleEditorial: 'Кураторская ИИ-площадка для творческих идей',
    heroSubtitleMidnight:
      'Симулятор песка с 57 материалами, Фотостудия ИИ, Шахматы с выбором ELO как на Chess.com, аркады, поиск видео и оффлайн-библиотека.',
    heroSubtitleEditorial:
      'Переключайтесь между ночной и светлой темами — все симуляторы, игры, генераторы и оффлайн-инструменты работают прямо в браузере.',
    variantMidnight: 'Тёмная студия',
    variantEditorial: 'Светлая тема',
    surpriseMe: 'Случайный инструмент',
    sandLabPro: 'Песок Про',
    recentLabel: 'Недавние:',
    searchPlaceholder: 'Поиск инструментов по названию, тегу или задаче...',
    quickJump: '⌘K · ИИ-Роутер',
    sortFeatured: 'Сортировка: Избранные',
    sortPopular: 'Сортировка: Популярные',
    sortAlpha: 'Сортировка: А–Я',
    sortCategory: 'Сортировка: Категории',
    favorites: 'Избранное',
    starredOnly: 'Только избранные',
    featuredStudios: 'Главные студии и лаборатории',
    arcadeShowcase: 'Витрина Игр и Аркад',
    viewAllGames: 'Смотреть все игры',
    showingTools: 'Показано',
    showAll: 'Показать все',
    collapseTop: 'Свернуть до',
    tryItNow: 'Открыть',
    openTool: 'Запустить',
    backToDirectory: 'Назад в каталог',
    nextRandomTool: 'Следующий случайный',
    relatedExperiments: 'Похожие эксперименты',
    replayIntro: 'Повторить 3D Интро',
    skipIntro: 'Пропустить',
    enterPlatform: 'Войти на платформу',
    introBadge: '3D Космический вход · Двигайте курсор',
    heroHint: '3D Сцена · Нажмите для запуска Песка Про',
    offlineBanner: 'Оффлайн-режим — игры, инструменты и скачанные видео доступны без сети.',
    installApp: 'Установить приложение',
    installIOS: 'Установить на iOS',
    installedBadge: 'Установлено оффлайн',
    settingsTitle: 'Настройки и перевод сайта',
    settingsSubtitle: 'Выберите язык интерфейса, тему оформления и установите сайт оффлайн.',
    languageLabel: 'Язык интерфейса / Перевод сайта',
    themeLabel: 'Тема оформления',
    offlineReadyLabel: 'Оффлайн-режим (PWA) и локальное видео',
    offlineReadyDesc:
      'Игры (Шахматы, Шашки, Песок), генераторы и сохранённые в оффлайн-библиотеку видео работают даже без интернета.',
    close: 'Закрыть',
    savedTitle: 'Сохранённые работы',
    savedEmpty: 'Пока нет сохранённых работ',
    delete: 'Удалить',
    watchHere: 'Смотреть здесь',
    saveOffline: 'Сохранить оффлайн',
    savedOffline: 'В оффлайне',
    download: 'Скачать',
    offlineVaultTab: 'Оффлайн видео',
    watchlistTab: 'Смотреть позже',
    discoverTab: 'Поиск видео',
    importVideoFile: 'Загрузить видео с устройства (.mp4 / .webm)',
    cacheVideoUrl: 'Сохранить прямую ссылку видео оффлайн',
    playOffline: 'Смотреть оффлайн',
    chessCoachTitle: 'Выбор ELO тренера / бота (как на Chess.com)',
    chessCoachHint: 'Подсказка тренера',
    chessHideHint: 'Скрыть подсказку',
    chessEvalLabel: 'Оценка позиции',
    chessCustomElo: 'Свой ELO',
    splitView: 'Два экрана',
    splitWorkspace: 'Разделить экран',
    scratchpad: 'Заметки',
    searchesLabel: 'Запросы:',
    noToolsMatched: 'По вашему запросу ничего не найдено.',
    showAllTools: 'Показать все инструменты',
    openAlongside: 'Открыть рядом с другой студией',
    launchSplit: 'Открыть пару',
    swapPanes: 'Поменять местами',
    exitSplit: 'Закрыть сплит',
  },
  uz: {
    navDirectory: 'Katalog',
    navGames: 'AI Oʻyinlar',
    navStudio: 'Rasm Studiyasi',
    navSaved: 'Saqlanganlar',
    navAccount: 'Hisob',
    signInUp: 'Kirish / Roʻyxatdan oʻtish',
    askAssistant: 'Melord AI',
    settings: 'Sozlamalar',
    heroEyebrow: 'Vositalar · Toifalar · Oflayn PWA',
    heroTitleMidnight: 'Interaktiv AI Vositalar, Oʻyinlar va 3D Laboratoriya',
    heroTitleEditorial: 'Qiziquvchan Onglar Uchun AI Maydonchasi',
    heroSubtitleMidnight:
      '57 ta modda bilan Qum Simulyatori, Rasm Studiyasi, Chess.com uslubidagi ELO Shaxmat va oflayn video kutubxonasi.',
    heroSubtitleEditorial:
      'Tungi yoki yorugʻ mavzuni tanlang — barcha oʻyinlar, simulyatorlar va oflayn vositalar shu yerda ishlaydi.',
    variantMidnight: 'Tungi Rejim',
    variantEditorial: 'Yorugʻ Rejim',
    surpriseMe: 'Tasodifiy vosita',
    sandLabPro: 'Qum Lab Pro',
    recentLabel: 'Oxirgilari:',
    searchPlaceholder: 'Nomi yoki vazifasi boʻyicha qidirish...',
    quickJump: '⌘K · AI Yoʻnalish',
    sortFeatured: 'Saralash: Tavsiya',
    sortPopular: 'Saralash: Ommabop',
    sortAlpha: 'Saralash: A–Z',
    sortCategory: 'Saralash: Toifa',
    favorites: 'Sevimlilar',
    starredOnly: 'Faqat sevimlilar',
    featuredStudios: 'Asosiy Studiyalar',
    arcadeShowcase: 'Oʻyinlar Vitrinasi',
    viewAllGames: 'Barcha oʻyinlar',
    showingTools: 'Koʻrsatilmoqda',
    showAll: 'Barchasini koʻrsatish',
    collapseTop: 'Qisqartirish',
    tryItNow: 'Ochish',
    openTool: 'Ishga tushirish',
    backToDirectory: 'Katalogga qaytish',
    nextRandomTool: 'Keyingi tasodifiy',
    relatedExperiments: 'Oʻxshash vositalar',
    replayIntro: '3D Kirishni koʻrish',
    skipIntro: 'Oʻtkazish',
    enterPlatform: 'Platformaga kirish',
    introBadge: '3D Fazoviy kirish · Kursorni harakatlantiring',
    heroHint: '3D Sahna · Qum Labni ochish uchun bosing',
    offlineBanner: 'Oflayn rejim — oʻyinlar va saqlangan videolar internetsiz ishlaydi.',
    installApp: 'Ilovani oʻrnatish',
    installIOS: 'iOS da oʻrnatish',
    installedBadge: 'Oflayn ilova oʻrnatilgan',
    settingsTitle: 'Sayt sozlamalari va til',
    settingsSubtitle: 'Tilni, mavzuni oʻzgartiring yoki oflayn foydalanish uchun oʻrnating.',
    languageLabel: 'Sayt tili / Tarjima',
    themeLabel: 'Mavzu uslubi',
    offlineReadyLabel: 'Oflayn PWA va Video Xotira',
    offlineReadyDesc:
      'Oʻyinlar, Qum laboratoriyasi va oflayn videolaringiz internet oʻchganda ham ishlaydi.',
    close: 'Yopish',
    savedTitle: 'Saqlangan ishlar',
    savedEmpty: 'Hozircha saqlangan ishlar yoʻq',
    delete: 'Oʻchirish',
    watchHere: 'Shu yerda koʻrish',
    saveOffline: 'Oflayn saqlash',
    savedOffline: 'Oflaynda bor',
    download: 'Yuklab olish',
    offlineVaultTab: 'Oflayn video',
    watchlistTab: 'Saqlanganlar',
    discoverTab: 'Video Qidiruv',
    importVideoFile: 'Qurilmadan video yuklash (.mp4 / .webm)',
    cacheVideoUrl: 'Toʻgʻridan-toʻgʻri video havolasini saqlash',
    playOffline: 'Oflayn ijro etish',
    chessCoachTitle: 'Murabbiy / Bot ELO tanlash (Chess.com uslubida)',
    chessCoachHint: 'Murabbiy maslahati',
    chessHideHint: 'Maslahatni yopish',
    chessEvalLabel: 'Pozitsiya bahosi',
    chessCustomElo: 'Maxsus ELO',
    splitView: 'Ikki oyna',
    splitWorkspace: 'Oynani boʻlish',
    scratchpad: 'Qaydlar',
    searchesLabel: 'Qidiruvlar:',
    noToolsMatched: 'Soʻrov boʻyicha vositalar topilmadi.',
    showAllTools: 'Barcha vositalar',
    openAlongside: 'Yonma-yon studiya bilan ochish',
    launchSplit: 'Birga ochish',
    swapPanes: 'Almashtirish',
    exitSplit: 'Boʻlishni yopish',
  },
  es: {
    ...EN_DICT,
    navDirectory: 'Directorio',
    navGames: 'Juegos IA',
    navStudio: 'Estudio Imagen',
    navSaved: 'Guardados',
    navAccount: 'Cuenta',
    signInUp: 'Iniciar sesión',
    askAssistant: 'Melord IA',
    settings: 'Ajustes',
    heroEyebrow: 'Herramientas IA · Juegos · Offline PWA',
    surpriseMe: 'Sorpréndeme',
    backToDirectory: 'Volver al directorio',
    nextRandomTool: 'Siguiente aleatorio',
    replayIntro: 'Repetir Intro 3D',
    skipIntro: 'Saltar Intro',
    enterPlatform: 'Entrar',
    offlineBanner: 'Modo sin conexión — Juegos y videos offline listos.',
    installApp: 'Instalar App Offline',
    settingsTitle: 'Ajustes e Idioma',
    languageLabel: 'Idioma del sitio',
    watchHere: 'Ver aquí',
    saveOffline: 'Guardar Offline',
    download: 'Descargar',
    offlineVaultTab: 'Biblioteca Offline',
    chessCoachTitle: 'ELO Entrenador / Bot (estilo Chess.com)',
    chessCoachHint: 'Pista del Entrenador',
    chessEvalLabel: 'Evaluación',
  },
  de: {
    ...EN_DICT,
    navDirectory: 'Katalog',
    navGames: 'KI-Spiele',
    navStudio: 'Bildstudio',
    navSaved: 'Gespeichert',
    navAccount: 'Konto',
    signInUp: 'Anmelden / Konto',
    askAssistant: 'Melord KI',
    settings: 'Einstellungen',
    heroEyebrow: 'KI-Tools · Spiele · Offline-PWA',
    surpriseMe: 'Zufallstool',
    backToDirectory: 'Zurück zum Katalog',
    nextRandomTool: 'Nächstes Zufallstool',
    replayIntro: '3D Intro wiederholen',
    skipIntro: 'Überspringen',
    enterPlatform: 'Starten',
    offlineBanner: 'Offline-Modus — Spiele & gespeicherte Videos verfügbar.',
    installApp: 'Offline-App installieren',
    settingsTitle: 'Einstellungen & Sprache',
    languageLabel: 'Seitensprache',
    watchHere: 'Hier ansehen',
    saveOffline: 'Offline sichern',
    download: 'Herunterladen',
    offlineVaultTab: 'Offline-Mediathek',
    chessCoachTitle: 'Trainer / Bot ELO (Chess.com Stil)',
    chessCoachHint: 'Trainer-Tipp',
    chessEvalLabel: 'Bewertung',
  },
  fr: {
    ...EN_DICT,
    navDirectory: 'Catalogue',
    navGames: 'Jeux IA',
    navStudio: 'Studio Image',
    navSaved: 'Enregistrés',
    navAccount: 'Compte',
    signInUp: 'Connexion / Compte',
    askAssistant: 'Melord IA',
    settings: 'Paramètres',
    heroEyebrow: 'Outils IA · Jeux · Hors-ligne PWA',
    surpriseMe: 'Surprenez-moi',
    backToDirectory: 'Retour au catalogue',
    nextRandomTool: 'Outil aléatoire',
    replayIntro: 'Rejouer Intro 3D',
    skipIntro: 'Passer',
    enterPlatform: 'Entrer',
    offlineBanner: 'Mode hors-ligne — Jeux et vidéos hors-ligne disponibles.',
    installApp: 'Installer en Hors-ligne',
    settingsTitle: 'Paramètres et Langue',
    languageLabel: 'Langue du site',
    watchHere: 'Regarder ici',
    saveOffline: 'Sauver hors-ligne',
    download: 'Télécharger',
    offlineVaultTab: 'Vidéos hors-ligne',
    chessCoachTitle: 'ELO Coach / Bot (style Chess.com)',
    chessCoachHint: 'Indice du Coach',
    chessEvalLabel: 'Évaluation',
  },
};

export function getTranslations(lang: AppLanguage): UiDictionary {
  return TRANSLATIONS[lang] ?? EN_DICT;
}

export function translateCategory(category: string, lang: AppLanguage): string {
  if (lang === 'en') return category;
  return CATEGORY_TRANSLATIONS[lang]?.[category] ?? category;
}

export function loadStoredLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY) as AppLanguage | null;
    if (saved && saved in TRANSLATIONS) return saved;
  } catch {
    // ignore
  }
  return 'en';
}

export function persistLanguage(lang: AppLanguage): void {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
  } catch {
    // ignore
  }
}
