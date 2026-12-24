import { REST_JOINTS } from './restSkeleton';
import type { Muscle, Vector3Tuple } from './restSkeleton';

// World space: metres, Y up, the figure faces +Z when standing.
// Limb targets describe the left side (+X); the right side mirrors them.
export interface LegPose {
  ankle: Vector3Tuple;
  kneeDirection: Vector3Tuple;
  /** Degrees the toes point down. */
  footPitch: number;
}

export interface Pose extends LegPose {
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
  /** Runs along the held handle; points inwards when omitted. */
  thumbDirection?: Vector3Tuple;
  elbowDirection: Vector3Tuple;
  /** Overrides the mirrored right leg, still in left-side coordinates. */
  rightLeg?: LegPose;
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
  /** Joints the grip and the ankle swing around; without them they move in a straight line. */
  gripPivot?: Vector3Tuple;
  anklePivot?: Vector3Tuple;
  equipment: 'none' | 'barbell' | 'dumbbells' | 'singleDumbbell';
  scenery: 'none' | 'bench' | 'pullUpBar' | 'mat';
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

const standing = {
  pelvis: [0, 0.915, 0],
  pelvisPitch: 2,
  spineFlexion: 0,
  neckFlexion: 0,
  shoulderLift: 0,
  ankle: [0.13, 0.085, 0],
  kneeDirection: [0.15, 0, 1],
  footPitch: 0,
  footTurnout: 12,
} satisfies Partial<Pose>;

const hangingDumbbells = {
  grip: [0.27, 0.81, 0.02],
  handDirection: [0, -1, 0],
  thumbDirection: [0, 0, 1],
  elbowDirection: [0.2, 0, -1],
} satisfies Partial<Pose>;

const CURL_ELBOW: Vector3Tuple = [0.22, 1.12, -0.02];

const lyingOnMat = {
  pelvis: [0, 0.135, 0],
  pelvisPitch: -90,
  spineFlexion: 0,
  neckFlexion: 4,
  shoulderLift: 0,
  ankle: [0.13, 0.1, 0.42],
  kneeDirection: [0.05, 1, 0.3],
  footPitch: 0,
  footTurnout: 6,
} satisfies Partial<Pose>;

const armsOnMat = {
  grip: [0.32, 0.055, 0.02],
  handDirection: [0, 0, 1],
  elbowDirection: [1, 0.2, 0],
} satisfies Partial<Pose>;

const pushUpSupport = {
  spineFlexion: 0,
  neckFlexion: -8,
  shoulderLift: 0,
  grip: [0.27, 0.05, 0.45],
  handDirection: [0, -1, 0],
  elbowDirection: [0.7, 0.2, -1],
  ankle: [0.08, 0.2, -0.8],
  kneeDirection: [0, -1, 0.3],
  footPitch: 70,
  footTurnout: 0,
} satisfies Partial<Pose>;

const rowStance = {
  ...standing,
  pelvis: [0, 0.8, -0.2],
  pelvisPitch: 62,
  spineFlexion: 0,
  neckFlexion: -25,
  handDirection: [0, -1, 0],
  thumbDirection: [0, 0, 1],
} satisfies Partial<Pose>;

const lungeStance = {
  ...hangingDumbbells,
  pelvisPitch: 3,
  spineFlexion: 0,
  neckFlexion: 0,
  shoulderLift: 0,
  ankle: [0.1, 0.085, 0.33],
  kneeDirection: [0.05, 0, 1],
  footPitch: 0,
  footTurnout: 3,
} satisfies Partial<Pose>;

const gobletHold = {
  grip: [0.052, 1.27, 0.21],
  handDirection: [-0.25, 0.55, 1],
  thumbDirection: [0, 1, 0],
  elbowDirection: [0.45, -1, 0],
} satisfies Partial<Pose>;

export const EXERCISE_ANIMATIONS: Record<string, ExerciseAnimationDefinition> = {
  bench_press: {
    start: { ...benchSetup, grip: [0.38, 1.13, -0.46], elbowDirection: [0.6, -0.4, 0.5] },
    end: { ...benchSetup, grip: [0.38, 0.725, -0.33], elbowDirection: [0.5, -1, 0.15] },
    timing: [1.5, 0.25, 1.1, 0.35],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'barbell',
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
    equipment: 'barbell',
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
    equipment: 'none',
    scenery: 'pullUpBar',
    primaryMuscles: ['lats'],
    secondaryMuscles: ['biceps', 'upperBack', 'forearms'],
    camera: { target: [0, 1.42, 0], distance: 5.4, yaw: 145, pitch: 3 },
  },
  push_up: {
    start: { ...pushUpSupport, pelvis: [0, 0.474, -0.015], pelvisPitch: 68 },
    end: { ...pushUpSupport, pelvis: [0, 0.2, 0.03], pelvisPitch: 87, neckFlexion: -14 },
    timing: [1.3, 0.2, 1, 0.35],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'none',
    scenery: 'none',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'shoulders', 'abs'],
    camera: { target: [0, 0.36, -0.05], distance: 4.4, yaw: 62, pitch: 12 },
  },
  dumbbell_floor_press: {
    start: {
      ...lyingOnMat,
      grip: [0.22, 0.75, -0.48],
      handDirection: [0, 1, 0],
      elbowDirection: [0.8, -0.6, 0.4],
    },
    end: {
      ...lyingOnMat,
      grip: [0.42, 0.41, -0.34],
      handDirection: [0, 1, 0],
      elbowDirection: [0.8, -1, 0.5],
    },
    timing: [1.4, 0.25, 1.1, 0.35],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'mat',
    primaryMuscles: ['chest'],
    secondaryMuscles: ['triceps', 'shoulders'],
    camera: { target: [0, 0.38, -0.15], distance: 4.2, yaw: 52, pitch: 20 },
  },
  bent_over_dumbbell_row: {
    start: { ...rowStance, grip: [0.24, 0.42, 0.24], elbowDirection: [0.25, 0.6, -1] },
    end: { ...rowStance, grip: [0.25, 0.79, 0.04], elbowDirection: [0.2, 1, -0.6], shoulderLift: -0.02 },
    timing: [1, 0.3, 1.4, 0.35],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['lats', 'upperBack'],
    secondaryMuscles: ['biceps', 'lowerBack', 'forearms'],
    camera: { target: [0, 0.68, 0.05], distance: 4.3, yaw: 112, pitch: 14 },
  },
  bodyweight_squat: {
    start: {
      ...standing,
      ankle: [0.17, 0.085, 0],
      kneeDirection: [0.38, 0, 1],
      footTurnout: 20,
      grip: [0.25, 0.8, 0.05],
      handDirection: [0, -1, 0.1],
      elbowDirection: [0.4, 0, -1],
    },
    end: {
      ...standing,
      pelvis: [0, 0.47, -0.27],
      pelvisPitch: 36,
      spineFlexion: -4,
      neckFlexion: -20,
      ankle: [0.17, 0.085, 0],
      kneeDirection: [0.38, 0, 1],
      footTurnout: 20,
      grip: [0.19, 0.92, 0.6],
      handDirection: [0, 0.1, 1],
      elbowDirection: [0.5, -1, 0],
    },
    timing: [1.5, 0.2, 1.1, 0.4],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'none',
    scenery: 'none',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves'],
    camera: { target: [0, 0.84, 0], distance: 4.6, yaw: 52, pitch: 8 },
  },
  goblet_squat: {
    start: {
      ...standing,
      ...gobletHold,
      ankle: [0.17, 0.085, 0],
      kneeDirection: [0.38, 0, 1],
      footTurnout: 20,
    },
    end: {
      ...standing,
      ...gobletHold,
      pelvis: [0, 0.46, -0.24],
      pelvisPitch: 28,
      spineFlexion: -4,
      neckFlexion: -14,
      ankle: [0.17, 0.085, 0],
      kneeDirection: [0.38, 0, 1],
      footTurnout: 20,
    },
    timing: [1.6, 0.25, 1.2, 0.4],
    gripSpace: 'chest',
    ankleSpace: 'world',
    equipment: 'singleDumbbell',
    scenery: 'none',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'abs'],
    camera: { target: [0, 0.84, 0], distance: 4.6, yaw: 48, pitch: 8 },
  },
  lunges: {
    start: {
      ...lungeStance,
      pelvis: [0, 0.855, 0],
      rightLeg: { ankle: [0.1, 0.186, -0.42], kneeDirection: [0, -0.2, 1], footPitch: 48 },
    },
    end: {
      ...lungeStance,
      pelvis: [0, 0.48, -0.03],
      rightLeg: { ankle: [0.1, 0.198, -0.41], kneeDirection: [0, -0.8, 1], footPitch: 68 },
    },
    timing: [1.4, 0.2, 1.1, 0.35],
    gripSpace: 'chest',
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['quads', 'glutes'],
    secondaryMuscles: ['hamstrings', 'calves'],
    camera: { target: [0, 0.8, 0], distance: 4.6, yaw: 62, pitch: 8 },
  },
  dumbbell_romanian_deadlift: {
    start: {
      ...standing,
      grip: [0.19, 0.8, 0.13],
      handDirection: [0, -1, 0],
      elbowDirection: [1, 0, -0.5],
    },
    end: {
      ...standing,
      pelvis: [0, 0.86, -0.2],
      pelvisPitch: 76,
      spineFlexion: 0,
      neckFlexion: -28,
      grip: [0.19, 0.48, 0.18],
      handDirection: [0, -1, 0],
      elbowDirection: [1, 0, -0.5],
    },
    timing: [1.7, 0.25, 1.2, 0.35],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['hamstrings', 'glutes'],
    secondaryMuscles: ['lowerBack', 'forearms'],
    camera: { target: [0, 0.82, 0.03], distance: 4.6, yaw: 112, pitch: 8 },
  },
  glute_bridge: {
    start: { ...lyingOnMat, ...armsOnMat },
    end: {
      ...lyingOnMat,
      ...armsOnMat,
      pelvis: [0, 0.38, -0.05],
      pelvisPitch: -121,
      spineFlexion: 4,
      neckFlexion: 28,
    },
    timing: [1, 0.5, 1.2, 0.3],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'none',
    scenery: 'mat',
    primaryMuscles: ['glutes'],
    secondaryMuscles: ['hamstrings', 'lowerBack'],
    camera: { target: [0, 0.28, -0.12], distance: 4, yaw: 68, pitch: 12 },
  },
  calf_raise: {
    start: { ...standing, ...hangingDumbbells },
    end: { ...standing, ...hangingDumbbells, pelvis: [0, 0.98, 0.05], ankle: [0.13, 0.164, 0.05], footPitch: 34 },
    timing: [0.8, 0.45, 1.1, 0.3],
    gripSpace: 'chest',
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['calves'],
    secondaryMuscles: [],
    camera: { target: [0, 0.9, 0], distance: 4.7, yaw: 128, pitch: 6 },
  },
  standing_dumbbell_press: {
    start: { ...standing, grip: [0.34, 1.52, 0.05], handDirection: [0, 1, 0], elbowDirection: [0.7, -1, 0.3] },
    end: {
      ...standing,
      grip: [0.25, 2.06, 0],
      handDirection: [0, 1, 0],
      elbowDirection: [1, -0.4, 0.3],
      shoulderLift: 0.035,
    },
    timing: [1.1, 0.25, 1.4, 0.3],
    gripSpace: 'world',
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['triceps', 'upperBack'],
    camera: { target: [0, 1.08, 0], distance: 5.4, yaw: 32, pitch: 6 },
  },
  lateral_raise: {
    start: { ...standing, ...hangingDumbbells },
    end: { ...standing, ...hangingDumbbells, grip: [0.79, 1.42, 0.05], handDirection: [1, 0, 0.05] },
    timing: [1.1, 0.25, 1.5, 0.3],
    gripSpace: 'chest',
    gripPivot: REST_JOINTS.shoulder,
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['shoulders'],
    secondaryMuscles: ['upperBack'],
    camera: { target: [0, 0.9, 0], distance: 4.9, yaw: 28, pitch: 8 },
  },
  dumbbell_curl: {
    start: {
      ...standing,
      grip: [0.24, 0.81, 0.06],
      handDirection: [0, -1, 0.1],
      thumbDirection: [1, 0, 0],
      elbowDirection: [0.15, -0.2, -1],
    },
    end: {
      ...standing,
      grip: [0.23, 1.38, 0.21],
      handDirection: [0, 0.8, 0.6],
      thumbDirection: [1, 0, 0],
      elbowDirection: [0.1, -1, -0.6],
    },
    timing: [1.1, 0.25, 1.5, 0.3],
    gripSpace: 'world',
    gripPivot: CURL_ELBOW,
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['biceps'],
    secondaryMuscles: ['forearms'],
    camera: { target: [0, 0.9, 0], distance: 4.7, yaw: 42, pitch: 8 },
  },
  hammer_curl: {
    start: {
      ...standing,
      grip: [0.25, 0.81, 0.06],
      handDirection: [0, -1, 0.1],
      thumbDirection: [0, 0.1, 1],
      elbowDirection: [0.15, -0.2, -1],
    },
    end: {
      ...standing,
      grip: [0.24, 1.38, 0.21],
      handDirection: [0, 0.8, 0.6],
      thumbDirection: [0, 0.6, -0.8],
      elbowDirection: [0.1, -1, -0.6],
    },
    timing: [1.1, 0.25, 1.5, 0.3],
    gripSpace: 'world',
    gripPivot: CURL_ELBOW,
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['biceps', 'forearms'],
    secondaryMuscles: [],
    camera: { target: [0, 0.9, 0], distance: 4.7, yaw: 58, pitch: 8 },
  },
  dumbbell_triceps_extension: {
    start: {
      ...standing,
      grip: [0.15, 2.04, 0],
      handDirection: [0, 1, -0.05],
      thumbDirection: [0, -0.05, -1],
      elbowDirection: [0.3, 0.3, 1],
      shoulderLift: 0.03,
    },
    end: {
      ...standing,
      grip: [0.16, 1.55, -0.23],
      handDirection: [0, -0.7, -0.7],
      thumbDirection: [0, -0.7, 0.7],
      elbowDirection: [0.3, 1, 0.5],
      shoulderLift: 0.03,
    },
    timing: [1.4, 0.25, 1.1, 0.3],
    gripSpace: 'world',
    gripPivot: [0.2, 1.74, 0.05],
    ankleSpace: 'world',
    equipment: 'dumbbells',
    scenery: 'none',
    primaryMuscles: ['triceps'],
    secondaryMuscles: ['shoulders'],
    camera: { target: [0, 1.08, 0], distance: 5.4, yaw: 125, pitch: 6 },
  },
  crunches: {
    start: {
      ...lyingOnMat,
      grip: [0.17, 1.63, -0.01],
      handDirection: [-0.6, 0.8, 0.1],
      elbowDirection: [1, 0.2, 0.25],
    },
    end: {
      ...lyingOnMat,
      spineFlexion: 38,
      neckFlexion: 14,
      grip: [0.17, 1.63, 0.03],
      handDirection: [-0.6, 0.8, 0.1],
      elbowDirection: [1, 0.2, 0.35],
    },
    timing: [1, 0.35, 1.3, 0.25],
    gripSpace: 'chest',
    ankleSpace: 'world',
    equipment: 'none',
    scenery: 'mat',
    primaryMuscles: ['abs'],
    secondaryMuscles: [],
    camera: { target: [0, 0.28, -0.12], distance: 4, yaw: 62, pitch: 14 },
  },
  lying_leg_raise: {
    start: {
      ...lyingOnMat,
      ...armsOnMat,
      ankle: [0.06, 0.2, 0.835],
      kneeDirection: [0, 1, 0],
      footPitch: -65,
      footTurnout: 0,
    },
    end: {
      ...lyingOnMat,
      ...armsOnMat,
      ankle: [0.06, 0.965, 0.1],
      kneeDirection: [0, 0, -1],
      footPitch: -150,
      footTurnout: 0,
    },
    timing: [1.3, 0.25, 1.7, 0.2],
    gripSpace: 'world',
    ankleSpace: 'world',
    anklePivot: [0.1, 0.135, 0],
    equipment: 'none',
    scenery: 'mat',
    primaryMuscles: ['abs'],
    secondaryMuscles: ['quads'],
    camera: { target: [0, 0.42, 0.08], distance: 4.6, yaw: 68, pitch: 12 },
  },
};
