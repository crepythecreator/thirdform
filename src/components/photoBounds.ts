/** Bounds of the visible bitmap in a centered, object-fit: contain image. */
export function photoBounds(image: HTMLImageElement, allowEstimate = false) {
  const box = image.getBoundingClientRect()
  const sourceWidth = image.naturalWidth || (allowEstimate ? Number(image.getAttribute('width')) : 0)
  const sourceHeight = image.naturalHeight || (allowEstimate ? Number(image.getAttribute('height')) : 0)
  if (!sourceWidth || !sourceHeight || !box.width || !box.height) return
  const factor = Math.min(box.width / sourceWidth, box.height / sourceHeight)
  const width = sourceWidth * factor
  const height = sourceHeight * factor
  return new DOMRect(box.left + (box.width - width) / 2, box.top + (box.height - height) / 2, width, height)
}
