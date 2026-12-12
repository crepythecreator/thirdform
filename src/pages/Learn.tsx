import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { articles } from '../articles'
import { Arrow, RubleMark } from '../components/Interface'
import { JournalShell } from './JournalShell'

export default function Learn() {
  const mainRef = useRef<HTMLElement>(null)

  return (
    <JournalShell mainRef={mainRef}>
      <section className="journal-intro" data-tone="warm" aria-labelledby="journal-title">
        <div className="wrap journal-cover">
          <div className="journal-intro-copy">
            <p className="micro journal-kicker">Нижний Новгород / Третья форма</p>
            <h1 className="display" id="journal-title">Журнал<br />о рубле<span>.</span></h1>
            <p>Как устроен цифровой рубль, что про него выдумали и как им пользоваться.</p>
            <a className="button button-red" href="#materials">Читать статьи <Arrow direction="down" /></a>
          </div>
          <div className="journal-cover-art">
            <div className="journal-target" aria-hidden="true"><RubleMark /></div>
            <span className="display journal-equation" role="img" aria-label="Номинал одинаков во всех трёх формах">1 = 1 = 1</span>
          </div>
        </div>
      </section>

      <section id="materials" className="journal-index" data-tone="light" aria-labelledby="materials-title">
        <div className="wrap">
          <div className="journal-index-head">
            <h2 className="display" id="materials-title">Статьи</h2>
            <span className="micro">{articles.length} материалов</span>
          </div>
          <div className="journal-stories">
            {articles.map((article) => (
              <Link className="journal-story" to={`/learn/${article.slug}`} key={article.slug}>
                <div className="journal-story-photo" aria-hidden="true">
                  <img src={article.photo.thumbnail ?? article.photo.src} alt="" loading="lazy" decoding="async" />
                </div>
                <div className="journal-story-copy">
                  <p className="micro">{article.category} · {article.minutes} мин</p>
                  <h3>{article.title}</h3>
                  <p>{article.description}</p>
                </div>
                <Arrow direction="diagonal" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="journal-pass" data-tone="dark" aria-labelledby="pass-title">
        <div className="wrap journal-pass-grid">
          <div>
            <h2 className="display" id="pass-title">Тесты с бирки</h2>
            <p>Отсканируйте QR-код на мерче. Ответьте верно на все вопросы в трёх тестах и получите одноразовый промокод на скидку 10%.</p>
            <Link to="/learn/tests" className="button button-light">Открыть мой прогресс <Arrow /></Link>
          </div>
          <div className="pass-value display" aria-hidden="true">−10<span>%</span></div>
        </div>
      </section>
    </JournalShell>
  )
}
