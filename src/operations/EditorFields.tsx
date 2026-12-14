import { kinds } from './api'
import type { Block, EventDetails, Kind, Payload } from './api'

export function emptyBlock(type: Block['type']): Block {
  if (type === 'image') return { type, src: '', alt: '' }
  if (type === 'question') return { type, prompt: '', options: ['', ''], correct: 0, explanation: '' }
  return { type, text: '' }
}

const blockNames = { heading: 'Заголовок', text: 'Текст', quote: 'Цитата', image: 'Изображение', question: 'Вопрос' } as const

function EventFields({ value, update }: { value: EventDetails; update: (value: EventDetails) => void }) {
  return <fieldset className="ops-fields">
    <legend>Данные события</legend>
    <label>Доступ<select value={value.access} onChange={(e) => update({ ...value, access: e.target.value as EventDetails['access'] })}>
      <option value="public">Открытая программа</option><option value="owner">Только OWNER</option>
    </select></label>
    <label className="ops-check"><input type="checkbox" checked={value.confirmed} onChange={(e) => update({ ...value, confirmed: e.target.checked })} />Данные события подтверждены</label>
    {value.confirmed && <>
      <label>Дата и часовой пояс (ISO 8601)<input value={value.date ?? ''} maxLength={40} onChange={(e) => update({ ...value, date: e.target.value })} /></label>
      <label>Площадка<input value={value.venue ?? ''} maxLength={240} onChange={(e) => update({ ...value, venue: e.target.value })} /></label>
      <label>Условия участия<textarea rows={3} value={value.terms ?? ''} maxLength={800} onChange={(e) => update({ ...value, terms: e.target.value })} /></label>
      <label>Подтверждённый партнёр<input value={value.partner ?? ''} maxLength={160} onChange={(e) => update({ ...value, partner: e.target.value })} /></label>
      {value.access === 'public'
        ? <label>Ссылка на открытую регистрацию<input type="url" value={value.registration ?? ''} maxLength={600} onChange={(e) => update({ ...value, registration: e.target.value })} /></label>
        : <label>Подтверждённая вместимость (если ограничена)<input type="number" min={1} max={100000} value={value.capacity ?? ''} onChange={(e) => update({ ...value, capacity: e.target.value ? Number(e.target.value) : undefined })} /></label>}
    </>}
  </fieldset>
}

function BlockFields({ block, update }: { block: Block; update: (value: Block) => void }) {
  switch (block.type) {
    case 'heading':
    case 'text':
    case 'quote':
      return <label>{blockNames[block.type]}<textarea rows={block.type === 'heading' ? 2 : 4} value={block.text} maxLength={block.type === 'heading' ? 120 : 1800} onChange={(e) => update({ ...block, text: e.target.value })} /></label>
    case 'image': return <>
      <label>Адрес файла<input value={block.src} maxLength={600} onChange={(e) => update({ ...block, src: e.target.value })} placeholder="/images/… или https://…" /></label>
      <label>Описание изображения<input value={block.alt} maxLength={240} onChange={(e) => update({ ...block, alt: e.target.value })} /></label>
    </>
    case 'question': return <>
      <label>Вопрос<textarea rows={2} value={block.prompt} maxLength={400} onChange={(e) => update({ ...block, prompt: e.target.value })} /></label>
      {block.options.map((option, index) => <div className="ops-option" key={index}>
        <label>Вариант {index + 1}<input value={option} maxLength={240}
          onChange={(e) => update({ ...block, options: block.options.map((entry, pos) => pos === index ? e.target.value : entry) })} /></label>
        <button type="button" disabled={block.options.length <= 2} onClick={() => update({
          ...block, options: block.options.filter((_, pos) => pos !== index),
          correct: block.correct === index ? 0 : block.correct - Number(block.correct > index),
        })}>Убрать</button>
      </div>)}
      <button type="button" className="ops-small-button" disabled={block.options.length >= 5} onClick={() => update({ ...block, options: [...block.options, ''] })}>Добавить вариант</button>
      <label>Верный ответ<select value={block.correct} onChange={(e) => update({ ...block, correct: Number(e.target.value) })}>
        {block.options.map((option, index) => <option value={index} key={index}>{option || `Вариант ${index + 1}`}</option>)}
      </select></label>
      <label>Объяснение<textarea rows={3} value={block.explanation} maxLength={900} onChange={(e) => update({ ...block, explanation: e.target.value })} /></label>
    </>
  }
}

export default function EditorFields({ payload, update, lockKind, readonly }: {
  payload: Payload; update: (payload: Payload) => void; lockKind: boolean; readonly: boolean
}) {
  const { blocks } = payload
  const replace = (next: Block[]) => update({ ...payload, blocks: next })
  function move(index: number, delta: number) {
    const next = [...blocks]
    const moved = next[index]
    next[index] = next[index + delta]
    next[index + delta] = moved
    replace(next)
  }
  return <fieldset className="ops-fields" disabled={readonly}>
    <legend>Материал</legend>
    <label>Тип<select value={payload.kind} disabled={lockKind} onChange={(e) => update({
      ...payload, kind: e.target.value as Kind, event: e.target.value === 'event' ? { confirmed: false, access: 'public' } : undefined,
    })}>{Object.entries(kinds).map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>
    <label>Заголовок<input value={payload.title} maxLength={120} required onChange={(e) => update({ ...payload, title: e.target.value })} /></label>
    <label>Вводный текст<textarea rows={3} value={payload.summary} maxLength={500} onChange={(e) => update({ ...payload, summary: e.target.value })} /></label>
    <label>Идентификатор понятия<input value={payload.conceptId} maxLength={64} onChange={(e) => update({ ...payload, conceptId: e.target.value })} /></label>
    <label>Источники (по одному HTTPS-адресу в строке)<textarea rows={3} value={payload.sourceLinks.join('\n')} onChange={(e) => update({ ...payload, sourceLinks: e.target.value.split('\n') })} /></label>
    {payload.kind === 'season' && <label className="ops-check"><input type="checkbox" checked={Boolean(payload.revealed)}
      onChange={(e) => update({ ...payload, revealed: e.target.checked })} />Раскрыть содержание сезона после публикации</label>}
    {payload.kind === 'event' && <EventFields value={payload.event ?? { confirmed: false, access: 'public' }} update={(event) => update({ ...payload, event })} />}
    {blocks.map((block, index) => <fieldset className="ops-fields ops-block" key={index}>
      <legend>{index + 1} / {blockNames[block.type]}</legend>
      <BlockFields block={block} update={(next) => replace(blocks.map((item, pos) => pos === index ? next : item))} />
      <div className="ops-block-controls">
        <button type="button" disabled={index === 0} onClick={() => move(index, -1)} aria-label={`Поднять блок ${index + 1}`}>↑</button>
        <button type="button" disabled={index === blocks.length - 1} onClick={() => move(index, 1)} aria-label={`Опустить блок ${index + 1}`}>↓</button>
        <button type="button" onClick={() => replace(blocks.filter((_, pos) => pos !== index))} aria-label={`Удалить блок ${index + 1}`}>Удалить</button>
      </div>
    </fieldset>)}
    <div className="ops-block-controls" aria-label="Добавить блок">
      {Object.entries(blockNames).map(([type, label]) => <button key={type} type="button" disabled={blocks.length >= 24}
        onClick={() => replace([...blocks, emptyBlock(type as Block['type'])])}>+ {label}</button>)}
    </div>
  </fieldset>
}
