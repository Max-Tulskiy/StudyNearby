import { Compass, LayoutGrid, Map as MapIcon, Scale, User } from 'lucide-react'

export const navItems = [
  { to: '/match', label: 'Подбор', icon: Compass },
  { to: '/catalog', label: 'Каталог', icon: LayoutGrid },
  { to: '/map', label: 'Карта', icon: MapIcon },
  { to: '/compare', label: 'Сравнение', icon: Scale },
  { to: '/profile', label: 'Профиль', icon: User },
] as const
