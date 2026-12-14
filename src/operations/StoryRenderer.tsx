import ChallengeEngine from '../lab/ChallengeEngine'
import { dateLabel } from './api'
import type { EventDetails, Payload } from './api'

function safeLink(value: string) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password ? url.href : undefined
  } catch { return undefined }
}

export function EventFacts({ event, registration = false }: { event: EventDetails; registration?: boolean }) {
  if (!event.confirmed) return <p className="micro ops-status">Концепция / Дата и площадка уточняются</p>
  const booking = event.registration && safeLink(event.registration)
  return <>
    <dl className="ops-facts">
      {event.date && Number.isFinite(Date.parse(event.date)) && <div><dt>Дата · МСК</dt><dd><time dateTime={event.date}>{dateLabel(event.date)}</time></dd></div>}
      {event.venue && <div><dt>Площадка</dt><dd>{event.venue}</dd></div>}
      {event.partner && <div><dt>Партнёр</dt><dd>{event.partner}</dd></div>}
      {event.terms && <div><dt>Условия участия</dt><dd>{event.terms}</dd></div>}
    </dl>
    {registration && event.date && Date.parse(event.date) > Date.now() && booking && event.access === 'public' &&
      <a href={booking} className="button button-red">Регистрация</a>}
  </>
}

export function StoryRenderer({ payload, identity, live = false }: { payload: Payload; identity: string; live?: boolean }) {
  if (payload.kind === 'season' && !payload.revealed && live) return <p className="micro ops-status">Сезон / Не раскрыт</p>
  return <div className="ops-story">
    {payload.summary && <p className="ops-deck">{payload.summary}</p>}
    {payload.event && <EventFacts event={payload.event} registration={live} />}
    {payload.blocks.map((block, index) => {
      const key = `${identity}-${index}`
      switch (block.type) {
        case 'heading': return <h2 className="display" key={key}>{block.text}</h2>
        case 'text': return <p key={key}>{block.text}</p>
        case 'quote': return <blockquote key={key}>{block.text}</blockquote>
        case 'image': {
          const image = /^\/images\/[a-zA-Z0-9/_-]+\.(?:webp|svg|jpe?g|png|avif)$/.test(block.src) ? block.src : safeLink(block.src)
          return image ? <figure key={key}><img src={image} alt={block.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" /></figure> : null
        }
        case 'question': return <ChallengeEngine key={key} embedded practice challenge={{
          id: key, kind: 'choice', title: 'Проверьте себя', prompt: block.prompt, story: '',
          options: block.options.map((label, option) => ({ id: String(option), label })),
          correct: String(block.correct), explanation: block.explanation,
        }} />
      }
    })}
    {payload.sourceLinks.length > 0 && <section className="ops-sources" aria-label="Источники">
      <h2>Источники</h2>
      <ul>{payload.sourceLinks.map((source, index) => {
        const url = safeLink(source)
        return url && <li key={index}><a href={url}>{new URL(url).hostname} <span className="sr-only">· Источник {index + 1}</span>↗</a></li>
      })}</ul>
    </section>}
  </div>
}
