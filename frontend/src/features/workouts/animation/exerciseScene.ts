import {
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShadowMaterial,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createBarbell, createDumbbell, createScenery } from './equipment';
import type { ExerciseAnimationDefinition } from './exerciseAnimations';
import { interpolatePose, Mannequin } from './mannequin';

const MAX_PIXEL_RATIO = 2;
const FIELD_OF_VIEW = 26;
const DUMBBELL_COUNT = { none: 0, barbell: 0, singleDumbbell: 1, dumbbells: 2 };

const ease = (progress: number) => (1 - Math.cos(Math.PI * progress)) / 2;

/** 0 at the start pose, 1 at the end pose. */
export function repetitionProgress(seconds: number, timing: ExerciseAnimationDefinition['timing']): number {
  const [toEnd, holdEnd, toStart, holdStart] = timing;
  const elapsed = seconds % (toEnd + holdEnd + toStart + holdStart);
  if (elapsed < toEnd) return ease(elapsed / toEnd);
  if (elapsed < toEnd + holdEnd) return 1;
  if (elapsed < toEnd + holdEnd + toStart) return 1 - ease((elapsed - toEnd - holdEnd) / toStart);
  return 0;
}

export class ExerciseScene {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 30);
  private readonly mannequin: Mannequin;
  private readonly barbell: Group | null;
  private readonly dumbbells: Group[];

  constructor(
    canvas: HTMLCanvasElement,
    mannequinData: ArrayBuffer,
    private readonly definition: ExerciseAnimationDefinition
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO));
    this.renderer.shadowMap.enabled = true;

    this.mannequin = new Mannequin(mannequinData, definition);
    this.barbell = definition.equipment === 'barbell' ? createBarbell() : null;
    this.dumbbells = Array.from({ length: DUMBBELL_COUNT[definition.equipment] }, createDumbbell);
    this.scene.add(this.mannequin.mesh, createScenery(definition.scenery, definition.start), ...this.dumbbells);
    if (this.barbell) {
      this.scene.add(this.barbell);
    }
    this.addLightsAndFloor();
  }

  resize(width: number, height: number): void {
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  /** `yawOffset` is the user's rotation in degrees on top of the default view. */
  render(seconds: number, yawOffset: number): void {
    const { timing, camera } = this.definition;
    this.mannequin.applyPose(interpolatePose(this.definition, repetitionProgress(seconds, timing)));
    this.barbell?.position.copy(this.mannequin.gripCenter);
    this.dumbbells.forEach((dumbbell, index) => {
      const { position, handleRotation } = this.mannequin.grips[index];
      dumbbell.position.copy(this.dumbbells.length === 1 ? this.mannequin.gripCenter : position);
      dumbbell.quaternion.copy(handleRotation);
    });

    const target = new Vector3(...camera.target);
    this.camera.position
      .setFromSphericalCoords(
        camera.distance,
        MathUtils.degToRad(90 - camera.pitch),
        MathUtils.degToRad(camera.yaw + yawOffset)
      )
      .add(target);
    this.camera.lookAt(target);
    this.renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.mannequin.dispose();
    this.scene.traverse((object) => {
      if (object instanceof Mesh) {
        object.geometry.dispose();
        object.material.dispose();
      }
      if (object instanceof DirectionalLight) {
        object.dispose();
      }
    });
    this.renderer.dispose();
  }

  private addLightsAndFloor(): void {
    const keyLight = new DirectionalLight('#ffffff', 2.6);
    keyLight.position.set(2.2, 4.5, 2.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.normalBias = 0.02;
    keyLight.shadow.radius = 5;
    Object.assign(keyLight.shadow.camera, { left: -1.7, right: 1.7, top: 2, bottom: -1.7, near: 1, far: 9 });
    keyLight.target.position.set(0, 0.9, 0);

    const rimLight = new DirectionalLight('#dfe9ff', 1.7);
    rimLight.position.set(-2.5, 2.5, -3);

    const floor = new Mesh(new PlaneGeometry(12, 12), new ShadowMaterial({ opacity: 0.16 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;

    this.scene.add(new HemisphereLight('#ffffff', '#a9adb8', 1.5), keyLight, keyLight.target, rimLight, floor);
  }
}
