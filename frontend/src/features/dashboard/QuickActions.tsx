import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BulbIcon, CameraIcon, SearchIcon } from '../../components/icons';

const QUICK_ACTIONS = [
  { key: 'photo', to: '/add', icon: CameraIcon },
  { key: 'search', to: '/add?tab=search', icon: SearchIcon },
  { key: 'tips', to: '/recommendations', icon: BulbIcon },
];

export default function QuickActions() {
  const { t } = useTranslation('dashboard');

  return (
    <nav aria-label={t('quick.title')} className="grid grid-cols-3 gap-2.5">
      {QUICK_ACTIONS.map(({ key, to, icon: ActionIcon }) => (
        <Link
          key={key}
          to={to}
          className="rounded-[20px] bg-white p-3.5 shadow-card transition-transform duration-500 ease-spring active:scale-95 active:duration-100"
        >
          <ActionIcon className="h-7 w-7 text-primary-600" />
          <span className="mt-2.5 block font-semibold leading-tight text-surface-900">{t(`quick.${key}`)}</span>
          <span className="block text-[13px] text-surface-500">{t(`quick.${key}Hint`)}</span>
        </Link>
      ))}
    </nav>
  );
}
