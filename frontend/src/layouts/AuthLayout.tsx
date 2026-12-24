import { Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import * as m from 'motion/react-m';
import { AvocadoObject, FishObject, WheatObject } from '../components/icons';

const INGREDIENTS = [
  { key: 'protein', icon: FishObject, tileClassName: 'bg-protein', restX: -64, restY: 8, rotate: -12 },
  { key: 'carbs', icon: WheatObject, tileClassName: 'bg-carbs', restX: 64, restY: 8, rotate: 12 },
  { key: 'fat', icon: AvocadoObject, tileClassName: 'bg-fat', restX: 0, restY: -6, rotate: 0 },
];

export default function AuthLayout() {
  const { t } = useTranslation('auth');

  return (
    <div className="h-full overflow-y-auto bg-gradient-to-br from-primary-600 via-primary-500 to-primary-400 pt-safe-top pb-safe-bottom">
      <div className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center p-4">
        <div className="mb-7 text-center">
          <div className="relative mx-auto mb-5 h-20 w-20" aria-hidden="true">
            {INGREDIENTS.map(({ key, icon: IngredientIcon, tileClassName, restX, restY, rotate }) => (
              <m.span
                key={key}
                className={`absolute inset-0 flex items-center justify-center rounded-[24px] shadow-float ring-2 ring-white/70 ${tileClassName}`}
                initial={{ x: 0, y: 0, rotate: 0, scale: 0.8 }}
                animate={{ x: restX, y: restY, rotate, scale: 1 }}
                transition={{ type: 'spring', stiffness: 210, damping: 17, delay: 0.15 }}
              >
                <IngredientIcon className="h-12 w-12" />
              </m.span>
            ))}
          </div>
          <h1 className="text-4xl font-extrabold tracking-[-0.03em] text-white">ProFit</h1>
          <p className="mt-1.5 text-white/90">{t('tagline')}</p>
        </div>
        <div className="rounded-[26px] bg-white p-6 shadow-card">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
