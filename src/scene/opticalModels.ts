import * as THREE from 'three';
import { APERTURE_HALF_HEIGHT_CM, BENCH_HALF_LENGTH_CM, CM_TO_SCENE, OpticalElementType } from '../optics/opticsMath';

export const BENCH_TOP_Y = 0.52;
export const AXIS_Y = 2.95;

export interface BenchBuildResult {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Builds the composite extruded aluminum optical bench rail with calibrated ruler,
 * leveling feet, end caps, and principal optical axis guide rod.
 */
export function buildOpticalBench(
  rulerTexture: THREE.CanvasTexture,
  brushedMap: THREE.CanvasTexture,
  contactShadowTex: THREE.CanvasTexture
): BenchBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const benchLength = BENCH_HALF_LENGTH_CM * 2 * CM_TO_SCENE + 1.2; // ~18.2 units

  // Materials
  const railMat = new THREE.MeshStandardMaterial({
    color: 0x243044,
    metalness: 0.72,
    roughness: 0.34,
    roughnessMap: brushedMap,
  });
  const trimBrassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a34a,
    metalness: 0.88,
    roughness: 0.22,
  });
  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.08,
    roughness: 0.85,
  });
  const rulerMat = new THREE.MeshStandardMaterial({
    map: rulerTexture,
    color: 0xffffff,
    metalness: 0.35,
    roughness: 0.42,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const axisMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.5,
    roughness: 0.4,
    transparent: true,
    opacity: 0.45,
  });
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });

  disposables.push(railMat, trimBrassMat, darkRubberMat, rulerMat, axisMat, shadowMat);

  // 1. Extruded T-slot optical rail profile along X axis
  const shape = new THREE.Shape();
  const w = 0.58; // half width in Z
  const h = 0.34; // height
  shape.moveTo(-w, 0);
  shape.lineTo(w, 0);
  shape.lineTo(w, 0.1);
  shape.lineTo(w - 0.1, 0.13);
  shape.lineTo(w - 0.1, 0.22);
  shape.lineTo(w, 0.25);
  shape.lineTo(w, h);
  shape.lineTo(-w, h);
  shape.lineTo(-w, 0.25);
  shape.lineTo(-w + 0.1, 0.22);
  shape.lineTo(-w + 0.1, 0.13);
  shape.lineTo(-w, 0.1);
  shape.closePath();

  const railGeo = new THREE.ExtrudeGeometry(shape, {
    depth: benchLength,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    steps: 1,
  });
  // Rotate so extrusion depth runs along X from -benchLength/2 to +benchLength/2
  railGeo.rotateY(Math.PI / 2);
  railGeo.translate(-benchLength / 2, BENCH_TOP_Y - h, 0);
  disposables.push(railGeo);

  const railMesh = new THREE.Mesh(railGeo, railMat);
  railMesh.castShadow = true;
  railMesh.receiveShadow = true;
  group.add(railMesh);

  // 2. Calibrated Ruler Strip flush on top of rail
  const rulerGeo = new THREE.PlaneGeometry(BENCH_HALF_LENGTH_CM * 2 * CM_TO_SCENE, 0.72);
  rulerGeo.rotateX(-Math.PI / 2);
  disposables.push(rulerGeo);

  const rulerMesh = new THREE.Mesh(rulerGeo, rulerMat);
  rulerMesh.position.set(0, BENCH_TOP_Y + 0.022, 0);
  rulerMesh.receiveShadow = true;
  group.add(rulerMesh);

  // 3. Machined End Caps + Brass Locking Bolts (2 ends)
  const capGeo = new THREE.BoxGeometry(0.24, 0.44, 1.32);
  const boltGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.12, 6);
  boltGeo.rotateZ(Math.PI / 2);
  disposables.push(capGeo, boltGeo);

  [-1, 1].forEach((side) => {
    const cap = new THREE.Mesh(capGeo, darkRubberMat);
    cap.position.set(side * (benchLength / 2 + 0.12), BENCH_TOP_Y - h / 2, 0);
    cap.castShadow = true;
    group.add(cap);

    [-0.38, 0.38].forEach((zOff) => {
      const bolt = new THREE.Mesh(boltGeo, trimBrassMat);
      bolt.position.set(side * (benchLength / 2 + 0.25), BENCH_TOP_Y - h / 2, zOff);
      group.add(bolt);
    });
  });

  // 4. Four Leveled Pedestal Feet (grounding rail flush to y = 0)
  const footPadGeo = new THREE.CylinderGeometry(0.26, 0.32, 0.08, 24);
  const footStemGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16);
  const footCollarGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 16);
  const footShadowGeo = new THREE.PlaneGeometry(1.4, 1.4);
  footShadowGeo.rotateX(-Math.PI / 2);
  disposables.push(footPadGeo, footStemGeo, footCollarGeo, footShadowGeo);

  const footXs = [-benchLength * 0.42, benchLength * 0.42];
  const footZs = [-0.42, 0.42];
  for (const fx of footXs) {
    for (const fz of footZs) {
      const footGrp = new THREE.Group();
      footGrp.position.set(fx, 0, fz);

      const pad = new THREE.Mesh(footPadGeo, darkRubberMat);
      pad.position.y = 0.04;
      pad.castShadow = true;
      footGrp.add(pad);

      const stem = new THREE.Mesh(footStemGeo, railMat);
      stem.position.y = 0.13;
      footGrp.add(stem);

      const collar = new THREE.Mesh(footCollarGeo, trimBrassMat);
      collar.position.y = 0.16;
      footGrp.add(collar);

      const shadow = new THREE.Mesh(footShadowGeo, shadowMat);
      shadow.position.y = 0.015;
      footGrp.add(shadow);

      group.add(footGrp);
    }
  }

  // 5. Principal Optical Axis Thin Guide Line
  const axisGeo = new THREE.CylinderGeometry(0.012, 0.012, benchLength + 2.5, 8);
  axisGeo.rotateZ(Math.PI / 2);
  disposables.push(axisGeo);
  const axisMesh = new THREE.Mesh(axisGeo, axisMat);
  axisMesh.position.set(0, AXIS_Y, 0);
  group.add(axisMesh);

  return { group, disposables };
}

/**
 * Builds the composite optical element stand (carriage + pillar + gimbal ring)
 * and dynamically constructs the curved lens or mirror geometry from focalLengthCm.
 */
export function buildOpticalElementAssembly(
  type: OpticalElementType,
  focalLengthCm: number,
  isSoftwareGl: boolean,
  brushedMap: THREE.CanvasTexture
): BenchBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const R = APERTURE_HALF_HEIGHT_CM * CM_TO_SCENE; // 1.80 units radius

  const mountMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.3,
    roughnessMap: brushedMap,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a34a,
    metalness: 0.9,
    roughness: 0.22,
  });
  disposables.push(mountMat, brassMat);

  // 1. Center Carriage Base flush on bench top
  const baseGeo = new THREE.BoxGeometry(0.74, 0.24, 1.38);
  const pillarGeo = new THREE.CylinderGeometry(0.11, 0.14, AXIS_Y - R - BENCH_TOP_Y - 0.14, 20);
  const collarGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.12, 24);
  const ringGeo = new THREE.TorusGeometry(R + 0.07, 0.075, 16, 48);
  ringGeo.rotateY(Math.PI / 2); // Align ring aperture along X axis
  disposables.push(baseGeo, pillarGeo, collarGeo, ringGeo);

  const base = new THREE.Mesh(baseGeo, mountMat);
  base.position.set(0, BENCH_TOP_Y + 0.12, 0);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  const pillarHeight = AXIS_Y - R - BENCH_TOP_Y - 0.14;
  const pillar = new THREE.Mesh(pillarGeo, mountMat);
  pillar.position.set(0, BENCH_TOP_Y + 0.24 + pillarHeight / 2, 0);
  pillar.castShadow = true;
  group.add(pillar);

  const collar = new THREE.Mesh(collarGeo, brassMat);
  collar.position.set(0, BENCH_TOP_Y + 0.28, 0);
  group.add(collar);

  const gimbalRing = new THREE.Mesh(ringGeo, mountMat);
  gimbalRing.position.set(0, AXIS_Y, 0);
  gimbalRing.castShadow = true;
  group.add(gimbalRing);

  // Brass alignment pins at top/bottom of gimbal
  const pinGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 12);
  disposables.push(pinGeo);
  const topPin = new THREE.Mesh(pinGeo, brassMat);
  topPin.position.set(0, AXIS_Y + R + 0.13, 0);
  group.add(topPin);

  // Curvature factor derived physically from focal length (shorter f = stronger curvature)
  const fNorm = THREE.MathUtils.clamp((40 - focalLengthCm) / 30, 0.18, 1.0);
  const sagitta = 0.12 + fNorm * 0.28; // 0.17 to 0.40 units depth

  if (type === 'convex-lens' || type === 'concave-lens') {
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xdff5ff,
      metalness: 0.0,
      roughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.9,
      transparent: true,
      opacity: isSoftwareGl ? 0.42 : 1.0,
      ior: 1.54,
      thickness: 1.2,
      attenuationColor: new THREE.Color(0xbae6fd),
      attenuationDistance: 4.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
      depthWrite: !isSoftwareGl,
    });
    disposables.push(lensMat);

    // LatheGeometry rotates around Y; we rotate Z by -PI/2 so axis becomes X!
    const points: THREE.Vector2[] = [];
    const steps = 20;

    if (type === 'convex-lens') {
      const centerHalfThick = 0.06 + sagitta;
      const edgeHalfThick = 0.06;
      // Front face (top to edge, y = +halfThick -> 0)
      for (let i = 0; i <= steps; i++) {
        const t = i / steps; // 0 (center) to 1 (edge)
        const r = t * R;
        const xOff = edgeHalfThick + (centerHalfThick - edgeHalfThick) * (1 - t * t);
        points.push(new THREE.Vector2(r, xOff));
      }
      // Back face (edge back to center, y = -xOff)
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const r = t * R;
        const xOff = edgeHalfThick + (centerHalfThick - edgeHalfThick) * (1 - t * t);
        points.push(new THREE.Vector2(r, -xOff));
      }
    } else {
      // Biconcave lens: thinner at center, thicker at rim
      const centerHalfThick = 0.06;
      const edgeHalfThick = 0.06 + sagitta;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const r = t * R;
        const xOff = centerHalfThick + (edgeHalfThick - centerHalfThick) * (t * t);
        points.push(new THREE.Vector2(r, xOff));
      }
      for (let i = steps; i >= 0; i--) {
        const t = i / steps;
        const r = t * R;
        const xOff = centerHalfThick + (edgeHalfThick - centerHalfThick) * (t * t);
        points.push(new THREE.Vector2(r, -xOff));
      }
    }

    const lensGeo = new THREE.LatheGeometry(points, 48);
    lensGeo.rotateZ(-Math.PI / 2);
    lensGeo.computeVertexNormals();
    disposables.push(lensGeo);

    const lensMesh = new THREE.Mesh(lensGeo, lensMat);
    lensMesh.position.set(0, AXIS_Y, 0);
    lensMesh.renderOrder = 2;
    group.add(lensMesh);
  } else {
    // Concave or Convex Mirror
    // Front reflective face faces -X (object side!), opaque housing faces +X
    const mirrorSilverMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.96,
      roughness: 0.06,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    });
    const mirrorBackMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.35,
      roughness: 0.68,
    });
    disposables.push(mirrorSilverMat, mirrorBackMat);

    const steps = 22;
    const frontPoints: THREE.Vector2[] = [];
    const backPoints: THREE.Vector2[] = [];

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const r = t * R;
      // For concave mirror, rim curves toward -X (so y_lathe < 0 after rotateZ(-PI/2)? Let's check:
      // rotateZ(-PI/2): local (x, y, z) -> (y, -x, z). So positive y_lathe maps to +X, negative y_lathe maps to -X!
      const curveX =
        type === 'concave-mirror'
          ? -sagitta * (t * t) // center at 0, rim curves toward -X (toward object!)
          : sagitta * (t * t); // center at 0, rim curves toward +X (bulges toward object!)
      frontPoints.push(new THREE.Vector2(r, curveX));
      backPoints.push(new THREE.Vector2(r, curveX + 0.14));
    }

    // Reflective front shell (slightly offset -0.005 along X)
    const frontGeo = new THREE.LatheGeometry(frontPoints, 48);
    frontGeo.rotateZ(-Math.PI / 2);
    frontGeo.computeVertexNormals();
    disposables.push(frontGeo);

    const frontMesh = new THREE.Mesh(frontGeo, mirrorSilverMat);
    frontMesh.position.set(-0.005, AXIS_Y, 0);
    group.add(frontMesh);

    // Solid opaque backing shell with closed thickness
    const shellPts: THREE.Vector2[] = [
      ...frontPoints.map((p) => new THREE.Vector2(p.x, p.y + 0.015)),
      ...backPoints.slice().reverse(),
    ];
    const backGeo = new THREE.LatheGeometry(shellPts, 48);
    backGeo.rotateZ(-Math.PI / 2);
    backGeo.computeVertexNormals();
    disposables.push(backGeo);

    const backMesh = new THREE.Mesh(backGeo, mirrorBackMat);
    backMesh.position.set(0, AXIS_Y, 0);
    backMesh.castShadow = true;
    group.add(backMesh);

    // Brass rim accent on mirror edge
    const rimGeo = new THREE.TorusGeometry(R, 0.045, 12, 48);
    rimGeo.rotateY(Math.PI / 2);
    disposables.push(rimGeo);
    const rimMesh = new THREE.Mesh(rimGeo, brassMat);
    const rimX = type === 'concave-mirror' ? -sagitta : sagitta;
    rimMesh.position.set(rimX, AXIS_Y, 0);
    group.add(rimMesh);
  }

  return { group, disposables };
}

export interface SpecimenRig {
  root: THREE.Group;
  arrowGroup: THREE.Group;
  hitProxy: THREE.Mesh;
  updateHeight: (signedHeightCm: number) => void;
  setVirtualStyle: (isVirtual: boolean) => void;
  dispose: () => void;
}

/**
 * Builds a composite 3D Optical Specimen (rider carriage + locking screw + calibrated arrow/beacon)
 * that sits flush on the bench rail and scales its arrow vertically from AXIS_Y.
 */
export function buildSpecimenRig(
  variant: 'object' | 'image',
  brushedMap: THREE.CanvasTexture
): SpecimenRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const isObj = variant === 'object';
  const primaryColor = isObj ? 0xf59e0b : 0x38bdf8;
  const emissiveColor = isObj ? 0xb45309 : 0x0284c7;

  const carriageMat = new THREE.MeshStandardMaterial({
    color: isObj ? 0x334155 : 0x1e293b,
    metalness: 0.72,
    roughness: 0.35,
    roughnessMap: brushedMap,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a34a,
    metalness: 0.88,
    roughness: 0.25,
  });
  const shaftMat = new THREE.MeshStandardMaterial({
    color: primaryColor,
    emissive: emissiveColor,
    emissiveIntensity: 0.45,
    metalness: 0.25,
    roughness: 0.28,
    transparent: !isObj,
    opacity: 1.0,
  });
  const tipMat = new THREE.MeshStandardMaterial({
    color: isObj ? 0xfef3c7 : 0xe0f2fe,
    emissive: primaryColor,
    emissiveIntensity: 0.75,
    metalness: 0.1,
    roughness: 0.2,
    transparent: !isObj,
    opacity: 1.0,
  });

  disposables.push(carriageMat, brassMat, shaftMat, tipMat);

  // 1. Rider carriage sitting flush on bench top
  const sliderGeo = new THREE.BoxGeometry(0.56, 0.22, 1.24);
  const knobGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16);
  knobGeo.rotateX(Math.PI / 2);
  const supportPostGeo = new THREE.CylinderGeometry(0.05, 0.06, AXIS_Y - BENCH_TOP_Y - 0.2, 12);
  const collarGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.09, 16);
  disposables.push(sliderGeo, knobGeo, supportPostGeo, collarGeo);

  const slider = new THREE.Mesh(sliderGeo, carriageMat);
  slider.position.set(0, BENCH_TOP_Y + 0.11, 0);
  slider.castShadow = true;
  slider.receiveShadow = true;
  root.add(slider);

  const knob = new THREE.Mesh(knobGeo, brassMat);
  knob.position.set(0, BENCH_TOP_Y + 0.11, 0.68);
  root.add(knob);

  const postLen = AXIS_Y - BENCH_TOP_Y - 0.2;
  const supportPost = new THREE.Mesh(supportPostGeo, carriageMat);
  supportPost.position.set(0, BENCH_TOP_Y + 0.22 + postLen / 2, 0);
  root.add(supportPost);

  const axisCollar = new THREE.Mesh(collarGeo, brassMat);
  axisCollar.position.set(0, AXIS_Y, 0);
  root.add(axisCollar);

  // 2. Optical Arrow Group pivoted at (0, AXIS_Y, 0)
  const arrowGroup = new THREE.Group();
  arrowGroup.position.set(0, AXIS_Y, 0);
  root.add(arrowGroup);

  // Unit-length shaft + cone head + base ring
  const shaftGeo = new THREE.CylinderGeometry(0.055, 0.055, 1, 16);
  shaftGeo.translate(0, 0.5, 0); // goes from y=0 to y=1
  const coneGeo = new THREE.ConeGeometry(0.16, 0.34, 20);
  const baseRingGeo = new THREE.TorusGeometry(0.09, 0.025, 10, 24);
  baseRingGeo.rotateX(Math.PI / 2);
  disposables.push(shaftGeo, coneGeo, baseRingGeo);

  const shaftMesh = new THREE.Mesh(shaftGeo, shaftMat);
  const coneMesh = new THREE.Mesh(coneGeo, tipMat);
  const baseRing = new THREE.Mesh(baseRingGeo, brassMat);
  arrowGroup.add(shaftMesh, coneMesh, baseRing);

  // 3. Invisible raycast hit proxy for smooth dragging
  const hitGeo = new THREE.BoxGeometry(1.1, 3.6, 1.4);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  disposables.push(hitGeo, hitMat);
  const hitProxy = new THREE.Mesh(hitGeo, hitMat);
  hitProxy.position.set(0, BENCH_TOP_Y + 1.8, 0);
  root.add(hitProxy);

  const updateHeight = (signedHeightCm: number) => {
    const clampedCm = THREE.MathUtils.clamp(signedHeightCm, -22, 22);
    const sign = clampedCm >= 0 ? 1 : -1;
    const totalSceneLen = Math.max(0.32, Math.abs(clampedCm) * CM_TO_SCENE);
    const coneH = Math.min(0.34, totalSceneLen * 0.42);
    const shaftLen = Math.max(0.06, totalSceneLen - coneH);

    shaftMesh.scale.set(1, shaftLen, 1);
    shaftMesh.position.y = 0;
    coneMesh.scale.set(1, coneH / 0.34, 1);
    coneMesh.position.y = shaftLen + coneH / 2;

    arrowGroup.scale.y = sign;
  };

  const setVirtualStyle = (isVirtual: boolean) => {
    shaftMat.opacity = isVirtual ? 0.48 : 0.96;
    tipMat.opacity = isVirtual ? 0.55 : 0.98;
    shaftMat.wireframe = false;
    slider.visible = !isVirtual;
    knob.visible = !isVirtual;
    supportPost.visible = !isVirtual;
  };

  const dispose = () => {
    disposables.forEach((d) => d.dispose());
  };

  return { root, arrowGroup, hitProxy, updateHeight, setVirtualStyle, dispose };
}

/**
 * Builds a frosted ground-glass viewing screen carriage for catching real images.
 */
export function buildViewingScreen(brushedMap: THREE.CanvasTexture): BenchBuildResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.72,
    roughness: 0.34,
    roughnessMap: brushedMap,
  });
  const screenGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.05,
    roughness: 0.85,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  disposables.push(frameMat, screenGlassMat);

  const baseGeo = new THREE.BoxGeometry(0.36, 0.18, 1.24);
  const stemGeo = new THREE.CylinderGeometry(0.04, 0.05, 0.85, 12);
  const paneGeo = new THREE.PlaneGeometry(2.6, 3.1);
  paneGeo.rotateY(Math.PI / 2);

  const borderVertGeo = new THREE.BoxGeometry(0.05, 3.14, 0.05);
  disposables.push(baseGeo, stemGeo, paneGeo, borderVertGeo);

  const base = new THREE.Mesh(baseGeo, frameMat);
  base.position.set(0.08, BENCH_TOP_Y + 0.09, 0);
  group.add(base);

  const stem = new THREE.Mesh(stemGeo, frameMat);
  stem.position.set(0.08, BENCH_TOP_Y + 0.6, 0);
  group.add(stem);

  const pane = new THREE.Mesh(paneGeo, screenGlassMat);
  pane.position.set(0.08, AXIS_Y, 0);
  pane.renderOrder = 3;
  group.add(pane);

  [-1.32, 1.32].forEach((z) => {
    const v = new THREE.Mesh(borderVertGeo, frameMat);
    v.position.set(0.08, AXIS_Y, z);
    group.add(v);
  });

  return { group, disposables };
}
