import type { LabModule } from './content'

export function LabGraphic({ module, shared = false }: { module?: LabModule; shared?: boolean }) {
  return (
    <div className="lab-graphic" data-module={module?.id ?? 'hub'} data-route-graphic={shared ? module?.id : undefined} aria-hidden="true">
      <svg viewBox="0 0 360 245" fill="none">
        <path className="lab-grid-line" d="M25 25h310v195H25zM25 72h310M25 173h310M85 25v195M275 25v195M180 11v223M12 122.5h336" />
        <path className="lab-graphic-ticks" d="M17 25h16M25 17v16m302-8h16m-8-8v16M17 220h16m-8-8v16m302-8h16m-8-8v16" />
        {module?.id === 'storage' ? (
          <path className="lab-graphic-shape" d="M96 68h168v110H96zM112 84h136v78H112zM72 122h24m168 0h24M180 46v22m0 110v21" />
        ) : module?.id === 'difference' ? (
          <path className="lab-graphic-shape" d="M78 71h73v103H78zM209 71h73v103h-73zM180 55v135" />
        ) : (
          <g className="lab-graphic-shape">
            <ellipse cx="180" cy="122.5" rx="117" ry="81" />
            <ellipse cx="180" cy="122.5" rx="102" ry="58" transform="rotate(-27 180 122.5)" />
            <circle cx="242" cy="68" r="4" fill="currentColor" />
          </g>
        )}
      </svg>
      <span className="lab-mark display">{module?.mark ?? '₽'}</span>
    </div>
  )
}

export function KnowledgeCard({ module, date, earned = false }: { module: LabModule; date?: string; earned?: boolean }) {
  return (
    <article className="lab-card" data-module={module.id} data-earned={earned || undefined} data-locked={!date || undefined}>
      <div className="lab-card-head"><strong>{module.number} / {module.name}</strong><span>SEASON 001</span></div>
      <LabGraphic module={module} />
      <div className="lab-card-foot">
        <strong>{module.object}</strong>
        {date ? <time dateTime={date}>{new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' }).format(new Date(date))}</time> : <span>Не завершено</span>}
      </div>
      {date && <p>{module.takeaway}</p>}
    </article>
  )
}
