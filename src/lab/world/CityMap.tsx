import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Arrow } from '../../components/Interface'
import { useLabProgress, useLabVisit } from '../progress'
import { places } from './registry'
import WorldShell from './WorldShell'
import type { CSSProperties } from 'react'

type Place = typeof places[number]
const buildings = {
  kremlin: 'M444 142v-38h12V93h12v11h16v12h31V96l19-17 19 17v46Zm71-28v28m21-26h8m-85 16h26m2-17h13',
  fair: 'M130 288v-30h12v-15l51-26 48 26v15h13v30Zm15-29h94m-73 28v-25m24 25v-25m22 25v-25m-65-43h89',
  warehouses: 'M135 139v-38l28-20 27 20 24-19 27 19 26-19 15 13v44Zm8-11h127m-99-31v41m31-37v37m39-41v41m-91-28h18m15 0h14m13 0h28m11 0h19',
  city: 'M448 306v-34h18v-51h29v85m16 0v-44h30v44m15 0v-69h31v69m-151 0h164m-123-71h7m-7 12h7m-7 12h7m38 20h8m36-29h8m-8 12h8',
}

export default function CityMap() {
  const [query, setQuery] = useSearchParams()
  const explicit = places.find((place) => place.id === query.get('place'))
  const selected = explicit ?? places[0]
  const [manualZoom, setManualZoom] = useState<number>()
  const zoom = manualZoom ?? (explicit ? 1.12 : 1)
  const { progress } = useLabProgress()
  const count = places.filter((place) => progress.world.field[place.id]).length
  useLabVisit(explicit ? `/learn/city?place=${selected.id}` : '/learn/city')

  function choose(place: Place) {
    setManualZoom(undefined)
    setQuery({ place: place.id }, { preventScrollReset: true })
  }

  return (
    <WorldShell section="/learn/city" title="Нижний Новгород." caption="Четыре точки города, четыре исследования о форме денег, торговле и безопасности. Схема стилизована.">
      <div className="city-lab-layout">
        <div>
          <div className="city-lab-map">
            <svg viewBox="0 0 720 382" aria-label="Стилизованная карта Нижнего Новгорода">
              <g aria-hidden="true">
                <path className="city-map-grid" d="M30 30h660v322H30zM30 90h660M30 150h660M30 212h660M30 271h660M30 330h660M106 30v322M178 30v322M250 30v322M322 30v322M394 30v322M466 30v322M538 30v322M610 30v322" />
              </g>
              <g className="city-map-zoom" style={{ '--city-zoom': zoom, '--city-origin': `${selected.x / 7.2}% ${selected.y / 3.82}%` } as CSSProperties}>
                <g aria-hidden="true">
                  <path className="city-river-line" pathLength="1" d="M30 174c105-31 154-8 222 29s128-41 206-41 133 25 232 0M30 194c105-31 154-8 222 29s128-41 206-41 133 25 232 0M318 210c23 52 57 64 74 142m-88-140c18 52 49 67 65 140" />
                  <text x="54" y="218" className="city-river-label">ВОЛГА</text><text x="329" y="309" className="city-river-label">ОКА</text>
                </g>
                {places.map((place) => (
                  <g role="button" tabIndex={0} key={place.id} data-location={place.id} aria-label={place.name} aria-pressed={selected.id === place.id}
                    className="city-map-object" onClick={() => choose(place)} onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(place) }
                    }}>
                    <rect x={place.x - 89} y={place.y - 47} width="178" height="96" className="city-map-target" />
                    <path d={buildings[place.id]} className="city-building-line" pathLength="1" />
                    <text x={place.x} y={place.y + 43} textAnchor="middle">{place.index} / {place.name}</text>
                  </g>
                ))}
              </g>
            </svg>
          </div>
          <div className="city-map-controls" role="group" aria-label="Масштаб карты">
            <button type="button" aria-label="Уменьшить карту" onClick={() => setManualZoom(Math.max(1, zoom - .15))}>−</button>
            <button type="button" aria-label="Увеличить карту" onClick={() => setManualZoom(Math.min(1.6, zoom + .15))}>+</button>
            <button type="button" onClick={() => setManualZoom(1)}>Сбросить</button>
          </div>
        </div>
        <div>
          <div className="world-row-list" role="group" aria-label="Локации Нижнего Новгорода">
            {places.map((place) => <button key={place.id} type="button" aria-pressed={selected.id === place.id} onClick={() => choose(place)}>
              <span className="micro">{place.index}</span>{place.name}<Arrow direction="diagonal" />
            </button>)}
          </div>
          <section className="world-panel city-place" key={selected.id} aria-live="polite">
            <p className="micro">{selected.index} / {selected.name}</p>
            <h2>{selected.topic}</h2><p>{selected.detail}</p>
            <div className="lab-actions"><Link to={selected.href} className="button button-red">{progress.world.field[selected.id] ? 'Повторить исследование' : 'Открыть исследование'} <Arrow /></Link></div>
          </section>
        </div>
      </div>
      <div className="world-progress-line">
        <strong>Исследовано {count} из 4</strong>
        <span>Карточка CITY открывается после четырёх выполненных исследований.</span>
        {progress.world.awards['city-001'] && <Link className="text-link" to="/learn/archive?card=city-001">Смотреть карточку <Arrow /></Link>}
      </div>
    </WorldShell>
  )
}
