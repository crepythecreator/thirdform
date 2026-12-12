import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function mountMotion(root: HTMLElement) {
  const match = gsap.matchMedia()

  match.add('(min-width: 900px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const campaign = root.querySelector<HTMLElement>('.campaign')
    const stage = campaign?.querySelector<HTMLElement>('.campaign-stage')
    if (!campaign || !stage) return

    const progress = { value: 0 }
    const apply = () => {
      stage.style.setProperty('--hero-rest', String(1 - progress.value))
    }

    gsap.to(progress, {
      value: 1,
      ease: 'none',
      onUpdate: apply,
      scrollTrigger: { trigger: campaign, start: 'top top', end: 'bottom bottom', scrub: .72 },
    })

    return () => {
      stage.style.removeProperty('--hero-rest')
    }
  })

  match.add('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    const atlas = root.querySelector('.city-atlas-frame')
    if (!atlas) return
    const sketch = atlas.querySelector('.city-grid-diagram')
    const trace = atlas.querySelectorAll('[data-trace]')

    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: atlas, start: 'top 90%', end: 'top 44%', scrub: .68 },
    }).from(sketch, { opacity: .18, duration: .85 }, 0)
      .from(trace, { strokeDashoffset: 1, duration: .88 }, .12)
  })

  return () => match.revert()
}
