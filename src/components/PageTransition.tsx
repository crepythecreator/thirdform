import { Component, Suspense, useCallback, useLayoutEffect, useRef, useState, useTransition } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { photoBounds } from './photoBounds'
import { motion, reducedMotion } from '../motionTokens'

type Page = { location: ReturnType<typeof useLocation>; navigationType: ReturnType<typeof useNavigationType> }
type SharedState = { sharedProduct?: string; sharedView?: 'front' | 'look'; catalogScroll?: number; cardTop?: number }
type ImageOrigin = { rect: DOMRect; src: string; bitmap: HTMLCanvasElement }
type HistoryEntry = { top: number; focus?: string; cardTop?: number }

class RouteErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="route-error" tabIndex={-1}>
        <h1>Не удалось загрузить страницу</h1>
        <button type="button" className="button button-light" onClick={() => window.location.reload()}>
          Обновить страницу
        </button>
      </main>
    )
  }
}

function sharedImage(root: HTMLElement, slug: string, view?: string) {
  return Array.from(root.querySelectorAll<HTMLImageElement>('img[data-route-image]')).find((image) =>
    image.dataset.routeImage === slug && (!view || image.dataset.routeView === view) && image.getClientRects().length > 0,
  )
}

function captureImage(element?: HTMLImageElement): ImageOrigin | undefined {
  const src = element?.currentSrc
  if (!element || !src || !element.complete || !element.naturalWidth) return
  const rect = photoBounds(element)
  if (!rect || rect.bottom < 0 || rect.top >= window.innerHeight || rect.right <= 0 || rect.left >= window.innerWidth) return

  // Keep the frame already painted by the browser. A new img element can decode the same file again in WebKit.
  const bitmap = document.createElement('canvas')
  const factor = Math.min(1, 1200 / Math.max(element.naturalWidth, element.naturalHeight))
  bitmap.width = Math.max(1, Math.round(element.naturalWidth * factor))
  bitmap.height = Math.max(1, Math.round(element.naturalHeight * factor))
  const context = bitmap.getContext('2d')
  if (!context) return
  context.drawImage(element, 0, 0, bitmap.width, bitmap.height)
  return { rect, src, bitmap }
}

function flyImage(origin: ImageOrigin, target: HTMLImageElement) {
  const end = photoBounds(target, true)
  const src = target.currentSrc || target.src
  if (!end || end.bottom < 0 || end.top >= window.innerHeight || !src) return

  const samePhoto = src === origin.src
  const start = origin.rect
  const overlay = document.createElement('div')
  const photo = origin.bitmap
  overlay.className = 'route-image-flight'
  overlay.setAttribute('aria-hidden', 'true')
  overlay.append(photo)
  document.body.append(overlay)

  const scale = Math.min(end.width / start.width, end.height / start.height)
  const initialY = window.scrollY
  const initialWidth = document.documentElement.clientWidth
  const anchor = (bounds: DOMRect) => {
    overlay.style.left = `${bounds.left + window.scrollX}px`
    overlay.style.top = `${bounds.top + window.scrollY}px`
  }
  anchor(end)
  Object.assign(photo.style, { width: `${start.width}px`, height: `${start.height}px` })

  const x = (end.width - start.width * scale) / 2
  const y = (end.height - start.height * scale) / 2
  const options = { duration: motion.flight, easing: motion.ease, fill: 'both' } as const
  target.dataset.routeFlying = 'true'
  const movement = photo.animate([
    { transform: `translate3d(${start.left - end.left}px, ${start.top - end.top}px, 0) scale(1)` },
    { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` },
  ], options)
  let blend: Animation | undefined
  let reveal: Animation | undefined
  let finishTimer = 0
  let blendTimer = 0
  let ready = false
  let ended = false

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
  const onResize = () => {
    if (document.documentElement.clientWidth !== initialWidth) cleanup()
  }
  // The overlay is anchored in document space, so address-bar resize does not cancel the animation.
  // Align it once after the history scroll has settled on the first frame.
  const alignFrame = requestAnimationFrame(() => {
    if (Math.abs(window.scrollY - initialY) <= .75) return
    const bounds = photoBounds(target, true)
    if (bounds) anchor(bounds)
  })

  function cleanup() {
    if (ended) return
    ended = true
    clearTimeout(finishTimer)
    clearTimeout(blendTimer)
    targetObserver.disconnect()
    cancelAnimationFrame(alignFrame)
    movement.onfinish = null
    movement.cancel()
    blend?.cancel()
    reveal?.cancel()
    overlay.remove()
    delete target.dataset.routeFlying
    window.removeEventListener('resize', onResize)
    preference.removeEventListener('change', cleanup)
  }

  function crossfade() {
    if (ended || samePhoto || reveal) return
    delete target.dataset.routeFlying
    const remaining = Math.max(120, motion.flight - Number(movement.currentTime ?? 0))
    const timing = { duration: remaining, easing: 'ease-in-out', fill: 'both' } as const
    reveal = target.animate([{ opacity: 0 }, { opacity: 1 }], timing)
    blend = overlay.animate([{ opacity: 1 }, { opacity: 0 }], timing)
  }

  const targetObserver = new MutationObserver(() => {
    if (!target.dataset.routeImage) cleanup()
  })
  targetObserver.observe(target, { attributes: true, attributeFilter: ['data-route-image'] })
  blendTimer = window.setTimeout(() => { if (ready) crossfade() }, motion.flight - 220)
  void target.decode().then(() => {
    if (ended) return
    ready = true
    if (Number(movement.currentTime ?? 0) >= motion.flight - 220) crossfade()
    if (movement.playState === 'finished') {
      clearTimeout(finishTimer)
      finishTimer = window.setTimeout(cleanup, samePhoto ? 0 : 140)
    }
  }, () => {
    if (movement.playState === 'finished') cleanup()
  })

  movement.onfinish = () => {
    clearTimeout(blendTimer)
    if (ready) {
      if (blend?.playState === 'running') void blend.finished.then(cleanup, cleanup)
      else cleanup()
    } else finishTimer = window.setTimeout(cleanup, 300)
  }
  window.addEventListener('resize', onResize, { passive: true })
  preference.addEventListener('change', cleanup)

  return {
    finish() {
      clearTimeout(blendTimer)
      cleanup()
    },
    currentImage(slug: string, view?: string) {
      if (!overlay.isConnected || target.dataset.routeImage !== slug || target.dataset.routeView !== view) return
      if (reveal && Number(getComputedStyle(target).opacity) > .5) return captureImage(target)
      const rect = photo.getBoundingClientRect()
      const bitmap = document.createElement('canvas')
      bitmap.width = photo.width
      bitmap.height = photo.height
      const context = bitmap.getContext('2d')
      if (!context) return
      context.drawImage(photo, 0, 0)
      return { rect, src: origin.src, bitmap }
    },
  }
}

function revealStartup(root: HTMLElement) {
  const loader = document.getElementById('route-loader')
  if (!loader || loader.dataset.state !== 'covered') return
  const critical = root.querySelector<HTMLImageElement>('img[data-critical-image]')
  let cancelled = false
  let timer = 0

  function reveal() {
    if (cancelled || loader?.dataset.state !== 'covered') return
    window.clearTimeout(timer)
    loader.dataset.state = 'revealed'
    window.dispatchEvent(new Event('third-form-ready'))
  }

  if (critical && (!critical.complete || critical.naturalWidth)) {
    timer = window.setTimeout(reveal, 2000)
    void critical.decode().then(reveal, reveal)
  } else {
    reveal()
  }
  return () => {
    cancelled = true
    window.clearTimeout(timer)
  }
}

function PageCommit({ commit }: { commit: (element: HTMLElement) => void | (() => void) }) {
  const marker = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const element = marker.current?.parentElement
    if (element) return commit(element)
  }, [commit])
  return <span hidden ref={marker} />
}

export default function PageTransition({ children, preparePage, renderHome }: {
  children: (page: Page) => ReactNode
  renderHome: (active: boolean) => ReactNode
  preparePage: (pathname: string) => Promise<unknown> | undefined
}) {
  const location = useLocation()
  const navigationType = useNavigationType()
  const [shown, setShown] = useState<Page>({ location, navigationType })
  const [, startTransition] = useTransition()
  const isHome = shown.location.pathname === '/'
  const [visitedHome, setVisitedHome] = useState(isHome)
  if (isHome && !visitedHome) setVisitedHome(true)
  const pending = location.key !== shown.location.key && location.pathname !== shown.location.pathname
  const root = useRef<HTMLDivElement>(null)
  const historyEntries = useRef(new Map<string, HistoryEntry>())
  const committed = useRef<Page | null>(null)
  const requested = useRef(location.key)
  const origin = useRef<{ key: string; slug: string; view?: string; image: ImageOrigin } | null>(null)
  const activeMotion = useRef<ReturnType<typeof flyImage>>(undefined)

  useLayoutEffect(() => {
    const restoration = window.history.scrollRestoration
    window.history.scrollRestoration = 'manual'

    return () => { window.history.scrollRestoration = restoration }
  }, [])

  useLayoutEffect(() => {
    const browserKey = window.history.state?.key ?? 'default'
    if (!root.current || requested.current === location.key || browserKey !== location.key) return
    requested.current = location.key
    const previous = shown.location
    if (previous.key === location.key) {
      activeMotion.current?.finish()
      origin.current = null
      startTransition(() => setShown({ location, navigationType }))
      return
    }
    const incoming = location.state as SharedState | null
    const outgoing = previous.state as SharedState | null
    const backToCollection = location.pathname === '/' && previous.pathname.startsWith('/product/')
    const returningEntry = backToCollection ? historyEntries.current.get(location.key) : undefined
    const productSlug = backToCollection ? previous.pathname.split('/').filter(Boolean).at(-1) : incoming?.sharedProduct
    const slug = backToCollection ? (returningEntry?.focus ?? outgoing?.sharedProduct) : productSlug
    const view = backToCollection ? undefined : incoming?.sharedView
    const fromCatalog = previous.pathname === '/' && Boolean(productSlug) && location.pathname.startsWith('/product/')
    const focused = document.activeElement?.closest<HTMLElement>('[data-route-focus]')
    const focus = fromCatalog ? productSlug : focused?.dataset.routeFocus
    historyEntries.current.set(previous.key, {
      top: fromCatalog ? incoming?.catalogScroll ?? window.scrollY : window.scrollY,
      focus,
      cardTop: fromCatalog ? incoming?.cardTop : undefined,
    })

    origin.current = null
    if (!reducedMotion() && slug && (fromCatalog || (backToCollection && slug === productSlug))) {
      const current = sharedImage(root.current, slug, view)
      const story = backToCollection ? root.current.querySelector<HTMLImageElement>(`img[data-route-story="${CSS.escape(slug)}"]`) : undefined
      const image = activeMotion.current?.currentImage(slug, current?.dataset.routeView) ?? captureImage(current) ?? captureImage(story ?? undefined)
      if (image) origin.current = { slug, view, key: location.key, image }
    }
    activeMotion.current?.finish()

    let departure: Animation | undefined
    let disposed = false

    function stillRequested() {
      return !disposed && requested.current === location.key && (window.history.state?.key ?? 'default') === location.key
    }

    function mountPage() {
      if (stillRequested()) startTransition(() => setShown({ location, navigationType }))
    }

    function showPage() {
      if (!stillRequested()) return
      const oldPage = backToCollection && !origin.current && !reducedMotion() ? root.current?.querySelector('[data-active-page] main') : null
      if (!oldPage) {
        mountPage()
        return
      }
      departure = oldPage.animate([{ opacity: 1 }, { opacity: .8 }], { duration: 180, easing: motion.ease, fill: 'forwards' })
      void departure.finished.then(mountPage, () => undefined)
    }

    const preparation = previous.pathname === location.pathname ? undefined : preparePage(location.pathname)
    if (preparation) void preparation.then(showPage, showPage)
    else showPage()
    return () => {
      disposed = true
      departure?.cancel()
    }
  }, [location, navigationType, preparePage, shown.location])

  const commit = useCallback((element: HTMLElement) => {
    const before = committed.current
    committed.current = shown
    const isNewPage = !before || before.location.pathname !== shown.location.pathname
    const saved = shown.navigationType === 'POP' ? historyEntries.current.get(shown.location.key) : undefined
    const hash = shown.location.hash
    let anchor: HTMLElement | null = null
    if (hash) {
      try { anchor = document.getElementById(decodeURIComponent(hash.slice(1))) } catch { /* malformed fragment */ }
    }

    const savedCard = saved?.focus && Array.from(element.querySelectorAll<HTMLElement>('[data-route-focus]'))
      .find((item) => item.dataset.routeFocus === saved.focus && item.getClientRects().length > 0)

    let settleFrame = 0
    if (savedCard && saved?.cardTop !== undefined) {
      const expected = saved.cardTop
      const alignCard = () => {
        const shift = savedCard.getBoundingClientRect().top - expected
        if (Math.abs(shift) > .75) window.scrollBy({ top: shift, behavior: 'instant' })
      }
      alignCard()
      settleFrame = requestAnimationFrame(alignCard)
    } else if (saved) window.scrollTo({ top: saved.top, behavior: 'instant' })
    else if (anchor && element.contains(anchor) && isNewPage) anchor.scrollIntoView({ behavior: 'instant' })
    else if (!anchor && (isNewPage || before?.location.hash)) window.scrollTo({ top: 0, behavior: 'instant' })

    if (before && isNewPage) {
      const catalogFocus = shown.navigationType === 'POP' && shown.location.pathname === '/'
        ? (before.location.state as SharedState | null)?.sharedProduct
        : undefined
      const focusKey = saved?.focus ?? catalogFocus
      const focus = focusKey && Array.from(element.querySelectorAll<HTMLElement>('[data-route-focus]'))
        .find((item) => item.dataset.routeFocus === focusKey && item.getClientRects().length > 0)
      const main = element.querySelector<HTMLElement>('main')
      const destination = focus || anchor || main
      destination?.focus({ preventScroll: true })
    }

    const startup = revealStartup(element)
    if (!before || !isNewPage) return () => {
      cancelAnimationFrame(settleFrame)
      startup?.()
    }

    const from = origin.current
    const target = from?.key === shown.location.key ? sharedImage(element, from.slug, from.view) : undefined
    const reduced = reducedMotion()
    const endFlight = !reduced && from && target ? flyImage(from.image, target) : undefined
    const entrance = element.querySelector('[data-enter]') ?? element.querySelector('main')
    const animation = endFlight ? undefined : entrance?.animate(
      [{ opacity: .84 }, { opacity: 1 }],
      { duration: reduced ? 100 : motion.transition, easing: motion.ease },
    )
    activeMotion.current = endFlight
    return () => {
      cancelAnimationFrame(settleFrame)
      startup?.()
      endFlight?.finish()
      animation?.cancel()
    }
  }, [shown])

  return (
    <Suspense fallback={<main className="route-error" aria-busy="true"><p>Загружаем страницу…</p></main>}>
      <div ref={root}>
        {visitedHome && (
          <div hidden={!isHome} inert={!isHome} data-active-page={isHome ? '' : undefined}>
            {renderHome(isHome)}
            {isHome && <PageCommit commit={commit} />}
          </div>
        )}
        {!isHome && (
          <div data-active-page>
            <RouteErrorBoundary key={shown.location.pathname}>
              {children(shown)}
            </RouteErrorBoundary>
            <PageCommit commit={commit} />
          </div>
        )}
        {pending && <div className="route-pending" role="status"><span className="sr-only">Загружаем страницу</span></div>}
      </div>
    </Suspense>
  )
}
