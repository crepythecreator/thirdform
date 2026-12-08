import { useEffect, useRef } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { articles } from '../articles'
import type { ArticlePhoto } from '../articles'
import { Arrow } from '../components/Interface'
import { RubleDiagram } from '../components/Ruble'
import { JournalShell } from './JournalShell'

function Illustration({ photo, lead = false }: { photo: ArticlePhoto; lead?: boolean }) {
  return (
    <figure className={lead ? 'article-photo article-photo--lead' : 'article-photo'}>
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
  const article = articles.find((item) => item.slug === slug)

  useEffect(() => {
    if (article) document.title = `${article.title} — Журнал «Третья форма»`
  }, [article])

  if (!article) return <Navigate to="/learn" replace />
  const next = articles[(articles.indexOf(article) + 1) % articles.length]

  return (
    <JournalShell mainRef={mainRef}>
      <article className="journal-article">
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
                    <div className="article-diagram red-section"><RubleDiagram /></div>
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
