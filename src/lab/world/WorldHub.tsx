import { Link } from 'react-router-dom'
import { Arrow } from '../../components/Interface'
import { reviewSchedule, useLabProgress } from '../progress'
import { worldLinks } from './registry'
import './world.css'

export default function WorldHub() {
  const { progress } = useLabProgress()
  const next = reviewSchedule(progress).find((review) => review.dueAt <= Date.now())
  return (
    <section className="world-hub lab-section" data-tone="light" aria-labelledby="world-hub-title">
      <div className="wrap">
        <div className="world-hub-head">
          <div><p className="micro lab-eyebrow">FORM LAB / SEASON 001</p><h2 className="display" id="world-hub-title">Продолжение.</h2></div>
          <Link className="text-link" to={next ? '/learn/releases?tab=review' : '/learn/releases'}>
            {next ? `Повторить тему · ${next.module.name}` : 'Открыть ленту выпуска'} <Arrow />
          </Link>
        </div>
        <div className="world-entry-grid">
          {worldLinks.filter(({ path }) => path !== '/learn/releases').map((link) => (
            <Link key={link.path} to={link.path}>
              <span className="micro">{link.title}</span><strong className="display">{link.name}</strong><p>{link.detail}</p><Arrow direction="diagonal" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
