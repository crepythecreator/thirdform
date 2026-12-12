import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { articles } from '../articles'
import type { ArticlePhoto } from '../articles'
import { Arrow } from '../components/Interface'
import ArticleInteractive from './ArticleInteractive'
import { JournalShell } from './JournalShell'

function Illustration({ photo, lead = false }: { photo: ArticlePhoto; lead?: boolean }) {
  return (
    <figure className="article-photo" data-portrait={photo.portrait || undefined}>
      <div className="article-photo-frame">
        <img
          src={photo.src}
          alt={photo.alt}
          loading={lead ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={lead ? 'high' : 'auto'}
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

  useEffect(() => {
    if (article) document.title = `${article.title} — Журнал «Третья форма»`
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

  if (!article) return <Navigate to="/learn" replace />
  const next = articles[(articles.indexOf(article) + 1) % articles.length]

  return (
    <JournalShell mainRef={mainRef}>
      <div className="article-read-progress" aria-hidden="true"><span ref={progressRef} /></div>
      <article className="journal-article" ref={articleRef}>
        <header className="article-heading" data-tone="warm">
          <div className="wrap article-top">
            <Link to="/learn#materials" className="text-link article-back"><Arrow direction="left" /> Все статьи</Link>
            <p className="micro">{article.category} · {article.minutes} мин</p>
            <h1 className="display">{article.title}</h1>
            <p className="article-summary">{article.description}</p>
            <Illustration photo={article.photo} lead />
          </div>
        </header>
        <div className="article-body" data-tone="light">
          <div className="wrap article-grid">
            <nav className="article-outline" aria-label="В статье">
              <p className="micro">В статье</p>
              {article.chapters.map(({ heading }, index) => <a key={heading} href={`#part-${index + 1}`}>{heading}</a>)}
            </nav>
            <div className="article-prose">
              {article.chapters.map(({ heading, paragraphs, photo }, index) => (
                <section key={heading} id={`part-${index + 1}`}>
                  <h2>{heading}</h2>
                  {paragraphs.map((text) => <p key={text}>{text}</p>)}
                  {photo && <Illustration photo={photo} />}
                  {article.slug === 'tri-formy-rublya' && index === 0 && (
                    <ArticleInteractive />
                  )}
                </section>
              ))}
              <aside className="article-takeaway">
                <p>{article.takeaway}</p>
              </aside>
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
