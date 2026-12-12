import { lazy } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import PageTransition from './components/PageTransition'
import '@fontsource-variable/manrope'
import '@fontsource-variable/unbounded'
import './styles.css'
import './pages/editorial.css'
import Home from './pages/Home'

const loadJournal = () => import('./pages/Learn')
const loadArticle = () => import('./pages/Article')
const loadTests = () => import('./pages/LearningTests')
const loadProduct = () => import('./pages/Product')
const Learn = lazy(loadJournal)
const Article = lazy(loadArticle)
const LearningTests = lazy(loadTests)
const Product = lazy(loadProduct)

function preparePage(pathname: string) {
  const path = pathname.replace(/\/$/, '')
  if (path === '/learn') return loadJournal()
  if (path === '/learn/tests' || path === '/learn/scan') return loadTests()
  if (path.startsWith('/learn/')) return loadArticle()
  if (path.startsWith('/product/')) return loadProduct()
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter useTransitions={false}>
    <PageTransition preparePage={preparePage} renderHome={(active) => <Home active={active} />}>
      {({ location }) => (
        <Routes location={location}>
          <Route path="/learn" element={<Learn />} />
          <Route path="/learn/tests" element={<LearningTests key="tests" />} />
          <Route path="/learn/scan" element={<LearningTests key="scan" fromScan />} />
          <Route path="/learn/:slug" element={<Article />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </PageTransition>
  </BrowserRouter>,
)
