import { useEffect, useLayoutEffect, useState } from 'react'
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

export function useReadingTone(main: RefObject<HTMLElement | null>, initial: Tone) {
  const [tone, setTone] = useState(initial)

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const value = (entry.target as HTMLElement).dataset.tone
        if (value && Object.hasOwn(toneColors, value)) setTone(value as Tone)
      }
    }, { rootMargin: '-24% 0px -75% 0px' })

    main.current?.querySelectorAll('[data-tone]').forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [main])

  return tone
}
