import { motion, reducedMotion } from '../motionTokens'

export function dismissDialog(dialog: HTMLDialogElement | null, after?: () => void) {
  if (!dialog?.open || dialog.hasAttribute('data-closing')) return
  const finish = () => {
    dialog.close()
    delete dialog.dataset.closing
    dialog.style.removeProperty('--exit-opacity')
    dialog.style.removeProperty('--exit-transform')
    dialog.style.removeProperty('--exit-backdrop')
    after?.()
  }
  if (reducedMotion()) {
    finish()
    return
  }

  const { opacity, transform } = getComputedStyle(dialog)
  dialog.style.setProperty('--exit-opacity', opacity)
  dialog.style.setProperty('--exit-transform', transform)
  dialog.style.setProperty('--exit-backdrop', getComputedStyle(dialog, '::backdrop').opacity)
  dialog.dataset.closing = ''
  // The dialog stays in the top layer and keeps focus until its exit finishes.
  window.setTimeout(() => {
    if (dialog.isConnected) finish()
  }, motion.dialog)
}
