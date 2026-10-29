import { Route, Routes } from 'react-router-dom'
import { AppShell } from './layout/AppShell'
import { Home } from './pages/Home'
import { Placeholder } from './pages/Placeholder'
import { Profile } from './pages/Profile'

export default function App() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route index element={<Home />} />
        <Route
          path="match"
          element={
            <Placeholder
              title="Подбор"
              description="Здесь появится подборка программ по твоим предметам и баллам."
            />
          }
        />
        <Route
          path="catalog"
          element={
            <Placeholder
              title="Каталог"
              description="Здесь появится список вузов и колледжей с поиском и фильтрами."
            />
          }
        />
        <Route
          path="map"
          element={
            <Placeholder title="Карта" description="Здесь появится карта учебных заведений." />
          }
        />
        <Route
          path="compare"
          element={
            <Placeholder
              title="Сравнение"
              description="Здесь можно будет сравнить несколько вариантов рядом."
            />
          }
        />
        <Route path="profile" element={<Profile />} />
      </Route>
    </Routes>
  )
}
