import { lazy, Suspense } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchCity, loadReference } from './data/api'
import { ErrorView } from './ui/States'
import { useEffect } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { Flow, Shell } from './layout/Shell'
import { Articles, ArticlePage } from './pages/Articles'
import { CityPage } from './pages/City'
import { Compare } from './pages/Compare'
import { Home } from './pages/Home'
import { InstitutionPage } from './pages/Institution'
import { More } from './pages/More'
import { OpenDays } from './pages/OpenDays'
import { Privacy } from './pages/Privacy'
import { ProgramPage } from './pages/Program'
import { Results } from './pages/Results'
import { Search } from './pages/Search'
import { TestPage } from './pages/Test'
import { Wizard } from './pages/Wizard'
import { useProfile } from './state/profile'
import { LoadingList } from './ui/States'

// The map loads Yandex Maps, so it loads only when opened.
const MapPage = lazy(() => import('./pages/MapPage'))

/** Подбор tab: the start screen until the questionnaire is answered, then the results. */
function Start() {
  const profile = useProfile()
  return profile.answered ? <Results /> : <Home />
}

/** Every navigation starts at the top, as on a new page. */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    // The path is the trigger, not a value read inside the effect.
    // oxlint-disable-next-line react/exhaustive-effect-dependencies
  }, [pathname])
  return null
}

export default function App() {
  const profile = useProfile()
  const startup = useQuery({ queryKey: ['reference', profile.cityId], queryFn: async () => { await loadReference(); if (profile.cityId) await fetchCity(profile.cityId); return true } })
  const startupView = startup.isPending ? <main className="page"><LoadingList /></main>
    : startup.isError ? <main className="page"><ErrorView onRetry={() => startup.refetch()} /></main>
    : null
  return (
    <>
    <ScrollToTop />
    <Routes>
      <Route element={<Shell />}>
        <Route path="more" element={<More />} />
        <Route element={startupView ?? <Outlet />}>
          <Route index element={<Start />} />
          <Route path="search" element={<Search />} />
          <Route path="map" element={<Suspense fallback={<main className="page"><LoadingList /></main>}><MapPage /></Suspense>} />
          <Route path="compare" element={<Compare />} />
          <Route path="program/:id" element={<ProgramPage />} />
          <Route path="institution/:id" element={<InstitutionPage />} />
          <Route path="articles" element={<Articles />} />
          <Route path="articles/:slug" element={<ArticlePage />} />
          <Route path="open-days" element={<OpenDays />} />
          <Route path="privacy" element={<Privacy />} />
        </Route>
      </Route>
      <Route element={startupView ?? <Flow />}>
        <Route path="city" element={<CityPage />} />
        <Route path="wizard" element={<Wizard />} />
        <Route path="test" element={<TestPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  )
}
