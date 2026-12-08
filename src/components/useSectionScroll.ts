import { useEffect } from 'react'
import type { RefObject } from 'react'

export const touchSectionScrollQuery = '(pointer: coarse) and (prefers-reduced-motion: no-preference)'

function settleTouchScroll(scroller: HTMLElement, sections: HTMLElement[]) {
  const touchScroll = window.matchMedia(touchSectionScrollQuery)
  let touching = false
  let settleTimer: number | undefined

  function alignSection() {
    const height = scroller.clientHeight
    if (!touchScroll.matches || touching || height === 0) return

    const scrollTop = scroller.scrollTop
    const viewportTop = scroller.getBoundingClientRect().top
    let nearest = scrollTop
    let distance = Infinity

    for (const section of sections) {
      const bounds = section.getBoundingClientRect()
      const start = scrollTop + bounds.top - viewportTop
      const end = Math.max(start, start + bounds.height - height)
      // A section taller than the viewport can stop anywhere it covers the whole screen.
      const position = Math.min(end, Math.max(start, scrollTop))
      const gap = Math.abs(position - scrollTop)
      if (gap < distance) {
        nearest = position
        distance = gap
      }
    }

    if (distance > 1) scroller.scrollTo({ top: nearest, behavior: 'smooth' })
  }

  function scheduleAlignment() {
    window.clearTimeout(settleTimer)
    if (touchScroll.matches && !touching) {
      settleTimer = window.setTimeout(alignSection, 160)
    }
  }

  function trackTouches(event: TouchEvent) {
    touching = event.touches.length > 0
    scheduleAlignment()
  }

  const observer = new ResizeObserver(scheduleAlignment)
  observer.observe(scroller)
  scroller.addEventListener('scroll', scheduleAlignment, { passive: true })
  scroller.addEventListener('touchstart', trackTouches, { passive: true })
  scroller.addEventListener('touchend', trackTouches, { passive: true })
  scroller.addEventListener('touchcancel', trackTouches, { passive: true })

  return () => {
    observer.disconnect()
    window.clearTimeout(settleTimer)
    scroller.removeEventListener('scroll', scheduleAlignment)
    scroller.removeEventListener('touchstart', trackTouches)
    scroller.removeEventListener('touchend', trackTouches)
    scroller.removeEventListener('touchcancel', trackTouches)
  }
}

export function useSectionScroll(main: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scroller = main.current
    if (!scroller) return
    const sections = Array.from(scroller.querySelectorAll<HTMLElement>('.screen'))
    const stopTouchScroll = settleTouchScroll(scroller, sections)
    const desktop = window.matchMedia('(min-width: 821px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    let lastStepAt = -Infinity
    let lastDirection = 0

    function onWheel(event: WheelEvent) {
      if (
        !desktop.matches || !event.cancelable || event.ctrlKey || event.shiftKey ||
        Math.abs(event.deltaX) >= Math.abs(event.deltaY)
      ) return

      const direction = Math.sign(event.deltaY)
      // Keep a single wheel gesture from skipping the section it just selected.
      if (direction === lastDirection && event.timeStamp - lastStepAt < 160) {
        event.preventDefault()
        lastStepAt = event.timeStamp
        return
      }

      if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(event.deltaY) < 14) return
      const current = sections.findIndex((section) => Math.abs(section.getBoundingClientRect().top) < 3)
      if (current < 0) return
      const next = sections[current + direction]
      if (!next) return

      const height = document.documentElement.clientHeight
      if (direction > 0 && sections[current].offsetHeight > height + 3) return

      event.preventDefault()
      lastDirection = direction
      lastStepAt = event.timeStamp
      next.scrollIntoView({
        block: direction < 0 && next.offsetHeight > height + 3 ? 'end' : 'start',
        behavior: 'smooth',
      })
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      stopTouchScroll()
      window.removeEventListener('wheel', onWheel)
    }
  }, [main])
}
