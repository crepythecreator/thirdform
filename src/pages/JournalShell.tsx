import type { ReactNode, RefObject } from 'react'
import { Link } from 'react-router-dom'
import { Arrow, Wordmark } from '../components/Interface'
import PageTone, { useReadingTone } from '../components/PageTone'
import type { PageTone as Tone } from '../merch'
import './journal.css'
import '../lab/lab.css'

export function JournalShell({ children, mainRef, initial = 'warm', labSection }: {
  children: ReactNode
  mainRef: RefObject<HTMLElement | null>
  initial?: Tone
  labSection?: 'lab' | 'modules' | 'journal' | 'challenge' | 'passport' | 'events'
}) {
  const tone = useReadingTone(mainRef, initial)

  return (
    <div className={labSection ? 'journal lab' : 'journal'}>
      <PageTone tone={tone} />
      <a className="skip-link" href="#journal-content">К содержанию</a>
      <header className={`site-header journal-header header--${tone}`}>
        <nav className="wrap header-inner" aria-label="Навигация журнала">
          <Link className="brand-link" to="/"><Wordmark /></Link>
          <div className="lab-global-links">
            <Link to="/#drop">Коллекция</Link>
            <Link to="/learn" aria-current={labSection && labSection !== 'passport' ? 'location' : undefined}>FORM LAB</Link>
            <Link to="/form-id" aria-current={labSection === 'passport' ? 'page' : undefined}>FORM ID</Link>
          </div>
        </nav>
      </header>
      <main id="journal-content" ref={mainRef} tabIndex={-1}>
        {labSection && <nav className="lab-local-nav" aria-label="Разделы FORM LAB">
          <div className="wrap">
            <Link to="/learn" aria-current={labSection === 'lab' ? 'page' : undefined}>Лаборатория</Link>
            <Link to="/learn#modules" aria-current={labSection === 'modules' ? 'location' : undefined}>Модули</Link>
            <Link to="/learn#materials" aria-current={labSection === 'journal' ? 'location' : undefined}>Журнал</Link>
            <Link to="/learn/events" aria-current={labSection === 'events' ? 'page' : undefined}>События</Link>
            {labSection === 'challenge' && <span aria-current="page">Задание</span>}
          </div>
        </nav>}
        {children}
      </main>
      <footer className="journal-footer">
        <div className="wrap site-footer">
          <Link to="/" className="display footer-wordmark">Третья форма</Link>
          <Link to="/#drop" className="text-link micro">Коллекция <Arrow direction="diagonal" /></Link>
        </div>
      </footer>
    </div>
  )
}
