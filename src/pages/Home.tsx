import { dismissDialog } from '../components/dismissDialog'
import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Collection from '../components/Collection'
import City from '../components/City'
import FormMorph from '../components/FormMorph'
import LearningLink from '../components/LearningLink'
import PageTone, { useReadingSection } from '../components/PageTone'
import { Arrow, RubleMark, Wordmark } from '../components/Interface'
import type { PageTone as Tone } from '../merch'
import './home.css'

const chapters = [
  ['intro', 'Кампания'],
  ['about', 'Манифест'],
  ['drop', 'Коллекция'],
  ['city', 'Происхождение'],
  ['journal', 'Журнал'],
  ['scan', 'Доступ по QR'],
] as const

function Header({ current, tone, active }: { current: string; tone: Tone; active: boolean }) {
  const menu = useRef<HTMLDialogElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  const closeMenu = () => dismissDialog(menu.current)
  useEffect(() => {
    if (!active && menu.current?.open) menu.current.close()
  }, [active])

  return (
    <header className={`site-header home-header header--${tone}`}>
      <nav className="wrap header-inner" aria-label="Основная навигация">
        <a href="#intro" className="brand-link" aria-label="Третья форма, начало страницы"><Wordmark /></a>
        <a href="#drop" className="header-catalog" aria-current={current === 'drop' ? 'location' : undefined}>Коллекция <Arrow direction="diagonal" /></a>
        <Link className="home-journal-link text-link" to="/learn">FORM LAB</Link>
        <Link className="home-id-link text-link" to="/form-id">FORM ID</Link>
        <button className="home-menu-button" type="button" ref={trigger} aria-haspopup="dialog" aria-controls="primary-navigation" onClick={() => menu.current?.showModal()}>
          Меню <span aria-hidden="true">+</span>
        </button>
      </nav>
      <dialog className="home-menu" id="primary-navigation" aria-labelledby="nav-title" ref={menu} onCancel={(event) => {
        event.preventDefault()
        closeMenu()
      }} onClose={() => {
        if (document.activeElement?.tagName !== 'MAIN' && !document.activeElement?.closest('[data-tone]')) trigger.current?.focus({ preventScroll: true })
      }} onClick={(event) => {
        if (event.target === event.currentTarget) closeMenu()
      }}>
        <div className="home-menu-content">
          <div className="home-menu-head">
            <h2 id="nav-title" className="micro">Разделы сайта</h2>
            <button type="button" onClick={closeMenu} autoFocus>Закрыть <span aria-hidden="true">×</span></button>
          </div>
          <ul>
            {chapters.map(([id, name], index) => (
              <li key={id} style={{ '--menu-index': index } as CSSProperties}>
                <a href={`#${id}`} aria-current={current === id ? 'location' : undefined} onClick={(event) => {
                  event.preventDefault()
                  dismissDialog(menu.current, () => {
                    if (window.location.hash === `#${id}`) document.getElementById(id)?.scrollIntoView()
                    else window.location.hash = id
                    document.getElementById(id)?.focus({ preventScroll: true })
                  })
                }}><span className="micro">0{index + 1}</span> {name} <Arrow direction="diagonal" /></a>
              </li>
            ))}
            <li><Link to="/learn" onClick={closeMenu}>FORM LAB <Arrow direction="diagonal" /></Link></li>
            <li><Link to="/form-id" onClick={closeMenu}>FORM ID <Arrow direction="diagonal" /></Link></li>
          </ul>
        </div>
      </dialog>
    </header>
  )
}

function Intro({ animate }: { animate: boolean }) {
  return (
    <section id="intro" data-intro-motion={animate ? '' : undefined} className="campaign chapter" data-tone="warm" tabIndex={-1} aria-labelledby="hero-title">
      <div className="campaign-stage">
        <figure className="campaign-media">
          <img src="/images/merch/campaign.webp" width="1536" height="1024" alt="Две модели в молочной футболке и чёрном худи с шопером на тёмно-красном фоне" fetchPriority="high" data-critical-image onLoad={(event) => { event.currentTarget.dataset.photoReady = 'true' }} onError={(event) => { event.currentTarget.dataset.photoFailed = 'true' }} />
        </figure>
        <div className="wrap campaign-wrap">
          <p className="micro campaign-kicker"><span aria-hidden="true">/</span> DROP 001 · ЦИФРОВОЙ РУБЛЬ</p>
          <h1 id="hero-title" className="display campaign-title">
            <span className="title-mask"><span>Вне</span></span>
            <span className="title-mask"><span>материи.</span></span>
          </h1>
          <div className="campaign-action">
            <p>Одежда и аксессуары<br />о трёх формах рубля.</p>
            <a className="button campaign-cta" href="#drop">Смотреть коллекцию <Arrow direction="diagonal" /></a>
          </div>
          <div className="campaign-bottom micro">
            <span>Нижний Новгород</span>
            <span className="campaign-mark"><RubleMark animate={animate} /></span>
            <a className="text-link" href="#about" aria-label="К манифесту">Листайте <Arrow direction="down" /></a>
          </div>
        </div>
        <div className="campaign-title-layer" aria-hidden="true">
          <div className="wrap campaign-wrap">
            <div className="display campaign-title">
              <span className="title-mask"><span>Вне</span></span>
              <span className="title-mask"><span>материи.</span></span>
            </div>
            <span className="campaign-layer-action" />
            <span className="campaign-layer-bottom" />
          </div>
        </div>
      </div>
    </section>
  )
}

function Manifesto() {
  return (
    <section id="about" className="chapter manifesto" data-tone="dark" tabIndex={-1} aria-labelledby="about-title">
      <div className="wrap manifesto-layout">
        <div className="manifesto-copy">
          <p className="micro chapter-kicker">02 / Манифест</p>
          <h2 id="about-title" className="display section-title">Форма меняется<span>.</span></h2>
          <p className="manifesto-statement">Ценность остаётся.</p>
          <p>Футболка становится чертежом, чертёж — цифровым знаком. Так мы рассказываем об одной валюте, у которой три формы.</p>
        </div>
        <FormMorph />
      </div>
    </section>
  )
}

function JournalChapter() {
  return (
    <section className="chapter home-journal" id="journal" data-tone="warm" tabIndex={-1} aria-labelledby="home-journal-title">
      <span className="chapter-anchor" id="ruble" tabIndex={-1} />
      <div className="wrap home-journal-layout">
        <div className="home-journal-copy">
          <p className="micro chapter-kicker">05 / Открытый журнал</p>
          <h2 className="display section-title" id="home-journal-title">Три формы денег.</h2>
          <p>Как устроен цифровой рубль, что у него общего с наличными и откуда берутся мифы.</p>
          <Link className="button button-red" to="/learn">Открыть FORM LAB <Arrow direction="diagonal" /></Link>
        </div>
        <Link className="home-journal-feature" to="/learn/tri-formy-rublya">
          <div className="home-journal-image">
            <img src="/images/journal/forms-small.webp" width="760" height="507" alt="" decoding="async" fetchPriority="low" />
            <span className="display" aria-hidden="true">1=1=1</span>
          </div>
          <span className="home-journal-caption"><span><span className="micro">Разбор</span> Наличные, безналичные и цифровые</span><Arrow direction="diagonal" /></span>
        </Link>
      </div>
    </section>
  )
}

export default function Home({ active }: { active: boolean }) {
  const mainRef = useRef<HTMLElement>(null)
  const [introMotion, setIntroMotion] = useState(active)
  if (!active && introMotion) setIntroMotion(false)
  const visible = useReadingSection(mainRef, active)
  const current = visible?.id ?? 'intro'
  const tone = (visible?.dataset.tone as Tone | undefined) ?? 'warm'

  useEffect(() => {
    if (!active) return
    document.title = 'ТРЕТЬЯ ФОРМА — Вне материи'
    const main = mainRef.current
    if (!main) return
    let cancelled = false
    let dispose: (() => void) | undefined
    void import('../motion').then(({ mountMotion }) => {
      if (!cancelled) dispose = mountMotion(main)
    }).catch(() => undefined)
    return () => {
      cancelled = true
      dispose?.()
    }
  }, [active])

  return (
    <>
      <a className="skip-link" href="#main-content">К содержанию</a>
      {active && <PageTone tone={tone} />}
      <Header current={current} tone={tone} active={active} />
      <main id="main-content" ref={mainRef} className="home" tabIndex={-1}>
        <Intro animate={introMotion} />
        <Manifesto />
        <Collection />
        <City />
        <JournalChapter />
        <LearningLink />
      </main>
    </>
  )
}
