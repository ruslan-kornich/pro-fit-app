import type { ComponentType, SVGProps } from 'react';
import { AbsIcon, DumbbellIcon, FullBodyIcon, SquatIcon } from '../../components/icons';

export interface HomeProgram {
  key: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  /** Built-in exercise names from the backend catalog. */
  exercises: string[];
}

export const HOME_PROGRAMS: HomeProgram[] = [
  {
    key: 'fullBody',
    icon: FullBodyIcon,
    exercises: ['goblet_squat', 'push_up', 'bent_over_dumbbell_row', 'standing_dumbbell_press', 'crunches'],
  },
  {
    key: 'upperBody',
    icon: DumbbellIcon,
    exercises: [
      'dumbbell_floor_press',
      'bent_over_dumbbell_row',
      'lateral_raise',
      'dumbbell_curl',
      'hammer_curl',
      'dumbbell_triceps_extension',
    ],
  },
  {
    key: 'legs',
    icon: SquatIcon,
    exercises: ['bodyweight_squat', 'lunges', 'dumbbell_romanian_deadlift', 'glute_bridge', 'calf_raise'],
  },
  {
    key: 'core',
    icon: AbsIcon,
    exercises: ['crunches', 'lying_leg_raise', 'glute_bridge', 'push_up'],
  },
];
