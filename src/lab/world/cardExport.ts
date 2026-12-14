export type ArchiveCard = {
  id: string
  number: string
  kind: string
  title: string
  mark: string
  note: string
  color: string
  earned?: string
}

const moscowDate = new Intl.DateTimeFormat('ru-RU', { timeZone: 'Europe/Moscow' })
export const cardDate = (date: string) => moscowDate.format(new Date(date))

export async function makeCardPng(card: ArchiveCard): Promise<Blob> {
  const earned = card.earned
  if (!earned) throw new Error('Карточка ещё не получена')
  await Promise.allSettled([
    document.fonts.load('700 60px "Unbounded Variable"', card.title),
    document.fonts.load('700 34px "Manrope Variable"', 'ТРЕТЬЯ ФОРМА · Получена'),
  ])
  const canvas = document.createElement('canvas')
  canvas.width = 900
  canvas.height = 1200
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas недоступен')
  const foreground = card.color === '#f4f3ef' ? '#111111' : '#ffffff'
  context.fillStyle = card.color
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.strokeStyle = foreground
  context.lineWidth = 2
  context.strokeRect(48, 48, 804, 1104)
  context.globalAlpha = .25
  for (const x of [180, 315, 450, 585, 720]) {
    context.beginPath()
    context.moveTo(x, 183)
    context.lineTo(x, 825)
    context.stroke()
  }
  for (const y of [183, 345, 504, 663, 825, 1055]) {
    context.beginPath()
    context.moveTo(48, y)
    context.lineTo(852, y)
    context.stroke()
  }
  context.beginPath()
  context.ellipse(450, 504, 303, 231, -.34, 0, Math.PI * 2)
  context.stroke()
  context.globalAlpha = 1
  context.fillStyle = foreground
  context.font = '700 31px "Manrope Variable", sans-serif'
  context.fillText('ТРЕТЬЯ ФОРМА / FORM ARCHIVE', 77, 116)
  context.fillText(`${card.kind} / ${card.number}`, 77, 161)
  context.textAlign = 'center'
  context.font = '680 185px "Unbounded Variable", sans-serif'
  context.fillText(card.mark, 450, 568, 687)
  context.textAlign = 'left'
  context.font = '700 49px "Unbounded Variable", sans-serif'
  context.fillText(card.title.toUpperCase(), 77, 942, 746)
  context.font = '700 30px "Manrope Variable", sans-serif'
  context.fillText(`SEASON 001 / ${cardDate(earned)}`, 77, 1114)
  return new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error('PNG недоступен')), 'image/png'))
}
