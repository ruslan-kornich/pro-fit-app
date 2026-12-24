import { useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import * as m from 'motion/react-m';
import { AvocadoObject, ChevronIcon, FishObject, PlateIcon, WheatObject } from '../../components/icons';
import Odometer from '../../components/motion/Odometer';
import { SETTLE_SPRING } from '../../components/motion/springs';
import ProgressBar from '../../components/ProgressBar';
import type { FoodEntry } from '../../types/food';
import { formatTime } from '../../utils/formatters';
import { dateLocale } from '../workouts/formatters';

type MacroKey = 'protein' | 'fat' | 'carbs';

interface MacroPocketProps {
  protein: number;
  fat: number;
  carbs: number;
  lastEntry: FoodEntry | null;
}

interface MacroCardDefinition {
  key: MacroKey;
  goal: number;
  icon: ComponentType<{ className?: string }>;
  className: string;
}

const MACRO_CARDS: MacroCardDefinition[] = [
  { key: 'protein', goal: 150, icon: FishObject, className: 'from-indigo-500 to-indigo-600' },
  { key: 'fat', goal: 65, icon: AvocadoObject, className: 'from-amber-600 to-amber-700' },
  { key: 'carbs', goal: 250, icon: WheatObject, className: 'from-primary-500 to-primary-600' },
];

const PEEK_HEIGHT = 50;
const OPENED_EXTRA_HEIGHT = 46;
const CARD_HEIGHT = 130;
const FRONT_HEIGHT = 112;
const FRONT_OVERLAP = 6;

export default function MacroPocket({ protein, fat, carbs, lastEntry }: MacroPocketProps) {
  const { t, i18n } = useTranslation('dashboard');
  const { t: tCommon } = useTranslation('common');
  const [openedKey, setOpenedKey] = useState<MacroKey | null>(null);
  const values: Record<MacroKey, number> = { protein, fat, carbs };

  const openedIndex = MACRO_CARDS.findIndex((card) => card.key === openedKey);
  const shiftAfterCard = (index: number) => (openedIndex >= 0 && index > openedIndex ? OPENED_EXTRA_HEIGHT : 0);
  const frontTop = MACRO_CARDS.length * PEEK_HEIGHT - FRONT_OVERLAP + shiftAfterCard(MACRO_CARDS.length);
  const photoUrl = lastEntry?.photo_url?.replace(/^\/?/, '/');

  return (
    <section className="rounded-[26px] bg-white p-3 shadow-card">
      <header className="flex items-baseline justify-between px-2 pb-3 pt-1">
        <h2 className="font-bold text-surface-900">{t('macros.title')}</h2>
        <span className="text-[13px] text-surface-500">{t('macros.tapHint')}</span>
      </header>

      <m.div
        className="relative overflow-hidden rounded-b-[18px]"
        initial={false}
        animate={{ height: frontTop + FRONT_HEIGHT }}
        transition={SETTLE_SPRING}
      >
        <div className="absolute inset-x-0 bottom-0 top-9 rounded-[18px] bg-primary-900" />

        {MACRO_CARDS.map(({ key, goal, icon: MacroIcon, className }, index) => {
          const value = Math.round(values[key]);
          const isOpened = key === openedKey;
          const left = Math.max(goal - value, 0);
          return (
            <m.button
              key={key}
              type="button"
              aria-expanded={isOpened}
              onClick={() => setOpenedKey(isOpened ? null : key)}
              className={`absolute inset-x-2.5 top-0 flex flex-col rounded-[14px] bg-gradient-to-b px-3.5 text-left text-white shadow-[0_-6px_14px_-8px_rgba(0,0,0,0.45)] focus-visible:-outline-offset-4 focus-visible:outline-white ${className}`}
              style={{ height: CARD_HEIGHT }}
              initial={{ y: frontTop }}
              animate={{ y: index * PEEK_HEIGHT + shiftAfterCard(index) }}
              whileTap={{ scale: 0.985 }}
              transition={{ ...SETTLE_SPRING, delay: openedKey === null ? index * 0.02 : 0 }}
            >
              <span className="flex w-full items-center gap-2.5" style={{ height: PEEK_HEIGHT - 2 }}>
                <MacroIcon className="h-7 w-7 shrink-0" />
                <span className="flex-1 font-semibold">{t(`macros.${key}`)}</span>
                <span className="flex items-baseline gap-1 font-bold">
                  <Odometer value={value} className="text-lg" />
                  <span className="text-[13px] font-medium text-white/85">
                    / {goal} {tCommon('units.grams')}
                  </span>
                </span>
              </span>
              <m.span
                className="block w-full"
                initial={false}
                animate={{ opacity: isOpened ? 1 : 0 }}
                transition={{ duration: 0.18 }}
                aria-hidden={!isOpened}
              >
                <ProgressBar value={isOpened ? value : 0} max={goal} trackClassName="bg-black/20" fillClassName="bg-white" />
                <span className="mt-1.5 block text-[13px] font-medium">
                  {left > 0 ? t('macros.left', { amount: left }) : t('macros.reached')}
                </span>
              </m.span>
            </m.button>
          );
        })}

        <m.div
          className="absolute inset-x-0 top-0"
          style={{ height: FRONT_HEIGHT }}
          initial={false}
          animate={{ y: frontTop }}
          transition={SETTLE_SPRING}
        >
          <svg
            viewBox="0 0 360 112"
            preserveAspectRatio="none"
            className="absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <pattern id="pocket-quilting" width="72" height="72" patternUnits="userSpaceOnUse">
                <path d="M0 72 72 0M0 0l72 72" stroke="#35539F" strokeWidth="1" strokeDasharray="4 4" fill="none" />
              </pattern>
              <linearGradient id="pocket-leather" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#27479B" />
                <stop offset="0.35" stopColor="#1E3A8A" />
                <stop offset="1" stopColor="#1A3176" />
              </linearGradient>
            </defs>
            <path d="M0 0C50 2 90 16 180 16S310 2 360 0V112H0z" fill="url(#pocket-leather)" />
            <path d="M0 0C50 2 90 16 180 16S310 2 360 0V112H0z" fill="url(#pocket-quilting)" />
            <path d="M0 7C50 9 90 23 180 23S310 9 360 7" stroke="#93C5FD" strokeWidth="1.2" strokeDasharray="5 4" fill="none" />
          </svg>

          <Link
            to={lastEntry ? '/history' : '/add'}
            className="absolute inset-x-2.5 bottom-2.5 flex items-center gap-3 rounded-[12px] bg-white/15 p-2 text-white transition-transform duration-500 ease-spring active:scale-[0.98]"
          >
            {photoUrl ? (
              <img src={photoUrl} alt="" className="h-12 w-12 rounded-[8px] object-cover" />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-[8px] bg-white/10 text-white/80">
                <PlateIcon />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{lastEntry?.name ?? t('pocket.empty')}</span>
              <span className="block truncate text-[13px] text-white/80">
                {lastEntry
                  ? `${lastEntry.calories} ${tCommon('units.kcal')}, ${formatTime(lastEntry.created_at, dateLocale(i18n.language))}`
                  : t('pocket.emptyHint')}
              </span>
            </span>
            <ChevronIcon className="mr-1 h-4 w-4 text-white/60" />
          </Link>
        </m.div>
      </m.div>
    </section>
  );
}
