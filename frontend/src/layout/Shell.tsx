import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { useCompare } from '../state/compare'
import { Logo } from '../ui/Logo'
import { Icon } from '../ui/Icon'
import { ICompass, IGrid, IMap, IScale, IUser } from '../ui/icons'

/** Five tabs. "Каталог" became "Поиск" and "Профиль" became "Ещё" (the app has no accounts). */
const tabs = [
  { to: '/', label: 'Подбор', icon: ICompass, end: true },
  { to: '/search', label: 'Поиск', icon: IGrid },
  { to: '/map', label: 'Карта', icon: IMap },
  { to: '/compare', label: 'Сравнение', icon: IScale },
  { to: '/more', label: 'Ещё', icon: IUser },
] as const

/** Detail screens hide the bottom bar on phones (the page has its own action bar). */
const detailPath = /^\/(program|institution|articles|privacy)(\/|$)/

export function Shell() {
  const { pathname } = useLocation()
  const compareCount = useCompare().length
  return (
    <div className={`shell ${detailPath.test(pathname) ? 'detail' : ''}`}>
      <a href="#content" className="skip">Перейти к содержимому</a>
      <nav className="nav" aria-label="Основная навигация">
        <Link to="/" className="brand" style={{ textDecoration: 'none', color: 'var(--tx)' }} aria-label="Поступай рядом — на главную">
          <Logo />
          <span>Поступай рядом</span>
        </Link>
        {tabs.map(({ to, label, icon, ...rest }) => (
          <NavLink key={to} to={to} end={'end' in rest}>
            <span className="pill" style={{ position: 'relative' }}>
              <Icon as={icon} />
              {to === '/compare' && compareCount > 0 ? (
                <span className="cnt" style={{ position: 'absolute', top: -2, right: 2 }} aria-label={`В сравнении: ${compareCount}`}>{compareCount}</span>
              ) : null}
            </span>
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="main" id="content" tabIndex={-1} style={{ outline: 'none' }}>
        <Outlet />
      </div>
    </div>
  )
}

/** Screens without navigation: city, questionnaire, test. */
export function Flow() {
  return (
    <div className="flow">
      <Outlet />
    </div>
  )
}
