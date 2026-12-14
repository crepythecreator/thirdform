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
const loadLab = () => import('./lab/LabPage')
const loadOwner = () => import('./owner/OwnerPage')
const loadDecode = () => import('./lab/world/Decode')
const loadSimulator = () => import('./lab/world/Simulator')
const loadCity = () => import('./lab/world/CityMap')
const loadReleases = () => import('./lab/world/Releases')
const loadArchive = () => import('./lab/world/Archive')
const loadEvents = () => import('./operations/Events')
const loadOwnerEvents = () => import('./operations/OwnerEvents')
const loadEditorial = () => import('./operations/Editorial')
const loadEditor = () => import('./operations/Editor')
const Events = lazy(loadEvents)
const OwnerEvents = lazy(loadOwnerEvents)
const Editorial = lazy(loadEditorial)
const Editor = lazy(loadEditor)
const Decode = lazy(loadDecode)
const Simulator = lazy(loadSimulator)
const CityMap = lazy(loadCity)
const Releases = lazy(loadReleases)
const Archive = lazy(loadArchive)
const loadTests = () => import('./pages/LearningTests')
const loadProduct = () => import('./pages/Product')
const LabPage = lazy(loadLab)
const OwnerPage = lazy(loadOwner)
const Learn = lazy(loadJournal)
const Article = lazy(loadArticle)
const LearningTests = lazy(loadTests)
const Product = lazy(loadProduct)

function preparePage(pathname: string) {
  const path = pathname.replace(/\/$/, '')
  if (path === '/learn') return loadJournal()
  if (path === '/learn/tests' || path === '/learn/scan') return loadTests()
  if (path === '/form-id/owner') return loadOwner()
  if (path === '/form-id' || path === '/learn/route' || path.startsWith('/learn/modules/') || path.startsWith('/learn/challenges/')) return loadLab()
  if (path === '/learn/decode' || path.startsWith('/learn/decode/')) return loadDecode()
  if (path === '/learn/simulator' || path.startsWith('/learn/simulator/')) return loadSimulator()
  if (path === '/learn/city') return loadCity()
  if (path === '/learn/releases') return loadReleases()
  if (path === '/learn/archive') return loadArchive()
  if (path === '/learn/events') return loadEvents()
  if (path === '/form-id/events') return loadOwnerEvents()
  if (path === '/editor') return loadEditor()
  if (path === '/learn/editorial' || path.startsWith('/learn/editorial/')) return loadEditorial()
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
          <Route path="/learn/modules/:id" element={<LabPage mode="module" />} />
          <Route path="/learn/challenges/:id" element={<LabPage mode="challenge" />} />
          <Route path="/learn/route" element={<LabPage mode="route" />} />
          <Route path="/form-id" element={<LabPage mode="passport" />} />
          <Route path="/form-id/owner" element={<OwnerPage />} />
          <Route path="/learn/decode/:id?" element={<Decode />} />
          <Route path="/learn/simulator/:id?" element={<Simulator />} />
          <Route path="/learn/city" element={<CityMap />} />
          <Route path="/learn/releases" element={<Releases />} />
          <Route path="/learn/archive" element={<Archive />} />
          <Route path="/learn/events" element={<Events />} />
          <Route path="/learn/editorial/:slug?" element={<Editorial />} />
          <Route path="/form-id/events" element={<OwnerEvents />} />
          <Route path="/editor" element={<Editor />} />
          <Route path="/learn/:slug" element={<Article />} />
          <Route path="/product/:slug" element={<Product />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      )}
    </PageTransition>
  </BrowserRouter>,
)
