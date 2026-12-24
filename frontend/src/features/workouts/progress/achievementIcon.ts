import type { ComponentType, SVGProps } from 'react';
import {
  AbsIcon,
  DumbbellIcon,
  FlameLineIcon,
  KettlebellIcon,
  PushUpIcon,
  RecordIcon,
  SquatIcon,
  TargetIcon,
  TrophyIcon,
} from '../../../components/icons';

const ACHIEVEMENT_ICONS: Record<string, ComponentType<SVGProps<SVGSVGElement>>> = {
  workouts: DumbbellIcon,
  week_streak: FlameLineIcon,
  push_ups: PushUpIcon,
  push_up_record: RecordIcon,
  squats: SquatIcon,
  core_reps: AbsIcon,
  volume_kg: KettlebellIcon,
  balanced_week: TargetIcon,
};

export function achievementIcon(key: string): ComponentType<SVGProps<SVGSVGElement>> {
  return ACHIEVEMENT_ICONS[key] ?? TrophyIcon;
}
