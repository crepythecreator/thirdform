import { useEffect } from 'react'
import { operationsRequest } from './api'
import type { Privacy } from './api'

let privacy: Promise<Privacy> | undefined
let queue = Promise.resolve()
export function readPrivacy() {
  privacy ??= operationsRequest<Privacy>('privacy').catch(() => ({ enabled: false, allowed: false }))
  return privacy
}
export function updatePrivacy(value: Privacy) { privacy = Promise.resolve(value) }

export function measure(name: string, contentId: string, outcome?: number, interval?: number) {
  queue = queue.then(async () => {
    const { allowed, enabled } = await readPrivacy()
    if (enabled && allowed) await operationsRequest('measure', { name, contentId, schemaVersion: 1, outcome, interval })
  }).catch(() => {})
}

export function useMeasureVisit(format?: string, identity?: string) {
  useEffect(() => {
    if (!format) return
    let cancelled = false
    let timer: number | undefined
    let activeAt = performance.now()
    const activity = () => { activeAt = performance.now() }
    const events = ['pointerdown', 'keydown', 'scroll'] as const
    const visibilityEvents = ['focus', 'visibilitychange', 'blur'] as const
    void readPrivacy().then(({ enabled }) => {
      if (!enabled || cancelled) return
      measure('format_view', format)
      let last = performance.now()
      let visible = document.visibilityState === 'visible' && document.hasFocus()
      const flush = () => {
        const now = performance.now()
        if (visible && document.visibilityState === 'visible' && document.hasFocus()) {
          const until = Math.min(now, activeAt + 45000)
          const seconds = Math.min(15, Math.floor((until - last) / 1000))
          if (seconds > 0) measure('active_time', format, seconds)
        }
        last = now
        visible = document.visibilityState === 'visible' && document.hasFocus()
      }
      const visibility = () => { flush(); activity() }
      for (const event of events) window.addEventListener(event, activity, { passive: true })
      for (const event of visibilityEvents) window.addEventListener(event, visibility)
      timer = window.setInterval(flush, 15000)
      stop = () => {
        flush()
        for (const event of events) window.removeEventListener(event, activity)
        for (const event of visibilityEvents) window.removeEventListener(event, visibility)
      }
    })
    let stop: (() => void) | undefined
    return () => {
      cancelled = true
      window.clearInterval(timer)
      stop?.()
    }
  }, [format, identity])
}
