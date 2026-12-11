import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
} from 'three';
import type { CheckpointType, SignalPhaseKeyframe } from '../domain/types';
import { createArrowLensTexture, createTomareSignTexture } from './proceduralTextures';

export interface TrafficActorsHandle {
  group: Group;
  update(params: {
    checkpointType: CheckpointType;
    intersectionZ: number;
    signalPhase: SignalPhaseKeyframe | null;
    oncomingCarActive: boolean;
    pedestrianActive: boolean;
    actorCycleProgress: number;
  }): void;
}

export function createTrafficActors(): TrafficActorsHandle {
  const group = new Group();

  // 1. Japanese Horizontal Two-Row Traffic Light Assembly (綠左・黃中・紅右 + 下排左直右綠箭頭)
  const signalRoot = new Group();
  const poleMat = new MeshLambertMaterial({ color: 0x94a3b8 });
  const housingMat = new MeshLambertMaterial({ color: 0x1e293b });
  const visorMat = new MeshLambertMaterial({ color: 0x0f172a });

  const pole = new Mesh(new CylinderGeometry(0.08, 0.10, 5.2, 10), poleMat);
  pole.position.set(-4.2, 2.6, 0);
  const arm = new Mesh(new BoxGeometry(3.4, 0.11, 0.11), poleMat);
  arm.position.set(-2.5, 4.7, 0);
  const topBox = new Mesh(new BoxGeometry(1.65, 0.54, 0.26), housingMat);
  topBox.position.set(-1.5, 4.7, 0);
  const arrowBox = new Mesh(new BoxGeometry(1.45, 0.44, 0.24), housingMat);
  arrowBox.position.set(-1.5, 4.18, 0);

  const greenBulbMat = new MeshBasicMaterial({ color: 0x1e293b });
  const yellowBulbMat = new MeshBasicMaterial({ color: 0x1e293b });
  const redBulbMat = new MeshBasicMaterial({ color: 0x1e293b });

  const bulbGeo = new CylinderGeometry(0.16, 0.16, 0.06, 16);
  const visorGeo = new BoxGeometry(0.34, 0.06, 0.18);

  const makeTopBulb = (x: number, mat: MeshBasicMaterial) => {
    const bulb = new Mesh(bulbGeo, mat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(x, 4.7, 0.14);
    const visor = new Mesh(visorGeo, visorMat);
    visor.position.set(x, 4.88, 0.20);
    return [bulb, visor];
  };

  const [greenBulb, greenVisor] = makeTopBulb(-2.0, greenBulbMat);
  const [yellowBulb, yellowVisor] = makeTopBulb(-1.5, yellowBulbMat);
  const [redBulb, redVisor] = makeTopBulb(-1.0, redBulbMat);

  const leftArrowMat = new MeshBasicMaterial({
    color: 0x14332a,
    map: createArrowLensTexture('left'),
  });
  const straightArrowMat = new MeshBasicMaterial({
    color: 0x14332a,
    map: createArrowLensTexture('straight'),
  });
  const rightArrowMat = new MeshBasicMaterial({
    color: 0x14332a,
    map: createArrowLensTexture('right'),
  });

  const arrowLensGeo = new PlaneGeometry(0.30, 0.30);
  const leftArrowMesh = new Mesh(arrowLensGeo, leftArrowMat);
  leftArrowMesh.position.set(-1.92, 4.18, 0.13);
  const straightArrowMesh = new Mesh(arrowLensGeo, straightArrowMat);
  straightArrowMesh.position.set(-1.5, 4.18, 0.13);
  const rightArrowMesh = new Mesh(arrowLensGeo, rightArrowMat);
  rightArrowMesh.position.set(-1.08, 4.18, 0.13);

  signalRoot.add(
    pole,
    arm,
    topBox,
    arrowBox,
    greenBulb,
    greenVisor,
    yellowBulb,
    yellowVisor,
    redBulb,
    redVisor,
    leftArrowMesh,
    straightArrowMesh,
    rightArrowMesh,
  );
  group.add(signalRoot);

  // 2. Japanese Red Inverted Triangle 止まれ (STOP) Sign Post on left curb
  const tomareGroup = new Group();
  const signPost = new Mesh(new CylinderGeometry(0.05, 0.05, 2.6, 8), poleMat);
  signPost.position.set(-3.95, 1.3, 0);
  const signFace = new Mesh(
    new PlaneGeometry(0.95, 0.95),
    new MeshBasicMaterial({ map: createTomareSignTexture(), transparent: true }),
  );
  signFace.position.set(-3.95, 2.48, 0.06);
  tomareGroup.add(signPost, signFace);
  group.add(tomareGroup);

  // 3. Detailed Low-Poly Oncoming Japanese Sedan (travels in RIGHT oncoming lane x = +1.85)
  const oncomingCar = new Group();
  const carPaintMat = new MeshLambertMaterial({ color: 0xea580c });
  const cabinGlassMat = new MeshLambertMaterial({ color: 0x1e293b });
  const wheelMat = new MeshLambertMaterial({ color: 0x0f172a });

  const carLower = new Mesh(new BoxGeometry(1.72, 0.62, 3.65), carPaintMat);
  carLower.position.y = 0.46;
  const carCabin = new Mesh(new BoxGeometry(1.48, 0.54, 1.92), cabinGlassMat);
  carCabin.position.set(0, 1.02, -0.1);
  const headlightMat = new MeshBasicMaterial({ color: 0xfef08a });
  const hlLeft = new Mesh(new BoxGeometry(0.32, 0.16, 0.08), headlightMat);
  hlLeft.position.set(-0.56, 0.48, 1.84);
  const hlRight = new Mesh(new BoxGeometry(0.32, 0.16, 0.08), headlightMat);
  hlRight.position.set(0.56, 0.48, 1.84);
  const plate = new Mesh(
    new BoxGeometry(0.36, 0.16, 0.04),
    new MeshBasicMaterial({ color: 0xf8fafc }),
  );
  plate.position.set(0, 0.34, 1.84);

  const wheelGeo = new CylinderGeometry(0.30, 0.30, 0.22, 12);
  for (const [wx, wz] of [
    [-0.84, 1.12],
    [0.84, 1.12],
    [-0.84, -1.12],
    [0.84, -1.12],
  ]) {
    const w = new Mesh(wheelGeo, wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(wx, 0.30, wz);
    oncomingCar.add(w);
  }
  oncomingCar.add(carLower, carCabin, hlLeft, hlRight, plate);
  group.add(oncomingCar);

  // 4. Articulated Crossing Pedestrian
  const pedestrian = new Group();
  const pedTorso = new Mesh(
    new BoxGeometry(0.42, 0.62, 0.24),
    new MeshLambertMaterial({ color: 0x0ea5e9 }),
  );
  pedTorso.position.y = 1.05;
  const pedHead = new Mesh(
    new BoxGeometry(0.26, 0.26, 0.26),
    new MeshLambertMaterial({ color: 0xfde68a }),
  );
  pedHead.position.y = 1.54;
  const legMat = new MeshLambertMaterial({ color: 0x1e293b });
  const leftLeg = new Mesh(new BoxGeometry(0.15, 0.68, 0.16), legMat);
  leftLeg.position.set(-0.11, 0.36, 0);
  const rightLeg = new Mesh(new BoxGeometry(0.15, 0.68, 0.16), legMat);
  rightLeg.position.set(0.11, 0.36, 0);
  pedestrian.add(pedTorso, pedHead, leftLeg, rightLeg);
  group.add(pedestrian);

  return {
    group,
    update({
      checkpointType,
      intersectionZ,
      signalPhase,
      oncomingCarActive,
      pedestrianActive,
      actorCycleProgress,
    }) {
      const isTomare = checkpointType === 'tomare-stop-line';
      tomareGroup.visible = isTomare;
      tomareGroup.position.z = intersectionZ;

      const showSignal = Boolean(signalPhase && signalPhase.mainLight !== 'off');
      signalRoot.visible = showSignal;
      signalRoot.position.z = intersectionZ - 8;

      if (signalPhase) {
        greenBulbMat.color.setHex(signalPhase.mainLight === 'green' ? 0x10b981 : 0x1e293b);
        yellowBulbMat.color.setHex(signalPhase.mainLight === 'yellow' ? 0xf59e0b : 0x1e293b);
        redBulbMat.color.setHex(signalPhase.mainLight === 'red' ? 0xef4444 : 0x1e293b);

        leftArrowMat.color.setHex(signalPhase.activeArrows.includes('left') ? 0x22c55e : 0x14332a);
        straightArrowMat.color.setHex(
          signalPhase.activeArrows.includes('straight') ? 0x22c55e : 0x14332a,
        );
        rightArrowMat.color.setHex(
          signalPhase.activeArrows.includes('right') ? 0x22c55e : 0x14332a,
        );
      }

      oncomingCar.visible = oncomingCarActive;
      if (oncomingCarActive) {
        oncomingCar.position.set(1.85, 0, intersectionZ - 26 + actorCycleProgress * 28);
      }

      pedestrian.visible = pedestrianActive;
      if (pedestrianActive) {
        pedestrian.position.set(-4.5 + actorCycleProgress * 3.8, 0, intersectionZ - 1.5);
        const stride = Math.sin(actorCycleProgress * Math.PI * 10) * 0.45;
        leftLeg.rotation.x = stride;
        rightLeg.rotation.x = -stride;
      }
    },
  };
}
