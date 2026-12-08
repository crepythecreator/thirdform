import { lazy, Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom'
import '@fontsource-variable/manrope'
import '@fontsource-variable/unbounded'
import './styles.css'
import './pages/editorial.css'
import Home from './pages/Home'

const Learn = lazy(() => import('./pages/Learn'))
const Article = lazy(() => import('./pages/Article'))
const LearningTests = lazy(() => import('./pages/LearningTests'))
const Product = lazy(() => import('./pages/Product'))

function RouteEffects() {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()

  useEffect(() => {
    if (pathname === '/') document.title = 'ТРЕТЬЯ ФОРМА — Вне материи'
    if (pathname === '/learn') document.title = 'Журнал о цифровом рубле — ТРЕТЬЯ ФОРМА'

    if (navigationType !== 'POP' && !hash) {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [pathname, hash, navigationType])

  return null
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <RouteEffects />
    <Suspense fallback={<div className="route-loading" role="status">Загрузка…</div>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/tests" element={<LearningTests key="tests" />} />
        <Route path="/learn/scan" element={<LearningTests key="scan" fromScan />} />
        <Route path="/learn/:slug" element={<Article />} />
        <Route path="/product/:slug" element={<Product />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  </BrowserRouter>,
)
