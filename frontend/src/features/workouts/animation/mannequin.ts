import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Color,
  MathUtils,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Skeleton,
  SkinnedMesh,
  Vector3,
} from 'three';
import type { ExerciseAnimationDefinition, LegPose, Pose } from './exerciseAnimations';
import { CENTRAL_BONES, MUSCLES, REST_JOINTS, SIDE_BONES, sideBoneIndex } from './restSkeleton';
import type { Muscle, SideBone, Vector3Tuple } from './restSkeleton';

const POSITION_SCALE = 10000;
const BODY_COLOR = new Color('#b9bfc9');
const PRIMARY_COLOR = new Color('#ef3e23');
const SECONDARY_COLOR = new Color('#f5a35c');

const FIST_FORWARD_OFFSET = 0.077;
const FIST_PALM_OFFSET = 0.026;

const X_AXIS = new Vector3(1, 0, 0);
const FORWARD = new Vector3(0, 0, 1);
const BACKWARD = new Vector3(0, 0, -1);
const DOWN = new Vector3(0, -1, 0);
const INWARD: Vector3Tuple = [-1, 0, 0];

const JOINT_BY_BONE: Record<SideBone, Vector3Tuple> = {
  deltoid: REST_JOINTS.shoulder,
  upperArm: REST_JOINTS.shoulder,
  forearm: REST_JOINTS.elbow,
  hand: REST_JOINTS.wrist,
  thigh: REST_JOINTS.hip,
  shin: REST_JOINTS.knee,
  foot: REST_JOINTS.ankle,
};

const UPPER_ARM_LENGTH = REST_JOINTS.elbow[0] - REST_JOINTS.shoulder[0];
const FOREARM_LENGTH = REST_JOINTS.wrist[0] - REST_JOINTS.elbow[0];
const THIGH_LENGTH = REST_JOINTS.hip[1] - REST_JOINTS.knee[1];
const SHIN_LENGTH = REST_JOINTS.knee[1] - REST_JOINTS.ankle[1];

function sideVector([x, y, z]: Vector3Tuple, side: number): Vector3 {
  return new Vector3(x * side, y, z);
}

function pitchRotation(degrees: number): Quaternion {
  return new Quaternion().setFromAxisAngle(X_AXIS, MathUtils.degToRad(degrees));
}

function basis(direction: Vector3, reference: Vector3): Matrix4 {
  const primary = direction.clone().normalize();
  const secondary = reference.clone().addScaledVector(primary, -reference.dot(primary)).normalize();
  return new Matrix4().makeBasis(primary, secondary, new Vector3().crossVectors(primary, secondary));
}

function rotationBetween(
  restDirection: Vector3,
  restReference: Vector3,
  direction: Vector3,
  reference: Vector3
): Quaternion {
  const rotation = basis(direction, reference).multiply(basis(restDirection, restReference).transpose());
  return new Quaternion().setFromRotationMatrix(rotation);
}

/** Part of `bendDirection` across the root-target line: unlike the raw hint it never lines up with a bent segment. */
function acrossLimb(root: Vector3, target: Vector3, bendDirection: Vector3): Vector3 {
  const direction = target.clone().sub(root).normalize();
  return bendDirection.clone().addScaledVector(direction, -bendDirection.dot(direction)).normalize();
}

/** Middle joint of a two-segment limb, bent towards `bendDirection`. */
function solveMiddleJoint(
  root: Vector3,
  target: Vector3,
  bendDirection: Vector3,
  upperLength: number,
  lowerLength: number
): Vector3 {
  const direction = target.clone().sub(root);
  const distance = Math.min(direction.length(), (upperLength + lowerLength) * 0.9995);
  direction.normalize();
  target.copy(root).addScaledVector(direction, distance);
  const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
  const height = Math.sqrt(Math.max(upperLength ** 2 - along ** 2, 0));
  const bend = acrossLimb(root, target, bendDirection);
  return root.clone().addScaledVector(direction, along).addScaledVector(bend, height);
}

function mixDirections(from: Vector3Tuple, to: Vector3Tuple, progress: number): Vector3 {
  const direction = new Vector3(...from).normalize();
  const rotation = new Quaternion().setFromUnitVectors(direction, new Vector3(...to).normalize());
  return direction.applyQuaternion(new Quaternion().slerp(rotation, progress));
}

function swingAround(pivot: Vector3Tuple, from: Vector3Tuple, to: Vector3Tuple, progress: number): Vector3Tuple {
  const pivotPoint = new Vector3(...pivot);
  const fromOffset = new Vector3(...from).sub(pivotPoint);
  const toOffset = new Vector3(...to).sub(pivotPoint);
  const radius = MathUtils.lerp(fromOffset.length(), toOffset.length(), progress);
  return mixDirections(fromOffset.toArray(), toOffset.toArray(), progress)
    .multiplyScalar(radius)
    .add(pivotPoint)
    .toArray();
}

export function interpolatePose(definition: ExerciseAnimationDefinition, progress: number): Pose {
  const { start, end, gripPivot, anklePivot } = definition;
  const mix = (from: number, to: number) => MathUtils.lerp(from, to, progress);
  const mixVector = (from: Vector3Tuple, to: Vector3Tuple): Vector3Tuple => [
    mix(from[0], to[0]),
    mix(from[1], to[1]),
    mix(from[2], to[2]),
  ];
  const mixLeg = (from: LegPose, to: LegPose): LegPose => ({
    ankle: anklePivot ? swingAround(anklePivot, from.ankle, to.ankle, progress) : mixVector(from.ankle, to.ankle),
    kneeDirection: mixVector(from.kneeDirection, to.kneeDirection),
    footPitch: mix(from.footPitch, to.footPitch),
  });
  return {
    ...mixLeg(start, end),
    pelvis: mixVector(start.pelvis, end.pelvis),
    pelvisPitch: mix(start.pelvisPitch, end.pelvisPitch),
    spineFlexion: mix(start.spineFlexion, end.spineFlexion),
    neckFlexion: mix(start.neckFlexion, end.neckFlexion),
    shoulderLift: mix(start.shoulderLift, end.shoulderLift),
    grip: gripPivot ? swingAround(gripPivot, start.grip, end.grip, progress) : mixVector(start.grip, end.grip),
    handDirection: mixDirections(start.handDirection, end.handDirection, progress).toArray(),
    thumbDirection: mixDirections(
      start.thumbDirection ?? INWARD,
      end.thumbDirection ?? INWARD,
      progress
    ).toArray(),
    elbowDirection: mixVector(start.elbowDirection, end.elbowDirection),
    rightLeg: start.rightLeg && end.rightLeg && mixLeg(start.rightLeg, end.rightLeg),
    footTurnout: mix(start.footTurnout, end.footTurnout),
  };
}

function createGeometry(
  data: ArrayBuffer,
  primaryMuscles: Muscle[],
  secondaryMuscles: Muscle[]
): BufferGeometry {
  const [vertexCount, indexCount] = new Uint32Array(data, 0, 2);
  const block = (index: number) => 8 + vertexCount * (index === 0 ? 0 : 4 + index * 4);
  const packedPositions = new Int16Array(data, block(0), vertexCount * 4);
  const muscles = new Uint8Array(data, block(4), vertexCount * 4);

  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const color = new Color();
  const highlightByMuscle = MUSCLES.map((muscle) => {
    if (primaryMuscles.includes(muscle)) return PRIMARY_COLOR;
    return secondaryMuscles.includes(muscle) ? SECONDARY_COLOR : null;
  });
  for (let vertex = 0; vertex < vertexCount; vertex++) {
    for (let axis = 0; axis < 3; axis++) {
      positions[vertex * 3 + axis] = packedPositions[vertex * 4 + axis] / POSITION_SCALE;
    }
    const highlight = highlightByMuscle[muscles[vertex * 4]];
    color.copy(BODY_COLOR);
    if (highlight) {
      color.lerp(highlight, muscles[vertex * 4 + 1] / 255);
    }
    color.toArray(colors, vertex * 3);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('normal', new BufferAttribute(new Int8Array(data, block(1), vertexCount * 4), 4, true));
  geometry.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(data, block(2), vertexCount * 4), 4));
  geometry.setAttribute('skinWeight', new BufferAttribute(new Uint8Array(data, block(3), vertexCount * 4), 4, true));
  geometry.setIndex(new BufferAttribute(new Uint16Array(data, block(5), indexCount), 1));
  return geometry;
}

export class Mannequin {
  readonly mesh: SkinnedMesh<BufferGeometry, MeshStandardMaterial>;
  /** Midpoint between the fists after the last `applyPose`. */
  readonly gripCenter = new Vector3();
  /** Left and right fists; the handle rotation turns the X axis along the held handle. */
  readonly grips = [0, 1].map(() => ({ position: new Vector3(), handleRotation: new Quaternion() }));
  private readonly bones: Bone[];

  constructor(
    data: ArrayBuffer,
    private readonly definition: ExerciseAnimationDefinition
  ) {
    const geometry = createGeometry(data, definition.primaryMuscles, definition.secondaryMuscles);
    const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.05 });
    this.mesh = new SkinnedMesh(geometry, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;

    const restPositions = [
      ...CENTRAL_BONES.map((bone) => new Vector3(...REST_JOINTS[bone])),
      ...[1, -1].flatMap((side) => SIDE_BONES.map((bone) => sideVector(JOINT_BY_BONE[bone], side))),
    ];
    // Every bone is posed in world space, so the skeleton stays flat.
    this.bones = restPositions.map(() => new Bone());
    this.mesh.add(...this.bones);
    const boneInverses = restPositions.map(({ x, y, z }) => new Matrix4().makeTranslation(-x, -y, -z));
    this.mesh.bind(new Skeleton(this.bones, boneInverses), new Matrix4());
  }

  applyPose(pose: Pose): void {
    const { gripSpace, ankleSpace, gripPlaneZ } = this.definition;
    const pelvisPosition = new Vector3(...pose.pelvis);
    const pelvisRotation = pitchRotation(pose.pelvisPitch);
    const chestRotation = pitchRotation(pose.pelvisPitch + pose.spineFlexion);
    const headRotation = pitchRotation(pose.pelvisPitch + pose.spineFlexion + pose.neckFlexion);

    const attach = (rest: Vector3, restOrigin: Vector3Tuple, origin: Vector3, rotation: Quaternion) =>
      rest.clone().sub(new Vector3(...restOrigin)).applyQuaternion(rotation).add(origin);
    const onPelvis = (rest: Vector3) => attach(rest, REST_JOINTS.pelvis, pelvisPosition, pelvisRotation);
    const onChest = (rest: Vector3) =>
      attach(rest, REST_JOINTS.chest, onPelvis(new Vector3(...REST_JOINTS.chest)), chestRotation);

    if (gripPlaneZ !== undefined) {
      pelvisPosition.z += gripPlaneZ - onChest(new Vector3(0, pose.grip[1], pose.grip[2])).z;
    }

    this.setBone(0, pelvisPosition, pelvisRotation);
    this.setBone(1, onChest(new Vector3(...REST_JOINTS.chest)), chestRotation);
    this.setBone(2, onChest(new Vector3(...REST_JOINTS.head)), headRotation);
    this.gripCenter.set(0, 0, 0);

    for (const side of [1, -1]) {
      const setSideBone = (bone: SideBone, position: Vector3, rotation: Quaternion) =>
        this.setBone(sideBoneIndex(bone, side === 1), position, rotation);

      const shoulder = onChest(sideVector(REST_JOINTS.shoulder, side).add(new Vector3(0, pose.shoulderLift, 0)));
      const handDirection = sideVector(pose.handDirection, side).normalize();
      const thumbDirection = sideVector(pose.thumbDirection ?? INWARD, side);
      const elbowDirection = sideVector(pose.elbowDirection, side).normalize();
      let grip = sideVector(pose.grip, side);
      if (gripSpace === 'chest') {
        grip = onChest(grip);
        handDirection.applyQuaternion(chestRotation);
        thumbDirection.applyQuaternion(chestRotation);
        elbowDirection.applyQuaternion(chestRotation);
      }
      thumbDirection.addScaledVector(handDirection, -thumbDirection.dot(handDirection)).normalize();
      const palmDirection = new Vector3().crossVectors(handDirection, thumbDirection).multiplyScalar(side);
      const wrist = grip
        .clone()
        .addScaledVector(handDirection, -FIST_FORWARD_OFFSET)
        .addScaledVector(palmDirection, -FIST_PALM_OFFSET);
      const elbow = solveMiddleJoint(shoulder, wrist, elbowDirection, UPPER_ARM_LENGTH, FOREARM_LENGTH);
      const elbowBend = acrossLimb(shoulder, wrist, elbowDirection);
      const upperArmDirection = elbow.clone().sub(shoulder).normalize();
      const forearmDirection = wrist.clone().sub(elbow).normalize();

      const restArmDirection = new Vector3(side, 0, 0);
      const upperArmRotation = rotationBetween(restArmDirection, BACKWARD, upperArmDirection, elbowBend);
      const chestSpaceDirection = upperArmDirection.clone().applyQuaternion(chestRotation.clone().invert());
      const swingRotation = chestRotation
        .clone()
        .multiply(new Quaternion().setFromUnitVectors(restArmDirection, chestSpaceDirection));
      setSideBone('deltoid', shoulder, swingRotation.slerp(upperArmRotation, 0.4));
      setSideBone('upperArm', shoulder, upperArmRotation);
      setSideBone('forearm', elbow, rotationBetween(restArmDirection, BACKWARD, forearmDirection, elbowBend));
      setSideBone('hand', wrist, rotationBetween(restArmDirection, FORWARD, handDirection, thumbDirection));
      this.gripCenter.addScaledVector(grip, 0.5);
      const heldGrip = this.grips[side === 1 ? 0 : 1];
      heldGrip.position.copy(grip);
      heldGrip.handleRotation.setFromUnitVectors(X_AXIS, thumbDirection);

      const hip = onPelvis(sideVector(REST_JOINTS.hip, side));
      const leg = side === -1 && pose.rightLeg ? pose.rightLeg : pose;
      const kneeDirection = sideVector(leg.kneeDirection, side).normalize();
      let ankle = sideVector(leg.ankle, side);
      if (ankleSpace === 'pelvis') {
        ankle = onPelvis(ankle);
        kneeDirection.applyQuaternion(pelvisRotation);
      }
      const knee = solveMiddleJoint(hip, ankle, kneeDirection, THIGH_LENGTH, SHIN_LENGTH);
      const kneeBend = acrossLimb(hip, ankle, kneeDirection);
      setSideBone('thigh', hip, rotationBetween(DOWN, FORWARD, knee.clone().sub(hip), kneeBend));
      setSideBone('shin', knee, rotationBetween(DOWN, FORWARD, ankle.clone().sub(knee), kneeBend));
      const turnout = new Quaternion().setFromAxisAngle(
        new Vector3(0, side, 0),
        MathUtils.degToRad(pose.footTurnout)
      );
      setSideBone('foot', ankle, turnout.multiply(pitchRotation(leg.footPitch)));
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.mesh.skeleton.dispose();
  }

  private setBone(index: number, position: Vector3, rotation: Quaternion): void {
    this.bones[index].position.copy(position);
    this.bones[index].quaternion.copy(rotation);
  }
}
