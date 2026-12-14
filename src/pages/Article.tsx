import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { articles } from '../articles'
import type { ArticlePhoto } from '../articles'
import { Arrow } from '../components/Interface'
import ArticleInteractive from './ArticleInteractive'
import { JournalShell } from './JournalShell'
import { challenges, modulePath, reviewed, storyModules, storyPractice } from '../lab/content'
import { markStory, useLabProgress, useLabVisit } from '../lab/progress'

const ChallengeEngine = lazy(() => import('../lab/ChallengeEngine'))
const SimulatorEngine = lazy(() => import('../lab/world/Simulator').then((module) => ({ default: module.SimulatorEngine })))

function ArticleAmount() {
  const [amount, setAmount] = useState('500')
  const number = Number(amount)
  const display = Math.max(100, Math.min(10000, number || 100))
  return (
    <div className="lab-amount-tool">
      <div className="lab-simulator">
        <label><span>Сравнить сумму</span><input type="range" min="100" max="10000" value={display} onChange={(event) => setAmount(event.target.value)} /></label>
        <label><span>Сумма, ₽</span><input type="number" min="100" max="10000" value={amount} onChange={(event) => setAmount(event.target.value)} onBlur={() => setAmount(String(display))} /></label>
      </div>
      <ArticleInteractive amount={display} />
    </div>
  )
}

function Illustration({ photo, story }: { photo: ArticlePhoto; story?: string }) {
  return (
    <figure className="article-photo" data-portrait={photo.portrait || undefined}>
      <div className="article-photo-frame">
        <img
          src={photo.src}
          alt={photo.alt}
          loading={story ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={story ? 'high' : 'auto'}
          data-route-image={story ? `story:${story}` : undefined}
          width={photo.portrait ? 1122 : 1536}
          height={photo.portrait ? 1402 : 1024}
        />
      </div>
      <figcaption>{photo.caption}</figcaption>
    </figure>
  )
}

export default function Article() {
  const { slug } = useParams()
  const mainRef = useRef<HTMLElement>(null)
  const articleRef = useRef<HTMLElement>(null)
  const progressRef = useRef<HTMLSpanElement>(null)
  const article = articles.find((item) => item.slug === slug)
  const { progress } = useLabProgress()
  useLabVisit(article ? `/learn/${article.slug}` : undefined)

  useEffect(() => {
    if (article) {
      document.title = `${article.title} — Журнал «Третья форма»`
      markStory(article.slug)
    }
  }, [article])

  useEffect(() => {
    const body = articleRef.current
    const progress = progressRef.current
    if (!body || !progress) return

    let frame = 0
    function update() {
      if (!body || !progress || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const { top, height } = body.getBoundingClientRect()
        const offset = progress.getBoundingClientRect().top
        const distance = Math.max(1, height - window.innerHeight + offset)
        const fraction = Math.min(1, Math.max(0, (offset - top) / distance))
        progress.style.transform = `scaleX(${fraction})`
      })
    }

    const observer = new ResizeObserver(update)
    observer.observe(body)
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    update()
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [article])

  useEffect(() => {
    const body = articleRef.current
    if (!body || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const animations: Animation[] = []
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          animations.push(entry.target.animate([{ opacity: .8 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' }))
        }
      }
    }, { threshold: .12 })
    body.querySelectorAll('.article-body .article-photo').forEach((photo) => observer.observe(photo))
    return () => {
      observer.disconnect()
      animations.forEach((animation) => animation.cancel())
    }
  }, [article])

  if (!article) return <Navigate to="/learn" replace />
  const simulation = article.slug === 'kak-polzovatsya' ? 'payment' : article.slug === 'bezopasnost' ? 'call' : undefined
  const practice = storyPractice[article.slug]
  const task = challenges.find(({ id }) => id === practice?.task)
  const modules = storyModules(article.slug)
  const read = progress.stories.some((story) => story.slug === article.slug && story.read)
  const number = String(articles.indexOf(article) + 1).padStart(3, '0')
  const next = articles[(articles.indexOf(article) + 1) % articles.length]

  return (
    <JournalShell mainRef={mainRef} labSection="journal">
      <div className="article-read-progress" aria-hidden="true"><span ref={progressRef} /></div>
      <article className="journal-article" ref={articleRef}>
        <header className="article-heading" data-tone="warm">
          <div className="wrap article-top">
            <Link to="/learn#materials" className="text-link article-back"><Arrow direction="left" /> Все истории</Link>
            <p className="micro">STORY / {number} · {article.category} · {article.minutes} мин</p>
            <h1 className="display" data-page-title tabIndex={-1}>{article.title}</h1>
            <p className="article-summary">{article.description}</p>
            <p className="micro lab-story-date">Актуализация <time dateTime={reviewed}>12.12.2026</time></p>
            <Illustration photo={article.photo} story={article.slug} />
          </div>
        </header>
        <div className="article-body" data-tone="light">
          <div className="wrap article-grid">
            <nav className="article-outline" aria-label="В статье">
              <p className="micro">В статье</p>
              {article.chapters.map(({ heading }, index) => <a key={heading} href={`#part-${index + 1}`}>{heading}</a>)}
            </nav>
            <div className="article-prose">
              {practice && <aside className="lab-story-question"><span className="micro">Вопрос для исследования</span><p>{practice.question}</p></aside>}
              {article.chapters.map(({ heading, paragraphs, photo }, index) => (
                <section key={heading} id={`part-${index + 1}`}>
                  <h2>{heading}</h2>
                  {paragraphs.map((text) => <p key={text}>{text}</p>)}
                  {photo && <Illustration photo={photo} />}
                  {article.slug === 'tri-formy-rublya' && index === 0 && (
                    <ArticleAmount />
                  )}
                </section>
              ))}
              {task && <section className="lab-story-end" aria-labelledby="practice-title">
                <h2 id="practice-title">Практика</h2>
                <p>{practice.exercise}</p>
                <Suspense fallback={<p role="status">Загружаем задание…</p>}>
                  <ChallengeEngine key={task.id} challenge={task} embedded />
                </Suspense>
              </section>}
              {simulation && <Suspense fallback={<p role="status">Загружаем симуляцию…</p>}>
                <SimulatorEngine id={simulation} />
              </Suspense>}
              <aside className="article-takeaway">
                <p>{article.takeaway}</p>
              </aside>
              <div className="lab-story-end">
                <button className="button lab-outline" type="button" disabled={read} onClick={() => markStory(article.slug, true)}>{read ? 'История сохранена как прочитанная' : 'Отметить как прочитанное'} <Arrow /></button>
                <div className="lab-module-links">{modules.map((module) => <Link className="text-link" key={module.id} to={modulePath(module.id)}>Модуль {module.name} <Arrow direction="diagonal" /></Link>)}</div>
              </div>
              <div className="article-sources">
                <h2 className="micro">Источники</h2>
                {article.sources.map(([label, url]) => <a key={url} href={url}>{label} <Arrow direction="diagonal" /></a>)}
              </div>
            </div>
          </div>
        </div>
      </article>
      <div className="article-next" data-tone="red">
        <Link to={`/learn/${next.slug}`} className="wrap article-next-link">
          <span className="micro">Следующая статья</span>
          <strong className="display">{next.title}</strong>
          <Arrow direction="diagonal" />
        </Link>
      </div>
    </JournalShell>
  )
}
