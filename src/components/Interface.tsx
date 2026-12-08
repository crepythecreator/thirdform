import type { SVGProps } from 'react'

type Direction = 'right' | 'left' | 'up' | 'down' | 'diagonal'
const arrows: Record<Direction, string> = {
  right: 'M3 9h12m-5-5 5 5-5 5',
  left: 'M15 9H3m5-5L3 9l5 5',
  up: 'M9 15V3m-5 5 5-5 5 5',
  down: 'M9 3v12m-5-5 5 5 5-5',
  diagonal: 'M4 14 14 4M6 4h8v8',
}

export function Arrow({ direction = 'right', ...props }: SVGProps<SVGSVGElement> & { direction?: Direction }) {
  return (
    <svg viewBox="0 0 18 18" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true" {...props}>
      <path d={arrows[direction]} />
    </svg>
  )
}

export function Wordmark() {
  return <span className="wordmark" aria-label="Третья форма">Т<span>/</span>Ф</span>
}

export function RubleMark({ animate = false }: { animate?: boolean }) {
  return (
    <svg viewBox="0 0 96 96" className={animate ? 'ruble-mark ruble-mark--animated' : 'ruble-mark'} aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d="M16 8h36c20 0 32 10 32 26S72 59 52 59H32v8h33v10H32v12H16V77H5V67h11v-8H5V47h11zm16 13v26h20c10 0 16-5 16-13s-6-13-16-13z" />
      {animate && <path className="ruble-pixels" fill="currentColor" d="M76 63h7v7h-7zM84 72h6v6h-6zM72 78h5v5h-5z" />}
    </svg>
  )
}

export function SectionLabel({ children }: { children: string }) {
  return <p className="section-label micro"><span>[</span> {children} <span>]</span></p>
}
