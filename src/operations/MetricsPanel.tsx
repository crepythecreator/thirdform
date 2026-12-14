import { useState } from 'react'
import { useOperations } from './api'
import type { Metrics } from './api'

const pct = new Intl.NumberFormat('ru-RU', { style: 'percent', maximumFractionDigits: 1 })
const percent = (value: number | null | undefined) => value == null ? '—' : pct.format(value)
const names: Record<string, string> = {
  module_started: 'Модуль открыт', module_completed: 'Модуль завершён', first_attempt: 'Первая попытка',
  pre: 'До изучения', post: 'После изучения', review: 'Повторение', active_time: 'Интервал активности',
  format_view: 'Формат открыт', release_open: 'Выпуск открыт', card_awarded: 'Выдана карточка знания',
  qr_open: 'Открытие QR', activation_success: 'Паспорт активирован', benefit_used: 'Запрошена награда',
  reward_redeemed: 'Промокод погашен',
}
const formats: Record<string, string> = {
  article: 'Статья', module: 'Модуль', challenge: 'Задание', decode: 'Принт', simulator: 'Симулятор', city: 'Город',
  releases: 'Выпуски', archive: 'Архив', route: 'Маршрут', editorial: 'Редакционные публикации',
}

export default function MetricsPanel() {
  const [refresh, setRefresh] = useState(0)
  const result = useOperations<Metrics>('metrics', refresh)
  const summary = result?.data?.summary
  const values = [
    ['Завершение модулей', percent(summary?.completion)], ['Верно с первой попытки', percent(summary?.first)],
    ['Прирост знаний', summary?.gain.rate == null ? '—' : `${(summary.gain.rate * 100).toLocaleString('ru-RU', { maximumFractionDigits: 1, signDisplay: 'exceptZero' })} п. п.`],
    ['D7', percent(summary?.d7)], ['D30', percent(summary?.d30)],
    ['Активное время', summary?.active == null ? '—' : `${Math.round(summary.active / 60)} мин`],
  ]
  return <section aria-labelledby="metrics-title" className="ops-metrics">
    <header className="ops-workbar"><h2 className="display" id="metrics-title">Качество обучения.</h2><button type="button" className="button lab-outline" onClick={() => setRefresh(refresh + 1)}>Обновить</button></header>
    {!result && <p role="status">Загружаем измерения…</p>}
    {result?.error && <p role="alert">{result.error}</p>}
    {result?.data && <p role="status">{result.data.enabled ? `События с согласия посетителей. Хранение до ${result.data.retention} дней.` : 'Сбор выключен. Данных пока нет.'}</p>}
    <dl className="ops-metric-grid" key={refresh}>{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <p>Прирост считается по совпадающему понятию и паре ответов до и после. D7 и D30 показывают возврат в соответствующий календарный день UTC после дня первой активности с согласием. В расчёт входят когорты с завершившимся днём наблюдения.</p>
    <div className="ops-metric-detail">
      <section><h3>Запоминание</h3><dl className="ops-data-list">{[1, 7, 30].map((interval) => <div key={interval}><dt>Окно {interval} дн.</dt><dd>{percent(summary?.review.find((item) => item.interval === interval)?.rate)}</dd></div>)}</dl></section>
      <section><h3>Форматы</h3><dl className="ops-data-list">{Object.entries(formats).map(([id, label]) => <div key={id}><dt>{label}</dt><dd>{summary?.formats.find(({ content }) => content === id)?.count ?? '—'}</dd></div>)}</dl></section>
      <section><h3>События</h3><dl className="ops-data-list">{Object.entries(names).map(([id, label]) => <div key={id}><dt>{label}</dt><dd>{summary?.names.find(({ name }) => name === id)?.count ?? '—'}</dd></div>)}</dl></section>
    </div>
  </section>
}
