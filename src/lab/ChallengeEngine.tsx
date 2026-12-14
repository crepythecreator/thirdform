import { useId, useLayoutEffect, useReducer, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { challengePath, evaluate, modulePath, modules, storyPath } from './content'
import type { Challenge, ChallengeInput } from './content'
import { recordAttempt, saveDraft, updateReview, useLabProgress } from './progress'
import { KnowledgeCard } from './LabGraphic'

const formatter = new Intl.NumberFormat('ru-RU')
const amountLabel = (value: number) => `${formatter.format(value)} ₽`
const startInput = (challenge: Challenge): ChallengeInput => ({
  choice: '',
  order: challenge.kind === 'sequence' ? challenge.items.map(({ id }) => id) : [],
  groups: {},
  amount: challenge.kind === 'amount' ? String(challenge.seed) : '',
})

type Stage = { input: ChallengeInput; result: boolean | null; awarded?: string }
type Action = { type: 'edit'; input: ChallengeInput } | { type: 'answer'; correct: boolean; awarded?: string } | { type: 'retry'; input: ChallengeInput }
function reducer(stage: Stage, action: Action): Stage {
  switch (action.type) {
    case 'edit': return { input: action.input, result: null }
    case 'answer': return { ...stage, result: action.correct, awarded: action.awarded }
    case 'retry': return { input: action.input, result: null }
  }
}

export function AmountComparison({ value }: { value: number }) {
  return (
    <dl className="lab-amounts" aria-label="Одинаковый номинал в трёх формах">
      {['Наличные', 'Безналичные', 'Цифровые'].map((name) => <div key={name}><dt>{name}</dt><dd>{amountLabel(value)}</dd></div>)}
    </dl>
  )
}

export default function ChallengeEngine({ challenge, embedded = false, city, review, practice = false }: { challenge: Challenge; embedded?: boolean; city?: string; review?: { id: string; stage: number }; practice?: boolean }) {
  const { progress } = useLabProgress()
  const uid = useId()
  const instruction = useRef<HTMLParagraphElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const previous = useRef(new Map<string, number>())
  const moved = useRef<{ id: string; direction: number } | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const draft = review || practice ? undefined : progress.drafts[challenge.id]
  const validOrder = challenge.kind !== 'sequence' || (draft && draft.order.length === challenge.items.length &&
    new Set(draft.order).size === challenge.items.length && draft.order.every((id) => challenge.items.some((item) => item.id === id)))
  const [stage, dispatch] = useReducer(reducer, {
    input: draft && validOrder ? draft : startInput(challenge),
    result: draft && validOrder && (!city || progress.world.field[city]) ? progress.results[challenge.id] ?? null : null,
  })
  const { input, result } = stage
  const module = modules.find(({ tasks }) => tasks.includes(challenge.id))
  const nextTask = module?.tasks[module.tasks.indexOf(challenge.id) + 1]
  const award = modules.find(({ id }) => id === stage.awarded)
  const sequence = challenge.kind === 'sequence' ? [...new Set(input.order)].map((id) => challenge.items.find((item) => item.id === id)).filter((item) => item !== undefined) : []
  const validAmount = /^\d+$/.test(input.amount) && Number(input.amount) >= 100 && Number(input.amount) <= 10000
  const ready = challenge.kind === 'sort' ? challenge.items.every(({ id }) => input.groups[id]) :
    challenge.kind === 'amount' ? validAmount && /^\d+$/.test(input.choice) : challenge.kind === 'sequence' ? sequence.length === challenge.items.length : Boolean(input.choice)

  useLayoutEffect(() => {
    for (const row of list.current?.querySelectorAll<HTMLElement>('[data-item]') ?? []) {
      const start = previous.current.get(row.dataset.item ?? '')
      if (start === undefined || window.matchMedia('(prefers-reduced-motion: reduce)').matches) continue
      const shift = start - row.getBoundingClientRect().top
      if (shift) row.animate([{ transform: `translateY(${shift}px)` }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.22,1,.36,1)' })
    }
    previous.current.clear()
    const focus = moved.current
    if (focus) {
      list.current?.querySelector<HTMLButtonElement>(`[data-item="${CSS.escape(focus.id)}"] [data-direction="${focus.direction}"]`)?.focus({ preventScroll: true })
      moved.current = null
    }
  }, [input.order])

  function edit(next: ChallengeInput) {
    if (!review && !practice) saveDraft(challenge.id, next)
    dispatch({ type: 'edit', input: next })
  }

  function move(index: number, step: number) {
    const order = [...input.order]
    const destination = index + step
    if (destination < 0 || destination >= order.length) return
    for (const row of list.current?.querySelectorAll<HTMLElement>('[data-item]') ?? []) {
      const top = row.getBoundingClientRect().top
      row.getAnimations().forEach((animation) => animation.cancel())
      previous.current.set(row.dataset.item ?? '', top)
    }
    const item = order[index]
    moved.current = { id: item, direction: step }
    setAnnouncement(`Шаг «${sequence[index].label}» теперь на позиции ${destination + 1}.`)
    order[index] = order[destination]
    order[destination] = item
    edit({ ...input, order })
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (!ready || result !== null) return
    const correct = evaluate(challenge, input)
    if (review) updateReview(review.id, correct ? 'correct' : 'incorrect', review.stage)
    const awarded = review || practice ? undefined : recordAttempt(challenge.id, correct, city)
    dispatch({ type: 'answer', correct, awarded: awarded?.id })
  }

  function retry() {
    const reset = startInput(challenge)
    if (!review && !practice) saveDraft(challenge.id, reset)
    dispatch({ type: 'retry', input: reset })
    instruction.current?.focus({ preventScroll: true })
  }

  return (
    <section className="lab-challenge" aria-labelledby={embedded ? `${uid}-title` : undefined}>
      {embedded && <h3 id={`${uid}-title`}>{challenge.title}</h3>}
      <p className="lab-instruction" ref={instruction} id={`${uid}-instruction`} tabIndex={-1}>{challenge.prompt}</p>
      {'graphic' in challenge && challenge.graphic && <div className="lab-task-graphic" aria-hidden="true">{challenge.graphic}</div>}
      <form onSubmit={submit} aria-labelledby={embedded ? `${uid}-title` : undefined} aria-describedby={`${uid}-instruction`}>
        <fieldset disabled={result !== null}>
          <legend className="sr-only">Ваше решение</legend>
          {'options' in challenge && <div className="lab-options">
            {challenge.options.map(({ id, label }) => <label key={id}><input type="radio" name={uid} value={id} checked={input.choice === id} onChange={() => edit({ ...input, choice: id })} /> <span>{label}</span></label>)}
          </div>}
          {challenge.kind === 'sort' && <div className="lab-sort">
            {challenge.items.map(({ id, label }) => <label key={id}>
              <span>{label}</span>
              <select value={input.groups[id] ?? ''} onChange={(event) => edit({ ...input, groups: { ...input.groups, [id]: event.target.value } })}>
                <option value="">Выберите категорию</option>
                {challenge.groups.map((group) => <option key={group.id} value={group.id}>{group.label}</option>)}
              </select>
            </label>)}
          </div>}
          {challenge.kind === 'sequence' && <ol className="lab-sequence" ref={list}>
            {sequence.map(({ id, label }, index) => <li key={id} data-item={id}>
              <span className="micro">{index + 1}</span><span>{label}</span>
              <button type="button" aria-label={`Выше: ${label}`} data-direction={-1} aria-disabled={index === 0} onClick={() => move(index, -1)}><Arrow direction="up" /></button>
              <button type="button" aria-label={`Ниже: ${label}`} data-direction={1} aria-disabled={index === sequence.length - 1} onClick={() => move(index, 1)}><Arrow direction="down" /></button>
            </li>)}
          </ol>}
          {challenge.kind === 'sequence' && <span className="sr-only" role="status">{announcement}</span>}
          {challenge.kind === 'amount' && <div className="lab-simulator">
            <label><span>Наличные, ₽</span><input type="number" min="100" max="10000" inputMode="numeric" value={input.amount} onChange={(event) => edit({ ...input, amount: event.target.value, choice: '' })} /></label>
            <label><span>Цифровые, ₽</span><input type="number" min="100" max="10000" inputMode="numeric" value={input.choice} onChange={(event) => edit({ ...input, choice: event.target.value })} /></label>
          </div>}
        </fieldset>
        {result === null && <button className="button button-red" type="submit" disabled={!ready}>Проверить <Arrow /></button>}
      </form>
      <div role="status" aria-live="polite">
        {result !== null && <div className="lab-feedback" data-correct={result}>
          <strong>{result ? 'Верное решение' : 'Попробуйте ещё раз'}</strong>
          <p>{challenge.explanation}</p>
          {challenge.kind === 'amount' && <AmountComparison value={Number(input.amount)} />}
        </div>}
      </div>
      {award && <div className="lab-earned"><KnowledgeCard module={award} date={progress.cards[award.id]} earned /><Link className="button button-red" to="/learn/archive">Открыть архив <Arrow /></Link></div>}
      {result !== null && <div className="lab-actions">
        <button type="button" className="button lab-outline" onClick={retry}>Повторить <Arrow /></button>
        {result && nextTask && !review && !city && <Link className="button button-red" to={challengePath(nextTask)}>Следующее задание <Arrow /></Link>}
        {result && module?.id === 'form' && !nextTask && !review && !practice && !city && <Link className="text-link" to={challengePath('nominal-post')}>Итоговая проверка <Arrow /></Link>}
        {result && module && !nextTask && !review && !city && <Link className="text-link" to={modulePath(module.id)}>К модулю <Arrow /></Link>}
        {challenge.id === 'diagnostic' && <Link className="text-link" to={modulePath('form')}>Начать с FORM <Arrow /></Link>}
        {city && <Link className="text-link" to={`/learn/city?place=${city}`}>К карте <Arrow /></Link>}
        {!embedded && !review && <Link className="text-link" to={storyPath(challenge.story)}>Связанная статья <Arrow direction="diagonal" /></Link>}
      </div>}
    </section>
  )
}
