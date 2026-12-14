import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { measure } from '../../operations/measure'
import { Arrow } from '../../components/Interface'
import { merch, merchImage } from '../../merch'
import { modulePath, storyPath } from '../content'
import { useLabVisit } from '../progress'
import { decodeIds } from './registry'
import WorldShell from './WorldShell'
import type { CSSProperties } from 'react'

type Side = 'front' | 'back'
type Hotspot = { id: string; side: Side; x: number; y: number; title: string; explanation: string; story: string }
const prints: Record<typeof decodeIds[number], { size: [number, number]; module: string; symbols: Hotspot[] }> = {
  'bez-tela': { size: [714, 736], module: 'form', symbols: [
    { id: 'ruble', side: 'front', x: 64, y: 28, title: 'Знак ₽', explanation: 'Один знак обозначает наличный, безналичный и цифровой рубль. На груди он изображён без дополнительных слоёв.', story: 'tri-formy-rublya' },
    { id: 'pixels', side: 'back', x: 65, y: 42, title: 'Пиксельная линия', explanation: 'Линия распадается на квадраты. Этот переход от рисунка к пикселям передаёт идею денег без физического носителя.', story: 'grafika-kollekcii' },
  ] },
  ravenstvo: { size: [529, 736], module: 'value', symbols: [
    { id: 'equation', side: 'front', x: 73, y: 86, title: '1 = 1 = 1', explanation: 'Три формы сохраняют одинаковый номинал. Сто рублей остаются ста рублями при смене формы.', story: 'komissii-i-procenty' },
    { id: 'three-forms', side: 'back', x: 50, y: 60, title: 'Монеты, карта, телефон', explanation: 'Три пиктограммы указывают на наличные, банковский счёт и цифровой кошелёк. Это разные способы представить одну валюту.', story: 'tri-formy-rublya' },
  ] },
  hranilishche: { size: [689, 753], module: 'storage', symbols: [
    { id: 'ruble', side: 'front', x: 74, y: 36, title: 'Знак на груди', explanation: 'Знак рубля связывает худи с остальными предметами исследования.', story: 'grafika-kollekcii' },
    { id: 'wallet', side: 'back', x: 50, y: 41, title: 'Хранилище', explanation: 'Схема отсылает к счёту цифрового рубля на платформе Банка России. Банковское приложение даёт доступ к этому счёту.', story: 'cifrovoy-koshelek' },
  ] },
  'ne-kripta': { size: [984, 736], module: 'difference', symbols: [
    { id: 'ruble', side: 'front', x: 45, y: 65, title: 'Цифровой рубль', explanation: 'Металлический знак и пиксели показывают смену представления рубля. Банк России выпускает цифровую форму национальной валюты.', story: 'tri-formy-rublya' },
    { id: 'not-crypto', side: 'back', x: 28, y: 35, title: 'DIGITAL ≠ CRYPTO', explanation: 'Цифровой рубль и биткоин различаются по выпуску и ценообразованию. Цифровая запись сама по себе не делает их одинаковыми.', story: 'cifrovoy-rubl-i-kripta' },
  ] },
}

export default function Decode() {
  const { id } = useParams()
  const [query, setQuery] = useSearchParams()
  const product = merch.find((item) => item.slug === id)
  const print = id && (decodeIds as readonly string[]).includes(id) ? prints[id as keyof typeof prints] : undefined
  const chosen = print?.symbols.find((spot) => spot.id === query.get('symbol'))
  const side: Side = chosen?.side ?? (query.get('side') === 'back' ? 'back' : 'front')
  const lastTrigger = useRef<HTMLElement | null>(null)
  const prior = useRef<string | undefined>(undefined)
  const [qr, setQr] = useState<{ link: string; image?: string; error?: boolean }>()
  const path = id && print ? `/learn/decode/${id}${chosen ? `?symbol=${chosen.id}` : side === 'back' ? '?side=back' : ''}` : undefined
  useLabVisit(path ?? (!id ? '/learn/decode' : undefined))
  const qrVisit = Boolean(print && query.get('via') === 'qr')
  useEffect(() => { if (qrVisit) measure('qr_open', 'decode') }, [id, qrVisit])

  function clearSymbol() {
    setQuery(side === 'back' ? { side } : {}, { replace: true, preventScrollReset: true })
  }

  useEffect(() => {
    if (prior.current && !chosen) lastTrigger.current?.focus({ preventScroll: true })
    prior.current = chosen?.id
    if (!chosen) return
    const handle = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      setQuery(side === 'back' ? { side } : {}, { replace: true, preventScrollReset: true })
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [chosen, side, setQuery])

  async function makeQr() {
    if (!path) return
    const url = new URL(path, window.location.origin)
    url.searchParams.set('via', 'qr')
    const link = url.href
    setQr({ link })
    try {
      const { toDataURL } = await import('qrcode')
      const image = await toDataURL(link, { width: 280, margin: 3, errorCorrectionLevel: 'M' })
      setQr((current) => current?.link === link ? { link, image } : current)
    } catch { setQr((current) => current?.link === link ? { link, error: true } : current) }
  }

  if (id && (!product || !print)) return <Navigate to="/learn/decode" replace />
  return (
    <WorldShell section="/learn/decode" title={product ? product.name : 'DECODE.'} caption={product ? 'Выберите сторону изделия и рассмотрите знак на исходном принте.' : 'Четыре предмета. Выберите изделие, чтобы прочитать графику коллекции.'}>
      {!product || !print ? (
        <div className="decode-index">
          {decodeIds.map((slug) => {
            const item = merch.find((piece) => piece.slug === slug)!
            const [width, height] = prints[slug].size
            return <Link key={slug} to={`/learn/decode/${slug}`}>
              <img src={merchImage(item, 'front')} width={width} height={height} loading="lazy" decoding="async" alt="" />
              <span><strong>{item.name}</strong><Arrow direction="diagonal" /></span>
            </Link>
          })}
        </div>
      ) : (
        <>
          <Link className="text-link" to="/learn/decode"><Arrow direction="left" /> Все принты</Link>
          <div className="decode-layout">
            <div>
              <div className="world-tabs" role="group" aria-label="Сторона изделия">
                <button type="button" aria-pressed={side === 'front'} onClick={() => setQuery({}, { preventScrollReset: true })}>Лицевая сторона</button>
                <button type="button" aria-pressed={side === 'back'} onClick={() => setQuery({ side: 'back' }, { preventScrollReset: true })}>Оборот</button>
              </div>
              <div className="decode-stage" style={{ aspectRatio: `${print.size[0]} / ${print.size[1]}` }}>
                {(['front', 'back'] as const).map((face) => (
                  <div key={face} className="decode-face" data-active={side === face} aria-hidden={side !== face || undefined}>
                    <div className="decode-surface" data-zoom={Boolean(chosen && side === face)} style={{ '--spot-x': `${chosen?.x ?? 50}%`, '--spot-y': `${chosen?.y ?? 50}%` } as CSSProperties}>
                      <img src={merchImage(product, face)} width={print.size[0]} height={print.size[1]} alt={face === 'front' ? product.frontAlt : product.backAlt} />
                      {print.symbols.map((spot, index) => spot.side === face && <button
                        key={spot.id} type="button" className="decode-dot" aria-label={spot.title} aria-pressed={chosen?.id === spot.id} tabIndex={side === face ? 0 : -1}
                        style={{ left: `${spot.x}%`, top: `${spot.y}%` }} onClick={(event) => {
                          lastTrigger.current = event.currentTarget
                          if (chosen?.id === spot.id) clearSymbol()
                          else setQuery({ symbol: spot.id }, { preventScrollReset: true })
                        }}><span>{index + 1}</span></button>)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="decode-details">
              <h2 className="display">Символы.</h2>
              <div className="world-row-list" role="group" aria-label="Список символов">
                {print.symbols.map((spot, index) => (
                  <button type="button" key={spot.id} aria-pressed={chosen?.id === spot.id} onClick={(event) => {
                    lastTrigger.current = event.currentTarget
                    if (chosen?.id === spot.id) clearSymbol()
                    else setQuery({ symbol: spot.id }, { preventScrollReset: true })
                  }}><span className="micro">0{index + 1}</span>{spot.title}<Arrow direction="diagonal" /></button>
                ))}
              </div>
              {chosen ? <section className="world-panel decode-note" key={chosen.id} aria-label="Пояснение символа" aria-live="polite">
                <h3>{chosen.title}</h3><p>{chosen.explanation}</p>
                <div className="lab-actions">
                  <Link className="button button-red" to={storyPath(chosen.story)}>Исследовать тему <Arrow /></Link>
                  <button type="button" className="text-link" onClick={clearSymbol}>Сбросить выбор</button>
                </div>
              </section> : <p className="decode-note">Выберите точку на фото или название в списке.</p>}
              <div className="lab-actions">
                <Link className="text-link" to={modulePath(print.module)}>Модуль исследования <Arrow direction="diagonal" /></Link>
                <button type="button" className="text-link" onClick={() => void makeQr()}>Показать QR <Arrow direction="diagonal" /></button>
              </div>
              {qr && path && qr.link === new URL(path, window.location.origin).href && <div className="world-panel decode-qr">
                <p>Публичная ссылка на этот принт.</p>
                {qr.image ? <><img src={qr.image} alt="QR-код публичной страницы принта" width="146" height="146" /><a className="text-link" href={qr.image} download={`decode-${id}.png`}>Скачать QR <Arrow direction="down" /></a></> :
                  <p role="status">{qr.error ? 'Не удалось создать QR. Попробуйте ещё раз.' : 'Готовим QR…'}</p>}
                <a className="text-link" href={qr.link}>Открыть ссылку <Arrow direction="diagonal" /></a>
              </div>}
            </div>
          </div>
        </>
      )}
    </WorldShell>
  )
}
