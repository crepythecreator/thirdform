import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FormEvent, MouseEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { photoBounds } from '../components/photoBounds'
import { modules, storyPath } from '../lab/content'
import { merch } from '../merch'
import { motion, reducedMotion } from '../motionTokens'
import { JournalShell } from '../pages/JournalShell'
import { OwnerCard, OwnerPhoto } from './OwnerCard'
import { formatOwnerDate, ownerRequest } from './api'
import type { Activation, OwnerAnswer, OwnerItem, OwnerQuiz, OwnerSession } from './api'
import './owner.css'

const demoCode = 'DEMO-FORM'
const demoItem: OwnerItem = {
  serial: 'TF-DEMO-0042', product: 'hranilishche', drop: '001', ruleVersion: 'owner-foundation-v1',
  activatedAt: '2026-12-12T12:00:00Z', passed: ['forms', 'storage', 'safety'],
  reward: { status: 'issued', percent: 10, code: 'DEMO-OWNER-10', issuedAt: '2026-12-12T12:00:00Z', redeemedAt: null },
  history: [{ kind: 'activated', detail: null, at: '2026-12-12T12:00:00Z' }],
}
const eventNames: Record<string, string> = { activated: 'Паспорт активирован', passed: 'Проверка пройдена', issued: 'Награда выдана' }

function ActivationForm({ demo, pending, error, code, onSubmit }: {
  demo?: boolean; pending?: boolean; error?: string; code?: string; onSubmit: (code: string) => void
}) {
  const field = useRef<HTMLInputElement>(null)
  useEffect(() => { if (error) field.current?.focus({ preventScroll: true }) }, [error])
  return (
    <form className="owner-form" onSubmit={(event) => {
      event.preventDefault()
      if (field.current && !pending) onSubmit(field.current.value)
    }}>
      <label htmlFor="owner-code">Защищённый код</label>
      <input id="owner-code" name="activation-code" type="password" autoComplete="off" autoCapitalize="characters" spellCheck={false} required maxLength={54} ref={field}
        defaultValue={demo ? demoCode : code} aria-describedby={error ? 'owner-code-note owner-code-error' : 'owner-code-note'} aria-invalid={Boolean(error)} />
      <p id="owner-code-note">{demo ? `Учебный код ${demoCode}. Он открывает только пример паспорта.` : 'Введите индивидуальный код с защищённой части бирки. Формат TF-XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX.'}</p>
      {error && <p className="owner-error" id="owner-code-error" role="alert">{error}</p>}
      <button type="submit" className="button button-light" disabled={pending}>{pending ? 'Проверяем на сервере…' : 'Активировать изделие'} <Arrow /></button>
      {pending && <span className="sr-only" role="status">Проверяем на сервере</span>}
    </form>
  )
}

function CredentialsForm({ pending, error, code, submit }: {
  pending: boolean; error: string; code?: string; submit: (endpoint: string, data: object) => void
}) {
  const [activate, setActivate] = useState(true)
  return (
    <form className="owner-form" onSubmit={(event: FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const fields = new FormData(event.currentTarget)
      if (pending) return
      submit(activate ? 'activate' : 'login', {
        handle: fields.get('handle'), password: fields.get('password'),
        ...(activate ? { code: fields.get('activation-code') } : {}),
      })
    }}>
      <div className="owner-tabs" role="group" aria-label="Режим входа">
        <button type="button" disabled={pending} aria-pressed={!activate} onClick={() => setActivate(false)}>Вход</button>
        <button type="button" disabled={pending} aria-pressed={activate} onClick={() => setActivate(true)}>Активировать бирку</button>
      </div>
      {activate && <>
        <label htmlFor="enrollment-code">Защищённый код с бирки</label>
        <input key={code} id="enrollment-code" name="activation-code" type="password" autoComplete="off" autoCapitalize="characters"
          spellCheck={false} required maxLength={54} defaultValue={code} />
        <p>При первой активации откроется ваш FORM ID. Сохраните логин и пароль для следующих входов.</p>
      </>}
      <label htmlFor="owner-handle">Логин</label>
      <input id="owner-handle" name="handle" autoComplete="username" spellCheck={false} autoCapitalize="none" required minLength={3} maxLength={48} pattern={String.raw`[a-zA-Z0-9._\-]{3,48}`} />
      <label htmlFor="owner-password">Пароль</label>
      <input id="owner-password" name="password" type="password" autoComplete={activate ? 'new-password' : 'current-password'} minLength={12} maxLength={128} required />
      <p>Логин на латинице. Пароль от 12 символов.</p>
      {error && <p role="alert" className="owner-error">{error}</p>}
      <button type="submit" className="button button-light" disabled={pending}>{pending ? 'Проверяем…' : activate ? 'Активировать и войти' : 'Войти в FORM ID'} <Arrow /></button>
    </form>
  )
}

function Passport({ item, demo, photoRef, onReward }: { item: OwnerItem; demo: boolean; photoRef: React.Ref<HTMLImageElement>; onReward: () => void }) {
  const product = merch.find(({ slug }) => slug === item.product)
  const module = modules.find((entry) => entry.product === item.product)
  return (
    <>
      <div className="owner-passport-grid">
        <div className="owner-passport-photo"><OwnerPhoto item={item} photoRef={photoRef} /></div>
        <div className="owner-passport-identity">
          <p className="micro">FOUNDING EDITION / DROP {item.drop}</p>
          <h2 className="display">{product?.name}</h2>
          <span className="owner-serial">{item.serial}</span>
          <p>{demo ? 'Демонстрационный паспорт' : 'Активировано'} · <time dateTime={item.activatedAt}>{formatOwnerDate(item.activatedAt)}</time></p>
          <p>Вы стали частью первой главы «Вне материи».</p>
          <button type="button" className="button button-light" onClick={onReward}>{demo ? 'Посмотреть пример награды' : 'OWNER REWARD'} <Arrow /></button>
        </div>
      </div>
      <div className="owner-passport-details">
        <article><h3 className="display">Концепция.</h3><p>{product?.story}</p>
          <div className="lab-actions">
            <Link className="text-link" to={`/learn/decode/${item.product}`}>Расшифровать принт <Arrow direction="diagonal" /></Link>
            {module && <Link className="text-link" to={storyPath(module.stories[0])}>Связанная история <Arrow direction="diagonal" /></Link>}
          </div>
        </article>
        <article><h3 className="display">История.</h3><ul className="owner-history">
          {item.history.map(({ kind, at }, index) => <li key={`${at}-${index}`}><span>{eventNames[kind] ?? 'Исследование'}</span><time dateTime={at}>{formatOwnerDate(at)}</time></li>)}
          {'redeemedAt' in item.reward && item.reward.redeemedAt && <li><span>Награда погашена</span><time dateTime={item.reward.redeemedAt}>{formatOwnerDate(item.reward.redeemedAt)}</time></li>}
        </ul></article>
      </div>
      <div className="owner-benefits">
        <Link to="/learn/archive" className="owner-benefit"><strong>OWNER ARCHIVE</strong><span>Цифровая карточка изделия <Arrow direction="diagonal" /></span></Link>
        <Link to="/form-id/events" className="owner-benefit"><strong>OWNER EVENTS</strong><span>Персональная программа <Arrow direction="diagonal" /></span></Link>
        {['EARLY ACCESS', 'NEXT BENEFIT'].map((name) => <div key={name} className="owner-benefit"><strong>{name}</strong><span>В перспективе</span></div>)}
      </div>
    </>
  )
}

function Reward({ item, demo, preview, pending, error, onClaim, update }: {
  item: OwnerItem; demo: boolean; preview: boolean; pending: boolean; error: string; onClaim: () => void; update: (next: OwnerSession) => void
}) {
  const reward = item.reward
  const [copy, setCopy] = useState<'idle' | 'done' | 'error'>('idle')
  const [quizzes, setQuizzes] = useState<OwnerQuiz[]>([])
  const [quiz, setQuiz] = useState<OwnerQuiz>()
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [result, setResult] = useState<OwnerAnswer['result']>()
  const [quizError, setQuizError] = useState('')
  const [loading, setLoading] = useState(false)
  const codeField = useRef<HTMLInputElement>(null)
  const active = useRef(false)
  const earned = reward.status === 'issued' || reward.status === 'redeemed'

  useEffect(() => {
    setCopy('idle')
    setQuizzes([])
    setQuiz(undefined)
    setAnswers({})
    setResult(undefined)
    setQuizError('')
  }, [item.serial])

  async function loadQuestions() {
    if (active.current) return
    active.current = true
    setLoading(true)
    setQuizError('')
    try {
      const response = await ownerRequest<{ quizzes: OwnerQuiz[] }>('questions', { serial: item.serial })
      setQuizzes(response.quizzes)
    } catch (reason) { setQuizError((reason as Error).message) }
    finally { setLoading(false); active.current = false }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!quiz || active.current) return
    active.current = true
    setLoading(true)
    setQuizError('')
    try {
      const data = await ownerRequest<OwnerAnswer>('answer', { serial: item.serial, quizId: quiz.id, answers: quiz.questions.map((_, index) => answers[index]) })
      update(data)
      setResult(data.result)
    } catch (reason) { setQuizError((reason as Error).message) }
    finally { setLoading(false); active.current = false }
  }

  return (
    <div className="owner-reward">
      <div className="owner-note">
        <p className="micro">OWNER REWARD / {demo || preview ? 'ДЕМОНСТРАЦИЯ' : 'SEASON 001'}</p>
        <strong className="display">−10%</strong>
        <span>{reward.status === 'redeemed' ? 'Промокод уже погашен' : earned ? 'Награда выдана' : reward.status === 'ready' ? 'Готово к выдаче' : 'Проверка знаний'}</span>
        {earned && <div className="owner-code-row">
          <input ref={codeField} aria-label="Промокод" value={reward.code} readOnly />
          {reward.status !== 'redeemed' && <button className="button button-light" type="button" onClick={async () => {
            try { await navigator.clipboard.writeText(reward.code); setCopy('done') }
            catch { codeField.current?.select(); setCopy('error') }
          }}>{copy === 'done' ? 'Скопировано' : 'Копировать код'}</button>}
        </div>}
        {copy === 'error' && <p role="status">Код выделен. Скопируйте его вручную.</p>}
        {(demo || preview) && <p>Демонстрационный код недействителен для заказа.</p>}
      </div>
      <div className="owner-requirements">
        <h2 className="display">Условия.</h2>
        <ul className="owner-history">
          <li><span>Активация изделия</span><strong>{demo ? 'Пример' : 'Подтверждена'}</strong></li>
          <li><span>Три теста на 3 из 3</span><strong>{item.passed.length} из 3</strong></li>
          <li><span>Выдача сервером</span><strong>{demo ? 'Пример' : earned ? 'Завершена' : 'Ожидается'}</strong></li>
        </ul>
        <p>Действует маршрут {item.ruleVersion}. Учебный прогресс FORM LAB хранится отдельно.</p>
        {reward.status === 'ready' && <button className="button button-light" type="button" disabled={pending} onClick={onClaim}>{pending ? 'Проверяем условия…' : 'Получить награду'} <Arrow /></button>}
        {!demo && reward.status === 'locked' && !quizzes.length && <button className="button button-light" type="button" disabled={loading} onClick={() => void loadQuestions()}>{loading ? 'Загружаем проверки…' : 'Начать проверки'} <Arrow /></button>}
        {error && <p role="alert" className="owner-error">{error}</p>}
      </div>
      {quizzes.length > 0 && <section className="owner-verification" aria-label="Проверки знаний">
        <div className="owner-tabs" role="group" aria-label="Выберите проверку">
          {quizzes.map((entry) => <button key={entry.id} type="button" disabled={loading} aria-pressed={quiz?.id === entry.id} onClick={() => {
            setQuiz(entry); setAnswers({}); setResult(undefined); setQuizError('')
          }}>{entry.title}{item.passed.includes(entry.id) ? ' · Пройдено' : ''}</button>)}
        </div>
        {quiz && <form className="owner-quiz" onSubmit={submit}>
          <Link className="text-link" to={storyPath(quiz.article)}>Связанная история <Arrow direction="diagonal" /></Link>
          {quiz.questions.map(({ question, options }, index) => <fieldset disabled={loading || result !== undefined} key={question}>
            <legend>{question}</legend>
            {options.map((option, choice) => <label key={option}><input type="radio" name={`owner-question-${index}`} checked={answers[index] === choice} onChange={() => setAnswers({ ...answers, [index]: choice })} />{option}</label>)}
          </fieldset>)}
          {result ? <div role="status" className="owner-feedback"><strong>{result.score} из {quiz.questions.length}</strong><ul>{result.feedback.map((entry, index) => <li key={index}>{entry.correct ? 'Верно. ' : 'Есть ошибка. '}{entry.explanation}</li>)}</ul>
            <button type="button" className="text-link" onClick={() => { setAnswers({}); setResult(undefined) }}>Повторить проверку <Arrow /></button>
          </div> : <button className="button button-light" type="submit" disabled={loading || Object.keys(answers).length !== quiz.questions.length}>{loading ? 'Проверяем…' : 'Проверить ответы'} <Arrow /></button>}
        </form>}
      </section>}
      {quizError && <p className="owner-error" role="alert">{quizError}</p>}
    </div>
  )
}

export default function OwnerPage() {
  const mainRef = useRef<HTMLElement>(null)
  const photoRef = useRef<HTMLImageElement>(null)
  const move = useRef<{ bounds: DOMRect; serial: string; toList?: boolean } | undefined>(undefined)
  const gallery = useRef<HTMLDivElement>(null)
  const listTop = useRef(0)
  const generation = useRef(0)
  const busy = useRef(false)
  const [search, setSearch] = useSearchParams()
  const [labelCode, setLabelCode] = useState<string>()
  const [session, setSession] = useState<OwnerSession>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [added, setAdded] = useState<string>()
  const [example, setExample] = useState(false)
  const demo = search.get('view') === 'demo'
  const selected = search.get('item')
  const tab = search.get('tab') ?? (labelCode && !selected ? 'activate' : null)
  const sessionGeneration = generation.current
  const item = demo && example ? demoItem : session?.items.find(({ serial }) => serial === selected)
  const updateQuery = (values: Record<string, string>) => { setError(''); setSearch(values, { preventScrollReset: true }) }

  useEffect(() => {
    document.title = 'FORM OWNERS — ТРЕТЬЯ ФОРМА'
    const tag = /^#activate=(TF-[A-F0-9]{8}(?:-[A-F0-9]{8}){3})$/i.exec(window.location.hash)?.[1]
    if (tag) {
      setLabelCode(tag)
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
    }
    const controller = new AbortController()
    void ownerRequest<OwnerSession>('session', undefined, controller.signal).then(setSession, (reason: Error) => {
      if (!controller.signal.aborted) setError(reason.message)
    })
    return () => controller.abort()
  }, [reload])

  useLayoutEffect(() => {
    const previous = move.current
    move.current = undefined
    if (!previous) return
    if (previous.toList) window.scrollTo({ top: listTop.current, behavior: 'instant' })
    const image = previous.toList && !item
      ? gallery.current?.querySelector<HTMLImageElement>(`[data-owner-card="${CSS.escape(previous.serial)}"] img`)
      : photoRef.current
    const to = image && photoBounds(image, true)
    if (!image || !to || reducedMotion()) return
    const box = image.getBoundingClientRect()
    const scale = previous.bounds.width / to.width
    const x = previous.bounds.left - box.left - scale * (to.left - box.left)
    const y = previous.bounds.top - box.top - scale * (to.top - box.top)
    const transition = image.animate([
      { transform: `translate(${x}px,${y}px) scale(${scale})` },
      { transform: 'none' },
    ], { duration: 500, easing: motion.ease })
    return () => transition.cancel()
  }, [item?.serial, tab])

  async function send(endpoint: string, values: object = {}) {
    if (busy.current) return
    busy.current = true
    if (['logout', 'login', 'activate'].includes(endpoint)) generation.current += 1
    setPending(true)
    setError('')
    try {
      const data = await ownerRequest<OwnerSession & Partial<Pick<Activation, 'activation'>>>(endpoint, values)
      setSession(data)
      if (endpoint === 'activate' && data.activation) {
        setLabelCode(undefined)
        setAdded(data.activation.state === 'added' ? data.activation.serial : undefined)
        updateQuery({ item: data.activation.serial })
      }
      if (endpoint === 'logout') updateQuery({})
    } catch (reason) { setError((reason as Error).message) }
    finally { setPending(false); busy.current = false }
  }

  function openProduct(event: MouseEvent<HTMLButtonElement>, serial: string) {
    const image = event.currentTarget.querySelector('img')
    const bounds = image && photoBounds(image, true)
    if (bounds) move.current = { bounds, serial }
    listTop.current = window.scrollY
    updateQuery({ item: serial })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }

  function returnToList() {
    const bounds = item && photoRef.current && photoBounds(photoRef.current, true)
    if (bounds && item && !demo) move.current = { bounds, serial: item.serial, toList: true }
    setExample(false)
    setAdded(undefined)
    updateQuery(demo ? { view: 'demo' } : {})
  }

  return (
    <JournalShell mainRef={mainRef} labSection="passport" initial="oxblood">
      <section className="owner-area" data-tone="oxblood" data-item={item ? 'selected' : undefined}>
        <div className="wrap">
          <div className="owner-top">
            <Link className="text-link" to="/form-id"><Arrow direction="left" /> Паспорт исследователя</Link>
            {session?.user && !demo && <button className="text-link" type="button" disabled={pending} onClick={() => void send('logout')}>Выйти · {session.user.handle} <Arrow /></button>}
            {demo && <button className="text-link" type="button" onClick={() => { setExample(false); updateQuery({}) }}>Выйти из демо <Arrow /></button>}
          </div>
          <p className="micro owner-kicker">{demo || session?.mode === 'preview' ? 'FORM ID / OWNER · ДЕМО' : 'FORM ID / OWNER · SEASON 001'}</p>
          <h1 className="display owner-title" data-page-title tabIndex={-1}>FORM OWNERS.</h1>
          {!item && <p className="owner-lede">Активируйте изделие, откройте его цифровой паспорт и пройдите проверки для награды.</p>}
          <div className="owner-content">
            {!demo && !session && (error ? <div className="owner-panel"><p className="owner-error" role="alert">{error}</p><button className="button button-light" type="button" onClick={() => { setError(''); setReload((count) => count + 1) }}>Повторить <Arrow /></button><button className="text-link" type="button" onClick={() => updateQuery({ view: 'demo' })}>Открыть демо <Arrow /></button></div> : <p role="status">Загружаем кабинет…</p>)}
            {!demo && session?.mode === 'demo' && <div className="owner-panel">
              <h2 className="display">Посмотрите, как это работает.</h2><p>Доступна демонстрация активации, паспорта и награды. Учебный код не действует при заказе.</p>
              <button type="button" className="button button-light" onClick={() => updateQuery({ view: 'demo' })}>Открыть демо <Arrow /></button>
            </div>}
            {!demo && session && session.mode !== 'demo' && !session.user && <CredentialsForm code={labelCode} pending={pending} error={error} submit={(endpoint, data) => void send(endpoint, data)} />}
            {demo && !example && <ActivationForm demo error={error} onSubmit={(code) => {
              if (code.trim().toUpperCase() !== demoCode) { setError('Введите учебный код DEMO-FORM.'); return }
              setError(''); setExample(true); setAdded(demoItem.serial)
            }} />}
            {(session?.user || demo) && item && (
              <>
                <div className="owner-tabs" role="group" aria-label="Разделы паспорта">
                  <button type="button" onClick={returnToList}><Arrow direction="left" /> {demo ? 'К примеру активации' : 'Мои изделия'}</button>
                  <button type="button" aria-pressed={tab !== 'reward'} onClick={() => updateQuery(demo ? { view: 'demo' } : { item: item.serial })}>Паспорт</button>
                  <button type="button" aria-pressed={tab === 'reward'} onClick={() => updateQuery(demo ? { view: 'demo', tab: 'reward' } : { item: item.serial, tab: 'reward' })}>Награда</button>
                </div>
                {tab === 'reward'
                  ? <Reward key={item.serial} item={item} demo={demo} preview={session?.mode === 'preview'} pending={pending} error={error} onClaim={() => void send('claim', { serial: item.serial })} update={(next) => { if (generation.current === sessionGeneration) setSession(next) }} />
                  : <div data-activation={added === item.serial || undefined}>
                    {added === item.serial && <p className="owner-activation-state" role="status">{demo ? 'Пример активации готов' : 'Изделие добавлено'}</p>}
                    <Passport item={item} demo={demo} photoRef={photoRef} onReward={() => updateQuery(demo ? { view: 'demo', tab: 'reward' } : { item: item.serial, tab: 'reward' })} />
                  </div>}
              </>
            )}
            {!demo && session?.user && !item && (
              <>
                <div className="owner-tabs" role="group" aria-label="Кабинет владельца">
                  <button type="button" aria-pressed={tab !== 'activate'} onClick={() => { setLabelCode(undefined); updateQuery({}) }}>Мои изделия</button>
                  <button type="button" aria-pressed={tab === 'activate'} onClick={() => updateQuery({ tab: 'activate' })}>Активировать изделие</button>
                </div>
                {tab === 'activate' ? <ActivationForm code={labelCode} pending={pending} error={error} onSubmit={(code) => void send('activate', { code })} /> : (
                  <>
                    {selected && <p role="status">Изделие недоступно в этом кабинете.</p>}
                    {session.items.length ? <div className="owner-list" ref={gallery}>{session.items.map((entry) => <button type="button" data-owner-card={entry.serial} key={entry.serial} onClick={(event) => openProduct(event, entry.serial)}>
                      <OwnerCard item={entry} preview={session.mode === 'preview'} />
                    </button>)}</div> : <div className="owner-panel"><h2 className="display">Мои изделия.</h2><p>Паспорт появится здесь после активации кода с бирки.</p><button className="button button-light" type="button" onClick={() => updateQuery({ tab: 'activate' })}>Активировать изделие <Arrow /></button></div>}
                    {error && <p role="alert" className="owner-error">{error}</p>}
                  </>
                )}
              </>
            )}
          </div>
          <details className="owner-help"><summary>Что делать, если с кодом проблема?</summary><p>Обратитесь к продавцу с номером заказа и серийным номером изделия. Защищённый код оставьте при себе.</p></details>
        </div>
      </section>
    </JournalShell>
  )
}
