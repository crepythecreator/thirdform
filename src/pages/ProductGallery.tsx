import { dismissDialog } from '../components/dismissDialog'
import { motion, reducedMotion } from '../motionTokens'
import { photoBounds } from '../components/photoBounds'
import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, PointerEvent, TouchEvent } from 'react'
import { Arrow } from '../components/Interface'
import { merchImage } from '../merch'
import type { MerchItem } from '../merch'

const lookSize = [1122, 1402] as const

export const productImageSizes = {
  'bez-tela': {
    front: [554, 650], back: [552, 650], look: lookSize, thumb: [392, 460],
    details: [[176, 186], [176, 186], [176, 186], [176, 186]],
  },
  hranilishche: {
    front: [537, 655], back: [585, 736], look: lookSize, thumb: [377, 460],
    details: [[178, 200], [174, 200], [176, 200], [175, 200]],
  },
  ravenstvo: {
    front: [458, 718], back: [452, 726], look: lookSize, thumb: [293, 460],
    details: [[176, 185], [175, 185], [176, 185], [175, 185]],
  },
  'ne-kripta': {
    front: [528, 388], back: [524, 388], look: lookSize, thumb: [400, 294],
    details: [[189, 174], [183, 174], [176, 174], [183, 174]],
  },
} as const

type Swipe = { pointerId: number; x: number; y: number; width: number; origin: number; active: boolean }

export default function ProductGallery({ product, initialView }: {
  product: MerchItem
  initialView: 'front' | 'look'
}) {
  const views = [
    { key: 'front', label: 'Спереди', alt: product.frontAlt },
    { key: 'back', label: 'Сзади', alt: product.backAlt },
    { key: 'look', label: product.type === 'Кардхолдер' ? 'В руке' : 'На человеке', alt: product.lookAlt },
  ] as const
  const sizes = productImageSizes[product.slug]
  const [selected, setSelected] = useState(initialView === 'look' ? 2 : 0)
  const [failedImages, setFailedImages] = useState<string[]>([])
  const [zoomOpen, setZoomOpen] = useState(false)
  const view = views[selected]
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<Swipe | null>(null)
  const selectedPhoto = useRef<HTMLImageElement>(null)
  const zoomButton = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const zoomPhoto = useRef<HTMLImageElement>(null)
  const zoomOrigin = useRef<DOMRect | null>(null)
  const pinchStart = useRef<number | null>(null)

  function resetSwipe() {
    drag.current = null
    if (track.current) {
      delete track.current.dataset.dragging
      track.current.style.removeProperty('--gallery-drag-x')
    }
  }

  function choose(index: number) {
    const next = Math.max(0, Math.min(views.length - 1, index))
    if (next === selected) {
      resetSwipe()
      return
    }
    drag.current = null
    if (Math.abs(next - selected) > 1 && track.current) track.current.dataset.skipTravel = ''
    setSelected(next)
  }

  function handleKeys(event: KeyboardEvent) {
    if (zoomOpen || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    choose(selected + (event.key === 'ArrowLeft' ? -1 : 1))
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return
    drag.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      width: event.currentTarget.clientWidth,
      origin: 0,
      active: false,
    }
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = drag.current
    if (!swipe || swipe.pointerId !== event.pointerId || !track.current) return
    const horizontal = event.clientX - swipe.x
    const vertical = event.clientY - swipe.y
    if (!swipe.active) {
      if (Math.abs(vertical) > Math.abs(horizontal) && Math.abs(vertical) > 8) drag.current = null
      if (drag.current === null || Math.abs(horizontal) <= 8) return
      const currentTransform = new DOMMatrixReadOnly(getComputedStyle(track.current).transform)
      swipe.origin = currentTransform.m41 + selected * swipe.width
      swipe.active = true
      event.currentTarget.setPointerCapture(event.pointerId)
      track.current.dataset.dragging = ''
    }

    const atEdge = (selected === 0 && horizontal > 0) || (selected === views.length - 1 && horizontal < 0)
    const offset = Math.max(-swipe.width, Math.min(swipe.width, horizontal))
    track.current.style.setProperty('--gallery-drag-x', `${swipe.origin + (atEdge ? offset * .25 : offset)}px`)
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const swipe = drag.current
    if (!swipe || swipe.pointerId !== event.pointerId) return
    const offset = event.clientX - swipe.x
    if (!cancelled && swipe.active && Math.abs(offset) > Math.min(80, swipe.width * .22)) {
      choose(selected + (offset < 0 ? 1 : -1))
    } else resetSwipe()
  }

  function openZoom() {
    if (failedImages.includes(view.key) || !dialog.current || dialog.current.open) return
    zoomOrigin.current = selectedPhoto.current ? photoBounds(selectedPhoto.current) ?? null : null
    dialog.current.showModal()
    setZoomOpen(true)
  }

  function closeZoom() {
    setZoomOpen(false)
    pinchStart.current = null
    zoomButton.current?.focus({ preventScroll: true })
  }

  function handlePinch(event: TouchEvent) {
    const first = event.touches[0]
    const second = event.touches[1]
    if (!first || !second) {
      pinchStart.current = null
      return
    }
    const distance = Math.hypot(first.clientX - second.clientX, first.clientY - second.clientY)
    if (pinchStart.current === null) pinchStart.current = distance
    else if (distance < pinchStart.current * .72) dismissDialog(dialog.current)
  }

  useLayoutEffect(() => {
    resetSwipe()
    const rail = track.current
    if (!rail?.hasAttribute('data-skip-travel')) return
    // Commit the new position before restoring the swipe transition.
    void rail.offsetWidth
    delete rail.dataset.skipTravel
    if (reducedMotion()) return
    const reveal = selectedPhoto.current?.animate([{ opacity: .65 }, { opacity: 1 }], { duration: motion.transition, easing: motion.ease })
    return () => reveal?.cancel()
  }, [selected])

  useLayoutEffect(() => {
    const image = zoomPhoto.current
    const origin = zoomOrigin.current
    if (!zoomOpen || !image || !origin || reducedMotion()) return
    const target = image.getBoundingClientRect()
    if (!target.width || !target.height || !origin.width || !origin.height) return
    const scale = Math.min(origin.width / target.width, origin.height / target.height)
    const x = origin.left + origin.width / 2 - (target.left + target.width / 2)
    const y = origin.top + origin.height / 2 - (target.top + target.height / 2)
    const easing = getComputedStyle(image).getPropertyValue('--ease-transition').trim() || 'cubic-bezier(.22, 1, .36, 1)'
    const movement = image.animate([
      { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: .7 },
      { transform: 'none', opacity: 1 },
    ], { duration: motion.dialog, easing })
    return () => movement.cancel()
  }, [zoomOpen])

  return (
    <div className="piece-gallery" role="region" aria-label="Фотографии изделия" onKeyDown={handleKeys}>
      <div className="piece-gallery-stage">
        <div
          className="piece-gallery-viewport"
          onPointerDown={startSwipe}
          onPointerMove={moveSwipe}
          onPointerUp={endSwipe}
          onPointerCancel={(event) => endSwipe(event, true)}
          onLostPointerCapture={(event) => endSwipe(event, true)}
          onPointerLeave={(event) => { if (!drag.current?.active) endSwipe(event, true) }}
        >
          <div className="piece-gallery-track" ref={track} style={{ '--gallery-position': `${-selected * 100}%` } as CSSProperties}>
            {views.map((angle, index) => {
              const active = selected === index
              const failed = failedImages.includes(angle.key)
              const [width, height] = sizes[angle.key]
              return (
                <figure key={angle.key} className="piece-frame" data-view={angle.key} aria-hidden={!active || undefined}>
                  <img
                    ref={active ? selectedPhoto : undefined}
                    src={merchImage(product, angle.key)}
                    alt={angle.alt}
                    width={width}
                    height={height}
                    fetchPriority={angle.key === initialView ? 'high' : 'low'}
                    decoding={active ? 'auto' : 'async'}
                    draggable={false}
                    data-route-image={active && !failed ? product.slug : undefined}
                    data-route-view={active ? angle.key : undefined}
                    data-critical-image={angle.key === initialView ? '' : undefined}
                    data-image-failed={failed ? '' : undefined}
                    onError={() => setFailedImages((current) => [...current, angle.key])}
                  />
                  {failed && <p className="piece-photo-error">Фото недоступно</p>}
                  {angle.key === 'look' && <figcaption className="look-credit">Визуализация образа</figcaption>}
                </figure>
              )
            })}
          </div>
        </div>
        <button ref={zoomButton} type="button" className="piece-gallery-zoom" aria-haspopup="dialog" aria-label="Увеличить фото" aria-disabled={failedImages.includes(view.key)} onClick={openZoom}>
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" /><path d="m15 15 5 5m-9.5-12v5M8 10.5h5" /></svg>
        </button>
      </div>
      <div className="angle-controls" role="group" aria-label="Ракурс изделия">
        <button type="button" className="angle-arrow" aria-label="Предыдущее фото" aria-disabled={selected === 0} onClick={() => choose(selected - 1)}><Arrow direction="left" /></button>
        {views.map((angle, index) => {
          const thumbnail = angle.key === 'front' ? 'thumb' : angle.key
          const [width, height] = sizes[thumbnail]
          return (
            <button type="button" key={angle.key} aria-pressed={selected === index} onClick={() => choose(index)}>
              <img src={merchImage(product, thumbnail)} width={width} height={height} alt="" loading="lazy" fetchPriority="low" decoding="async" />
              {angle.label}
            </button>
          )
        })}
        <button type="button" className="angle-arrow" aria-label="Следующее фото" aria-disabled={selected === views.length - 1} onClick={() => choose(selected + 1)}><Arrow /></button>
      </div>
      <p className="sr-only" role="status">{selected + 1} из {views.length}. {view.label}.</p>
      <dialog
        ref={dialog}
        className="piece-lightbox"
        aria-label={`${product.name} — ${view.label.toLowerCase()}`}
        onClose={closeZoom}
        onCancel={(event) => {
          event.preventDefault()
          dismissDialog(dialog.current)
        }}
        onClick={(event) => { if (event.target === event.currentTarget) dismissDialog(dialog.current) }}
        onKeyDown={(event) => {
          if (event.key !== 'Tab') return
          event.preventDefault()
          event.currentTarget.querySelector('button')?.focus()
        }}
      >
        <button type="button" className="piece-lightbox-close" aria-label="Закрыть фото" onClick={() => dismissDialog(dialog.current)}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m5 5 14 14m0-14L5 19" /></svg>
        </button>
        {zoomOpen && (
          <img
            ref={zoomPhoto}
            src={merchImage(product, view.key)}
            alt={view.alt}
            width={sizes[view.key][0]}
            height={sizes[view.key][1]}
            onTouchStart={handlePinch}
            onTouchMove={handlePinch}
            onTouchEnd={handlePinch}
            onTouchCancel={handlePinch}
          />
        )}
      </dialog>
    </div>
  )
}
