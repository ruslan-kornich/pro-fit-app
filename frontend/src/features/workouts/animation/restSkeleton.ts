export type Vector3Tuple = [number, number, number];

// T-pose, metres. The figure faces +Z and its left side is +X; right-side joints mirror X.
export const REST_JOINTS = {
  pelvis: [0, 0.93, 0],
  chest: [0, 1.11, 0],
  head: [0, 1.52, -0.01],
  shoulder: [0.185, 1.43, -0.01],
  elbow: [0.485, 1.43, -0.01],
  wrist: [0.745, 1.43, -0.01],
  hip: [0.1, 0.93, 0],
  knee: [0.1, 0.5, 0],
  ankle: [0.1, 0.085, 0],
} satisfies Record<string, Vector3Tuple>;

export const CENTRAL_BONES = ['pelvis', 'chest', 'head'] as const;
export const SIDE_BONES = ['deltoid', 'upperArm', 'forearm', 'hand', 'thigh', 'shin', 'foot'] as const;

export type CentralBone = (typeof CENTRAL_BONES)[number];
export type SideBone = (typeof SIDE_BONES)[number];

export function sideBoneIndex(bone: SideBone, isLeft: boolean): number {
  return CENTRAL_BONES.length + SIDE_BONES.indexOf(bone) + (isLeft ? 0 : SIDE_BONES.length);
}

export const MUSCLES = [
  'chest',
  'lats',
  'upperBack',
  'lowerBack',
  'shoulders',
  'biceps',
  'triceps',
  'forearms',
  'abs',
  'glutes',
  'quads',
  'hamstrings',
  'calves',
] as const;

export type Muscle = (typeof MUSCLES)[number];
