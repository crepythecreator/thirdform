import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { articles } from '../articles'
import { Arrow } from '../components/Interface'
import { challengePath, modulePath, modules, storyPath } from '../lab/content'
import { LabGraphic } from '../lab/LabGraphic'
import { useLabProgress } from '../lab/progress'
import { StoryLink } from '../lab/StoryLink'
import WorldHub from '../lab/world/WorldHub'
import PrivacyControls from '../operations/PrivacyControls'
import { JournalShell } from './JournalShell'

export default function Learn() {
  const mainRef = useRef<HTMLElement>(null)
  const { progress } = useLabProgress()
  useEffect(() => { document.title = 'FORM LAB — ТРЕТЬЯ ФОРМА' }, [])

  return (
    <JournalShell mainRef={mainRef} labSection="lab">
      <section className="lab-hero" data-tone="warm" aria-labelledby="lab-title">
        <div className="wrap lab-hero-grid">
          <div className="lab-hero-copy">
            <p className="micro lab-eyebrow">FORM LAB / SEASON 001</p>
            <h1 className="display" id="lab-title" data-page-title tabIndex={-1}>
              <span><span>Деньги</span></span><span><span>меняют <i>форму.</i></span></span>
            </h1>
            <p className="lab-hero-sub">Знания — тоже.</p>
            <p>Четыре способа исследовать цифровой рубль. Начните со знакомого предмета, статьи или короткого задания.</p>
            <div className="lab-actions">
              <a className="button button-red" href="#modules">Начать исследование <Arrow direction="down" /></a>
              {progress.resume && <Link className="text-link" to={progress.resume}>Продолжить исследование <Arrow /></Link>}
            </div>
          </div>
          <div className="lab-hero-art"><LabGraphic /><span className="micro">01 / Три формы одной валюты</span></div>
        </div>
      </section>

      <WorldHub />

      <section className="lab-entry" data-tone="light" aria-label="Выберите глубину исследования">
        <div className="wrap lab-depths">
          <Link to={challengePath('forms-sort')}><span className="micro">30–60 сек</span><strong>QUICK FORM</strong><span>Факт и короткое задание</span><Arrow direction="diagonal" /></Link>
          <Link to={storyPath('tri-formy-rublya')}><span className="micro">3–5 мин</span><strong>DEEP FORM</strong><span>История с проверкой</span><Arrow direction="diagonal" /></Link>
          <Link to="/learn/route"><span className="micro">10–15 мин</span><strong>FULL FORM</strong><span>Маршрут по четырём темам</span><Arrow direction="diagonal" /></Link>
        </div>
      </section>

      <section id="modules" className="lab-section" data-tone="warm" aria-labelledby="modules-title">
        <div className="wrap">
          <div className="lab-section-head">
            <div><p className="micro lab-eyebrow">SEASON 001 / 04</p><h2 className="display" id="modules-title">Исследования.</h2></div>
            <Link to={challengePath('diagnostic')} className="text-link">С чего начать <Arrow direction="diagonal" /></Link>
          </div>
          <div className="lab-module-grid">
            {modules.map((module, index) => (
              <Link key={module.id} className="lab-module-tile" data-module={module.id} to={modulePath(module.id)} state={{ sharedModule: module.id }} data-route-focus={`module:${module.id}`} style={{ animationDelay: `${index * 45}ms` }} aria-label={`Модуль ${module.name}. ${module.object}`}>
                <div className="lab-tile-top"><span className="micro">FORM / {module.number}</span><Arrow direction="diagonal" /></div>
                <LabGraphic module={module} shared />
                <div className="lab-tile-copy"><h3 className="display">{module.name}</h3><span>{module.object}</span><p>{module.goal}</p>{progress.cards[module.id] && <strong className="micro">Модуль завершён</strong>}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section id="materials" className="journal-index lab-section" data-tone="light" aria-labelledby="materials-title">
        <div className="wrap">
          <div className="lab-section-head"><div><p className="micro lab-eyebrow">JOURNAL / 08</p><h2 className="display" id="materials-title">Истории.</h2></div><Link className="text-link" to="/learn/editorial">Новые материалы <Arrow direction="diagonal" /></Link></div>
          <div className="journal-stories">{articles.map((story) => <StoryLink key={story.slug} story={story} />)}</div>
        </div>
      </section>

      <section className="lab-owner" data-tone="oxblood" aria-labelledby="pass-title">
        <div className="wrap lab-owner-inner">
          <div>
            <p className="micro lab-eyebrow">FORM ACCESS / ДЛЯ ВЛАДЕЛЬЦЕВ</p>
            <h2 className="display" id="pass-title">Тесты с бирки.</h2>
            <p>QR-код на изделии открывает три теста. За три результата без ошибок сервер выдаёт одноразовый промокод на 10%.</p>
            <Link to="/learn/tests" className="button button-light">Проверить доступ <Arrow /></Link>
            <div className="lab-actions"><Link to="/form-id/owner" className="text-link">FORM OWNERS <Arrow direction="diagonal" /></Link></div>
          </div>
          <span className="display" aria-hidden="true">−10%</span>
        </div>
      </section>
      <PrivacyControls />
    </JournalShell>
  )
}
