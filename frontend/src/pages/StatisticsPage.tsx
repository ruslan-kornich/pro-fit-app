import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useStatistics } from '../hooks/useStatistics';
import { useWeightHistory } from '../hooks/useWeightHistory';
import { LineChart } from '../components/charts/LineChart';
import SegmentedControl from '../components/SegmentedControl';
import CapsuleBars from '../components/motion/CapsuleBars';
import Odometer from '../components/motion/Odometer';
import { AvocadoObject, CalendarIcon, FishObject, PlusIcon, ScaleIcon, WheatObject } from '../components/icons';
import WeightEntryModal from '../features/statistics/WeightEntryModal';
import DateRangePickerModal from '../features/statistics/DateRangePickerModal';
import Card from '../components/Card';
import Loading from '../components/Loading';
import { useDurationLabel } from '../features/workouts/useDurationLabel';
import SettingsLink from '../components/SettingsLink';
import { fromDateKey, toDateKey } from '../utils/dates';

const MAX_NAMED_BARS = 7;

const MACRO_TILES = [
  { key: 'protein', icon: FishObject, className: 'bg-protein' },
  { key: 'fat', icon: AvocadoObject, className: 'bg-fat' },
  { key: 'carbs', icon: WheatObject, className: 'bg-carbs' },
] as const;

export default function StatisticsPage() {
  const { t, i18n } = useTranslation('statistics');
  const { t: tCommon } = useTranslation('common');
  const durationLabel = useDurationLabel();
  const [weightModalOpen, setWeightModalOpen] = useState(false);
  const [dateRangeModalOpen, setDateRangeModalOpen] = useState(false);

  const {
    statistics,
    loading,
    error,
    period,
    customRange,
    setPeriod,
    setCustomRange,
    refetch,
  } = useStatistics();
  const { history: weightHistory, addEntry, refetch: refetchWeight } = useWeightHistory();

  const formatDateLabel = (dateStr: string) => {
    const date = fromDateKey(dateStr);
    const locale = i18n.language === 'uk' ? 'uk-UA' : 'en-US';
    if (period === 'week') {
      return date.toLocaleDateString(locale, { weekday: 'short' });
    }
    return date.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
  };

  const handleCustomRange = (startDate: Date, endDate: Date) => {
    setCustomRange(startDate, endDate);
  };

  const handleAddWeight = async (data: { weight: number; recorded_date: string; note?: string | null }) => {
    await addEntry(data);
    await refetch();
    await refetchWeight();
  };

  const formatCustomRangeLabel = () => {
    if (!customRange) return '';
    const locale = i18n.language === 'uk' ? 'uk-UA' : 'en-US';
    const start = customRange.startDate.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    const end = customRange.endDate.toLocaleDateString(locale, { day: 'numeric', month: 'short' });
    return `${start} - ${end}`;
  };

  if (loading && !statistics) {
    return (
      <div className="p-4 flex justify-center items-center h-full">
        <Loading size="lg" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 text-center">
        <p className="text-red-500 mb-4 font-medium">{error}</p>
        <button
          onClick={refetch}
          className="text-primary-600 font-semibold"
        >
          {tCommon('buttons.retry')}
        </button>
      </div>
    );
  }

  const calorieGoal = statistics?.daily_stats.find((day) => day.goal)?.goal ?? null;
  const isDenseRange = (statistics?.daily_stats.length ?? 0) > MAX_NAMED_BARS;
  const calorieBars = (statistics?.daily_stats ?? []).map((day) => ({
    label: isDenseRange ? String(fromDateKey(day.date).getDate()) : formatDateLabel(day.date),
    value: day.calories,
    isCurrent: day.date.slice(0, 10) === toDateKey(new Date()),
    isOver: Boolean(day.goal && day.calories > day.goal),
  }));

  const weightData = statistics?.weight_data.map((d) => ({
    label: formatDateLabel(d.date),
    value: d.weight,
  })) || [];

  return (
    <div className="p-4 space-y-4 animate-fade-in">
      <header className="flex justify-between items-center pt-1">
        <div>
          <h1 className="text-2xl font-bold text-surface-900 tracking-tight">{t('title')}</h1>
          <p className="text-surface-400 text-sm font-medium">{t('subtitle')}</p>
        </div>
        <SettingsLink />
      </header>

      <SegmentedControl
        ariaLabel={t('subtitle')}
        value={period}
        onChange={(nextPeriod) =>
          nextPeriod === 'custom' ? setDateRangeModalOpen(true) : setPeriod(nextPeriod)
        }
        segments={[
          { value: 'week', label: t('periods.week') },
          { value: 'month', label: t('periods.month') },
          {
            value: 'custom',
            label: period === 'custom' ? formatCustomRangeLabel() : t('periods.custom'),
            icon: period === 'custom' ? undefined : <CalendarIcon className="h-4 w-4" />,
          },
        ]}
      />

      <Card className="p-5">
        <h2 className="text-sm font-medium text-surface-500">{t('summary.avgCalories')}</h2>
        <p className="mt-1.5 flex items-baseline gap-2">
          <Odometer
            value={statistics?.averages.calories ?? 0}
            className="text-[44px] font-bold tracking-[-0.03em] text-surface-900"
          />
          <span className="text-lg font-medium text-surface-500">{tCommon('units.kcal')}</span>
        </p>
        <p className="mt-2 text-[13px] text-surface-500">
          {t('summary.daysTracked', { count: statistics?.days_with_entries || 0 })}, {t('summary.totalEntries').toLowerCase()}: {statistics?.total_entries || 0}
        </p>
        <CapsuleBars bars={calorieBars} unit={tCommon('units.kcal')} goal={calorieGoal} height={130} />
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 font-bold text-surface-900">{t('macros.title')}</h2>
        <div className="grid grid-cols-3 gap-2">
          {MACRO_TILES.map(({ key, icon: MacroIcon, className }) => (
            <div key={key} className={`rounded-[18px] p-3 text-white ${className}`}>
              <MacroIcon className="h-8 w-8" />
              <p className="mt-3 flex items-baseline gap-1 text-2xl font-bold">
                <Odometer value={statistics?.averages[key] ?? 0} />
                <span className="text-sm font-medium">{tCommon('units.grams')}</span>
              </p>
              <p className="mt-0.5 text-[13px]">{t(`macros.${key}`)}</p>
            </div>
          ))}
        </div>
      </Card>

      {statistics && (
        <Card>
          <p className="font-bold text-surface-900 mb-3">{t('workouts.title')}</p>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <p className="whitespace-nowrap text-lg font-bold text-surface-900">{statistics.workouts.workouts_count}</p>
              <p className="text-xs text-surface-400">{t('workouts.count')}</p>
            </div>
            <div>
              <p className="whitespace-nowrap text-lg font-bold text-surface-900">
                {durationLabel(statistics.workouts.total_duration_seconds)}
              </p>
              <p className="text-xs text-surface-400">{t('workouts.time')}</p>
            </div>
            <div>
              <p className="whitespace-nowrap text-lg font-bold text-surface-900">{statistics.workouts.total_calories_burned}</p>
              <p className="text-xs text-surface-400">{t('workouts.calories')}</p>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ScaleIcon className="h-6 w-6 text-primary-600" />
            <h2 className="font-bold text-surface-900">{t('charts.weight')}</h2>
          </div>
          <button
            onClick={() => setWeightModalOpen(true)}
            className="flex items-center gap-1.5 text-primary-600 text-sm font-semibold hover:text-primary-700 transition-colors"
          >
            <PlusIcon className="h-4 w-4" />
            {t('weight.addButton')}
          </button>
        </div>
        <LineChart
          data={weightData}
          height={200}
          color="#3B82F6"
          unit={` ${tCommon('units.kg')}`}
          emptyMessage={t('charts.noWeightData')}
        />
        {weightHistory && weightHistory.weight_change !== null && (
          <div className="mt-3 pt-3 border-t border-surface-100 flex items-center justify-between text-sm">
            <span className="text-surface-500 font-medium">{t('weight.change')}</span>
            <span className={`font-bold ${
              weightHistory.weight_change > 0
                ? 'text-surface-900'
                : weightHistory.weight_change < 0
                  ? 'text-surface-900'
                  : 'text-surface-500'
            }`}>
              {weightHistory.weight_change > 0 ? '+' : ''}
              {weightHistory.weight_change.toFixed(1)} {tCommon('units.kg')}
            </span>
          </div>
        )}
      </Card>

      <WeightEntryModal
        isOpen={weightModalOpen}
        onClose={() => setWeightModalOpen(false)}
        onSubmit={handleAddWeight}
      />

      <DateRangePickerModal
        isOpen={dateRangeModalOpen}
        onClose={() => setDateRangeModalOpen(false)}
        onApply={handleCustomRange}
        initialStartDate={customRange?.startDate}
        initialEndDate={customRange?.endDate}
      />
    </div>
  );
}
