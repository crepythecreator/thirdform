import { useLayoutEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { merch, merchImage, priceLabel, productCutoutSizes, productUrl } from '../merch'
import { motion, reducedMotion } from '../motionTokens'
import { Arrow } from './Interface'

type Mode = 'lookbook' | 'index'
const storageKey = 'third-form-catalog-layout'
const modes = [{ id: 'lookbook', name: 'Lookbook' }, { id: 'index', name: 'Index' }] as const

function preferredMode(): Mode {
  try { return sessionStorage.getItem(storageKey) === 'index' ? 'index' : 'lookbook' } catch { return 'lookbook' }
}

export default function Collection() {
  const navigate = useNavigate()
  const [mode, setMode] = useState<Mode>(preferredMode)
  const grid = useRef<HTMLUListElement>(null)
  const firstRender = useRef(true)
  const view = mode === 'lookbook' ? 'look' : 'front'

  useLayoutEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    if (reducedMotion()) return
    const reveal = grid.current?.animate([{ opacity: .66 }, { opacity: 1 }], {
      duration: motion.transition,
      easing: motion.ease,
    })
    return () => reveal?.cancel()
  }, [mode])

  function changeMode(value: Mode) {
    if (value === mode) return
    try { sessionStorage.setItem(storageKey, value) } catch { /* browser storage is optional */ }
    setMode(value)
  }

  return (
    <section id="drop" className="chapter catalog" data-tone="light" data-mode={mode} tabIndex={-1} aria-labelledby="drop-title">
      <div className="wrap">
        <div className="catalog-lead" data-flight-reveal>
          <div>
            <p className="micro chapter-kicker">03 / Коллекция</p>
            <h2 className="display section-title" id="drop-title">Четыре<br />объекта.</h2>
          </div>
          <div className="catalog-switch" data-mode={mode} role="group" aria-label="Вид каталога">
            {modes.map(({ id, name }) => (
              <button type="button" key={id} onClick={() => changeMode(id)} aria-pressed={mode === id}>{name}</button>
            ))}
          </div>
        </div>
        <ul className="catalog-grid" ref={grid}>
          {merch.map((product, index) => (
            <li className="catalog-item" key={product.slug}>
              <Link to={productUrl(product)} data-route-focus={product.slug} className="catalog-link" onClick={(event) => {
                if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                const card = event.currentTarget.getBoundingClientRect()
                const photo = event.currentTarget.querySelector('[data-route-image]')?.getBoundingClientRect() ?? card
                const gallerySide = photo.left + photo.width / 2 < document.documentElement.clientWidth / 2 ? 'left' : 'right'
                navigate(productUrl(product), {
                  state: {
                    sharedProduct: product.slug,
                    sharedView: view,
                    catalogIndex: window.history.state?.idx ?? 0,
                    catalogScroll: window.scrollY,
                    cardTop: card.top,
                    gallerySide,
                  },
                })
              }}>
                <div className="catalog-photo">
                  <img className="catalog-look" data-route-image={view === 'look' ? product.slug : undefined} data-route-view="look" aria-hidden={view !== 'look'} src={merchImage(product, 'look')} width="1122" height="1402" alt={product.lookAlt} decoding="async" fetchPriority="low" />
                  <img className="catalog-front" data-route-image={view === 'front' ? product.slug : undefined} data-route-view="front" aria-hidden={view !== 'front'} src={merchImage(product, 'front')} width={productCutoutSizes[product.slug].front[0]} height={productCutoutSizes[product.slug].front[1]} alt={product.frontAlt} decoding="async" fetchPriority="low" />
                  <span className="micro catalog-object" data-flight-reveal aria-hidden="true">OBJECT_0{index + 1}</span>
                </div>
                <div className="catalog-item-meta" data-flight-reveal>
                  <div>
                    <span className="micro catalog-type">{product.type}</span>
                    <h3>{product.name}</h3>
                    <p className="catalog-price">{priceLabel(product.price)}</p>
                  </div>
                  <Arrow direction="diagonal" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <p className="catalog-note" data-flight-reveal>Цены ориентировочные.</p>
      </div>
    </section>
  )
}
