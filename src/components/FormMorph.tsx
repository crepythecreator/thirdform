import { useState } from 'react'
import { merch, merchImage } from '../merch'
import { RubleMark } from './Interface'

const states = [
  { id: 'matter', name: 'Материя', caption: 'Хлопок, посадка и красный оттиск ₽.' },
  { id: 'outline', name: 'Контур', caption: 'Линии плеч, ворота и рукавов. Схема силуэта.' },
  { id: 'digit', name: 'Цифра', caption: 'Знак и формула остаются, когда исчезает ткань.' },
] as const

const silhouette = 'M224 17c-31 13-38 21-71 37-41 19-69 44-86 83L7 334c22 17 58 34 113 53-10 66-17 153-5 215 4 18 2 24 11 28l313 1c10-4 9-16 11-32 6-84-7-169-8-214 55-17 86-35 111-53l-73-195c-17-44-44-67-88-85-39-16-48-25-47-35-43 9-78 9-121 0Z'

export default function FormMorph() {
  const [selected, setSelected] = useState(0)
  const current = states[selected]

  return (
    <figure className="form-morph" data-form={current.id}>
      <div className="form-stage" aria-hidden="true">
        <div className="form-graph" />
        <p className="micro form-fig">OBJECT_01 <span>FIG. 0{selected + 1}</span></p>
        <div className="form-art">
          <img className="form-matter" src={merchImage(merch[0], 'front')} width="554" height="650" alt="" decoding="async" fetchPriority="low" />
          <svg className="form-outline" viewBox="0 0 554 650" fill="none">
            <path className="form-trace" pathLength="1" d={silhouette} />
            <path className="form-trace" pathLength="1" d="M224 17c2 35 28 62 59 63 33 0 62-27 62-63M69 137c29 51 56 145 51 250m360-250c-30 52-56 145-38 248M16 310l105 40m421-40-101 39M115 608h334m-226-586 60 14 62-14" />
            <path className="form-measure" d="M277 107v487M150 123h254M155 114v23m244-23v23m-253 424h262M146 551v21m262-21v21" />
            <g fill="currentColor">
              <circle cx="224" cy="17" r="5" /><circle cx="345" cy="17" r="5" /><circle cx="120" cy="387" r="5" /><circle cx="442" cy="385" r="5" />
            </g>
          </svg>
          <div className="form-digit">
            <svg viewBox="0 0 554 650" fill="none">
              <path className="form-trace" pathLength="1" d={silhouette} />
              <ellipse cx="277" cy="330" rx="246" ry="103" transform="rotate(-27 277 330)" />
              <ellipse cx="277" cy="330" rx="225" ry="81" transform="rotate(-27 277 330)" />
              <path className="form-measure" d="M39 330h477M277 122v416" />
            </svg>
            <RubleMark />
          </div>
        </div>
        <p className="micro form-coordinate">56°19′ N <span>1 = 1 = 1</span></p>
      </div>
      <figcaption className="form-caption">
        <div className="form-controls" role="group" aria-label="Представление изделия" onKeyDown={(event) => {
          const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
          if (!direction) return
          event.preventDefault()
          const next = (selected + direction + states.length) % states.length
          setSelected(next)
          event.currentTarget.querySelectorAll('button')[next]?.focus()
        }}>
          {states.map(({ id, name }, index) => (
            <button type="button" key={id} aria-pressed={selected === index} onClick={() => setSelected(index)}>
              <span className="micro" aria-hidden="true">0{index + 1}</span>{name}
            </button>
          ))}
        </div>
        <p aria-live="polite">{current.caption}</p>
      </figcaption>
    </figure>
  )
}
