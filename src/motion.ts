import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { touchSectionScrollQuery } from './components/useSectionScroll'

gsap.registerPlugin(ScrollTrigger)

export function mountMotion(root: HTMLElement) {
  const motion = gsap.matchMedia()

  motion.add({
    animated: '(prefers-reduced-motion: no-preference)',
    touchScroll: touchSectionScrollQuery,
  }, (context) => {
    if (!context.conditions?.animated) return
    const scroller = context.conditions.touchScroll ? root : undefined
    const scrollTop = scroller?.scrollTop ?? window.scrollY
    if (scrollTop < window.innerHeight * 0.3) {
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .from(root.querySelectorAll('[data-hero-line]'), { yPercent: 110, duration: 1, stagger: 0.09, clearProps: 'transform' }, 0)
        .from(root.querySelector('[data-hero-photo]'), { scale: 0.975, opacity: 0, duration: 0.85, clearProps: 'transform,opacity' }, 0.05)
        .from(root.querySelectorAll('[data-hero-fade]'), { y: 12, opacity: 0, duration: 0.65, stagger: 0.09, clearProps: 'transform,opacity' }, 0.23)
    }

    for (const heading of root.querySelectorAll('[data-reveal]')) {
      gsap.from(heading, {
        clipPath: 'inset(0 0 100% 0)',
        duration: 0.85,
        ease: 'power3.out',
        clearProps: 'clipPath',
        scrollTrigger: { scroller, trigger: heading, start: 'top 95%', once: true },
      })
    }

    const skyline = root.querySelector('[data-skyline]')
    gsap.from(skyline, {
      clipPath: 'inset(0 100% 0 0)',
      duration: 1.25,
      ease: 'power2.inOut',
      clearProps: 'clipPath',
      scrollTrigger: { scroller, trigger: skyline, start: 'top 92%', once: true },
    })
    gsap.from(skyline?.querySelectorAll('[data-trace]') ?? [], {
      strokeDashoffset: 1,
      duration: 1.65,
      stagger: 0.13,
      ease: 'power2.inOut',
      scrollTrigger: { scroller, trigger: skyline, start: 'top 92%', once: true },
    })
  })

  motion.add('(min-width: 900px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    gsap.to(root.querySelector('.hero-photo'), {
      yPercent: -6,
      ease: 'none',
      scrollTrigger: { trigger: '#intro', start: 'top top', end: 'bottom top', scrub: 0.5 },
    })
  })

  return () => motion.revert()
}
