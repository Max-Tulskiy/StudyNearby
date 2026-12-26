import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { cities, regions } from './fixtures/catalog'
import { regionMap, rememberCity } from '../data/api'
import { compareStore } from '../state/compare'
import { emptyProfile, profileStore, type Profile } from '../state/profile'
import { ToastProvider } from '../ui/Toast'

export function renderApp(path = '/', profile?: Partial<Profile>, referenceReady = true) {
  profileStore.set({ ...emptyProfile, ...profile })
  compareStore.set([])
  regions.forEach((r) => regionMap.set(r.code, r))
  cities.forEach(rememberCity)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  if (referenceReady) client.setQueryData(['reference', profile?.cityId], true)
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[path]}>
        <ToastProvider>
          <App />
        </ToastProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

export const answered: Partial<Profile> = {
  cityId: '1',
  cityConfirmed: true,
  status: 'g11',
  level: 'university',
  exams: [
    { subject: 'rus', kind: 'planned', score: 82 },
    { subject: 'math', kind: 'planned', score: 74 },
    { subject: 'inf', kind: 'taken', score: 78 },
  ],
  spheres: ['it', 'eng'],
  relocate: 'near',
  answered: true,
}
