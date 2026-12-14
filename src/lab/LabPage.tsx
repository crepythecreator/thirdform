import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { articles } from '../articles'
import { Arrow } from '../components/Interface'
import { merch, merchImage } from '../merch'
import { JournalShell } from '../pages/JournalShell'
import ChallengeEngine from './ChallengeEngine'
import { challengePath, challenges, modulePath, modules, storyPath } from './content'
import type { LabModule } from './content'
import ModuleStudy from './ModuleStudy'
import { KnowledgeCard, LabGraphic } from './LabGraphic'
import { useLabProgress, useLabVisit } from './progress'
import { scenarioIds, scenarioNames } from './world/registry'
import { StoryLink } from './StoryLink'

function TaskList({ module }: { module: LabModule }) {
  const { progress } = useLabProgress()
  return (
    <ol className="lab-task-list">
      {module.tasks.map((id) => {
        const task = challenges.find((item) => item.id === id)
        return task && <li key={id}><Link to={challengePath(id)}><span>{task.title}</span><small>{progress.solved.includes(id) ? 'Решено' : 'Открыть'}</small><Arrow direction="diagonal" /></Link></li>
      })}
    </ol>
  )
}

function ModuleView({ module }: { module: LabModule }) {
  const { progress } = useLabProgress()
  useLabVisit(modulePath(module.id))
  const product = merch.find((item) => item.slug === module.product)
  const nextTask = module.tasks.find((id) => !progress.solved.includes(id)) ?? module.tasks[0]
  return (
    <>
      <section className="lab-hero lab-module-hero" data-tone="warm">
        <div className="wrap lab-hero-grid">
          <div className="lab-hero-copy">
            <Link to="/learn#modules" className="text-link"><Arrow direction="left" /> Все модули</Link>
            <p className="micro lab-eyebrow">MODULE / {module.number}</p>
            <h1 className="display" data-page-title tabIndex={-1}>{module.name}.</h1>
            <p className="lab-hero-sub">{module.object}</p>
            <p>{module.goal}</p>
            <div className="lab-actions"><Link className="button button-red" to={challengePath(nextTask)}>{progress.cards[module.id] ? 'Повторить задание' : 'К заданию'} <Arrow /></Link></div>
          </div>
          <div className="lab-hero-art"><LabGraphic module={module} shared />
            {product && <Link to={`/product/${product.slug}`} className="lab-product-link">
              <img src={merchImage(product, 'thumb')} alt="" width="58" height="66" />
              <span><span className="micro">Предмет коллекции</span><strong>{product.name}</strong></span>
              <Arrow direction="diagonal" />
            </Link>}
          </div>
        </div>
      </section>
      {(module.id === 'form' || module.id === 'value') && <ModuleStudy module={module.id} />}
      <section className="lab-section lab-module-story" data-tone="light">
        <div className="wrap">
          <div className="lab-section-head"><h2 className="display">Истории.</h2></div>
          <div className="journal-stories">{module.stories.map((slug) => {
            const story = articles.find((item) => item.slug === slug)
            return story && <StoryLink key={slug} story={story} />
          })}</div>
        </div>
      </section>
      <section className="lab-section" data-tone="warm">
        <div className="wrap lab-two-column">
          <div>
            <h2 className="display">Задания.</h2>
            <p>Решите оба задания, чтобы открыть карточку знания. Можно повторять сколько угодно.</p>
            <TaskList module={module} />
          </div>
          <div className="lab-module-result"><h2 className="display">Итог.</h2><p>{module.takeaway}</p><KnowledgeCard module={module} date={progress.cards[module.id]} />
            {module.id === 'form' && progress.cards.form && <Link className="text-link" to={challengePath('nominal-post')}>Итоговая проверка <Arrow /></Link>}
          </div>
        </div>
      </section>
    </>
  )
}

function ChallengeView({ id }: { id: string }) {
  const [query] = useSearchParams()
  const challenge = challenges.find((item) => item.id === id)
  const module = modules.find((item) => item.tasks.includes(id))
  const city = query.get('city')
  useLabVisit(challenge ? `${challengePath(id)}${city ? `?city=${encodeURIComponent(city)}` : ''}` : undefined)
  if (!challenge) return <Navigate to="/learn#modules" replace />
  return (
    <section className="lab-section lab-challenge-page" data-tone="warm">
      <div className="wrap lab-standalone">
        <Link className="text-link" to={module ? modulePath(module.id) : '/learn'}><Arrow direction="left" /> {module ? `Модуль ${module.name}` : 'FORM LAB'}</Link>
        <p className="micro lab-eyebrow">{id === 'diagnostic' ? 'Входная диагностика / по желанию' : 'CHALLENGE / Практика'}</p>
        <h1 className="display" data-page-title tabIndex={-1}>{challenge.title}</h1>
        {id === 'diagnostic' && <p>Один вопрос поможет выбрать первую тему. Результат сохраняется в этом браузере и не влияет на карточки.</p>}
        <ChallengeEngine key={challenge.id} challenge={challenge} city={query.get('city') ?? undefined} />
      </div>
    </section>
  )
}

function FullRoute() {
  const { progress } = useLabProgress()
  useLabVisit('/learn/route')
  return (
    <section className="lab-section" data-tone="warm">
      <div className="wrap">
        <Link className="text-link" to="/learn"><Arrow direction="left" /> FORM LAB</Link>
        <p className="micro lab-eyebrow">FULL FORM / 10–15 мин</p>
        <h1 className="display lab-page-title" data-page-title tabIndex={-1}>Маршрут.</h1>
        <p className="lab-lede">Четыре истории и четыре практических шага. Начните с любой темы или пройдите их по порядку.</p>
        <ol className="lab-route">
          {modules.map((module) => (
            <li key={module.id}>
              <span className="micro">{module.number}</span>
              <div><h2 className="display">{module.name}</h2><p>{module.goal}</p></div>
              <div className="lab-route-links">
                <Link className="text-link" to={storyPath(module.stories[0])}>Читать историю <Arrow direction="diagonal" /></Link>
                <Link className="text-link" to={challengePath(module.tasks[0])}>{progress.solved.includes(module.tasks[0]) ? 'Повторить задание' : 'Выполнить задание'} <Arrow /></Link>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

function Passport() {
  const { progress, available } = useLabProgress()
  const unlocked = modules.filter((module) => progress.cards[module.id]).length
  const next = modules.find((module) => !progress.cards[module.id])
  const extended = Object.keys(progress.world.awards).length
  const simulated = scenarioIds.filter((id) => progress.world.simulations[id]?.success)
  const studied = progress.stories.filter((story) => story.read).length
  const firstResults = Object.entries(progress.first).filter(([id]) => id !== 'diagnostic')
  const history = progress.attempts.slice(-12).reverse()
  return (
    <>
      <section className="lab-section lab-passport" data-tone="dark">
        <div className="wrap">
          <p className="micro lab-eyebrow">FORM ID / EXPLORER · SEASON 001</p>
          <h1 className="display lab-page-title" data-page-title tabIndex={-1}>Паспорт<br />исследователя.</h1>
          <p className="lab-lede">{available ? 'Прогресс хранится в этом браузере. Вход в аккаунт и покупка не нужны.' : 'Сохранение в этом браузере недоступно. Прогресс этой сессии виден до закрытия страницы.'}</p>
          <div className="lab-passport-progress">
            <div><p className="micro">Открытые модули</p><strong className="display">{unlocked} / {modules.length}</strong><progress value={unlocked} max={modules.length} aria-label="Завершённые модули" /></div>
            <div><p className="micro">Прочитано</p><strong className="display">{studied} / {articles.length}</strong></div>
            <div><p className="micro">Решено с первой попытки</p><strong className="display">{firstResults.length ? `${firstResults.filter(([, correct]) => correct).length} / ${firstResults.length}` : '—'}</strong></div>
          </div>
          <div className="lab-actions">
            <Link className="button button-light" to="/form-id/owner">Мои изделия <Arrow /></Link>
            <Link className="text-link" to="/form-id/owner?tab=activate">Активировать изделие <Arrow direction="diagonal" /></Link>
            <Link className="button button-light" to="/learn/archive">Открыть архив <Arrow /></Link>
            {extended > 0 && <span className="micro">Дополнительных артефактов · {extended}</span>}
            {simulated.length > 0 && <Link className="text-link" to="#simulations">Симуляции · {simulated.length} из 6 <Arrow direction="down" /></Link>}
            {progress.resume && <Link className="button button-red" to={progress.resume}>Продолжить исследование <Arrow /></Link>}
            {next && <Link className="text-link" to={modulePath(next.id)}>Следующий шаг · {next.name} <Arrow /></Link>}
            {!next && <Link className="text-link" to="/learn#materials">Вернуться к историям <Arrow /></Link>}
          </div>
        </div>
      </section>
      <section className="lab-section" data-tone="light">
        <div className="wrap"><div className="lab-section-head"><h2 className="display">Карточки знания.</h2><Link className="text-link" to="/learn/archive">Открыть FORM ARCHIVE <Arrow direction="diagonal" /></Link></div>
          <div className="lab-card-grid">{modules.map((module) => <KnowledgeCard key={module.id} module={module} date={progress.cards[module.id]} />)}</div>
          {simulated.length > 0 && <div id="simulations" className="lab-simulator-history">
            <h3 className="display lab-topic-title">Симуляции</h3>
            <ul className="lab-topic-list">{simulated.map((id) => <li key={id}><Link to={`/learn/simulator/${id}`}><strong>{scenarioNames[id]}</strong><span>Завершена</span><Arrow direction="diagonal" /></Link></li>)}</ul>
          </div>}
          <h3 className="display lab-topic-title">Карта тем</h3>
          <ul className="lab-topic-list">{modules.map((module) => <li key={module.id}><Link to={modulePath(module.id)}><strong>{module.name}</strong><span>{progress.cards[module.id] ? 'Завершён' : `Решено ${module.tasks.filter((id) => progress.solved.includes(id)).length} из ${module.tasks.length}`}</span><Arrow direction="diagonal" /></Link></li>)}</ul>
        </div>
      </section>
      <section className="lab-section" data-tone="warm">
        <div className="wrap lab-two-column">
          <div><h2 className="display">Истории.</h2>
            {!progress.stories.length && <p>Здесь появятся открытые материалы.</p>}
            {progress.stories.length > 0 && <ul className="lab-topic-list">{progress.stories.slice().reverse().map(({ slug, read }) => <li key={slug}><Link to={storyPath(slug)}><strong>{articles.find((story) => story.slug === slug)?.title}</strong><span>{read ? 'Прочитано' : 'Открыто'}</span><Arrow direction="diagonal" /></Link></li>)}</ul>}
          </div>
          <div><h2 className="display">Последние<br />попытки.</h2>
            {!history.length && <p>Здесь появятся результаты заданий.</p>}
            {history.length > 0 && <ul className="lab-history">{history.map(({ challengeId, correct, at }, index) => <li key={`${at}-${index}`}><Link to={challengePath(challengeId)}>{challenges.find((task) => task.id === challengeId)?.title}</Link><span>{correct ? 'Верное решение' : 'Есть ошибка'}</span></li>)}</ul>}
          </div>
        </div>
      </section>
    </>
  )
}

export default function LabPage({ mode }: { mode: 'module' | 'challenge' | 'route' | 'passport' }) {
  const mainRef = useRef<HTMLElement>(null)
  const { id = '' } = useParams()
  const module = modules.find((item) => item.id === id)
  const label = mode === 'passport' ? 'FORM ID' : mode === 'module' ? module?.name : mode === 'challenge' ? 'Задание' : 'Маршрут'
  useEffect(() => { document.title = `${label ?? 'FORM LAB'} — ТРЕТЬЯ ФОРМА` }, [label])
  if (mode === 'module' && !module) return <Navigate to="/learn#modules" replace />
  return (
    <JournalShell mainRef={mainRef} labSection={mode === 'passport' ? 'passport' : mode === 'challenge' ? 'challenge' : 'modules'}>
      {mode === 'module' && module && <ModuleView module={module} />}
      {mode === 'challenge' && <ChallengeView id={id} />}
      {mode === 'route' && <FullRoute />}
      {mode === 'passport' && <Passport />}
    </JournalShell>
  )
}
