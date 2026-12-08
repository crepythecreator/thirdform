import { useState } from 'react'
import { Link } from 'react-router-dom'
import { merch, merchImage, priceLabel, productUrl } from '../merch'
import { Arrow } from './Interface'

export default function Collection() {
  const [preview, setPreview] = useState(0)
  const featured = merch[preview]

  return (
    <section id="drop" className="screen drop drop-editorial" aria-labelledby="drop-title">
      <div className="wrap screen-wrap">
        <div className="drop-copy">
          <div className="drop-heading">
            <p className="micro drop-kicker"><span aria-hidden="true">/</span> DROP 001 · ЦИФРОВОЙ РУБЛЬ</p>
            <h2 id="drop-title" className="display section-title" data-reveal>Вне<br />{' '}материи.</h2>
          </div>
          <ul className="merch-index" aria-label="Изделия коллекции">
            {merch.map((product, index) => (
              <li key={product.slug}>
                <Link
                  to={productUrl(product)}
                  className="merch-link"
                  data-preview={preview === index}
                  onPointerEnter={(event) => {
                    if (event.pointerType === 'mouse') setPreview(index)
                  }}
                  onFocus={() => setPreview(index)}
                >
                  <span className="merch-thumb">
                    <img src={merchImage(product, 'thumb')} alt="" loading="lazy" decoding="async" />
                  </span>
                  <span className="merch-number micro">0{index + 1}</span>
                  <span className="merch-name">{product.name}<span>{product.type}</span></span>
                  <span className="merch-price" aria-label={`Ориентировочная цена ${priceLabel(product.price)}`}>{priceLabel(product.price)}</span>
                  <Arrow direction="diagonal" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="merch-price-note">Цены ориентировочные</p>
        </div>
        <Link className="drop-feature" to={productUrl(featured)} aria-label={`Смотреть ${featured.name}`}>
          <img key={featured.slug} src={merchImage(featured, 'look')} alt={featured.lookAlt} loading="lazy" decoding="async" />
          <span className="drop-feature-arrow"><Arrow direction="diagonal" /></span>
        </Link>
      </div>
    </section>
  )
}
