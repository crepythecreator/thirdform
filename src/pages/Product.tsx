import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Arrow, Wordmark } from '../components/Interface'
import PageTone, { useReadingTone } from '../components/PageTone'
import { merch, merchImage, priceLabel, productUrl } from '../merch'
import type { MerchItem } from '../merch'
import './product.css'

function Gallery({ product }: { product: MerchItem }) {
  const [selected, setSelected] = useState(0)
  const views = [
    { key: 'front', label: 'Спереди', alt: product.frontAlt },
    { key: 'back', label: 'Сзади', alt: product.backAlt },
    { key: 'look', label: product.type === 'Кардхолдер' ? 'В руке' : 'На человеке', alt: product.lookAlt },
  ] as const
  const view = views[selected]

  return (
    <div className="piece-gallery" data-moment="product-angles">
      <figure className="piece-frame" data-view={view.key}>
        <img key={view.key} src={merchImage(product, view.key)} alt={view.alt} fetchPriority={selected === 0 ? 'high' : 'auto'} />
        {view.key === 'look' && <figcaption className="look-credit">Визуализация образа</figcaption>}
      </figure>
      <div className="angle-controls" role="group" aria-label="Ракурс изделия">
        {views.map((angle, index) => (
          <button type="button" key={angle.key} aria-pressed={selected === index} onClick={() => setSelected(index)}>
            <span className="micro" aria-hidden="true">0{index + 1}</span>{angle.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function ProductView({ product }: { product: MerchItem }) {
  const mainRef = useRef<HTMLElement>(null)
  const tone = useReadingTone(mainRef, product.tone)
  const position = merch.indexOf(product)
  const next = merch[(position + 1) % merch.length]
  const storyTone = product.slug === 'ravenstvo' ? 'red' : product.slug === 'hranilishche' ? 'light' : 'dark'

  useEffect(() => {
    document.title = `${product.name} — ТРЕТЬЯ ФОРМА`
  }, [product.name])

  return (
    <div className="piece-page" data-piece={product.slug}>
      <PageTone tone={tone} />
      <a className="skip-link" href="#piece-main">К содержанию</a>
      <header className={`site-header piece-header header--${tone}`}>
        <nav className="wrap header-inner" aria-label="Навигация по коллекции">
          <Link className="brand-link" to="/"><Wordmark /></Link>
          <Link to="/#drop" className="piece-back text-link"><Arrow direction="left" /> Вся коллекция</Link>
          <Link to="/learn" className="piece-learn text-link">О цифровом рубле <Arrow direction="diagonal" /></Link>
        </nav>
      </header>

      <main id="piece-main" ref={mainRef} tabIndex={-1}>
        <section className="piece-intro" data-tone={product.tone} data-enter aria-labelledby="piece-title">
          <div className="wrap piece-lead">
            <div className="piece-identity">
              <p className="micro piece-kicker"><span aria-hidden="true">/</span> DROP 001 · {product.type}</p>
              <h1 className="display" id="piece-title">{product.name}<span>.</span></h1>
              <p className="piece-summary">{product.description}</p>
              <div className="piece-price">
                <strong>{priceLabel(product.price)}</strong>
                <span>Ориентировочная цена</span>
              </div>
              <a className="piece-detail-link text-link" href="#characteristics">Рассмотреть детали <Arrow direction="down" /></a>
            </div>
            <Gallery product={product} />
          </div>
        </section>

        <section className={`piece-story piece-story--${storyTone}`} data-tone={storyTone} aria-labelledby="story-title">
          <div className="wrap piece-story-grid">
            <figure className="piece-worn">
              <img src={merchImage(product, 'look')} alt={product.lookAlt} loading="lazy" decoding="async" />
              <figcaption className="look-credit">Визуализация образа</figcaption>
            </figure>
            <div className="piece-story-copy">
              <h2 className="display" id="story-title">{product.motif}</h2>
              <p>{product.story}</p>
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
              {product.details.map((detail, index) => (
                <figure key={detail.title}>
                  <img src={merchImage(product, `detail-${index + 1}`)} alt={detail.text} loading="lazy" decoding="async" />
                  <figcaption>{detail.title}</figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        <footer className="piece-next" data-tone="red">
          <Link className="wrap piece-next-link" to={productUrl(next)}>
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
  const product = merch.find((item) => item.slug === slug)
  return product ? <ProductView key={product.slug} product={product} /> : <Navigate to="/#drop" replace />
}
