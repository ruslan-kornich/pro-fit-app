import type { ComponentType, SVGProps } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import * as m from 'motion/react-m';
import { cn } from '../utils/cn';
import { ChartIcon, DumbbellIcon, HomeIcon, JournalIcon, PlusIcon } from './icons';
import { SLIDE_SPRING } from './motion/springs';

interface NavItem {
  path: string;
  labelKey: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
}

const ADD_PATH = '/add';

const NAV_ITEMS: NavItem[] = [
  { path: '/', labelKey: 'nav.home', icon: HomeIcon },
  { path: '/history', labelKey: 'nav.history', icon: JournalIcon },
  { path: ADD_PATH, labelKey: 'nav.add', icon: PlusIcon },
  { path: '/statistics', labelKey: 'nav.statistics', icon: ChartIcon },
  { path: '/workouts', labelKey: 'nav.workouts', icon: DumbbellIcon },
];

export default function BottomNavigation() {
  const { t } = useTranslation('common');
  const { pathname } = useLocation();
  const activeIndex = NAV_ITEMS.findIndex((item) => (item.path === '/' ? pathname === '/' : pathname.startsWith(item.path)));
  const isPillVisible = activeIndex >= 0 && NAV_ITEMS[activeIndex].path !== ADD_PATH;

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 z-40 px-3"
      style={{ bottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="pointer-events-auto mx-auto max-w-md rounded-[28px] bg-white p-1.5 shadow-nav">
        <div className="relative flex h-14">
          <m.span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 w-1/5 rounded-[22px] bg-primary-50"
            initial={false}
            animate={{ x: `${Math.max(activeIndex, 0) * 100}%`, opacity: isPillVisible ? 1 : 0 }}
            transition={SLIDE_SPRING}
          />
          {NAV_ITEMS.map(({ path, labelKey, icon: NavIcon }, index) => {
            const isActive = index === activeIndex;
            if (path === ADD_PATH) {
              return (
                <Link key={path} to={path} aria-label={t(labelKey)} className="relative flex flex-1 items-center justify-center rounded-full">
                  <m.span
                    className="flex h-[52px] w-[52px] items-center justify-center rounded-full bg-gradient-primary text-white shadow-button"
                    whileTap={{ scale: 0.88 }}
                    animate={{ rotate: isActive ? 90 : 0 }}
                    transition={SLIDE_SPRING}
                  >
                    <NavIcon className="h-6 w-6" />
                  </m.span>
                </Link>
              );
            }
            return (
              <Link
                key={path}
                to={path}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[22px] transition-colors duration-200',
                  isActive ? 'text-primary-600' : 'text-surface-400'
                )}
              >
                <m.span animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.08 : 1 }} transition={SLIDE_SPRING}>
                  <NavIcon className="h-6 w-6" />
                </m.span>
                <span className="max-w-full truncate text-[10.5px] font-semibold leading-none tracking-[-0.02em]">{t(labelKey)}</span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
