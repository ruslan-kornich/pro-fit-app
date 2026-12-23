import type { Muscle, Vector3Tuple } from './restSkeleton';

// World space: metres, Y up, the figure faces +Z when standing.
// Limb targets describe the left side (+X); the right side mirrors them.
export interface Pose {
  pelvis: Vector3Tuple;
  /** Forward lean of the pelvis in degrees; -90 is lying on the back. */
  pelvisPitch: number;
  /** Extra forward bend of the chest relative to the pelvis; negative arches the back. */
  spineFlexion: number;
  neckFlexion: number;
  /** How far the shoulders rise towards the ears. */
  shoulderLift: number;
  /** Centre of the closed fist. */
  grip: Vector3Tuple;
  handDirection: Vector3Tuple;
  elbowDirection: Vector3Tuple;
  ankle: Vector3Tuple;
  kneeDirection: Vector3Tuple;
  /** Degrees the toes point down. */
  footPitch: number;
  /** Degrees the toes turn outwards. */
  footTurnout: number;
}

export interface ExerciseAnimationDefinition {
  start: Pose;
  end: Pose;
  /** Seconds: start to end, hold at end, end to start, hold at start. */
  timing: [number, number, number, number];
  /** `chest` targets use rest-pose coordinates and follow the torso. */
  gripSpace: 'world' | 'chest';
  ankleSpace: 'world' | 'pelvis';
  /** Shifts the pelvis so that the grip stays on this vertical plane. */
  gripPlaneZ?: number;
  hasBarbell: boolean;
  scenery: 'none' | 'bench' | 'pullUpBar';
  primaryMuscles: Muscle[];
  secondaryMuscles: Muscle[];
  camera: { target: Vector3Tuple; distance: number; yaw: number; pitch: number };
}

const squatStance = {
  neckFlexion: 0,
  shoulderLift: 0.01,
  grip: [0.37, 1.475, -0.112],
  handDirection: [0.15, 1, -0.25],
  elbowDirection: [0.25, -1, -0.35],
  ankle: [0.17, 0.085, 0],
  kneeDirection: [0.38, 0, 1],
  footPitch: 0,
  footTurnout: 20,
} satisfies Partial<Pose>;

const benchSetup = {
  pelvis: [0, 0.56, 0.02],
  pelvisPitch: -90,
  spineFlexion: -5,
  neckFlexion: 5,
  shoulderLift: 0,
  handDirection: [0, 1, 0],
  ankle: [0.27, 0.085, 0.4],
  kneeDirection: [0.25, 1, 0.5],
  footPitch: 0,
  footTurnout: 18,
} satisfies Partial<Pose>;

const pullUpHang = {
  grip: [0.34, 2.32, 0],
  handDirection: [0, 1, 0],
  ankle: [0.06, 0.2, -0.3],
  kneeDirection: [0.05, 0, 1],
  footPitch: 55,
  footTurnout: 0,
} satisfies Partial<Pose>;

export const EXERCISE_ANIMATIONS: Record<string, ExerciseAnimationDefinition> = {
  bench_press: {
    start: { ...benchSetup, grip: [0.38, 1.13, -0.46], elbowDirection: [0.6, -0.4, 0.5] },
    end: { ...benchSetup, grip: [0.38, 0.725, -0.33], elbowDirection: [0.5, -1, 0.15] },
    timing: [1.5, 0.25, 1.1, 0.35],
    gripSpace: 'world',
    ankleSpace: 'world',
    hasBarbell: true,
    scenery: 'bench',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'shoulders'],
    camera: { target: [0, 0.66, -0.15], distance: 4.3, yaw: 48, pitch: 20 },
  },
  squat: {
    start: { ...squatStance, pelvis: [0, 0.915, 0], pelvisPitch: 4, spineFlexion: 0 },
    end: { ...squatStance, pelvis: [0, 0.47, 0], pelvisPitch: 40, spineFlexion: -4, neckFlexion: -22 },
    timing: [1.6, 0.2, 1.2, 0.45],
    gripSpace: 'chest',
    ankleSpace: 'world',
    gripPlaneZ: 0.035,
    hasBarbell: true,
    scenery: 'none',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'lowerBack'],
    camera: { target: [0, 0.86, 0], distance: 4.7, yaw: 48, pitch: 8 },
  },
  pull_up: {
    start: {
      ...pullUpHang,
      pelvis: [0, 1.2, -0.02],
      pelvisPitch: 0,
      spineFlexion: 0,
      neckFlexion: -8,
      shoulderLift: 0.045,
      elbowDirection: [1, 0, 0.35],
    },
    end: {
      ...pullUpHang,
      pelvis: [0, 1.62, -0.14],
      pelvisPitch: -4,
      spineFlexion: -14,
      neckFlexion: -4,
      shoulderLift: -0.015,
      elbowDirection: [0.75, -1, 0.1],
    },
    timing: [1.2, 0.3, 1.6, 0.4],
    gripSpace: 'world',
    ankleSpace: 'pelvis',
    hasBarbell: false,
    scenery: 'pullUpBar',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'upperBack', 'forearms'],
    camera: { target: [0, 1.42, 0], distance: 5.4, yaw: 145, pitch: 3 },
  },
};
