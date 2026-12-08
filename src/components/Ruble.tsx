import { useState } from 'react'
import { Link } from 'react-router-dom'
import { moneyForms } from '../content'
import { Arrow, SectionLabel } from './Interface'

export function RubleDiagram({ initial = 2 }: { initial?: number }) {
  const [selected, setSelected] = useState(initial)
  const active = moneyForms[selected]

  return (
    <div className="ruble-diagram">
      <div className="equation display" aria-label="Один рубль равен одному рублю в каждой из трёх форм">
        {moneyForms.map((form, index) => (
          <div className="equation-unit" key={form.id}>
            {index > 0 && <span className="equation-equals" aria-hidden="true">=</span>}
            <button
              type="button"
              className="equation-number"
              aria-label={form.title}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
            >1</button>
          </div>
        ))}
      </div>
      <div className="form-switch grid grid-cols-3" role="group" aria-label="Формы рубля">
        {moneyForms.map((form, index) => (
          <button type="button" key={form.id} aria-pressed={index === selected} onClick={() => setSelected(index)}>
            <span className="form-switch-index">0{index + 1} / </span>{form.title}
            <span aria-hidden="true">{index === selected ? '−' : '+'}</span>
          </button>
        ))}
      </div>
      <div className="form-copy" aria-live="polite">
        <h3 className="micro">{active.noun}</h3>
        <p key={active.id}>{active.text}</p>
      </div>
    </div>
  )
}

export default function Ruble() {
  return (
    <section id="ruble" className="screen red-section" aria-labelledby="ruble-title">
      <div className="wrap screen-wrap">
        <SectionLabel>03 — ЦИФРОВОЙ РУБЛЬ</SectionLabel>
        <div className="section-lead">
          <h2 id="ruble-title" className="display section-title" data-reveal>Один рубль.<br />Три формы.</h2>
          <div className="lead-copy">
            <p>Новые способы платить знакомыми деньгами.</p>
            <p>Выберите форму, чтобы узнать, где хранятся рубли и как ими пользоваться.</p>
          </div>
        </div>
        <RubleDiagram />
        <div className="section-foot micro">
          <span>1 наличный ₽ = 1 безналичный ₽ = 1 цифровой ₽</span>
          <Link className="text-link" to="/learn">Открыть журнал <Arrow /></Link>
        </div>
      </div>
    </section>
  )
}
