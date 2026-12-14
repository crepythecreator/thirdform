import type { PreviewServer, ViteDevServer } from 'vite'

export function mountNestApi(server: ViteDevServer | PreviewServer): Promise<void>
