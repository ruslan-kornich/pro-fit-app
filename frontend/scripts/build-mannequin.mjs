// Sculpts the mannequin from distance fields and writes the skinned mesh used by exercise animations.
// Run after changing the body shape: node scripts/build-mannequin.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { MUSCLES, sideBoneIndex } from '../src/features/workouts/animation/restSkeleton.ts';

const OUTPUT_PATH = fileURLToPath(new URL('../src/features/workouts/animation/mannequin.bin', import.meta.url));
const CELL_SIZE = 0.0115;
const GRID_MIN = [-0.92, -0.03, -0.2];
const GRID_MAX = [0.92, 1.84, 0.24];
const POSITION_SCALE = 10000;

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const smoothstep = (from, to, value) => {
  const progress = clamp((value - from) / (to - from), 0, 1);
  return progress * progress * (3 - 2 * progress);
};

const ellipsoid = (center, radii) => (x, y, z) => {
  const offsetX = x - center[0];
  const offsetY = y - center[1];
  const offsetZ = z - center[2];
  const scaled = Math.hypot(offsetX / radii[0], offsetY / radii[1], offsetZ / radii[2]);
  const gradient = Math.hypot(offsetX / radii[0] ** 2, offsetY / radii[1] ** 2, offsetZ / radii[2] ** 2);
  return gradient === 0 ? -Math.min(...radii) : (scaled * (scaled - 1)) / gradient;
};

const taperedCapsule = (start, end, startRadius, endRadius) => {
  const axis = end.map((value, index) => value - start[index]);
  const axisLengthSquared = axis.reduce((sum, value) => sum + value * value, 0);
  return (x, y, z) => {
    const offset = [x - start[0], y - start[1], z - start[2]];
    const along = clamp(
      (offset[0] * axis[0] + offset[1] * axis[1] + offset[2] * axis[2]) / axisLengthSquared, 0, 1
    );
    return (
      Math.hypot(offset[0] - axis[0] * along, offset[1] - axis[1] * along, offset[2] - axis[2] * along) -
      (startRadius + (endRadius - startRadius) * along)
    );
  };
};

const BODY_BLEND = 0.028;
const MUSCLE_BLEND = 0.014;
const FINGER_BLEND = 0.005;

const part = (distance, blend = BODY_BLEND) => ({ distance, blend });
const muscle = (name, distance, blend = MUSCLE_BLEND) => ({ distance, blend, muscleIndex: MUSCLES.indexOf(name) });

const fingers = [-0.043, -0.02, 0.003, 0.026].flatMap((z) => {
  const joints = [[0.825, 1.434, z], [0.852, 1.418, z], [0.85, 1.388, z], [0.822, 1.378, z]];
  return joints.slice(1).map((joint, index) => part(taperedCapsule(joints[index], joint, 0.0125, 0.0115), FINGER_BLEND));
});

// Only the left half is described: the field is evaluated at |x|.
const BODY_PARTS = [
  part(ellipsoid([0, 1.27, -0.005], [0.148, 0.2, 0.1])),
  part(taperedCapsule([0, 1.42, -0.02], [0.15, 1.425, -0.015], 0.062, 0.052)),
  part(ellipsoid([0, 1.08, 0], [0.122, 0.15, 0.085])),
  part(ellipsoid([0, 0.95, -0.005], [0.15, 0.115, 0.095])),
  part(taperedCapsule([0, 1.44, -0.015], [0, 1.59, 0.005], 0.055, 0.051)),
  part(ellipsoid([0, 1.695, 0.012], [0.073, 0.102, 0.092])),
  part(ellipsoid([0, 1.635, 0.04], [0.048, 0.05, 0.055])),

  muscle('chest', ellipsoid([0.07, 1.33, 0.066], [0.078, 0.058, 0.036]), 0.02),
  muscle('chest', ellipsoid([0.098, 1.368, 0.052], [0.092, 0.05, 0.036]), 0.02),
  ...[1.205, 1.14, 1.075].map((y) => muscle('abs', ellipsoid([0.032, y, 0.076], [0.031, 0.032, 0.021]), 0.009)),
  muscle('abs', ellipsoid([0.029, 0.99, 0.075], [0.03, 0.055, 0.02])),
  part(ellipsoid([0.108, 1.08, 0.015], [0.036, 0.1, 0.06])),
  muscle('lats', ellipsoid([0.108, 1.25, -0.045], [0.064, 0.145, 0.05])),
  muscle('upperBack', taperedCapsule([0.015, 1.535, -0.04], [0.125, 1.46, -0.03], 0.028, 0.026), 0.024),
  muscle('upperBack', ellipsoid([0.048, 1.37, -0.085], [0.055, 0.1, 0.03])),
  muscle('lowerBack', taperedCapsule([0.034, 1.19, -0.078], [0.034, 1.0, -0.072], 0.027, 0.027)),
  muscle('glutes', ellipsoid([0.078, 0.905, -0.066], [0.077, 0.085, 0.066])),

  muscle('shoulders', ellipsoid([0.2, 1.435, -0.008], [0.066, 0.058, 0.062]), 0.02),
  part(taperedCapsule([0.18, 1.43, -0.01], [0.485, 1.43, -0.01], 0.043, 0.035)),
  muscle('biceps', ellipsoid([0.345, 1.43, 0.018], [0.092, 0.036, 0.034])),
  muscle('triceps', ellipsoid([0.325, 1.43, -0.036], [0.115, 0.041, 0.035])),
  part(taperedCapsule([0.485, 1.43, -0.01], [0.765, 1.43, -0.01], 0.035, 0.024)),
  muscle('forearms', ellipsoid([0.565, 1.43, -0.008], [0.09, 0.041, 0.04])),
  part(ellipsoid([0.797, 1.434, -0.009], [0.052, 0.018, 0.044]), 0.012),
  ...fingers,
  part(taperedCapsule([0.775, 1.422, 0.03], [0.803, 1.392, 0.047], 0.015, 0.013), FINGER_BLEND),
  part(taperedCapsule([0.803, 1.392, 0.047], [0.832, 1.374, 0.04], 0.013, 0.011), FINGER_BLEND),

  part(taperedCapsule([0.1, 0.9, 0], [0.1, 0.5, 0], 0.078, 0.047)),
  part(ellipsoid([0.066, 0.8, -0.002], [0.045, 0.11, 0.055])),
  muscle('quads', ellipsoid([0.106, 0.71, 0.034], [0.056, 0.175, 0.047])),
  muscle('quads', ellipsoid([0.072, 0.575, 0.026], [0.03, 0.06, 0.033])),
  muscle('quads', ellipsoid([0.146, 0.67, 0.012], [0.035, 0.15, 0.045])),
  muscle('hamstrings', ellipsoid([0.1, 0.7, -0.04], [0.056, 0.165, 0.042])),
  part(ellipsoid([0.1, 0.5, 0.014], [0.043, 0.05, 0.043])),
  part(taperedCapsule([0.1, 0.5, 0], [0.1, 0.1, -0.005], 0.043, 0.031)),
  muscle('calves', ellipsoid([0.1, 0.38, -0.031], [0.05, 0.105, 0.042])),
  part(ellipsoid([0.1, 0.042, -0.035], [0.034, 0.042, 0.036])),
  part(taperedCapsule([0.1, 0.055, -0.005], [0.108, 0.032, 0.12], 0.037, 0.026)),
  part(ellipsoid([0.108, 0.024, 0.14], [0.043, 0.026, 0.05])),
];

function bodyDistance(x, y, z) {
  const mirroredX = Math.abs(x);
  let distance = Infinity;
  for (const bodyPart of BODY_PARTS) {
    const partDistance = bodyPart.distance(mirroredX, y, z);
    const blendAmount = Math.max(bodyPart.blend - Math.abs(distance - partDistance), 0) / bodyPart.blend;
    distance = Math.min(distance, partDistance) - (Number.isFinite(blendAmount) ? blendAmount ** 2 * bodyPart.blend * 0.25 : 0);
  }
  return Math.max(distance, -y);
}

function bodyNormal(x, y, z) {
  const step = 0.0015;
  const gradient = [
    bodyDistance(x + step, y, z) - bodyDistance(x - step, y, z),
    bodyDistance(x, y + step, z) - bodyDistance(x, y - step, z),
    bodyDistance(x, y, z + step) - bodyDistance(x, y, z - step),
  ];
  const length = Math.hypot(...gradient) || 1;
  return gradient.map((value) => value / length);
}

function polygonize() {
  const counts = GRID_MIN.map((low, axis) => Math.ceil((GRID_MAX[axis] - low) / CELL_SIZE) + 1);
  const strides = [1, counts[0], counts[0] * counts[1]];
  const field = new Float32Array(counts[0] * counts[1] * counts[2]);
  const coordinate = (axis, index) => GRID_MIN[axis] + index * CELL_SIZE;
  for (let k = 0; k < counts[2]; k++)
    for (let j = 0; j < counts[1]; j++)
      for (let i = 0; i < counts[0]; i++)
        field[i + j * strides[1] + k * strides[2]] = bodyDistance(coordinate(0, i), coordinate(1, j), coordinate(2, k));

  const positions = [];
  const cellVertex = new Int32Array(field.length).fill(-1);
  for (let k = 0; k < counts[2] - 1; k++)
    for (let j = 0; j < counts[1] - 1; j++)
      for (let i = 0; i < counts[0] - 1; i++) {
        const cell = i + j * strides[1] + k * strides[2];
        const crossing = [0, 0, 0];
        let crossingCount = 0;
        for (let corner = 0; corner < 8; corner++)
          for (let axis = 0; axis < 3; axis++) {
            if (corner & (1 << axis)) continue;
            const offsets = [corner & 1, (corner >> 1) & 1, (corner >> 2) & 1];
            const from = cell + offsets[0] + offsets[1] * strides[1] + offsets[2] * strides[2];
            const fromValue = field[from];
            const toValue = field[from + strides[axis]];
            if (fromValue < 0 === toValue < 0) continue;
            offsets[axis] += fromValue / (fromValue - toValue);
            offsets.forEach((offset, index) => (crossing[index] += offset));
            crossingCount++;
          }
        if (!crossingCount) continue;
        let point = [i, j, k].map((index, axis) => coordinate(axis, index + crossing[axis] / crossingCount));
        for (let iteration = 0; iteration < 3; iteration++) {
          const distance = bodyDistance(...point);
          const normal = bodyNormal(...point);
          point = point.map((value, axis) => value - clamp(distance, -0.004, 0.004) * normal[axis] * 0.8);
        }
        cellVertex[cell] = positions.length;
        positions.push(point);
      }

  const indices = [];
  for (let k = 1; k < counts[2] - 1; k++)
    for (let j = 1; j < counts[1] - 1; j++)
      for (let i = 1; i < counts[0] - 1; i++) {
        const node = i + j * strides[1] + k * strides[2];
        for (let axis = 0; axis < 3; axis++) {
          const isInside = field[node] < 0;
          if (isInside === field[node + strides[axis]] < 0) continue;
          const strideU = strides[(axis + 1) % 3];
          const strideV = strides[(axis + 2) % 3];
          const quad = [node - strideU - strideV, node - strideV, node, node - strideU].map((cell) => cellVertex[cell]);
          if (!isInside) quad.reverse();
          indices.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
        }
      }
  return { positions, indices };
}

function skinWeights([x, y]) {
  const isLeft = x >= 0;
  const lateral = Math.abs(x);
  const weights = new Map();
  const add = (bone, weight) => weight > 0.002 && weights.set(bone, (weights.get(bone) ?? 0) + weight);

  const arm = smoothstep(0.12, 0.235, lateral) * Math.max(smoothstep(1.3, 1.39, y), smoothstep(0.25, 0.3, lateral));
  if (arm > 0) {
    const upperArm = smoothstep(0.22, 0.38, lateral);
    const forearm = smoothstep(0.435, 0.535, lateral);
    const hand = smoothstep(0.62, 0.765, lateral);
    add(sideBoneIndex('deltoid', isLeft), arm * (1 - upperArm));
    add(sideBoneIndex('upperArm', isLeft), arm * upperArm * (1 - forearm));
    add(sideBoneIndex('forearm', isLeft), arm * forearm * (1 - hand));
    add(sideBoneIndex('hand', isLeft), arm * hand);
  }
  const rest = 1 - arm;
  const head = smoothstep(1.48, 1.6, y);
  const chest = smoothstep(1.0, 1.22, y);
  const leg = 1 - smoothstep(0.855, 1.0, y);
  const shin = 1 - smoothstep(0.445, 0.555, y);
  const foot = 1 - smoothstep(0.065, 0.125, y);
  add(2, rest * head);
  add(1, rest * (1 - head) * chest);
  add(0, rest * (1 - chest) * (1 - leg));
  add(sideBoneIndex('thigh', isLeft), rest * leg * (1 - shin));
  add(sideBoneIndex('shin', isLeft), rest * leg * shin * (1 - foot));
  add(sideBoneIndex('foot', isLeft), rest * leg * foot);

  const strongest = [...weights].sort((first, second) => second[1] - first[1]).slice(0, 4);
  const total = strongest.reduce((sum, [, weight]) => sum + weight, 0);
  const quantized = strongest.map(([bone, weight]) => [bone, Math.round((weight / total) * 255)]);
  quantized[0][1] += 255 - quantized.reduce((sum, [, weight]) => sum + weight, 0);
  return quantized;
}

function musclePaint([x, y, z]) {
  let strongest = [0, 0];
  for (const { distance, muscleIndex } of BODY_PARTS) {
    if (muscleIndex === undefined) continue;
    const strength = 1 - smoothstep(0.002, 0.014, distance(Math.abs(x), y, z));
    if (strength > strongest[1]) strongest = [muscleIndex, strength];
  }
  return [strongest[0], Math.round(strongest[1] * 255)];
}

const { positions, indices } = polygonize();
const vertexCount = positions.length;
if (vertexCount > 65535) throw new Error(`Too many vertices: ${vertexCount}`);

// Layout: counts, then blocks padded to 4 bytes per vertex so typed arrays can view the buffer directly.
const buffer = new ArrayBuffer(8 + vertexCount * 24 + indices.length * 2);
new Uint32Array(buffer, 0, 2).set([vertexCount, indices.length]);
const positionView = new Int16Array(buffer, 8, vertexCount * 4);
const normalView = new Int8Array(buffer, 8 + vertexCount * 8, vertexCount * 4);
const skinIndexView = new Uint8Array(buffer, 8 + vertexCount * 12, vertexCount * 4);
const skinWeightView = new Uint8Array(buffer, 8 + vertexCount * 16, vertexCount * 4);
const muscleView = new Uint8Array(buffer, 8 + vertexCount * 20, vertexCount * 4);
new Uint16Array(buffer, 8 + vertexCount * 24, indices.length).set(indices);

positions.forEach((position, vertex) => {
  const offset = vertex * 4;
  positionView.set(position.map((value) => Math.round(value * POSITION_SCALE)), offset);
  normalView.set(bodyNormal(...position).map((value) => Math.round(value * 127)), offset);
  skinWeights(position).forEach(([bone, weight], slot) => {
    skinIndexView[offset + slot] = bone;
    skinWeightView[offset + slot] = weight;
  });
  muscleView.set(musclePaint(position), offset);
});

writeFileSync(OUTPUT_PATH, new Uint8Array(buffer));
console.log(`${vertexCount} vertices, ${indices.length / 3} triangles, ${(buffer.byteLength / 1024).toFixed(0)} KB`);
