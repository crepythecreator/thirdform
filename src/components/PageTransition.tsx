import { Component, Suspense, useCallback, useLayoutEffect, useRef, useState, useTransition } from 'react'
import type { ReactNode } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { photoBounds } from './photoBounds'
import { motion, reducedMotion } from '../motionTokens'

type Page = { location: ReturnType<typeof useLocation>; navigationType: ReturnType<typeof useNavigationType> }
type SharedState = {
  sharedProduct?: string
  sharedView?: 'front' | 'look'
  sharedStory?: string
  sharedModule?: string
  catalogScroll?: number
  cardTop?: number
}
type ImageOrigin = {
  rect: DOMRect
  src: string
  bitmap: HTMLCanvasElement
  frame?: { rect: DOMRect; color: string }
  sectionColor?: string
}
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
  const frame = photoFrame(element)
  const section = photoSection(element)
  return {
    rect, src, bitmap,
    frame: frame ? { rect: frame.getBoundingClientRect(), color: getComputedStyle(frame).backgroundColor } : undefined,
    sectionColor: section ? getComputedStyle(section).backgroundColor : undefined,
  }
}

function photoFrame(image: HTMLImageElement) {
  return image.closest<HTMLElement>('.catalog-photo, .piece-frame, .piece-worn')
}

function photoSection(image: HTMLImageElement) {
  return image.closest<HTMLElement>('.catalog, .piece-intro, .piece-story')
}

function flightInterface(page: HTMLElement, photo?: HTMLImageElement | null) {
  const elements = Array.from(page.querySelectorAll<HTMLElement>('[data-flight-reveal]'))
  for (const card of page.querySelectorAll<HTMLElement>('.catalog-photo')) {
    if (!photo || !card.contains(photo)) elements.push(card)
  }
  const caption = photo?.closest('.piece-frame, .piece-worn')?.querySelector<HTMLElement>('.look-credit')
  if (caption) elements.push(caption)
  return elements
}

function snapshotInterface(page: HTMLElement, image?: HTMLImageElement) {
  const layer = document.createElement('div')
  layer.className = 'route-interface-flight'
  layer.inert = true
  layer.setAttribute('aria-hidden', 'true')

  const elements = flightInterface(page, image)
  for (const element of elements) {
    if (elements.some((parent) => parent !== element && parent.contains(element))) continue
    const rect = element.getBoundingClientRect()
    const style = getComputedStyle(element)
    if (!rect.width || rect.bottom <= 0 || rect.top >= innerHeight || style.visibility !== 'visible') continue

    const copy = element.cloneNode(true) as HTMLElement
    Object.assign(copy.style, {
      position: 'fixed', inset: 'auto', left: `${rect.left}px`, top: `${rect.top}px`,
      boxSizing: 'border-box', width: `${rect.width}px`, height: `${rect.height}px`,
      maxWidth: 'none', margin: '0', transform: 'none', opacity: style.opacity, color: style.color,
    })
    let branch = copy
    // Keep the styling context without carrying over the departing page's layout.
    for (let parent = element.parentElement; parent && parent !== page; parent = parent.parentElement) {
      const wrapper = parent.cloneNode(false) as HTMLElement
      wrapper.style.display = 'contents'
      wrapper.append(branch)
      branch = wrapper
    }
    layer.append(branch)
  }
  for (const element of layer.querySelectorAll('[id]')) element.removeAttribute('id')
  return layer
}

function snapshotHeader(page: HTMLElement) {
  const header = page.querySelector<HTMLElement>('.site-header')
  const nav = header?.querySelector('nav')
  if (!header || !nav) return

  const copy = header.cloneNode(false) as HTMLElement
  const content = nav.cloneNode(true) as HTMLElement
  const background = getComputedStyle(header).backgroundColor
  content.style.opacity = getComputedStyle(nav).opacity
  copy.classList.add('route-header-flight')
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  copy.append(content)
  for (const element of copy.querySelectorAll('[id]')) element.removeAttribute('id')
  return { copy, background }
}

function flyImage(origin: ImageOrigin, target: HTMLImageElement, outgoing?: HTMLElement, outgoingHeader?: ReturnType<typeof snapshotHeader>, duration: number = motion.flight) {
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
  const options = { duration, easing: motion.ease, fill: 'both' } as const
  const backgroundAnimations: Animation[] = []
  const section = photoSection(target)
  if (section && origin.sectionColor) {
    const color = getComputedStyle(section).backgroundColor
    if (origin.sectionColor !== color) {
      backgroundAnimations.push(section.animate([
        { backgroundColor: origin.sectionColor },
        { backgroundColor: color },
      ], options))
    }
  }

  const frame = photoFrame(target)
  const startFrame = origin.frame
  let backdrop: HTMLDivElement | undefined
  if (frame && startFrame?.rect.width && startFrame.rect.height) {
    const bounds = frame.getBoundingClientRect()
    const color = getComputedStyle(frame).backgroundColor
    const startBounds = startFrame.rect
    backdrop = document.createElement('div')
    backdrop.className = 'route-image-backdrop'
    backdrop.style.width = `${startBounds.width}px`
    backdrop.style.height = `${startBounds.height}px`
    overlay.prepend(backdrop)
    backgroundAnimations.push(
      backdrop.animate([
        { transform: `translate(${startBounds.left - end.left}px, ${startBounds.top - end.top}px)`, backgroundColor: startFrame.color },
        { transform: `translate(${bounds.left - end.left}px, ${bounds.top - end.top}px) scale(${bounds.width / startBounds.width}, ${bounds.height / startBounds.height})`, backgroundColor: color },
      ], options),
      backdrop.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .66 }, { opacity: 0 }], {
        duration, easing: 'linear', fill: 'both',
      }),
      frame.animate([{ backgroundColor: 'transparent', offset: 0 }, { backgroundColor: color, offset: .7 }, { backgroundColor: color }], options),
    )
  }
  target.dataset.routeFlying = 'true'
  const movement = photo.animate([
    { transform: `translate3d(${start.left - end.left}px, ${start.top - end.top}px, 0) scale(1)` },
    { transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})` },
  ], options)
  if (outgoing?.childElementCount) {
    document.body.append(outgoing)
    outgoing.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: duration * .52,
      easing: motion.ease,
      fill: 'both',
    })
  }
  const narrow = window.matchMedia('(max-width: 820px)').matches
  const product = target.closest<HTMLElement>('[data-gallery-side]')
  const textOffset = product?.dataset.gallerySide === 'left' ? 22 : -22
  const page = target.closest<HTMLElement>('[data-active-page]')
  const header = page?.querySelector<HTMLElement>('.site-header')
  const nav = header?.querySelector('nav')
  if (outgoingHeader && header && nav) {
    document.body.append(outgoingHeader.copy)
    header.dataset.headerFlying = ''
    backgroundAnimations.push(
      header.animate([{ backgroundColor: outgoingHeader.background }, {}], options),
      outgoingHeader.copy.animate([{ opacity: 1 }, { opacity: 0 }], {
        ...options, duration: duration * .52,
      }),
      nav.animate([{ opacity: 0 }, { opacity: 1 }], {
        ...options, duration: duration * .86,
      }),
    )
  }
  const interfaceAnimations = (page ? flightInterface(page, target) : []).map((element) => {
    const identity = element.dataset.flightReveal === 'identity'
    const from = identity
      ? { opacity: 0, transform: narrow ? 'translateY(12px)' : `translateX(${textOffset}px)` }
      : { opacity: 0 }
    return element.animate([from, { opacity: 1, transform: 'none' }], {
      duration: duration * (identity ? .86 : .94),
      easing: motion.ease,
      fill: 'backwards',
    })
  })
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
    backgroundAnimations.forEach((animation) => animation.cancel())
    interfaceAnimations.forEach((animation) => animation.cancel())
    outgoing?.remove()
    outgoingHeader?.copy.remove()
    if (header) delete header.dataset.headerFlying
    overlay.remove()
    delete target.dataset.routeFlying
    window.removeEventListener('resize', onResize)
    preference.removeEventListener('change', cleanup)
  }

  function crossfade() {
    if (ended || samePhoto || reveal) return
    delete target.dataset.routeFlying
    const remaining = Math.max(120, duration - Number(movement.currentTime ?? 0))
    const timing = { duration: remaining, easing: 'ease-in-out', fill: 'both' } as const
    reveal = target.animate([{ opacity: 0 }, { opacity: 1 }], timing)
    blend = photo.animate([{ opacity: 1 }, { opacity: 0 }], timing)
  }

  const targetObserver = new MutationObserver(() => {
    if (!target.dataset.routeImage) cleanup()
  })
  targetObserver.observe(target, { attributes: true, attributeFilter: ['data-route-image'] })
  blendTimer = window.setTimeout(() => { if (ready) crossfade() }, duration - 180)
  void target.decode().then(() => {
    if (ended) return
    ready = true
    if (Number(movement.currentTime ?? 0) >= duration - 180) crossfade()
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
      const currentFrame = backdrop && Number(getComputedStyle(backdrop).opacity) > .5 ? backdrop : frame
      return {
        rect, src: origin.src, bitmap,
        frame: currentFrame ? { rect: currentFrame.getBoundingClientRect(), color: getComputedStyle(currentFrame).backgroundColor } : undefined,
        sectionColor: section ? getComputedStyle(section).backgroundColor : undefined,
      }
    },
  }
}

function flyGraphic(source: { node: HTMLElement; rect: DOMRect }, target: HTMLElement) {
  const end = target.getBoundingClientRect()
  if (!end.width || !end.height || end.bottom < 0 || end.top >= innerHeight) return
  const { rect, node } = source
  node.classList.add('lab-graphic-flight')
  node.ariaHidden = 'true'
  Object.assign(node.style, {
    width: `${end.width}px`, height: `${end.height}px`, left: `${end.left + window.scrollX}px`, top: `${end.top + window.scrollY}px`,
  })
  document.body.append(node)
  target.dataset.routeFlying = 'true'
  const animation = node.animate([
    { transform: `translate3d(${rect.left - end.left}px,${rect.top - end.top}px,0) scale(${rect.width / end.width})` },
    { transform: 'none' },
  ], { duration: 540, easing: motion.ease, fill: 'both' })
  const cleanup = () => {
    animation.onfinish = null
    animation.cancel()
    node.remove()
    delete target.dataset.routeFlying
    window.removeEventListener('resize', cleanup)
  }
  animation.onfinish = cleanup
  window.addEventListener('resize', cleanup, { passive: true })
  return cleanup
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
  const origin = useRef<{
    key: string; slug: string; view?: string; image: ImageOrigin
    outgoing?: HTMLElement; header?: ReturnType<typeof snapshotHeader>
  } | null>(null)
  const graphicOrigin = useRef<{ key: string; id: string; node: HTMLElement; rect: DOMRect } | null>(null)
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
      graphicOrigin.current = null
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
    const inLab = (path: string) => path === '/learn' || path.startsWith('/learn/') || path === '/form-id'
    const labNavigation = inLab(previous.pathname) && inLab(location.pathname) && previous.pathname !== location.pathname
    const story = labNavigation ? incoming?.sharedStory ?? outgoing?.sharedStory : undefined
    const module = labNavigation ? incoming?.sharedModule ?? outgoing?.sharedModule : undefined
    const focus = fromCatalog ? productSlug : labNavigation && incoming?.sharedStory ? `story:${incoming.sharedStory}` :
      labNavigation && incoming?.sharedModule ? `module:${incoming.sharedModule}` : focused?.dataset.routeFocus
    historyEntries.current.set(previous.key, {
      top: fromCatalog ? incoming?.catalogScroll ?? window.scrollY : window.scrollY,
      focus,
      cardTop: fromCatalog ? incoming?.cardTop : undefined,
    })

    origin.current = null
    if (!reducedMotion() && slug && (fromCatalog || (backToCollection && slug === productSlug))) {
      const current = sharedImage(root.current, slug, view)
      const story = backToCollection ? root.current.querySelector<HTMLImageElement>(`img[data-route-story="${CSS.escape(slug)}"]`) : undefined
      const primary = activeMotion.current?.currentImage(slug, current?.dataset.routeView) ?? captureImage(current)
      const image = primary ?? captureImage(story ?? undefined)
      const oldPage = root.current.querySelector<HTMLElement>('[data-active-page]')
      if (image) origin.current = {
        slug, view, key: location.key, image,
        outgoing: oldPage ? snapshotInterface(oldPage, primary ? current : story ?? undefined) : undefined,
        header: oldPage ? snapshotHeader(oldPage) : undefined,
      }
    }
    graphicOrigin.current = null
    if (!reducedMotion() && labNavigation && matchMedia('(min-width: 821px) and (pointer: fine)').matches) {
      if (story) {
        const key = `story:${story}`
        const image = activeMotion.current?.currentImage(key) ?? captureImage(sharedImage(root.current, key))
        if (image) origin.current = { slug: key, key: location.key, image }
      }
      if (module) {
        const source = Array.from(root.current.querySelectorAll<HTMLElement>('[data-route-graphic]'))
          .find((item) => item.dataset.routeGraphic === module && item.getClientRects().length > 0)
        const rect = source?.getBoundingClientRect()
        if (source && rect?.width && rect.bottom > 0 && rect.top < innerHeight) {
          const node = source.cloneNode(true) as HTMLElement
          node.style.color = getComputedStyle(source).color
          graphicOrigin.current = { key: location.key, id: module, node, rect }
        }
      }
    }
    activeMotion.current?.finish()
    let disposed = false

    function stillRequested() {
      return !disposed && requested.current === location.key && (window.history.state?.key ?? 'default') === location.key
    }

    function mountPage() {
      if (stillRequested()) startTransition(() => setShown({ location, navigationType }))
    }

    const preparation = previous.pathname === location.pathname ? undefined : preparePage(location.pathname)
    if (preparation) void preparation.then(mountPage, mountPage)
    else mountPage()
    return () => { disposed = true }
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
    else if (anchor && element.contains(anchor) && (isNewPage || shown.navigationType !== 'POP')) {
      anchor.scrollIntoView({ behavior: isNewPage || reducedMotion() ? 'instant' : 'smooth' })
    }
    else if (!anchor && (isNewPage || (before?.location.hash && before.location.search === shown.location.search))) window.scrollTo({ top: 0, behavior: 'instant' })

    if (before && isNewPage) {
      const catalogFocus = shown.navigationType === 'POP' && shown.location.pathname === '/'
        ? (before.location.state as SharedState | null)?.sharedProduct
        : undefined
      const focusKey = saved?.focus ?? catalogFocus
      const focus = focusKey && Array.from(element.querySelectorAll<HTMLElement>('[data-route-focus]'))
        .find((item) => item.dataset.routeFocus === focusKey && item.getClientRects().length > 0)
      const main = element.querySelector<HTMLElement>('main')
      const destination = focus || anchor || element.querySelector<HTMLElement>('[data-page-title]') || main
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
    const endFlight = !reduced && from && target
      ? flyImage(from.image, target, from.outgoing, from.header, from.slug.startsWith('story:') ? 550 : motion.flight)
      : undefined
    origin.current = null
    const graphic = graphicOrigin.current
    const graphicTarget = graphic?.key === shown.location.key ?
      Array.from(element.querySelectorAll<HTMLElement>('[data-route-graphic]')).find((item) => item.dataset.routeGraphic === graphic.id) : undefined
    const endGraphic = !reduced && graphic && graphicTarget ? flyGraphic(graphic, graphicTarget) : undefined
    graphicOrigin.current = null
    const labPage = element.querySelector('.lab')
    const entrance = element.querySelector('[data-enter]') ?? element.querySelector('main')
    const animation = endFlight || endGraphic ? undefined : entrance?.animate(
      [{ opacity: .84 }, { opacity: 1 }],
      { duration: reduced ? 100 : labPage ? 180 : motion.transition, easing: motion.ease },
    )
    activeMotion.current = endFlight
    return () => {
      cancelAnimationFrame(settleFrame)
      startup?.()
      endFlight?.finish()
      endGraphic?.()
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
