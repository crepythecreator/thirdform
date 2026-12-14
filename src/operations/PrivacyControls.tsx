import { useEffect, useState } from 'react'
import { operationsRequest } from './api'
import type { Privacy } from './api'
import { readPrivacy, updatePrivacy } from './measure'
import './operations.css'

export default function PrivacyControls() {
  const [privacy, setPrivacy] = useState<Privacy>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void readPrivacy().then((value) => { if (active) setPrivacy(value) })
    return () => { active = false }
  }, [])
  if (!privacy) return null

  async function change(allowed: boolean) {
    setPending(true)
    setError('')
    try {
      const state = await operationsRequest<Privacy>('privacy', { allowed })
      setPrivacy(state)
      updatePrivacy(state)
    } catch (reason) { setError((reason as Error).message) }
    finally { setPending(false) }
  }
  return <section className="lab-section ops-privacy" data-tone="warm" aria-labelledby="privacy-title">
    <div className="wrap">
      <h2 id="privacy-title">Настройки приватности</h2>
      <p>Прогресс FORM LAB хранится в браузере. {privacy.enabled
        ? `Если разрешите измерения, мы сможем оценить завершение тем, учебные результаты и посещения. Срок хранения — до ${privacy.retention} дней. Согласие можно отозвать здесь, собранные для этого браузера события будут удалены.`
        : 'Измерения качества сейчас выключены.'}</p>
      {(privacy.enabled || privacy.allowed) && <>
        <p role="status">{privacy.allowed ? 'Измерения разрешены' : 'Измерения выключены'}</p>
        <button type="button" className="button lab-outline" disabled={pending} onClick={() => void change(!privacy.allowed)}>
          {privacy.allowed ? 'Отозвать согласие' : 'Разрешить измерения'}
        </button>
      </>}
      {error && <p role="alert">{error}</p>}
    </div>
  </section>
}
