import {
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from 'three';
import { createNavScreenTexture } from './proceduralTextures';

export interface RightSeatCockpitHandle {
  group: Group;
  update(params: {
    steerVisualRad: number;
    wiperActive: boolean;
    signalArmed: 'left' | 'right' | null;
    speedKmh: number;
    isBraking: boolean;
    elapsedSec: number;
  }): void;
}

export function createRightSeatCockpit(): RightSeatCockpitHandle {
  const group = new Group();

  // 1. Multi-layered Sculpted Dashboard (Right-seat driver at x = 0; passenger extends far LEFT to x = -1.42)
  const upperDashMat = new MeshLambertMaterial({ color: 0x1e293b });
  const lowerDashMat = new MeshLambertMaterial({ color: 0x0f172a });
  const trimMat = new MeshLambertMaterial({ color: 0x64748b });

  const upperDash = new Mesh(new BoxGeometry(2.04, 0.24, 0.56), upperDashMat);
  upperDash.position.set(-0.42, -0.49, -0.92);
  group.add(upperDash);

  const lowerDash = new Mesh(new BoxGeometry(2.04, 0.28, 0.42), lowerDashMat);
  lowerDash.position.set(-0.42, -0.68, -0.84);
  group.add(lowerDash);

  const metallicTrim = new Mesh(new BoxGeometry(1.98, 0.025, 0.03), trimMat);
  metallicTrim.position.set(-0.42, -0.48, -0.64);
  group.add(metallicTrim);

  // Arched Instrument Binnacle (儀表遮光罩) directly behind steering wheel (x = 0)
  const binnacleHood = new Mesh(new BoxGeometry(0.42, 0.19, 0.22), upperDashMat);
  binnacleHood.position.set(0, -0.23, -0.80);
  group.add(binnacleHood);

  // 2. Live Digital Instrument Cluster (CanvasTexture redrawn only on quantized state change)
  const clusterCanvas = document.createElement('canvas');
  clusterCanvas.width = 256;
  clusterCanvas.height = 128;
  const clusterCtx = clusterCanvas.getContext('2d')!;
  const clusterTex = new CanvasTexture(clusterCanvas);
  clusterTex.colorSpace = SRGBColorSpace;

  const clusterScreen = new Mesh(
    new PlaneGeometry(0.36, 0.155),
    new MeshBasicMaterial({ map: clusterTex }),
  );
  clusterScreen.position.set(0, -0.24, -0.685);
  group.add(clusterScreen);

  let lastClusterKey = '';
  const drawCluster = (
    speed: number,
    signalArmed: 'left' | 'right' | null,
    blinkOn: boolean,
    wiperActive: boolean,
    isBraking: boolean,
  ) => {
    const key = `${speed}|${signalArmed ?? 'none'}|${blinkOn ? 1 : 0}|${wiperActive ? 1 : 0}|${isBraking ? 1 : 0}`;
    if (key === lastClusterKey) return;
    lastClusterKey = key;

    clusterCtx.fillStyle = '#070d18';
    clusterCtx.fillRect(0, 0, 256, 128);
    clusterCtx.strokeStyle = '#1e293b';
    clusterCtx.lineWidth = 4;
    clusterCtx.strokeRect(3, 3, 250, 122);

    // Speed arc
    const ratio = Math.min(1, speed / 40);
    clusterCtx.strokeStyle = '#1e293b';
    clusterCtx.lineWidth = 8;
    clusterCtx.beginPath();
    clusterCtx.arc(128, 86, 48, Math.PI, 0, false);
    clusterCtx.stroke();

    clusterCtx.strokeStyle = isBraking ? '#ef4444' : '#38bdf8';
    clusterCtx.beginPath();
    clusterCtx.arc(128, 86, 48, Math.PI, Math.PI + Math.PI * ratio, false);
    clusterCtx.stroke();

    // Speed readout
    clusterCtx.fillStyle = '#f8fafc';
    clusterCtx.textAlign = 'center';
    clusterCtx.textBaseline = 'middle';
    clusterCtx.font = 'bold 40px sans-serif';
    clusterCtx.fillText(String(speed), 128, 76);
    clusterCtx.fillStyle = '#94a3b8';
    clusterCtx.font = 'bold 14px sans-serif';
    clusterCtx.fillText('km/h', 128, 106);

    // Gear / Brake badge
    clusterCtx.fillStyle = isBraking ? '#ef4444' : '#38bdf8';
    clusterCtx.font = 'bold 16px sans-serif';
    clusterCtx.fillText(isBraking ? 'STOP' : 'D', 128, 22);

    // Left / Right turn-signal arrows
    clusterCtx.font = 'bold 28px sans-serif';
    clusterCtx.fillStyle = signalArmed === 'left' && blinkOn ? '#22c55e' : '#1e293b';
    clusterCtx.fillText('◀', 36, 36);
    clusterCtx.fillStyle = signalArmed === 'right' && blinkOn ? '#22c55e' : '#1e293b';
    clusterCtx.fillText('▶', 220, 36);

    // Wiper indicator
    if (wiperActive) {
      clusterCtx.fillStyle = '#f59e0b';
      clusterCtx.font = 'bold 14px sans-serif';
      clusterCtx.fillText('WIPER', 44, 106);
    }

    clusterTex.needsUpdate = true;
  };
  drawCluster(22, null, false, false, false);

  // 3. Center Infotainment Screen (中控車機) to the LEFT of the right-seat driver
  const navBezel = new Mesh(new BoxGeometry(0.32, 0.21, 0.04), lowerDashMat);
  navBezel.position.set(-0.56, -0.31, -0.82);
  navBezel.rotation.y = 0.18;
  const navScreen = new Mesh(
    new PlaneGeometry(0.28, 0.17),
    new MeshBasicMaterial({ map: createNavScreenTexture() }),
  );
  navScreen.position.set(-0.556, -0.31, -0.798);
  navScreen.rotation.y = 0.18;
  group.add(navBezel, navScreen);

  // 4. Steering Column, 3-Spoke Steering Wheel & Animated 3D Stalks (centered at x = 0)
  const columnHousing = new Mesh(new CylinderGeometry(0.055, 0.065, 0.22, 12), lowerDashMat);
  columnHousing.rotation.x = Math.PI / 2 - 0.30;
  columnHousing.position.set(0, -0.36, -0.66);
  group.add(columnHousing);

  // Left Wiper Stalk (x = -0.15) & Right Turn-Signal Stalk (x = +0.15)
  const stalkMat = new MeshLambertMaterial({ color: 0x334155 });
  const stalkTipMat = new MeshBasicMaterial({ color: 0xcbd5e1 });

  const leftStalkPivot = new Group();
  leftStalkPivot.position.set(-0.05, -0.35, -0.64);
  const leftStalkArm = new Mesh(new CylinderGeometry(0.012, 0.01, 0.15, 8), stalkMat);
  leftStalkArm.rotation.z = Math.PI / 2;
  leftStalkArm.position.set(-0.075, 0, 0);
  const leftStalkTip = new Mesh(new CylinderGeometry(0.016, 0.014, 0.035, 8), stalkTipMat);
  leftStalkTip.rotation.z = Math.PI / 2;
  leftStalkTip.position.set(-0.145, 0, 0);
  leftStalkPivot.add(leftStalkArm, leftStalkTip);
  group.add(leftStalkPivot);

  const rightStalkPivot = new Group();
  rightStalkPivot.position.set(0.05, -0.35, -0.64);
  const rightStalkArm = new Mesh(new CylinderGeometry(0.01, 0.012, 0.15, 8), stalkMat);
  rightStalkArm.rotation.z = Math.PI / 2;
  rightStalkArm.position.set(0.075, 0, 0);
  const rightStalkTip = new Mesh(new CylinderGeometry(0.014, 0.016, 0.035, 8), stalkTipMat);
  rightStalkTip.rotation.z = Math.PI / 2;
  rightStalkTip.position.set(0.145, 0, 0);
  rightStalkPivot.add(rightStalkArm, rightStalkTip);
  group.add(rightStalkPivot);

  // 3-Spoke Steering Wheel
  const wheelGroup = new Group();
  wheelGroup.position.set(0, -0.34, -0.56);
  wheelGroup.rotation.x = -0.30;
  const wheelMat = new MeshLambertMaterial({ color: 0x0f172a });
  const rim = new Mesh(new TorusGeometry(0.185, 0.022, 10, 28), wheelMat);
  const hub = new Mesh(new CylinderGeometry(0.068, 0.068, 0.04, 16), wheelMat);
  hub.rotation.x = Math.PI / 2;
  const spokeLeft = new Mesh(new BoxGeometry(0.13, 0.032, 0.018), trimMat);
  spokeLeft.position.set(-0.11, -0.01, 0);
  const spokeRight = new Mesh(new BoxGeometry(0.13, 0.032, 0.018), trimMat);
  spokeRight.position.set(0.11, -0.01, 0);
  const spokeBottom = new Mesh(new BoxGeometry(0.036, 0.13, 0.018), trimMat);
  spokeBottom.position.set(0, -0.11, 0);
  wheelGroup.add(rim, hub, spokeLeft, spokeRight, spokeBottom);
  group.add(wheelGroup);

  // 5. Windshield Frame, Headliner, Rearview Mirror, Right Door Sill & Exterior Wing Mirrors
  const pillarMat = new MeshLambertMaterial({ color: 0x1e293b });
  const rightPillar = new Mesh(new BoxGeometry(0.085, 1.08, 0.11), pillarMat);
  rightPillar.position.set(0.54, 0.04, -0.72);
  rightPillar.rotation.z = 0.14;
  const leftPillar = new Mesh(new BoxGeometry(0.085, 1.08, 0.11), pillarMat);
  leftPillar.position.set(-1.34, 0.04, -0.80);
  leftPillar.rotation.z = -0.18;
  const headliner = new Mesh(new BoxGeometry(2.15, 0.12, 0.22), pillarMat);
  headliner.position.set(-0.4, 0.48, -0.68);
  const rightDoorSill = new Mesh(new BoxGeometry(0.12, 0.22, 0.85), lowerDashMat);
  rightDoorSill.position.set(0.58, -0.52, -0.45);
  group.add(rightPillar, leftPillar, headliner, rightDoorSill);

  // Interior Rearview Mirror mounted left of the right-seat driver
  const mirrorStem = new Mesh(new CylinderGeometry(0.012, 0.012, 0.10, 8), pillarMat);
  mirrorStem.position.set(-0.44, 0.40, -0.68);
  const mirrorCase = new Mesh(new BoxGeometry(0.24, 0.068, 0.028), lowerDashMat);
  mirrorCase.position.set(-0.44, 0.34, -0.66);
  mirrorCase.rotation.y = 0.22;
  const mirrorGlass = new Mesh(
    new PlaneGeometry(0.21, 0.05),
    new MeshBasicMaterial({ color: 0x7dd3fc }),
  );
  mirrorGlass.position.set(-0.436, 0.34, -0.644);
  mirrorGlass.rotation.y = 0.22;
  group.add(mirrorStem, mirrorCase, mirrorGlass);

  // Exterior Wing Mirrors (Left & Right)
  const bodyPaintMat = new MeshLambertMaterial({ color: 0x0284c7 });
  const rightWing = new Mesh(new BoxGeometry(0.16, 0.10, 0.10), bodyPaintMat);
  rightWing.position.set(0.66, -0.22, -0.92);
  const leftWing = new Mesh(new BoxGeometry(0.16, 0.10, 0.10), bodyPaintMat);
  leftWing.position.set(-1.44, -0.22, -1.00);
  group.add(rightWing, leftWing);

  // 6. Sculpted Compact Japanese Hood & Left Fender Corner Pole (コーナーポール)
  const hood = new Mesh(new BoxGeometry(1.92, 0.08, 1.38), bodyPaintMat);
  hood.position.set(-0.38, -0.46, -1.62);
  hood.rotation.x = 0.04;
  const ridgeLeft = new Mesh(new BoxGeometry(0.06, 0.025, 1.28), bodyPaintMat);
  ridgeLeft.position.set(-1.12, -0.41, -1.62);
  ridgeLeft.rotation.x = 0.04;
  const ridgeRight = new Mesh(new BoxGeometry(0.06, 0.025, 1.28), bodyPaintMat);
  ridgeRight.position.set(0.36, -0.41, -1.62);
  ridgeRight.rotation.x = 0.04;
  group.add(hood, ridgeLeft, ridgeRight);

  const cornerPoleShaft = new Mesh(
    new CylinderGeometry(0.012, 0.015, 0.28, 8),
    new MeshLambertMaterial({ color: 0xe2e8f0 }),
  );
  cornerPoleShaft.position.set(-1.22, -0.31, -2.26);
  const cornerPoleBeacon = new Mesh(
    new CylinderGeometry(0.024, 0.022, 0.06, 10),
    new MeshBasicMaterial({ color: 0xfacc15 }),
  );
  cornerPoleBeacon.position.set(-1.22, -0.15, -2.26);
  group.add(cornerPoleShaft, cornerPoleBeacon);

  // 7. Realistic Dual 3D Windshield Wipers
  const wiperMat = new MeshBasicMaterial({ color: 0x334155 });
  const wiperPivotLeft = new Group();
  wiperPivotLeft.position.set(-0.66, -0.37, -1.04);
  const blade1 = new Mesh(new BoxGeometry(0.018, 0.50, 0.014), wiperMat);
  blade1.position.set(0, 0.25, 0);
  wiperPivotLeft.add(blade1);
  wiperPivotLeft.rotation.z = 1.38;

  const wiperPivotRight = new Group();
  wiperPivotRight.position.set(0.02, -0.37, -1.04);
  const blade2 = new Mesh(new BoxGeometry(0.018, 0.50, 0.014), wiperMat);
  blade2.position.set(0, 0.25, 0);
  wiperPivotRight.add(blade2);
  wiperPivotRight.rotation.z = 1.38;

  group.add(wiperPivotLeft, wiperPivotRight);

  return {
    group,
    update({ steerVisualRad, wiperActive, signalArmed, speedKmh, isBraking, elapsedSec }) {
      wheelGroup.rotation.z = steerVisualRad;

      // Animate 3D stalks matching real Japanese RHD steering column mechanics
      rightStalkPivot.rotation.z =
        signalArmed === 'left' ? 0.26 : signalArmed === 'right' ? -0.26 : 0;
      leftStalkPivot.rotation.z = wiperActive ? 0.24 : 0;

      const blinkOn = Math.floor(elapsedSec * 3.2) % 2 === 0;
      drawCluster(Math.max(0, Math.round(speedKmh)), signalArmed, blinkOn, wiperActive, isBraking);

      if (wiperActive) {
        const angle = 0.22 + Math.abs(Math.sin(elapsedSec * 9.5)) * 1.16;
        wiperPivotLeft.rotation.z = angle;
        wiperPivotRight.rotation.z = angle;
      } else {
        wiperPivotLeft.rotation.z = 1.38;
        wiperPivotRight.rotation.z = 1.38;
      }
    },
  };
}
