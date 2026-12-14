import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { measure, useMeasureVisit } from '../../operations/measure'
import { Arrow } from '../../components/Interface'
import ChallengeEngine from '../ChallengeEngine'
import { challenges, modules } from '../content'
import { reviewSchedule, updateReview, useLabProgress } from '../progress'
import { releaseContent, seasons } from './registry'
import WorldShell from './WorldShell'

const tabs = [{ id: 'new', name: 'Новое' }, { id: 'review', name: 'Повторение' }, { id: 'seasons', name: 'Сезоны' }] as const
const date = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' })

function ReviewList() {
  const { progress } = useLabProgress()
  const [opened, setOpened] = useState<{ id: string; stage: number }>()
  const items = reviewSchedule(progress)
  const selected = modules.find((item) => item.id === opened?.id)
  const task = opened && selected ? challenges.find((item) => item.id === selected.tasks[opened.stage % selected.tasks.length]) : undefined
  return (
    <>
      <p className="world-readable">Повторение предложено через 1, 7 и 30 дней от завершения модуля. Можно вернуться к теме раньше или отложить её. Карточка знания сохранится.</p>
      {!items.length && <div className="world-panel">
        <h2>{Object.keys(progress.cards).length ? 'Запланированные повторения пройдены' : 'Пока нет тем для повторения'}</h2>
        <p>Откройте новую тему в списке модулей.</p>
        <Link className="text-link" to="/learn#modules">К модулям <Arrow /></Link>
      </div>}
      <div className="review-grid">
        {items.map(({ module, dueAt, interval, stage, lastAttempt }) => (
          <section className="world-panel" key={module.id}>
            <p className="micro">FORM REVIEW / {interval} {interval === 1 ? 'день' : 'дней'}</p>
            <h2>{module.name}</h2>
            <p>{dueAt <= Date.now() ? 'Пора закрепить тему' : `Рекомендовано с ${date.format(dueAt)}`}</p>
            {lastAttempt && <p className="micro">Последняя попытка · {date.format(new Date(lastAttempt))}</p>}
            <div className="lab-actions">
              <button type="button" className="button button-red" onClick={() => setOpened({ id: module.id, stage })}>Повторить сейчас <Arrow /></button>
              <button type="button" className="button lab-outline" onClick={() => updateReview(module.id, 'later')}>Позже</button>
            </div>
          </section>
        ))}
      </div>
      {task && opened && <section className="review-practice" aria-label="Задание для повторения">
        <ChallengeEngine key={`${opened.id}:${opened.stage}`} challenge={task} embedded review={opened} />
        <button type="button" className="text-link" onClick={() => setOpened(undefined)}>Закрыть повторение</button>
      </section>}
    </>
  )
}

export default function Releases() {
  useMeasureVisit('releases')
  const [query, setQuery] = useSearchParams()
  const active = tabs.find((tab) => tab.id === query.get('tab')) ?? tabs[0]
  return (
    <WorldShell section="/learn/releases" title="Выпуски." caption="Новые материалы, повторение пройденных тем и главы FORM LAB.">
      <div className="world-tabs" role="group" aria-label="Разделы выпусков">
        {tabs.map((tab) => <button type="button" key={tab.id} aria-pressed={active.id === tab.id} onClick={() => setQuery(tab.id === 'new' ? {} : { tab: tab.id }, { preventScrollReset: true })}>{tab.name}</button>)}
      </div>
      <div className="world-tab-body" key={active.id}>
        {active.id === 'new' && <ul className="world-editorial-list">
          {releaseContent.filter((item) => Date.parse(item.publishedAt) <= Date.now()).map((item) => <li key={item.id}><Link to={item.href} onClick={() => measure('release_open', item.id)}>
            <span className="micro">{item.type}<br /><time dateTime={item.publishedAt}>{date.format(new Date(item.publishedAt))}</time></span><div><h2>{item.title}</h2><p>{item.detail}</p></div><Arrow direction="diagonal" />
          </Link></li>)}
        </ul>}
        {active.id === 'review' && <ReviewList />}
        {active.id === 'seasons' && <div className="season-grid">
          {seasons.map((season) => season.state === 'published' ? <section key={season.id} className="season-current">
            <p className="micro">SEASON {season.id} / Открыт</p><h2 className="display">{season.title}.</h2><p>Четыре предмета и четыре темы о цифровом рубле.</p>
            <Link className="button button-light" to={season.href}>К модулям <Arrow /></Link>
          </section> : <section key={season.id} className="season-next"><p className="micro">SEASON {season.id}</p><h2>NOT REVEALED</h2><p>Следующая глава</p></section>)}
        </div>}
      </div>
    </WorldShell>
  )
}
