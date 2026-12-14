import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { merch, merchImage } from '../merch'
import { formatOwnerDate, ownerRequest } from './api'
import type { OwnerItem, OwnerSession } from './api'
import './owner.css'

const sizes: Record<string, [number, number]> = {
  'bez-tela': [714, 736], ravenstvo: [529, 736], hranilishche: [689, 753], 'ne-kripta': [984, 736],
}

export function OwnerPhoto({ item, photoRef }: { item: OwnerItem; photoRef?: React.Ref<HTMLImageElement> }) {
  const product = merch.find(({ slug }) => slug === item.product)
  if (!product) return null
  const size = sizes[item.product]
  return <img ref={photoRef} src={merchImage(product, 'front')} alt={product.frontAlt} width={size[0]} height={size[1]} decoding="async" />
}

export function OwnerCard({ item, preview = false }: { item: OwnerItem; preview?: boolean }) {
  const product = merch.find(({ slug }) => slug === item.product)
  return (
    <article className="owner-card">
      <div className="owner-card-line"><span>PRODUCT CARD</span><span>{preview ? 'PREVIEW' : 'EDITION 001'}</span></div>
      <div className="owner-card-image"><OwnerPhoto item={item} /></div>
      <div className="owner-card-end"><h2 className="display">{product?.name ?? 'Изделие'}</h2><span className="micro">{item.serial}</span><time dateTime={item.activatedAt}>{formatOwnerDate(item.activatedAt)}</time></div>
    </article>
  )
}

export default function OwnerArchive() {
  const [session, setSession] = useState<OwnerSession>()
  const [failed, setFailed] = useState(false)
  const [cycle, setCycle] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    void ownerRequest<OwnerSession>('session', undefined, controller.signal).then(setSession, () => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [cycle])

  if (!session?.items.length) return <div className="owner-archive-index">
    <strong>PRODUCT CARDS</strong>
    <p>{failed ? 'Не удалось загрузить кабинет.' : session?.mode === 'demo' ? 'Цифровые паспорта можно посмотреть в демонстрации FORM OWNERS.' : session?.user ? 'Активируйте изделие в FORM ID, чтобы получить его карточку.' : 'Карточки изделий доступны в кабинете после активации.'}</p>
    {failed ? <button className="text-link" type="button" onClick={() => { setFailed(false); setCycle((value) => value + 1) }}>Повторить <Arrow /></button> :
      <Link to="/form-id/owner" className="text-link">FORM OWNERS <Arrow direction="diagonal" /></Link>}
  </div>
  return (
    <section className="owner-archive-index" aria-label="Карточки моих изделий">
      <h2 className="display">Мои изделия.</h2>
      <div className="owner-list">
        {session.items.map((item) => <Link key={item.serial} to={`/form-id/owner?item=${item.serial}`}><OwnerCard item={item} preview={session.mode === 'preview'} /></Link>)}
      </div>
    </section>
  )
}
