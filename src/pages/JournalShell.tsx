import { useEffect } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Arrow, Wordmark } from '../components/Interface'
import PageTone, { useReadingTone } from '../components/PageTone'
import type { PageTone as Tone } from '../merch'
import './journal.css'

export function JournalShell({ children, mainRef, initial = 'warm' }: {
  children: ReactNode
  mainRef: RefObject<HTMLElement | null>
  initial?: Tone
}) {
  const tone = useReadingTone(mainRef, initial)

  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <div className="journal">
      <PageTone tone={tone} />
      <a className="skip-link" href="#journal-content">К содержанию</a>
      <header className={`site-header journal-header header--${tone}`}>
        <nav className="wrap header-inner" aria-label="Навигация журнала">
          <Link className="brand-link" to="/"><Wordmark /></Link>
          <Link className="journal-nav-name" to="/learn">Журнал</Link>
          <Link className="text-link journal-nav-pass" to="/learn/tests">Тесты <Arrow direction="diagonal" /></Link>
        </nav>
      </header>
      <main id="journal-content" ref={mainRef} tabIndex={-1}>{children}</main>
      <footer className="journal-footer">
        <div className="wrap site-footer">
          <Link to="/" className="display footer-wordmark">Третья форма</Link>
          <Link to="/#drop" className="text-link micro">Коллекция <Arrow direction="diagonal" /></Link>
        </div>
      </footer>
    </div>
  )
}
