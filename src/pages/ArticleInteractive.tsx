import { useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { moneyForms } from '../content'

export default function ArticleInteractive({ amount = 500 }: { amount?: number }) {
  const id = useId()
  const tabs = useRef<HTMLButtonElement[]>([])
  const [active, setActive] = useState(0)

  function onTabKey(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let next: number
    switch (event.key) {
      case 'ArrowLeft':
        next = (index + moneyForms.length - 1) % moneyForms.length
        break
      case 'ArrowRight':
        next = (index + 1) % moneyForms.length
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = moneyForms.length - 1
        break
      default:
        return
    }

    event.preventDefault()
    setActive(next)
    tabs.current[next]?.focus()
  }

  return (
    <figure className="article-interactive">
      <figcaption className="micro" id={`${id}-title`}>Три формы рубля</figcaption>
      <div className="article-form-tabs" role="tablist" aria-labelledby={`${id}-title`}>
        {moneyForms.map((form, index) => (
          <button
            type="button"
            className={`article-form-tab article-form-tab--${form.id}`}
            key={form.id}
            id={`${id}-tab-${form.id}`}
            ref={(button) => { if (button) tabs.current[index] = button }}
            role="tab"
            aria-selected={active === index}
            aria-controls={`${id}-panel-${form.id}`}
            tabIndex={active === index ? 0 : -1}
            onClick={() => setActive(index)}
            onKeyDown={(event) => onTabKey(event, index)}
          >
            <span className="display" aria-hidden="true">{new Intl.NumberFormat('ru-RU').format(amount)} ₽</span>
            <span>{form.title}</span>
          </button>
        ))}
      </div>
      {moneyForms.map((form, index) => (
        <div
          className="article-form-panel"
          key={form.id}
          id={`${id}-panel-${form.id}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${form.id}`}
          hidden={active !== index}
          tabIndex={0}
        >
          <h3>{form.noun}</h3>
          <p>{form.text}</p>
        </div>
      ))}
    </figure>
  )
}
