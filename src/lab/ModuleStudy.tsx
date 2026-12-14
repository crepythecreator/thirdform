import { useState } from 'react'
import { AmountComparison } from './ChallengeEngine'

function FormStudy() {
  const [digital, setDigital] = useState(false)
  return (
    <div className="lab-study wrap">
      <div>
        <h2 className="display">Одна валюта.</h2>
        <p>Посмотрите, как меняется представление рубля. В обеих формах сумма равна 100 ₽.</p>
        <div className="lab-study-controls" role="group" aria-label="Представление рубля">
          <button type="button" className="button lab-outline" aria-pressed={!digital} onClick={() => setDigital(false)}>Банкнота</button>
          <button type="button" className="button lab-outline" aria-pressed={digital} onClick={() => setDigital(true)}>Цифровая запись</button>
        </div>
      </div>
      <figure className="lab-form-study" data-digital={digital}>
        <svg viewBox="0 0 360 180" role="img" aria-label={digital ? 'Цифровая запись, 100 рублей' : 'Условная банкнота, 100 рублей'}>
          <rect x="1" y="1" width="358" height="178" fill="none" stroke="currentColor" />
          <g className="lab-banknote">
            <rect x="18" y="20" width="324" height="140" fill="none" stroke="currentColor" />
            <ellipse cx="180" cy="90" rx="77" ry="58" fill="none" stroke="currentColor" />
            <path d="M37 53h55m-55 12h38m204 51h42m-54 12h54M40 118h43m190-60h48" fill="none" stroke="currentColor" />
            <text x="180" y="101" textAnchor="middle" fill="currentColor">100</text>
          </g>
          <g className="lab-digital-mark">
            <circle cx="180" cy="90" r="52" fill="none" stroke="currentColor" />
            <path d="M55 90h65m120 0h65M180 18v13m0 118v13" fill="none" stroke="currentColor" />
            <text x="180" y="102" textAnchor="middle" fill="currentColor">₽</text>
          </g>
        </svg>
        <figcaption className="micro" aria-live="polite">{digital ? 'Цифровая запись / 100 ₽' : 'Условная банкнота / 100 ₽'}</figcaption>
      </figure>
    </div>
  )
}

function ValueStudy() {
  const [raw, setRaw] = useState('500')
  const amount = Math.max(100, Math.min(10000, Math.round(Number(raw)) || 100))
  return (
    <div className="lab-study wrap">
      <div><h2 className="display">1 = 1 = 1</h2><p>Измените сумму. Все три значения меняются синхронно.</p></div>
      <div className="lab-amount-tool">
        <div className="lab-simulator">
          <label><span>Сравнить сумму</span><input type="range" min="100" max="10000" value={amount} onChange={(event) => setRaw(event.target.value)} /></label>
          <label><span>Сумма, ₽</span><input type="number" min="100" max="10000" value={raw} onChange={(event) => setRaw(event.target.value)} onBlur={() => setRaw(String(amount))} /></label>
        </div>
        <AmountComparison value={amount} />
      </div>
    </div>
  )
}

export default function ModuleStudy({ module }: { module: 'form' | 'value' }) {
  return <section className="lab-section lab-study-section" data-tone="light">{module === 'form' ? <FormStudy /> : <ValueStudy />}</section>
}
