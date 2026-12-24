import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

export default function SettingsLink() {
  const { t } = useTranslation('common');

  return (
    <Link
      to="/profile"
      aria-label={t('nav.settings')}
      className="w-11 h-11 shrink-0 flex items-center justify-center rounded-full bg-white shadow-card text-surface-700 transition-transform duration-500 ease-spring active:scale-90"
    >
      <svg
        className="w-[22px] h-[22px]"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M3.5 7.500H10M17 7.500h3.500M3.5 16.500H7M14 16.500h6.5" />
        <circle cx="13.5" cy="7.5" r="3" fill="currentColor" fillOpacity={0.16} />
        <circle cx="10.5" cy="16.5" r="3" fill="currentColor" fillOpacity={0.16} />
      </svg>
    </Link>
  );
}
