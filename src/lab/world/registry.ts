export const worldLinks = [
  { path: '/learn/releases', title: 'Выпуски', name: 'RELEASES', detail: 'Новые материалы, повторение и сезоны.' },
  { path: '/learn/decode', title: 'Принты', name: 'DECODE', detail: 'Разберите знаки на лицевой и обратной стороне изделий.' },
  { path: '/learn/simulator', title: 'Симуляторы', name: 'SIMULATOR', detail: 'Проверьте решения на условных платежах.' },
  { path: '/learn/city', title: 'Карта города', name: 'FORM CITY', detail: 'Четыре исследования в Нижнем Новгороде.' },
  { path: '/learn/archive', title: 'Архив', name: 'FORM ARCHIVE', detail: 'Карточки знания и артефакты исследований.' },
] as const

export const decodeIds = ['bez-tela', 'ravenstvo', 'hranilishche', 'ne-kripta'] as const
export const scenarioIds = ['top-up', 'payment', 'qr', 'call', 'flow', 'compare'] as const
export const scenarioNames: Record<typeof scenarioIds[number], string> = {
  'top-up': 'Пополнение кошелька',
  payment: 'Проверьте платёж',
  qr: 'Подозрительный QR',
  call: 'Срочный звонок',
  flow: 'Путь денег',
  compare: 'Сравните инструменты',
}
export const seasons = [
  { id: '001', state: 'published', title: 'Вне материи', href: '/learn#modules' },
  { id: '002', state: 'unrevealed' },
  { id: '003', state: 'unrevealed' },
  { id: '004', state: 'unrevealed' },
] as const
export const reviewIntervals = [1, 7, 30] as const
export const day = 86_400_000

export const places = [
  { id: 'kremlin', name: 'Кремль', index: '01', topic: 'История и формы денег', detail: 'Деньги меняли представление вместе с городом. Различите монету, деньги на счёте и цифровой рубль.', activity: 'forms-sort', href: '/learn/challenges/forms-sort?city=kremlin', x: 510, y: 112 },
  { id: 'fair', name: 'Ярмарка', index: '02', topic: 'Торговля и платежи', detail: 'В ярмарочном городе важен обмен. Проверьте сумму и получателя на учебном платеже.', activity: 'payment', href: '/learn/simulator/payment?city=fair', x: 191, y: 255 },
  { id: 'warehouses', name: 'Пакгаузы', index: '03', topic: 'Цифровая трансформация', detail: 'Исторические конструкции получили новое назначение. Посмотрите, что меняется при переходе денег в цифровую форму.', activity: 'flow', href: '/learn/simulator/flow?city=warehouses', x: 206, y: 116 },
  { id: 'city', name: 'Городская среда', index: '04', topic: 'Финансовая безопасность', detail: 'В повседневных ситуациях проверка важнее скорости. Разберите подозрительный QR-код.', activity: 'qr', href: '/learn/simulator/qr?city=city', x: 515, y: 283 },
] as const

export const releaseContent = [
  { id: 'world', type: 'FORM RELEASE', title: 'Принт как интерфейс', detail: 'Рассмотрите символы коллекции на самих изделиях.', href: '/learn/decode', publishedAt: '2026-12-12' },
  { id: 'fact', type: 'FORM DAILY', title: 'Один рубль сохраняет номинал', detail: 'Короткий факт и упражнение с тремя суммами.', href: '/learn/challenges/equal-value', publishedAt: '2026-12-12' },
  { id: 'practice', type: 'WEEKLY CHALLENGE', title: 'Платёж под проверкой', detail: 'Соберите порядок действий и затем проверьте учебного получателя.', href: '/learn/simulator/payment', publishedAt: '2026-12-12' },
  { id: 'season', type: 'FORM SEASON', title: 'Вне материи', detail: 'Первая глава об одной валюте в трёх формах.', href: '/learn#modules', publishedAt: '2026-12-12' },
  { id: 'drop', type: 'DROP', title: 'Коллекция 001', detail: 'Четыре предмета, с которых начался FORM LAB.', href: '/#drop', publishedAt: '2026-12-12' },
] as const

export const worldAwardIds = ['payment-fieldwork', 'city-001', 'season-001', 'review-001'] as const
export type WorldAwardId = typeof worldAwardIds[number]
export const worldAwards: Record<WorldAwardId, { number: string; kind: string; title: string; mark: string; note: string }> = {
  'payment-fieldwork': { number: '005', kind: 'CHALLENGE', title: 'Проверка платежа', mark: '↔', note: 'Решите «Соберите платёж» и завершите учебный платёж.' },
  'city-001': { number: '006', kind: 'CITY', title: 'Исследователь города', mark: '⌂', note: 'Выполните четыре исследования FORM CITY.' },
  'season-001': { number: '007', kind: 'SEASON', title: 'Вне материи', mark: '001', note: 'Завершите четыре модуля и получите карточки CHALLENGE и CITY.' },
  'review-001': { number: '008', kind: 'SPECIAL EDITION', title: 'Форма памяти', mark: '↻', note: 'Верно выполните первое повторение завершённой темы.' },
}

export function worldResume(path: string) {
  const clean = path.split('?')[0]
  if (worldLinks.some((link) => link.path === clean)) return true
  const parts = clean.split('/')
  return parts.length === 4 && parts[1] === 'learn' && (
    (parts[2] === 'decode' && (decodeIds as readonly string[]).includes(parts[3])) ||
    (parts[2] === 'simulator' && (scenarioIds as readonly string[]).includes(parts[3]))
  )
}
