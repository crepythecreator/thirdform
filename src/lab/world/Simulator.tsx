import { useLayoutEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { Arrow } from '../../components/Interface'
import { storyPath } from '../content'
import { recordSimulation, useLabProgress, useLabVisit } from '../progress'
import { places, scenarioIds } from './registry'
import { scenarios } from './scenarios'
import WorldShell from './WorldShell'

type ScenarioId = typeof scenarioIds[number]

export function SimulatorEngine({ id, city }: { id: ScenarioId; city?: string }) {
  const scenario = scenarios[id]
  const [nodeId, setNode] = useState('start')
  const [choice, setChoice] = useState<string>()
  const heading = useRef<HTMLHeadingElement>(null)
  const [changed, setChanged] = useState(false)
  const { progress } = useLabProgress()
  const step = scenario.nodes[nodeId]
  const outcome = 'success' in step ? step : undefined
  useLayoutEffect(() => {
    if (changed) heading.current?.focus({ preventScroll: true })
  }, [nodeId, changed])

  const reset = () => {
    setChoice(undefined)
    setNode('start')
    setChanged(true)
    if (nodeId === 'start') heading.current?.focus({ preventScroll: true })
  }

  return (
    <section className="simulator" aria-label="Учебная симуляция">
      <p className="micro simulator-notice">Учебная симуляция — реальные деньги не используются</p>
      <div className="world-panel simulator-console">
        <div className="simulator-amount"><span className="micro">Условная сумма</span><strong className="display">{scenario.amount}</strong></div>
        <div className="simulator-content" key={nodeId}>
          {'edges' in step ? (
            <form onSubmit={(event) => {
              event.preventDefault()
              if (!choice) return
              const next = scenario.nodes[choice]
              if ('success' in next) recordSimulation(id, choice, next.success, city)
              setNode(choice)
              setChoice(undefined)
              setChanged(true)
            }}>
              <h2 ref={heading} tabIndex={-1}>{step.prompt}</h2><p>{step.fact}</p>
              <fieldset className="lab-options"><legend className="sr-only">Выберите действие</legend>
                {step.edges.map((edge) => (
                  <label key={edge.to}><input type="radio" name={`sim-${id}-${nodeId}`} checked={choice === edge.to} onChange={() => setChoice(edge.to)} /> <span>{edge.label}</span></label>
                ))}
              </fieldset>
              <div className="lab-actions">
                <button type="submit" className="button button-red" disabled={!choice}>Проверить решение <Arrow /></button>
                {nodeId !== 'start' && <button type="button" className="button lab-outline" onClick={reset}>Начать заново</button>}
              </div>
            </form>
          ) : outcome && (
            <>
              <h2 ref={heading} tabIndex={-1}>{outcome.title}</h2>
              <p>{outcome.explanation}</p>
              {outcome.success && <div className="simulator-flow" role="img" aria-label="Учебный маршрут от решения к результату">
                <span>Решение</span><svg viewBox="0 0 124 30" aria-hidden="true"><path d="M12 15h100" /><circle cx="12" cy="15" r="6" /></svg><span>Результат</span>
              </div>}
              <p className="micro" role="status">{outcome.success ? 'Успешное прохождение' : 'Попытка с ошибкой'}</p>
              <div className="lab-actions">
                <button type="button" className="button lab-outline" onClick={reset}>Начать заново</button>
                {city && <Link className="button button-red" to={`/learn/city?place=${city}`}>К карте <Arrow /></Link>}
                <Link className="text-link" to={storyPath(scenario.story)}>Связанная история <Arrow direction="diagonal" /></Link>
              </div>
            </>
          )}
        </div>
      </div>
      <a className="text-link simulator-source" href={id === 'qr' || id === 'call' ? 'https://www.cbr.ru/information_security/pmp/' : 'https://www.cbr.ru/faq/dr/'}>Источник · Банк России <Arrow direction="diagonal" /></a>
      {progress.world.simulations[id]?.success && <p className="micro simulator-saved">Успешное прохождение сохранено в FORM ID</p>}
    </section>
  )
}

export default function Simulator() {
  const { id } = useParams()
  const [query] = useSearchParams()
  const scenarioId = scenarioIds.find((item) => item === id)
  const city = places.find((place) => place.id === query.get('city') && place.activity === id)?.id
  const scenario = scenarioId ? scenarios[scenarioId] : undefined
  useLabVisit(scenarioId ? `/learn/simulator/${scenarioId}${city ? `?city=${city}` : ''}` : '/learn/simulator')
  if (id && !scenarioId) return <Navigate to="/learn/simulator" replace />
  return (
    <WorldShell section="/learn/simulator" title={scenario?.title ?? 'Симуляторы.'} caption={scenario?.about ?? 'Шесть учебных ситуаций. Выберите решение и посмотрите на его последствия.'}>
      {scenarioId ? <><Link className="text-link" to="/learn/simulator"><Arrow direction="left" /> Все симуляторы</Link><SimulatorEngine key={scenarioId} id={scenarioId} city={city} /></> :
        <ol className="world-editorial-list">
          {scenarioIds.map((item, index) => <li key={item}><Link to={`/learn/simulator/${item}`}>
            <span className="micro">0{index + 1}</span><div><h2>{scenarios[item].title}</h2><p>{scenarios[item].about}</p></div><Arrow direction="diagonal" />
          </Link></li>)}
        </ol>}
    </WorldShell>
  )
}
