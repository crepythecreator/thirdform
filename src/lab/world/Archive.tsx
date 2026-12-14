import { useMeasureVisit } from '../../operations/measure'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Arrow } from '../../components/Interface'
import OwnerArchive from '../../owner/OwnerCard'
import { motion, reducedMotion } from '../../motionTokens'
import { modules } from '../content'
import { useLabProgress } from '../progress'
import { worldAwardIds, worldAwards } from './registry'
import WorldShell from './WorldShell'
import type { ArchiveCard } from './cardExport'
import type { CSSProperties } from 'react'

const colors = ['#111111', '#a62025', '#49090d', '#f4f3ef']
const formatDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' })

function CardArt({ card }: { card: ArchiveCard }) {
  return (
    <div className="archive-art" data-locked={!card.earned || undefined}
      style={{ '--archive-plate': card.color, '--archive-ink': card.color === '#f4f3ef' ? '#111111' : '#ffffff' } as CSSProperties}>
      <div className="archive-card-meta"><span>{card.kind}</span><span>{card.number}</span></div>
      <svg viewBox="0 0 225 300" aria-hidden="true">
        <path d="M22 51h181v170H22zM64 51v170M113 51v170m47-170v170M22 107h181M22 165h181" />
        <ellipse cx="113" cy="135" rx="75" ry="57" transform="rotate(-24 113 135)" />
      </svg>
      <span className="display archive-symbol" aria-hidden="true">{card.mark}</span>
      <div className="archive-card-caption"><strong>{card.title}</strong>{card.earned ? <time dateTime={card.earned}>{formatDate.format(new Date(card.earned))}</time> : <span>Не получена</span>}</div>
    </div>
  )
}

export default function Archive() {
  useMeasureVisit('archive')
  const { progress } = useLabProgress()
  const [query, setQuery] = useSearchParams()
  const navigate = useNavigate()
  const dialog = useRef<HTMLDialogElement>(null)
  const detail = useRef<HTMLDivElement>(null)
  const triggers = useRef(new Map<string, HTMLButtonElement>())
  const openedHere = useRef(false)
  const focusedCard = useRef<string | undefined>(undefined)
  const [displayed, setDisplayed] = useState<ArchiveCard>()
  const [exportStatus, setExportStatus] = useState<{ id: string; tone: 'pending' | 'done' | 'error'; url?: string }>()
  const exportUrl = useRef<string | undefined>(undefined)
  useEffect(() => () => { if (exportUrl.current) URL.revokeObjectURL(exportUrl.current) }, [])
  const cards: ArchiveCard[] = [
    ...modules.map((module, index) => ({
      id: module.id, number: module.number, kind: 'KNOWLEDGE', title: module.name, mark: module.mark, color: colors[index],
      earned: progress.cards[module.id], note: `${module.takeaway} Решите оба задания модуля, чтобы получить эту карточку.`,
    })),
    ...worldAwardIds.map((id, index) => ({ id, ...worldAwards[id], color: colors[index], earned: progress.world.awards[id] })),
  ]
  const current = cards.find(({ id }) => id === query.get('card'))

  function open(id: string) {
    openedHere.current = true
    setQuery({ card: id }, { preventScrollReset: true })
  }

  function close() {
    if (openedHere.current) {
      openedHere.current = false
      navigate(-1)
    } else setQuery({}, { replace: true, preventScrollReset: true })
  }

  useLayoutEffect(() => {
    const panel = dialog.current
    if (!panel) return
    if (current) {
      setDisplayed(current)
      return
    }
    if (!panel.open) return
    const node = detail.current
    const focus = focusedCard.current ? triggers.current.get(focusedCard.current) : undefined
    const finish = () => {
      panel.close()
      delete panel.dataset.exiting
      setDisplayed(undefined)
      openedHere.current = false
      focus?.focus({ preventScroll: true })
    }
    if (!node || reducedMotion()) {
      finish()
      return
    }
    panel.dataset.exiting = ''
    const start = node.getBoundingClientRect()
    const original = focus?.getBoundingClientRect()
    const movement = node.animate([
      { opacity: 1, transform: 'none' },
      { opacity: 0, transform: original && original.bottom > 0 && original.top < innerHeight
        ? `translate(${original.left - start.left}px,${original.top - start.top}px) scale(${original.width / start.width})` : 'scale(.96)' },
    ], { duration: 450, easing: motion.ease, fill: 'both' })
    movement.onfinish = finish
    return () => { movement.onfinish = null; movement.cancel(); delete panel.dataset.exiting }
  // Update only for a change of identity. Local progress renders can occur while the window is open.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id])

  useLayoutEffect(() => {
    const panel = dialog.current
    const node = detail.current
    if (!displayed || !panel || !node || panel.open) return
    const original = triggers.current.get(displayed.id)?.getBoundingClientRect()
    focusedCard.current = displayed.id
    panel.showModal()
    if (reducedMotion()) return
    const end = node.getBoundingClientRect()
    const visible = original && original.width && original.bottom > 0 && original.top < innerHeight
    const animation = node.animate([
      { opacity: .15, transform: visible ? `translate(${original.left - end.left}px,${original.top - end.top}px) scale(${original.width / end.width})` : 'scale(.96)' },
      { opacity: 1, transform: 'none' },
    ], { duration: 450, easing: motion.ease })
    return () => animation.cancel()
  }, [displayed])

  async function download(card: ArchiveCard) {
    if (!card.earned) return
    setExportStatus({ id: card.id, tone: 'pending' })
    try {
      const { makeCardPng } = await import('./cardExport')
      const url = URL.createObjectURL(await makeCardPng(card))
      if (exportUrl.current) URL.revokeObjectURL(exportUrl.current)
      exportUrl.current = url
      const link = document.createElement('a')
      link.href = url
      link.download = `third-form-${card.id}.png`
      document.body.append(link)
      link.click()
      link.remove()
      setExportStatus({ id: card.id, tone: 'done', url })
    } catch { setExportStatus({ id: card.id, tone: 'error' }) }
  }

  const shown = displayed ? cards.find((card) => card.id === displayed.id) ?? displayed : undefined
  return (
    <WorldShell section="/learn/archive" title="FORM ARCHIVE." caption="Дизайнерские карточки за пройденные исследования. Полученную карточку можно сохранить в PNG.">
      <div className="archive-header"><h2 className="display">Season 001</h2><Link className="text-link" to="/form-id">Паспорт исследователя <Arrow direction="diagonal" /></Link></div>
      <div className="archive-grid">
        {cards.map((card) => <button key={card.id} type="button" ref={(node) => {
          if (node) triggers.current.set(card.id, node)
          else triggers.current.delete(card.id)
        }} onClick={() => open(card.id)} aria-label={`Карточка ${card.title}. ${card.earned ? 'Получена' : 'Не получена'}`}><CardArt card={card} /></button>)}
      </div>
      <OwnerArchive />
      <dialog className="archive-dialog" ref={dialog} aria-labelledby="archive-dialog-title" onCancel={(event) => {
        event.preventDefault()
        close()
      }} onClick={(event) => { if (event.target === event.currentTarget) close() }}>
        {shown && <div className="archive-dialog-inner" ref={detail}>
          <div className="archive-dialog-head"><h2 id="archive-dialog-title">{shown.title}</h2><button className="text-link" type="button" onClick={close} autoFocus>Закрыть ×</button></div>
          <CardArt card={shown} />
          <p>{shown.note}</p>
          {shown.earned && <button className="button button-red" type="button" disabled={exportStatus?.id === shown.id && exportStatus.tone === 'pending'} onClick={() => void download(shown)}>
            Скачать PNG <Arrow direction="down" />
          </button>}
          {exportStatus?.id === shown.id && exportStatus.url && <a className="text-link" href={exportStatus.url} download={`third-form-${shown.id}.png`}>Сохранить файл <Arrow direction="down" /></a>}
          <span className="archive-export-status" role="status">{exportStatus?.id === shown.id && ({
            pending: 'Готовим файл…', done: 'PNG подготовлен', error: 'Не удалось подготовить файл. Попробуйте ещё раз.',
          })[exportStatus.tone]}</span>
        </div>}
      </dialog>
    </WorldShell>
  )
}
