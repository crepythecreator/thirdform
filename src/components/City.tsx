import { useState } from 'react'
import { cityPlaces } from '../content'
import { Arrow } from './Interface'

const monuments = [
  { name: 'kremlin', width: 352, height: 210 },
  { name: 'fair', width: 434, height: 210 },
  { name: 'strelka', width: 274, height: 210 },
] as const
const cityPhotoSource = 'https://commons.wikimedia.org/wiki/File:Nizhny_Novgorod._Kremlin_and_Strelka.jpg'

export default function City() {
  const [selected, setSelected] = useState(1)
  const place = cityPlaces[selected]

  return (
    <section id="city" className="chapter city-chapter" data-tone="warm" tabIndex={-1} aria-labelledby="city-title">
      <div className="wrap">
        <div className="city-heading">
          <div>
            <p className="micro chapter-kicker">04 / Происхождение</p>
            <h2 id="city-title" className="display section-title">Нижний<br />Новгород.</h2>
          </div>
          <p>Там, где сходятся Ока и Волга, торговля и обмен сформировали город. Его силуэты легли в основу графики коллекции.</p>
        </div>
        <figure className="city-atlas">
          <div className="city-atlas-frame">
            <img className="city-archive" src="/images/city-kremlin-strelka.webp" width="1240" height="855" alt="Вид на Стрелку и слияние Оки и Волги от стены Нижегородского кремля" fetchPriority="low" decoding="async" />
            <div className="city-grid-diagram">
              <div className="skyline" role="img" aria-label="Условные контуры Нижегородского кремля, ярмарки и собора Александра Невского на Стрелке">
                <div className="skyline-buildings">
                  {monuments.map(({ name, width, height }, index) => (
                    <img key={name} className={index === selected ? 'monument monument--active' : 'monument'} src={`/images/${name}.svg`} width={width} height={height} alt="" decoding="async" fetchPriority="low" />
                  ))}
                </div>
                <img className="skyline-shore" src="/images/shore.svg" width="1269" height="24" alt="" decoding="async" fetchPriority="low" />
                <svg className="skyline-river" viewBox="0 0 1240 40" fill="none" aria-hidden="true">
                  <path data-trace pathLength="1" d="M1 20C134 20 154 33 288 33S493 12 627 12s223 16 337 16S1109 8 1239 8" />
                  <path data-trace pathLength="1" d="M1 31c123 0 192 8 284 8s193-15 330-15 249 13 343 13 168-18 281-18" />
                </svg>
              </div>
            </div>
          </div>
          <figcaption className="city-atlas-caption micro">
            <span>FIG. 02 / Условная схема</span>
            <a className="text-link" href={cityPhotoSource}>Фото: Алексей Белобородов <Arrow direction="diagonal" /></a>
          </figcaption>
        </figure>
        <div className="city-meta">
          <div className="city-switch" role="group" aria-label="Места Нижнего Новгорода">
            {cityPlaces.map(({ title }, index) => (
              <button type="button" key={title} aria-pressed={index === selected} onClick={() => setSelected(index)}>
                <span className="micro" aria-hidden="true">0{index + 1}</span> {title}
              </button>
            ))}
          </div>
          <div className="city-fact" aria-live="polite" key={place.title}>
            <p className="display">{place.fact}</p>
            <span className="micro">{place.unit}</span>
            <p className="city-description">{place.text}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
