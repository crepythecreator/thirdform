import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigationType } from 'react-router-dom'
import Collection from '../components/Collection'
import City from '../components/City'
import LearningLink from '../components/LearningLink'
import Ruble from '../components/Ruble'
import PageTone from '../components/PageTone'
import type { PageTone as Tone } from '../merch'
import { touchSectionScrollQuery, useSectionScroll } from '../components/useSectionScroll'
import { Arrow, RubleMark, SectionLabel, Wordmark } from '../components/Interface'

const sectionTones = {
  intro: 'oxblood',
  drop: 'warm',
  about: 'dark',
  ruble: 'red',
  city: 'light',
  scan: 'dark',
} as const satisfies Record<string, Tone>
const navigation = [
  ['drop', 'Коллекция'],
  ['about', 'О проекте'],
  ['ruble', 'Цифровой рубль'],
  ['city', 'Нижний Новгород'],
] as const

type Section = keyof typeof sectionTones
let introduced = false
const touchScrollPositions = new Map<string, { sectionId: string; offset: number }>()

function Header({ current, tone }: { current: Section; tone: Tone }) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!menuOpen) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButton.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [menuOpen])

  return (
    <header className={`site-header header--${tone}`}>
      <div className="wrap header-inner">
        <a href="#intro" className="brand-link" onClick={() => setMenuOpen(false)}><Wordmark /></a>
        <button ref={menuButton} type="button" className="menu-toggle micro" aria-expanded={menuOpen} aria-controls="primary-navigation" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? 'Закрыть' : 'Меню'}
          <span aria-hidden="true">{menuOpen ? '×' : '+'}</span>
        </button>
        <nav id="primary-navigation" className={`primary-nav${menuOpen ? ' primary-nav--open' : ''}`} aria-label="Разделы сайта">
          {navigation.map(([id, name]) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? 'location' : undefined} onClick={() => setMenuOpen(false)}>{name}</a>
          ))}
          <Link className="mobile-learn" to="/learn">Читать журнал <Arrow direction="diagonal" /></Link>
        </nav>
        <Link className="button header-action" to="/learn">Читать журнал <Arrow direction="diagonal" /></Link>
      </div>
    </header>
  )
}

function Intro({ imageRef }: { imageRef: React.RefObject<HTMLImageElement | null> }) {
  return (
    <section id="intro" className="screen hero campaign" data-enter aria-labelledby="hero-title">
      <figure className="campaign-media" data-hero-photo data-moment="campaign">
        <div className="hero-photo">
          <img ref={imageRef} src="/images/merch/campaign.webp" width="1536" height="1024" alt="Две модели в молочной футболке и чёрном худи с шопером на тёмно-красном фоне" fetchPriority="high" />
        </div>
      </figure>
      <div className="wrap campaign-wrap">
        <p className="micro campaign-kicker" data-hero-fade><span aria-hidden="true">/</span> DROP 001 · ВНЕ МАТЕРИИ</p>
        <div className="campaign-identity">
          <h1 id="hero-title" className="display campaign-title">
            <span className="title-mask"><span data-hero-line>Третья</span></span>
            <span className="title-mask"><span data-hero-line>Форма</span></span>
          </h1>
          <div className="campaign-action" data-hero-fade>
            <p>Одежда и аксессуары<br />о трёх формах рубля.</p>
            <a className="button button-light" href="#drop">Смотреть коллекцию <Arrow direction="diagonal" /></a>
          </div>
        </div>
        <div className="campaign-bottom micro" data-hero-fade>
          <span>Нижний Новгород</span>
          <span className="campaign-mark"><RubleMark animate /></span>
          <a className="text-link" href="#drop" aria-label="Листайте к коллекции">Листайте <Arrow direction="down" /></a>
        </div>
      </div>
    </section>
  )
}

function Philosophy() {
  return (
    <section id="about" className="screen philosophy philosophy-editorial" aria-labelledby="about-title">
      <div className="wrap screen-wrap">
        <SectionLabel>О ПРОЕКТЕ</SectionLabel>
        <div className="philosophy-body">
          <h2 id="about-title" className="display section-title" data-reveal>Деньги<br />меняют<br />форму<span>.</span></h2>
          <div className="philosophy-mark"><RubleMark /></div>
        </div>
        <div className="philosophy-text">
          <p>Ценность остаётся.</p>
          <p>Мы из Нижнего Новгорода, города, который вырос на обмене товарами и идеями. «Третья форма» продолжает этот разговор через одежду, искусство и городскую культуру.</p>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  const { key, hash } = useLocation()
  const navigationType = useNavigationType()
  const entryKey = key + hash
  const currentEntry = useRef(entryKey)
  const initialEntry = useRef({ entryKey, hash, restore: navigationType === 'POP' })
  const mainRef = useRef<HTMLElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const [current, setCurrent] = useState<Section>('intro')
  useSectionScroll(mainRef)
  const [introState, setIntroState] = useState<'loading' | 'opening' | 'done'>(() =>
    introduced || window.location.hash || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'done' : 'loading')

  useLayoutEffect(() => {
    currentEntry.current = entryKey
  }, [entryKey])

  useLayoutEffect(() => {
    const main = mainRef.current
    if (!main) return
    const touchScroll = window.matchMedia(touchSectionScrollQuery)
    const panels = Array.from(main.querySelectorAll<HTMLElement>('.screen'))
    const entry = initialEntry.current
    document.documentElement.classList.add('home-snap')

    const frame = requestAnimationFrame(() => {
      const saved = entry.restore && touchScroll.matches ? touchScrollPositions.get(entry.entryKey) : undefined
      const panel = saved && panels.find((section) => section.id === saved.sectionId)
      if (panel) {
        const bounds = panel.getBoundingClientRect()
        const offset = Math.min(saved.offset, Math.max(0, bounds.height - main.clientHeight))
        main.scrollTo({ top: main.scrollTop + bounds.top - main.getBoundingClientRect().top + offset, behavior: 'instant' })
      } else if (entry.hash) {
        document.getElementById(entry.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
      }
    })

    return () => {
      cancelAnimationFrame(frame)
      if (touchScroll.matches) {
        const viewportTop = main.getBoundingClientRect().top
        const panel = panels.find((section) => section.getBoundingClientRect().bottom > viewportTop + 1)
        if (panel) {
          const offset = Math.max(0, viewportTop - panel.getBoundingClientRect().top)
          touchScrollPositions.set(currentEntry.current, { sectionId: panel.id, offset })
        }
      }
      document.documentElement.classList.remove('home-snap')
    }
  }, [])

  useEffect(() => {
    const main = mainRef.current
    if (!main) return
    const panels = main.querySelectorAll('.screen')
    const touchScroll = window.matchMedia(touchSectionScrollQuery)
    let observer: IntersectionObserver

    function observe() {
      observer?.disconnect()
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setCurrent(entry.target.id as Section)
        }
      }, {
        root: touchScroll.matches ? main : null,
        rootMargin: '-20% 0px -79% 0px',
      })

      panels.forEach((section) => observer.observe(section))
    }

    observe()
    touchScroll.addEventListener('change', observe)
    return () => {
      observer.disconnect()
      touchScroll.removeEventListener('change', observe)
    }
  }, [])

  useEffect(() => {
    if (introState !== 'loading') return
    let cancelled = false
    const minimum = window.setTimeout(() => {
      const opening = () => {
        if (cancelled) return
        introduced = true
        setIntroState('opening')
      }
      void imageRef.current?.decode().then(opening, opening)
    }, 420)
    const timeout = window.setTimeout(() => {
      introduced = true
      setIntroState('opening')
    }, 1100)
    return () => {
      cancelled = true
      window.clearTimeout(minimum)
      window.clearTimeout(timeout)
    }
  }, [introState])

  useEffect(() => {
    if (introState !== 'opening') return
    const timeout = window.setTimeout(() => setIntroState('done'), 700)
    return () => window.clearTimeout(timeout)
  }, [introState])

  const motionReady = introState !== 'loading'
  useEffect(() => {
    if (!motionReady || !mainRef.current) return
    let cancelled = false
    let dispose: (() => void) | undefined
    const main = mainRef.current
    void import('../motion').then(({ mountMotion }) => {
      if (!cancelled) dispose = mountMotion(main)
    })
    return () => {
      cancelled = true
      dispose?.()
    }
  }, [motionReady])

  return (
    <>
      <a className="skip-link" href="#main-content">К содержанию</a>
      <PageTone tone={sectionTones[current]} />
      <Header current={current} tone={sectionTones[current]} />
      <main id="main-content" ref={mainRef} className="home" tabIndex={-1}>
        <Intro imageRef={imageRef} />
        <Collection />
        <Philosophy />
        <Ruble />
        <City />
        <LearningLink />
      </main>
      {introState !== 'done' && (
        <div className={`preloader preloader--${introState}`} aria-hidden="true">
          <div className="preloader-icon"><RubleMark /><span /></div>
        </div>
      )}
    </>
  )
}
