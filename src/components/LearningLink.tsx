import { Link } from 'react-router-dom'
import { Arrow, SectionLabel } from './Interface'

export default function LearningLink() {
  return (
    <section id="scan" className="screen scan" aria-labelledby="scan-title">
      <div className="wrap screen-wrap">
        <SectionLabel>ТЕСТЫ ПО QR-КОДУ</SectionLabel>
        <div className="scan-content grid md:grid-cols-2">
          <div>
            <h2 id="scan-title" className="display section-title" data-reveal>Больше,<br />чем бирка.</h2>
            <p>Прочитайте статьи о цифровом рубле. На бирке мерча есть QR-код, который открывает три теста и возможность получить скидку.</p>
            <Link className="button button-light" to="/learn">Читать журнал <Arrow /></Link>
          </div>
          <Link className="scan-pass" to="/learn/tests">
            <span className="display">−10%</span>
            <span className="micro">Три теста / один промокод <Arrow direction="diagonal" /></span>
          </Link>
        </div>
      </div>
      <footer className="scan-footer">
        <div className="wrap site-footer">
          <a href="#intro" className="display footer-wordmark">Третья форма</a>
          <span className="micro">Нижний Новгород / 2026</span>
          <a href="#intro" className="micro text-link">Наверх <Arrow direction="up" /></a>
        </div>
      </footer>
    </section>
  )
}
