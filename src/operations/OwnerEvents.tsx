import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { JournalShell } from '../pages/JournalShell'
import { dateLabel, operationsRequest, useOperations } from './api'
import type { Invitation, Invitations } from './api'
import { EventFacts } from './StoryRenderer'
import './operations.css'

const labels: Record<Invitation['state'], string> = {
  available: 'Доступно', invited: 'Вы приглашены', confirmed: 'Участие подтверждено', cancelled: 'Отменено', expired: 'Срок истёк',
}

export default function OwnerEvents() {
  const mainRef = useRef<HTMLElement>(null)
  const detail = useRef<HTMLElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const previousOpen = useRef<string>(undefined)
  const [query, setQuery] = useSearchParams()
  const [confirmed, setConfirmed] = useState<Record<string, Invitation>>({})
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const session = useOperations<Invitations>('invitations')
  const items = (session?.data?.invitations ?? []).map((item) => confirmed[item.slug] ?? item)
  const selected = items.find(({ slug }) => slug === query.get('invitation'))
  const open = selected?.slug

  useEffect(() => { document.title = 'OWNER EVENTS — ТРЕТЬЯ ФОРМА' }, [])
  useEffect(() => {
    if (!open) {
      if (previousOpen.current) trigger.current?.focus({ preventScroll: true })
      previousOpen.current = undefined
      return
    }
    previousOpen.current = open
    detail.current?.focus({ preventScroll: true })
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setQuery({}, { replace: true, preventScrollReset: true })
      trigger.current?.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [open, setQuery])

  async function confirm(invitation: Invitation) {
    setPending(true)
    setError('')
    try {
      const response = await operationsRequest<{ invitation: Invitation }>('invitations', { slug: invitation.slug })
      setConfirmed((items) => ({ ...items, [invitation.slug]: response.invitation }))
    } catch (reason) { setError((reason as Error).message) }
    finally { setPending(false) }
  }
  return <JournalShell mainRef={mainRef} initial="oxblood" labSection="passport">
    <section className="event-owner" data-tone="oxblood">
      <div className="wrap">
        <Link className="text-link" to="/learn/events"><Arrow direction="left" /> FORM EVENTS</Link>
        <h1 className="display" data-page-title tabIndex={-1}>OWNER EVENTS</h1>
        <p>Персональная программа для владельцев активированных изделий.</p>
      </div>
    </section>
    <section className="ops-section" data-tone="warm">
      <div className="wrap">
        {!session && <p role="status">Проверяем приглашения…</p>}
        {session?.error && <p role="alert">{session.error}</p>}
        {session?.data && !items.length && <>
          <p className="micro ops-status">В перспективе</p>
          <h2 className="display">{session.data.owner ? 'Приглашений пока нет.' : 'Будущие встречи.'}</h2>
          <p>{session.data.mode === 'off' ? 'Персональная программа пока не открыта.' : !session.data.signedIn ? 'Войдите в FORM ID, чтобы проверить персональную программу.' : !session.data.owner ? 'Персональные приглашения доступны после активации изделия.' : 'Подтверждённое приглашение появится здесь.'}</p>
          <Link className="text-link" to="/form-id/owner">Открыть FORM ID <Arrow /></Link>
        </>}
        {items.length > 0 && <div className="ops-list">{items.map((item) => <div className="ops-disclosure" key={item.slug}>
          <button type="button" className="ops-summary" aria-expanded={open === item.slug} onClick={(event) => {
            trigger.current = event.currentTarget
            setError('')
            setQuery(open === item.slug ? {} : { invitation: item.slug }, { preventScrollReset: true })
          }}>
            <span><span className="micro">{labels[item.state]}</span><strong>{item.title}</strong></span><Arrow direction="down" />
          </button>
          {open === item.slug && <article className="ops-expand ops-invitation" ref={detail} tabIndex={-1}>
            {item.summary && <p>{item.summary}</p>}
            {item.event && <EventFacts event={item.event} />}
            {item.expiresAt && ['available', 'invited'].includes(item.state) && <p>Ответьте до <time dateTime={item.expiresAt}>{dateLabel(item.expiresAt)}</time> МСК</p>}
            <p className="ops-confirmation" role="status" key={item.state}>{labels[item.state]}</p>
            {['available', 'invited'].includes(item.state) &&
              <button type="button" className="button button-red" disabled={pending} onClick={() => void confirm(item)}>{pending ? 'Подтверждаем…' : 'Подтвердить участие'} <Arrow /></button>}
            {error && <p role="alert">{error}</p>}
          </article>}
        </div>)}</div>}
      </div>
    </section>
  </JournalShell>
}
