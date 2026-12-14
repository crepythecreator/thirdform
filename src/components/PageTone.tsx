import { useLayoutEffect, useState } from 'react'
import type { RefObject } from 'react'
import { toneColors } from '../merch'
import type { PageTone as Tone } from '../merch'

export default function PageTone({ tone }: { tone: Tone }) {
  useLayoutEffect(() => {
    const root = document.documentElement
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    root.dataset.tone = tone
    root.style.setProperty('--viewport-color', toneColors[tone])
    meta?.setAttribute('content', toneColors[tone])

    return () => {
      delete root.dataset.tone
      root.style.removeProperty('--viewport-color')
      meta?.setAttribute('content', toneColors.dark)
    }
  }, [tone])

  return <div className="viewport-color" aria-hidden="true" />
}

export function useReadingSection(main: RefObject<HTMLElement | null>, active = true) {
  const [section, setSection] = useState<HTMLElement | null>(null)

  useLayoutEffect(() => {
    if (!active) return
    if (!main.current) return
    let frame = 0

    function measure() {
      frame = 0
      const sections = main.current?.querySelectorAll<HTMLElement>('[data-tone]')
      if (!sections?.length) {
        setSection(null)
        return
      }
      const viewport = window.visualViewport
      const line = (viewport?.offsetTop ?? 0) + (viewport?.height ?? window.innerHeight) * .19
      let visible = sections[0]
      for (const candidate of sections) {
        if (candidate.getBoundingClientRect().top > line) break
        visible = candidate
      }
      setSection(visible)
    }

    function requestMeasure() {
      if (!frame) frame = requestAnimationFrame(measure)
    }

    const layout = new ResizeObserver(requestMeasure)
    if (main.current) layout.observe(main.current)
    measure()
    window.addEventListener('scroll', requestMeasure, { passive: true })
    window.addEventListener('resize', requestMeasure, { passive: true })
    window.visualViewport?.addEventListener('resize', requestMeasure, { passive: true })
    return () => {
      layout.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', requestMeasure)
      window.removeEventListener('resize', requestMeasure)
      window.visualViewport?.removeEventListener('resize', requestMeasure)
    }
  }, [active, main])

  return section
}

export function useReadingTone(main: RefObject<HTMLElement | null>, initial: Tone) {
  const value = useReadingSection(main)?.dataset.tone
  return value && Object.hasOwn(toneColors, value) ? value as Tone : initial
}
