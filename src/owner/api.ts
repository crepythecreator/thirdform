export type OwnerMode = 'demo' | 'preview' | 'live'
export type OwnerReward =
  | { status: 'locked' | 'ready' }
  | { status: 'issued' | 'redeemed'; code: string; percent: number; issuedAt: string; redeemedAt: string | null }

export type OwnerItem = {
  serial: string
  product: string
  drop: string
  ruleVersion: string
  activatedAt: string
  passed: string[]
  reward: OwnerReward
  history: { kind: string; detail: string | null; at: string }[]
}
export type OwnerSession = { mode: OwnerMode; user: { handle: string } | null; items: OwnerItem[] }
export type Activation = OwnerSession & { activation: { state: 'added' | 'existing'; serial: string } }
export type OwnerQuiz = {
  id: string; title: string; article: string
  questions: { question: string; options: string[] }[]
}
export type OwnerAnswer = OwnerSession & { result: { score: number; feedback: { correct: boolean; explanation: string }[] } }
export const formatOwnerDate = (date: string) => new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' }).format(new Date(date))

export async function ownerRequest<T>(endpoint: string, value?: object, signal?: AbortSignal): Promise<T> {
  const request = value ? {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
  } : undefined
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  else signal?.addEventListener('abort', abort, { once: true })
  const timeout = window.setTimeout(abort, 12000)
  try {
    const response = await fetch(`/api/owner/${endpoint}`, { ...request, signal: controller.signal, cache: 'no-store' }).catch(() => {
      throw new Error('Не удалось связаться с сервером. Попробуйте ещё раз.')
    })
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('Кабинет временно недоступен.')
    const data = await response.json()
    if (!response.ok) throw new Error(data.error ?? 'Не удалось сохранить действие.')
    return data as T
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
