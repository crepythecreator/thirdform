import { useEffect, useRef } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Arrow, Wordmark } from '../components/Interface'
import PageTone, { useReadingTone } from '../components/PageTone'
import { modules, storyPath } from '../lab/content'
import { merch, merchImage, priceLabel, productUrl } from '../merch'
import type { MerchItem } from '../merch'
import ProductGallery, { productImageSizes } from './ProductGallery'
import './product.css'

function ProductView({ product, initialView, gallerySide }: {
  product: MerchItem
  initialView: 'front' | 'look'
  gallerySide: 'left' | 'right'
}) {
  const navigate = useNavigate()
  const { state } = useLocation()
  const catalogIndex = useRef<number | undefined>(state?.catalogIndex).current
  const distanceToCatalog = catalogIndex === undefined ? 0 : (window.history.state?.idx ?? catalogIndex) - catalogIndex
  const mainRef = useRef<HTMLElement>(null)
  const tone = useReadingTone(mainRef, product.tone)
  const position = merch.indexOf(product)
  const next = merch[(position + 1) % merch.length]
  const storyTone = product.slug === 'ravenstvo' ? 'red' : product.slug === 'hranilishche' ? 'light' : 'dark'
  const imageSizes = productImageSizes[product.slug]
  const lesson = modules.find((module) => module.product === product.slug)?.stories[0]

  useEffect(() => {
    document.title = `${product.name} — ТРЕТЬЯ ФОРМА`
  }, [product.name])

  return (
    <div className="piece-page" data-piece={product.slug} data-gallery-side={gallerySide}>
      <PageTone tone={tone} />
      <a className="skip-link" href="#piece-main">К содержанию</a>
      <header className={`site-header piece-header header--${tone}`}>
        <nav className="wrap header-inner" aria-label="Навигация по коллекции">
          <Link className="brand-link" to="/"><Wordmark /></Link>
          <Link to="/#drop" className="piece-back text-link" onClick={(event) => {
            if (!(distanceToCatalog > 0) || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
            event.preventDefault()
            navigate(-distanceToCatalog)
          }}><Arrow direction="left" /> Вся коллекция</Link>
          <div className="piece-lab-nav">
            <Link to="/learn" className="piece-learn text-link">FORM LAB</Link>
            <Link to="/form-id" className="piece-learn text-link">FORM ID</Link>
          </div>
        </nav>
      </header>

      <main id="piece-main" ref={mainRef} tabIndex={-1}>
        <section className="piece-intro" data-tone={product.tone} data-enter aria-labelledby="piece-title">
          <div className="wrap piece-lead">
            <div className="piece-identity" data-flight-reveal="identity">
              <p className="micro piece-kicker"><span aria-hidden="true">/</span> DROP 001 · {product.type}</p>
              <h1 className="display" id="piece-title">{product.name}<span>.</span></h1>
              <p className="piece-summary">{product.description}</p>
              <div className="piece-price">
                <strong>{priceLabel(product.price)}</strong>
                <span>Ориентировочная цена</span>
              </div>
              <Link className="piece-detail-link text-link" to="#characteristics" state={state}>Рассмотреть детали <Arrow direction="down" /></Link>
            </div>
            <ProductGallery product={product} initialView={initialView} />
          </div>
        </section>

        <section className={`piece-story piece-story--${storyTone}`} data-tone={storyTone} aria-labelledby="story-title">
          <div className="wrap piece-story-grid">
            <figure className="piece-worn">
              <img data-route-story={product.slug} src={merchImage(product, 'look')} alt={product.lookAlt} width={imageSizes.look[0]} height={imageSizes.look[1]} loading="lazy" decoding="async" />
              <figcaption className="look-credit">Визуализация образа</figcaption>
            </figure>
            <div className="piece-story-copy" data-flight-reveal>
              <h2 className="display" id="story-title">{product.motif}</h2>
              <p>{product.story}</p>
              <div className="piece-story-links">
                <Link to={`/learn/decode/${product.slug}`} className="text-link">Расшифровать принт <Arrow direction="diagonal" /></Link>
                {lesson && <Link to={storyPath(lesson)} className="text-link">Связанная история в FORM LAB <Arrow direction="diagonal" /></Link>}
              </div>
            </div>
          </div>
        </section>

        <section className="piece-specs" id="characteristics" data-tone="warm" aria-labelledby="specs-title">
          <div className="wrap">
            <div className="piece-spec-intro">
              <h2 className="display" id="specs-title">Детали<br />и материал.</h2>
              <dl className="spec-table">
                {product.specs.map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="piece-detail-grid">
              {product.details.map((detail, index) => {
                const [width, height] = imageSizes.details[index]
                return (
                  <figure key={detail.title}>
                    <img src={merchImage(product, `detail-${index + 1}`)} alt={detail.text} width={width} height={height} loading="lazy" decoding="async" />
                    <figcaption>{detail.title}</figcaption>
                  </figure>
                )
              })}
            </div>
          </div>
        </section>

        <footer className="piece-next" data-tone="red">
          <Link className="wrap piece-next-link" to={productUrl(next)} state={{ catalogIndex }}>
            <span className="micro">Следующее изделие · {next.type}</span>
            <strong className="display">{next.name}</strong>
            <Arrow direction="diagonal" />
          </Link>
        </footer>
      </main>
    </div>
  )
}

export default function Product() {
  const { slug } = useParams()
  const { state } = useLocation()
  const product = merch.find((item) => item.slug === slug)
  if (!product) return <Navigate to="/#drop" replace />
  const initialView = state?.sharedProduct === product.slug && state.sharedView === 'look' ? 'look' : 'front'
  const defaultSide = product.slug === 'ravenstvo' || product.slug === 'hranilishche' ? 'left' : 'right'
  const catalogSide = state?.sharedProduct === product.slug ? state.gallerySide : undefined
  const gallerySide = catalogSide === 'left' || catalogSide === 'right' ? catalogSide : defaultSide
  return <ProductView key={product.slug} product={product} initialView={initialView} gallerySide={gallerySide} />
}
