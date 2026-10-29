import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { navItems } from './navItems'

export function AppShell() {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion()

  return (
    <div className="min-h-dvh bg-bg text-text md:flex">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-30 focus:min-h-11 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-3 focus:text-primary-contrast"
      >
        Перейти к содержимому
      </a>

      <nav
        aria-label="Основная навигация"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:sticky md:top-0 md:h-dvh md:w-64 md:shrink-0 md:border-r md:border-t-0 md:pb-0"
      >
        <p className="hidden px-6 py-6 text-lg font-bold md:block">Поступай рядом</p>
        <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-1 md:px-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className="flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-xs font-medium text-muted aria-[current=page]:text-primary md:min-h-12 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-base md:aria-[current=page]:bg-surface-2"
              >
                <Icon aria-hidden="true" size={22} />
                <span>{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 outline-none md:px-8 md:pb-10"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={pathname}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.15 }}
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}
