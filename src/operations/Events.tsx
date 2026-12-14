import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { JournalShell } from '../pages/JournalShell'
import { useOperations } from './api'
import type { Entry, Mode } from './api'
import { StoryRenderer } from './StoryRenderer'
import './operations.css'

const concepts = [
  { id: 'exhibition', name: 'Выставка и спецпревью', mark: '01', graphic: '/images/kremlin.svg', copy: 'От эскиза к изделию. Показать, как символ рубля становится линией, принтом и физическим предметом коллекции.' },
  { id: 'installation', name: 'Образовательная инсталляция', mark: '02', graphic: '/images/strelka.svg', copy: 'Пройти путь одной суммы через три формы рубля. В пространстве этот путь можно увидеть и собрать самому.' },
  { id: 'talk', name: 'Презентации и встречи', mark: '03', graphic: '/images/fair.svg', copy: 'Обсудить с дизайнерами и финансовыми экспертами, как меняется язык денег и как объяснять эти изменения.' },
  { id: 'city', name: 'Воркшопы и городские проекты', mark: '04', graphic: '/images/shore.svg', copy: 'Собрать визуальный знак, разобрать привычный платёж или пройти городскую программу с заданиями.' },
]

export default function Events() {
  const mainRef = useRef<HTMLElement>(null)
  const [query, setQuery] = useSearchParams()
  const selected = concepts.find(({ id }) => id === query.get('concept')) ?? concepts[0]
  const news = useOperations<{ mode: Mode; entries: Entry[] }>('public')
  const entries = news?.data?.entries.filter(({ payload }) => payload.kind === 'event') ?? []
  const primary = entries.find(({ slug, payload }) => slug === 'event-001' && payload.event?.confirmed)
  useEffect(() => { document.title = 'FORM EVENTS — ТРЕТЬЯ ФОРМА' }, [])

  return <JournalShell mainRef={mainRef} initial="dark" labSection="events">
    <section className="event-hero" data-tone="dark">
      <div className="wrap event-hero-inner">
        <p className="micro event-index">FORM EVENTS <span>EVENT 001 / {primary ? 'ПОДТВЕРЖДЕНО' : 'TO BE ANNOUNCED'}</span></p>
        <div className="event-hero-copy">
          <h1 className="display" data-page-title tabIndex={-1}>{primary ? primary.payload.title : <>Встретимся<br />за пределами<br />экрана.</>}</h1>
          {primary ? <>
            {primary.payload.summary && <p>{primary.payload.summary}</p>}
            <a className="text-link" href="#event-program">Условия участия <Arrow direction="down" /></a>
          </> : <>
            <p>Культурная программа «Третьей формы» в разработке.</p>
            <a className="text-link" href="#event-concepts">Возможные форматы <Arrow direction="down" /></a>
          </>}
        </div>
        <figure className="event-architecture">
          <img src="/images/city-kremlin-strelka.webp" alt="Вид на Стрелку от стены Нижегородского кремля" width={1240} height={855} fetchPriority="high" />
          <figcaption className="micro">Нижний Новгород <a href="https://commons.wikimedia.org/wiki/File:Nizhny_Novgorod._Kremlin_and_Strelka.jpg">Фото · Алексей Белобородов</a></figcaption>
        </figure>
      </div>
    </section>
    {!primary && <section id="event-concepts" className="event-concepts" data-tone="warm" aria-labelledby="format-title">
      <div className="wrap">
        <p className="micro">EVENT 001 / КОНЦЕПЦИЯ</p>
        <h2 className="display" id="format-title">Форматы встречи.</h2>
        <div className="event-concept-grid">
          <div className="event-switch" role="group" aria-label="Возможные форматы">
            {concepts.map(({ id, name, mark }) => <button key={id} type="button" aria-pressed={selected.id === id} aria-controls="concept-detail"
              onClick={() => setQuery(id === concepts[0].id ? {} : { concept: id }, { preventScrollReset: true })}>
              <span className="micro">{mark}</span><strong>{name}</strong><Arrow direction="diagonal" />
            </button>)}
          </div>
          <div className="event-detail" id="concept-detail" aria-live="polite">
            <div className="event-detail-body" key={selected.id}>
              <img src={selected.graphic} alt="" width={540} height={180} />
              <h3>{selected.name}</h3>
              <p>{selected.copy}</p>
            </div>
          </div>
        </div>
      </div>
    </section>}
    {entries.length > 0 && <section id="event-program" className="ops-section" data-tone="light">
      <div className="wrap">
        <h2 className="display">Программа.</h2>
        <div className="ops-list">{entries.map(({ slug, version, payload }) => <details className="ops-disclosure" key={slug} open={primary?.slug === slug ? true : undefined}>
          <summary><span><span className="micro">{payload.event?.confirmed ? 'Подтверждено' : 'Концепция'}</span><strong>{payload.title}</strong></span><Arrow direction="down" /></summary>
          <div className="ops-expand"><StoryRenderer payload={payload} identity={`${slug}-${version}`} live /></div>
        </details>)}</div>
      </div>
    </section>}
    {news?.error && <p className="wrap ops-load" role="status">Не удалось проверить актуальную программу.</p>}
    <section className="event-owner" data-tone="oxblood">
      <div className="wrap">
        <p className="micro">FORM ID</p>
        <h2 className="display">OWNER EVENTS</h2>
        <p>Активированное изделие может дать доступ к отдельной программе. Персональные приглашения появятся в FORM ID после утверждения программы.</p>
        <Link className="button button-light" to="/form-id/events">Проверить приглашения <Arrow /></Link>
      </div>
    </section>
  </JournalShell>
}
