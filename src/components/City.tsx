import { useState } from 'react'
import { cityPlaces } from '../content'
import { SectionLabel } from './Interface'

const monuments = ['kremlin', 'fair', 'strelka'] as const

export default function City() {
  const [selected, setSelected] = useState(1)
  const place = cityPlaces[selected]

  return (
    <section id="city" className="screen paper-section" aria-labelledby="city-title">
      <div className="wrap screen-wrap">
        <SectionLabel>04 — НИЖНИЙ НОВГОРОД</SectionLabel>
        <div className="section-lead city-lead">
          <h2 id="city-title" className="display section-title" data-reveal>Город обмена.<br />Город перемен.</h2>
          <div className="city-fact" aria-live="polite">
            <p className="display" key={place.fact}>{place.fact}</p>
            <span className="micro">{place.unit}</span>
          </div>
        </div>
        <div className="skyline" data-skyline role="img" aria-label="Архитектурные контуры Нижнего Новгорода: кремль, ярмарка и собор Александра Невского на Стрелке">
          <div className="skyline-buildings">
            {monuments.map((file, index) => (
              <img key={file} className={index === selected ? 'monument monument--active' : 'monument'} src={`/images/${file}.svg`} alt="" loading="lazy" decoding="async" />
            ))}
          </div>
          <img className="skyline-shore" src="/images/shore.svg" alt="" loading="lazy" decoding="async" />
          <svg className="skyline-river" viewBox="0 0 1240 40" fill="none" aria-hidden="true">
            <path data-trace pathLength="1" d="M1 20C134 20 154 33 288 33S493 12 627 12s223 16 337 16S1109 8 1239 8" />
            <path data-trace pathLength="1" d="M1 31c123 0 192 8 284 8s193-15 330-15 249 13 343 13 168-18 281-18" />
          </svg>
        </div>
        <div className="city-info">
          <div className="city-switch grid" role="group" aria-label="Места Нижнего Новгорода">
            {cityPlaces.map(({ title }, index) => (
              <button type="button" className="micro" key={title} aria-pressed={index === selected} onClick={() => setSelected(index)}>
                0{index + 1} / {title}
              </button>
            ))}
          </div>
          <p className="city-description" key={place.title} aria-live="polite">{place.text}</p>
          <p className="micro city-rivers">Ока + Волга<br />Движение ценностей</p>
        </div>
      </div>
    </section>
  )
}
