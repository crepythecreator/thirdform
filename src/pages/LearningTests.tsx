import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { measure } from '../operations/measure'
import { Arrow } from '../components/Interface'
import { JournalShell } from './JournalShell'
import { quizzes } from '../../shared/quizzes.mjs'

type Quiz = {
  id: string
  title: string
  article: string
  questions: { question: string; options: string[] }[]
}
type Reward = { code: string; redeemed: boolean; percent: number }
type Progress = { unlocked: true; quizzes: Quiz[]; passed: string[]; reward: Reward | null }
type Session = Progress | { unlocked: false }
type Result = Progress & { score: number; feedback: { correct: boolean; explanation: string }[] }

const demoToken = 'demo-third-form'
const demoStorageKey = 'third-form-demo-passes'
const demoQuizzes = quizzes.map(({ id, title, article, items }) => ({
  id, title, article,
  questions: items.map(({ question, options }) => ({ question, options })),
}))

function demoProgress(): Progress {
  let saved: unknown
  try {
    saved = JSON.parse(localStorage.getItem(demoStorageKey) ?? '[]')
  } catch {
    saved = []
  }
  const passed = Array.isArray(saved)
    ? demoQuizzes.filter(({ id }) => saved.includes(id)).map(({ id }) => id)
    : []
  return { unlocked: true, quizzes: demoQuizzes, passed, reward: null }
}

function submitDemo(progress: Progress, quizId: string, answers: number[]): Result {
  const quiz = quizzes.find(({ id }) => id === quizId)
  if (!quiz) throw new Error('Тест не найден.')
  const feedback = quiz.items.map(({ correct, explanation }, index) => ({
    correct: answers[index] === correct,
    explanation,
  }))
  const score = feedback.filter(({ correct }) => correct).length
  const passed = Array.from(new Set([...progress.passed, ...demoProgress().passed]))
  if (score === quiz.items.length && !passed.includes(quizId)) {
    passed.push(quizId)
    try {
      localStorage.setItem(demoStorageKey, JSON.stringify(passed))
    } catch {
      // The current page can still show progress when storage is disabled.
    }
  }
  return { ...progress, passed, score, feedback }
}

async function learningRequest<T>(path: string, value?: object, signal?: AbortSignal): Promise<T> {
  const request = value ? {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  } : undefined
  const response = await fetch(`/api/learning/${path}`, { ...request, signal }).catch(() => {
    throw new Error('Не удалось связаться с сервисом тестов. Попробуйте ещё раз.')
  })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Сервис тестов временно недоступен. Попробуйте ещё раз.')
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error ?? 'Не удалось сохранить результат. Попробуйте ещё раз.')
  return data as T
}

function TestProgress({ label, completed, total }: { label: string; completed: number; total: number }) {
  const progress = total ? completed / total : 0
  return (
    <div
      className="test-meter"
      role="progressbar"
      aria-label={label}
      aria-valuenow={completed}
      aria-valuemax={total}
    >
      <span style={{ transform: `scaleX(${progress})` }} />
    </div>
  )
}

function QuizForm({ quiz, onSubmit, onResult, onPending }: {
  quiz: Quiz
  onSubmit: (answers: number[]) => Result | Promise<Result>
  onResult: (result: Result) => void
  onPending: (pending: boolean) => void
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [step, setStep] = useState(0)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const resultRef = useRef<HTMLHeadingElement>(null)
  const questionRef = useRef<HTMLHeadingElement>(null)
  const question = quiz.questions[step]
  const isLast = step === quiz.questions.length - 1

  useEffect(() => {
    if (result) resultRef.current?.focus()
    else questionRef.current?.focus()
  }, [step, result])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (submitting.current || answers[step] === undefined) return
    if (!isLast) {
      setStep(step + 1)
      return
    }

    submitting.current = true
    setPending(true)
    onPending(true)
    setError('')

    try {
      const current = await onSubmit(quiz.questions.map((_, index) => answers[index]))
      setResult(current)
      onResult(current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось проверить ответы.')
    } finally {
      submitting.current = false
      setPending(false)
      onPending(false)
    }
  }

  return (
    <div className="journal-test-form">
      <Link to={`/learn/${quiz.article}`} className="text-link test-reading">Открыть статью <Arrow direction="diagonal" /></Link>
      <h2 className="display">{quiz.title}</h2>
      {result ? (
        <div className="test-result">
          <h3 ref={resultRef} tabIndex={-1}>{result.score} из {quiz.questions.length} верно</h3>
          <ol>
            {result.feedback.map(({ correct, explanation }, index) => (
              <li key={quiz.questions[index].question}>
                <span className="micro">{correct ? 'Верно' : 'Есть ошибка'}</span>
                <h4>{quiz.questions[index].question}</h4>
                <p>{explanation}</p>
              </li>
            ))}
          </ol>
          {result.score < quiz.questions.length && (
            <button type="button" className="button button-outline" onClick={() => {
              setResult(null)
              setAnswers({})
              setStep(0)
            }}>Попробовать ещё раз <Arrow /></button>
          )}
        </div>
      ) : (
        <form className="quiz-form" onSubmit={submit} aria-busy={pending}>
          <p className="micro quiz-step-count">Вопрос {step + 1} из {quiz.questions.length}</p>
          <TestProgress label="Отвечено вопросов" completed={Object.keys(answers).length} total={quiz.questions.length} />
          <div className="quiz-step" key={question.question}>
            <h3 ref={questionRef} id={`question-${quiz.id}-${step}`} tabIndex={-1}>{question.question}</h3>
            <fieldset aria-labelledby={`question-${quiz.id}-${step}`} disabled={pending}>
              <div className="quiz-options">
                {question.options.map((option, choice) => (
                  <label className="quiz-option" key={option}>
                    <input type="radio" name={`question-${step}`} required checked={answers[step] === choice} onChange={() => setAnswers((current) => ({ ...current, [step]: choice }))} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          {error && <p className="test-error" role="alert">{error}</p>}
          <div className="quiz-actions">
            {step > 0 && (
              <button type="button" className="button button-outline" disabled={pending} onClick={() => {
                setError('')
                setStep(step - 1)
              }}><Arrow direction="left" /> Назад</button>
            )}
            <button type="submit" className="button button-red" disabled={pending}>
              {pending ? 'Проверяем…' : isLast ? 'Проверить ответы' : 'Дальше'}
              {pending ? <span className="test-spinner" aria-hidden="true" /> : <Arrow />}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

function RewardCode({ reward, issued }: { reward: Reward; issued: boolean }) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'pending' | 'copied' | 'error'>('idle')

  async function copy() {
    setCopyStatus('pending')
    try {
      await navigator.clipboard.writeText(reward.code)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  return (
    <section className={`reward-code${reward.redeemed ? ' reward-code--redeemed' : ''}`} aria-label="Награда">
      <p className="micro" role="status">{reward.redeemed ? 'Промокод использован' : issued ? 'Все тесты пройдены' : 'Ваш промокод'}</p>
      {!reward.redeemed && (
        <p className={`reward-value${issued ? ' reward-value--issued' : ''}`}>
          <span className="display">−{reward.percent}%</span><span className="sr-only"> скидка</span>
        </p>
      )}
      <strong>{reward.code}</strong>
      {!reward.redeemed && (
        <>
          <button type="button" className="button button-light" disabled={copyStatus === 'pending'} onClick={() => void copy()}>
            {copyStatus === 'copied' ? 'Скопировано' : 'Скопировать код'} <Arrow />
          </button>
          <span className="sr-only" role="status">{copyStatus === 'copied' ? 'Код скопирован' : ''}</span>
          {copyStatus === 'error' && <p role="alert">Выделите код и скопируйте его вручную.</p>}
        </>
      )}
    </section>
  )
}

function TestPage({ token }: { token: string }) {
  const demo = token === demoToken
  const mainRef = useRef<HTMLElement>(null)
  const [session, setSession] = useState<Session | null>(() => demo ? demoProgress() : null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const [answerPending, setAnswerPending] = useState(false)
  const [issued, setIssued] = useState(false)
  const quiz = session?.unlocked ? session.quizzes.find(({ id }) => id === active) : undefined

  useEffect(() => {
    document.title = 'Тесты с бирки — ТРЕТЬЯ ФОРМА'
    if (token && !demo && window.location.hash) {
      history.replaceState(history.state, '', window.location.pathname + window.location.search)
    }
  }, [demo, token])

  useEffect(() => {
    if (demo) return
    const controller = new AbortController()
    const activate = Boolean(token)
    void learningRequest<Session>(
      activate ? 'activate' : 'session',
      activate ? { token } : undefined,
      controller.signal,
    ).then((value) => {
      if (!controller.signal.aborted) setSession(value)
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Не удалось открыть тесты.')
    })
    return () => controller.abort()
  }, [demo, token, attempt])

  return (
    <JournalShell mainRef={mainRef} initial="dark">
      <section className="tests-page" data-tone="dark" aria-labelledby="tests-title">
        <div className="wrap">
          <Link to="/learn" className="text-link article-back"><Arrow direction="left" /> В журнал</Link>
          <div className="tests-heading">
            <p className="micro">{demo ? 'FORM ACCESS / ДЕМО' : 'FORM ACCESS'}</p>
            <h1 className="display" id="tests-title">Тесты с бирки<span>.</span></h1>
          </div>
          {error && (
            <div className="locked-message">
              <p role="alert">{error}</p>
              <button type="button" className="button button-outline" onClick={() => {
                setError('')
                setAttempt((current) => current + 1)
              }}>Повторить <Arrow /></button>
            </div>
          )}
          {!error && !session && (
            <div className="locked-message test-access-pending" role="status">
              <p>Проверяем доступ…</p><span className="test-spinner" aria-hidden="true" />
            </div>
          )}
          {!error && session && !session.unlocked && (
            <div className="locked-message">
              <h2>Откройте QR-код на бирке</h2>
              <p>Камера телефона откроет ссылку с вашего изделия. Пройдите три теста без ошибок и получите одноразовый промокод на 10%.</p>
              <Link to="/learn#materials" className="button button-light">Читать статьи <Arrow /></Link>
            </div>
          )}
          {session?.unlocked && (
            <div className="test-workspace">
              <div>
                <div className="test-progress">
                  <p role="status">Пройдено {session.passed.length} из {session.quizzes.length} тестов</p>
                  <TestProgress label="Пройдено тестов" completed={session.passed.length} total={session.quizzes.length} />
                </div>
                <ul className="test-picker" aria-label="Выберите тест">
                  {session.quizzes.map((item, index) => (
                    <li key={item.id}>
                      <button type="button" aria-pressed={item.id === active} disabled={answerPending} onClick={() => setActive(item.id)}>
                        <span className="micro">{String(index + 1).padStart(2, '0')}</span>
                        <strong>{item.title}</strong>
                        <span>{session.passed.includes(item.id) ? 'Пройден' : `Вопросов: ${item.questions.length}`}</span>
                        <Arrow direction="diagonal" />
                      </button>
                    </li>
                  ))}
                </ul>
                {demo && <p className="test-demo-note">Прогресс сохраняется в этом браузере. Демо проходит без промокода.</p>}
              </div>
              <div className="test-workspace-content">
                {quiz && (
                  <QuizForm
                    key={quiz.id}
                    quiz={quiz}
                    onSubmit={(answers) => demo
                      ? submitDemo(session, quiz.id, answers)
                      : learningRequest<Result>('answer', { quizId: quiz.id, answers })}
                    onResult={(result) => {
                      if (result.reward && !session.reward) setIssued(true)
                      setSession(result)
                    }}
                    onPending={setAnswerPending}
                  />
                )}
                {!quiz && !session.reward && (
                  <section className="test-open">
                    <svg viewBox="0 0 64 64" className="test-check" fill="none" stroke="currentColor" aria-hidden="true">
                      <circle cx="32" cy="32" r="31" />
                      <path d="M17 33l10 10 20-21" pathLength="1" />
                    </svg>
                    <h2 className="display">Доступ открыт</h2>
                    <p>{demo ? 'Выберите тест и проверьте свои знания о рубле.' : 'Пройдите три теста без ошибок, чтобы получить одноразовый промокод.'}</p>
                    <button type="button" className="button button-red" onClick={() => {
                      const next = session.quizzes.find(({ id }) => !session.passed.includes(id)) ?? session.quizzes[0]
                      if (next) setActive(next.id)
                    }}>Начать тест <Arrow /></button>
                  </section>
                )}
                {session.reward && <RewardCode reward={session.reward} issued={issued} key={session.reward.code} />}
              </div>
            </div>
          )}
        </div>
      </section>
    </JournalShell>
  )
}

export default function LearningTests({ fromScan = false }: { fromScan?: boolean }) {
  const { hash } = useLocation()
  const token = fromScan ? hash.slice(1) : ''
  const hasLabelToken = /^[A-Za-z0-9_-]{43}$/.test(token)
  useEffect(() => { if (hasLabelToken) measure('qr_open', 'label') }, [hasLabelToken])
  return <TestPage key={token} token={token} />
}
