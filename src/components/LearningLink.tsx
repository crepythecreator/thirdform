import { Link } from 'react-router-dom'
import { Arrow } from './Interface'

export default function LearningLink() {
  return (
    <section id="scan" className="chapter access-chapter" data-tone="oxblood" tabIndex={-1} aria-labelledby="scan-title">
      <div className="wrap access-layout">
        <div className="access-copy">
          <p className="micro chapter-kicker">06 / Доступ по QR</p>
          <h2 id="scan-title" className="display section-title">Больше,<br />чем бирка.</h2>
          <p>Отсканируйте QR-код на бирке изделия. Он откроет три теста. За три пройденных теста вы получите одноразовый промокод на скидку 10%.</p>
          <Link className="button button-light" to="/learn/tests">Как получить доступ <Arrow direction="diagonal" /></Link>
        </div>
        <div className="access-mark" aria-hidden="true">
          <svg viewBox="0 0 400 400" fill="none">
            {[177, 154, 131, 109, 87].map((radius) => <circle key={radius} cx="200" cy="200" r={radius} />)}
            <path d="M200 12v376M12 200h376M55 55l290 290m0-290L55 345" />
          </svg>
          <strong className="display">−10%</strong>
        </div>
      </div>
      <footer className="home-footer" data-tone="dark">
        <div className="wrap site-footer">
          <a href="#intro" className="display footer-wordmark">Третья форма</a>
          <span className="micro">Нижний Новгород / 2026</span>
          <a href="#intro" className="micro text-link">Наверх <Arrow direction="up" /></a>
        </div>
      </footer>
    </section>
  )
}
