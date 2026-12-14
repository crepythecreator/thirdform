import { useEffect, useState } from 'react'

export const kinds = {
  article: 'Статья', module: 'Модуль', challenge: 'Задание', card: 'Карточка', season: 'Сезон', event: 'Событие',
} as const
export type Kind = keyof typeof kinds
export type Role = 'editor' | 'reviewer' | 'admin'
export type Status = 'draft' | 'review' | 'approved' | 'published' | 'archived'
export type Mode = 'off' | 'preview' | 'live'
export type Block = { type: 'heading' | 'text' | 'quote'; text: string }
  | { type: 'image'; src: string; alt: string }
  | { type: 'question'; prompt: string; options: string[]; correct: number; explanation: string }
export type EventDetails = {
  confirmed: boolean
  access: 'public' | 'owner'
  date?: string
  venue?: string
  terms?: string
  partner?: string
  registration?: string
  capacity?: number
}
export type Payload = {
  schemaVersion: 1
  kind: Kind
  title: string
  summary: string
  conceptId: string
  sourceLinks: string[]
  blocks: Block[]
  event?: EventDetails
  revealed?: boolean
}
export type Entry = { slug: string; version: number; updatedAt: string; payload: Payload }
export type Document = Entry & { status: Status; published: number | null }
export type Invitation = {
  slug: string; title: string; summary: string; event: EventDetails | null
  state: 'available' | 'invited' | 'confirmed' | 'cancelled' | 'expired'
  expiresAt: string | null
}
export type Invitations = { mode: Mode; signedIn: boolean; owner: boolean; invitations: Invitation[] }
export type EditorData = { mode: Mode; role: Role | null; documents: Document[] }
export type Revision = { version: number; action: string; status: Status; at: string; actor: string }
export type Privacy = { enabled: boolean; allowed: boolean; retention?: number }
export type Metrics = {
  enabled: boolean
  retention: number
  summary: {
    completion: number | null; first: number | null; d7: number | null; d30: number | null; active: number | null
    gain: { rate: number | null; pairs: number }
    review: { interval: number; rate: number; count: number }[]
    formats: { content: string; count: number }[]
    names: { name: string; count: number }[]
  } | null
}

export async function operationsRequest<T>(path: string, input?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/owner/operations/${path}`, {
    signal, credentials: 'same-origin',
    ...(input === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) }),
  })
  const data = await response.json().catch(() => null)
  if (!response.ok || !data) throw new Error(data?.error ?? 'Сервис временно недоступен. Попробуйте ещё раз.')
  return data as T
}

export function useOperations<T>(path: string, refresh = 0) {
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>()
  useEffect(() => {
    const controller = new AbortController()
    operationsRequest<T>(path, undefined, controller.signal).then(
      (data) => setResult({ path, data }),
      (error: Error) => { if (!controller.signal.aborted) setResult({ path, error: error.message }) },
    )
    return () => controller.abort()
  }, [path, refresh])
  return result?.path === path ? result : undefined
}

const eventDate = new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Moscow' })
export const dateLabel = (iso: string) => eventDate.format(new Date(iso))
