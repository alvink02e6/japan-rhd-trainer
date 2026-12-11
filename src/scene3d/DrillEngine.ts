import {
  AmbientLight,
  BufferGeometry,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  Material,
  Mesh,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import type { CheckpointType, RenderMode, SignalPhaseKeyframe } from '../domain/types';
import { createRightSeatCockpit } from './RightSeatCockpit';
import { createRoadWorld } from './RoadBuilder';

export interface DrillVisualState {
  distanceToStopLineMeters: number;
  lateralOffsetMeters: number;
  wiperActive: boolean;
  signalArmed: 'left' | 'right' | null;
  checkpointType: CheckpointType;
  signalPhase: SignalPhaseKeyframe | null;
  oncomingCarActive: boolean;
  pedestrianActive: boolean;
  actorCycleProgress: number;
  elapsedSec: number;
  speedKmh?: number;
  isBraking?: boolean;
  scenarioTier?: 'warmup' | 'urban-core' | 'urban-bonus';
}

export interface DrillEngineCallbacks {
  onRenderModeResolved: (mode: RenderMode) => void;
  onDegradeTo2D: (reason: 'webgl-unavailable' | 'context-lost' | 'low-fps') => void;
}

export interface DrillEngineController {
  renderFrame(state: DrillVisualState): void;
  resize(): void;
  dispose(): void;
}

export function createDrillEngine(
  container: HTMLElement,
  callbacks: DrillEngineCallbacks,
): DrillEngineController | null {
  const canvas = document.createElement('canvas');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.display = 'block';

  let glContext: WebGL2RenderingContext | WebGLRenderingContext | null = null;
  let resolvedMode: RenderMode = 'webgl2';

  try {
    glContext = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    }) as WebGL2RenderingContext | null;

    if (!glContext) {
      glContext = (canvas.getContext('webgl', { alpha: false, antialias: false }) ||
        canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
      resolvedMode = 'webgl1';
    }
  } catch {
    glContext = null;
  }

  if (!glContext) {
    callbacks.onRenderModeResolved('fallback-2d');
    callbacks.onDegradeTo2D('webgl-unavailable');
    return null;
  }

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      context: glContext,
      alpha: false,
      antialias: false,
      powerPreference: 'high-performance',
    });
  } catch {
    callbacks.onRenderModeResolved('fallback-2d');
    callbacks.onDegradeTo2D('webgl-unavailable');
    return null;
  }

  callbacks.onRenderModeResolved(resolvedMode);

  // Strict pixelRatio cap <= 2 per Constitution Principle II & R2
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  renderer.setPixelRatio(Math.min(dpr, 2));

  const width = Math.max(280, container.clientWidth || 360);
  const height = Math.max(220, container.clientHeight || 320);
  renderer.setSize(width, height, false);

  container.innerHTML = '';
  container.appendChild(canvas);

  const scene = new Scene();
  scene.background = new Color(0x8ec5fc);
  scene.fog = new Fog(0xcbe4fa, 38, 125);

  const camera = new PerspectiveCamera(64, width / height, 0.1, 160);
  // Positioned in the LEFT lane (x = -1.85), sitting in the RIGHT-hand driver seat (+0.32 offset -> x = -1.53)
  camera.position.set(-1.53, 1.32, 2.2);

  const hemi = new HemisphereLight(0xe0f2fe, 0x475569, 0.95);
  const ambient = new AmbientLight(0xffffff, 0.35);
  const sun = new DirectionalLight(0xfffbeb, 1.25);
  sun.position.set(18, 32, 20);
  scene.add(hemi, ambient, sun);

  const world = createRoadWorld();
  scene.add(world.group);

  const cockpit = createRightSeatCockpit();
  camera.add(cockpit.group);
  scene.add(camera);

  let disposed = false;
  let frameCount = 0;
  let fpsWindowStartMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  let currentPitchRad = 0;

  const onContextLost = (e: Event) => {
    e.preventDefault();
    if (!disposed) {
      callbacks.onRenderModeResolved('fallback-2d');
      callbacks.onDegradeTo2D('context-lost');
    }
  };
  canvas.addEventListener('webglcontextlost', onContextLost, false);

  const resize = () => {
    if (disposed) return;
    const w = Math.max(280, container.clientWidth || 360);
    const h = Math.max(220, container.clientHeight || 320);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  return {
    renderFrame(state: DrillVisualState) {
      if (disposed) return;

      const speedKmh = state.speedKmh ?? 22;
      const isBraking = Boolean(state.isBraking);
      const speedRatio = Math.min(1, speedKmh / 28);

      // Update camera lateral position around left-lane center (-1.85 + right-seat +0.32)
      camera.position.x = -1.53 + state.lateralOffsetMeters;
      camera.position.y = 1.32 + Math.sin(state.elapsedSec * 11) * 0.004 * speedRatio;
      const targetPitch = isBraking && speedRatio < 0.25 ? -0.014 : 0;
      currentPitchRad += (targetPitch - currentPitchRad) * 0.16;
      camera.rotation.x = currentPitchRad;
      camera.rotation.y = -state.lateralOffsetMeters * 0.04;

      world.updateWorldProgress(-state.distanceToStopLineMeters, {
        isWarmup: state.scenarioTier === 'warmup',
        isTomare: state.checkpointType === 'tomare-stop-line',
      });
      world.actors.update({
        checkpointType: state.checkpointType,
        intersectionZ: 0,
        signalPhase: state.signalPhase,
        oncomingCarActive: state.oncomingCarActive,
        pedestrianActive: state.pedestrianActive,
        actorCycleProgress: state.actorCycleProgress,
      });

      cockpit.update({
        steerVisualRad: -state.lateralOffsetMeters * 0.45,
        wiperActive: state.wiperActive,
        signalArmed: state.signalArmed,
        speedKmh,
        isBraking,
        elapsedSec: state.elapsedSec,
      });

      renderer.render(scene, camera);

      // Rolling 2-second low-FPS monitor (< 15 FPS triggers graceful 2D fallback)
      frameCount += 1;
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsedWindow = now - fpsWindowStartMs;
      if (elapsedWindow >= 2000) {
        const fps = (frameCount * 1000) / elapsedWindow;
        frameCount = 0;
        fpsWindowStartMs = now;
        if (fps < 15 && state.elapsedSec > 1.5) {
          callbacks.onRenderModeResolved('fallback-2d');
          callbacks.onDegradeTo2D('low-fps');
        }
      }
    },
    resize,
    dispose() {
      if (disposed) return;
      disposed = true;
      canvas.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        if (obj instanceof Mesh) {
          const geom = obj.geometry as BufferGeometry | undefined;
          geom?.dispose();
          const mat = obj.material as Material | Material[] | undefined;
          const disposeMat = (m: Material) => {
            if ('map' in m && m.map && typeof (m.map as { dispose?: () => void }).dispose === 'function') {
              (m.map as { dispose: () => void }).dispose();
            }
            m.dispose();
          };
          if (Array.isArray(mat)) {
            mat.forEach(disposeMat);
          } else if (mat) {
            disposeMat(mat);
          }
        }
      });

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    },
  };
}
