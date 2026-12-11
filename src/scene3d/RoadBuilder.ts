import {
  BoxGeometry,
  Color,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SphereGeometry,
} from 'three';
import { createTrafficActors, type TrafficActorsHandle } from './TrafficActors';
import {
  createAsphaltTexture,
  createBuildingFacadeTexture,
  createCrosswalkDiamondTexture,
  createOverheadBlueSignTexture,
  createShopSignTexture,
  createTomareRoadDecalTexture,
} from './proceduralTextures';

export interface RoadWorldHandle {
  group: Group;
  actors: TrafficActorsHandle;
  updateWorldProgress(
    distanceToStopLineMeters: number,
    options?: { isWarmup?: boolean; isTomare?: boolean },
  ): void;
}

export function createRoadWorld(): RoadWorldHandle {
  const group = new Group();

  // 1. Daylight Urban Ground Plane
  const ground = new Mesh(
    new PlaneGeometry(120, 200),
    new MeshLambertMaterial({ color: 0x94a3b8 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, -45);
  group.add(ground);

  // 2. Textured Japanese Asphalt Main Road & Cross-Street
  const asphaltTexMain = createAsphaltTexture(2, 24);
  const mainRoadMat = new MeshLambertMaterial({ map: asphaltTexMain });
  const mainRoad = new Mesh(new PlaneGeometry(7.6, 165), mainRoadMat);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0, -45);
  group.add(mainRoad);

  const asphaltTexCross = createAsphaltTexture(12, 2);
  const crossRoad = new Mesh(
    new PlaneGeometry(68, 8.6),
    new MeshLambertMaterial({ map: asphaltTexCross }),
  );
  crossRoad.rotation.x = -Math.PI / 2;
  crossRoad.position.set(0, 0.004, -4.3);
  group.add(crossRoad);

  // 3. Raised Concrete Sidewalks (Left & Right, with gap at cross-street z = -9..+0.5)
  const sidewalkMat = new MeshLambertMaterial({ color: 0xcbd5e1 });
  const curbMat = new MeshLambertMaterial({ color: 0x94a3b8 });
  const sidewalkSegments = [
    { x: -7.1, z: 34, len: 67 },
    { x: 7.1, z: 34, len: 67 },
    { x: -7.1, z: -42, len: 66 },
    { x: 7.1, z: -42, len: 66 },
  ];
  for (const seg of sidewalkSegments) {
    const sw = new Mesh(new BoxGeometry(6.6, 0.14, seg.len), sidewalkMat);
    sw.position.set(seg.x, 0.06, seg.z);
    const curbX = seg.x < 0 ? -3.82 : 3.82;
    const curb = new Mesh(new BoxGeometry(0.16, 0.16, seg.len), curbMat);
    curb.position.set(curbX, 0.07, seg.z);
    group.add(sw, curb);
  }

  // 4. Crisp Japanese Road Markings (Outer edge lines, Orange centerline, Stop line, Crosswalks, Diamonds)
  const whiteLineMat = new MeshBasicMaterial({ color: 0xf8fafc });
  for (const xEdge of [-3.55, 3.55]) {
    const southEdge = new Mesh(new PlaneGeometry(0.14, 66), whiteLineMat);
    southEdge.rotation.x = -Math.PI / 2;
    southEdge.position.set(xEdge, 0.013, 33.5);
    const northEdge = new Mesh(new PlaneGeometry(0.14, 66), whiteLineMat);
    northEdge.rotation.x = -Math.PI / 2;
    northEdge.position.set(xEdge, 0.013, -42);
    group.add(southEdge, northEdge);
  }

  const centerLineMat = new MeshBasicMaterial({ color: 0xf59e0b });
  const southCenter = new Mesh(new PlaneGeometry(0.16, 65), centerLineMat);
  southCenter.rotation.x = -Math.PI / 2;
  southCenter.position.set(0, 0.014, 33);
  const northCenter = new Mesh(new PlaneGeometry(0.16, 65), centerLineMat);
  northCenter.rotation.x = -Math.PI / 2;
  northCenter.position.set(0, 0.014, -42);
  group.add(southCenter, northCenter);

  // Stop line on LEFT lane ONLY (x = -3.5 to -0.15)
  const stopLine = new Mesh(new PlaneGeometry(3.3, 0.45), whiteLineMat);
  stopLine.rotation.x = -Math.PI / 2;
  stopLine.position.set(-1.8, 0.015, 0);
  group.add(stopLine);

  // Road Surface "止まれ" Paint Decal (visible during tomare-stop-line checkpoints)
  const tomareRoadDecal = new Mesh(
    new PlaneGeometry(1.5, 3.2),
    new MeshBasicMaterial({ map: createTomareRoadDecalTexture(), transparent: true }),
  );
  tomareRoadDecal.rotation.x = -Math.PI / 2;
  tomareRoadDecal.position.set(-1.85, 0.016, 2.5);
  group.add(tomareRoadDecal);

  // Crosswalk Ahead White Diamonds (横断歩道あり ◇)
  const diamondTex = createCrosswalkDiamondTexture();
  const diamondMat = new MeshBasicMaterial({ map: diamondTex, transparent: true });
  for (const zDiamond of [11, 23]) {
    const diamond = new Mesh(new PlaneGeometry(1.15, 2.3), diamondMat);
    diamond.rotation.x = -Math.PI / 2;
    diamond.position.set(-1.85, 0.015, zDiamond);
    group.add(diamond);
  }

  // Subtle Left-lane cyan spatial guidance markers
  const guideGeom = new PlaneGeometry(0.42, 1.4);
  const guideMat = new MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 });
  const guideInstanced = new InstancedMesh(guideGeom, guideMat, 12);
  const dummyMat = new Matrix4();
  const rotX = new Matrix4().makeRotationX(-Math.PI / 2);
  for (let i = 0; i < 12; i++) {
    const zPos = 50 - i * 8;
    const trans = new Matrix4().makeTranslation(-1.85, 0.015, zPos);
    dummyMat.multiplyMatrices(trans, rotX);
    guideInstanced.setMatrixAt(i, dummyMat);
  }
  guideInstanced.instanceMatrix.needsUpdate = true;
  group.add(guideInstanced);

  // Crosswalk zebra stripes (near z=-1.4 and far z=-7.4) -> 1 draw call
  const stripeGeom = new PlaneGeometry(0.46, 2.2);
  const crosswalk = new InstancedMesh(stripeGeom, whiteLineMat, 16);
  for (let row = 0; row < 2; row++) {
    const zCross = row === 0 ? -1.4 : -7.4;
    for (let i = 0; i < 8; i++) {
      const xPos = -3.1 + i * 0.9;
      const trans = new Matrix4().makeTranslation(xPos, 0.017, zCross);
      dummyMat.multiplyMatrices(trans, rotX);
      crosswalk.setMatrixAt(row * 8 + i, dummyMat);
    }
  }
  crosswalk.instanceMatrix.needsUpdate = true;
  group.add(crosswalk);

  // 5. Urban Cityscape Group (Buildings, Konbini, Shop Signs, Streetlamps, Trees, Overhead Blue Sign)
  const urbanGroup = new Group();
  group.add(urbanGroup);

  const commBldgMat = new MeshLambertMaterial({ map: createBuildingFacadeTexture('commercial') });
  const resBldgMat = new MeshLambertMaterial({ map: createBuildingFacadeTexture('residential') });
  const bldgGeom = new BoxGeometry(6.0, 7.5, 7.0);
  const commBuildings = new InstancedMesh(bldgGeom, commBldgMat, 10);
  const resBuildings = new InstancedMesh(bldgGeom, resBldgMat, 10);

  const commTints = [0xf8fafc, 0xe2e8f0, 0xdbeafe, 0xf1f5f9];
  const resTints = [0xfef3c7, 0xf5f5f4, 0xfde68a, 0xe7e5e4];
  let commIdx = 0;
  let resIdx = 0;

  for (let i = 0; i < 20; i++) {
    const isLeft = i % 2 === 0;
    const row = Math.floor(i / 2);
    const rawZ = 44 - row * 11.5;
    // Leave clean gap around cross-street z = -11..+3
    const adjustedZ = rawZ <= 3 && rawZ >= -11 ? rawZ - 17 : rawZ;
    // Leave corner slot at left z ~ 6.5 for the Konbini convenience store
    if (isLeft && Math.abs(adjustedZ - 6.5) < 4) {
      const farZ = -58 - row * 3;
      const hScale = 1.0 + (i % 3) * 0.45;
      const scaleM = new Matrix4().makeScale(1, hScale, 1);
      const transM = new Matrix4().makeTranslation(-8.6, (7.5 * hScale) / 2, farZ);
      dummyMat.multiplyMatrices(transM, scaleM);
      commBuildings.setMatrixAt(commIdx, dummyMat);
      commBuildings.setColorAt(commIdx, new Color(commTints[commIdx % commTints.length]));
      commIdx++;
      continue;
    }

    const xPos = isLeft ? -8.6 : 8.6;
    const hScale = 0.8 + ((i * 37) % 11) * 0.12;
    const scaleM = new Matrix4().makeScale(1, hScale, 1);
    const transM = new Matrix4().makeTranslation(xPos, (7.5 * hScale) / 2, adjustedZ);
    dummyMat.multiplyMatrices(transM, scaleM);

    if (i % 3 === 0 && resIdx < 10) {
      resBuildings.setMatrixAt(resIdx, dummyMat);
      resBuildings.setColorAt(resIdx, new Color(resTints[resIdx % resTints.length]));
      resIdx++;
    } else if (commIdx < 10) {
      commBuildings.setMatrixAt(commIdx, dummyMat);
      commBuildings.setColorAt(commIdx, new Color(commTints[commIdx % commTints.length]));
      commIdx++;
    } else if (resIdx < 10) {
      resBuildings.setMatrixAt(resIdx, dummyMat);
      resBuildings.setColorAt(resIdx, new Color(resTints[resIdx % resTints.length]));
      resIdx++;
    }
  }
  commBuildings.count = commIdx;
  resBuildings.count = resIdx;
  commBuildings.instanceMatrix.needsUpdate = true;
  resBuildings.instanceMatrix.needsUpdate = true;
  if (commBuildings.instanceColor) commBuildings.instanceColor.needsUpdate = true;
  if (resBuildings.instanceColor) resBuildings.instanceColor.needsUpdate = true;
  urbanGroup.add(commBuildings, resBuildings);

  // Corner Japanese Convenience Store (コンビニ) at x = -7.6, z = 6.5
  const konbiniBody = new Mesh(
    new BoxGeometry(5.6, 3.3, 6.2),
    new MeshLambertMaterial({ color: 0xf8fafc }),
  );
  konbiniBody.position.set(-7.6, 1.65, 6.5);
  const konbiniGlass = new Mesh(
    new PlaneGeometry(4.8, 2.0),
    new MeshBasicMaterial({ color: 0xbae6fd }),
  );
  konbiniGlass.rotation.y = Math.PI / 2;
  konbiniGlass.position.set(-4.79, 1.3, 6.5);
  const fasciaOrange = new Mesh(
    new BoxGeometry(0.18, 0.3, 6.3),
    new MeshBasicMaterial({ color: 0xf97316 }),
  );
  fasciaOrange.position.set(-4.75, 2.95, 6.5);
  const fasciaGreen = new Mesh(
    new BoxGeometry(0.18, 0.3, 6.3),
    new MeshBasicMaterial({ color: 0x16a34a }),
  );
  fasciaGreen.position.set(-4.75, 2.62, 6.5);
  urbanGroup.add(konbiniBody, konbiniGlass, fasciaOrange, fasciaGreen);

  // Vertical Japanese Street Shop Signs (突出看板)
  const signTex1 = createShopSignTexture(['P', '駐', '車', '場'], '#0284c7', '#ffffff');
  const signTex2 = createShopSignTexture(['薬', '局', '・', '店'], '#16a34a', '#ffffff');
  const signGeo = new BoxGeometry(0.14, 2.2, 0.75);
  const signPositions = [
    { x: -4.9, y: 3.4, z: 18, tex: signTex1 },
    { x: 4.9, y: 3.6, z: 15, tex: signTex2 },
    { x: -4.9, y: 3.5, z: -18, tex: signTex2 },
    { x: 4.9, y: 3.4, z: -20, tex: signTex1 },
  ];
  for (const sp of signPositions) {
    const signMesh = new Mesh(signGeo, new MeshBasicMaterial({ map: sp.tex }));
    signMesh.position.set(sp.x, sp.y, sp.z);
    urbanGroup.add(signMesh);
  }

  // Japanese Streetlamps & Street Trees (Instanced)
  const lampPoleGeo = new CylinderGeometry(0.06, 0.08, 4.8, 6);
  const lampPoleMat = new MeshLambertMaterial({ color: 0x64748b });
  const lampPoles = new InstancedMesh(lampPoleGeo, lampPoleMat, 10);
  const treeTrunkGeo = new CylinderGeometry(0.12, 0.16, 1.8, 6);
  const treeTrunkMat = new MeshLambertMaterial({ color: 0x78350f });
  const treeTrunks = new InstancedMesh(treeTrunkGeo, treeTrunkMat, 10);
  const foliageGeo = new SphereGeometry(0.95, 8, 6);
  const foliageMat = new MeshLambertMaterial({ color: 0x15803d });
  const treeFoliage = new InstancedMesh(foliageGeo, foliageMat, 10);

  const treeZs = [32, 20, 10, -14, -28];
  let idx = 0;
  for (const tz of treeZs) {
    for (const side of [-1, 1]) {
      const lampX = side * 4.15;
      const treeX = side * 4.55;
      dummyMat.makeTranslation(lampX, 2.4, tz + 3);
      lampPoles.setMatrixAt(idx, dummyMat);
      dummyMat.makeTranslation(treeX, 0.9, tz);
      treeTrunks.setMatrixAt(idx, dummyMat);
      dummyMat.makeTranslation(treeX, 2.35, tz);
      treeFoliage.setMatrixAt(idx, dummyMat);
      idx++;
    }
  }
  lampPoles.instanceMatrix.needsUpdate = true;
  treeTrunks.instanceMatrix.needsUpdate = true;
  treeFoliage.instanceMatrix.needsUpdate = true;
  urbanGroup.add(lampPoles, treeTrunks, treeFoliage);

  // White Japanese Corner Guardrails near crosswalks
  const guardMat = new MeshLambertMaterial({ color: 0xf8fafc });
  for (const gx of [-3.95, 3.95]) {
    const gr = new Mesh(new BoxGeometry(0.1, 0.75, 4.2), guardMat);
    gr.position.set(gx, 0.45, 2.4);
    urbanGroup.add(gr);
  }

  // Overhead Japanese Blue Direction Sign Gantry (青看) spanning left lane at z = 16
  const gantryPole = new Mesh(new CylinderGeometry(0.1, 0.12, 5.4, 8), lampPoleMat);
  gantryPole.position.set(-4.3, 2.7, 16);
  const gantryArm = new Mesh(new BoxGeometry(4.2, 0.14, 0.14), lampPoleMat);
  gantryArm.position.set(-2.2, 5.1, 16);
  const blueSignBoard = new Mesh(
    new BoxGeometry(2.6, 1.05, 0.12),
    new MeshBasicMaterial({ map: createOverheadBlueSignTexture() }),
  );
  blueSignBoard.position.set(-1.8, 4.95, 16);
  urbanGroup.add(gantryPole, gantryArm, blueSignBoard);

  // 6. Warmup Driving School Course Group (自動車教習所 pylons & perimeter)
  const warmupGroup = new Group();
  warmupGroup.visible = false;
  group.add(warmupGroup);

  const coneGeo = new CylinderGeometry(0.06, 0.22, 0.65, 8);
  const coneMat = new MeshLambertMaterial({ color: 0xf97316 });
  const cones = new InstancedMesh(coneGeo, coneMat, 16);
  for (let i = 0; i < 16; i++) {
    const isLeft = i % 2 === 0;
    const row = Math.floor(i / 2);
    const zCone = 34 - row * 5.2;
    const xCone = isLeft ? -3.85 : 3.85;
    dummyMat.makeTranslation(xCone, 0.34, zCone);
    cones.setMatrixAt(i, dummyMat);
  }
  cones.instanceMatrix.needsUpdate = true;
  warmupGroup.add(cones);

  const schoolWallMat = new MeshLambertMaterial({ color: 0xe2e8f0 });
  const leftWall = new Mesh(new BoxGeometry(0.3, 1.2, 90), schoolWallMat);
  leftWall.position.set(-9.5, 0.6, 5);
  const rightWall = new Mesh(new BoxGeometry(0.3, 1.2, 90), schoolWallMat);
  rightWall.position.set(9.5, 0.6, 5);
  warmupGroup.add(leftWall, rightWall);

  const actors = createTrafficActors();
  group.add(actors.group);

  return {
    group,
    actors,
    updateWorldProgress(distanceToStopLineMeters: number, options) {
      group.position.z = distanceToStopLineMeters;
      actors.group.position.z = 0;

      const isWarmup = Boolean(options?.isWarmup);
      urbanGroup.visible = !isWarmup;
      warmupGroup.visible = isWarmup;
      tomareRoadDecal.visible = Boolean(options?.isTomare);
    },
  };
}
