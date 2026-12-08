import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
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
  const response = await fetch(`/api/learning/${path}`, { ...request, signal })
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Сервис тестов временно недоступен. Попробуйте ещё раз.')
  }
  const data = await response.json()
  if (!response.ok) throw new Error(data.error ?? 'Не удалось сохранить результат. Попробуйте ещё раз.')
  return data as T
}

function QuizForm({ quiz, onSubmit, onResult }: {
  quiz: Quiz
  onSubmit: (answers: number[]) => Result | Promise<Result>
  onResult: (result: Result) => void
}) {
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const resultRef = useRef<HTMLHeadingElement>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  useEffect(() => {
    if (result) resultRef.current?.focus()
  }, [result])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (pending) return
    setPending(true)
    setError('')

    try {
      const current = await onSubmit(quiz.questions.map((_, index) => answers[index]))
      setResult(current)
      onResult(current)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Не удалось проверить ответы.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="journal-test-form">
      <Link to={`/learn/${quiz.article}`} className="text-link test-reading">Открыть статью <Arrow direction="diagonal" /></Link>
      <h2 className="display" ref={titleRef} tabIndex={-1}>{quiz.title}</h2>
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
              titleRef.current?.focus()
            }}>Попробовать ещё раз <Arrow /></button>
          )}
        </div>
      ) : (
        <form className="quiz-form" onSubmit={submit}>
          {quiz.questions.map(({ question, options }, index) => (
            <fieldset key={question}>
              <legend><span className="micro">0{index + 1} / 0{quiz.questions.length}</span>{question}</legend>
              <div className="quiz-options">
                {options.map((option, choice) => (
                  <label className="quiz-option" key={option}>
                    <input type="radio" name={`question-${index}`} required checked={answers[index] === choice} onChange={() => setAnswers({ ...answers, [index]: choice })} />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
          {error && <p className="test-error" role="alert">{error}</p>}
          <button type="submit" className="button button-red" disabled={pending}>
            {pending ? 'Проверяем…' : 'Проверить ответы'} <Arrow />
          </button>
        </form>
      )}
    </div>
  )
}

function RewardCode({ reward }: { reward: Reward }) {
  const [copyStatus, setCopyStatus] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(reward.code)
      setCopyStatus('Код скопирован')
    } catch {
      setCopyStatus('Выделите код и скопируйте его')
    }
  }

  return (
    <div className="reward-code">
      <p className="micro">{reward.redeemed ? 'Промокод использован' : `Ваш промокод на скидку ${reward.percent}%`}</p>
      <strong>{reward.code}</strong>
      {!reward.redeemed && <button className="button button-light" onClick={() => void copy()}>Скопировать код <Arrow /></button>}
      {copyStatus && <p role="status">{copyStatus}</p>}
    </div>
  )
}

function TestPage({ token }: { token: string }) {
  const demo = token === demoToken
  const mainRef = useRef<HTMLElement>(null)
  const [session, setSession] = useState<Session | null>(() => demo ? demoProgress() : null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [active, setActive] = useState<string | null>(null)
  const quiz = session?.unlocked ? session.quizzes.find(({ id }) => id === active) : undefined

  useEffect(() => {
    document.title = 'Тесты с бирки — ТРЕТЬЯ ФОРМА'
    if (token && !demo && window.location.hash) {
      history.replaceState(history.state, '', window.location.pathname)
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
            <div>
              <p className="micro">{demo ? 'Демо по QR-коду' : 'Доступ по QR-коду с мерча'}</p>
              <h1 className="display" id="tests-title">Тесты<br />с бирки<span>.</span></h1>
            </div>
            {!demo && <div className="pass-value display" aria-hidden="true">−10<span>%</span></div>}
          </div>
          {error && (
            <div className="locked-message">
              <p role="alert">{error}</p>
              <button type="button" className="button button-outline" onClick={() => {
                setError('')
                setAttempt(attempt + 1)
              }}>Повторить <Arrow /></button>
            </div>
          )}
          {!error && !session && <p className="locked-message" role="status">Проверяем доступ…</p>}
          {!error && session && !session.unlocked && (
            <div className="locked-message">
              <h2>Откройте QR-код на бирке</h2>
              <p>Камера телефона откроет ссылку с вашего изделия. Пройдите три теста без ошибок и получите одноразовый промокод на 10%.</p>
              <Link to="/learn#materials" className="button button-light">Читать статьи <Arrow /></Link>
            </div>
          )}
          {session?.unlocked && (
            <>
              {demo && <p>Прогресс сохраняется в этом браузере. В демо промокод не выдаётся.</p>}
              <div className="test-progress">
                <p role="status">Пройдено {session.passed.length} из {session.quizzes.length} тестов</p>
                <progress aria-label="Прогресс тестов" value={session.passed.length} max={session.quizzes.length} />
              </div>
              {session.reward && <RewardCode reward={session.reward} key={session.reward.code} />}
              <ul className="test-picker" aria-label="Выберите тест">
                {session.quizzes.map((item, index) => (
                  <li key={item.id}>
                    <button type="button" aria-pressed={item.id === active} onClick={() => setActive(item.id)}>
                      <span className="micro">0{index + 1}</span>
                      <strong>{item.title}</strong>
                      <span>{session.passed.includes(item.id) ? 'Пройден' : `${item.questions.length} вопроса`}</span>
                      <Arrow direction="diagonal" />
                    </button>
                  </li>
                ))}
              </ul>
              {quiz && (
                <QuizForm
                  key={quiz.id}
                  quiz={quiz}
                  onSubmit={(answers) => demo
                    ? submitDemo(session, quiz.id, answers)
                    : learningRequest<Result>('answer', { quizId: quiz.id, answers })}
                  onResult={setSession}
                />
              )}
            </>
          )}
        </div>
      </section>
    </JournalShell>
  )
}

export default function LearningTests({ fromScan = false }: { fromScan?: boolean }) {
  const { hash } = useLocation()
  const token = fromScan ? hash.slice(1) : ''
  return <TestPage key={token} token={token} />
}
