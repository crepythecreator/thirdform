import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Arrow } from '../../components/Interface'
import { JournalShell } from '../../pages/JournalShell'
import { worldLinks } from './registry'
import './world.css'

export function WorldIndex({ current }: { current?: string }) {
  return (
    <nav aria-label="Пространства FORM LAB" className="world-index">
      {worldLinks.map((link) => (
        <Link key={link.path} to={link.path} aria-current={current === link.path ? 'location' : undefined}>
          {link.title}<Arrow direction="diagonal" />
        </Link>
      ))}
    </nav>
  )
}

export default function WorldShell({ section, title, caption, children }: { section: string; title: string; caption: string; children: ReactNode }) {
  const mainRef = useRef<HTMLElement>(null)
  const item = worldLinks.find((link) => link.path === section)
  useEffect(() => { document.title = `${title} — FORM LAB · ТРЕТЬЯ ФОРМА` }, [title])
  return (
    <JournalShell mainRef={mainRef} labSection="lab">
      <section className="world-shell" data-tone="warm">
        <div className="wrap">
          <div className="world-top">
            <nav aria-label="Текущий раздел" className="world-crumbs">
              <Link to="/learn">FORM LAB</Link><span aria-hidden="true">/</span>
              <Link to={section} aria-current="location">{item?.name}</Link>
            </nav>
            <WorldIndex current={section} />
          </div>
          <div className="world-heading">
            <h1 className="display" data-page-title tabIndex={-1}>{title}</h1>
            <p>{caption}</p>
          </div>
          {children}
        </div>
      </section>
    </JournalShell>
  )
}
