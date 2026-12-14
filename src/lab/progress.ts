import { useEffect, useSyncExternalStore } from 'react'
import { measure, useMeasureVisit } from '../operations/measure'
import { articles } from '../articles'
import { challenges, modules } from './content'
import type { ChallengeInput } from './content'
import { day, places, reviewIntervals, scenarioIds, worldAwardIds, worldResume } from './world/registry'
import type { WorldAwardId } from './world/registry'

type Attempt = { challengeId: string; correct: boolean; at: string }
type StoryVisit = { slug: string; opened: string; read?: string }
type Review = { stage: number; lastAttempt?: string; snoozedUntil?: string }
type FieldVisit = { at: string }
type SimulatorAttempt = { at: string; success: boolean; outcome: string; version: 1 }
type World = {
  field: Record<string, FieldVisit>
  simulations: Record<string, SimulatorAttempt>
  reviews: Record<string, Review>
  awards: Partial<Record<WorldAwardId, string>>
}
type Progress = {
  schemaVersion: 1
  attempts: Attempt[]
  first: Record<string, boolean>
  solved: string[]
  cards: Record<string, string>
  stories: StoryVisit[]
  drafts: Record<string, ChallengeInput>
  results: Record<string, boolean>
  world: World
  resume?: string
}
const key = 'third-form-lab-v1'
const emptyWorld: World = { field: {}, simulations: {}, reviews: {}, awards: {} }
const initial: Progress = { schemaVersion: 1, attempts: [], first: {}, solved: [], cards: {}, stories: [], drafts: {}, results: {}, world: emptyWorld }
const taskIds = new Set(challenges.map(({ id }) => id))
const storyIds = new Set(articles.map(({ slug }) => slug))
const moduleIds = new Set(modules.map(({ id }) => id))
const isDate = (value: unknown): value is string => typeof value === 'string' && !Number.isNaN(Date.parse(value))
const isMap = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === 'object' && !Array.isArray(value)

function validDraft(value: unknown): value is ChallengeInput {
  return isMap(value) && typeof value.choice === 'string' && typeof value.amount === 'string' &&
    Array.isArray(value.order) && value.order.every((item) => typeof item === 'string') &&
    isMap(value.groups) && Object.values(value.groups).every((item) => typeof item === 'string')
}

export function validResume(path: unknown): path is string {
  if (typeof path !== 'string') return false
  if (worldResume(path)) return true
  if (path === '/learn/route') return true
  const parts = path.split('?')[0].split('/')
  return parts[1] === 'learn' && (
    (parts.length === 3 && storyIds.has(parts[2])) ||
    (parts.length === 4 && ((parts[2] === 'modules' && moduleIds.has(parts[3])) || (parts[2] === 'challenges' && taskIds.has(parts[3]))))
  )
}

function entries<T>(value: unknown, accept: (id: string, value: unknown) => value is T): Record<string, T> {
  const valid: [string, T][] = []
  if (isMap(value)) {
    for (const [id, item] of Object.entries(value)) if (accept(id, item)) valid.push([id, item])
  }
  return Object.fromEntries(valid)
}

function loadWorld(value: unknown): World {
  if (!isMap(value)) return emptyWorld
  return {
    field: entries(value.field, (id, item): item is FieldVisit =>
      places.some((place) => place.id === id) && isMap(item) && isDate(item.at)),
    simulations: entries(value.simulations, (id, item): item is SimulatorAttempt =>
      (scenarioIds as readonly string[]).includes(id) && isMap(item) && isDate(item.at) && typeof item.success === 'boolean' &&
      typeof item.outcome === 'string' && item.version === 1),
    reviews: entries(value.reviews, (id, item): item is Review =>
      moduleIds.has(id) && isMap(item) && Number.isInteger(item.stage) && Number(item.stage) >= 0 && Number(item.stage) <= reviewIntervals.length &&
      (!item.lastAttempt || isDate(item.lastAttempt)) && (!item.snoozedUntil || isDate(item.snoozedUntil))),
    awards: entries(value.awards, (id, item): item is string => (worldAwardIds as readonly string[]).includes(id) && isDate(item)),
  }
}

function withWorldAwards(progress: Progress): Progress {
  const { world } = progress
  const awards = { ...world.awards }
  const at = new Date().toISOString()
  if (!awards['payment-fieldwork'] && progress.solved.includes('payment-order') && world.simulations.payment?.success) awards['payment-fieldwork'] = at
  if (!awards['city-001'] && places.every((place) => world.field[place.id])) awards['city-001'] = at
  if (!awards['season-001'] && awards['payment-fieldwork'] && awards['city-001'] && modules.every((module) => progress.cards[module.id])) awards['season-001'] = at
  if (!awards['review-001'] && Object.values(world.reviews).some((review) => review.stage > 0)) awards['review-001'] = at
  return { ...progress, world: { ...world, awards } }
}

let available = true
function load(raw?: string | null): Progress {
  try {
    const data: unknown = JSON.parse((raw === undefined ? localStorage.getItem(key) : raw) ?? 'null')
    available = true
    if (!isMap(data) || data.schemaVersion !== 1) return initial
    const solved = Array.isArray(data.solved) ? data.solved.filter((id) => taskIds.has(id)) : []
    return {
      schemaVersion: 1,
      solved: [...new Set<string>(solved)],
      first: entries(data.first, (id, value): value is boolean => taskIds.has(id) && typeof value === 'boolean'),
      cards: entries(data.cards, (id, value): value is string => moduleIds.has(id) && isDate(value)),
      attempts: Array.isArray(data.attempts) ? data.attempts.filter((a) => isMap(a) && typeof a.challengeId === 'string' && taskIds.has(a.challengeId) && typeof a.correct === 'boolean' && isDate(a.at)).slice(-100) : [],
      stories: Array.isArray(data.stories) ? data.stories.filter((s) => isMap(s) && typeof s.slug === 'string' && storyIds.has(s.slug) && isDate(s.opened) && (!s.read || isDate(s.read))) : [],
      drafts: entries(data.drafts, (id, value): value is ChallengeInput => taskIds.has(id) && validDraft(value)),
      results: entries(data.results, (id, value): value is boolean => taskIds.has(id) && typeof value === 'boolean'),
      world: loadWorld(data.world),
      resume: validResume(data.resume) ? data.resume : undefined,
    }
  } catch (error) {
    available = error instanceof SyntaxError
    return initial
  }
}

let state = { progress: load(), available }
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
window.addEventListener('storage', (event) => {
  if (event.key !== key && event.key !== null) return
  state = { progress: load(event.newValue), available }
  notify()
})

function update(next: Progress) {
  const progress = withWorldAwards(next)
  for (const id of worldAwardIds) if (progress.world.awards[id] && !state.progress.world.awards[id]) measure('card_awarded', id)
  try {
    localStorage.setItem(key, JSON.stringify(progress))
    available = true
  } catch { available = false }
  state = { progress, available }
  notify()
}

export const useLabProgress = () => useSyncExternalStore(subscribe, () => state)

const labFormats: Record<string, string> = { modules: 'module', challenges: 'challenge', decode: 'decode', simulator: 'simulator', city: 'city', route: 'route' }
export function useLabVisit(path?: string) {
  const clean = path?.split('?')[0]
  const section = clean?.split('/')[2]
  useMeasureVisit(section ? labFormats[section] ?? 'article' : undefined, clean)
  useEffect(() => {
    if (section === 'modules') measure('module_started', clean!.split('/')[3])
    if (path && validResume(path) && path !== state.progress.resume) update({ ...state.progress, resume: path })
  }, [path, section, clean])
}

export function markStory(slug: string, finished = false) {
  const progress = state.progress
  const existing = progress.stories.find((story) => story.slug === slug)
  if (existing && (!finished || existing.read)) return
  const at = new Date().toISOString()
  const visit = { slug, opened: existing?.opened ?? at, read: finished ? at : undefined }
  update({ ...progress, stories: [...progress.stories.filter((story) => story.slug !== slug), visit] })
}

export function saveDraft(id: string, input: ChallengeInput) {
  const progress = state.progress
  const results = { ...progress.results }
  delete results[id]
  update({ ...progress, results, drafts: { ...progress.drafts, [id]: input } })
}

export function recordAttempt(challengeId: string, correct: boolean, city?: string) {
  const previous = state.progress
  const at = new Date().toISOString()
  const solved = correct && !previous.solved.includes(challengeId) ? [...previous.solved, challengeId] : previous.solved
  const cards = { ...previous.cards }
  const awarded = modules.find((module) => !cards[module.id] && module.tasks.every((id) => solved.includes(id)))
  const module = modules.find((item) => item.tasks.includes(challengeId))
  if (module) measure('module_started', module.id)
  if (previous.first[challengeId] === undefined && challengeId !== 'nominal-post') {
    measure('first_attempt', challengeId, Number(correct))
    if (challengeId === 'diagnostic') measure('pre', 'ruble-nominal', Number(correct))
  }
  if (challengeId === 'nominal-post' && previous.first[challengeId] === undefined && previous.cards.form) {
    measure('post', 'ruble-nominal', Number(correct))
  }
  if (awarded) {
    cards[awarded.id] = at
    measure('module_completed', awarded.id)
    measure('card_awarded', awarded.id)
  }
  update({
    ...previous, solved, cards,
    world: correct ? finishPlace(previous.world, city, challengeId, at) : previous.world,
    results: { ...previous.results, [challengeId]: correct },
    first: { ...previous.first, [challengeId]: previous.first[challengeId] ?? correct },
    attempts: [...previous.attempts, { challengeId, correct, at }].slice(-100),
  })
  return awarded
}


function finishPlace(world: World, city: string | undefined, activity: string, at: string): World {
  if (!city || world.field[city] || !places.some((place) => place.id === city && place.activity === activity)) return world
  return { ...world, field: { ...world.field, [city]: { at } } }
}

export function recordSimulation(id: string, outcome: string, success: boolean, city?: string) {
  const progress = state.progress
  const at = new Date().toISOString()
  const previous = progress.world.simulations[id]
  const world = success ? finishPlace(progress.world, city, id, at) : progress.world
  update({ ...progress, world: {
    ...world, simulations: {
      ...world.simulations, [id]: { version: 1, at, outcome, success: success || Boolean(previous?.success) },
    },
  } })
}

export function reviewSchedule(progress: Progress) {
  return modules.flatMap((module) => {
    const earned = progress.cards[module.id]
    const review = progress.world.reviews[module.id]
    const stage = review?.stage ?? 0
    const interval = reviewIntervals[stage]
    if (!earned || interval === undefined) return []
    const due = Date.parse(earned) + interval * day
    return [{ module, stage, interval, dueAt: Math.max(due, Date.parse(review?.snoozedUntil ?? '') || 0), lastAttempt: review?.lastAttempt }]
  }).sort((a, b) => a.dueAt - b.dueAt)
}

export function updateReview(moduleId: string, action: 'later' | 'correct' | 'incorrect', stage?: number) {
  const progress = state.progress
  if (!progress.cards[moduleId]) return
  const previous = progress.world.reviews[moduleId] ?? { stage: 0 }
  if (previous.stage >= reviewIntervals.length || (stage !== undefined && stage !== previous.stage)) return
  const now = new Date()
  const review = { ...previous }
  if (action === 'later') review.snoozedUntil = new Date(now.getTime() + day).toISOString()
  else {
    review.lastAttempt = now.toISOString()
    const elapsed = Math.floor((now.getTime() - Date.parse(progress.cards[moduleId])) / day)
    if (elapsed === reviewIntervals[previous.stage]) measure('review', moduleId, Number(action === 'correct'), elapsed)
    if (action === 'correct') {
      review.stage += 1
      delete review.snoozedUntil
    }
  }
  update({ ...progress, world: { ...progress.world, reviews: { ...progress.world.reviews, [moduleId]: review } } })
}
