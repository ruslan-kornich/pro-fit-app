import { BoxGeometry, CylinderGeometry, Group, LatheGeometry, Mesh, MeshStandardMaterial, Vector2 } from 'three';
import type { BufferGeometry, Material } from 'three';
import type { ExerciseAnimationDefinition, Pose } from './exerciseAnimations';
import type { Vector3Tuple } from './restSkeleton';

const PLATE_PROFILE = [
  [0.026, -0.018],
  [0.06, -0.018],
  [0.07, -0.01],
  [0.17, -0.01],
  [0.18, -0.02],
  [0.219, -0.02],
  [0.225, -0.014],
  [0.225, 0.014],
  [0.219, 0.02],
  [0.18, 0.02],
  [0.17, 0.01],
  [0.07, 0.01],
  [0.06, 0.018],
  [0.026, 0.018],
].map(([radius, height]) => new Vector2(radius, height));

const steelMaterial = () => new MeshStandardMaterial({ color: '#aeb4bd', roughness: 0.3, metalness: 0.65 });
const frameMaterial = () => new MeshStandardMaterial({ color: '#59616e', roughness: 0.55, metalness: 0.3 });
const plateMaterial = () => new MeshStandardMaterial({ color: '#3a4049', roughness: 0.6, metalness: 0.15 });
const paddingMaterial = () => new MeshStandardMaterial({ color: '#2f3540', roughness: 0.8 });

function place(geometry: BufferGeometry, material: Material, position: Vector3Tuple, isAlongX = false): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.rotation.z = isAlongX ? Math.PI / 2 : 0;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createBarbell(): Group {
  const barbell = new Group();
  const steel = steelMaterial();
  const plates = plateMaterial();
  barbell.add(place(new CylinderGeometry(0.014, 0.014, 1.32, 20), steel, [0, 0, 0], true));
  for (const side of [1, -1]) {
    barbell.add(
      place(new CylinderGeometry(0.025, 0.025, 0.3, 24), steel, [side * 0.8, 0, 0], true),
      place(new CylinderGeometry(0.038, 0.038, 0.025, 24), steel, [side * 0.655, 0, 0], true),
      place(new LatheGeometry(PLATE_PROFILE, 56), plates, [side * 0.7, 0, 0], true),
      place(new LatheGeometry(PLATE_PROFILE, 56), plates, [side * 0.742, 0, 0], true)
    );
  }
  return barbell;
}

const DUMBBELL_HEAD_PROFILE = [
  [0, -0.034],
  [0.04, -0.034],
  [0.05, -0.024],
  [0.05, 0.024],
  [0.04, 0.034],
  [0, 0.034],
].map(([radius, height]) => new Vector2(radius, height));

/** The handle runs along X and is centred on the grip. */
export function createDumbbell(): Group {
  const dumbbell = new Group();
  const headMaterial = plateMaterial();
  dumbbell.add(place(new CylinderGeometry(0.014, 0.014, 0.16, 20), steelMaterial(), [0, 0, 0], true));
  for (const side of [1, -1]) {
    dumbbell.add(place(new LatheGeometry(DUMBBELL_HEAD_PROFILE, 40), headMaterial, [side * 0.1, 0, 0], true));
  }
  return dumbbell;
}

function createMat(): Group {
  const mat = new Group();
  const material = new MeshStandardMaterial({ color: '#7f9cc9', roughness: 0.95 });
  mat.add(place(new BoxGeometry(0.72, 0.015, 1.95), material, [0, 0.0075, 0]));
  return mat;
}

function createBench(barRestPosition: Vector3Tuple): Group {
  const bench = new Group();
  const frame = frameMaterial();
  const [, barHeight, barDepth] = barRestPosition;
  const postDepth = barDepth - 0.2;
  bench.add(
    place(new BoxGeometry(0.29, 0.07, 1.24), paddingMaterial(), [0, 0.415, -0.4]),
    place(new BoxGeometry(0.07, 0.05, 1.2), frame, [0, 0.355, -0.4]),
    place(new BoxGeometry(0.06, 0.34, 0.06), frame, [0, 0.17, 0.08]),
    place(new BoxGeometry(0.42, 0.045, 0.06), frame, [0, 0.022, 0.08]),
    place(new BoxGeometry(1.04, 0.05, 0.06), frame, [0, 0.355, postDepth])
  );
  for (const side of [1, -1]) {
    bench.add(
      place(new BoxGeometry(0.055, barHeight - 0.08, 0.06), frame, [side * 0.52, (barHeight - 0.08) / 2, postDepth]),
      place(new BoxGeometry(0.055, 0.03, 0.12), frame, [side * 0.52, barHeight - 0.095, postDepth + 0.04]),
      place(new BoxGeometry(0.055, 0.045, 0.5), frame, [side * 0.52, 0.022, postDepth + 0.05])
    );
  }
  return bench;
}

function createPullUpBar([, barHeight, barDepth]: Vector3Tuple): Group {
  const rig = new Group();
  const frame = frameMaterial();
  rig.add(place(new CylinderGeometry(0.015, 0.015, 1.3, 20), steelMaterial(), [0, barHeight, barDepth], true));
  for (const side of [1, -1]) {
    rig.add(
      place(new BoxGeometry(0.06, barHeight + 0.06, 0.06), frame, [side * 0.67, (barHeight + 0.06) / 2, barDepth]),
      place(new BoxGeometry(0.06, 0.045, 0.8), frame, [side * 0.67, 0.022, barDepth])
    );
  }
  return rig;
}

export function createScenery(scenery: ExerciseAnimationDefinition['scenery'], startPose: Pose): Group {
  if (scenery === 'bench') return createBench(startPose.grip);
  if (scenery === 'pullUpBar') return createPullUpBar(startPose.grip);
  if (scenery === 'mat') return createMat();
  return new Group();
}
