export const motion = {
  transition: 760,
  dialog: 820,
  flight: 980,
  ease: 'cubic-bezier(.45, 0, .24, 1)',
} as const

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
