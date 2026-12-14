import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { JournalShell } from '../pages/JournalShell'
import { kinds, useOperations } from './api'
import type { Entry } from './api'
import { StoryRenderer } from './StoryRenderer'
import { useMeasureVisit } from './measure'
import './operations.css'

export default function Editorial() {
  const main = useRef<HTMLElement>(null)
  const { slug } = useParams()
  const result = useOperations<{ entries: Entry[] }>('public')
  const entries = result?.data?.entries.filter(({ payload }) => payload.kind !== 'event') ?? []
  const entry = entries.find((item) => item.slug === slug)
  const title = entry?.payload.title ?? 'Новые материалы.'
  useMeasureVisit('editorial')
  useEffect(() => { document.title = `${title} — FORM LAB` }, [title])
  return <JournalShell mainRef={main} labSection="journal">
    <section className="ops-section" data-tone="warm">
      <div className="wrap">
        <Link className="text-link" to={slug ? '/learn/editorial' : '/learn#materials'}><Arrow direction="left" />{slug ? 'Все новые материалы' : 'Журнал FORM LAB'}</Link>
        <p className="micro ops-status">{entry ? kinds[entry.payload.kind] : 'FORM LAB / ЖУРНАЛ'}</p>
        <h1 className="display" data-page-title tabIndex={-1}>{title}</h1>
        {!result && <p role="status">Загружаем публикации…</p>}
        {result?.error && <p role="alert">{result.error}</p>}
        {entry && <StoryRenderer key={`${entry.slug}-${entry.version}`} payload={entry.payload} identity={`${entry.slug}-${entry.version}`} live />}
        {result?.data && slug && !entry && <p role="status">Материал недоступен.</p>}
        {result?.data && !slug && (!entries.length ? <p>Новые материалы появятся после редакционной проверки. <Link className="text-link" to="/learn#materials">Читать журнал</Link></p> : <ul className="ops-list">
          {entries.map(({ slug: address, payload }) => <li key={address}><Link className="ops-summary" to={`/learn/editorial/${address}`}>
            <span><span className="micro">{payload.kind === 'season' && !payload.revealed ? 'Сезон / Не раскрыт' : kinds[payload.kind]}</span><strong>{payload.title}</strong><span>{payload.summary}</span></span><Arrow direction="diagonal" />
          </Link></li>)}
        </ul>)}
      </div>
    </section>
  </JournalShell>
}
