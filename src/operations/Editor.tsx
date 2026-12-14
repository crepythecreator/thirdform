import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Arrow } from '../components/Interface'
import { JournalShell } from '../pages/JournalShell'
import { dateLabel, kinds, operationsRequest, useOperations } from './api'
import type { Document, EditorData, Kind, Payload, Revision, Role, Status } from './api'
import EditorFields from './EditorFields'
import MetricsPanel from './MetricsPanel'
import { StoryRenderer } from './StoryRenderer'
import './operations.css'

const statuses: Record<Status, string> = {
  draft: 'Черновик', review: 'На проверке', approved: 'Проверен', published: 'Опубликован', archived: 'В архиве',
}
const actions: Record<string, string> = {
  save: 'Сохранение', submit: 'Передача на проверку', approve: 'Факты и источники проверены',
  return: 'Возврат в черновик', publish: 'Публикация', archive: 'Архивирование', rollback: 'Восстановление версии',
}
const newPayload: Payload = { schemaVersion: 1, title: '', summary: '', conceptId: '', kind: 'article', blocks: [], sourceLinks: [] }

function RevisionList({ slug, revision, admin, rollback, busy }: {
  slug: string; revision: number; admin: boolean; rollback: (target: number) => void; busy: boolean
}) {
  const history = useOperations<{ revisions: Revision[] }>(`history?slug=${encodeURIComponent(slug)}`, revision)
  const [target, setTarget] = useState('')
  const entries = history?.data?.revisions ?? []
  const candidates = entries.filter((entry) => entry.status === 'published' && entry.version < revision)
  return <section className="ops-workspace" aria-labelledby="history-title">
    <h3 id="history-title">Журнал изменений</h3>
    {!history && <p role="status">Загружаем версии…</p>}
    {history?.error && <p role="alert">{history.error}</p>}
    {entries.length > 0 && <ol className="ops-revisions">{entries.map((entry) => <li key={entry.version}>
      <strong>v{entry.version} · {actions[entry.action] ?? entry.action}</strong>
      <span>{entry.actor} · <time dateTime={entry.at}>{dateLabel(entry.at)}</time></span>
    </li>)}</ol>}
    {admin && candidates.length > 0 && <div className="ops-workbar">
      <label>Опубликованная версия<select value={target} onChange={(e) => setTarget(e.target.value)}>
        <option value="">Выберите версию</option>{candidates.map((entry) => <option value={entry.version} key={entry.version}>v{entry.version} · {dateLabel(entry.at)}</option>)}
      </select></label>
      <button className="button lab-outline" type="button" disabled={!target || busy} onClick={() => rollback(Number(target))}>Восстановить публикацию</button>
    </div>}
  </section>
}

function Workspace({ entry, role, committed, close }: {
  entry?: Document; role: Role; committed: (entry: Document) => void; close: () => void
}) {
  const [doc, setDoc] = useState(entry)
  const [slug, setSlug] = useState(entry?.slug ?? '')
  const [payload, setPayload] = useState(entry?.payload ?? newPayload)
  const [view, setView] = useState<'edit' | 'desktop' | 'mobile'>('edit')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [verified, setVerified] = useState(false)
  const lock = useRef(false)
  const edit = role !== 'reviewer' && !['review', 'approved'].includes(doc?.status ?? '')
  const fingerprint = JSON.stringify(payload)
  const saved = useRef(JSON.stringify(entry?.payload ?? newPayload))
  const dirty = saved.current !== fingerprint
  const canSave = edit && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  const version = doc?.version ?? 0

  const apply = useCallback(async (action: string, extra?: object) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await operationsRequest<{ document: Document }>('editor', {
        slug, version, action, ...(action === 'save' ? { payload } : extra),
      })
      // Keep the text currently being typed when autosave finishes.
      saved.current = action === 'save' ? fingerprint : JSON.stringify(result.document.payload)
      setDoc(result.document)
      if (action !== 'save') setPayload(result.document.payload)
      setNotice(action === 'save' ? 'Сохранено' : statuses[result.document.status])
      setVerified(false)
      committed(result.document)
    } catch (reason) { setError((reason as Error).message) }
    finally { lock.current = false; setBusy(false) }
  }, [committed, fingerprint, payload, slug, version])

  useEffect(() => {
    if (!doc || !canSave || !dirty || busy || error) return
    const id = window.setTimeout(() => void apply('save'), 1250)
    return () => window.clearTimeout(id)
  }, [doc, canSave, dirty, busy, error, apply])

  useEffect(() => {
    if (!dirty && !busy) return
    const prevent = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = '' }
    window.addEventListener('beforeunload', prevent)
    return () => window.removeEventListener('beforeunload', prevent)
  }, [dirty, busy])

  return <div className="ops-workspace">
    <header className="ops-workbar">
      <div><p className="micro">{doc ? `${statuses[doc.status]} / V${doc.version}` : 'Черновик'}</p><h2>{payload.title || 'Новый материал'}</h2></div>
      <button type="button" className="button lab-outline" disabled={busy} onClick={() => {
        if (!dirty || window.confirm('Закрыть материал и отбросить несохранённые изменения?')) close()
      }}>Закрыть</button>
    </header>
    {doc?.published && <p className="ops-status">Открытая версия · v{doc.published}</p>}
    <div className="ops-tabs" role="group" aria-label="Режим просмотра">
      {([['edit', 'Поля'], ['desktop', 'Экран'], ['mobile', 'Телефон']] as const).map(([id, label]) => <button key={id} type="button"
        aria-pressed={view === id} onClick={() => setView(id)}>{label}</button>)}
    </div>
    {view === 'edit' ? <div className="ops-form">
      <label>Адрес материала<input value={slug} maxLength={64} readOnly={Boolean(doc) || !edit}
        onChange={(e) => { setSlug(e.target.value); setError('') }} placeholder="form-event-001" /></label>
      <EditorFields payload={payload} lockKind={Boolean(doc)} readonly={!edit} update={(next) => {
        setPayload(next)
        setError('')
      }} />
    </div> : <div className={`ops-preview ops-preview--${view}`}>
      <article className="ops-preview-page">
        <p className="micro">FORM LAB / ПРЕДПРОСМОТР</p>
        <h2 className="display">{payload.title || 'Заголовок материала'}</h2>
        <StoryRenderer key={view} payload={payload} identity={`preview-${slug}-${version}`} />
      </article>
    </div>}
    <div className="ops-edit-actions">
      {edit && <button type="button" className="button button-red" disabled={!canSave || busy || (Boolean(doc) && !dirty)}
        onClick={() => void apply('save')}>Сохранить</button>}
      {edit && doc?.status === 'draft' && <button type="button" className="button lab-outline" disabled={busy || dirty}
        onClick={() => void apply('submit')}>Передать на проверку</button>}
      {role !== 'editor' && doc?.status === 'review' && <>
        <label className="ops-check"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />Факты, источники и оба формата проверены</label>
        <button type="button" className="button button-red" disabled={!verified || busy} onClick={() => void apply('approve', { verified })}>Завершить проверку</button>
      </>}
      {role !== 'editor' && doc && ['review', 'approved'].includes(doc.status) &&
        <button type="button" className="button lab-outline" disabled={busy} onClick={() => void apply('return')}>Вернуть в черновик</button>}
      {role === 'admin' && doc?.status === 'approved' && <button type="button" className="button button-red" disabled={busy}
        onClick={() => void apply('publish')}>Опубликовать</button>}
      {role === 'admin' && doc?.published && <button type="button" className="button lab-outline" disabled={busy || dirty}
        onClick={() => { if (window.confirm('Снять опубликованную версию с сайта?')) void apply('archive') }}>Снять с публикации</button>}
    </div>
    <p className="ops-save-note" role="status">{busy ? 'Сохраняем…' : dirty ? 'Есть несохранённые изменения' : notice}</p>
    {error && <p className="ops-error" role="alert">{error}</p>}
    {doc && <RevisionList key={slug} slug={slug} revision={version} admin={role === 'admin'} busy={busy || dirty}
      rollback={(target) => { if (window.confirm(`Восстановить опубликованную версию v${target}?`)) void apply('rollback', { target }) }} />}
  </div>
}

export default function Editor() {
  const main = useRef<HTMLElement>(null)
  const [refresh, setRefresh] = useState(0)
  const result = useOperations<EditorData>('editor', refresh)
  const [selection, setSelection] = useState<string>()
  const [panel, setPanel] = useState<'editor' | 'metrics'>('editor')
  const [kind, setKind] = useState<Kind | ''>('')
  const [status, setStatus] = useState<Status | ''>('')
  const [updates, setUpdates] = useState<Record<string, Document>>({})
  const commit = useCallback((doc: Document) => {
    setUpdates((previous) => ({ ...previous, [doc.slug]: doc }))
    setSelection(doc.slug)
  }, [])
  const { mode, role } = result?.data ?? {}
  const entries = { ...Object.fromEntries((result?.data?.documents ?? []).map((doc) => [doc.slug, doc])), ...updates }
  const visible = Object.values(entries).filter((doc) => (!kind || doc.payload.kind === kind) && (!status || doc.status === status))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))

  useEffect(() => {
    document.title = 'Редакция FORM LAB — ТРЕТЬЯ ФОРМА'
    const robots = document.createElement('meta')
    robots.name = 'robots'
    robots.content = 'noindex, nofollow'
    document.head.append(robots)
    return () => robots.remove()
  }, [])

  return <JournalShell mainRef={main}>
    <section className="ops-section ops-editor" data-tone="warm">
      <div className="wrap">
        <p className="micro ops-status">FORM LAB / РЕДАКЦИЯ{mode === 'preview' ? ' / PREVIEW' : ''}</p>
        <h1 className="display" data-page-title tabIndex={-1}>Редакционный кабинет.</h1>
        {!result && <p role="status">Проверяем доступ…</p>}
        {result?.error && <p role="alert">{result.error}</p>}
        {result?.data && !role && <>
          <p>{mode === 'off' ? 'Кабинет открывается после настройки сервера редакции.' : 'Войдите в FORM ID с редакционной ролью.'}</p>
          <Link className="text-link" to="/form-id/owner">Открыть FORM ID <Arrow /></Link>
        </>}
        {role && <>
          {role === 'admin' && !selection && <div className="ops-tabs" role="group" aria-label="Разделы редакции">
            <button type="button" aria-pressed={panel === 'editor'} onClick={() => setPanel('editor')}>Контент</button>
            <button type="button" aria-pressed={panel === 'metrics'} onClick={() => setPanel('metrics')}>Метрики</button>
          </div>}
          {panel === 'metrics' && role === 'admin' ? <MetricsPanel /> : selection ? <Workspace entry={entries[selection]} role={role} committed={commit} close={() => {
            setSelection(undefined)
            setUpdates({})
            setRefresh((value) => value + 1)
          }} /> : <section aria-labelledby="docs-title">
            <header className="ops-workbar"><h2 id="docs-title">Материалы</h2>{role !== 'reviewer' && <button type="button" className="button button-red" onClick={() => setSelection('@new')}>Новый черновик</button>}</header>
            <div className="ops-filters">
              <label>Тип<select value={kind} onChange={(e) => setKind(e.target.value as Kind | '')}><option value="">Все типы</option>
                {Object.entries(kinds).map(([value, name]) => <option value={value} key={value}>{name}</option>)}
              </select></label>
              <label>Статус<select value={status} onChange={(e) => setStatus(e.target.value as Status | '')}><option value="">Все статусы</option>
                {Object.entries(statuses).map(([value, name]) => <option value={value} key={value}>{name}</option>)}
              </select></label>
            </div>
            <div className="ops-filter-result" key={`${kind}-${status}`}>
              {visible.length ? <ul className="ops-list">{visible.map((doc) => <li key={doc.slug}>
                <button className="ops-summary" type="button" onClick={() => setSelection(doc.slug)}><span>
                  <span className="micro">{kinds[doc.payload.kind]} / {statuses[doc.status]} / V{doc.version}</span>
                  <strong>{doc.payload.title || doc.slug}</strong>
                </span><Arrow direction="diagonal" /></button>
              </li>)}</ul> : <p role="status">Материалов пока нет.</p>}
            </div>
          </section>}
        </>}
      </div>
    </section>
  </JournalShell>
}
