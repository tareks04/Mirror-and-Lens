import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BENCH_HALF_LENGTH_CM,
  CM_TO_SCENE,
  OpticsParams,
  OpticsResult,
  Vec3Tuple,
} from '../optics/opticsMath';
import { Language, TRANSLATIONS } from '../optics/i18n';
import {
  createBadgeTexture,
  createBenchRulerTexture,
  createBrushedMetalMap,
  createContactShadowTexture,
} from './textures';
import {
  AXIS_Y,
  BENCH_TOP_Y,
  buildOpticalBench,
  buildOpticalElementAssembly,
  buildSpecimenRig,
  buildViewingScreen,
  SpecimenRig,
} from './opticalModels';

export type CameraPreset = 'perspective' | 'front' | 'top';

export interface OpticsCanvasProps {
  params: OpticsParams;
  result: OpticsResult;
  language: Language;
  showRays: boolean;
  animateRays: boolean;
  showLabels: boolean;
  showScreen: boolean;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  onChangeObjectDistance: (cm: number) => void;
}

// Pre-allocated scratch math objects (zero GC in animation loop)
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _quat = new THREE.Quaternion();
const _mouse = new THREE.Vector2();
const _dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _intersectPt = new THREE.Vector3();

const RAY_COLORS: Record<'parallel' | 'focal' | 'center', number> = {
  parallel: 0xf59e0b, // Amber
  focal: 0x38bdf8, // Sky Cyan
  center: 0x10b981, // Emerald
};

const CAMERA_PRESET_TARGETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  perspective: { pos: [-0.4, 5.2, 16.8], target: [-0.4, 2.35, 0] },
  front: { pos: [-0.3, 2.8, 17.6], target: [-0.3, 2.7, 0] },
  top: { pos: [0, 17.0, 2.6], target: [0, 2.2, 0] },
};

function cmToWorld(p: Vec3Tuple, out: THREE.Vector3): THREE.Vector3 {
  return out.set(p.x * CM_TO_SCENE, AXIS_Y + p.y * CM_TO_SCENE, p.z * CM_TO_SCENE);
}

export const OpticsCanvas: React.FC<OpticsCanvasProps> = ({
  params,
  result,
  language,
  showRays,
  animateRays,
  showLabels,
  showScreen,
  cameraPreset,
  cameraTrigger,
  onChangeObjectDistance,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Refs to pass latest React props into stable WebGL effect
  const latestRef = useRef({
    params,
    result,
    language,
    showRays,
    animateRays,
    showLabels,
    showScreen,
    onChangeObjectDistance,
  });
  latestRef.current = {
    params,
    result,
    language,
    showRays,
    animateRays,
    showLabels,
    showScreen,
    onChangeObjectDistance,
  };

  // Trigger hooks exposed from WebGL initialization
  const sceneHooksRef = useRef<{
    syncOptics: () => void;
    syncCameraPreset: (preset: CameraPreset) => void;
    syncLoopMode: () => void;
  } | null>(null);

  // Sync optics visuals when simulation state changes
  useEffect(() => {
    sceneHooksRef.current?.syncOptics();
  }, [params, result, language, showRays, showLabels, showScreen]);

  useEffect(() => {
    sceneHooksRef.current?.syncLoopMode();
  }, [animateRays]);

  useEffect(() => {
    sceneHooksRef.current?.syncCameraPreset(cameraPreset);
  }, [cameraPreset, cameraTrigger]);

  // Mount WebGLRenderer & scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x0b111e;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.025);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 140);
    camera.position.set(...CAMERA_PRESET_TARGETS.perspective.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...CAMERA_PRESET_TARGETS.perspective.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.5;
    controls.maxDistance = 30;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.08;
    controls.update();

    // Studio environment map on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Lighting
    const hemiLight = new THREE.HemisphereLight(0xc7d2fe, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.9);
    keyLight.position.set(8, 14, 10);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 38;
    keyLight.shadow.camera.left = -12;
    keyLight.shadow.camera.right = 12;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.75);
    rimLight.position.set(-10, 6, -9);
    scene.add(rimLight);

    // Optical Lab Workbench Floor & Subtle Coordinate Grid
    const floorGeo = new THREE.PlaneGeometry(80, 80);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0e1526,
      metalness: 0.15,
      roughness: 0.85,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = 0;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(38, 19, 0x1e293b, 0x162032);
    gridHelper.position.y = 0.01;
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach((m) => {
        m.transparent = true;
        m.opacity = 0.25;
      });
    } else {
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.25;
    }
    scene.add(gridHelper);

    // Procedural Textures
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rulerTex = createBenchRulerTexture(BENCH_HALF_LENGTH_CM * 2, maxAniso);
    const brushedMap = createBrushedMetalMap();
    const contactShadowTex = createContactShadowTexture();

    // Static Optical Bench
    const bench = buildOpticalBench(rulerTex, brushedMap, contactShadowTex);
    scene.add(bench.group);

    // Dynamic Optical Element Container
    const elementMountGroup = new THREE.Group();
    scene.add(elementMountGroup);
    let elementDisposables: Array<{ dispose: () => void }> = [];
    let builtElementKey = '';

    // Object & Image Specimen Rigs
    const objectRig: SpecimenRig = buildSpecimenRig('object', brushedMap);
    scene.add(objectRig.root);

    const imageRig: SpecimenRig = buildSpecimenRig('image', brushedMap);
    scene.add(imageRig.root);

    const screenBuild = buildViewingScreen(brushedMap);
    scene.add(screenBuild.group);

    // Dynamic Ray Group & Photon Beads
    const raysGroup = new THREE.Group();
    scene.add(raysGroup);
    const markersGroup = new THREE.Group();
    scene.add(markersGroup);

    const rayDisposables: Array<{ dispose: () => void }> = [];
    const markerDisposables: Array<{ dispose: () => void }> = [];

    // Pre-allocate 12 photon bead meshes (2 per ray x 3 rays x 2 phases)
    const beadGeo = new THREE.SphereGeometry(0.065, 12, 12);
    const beadPool: Array<{
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      start: THREE.Vector3;
      end: THREE.Vector3;
      phaseOffset: number;
      active: boolean;
    }> = [];
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(beadGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      beadPool.push({
        mesh,
        mat,
        start: new THREE.Vector3(),
        end: new THREE.Vector3(),
        phaseOffset: (i % 2) * 0.5,
        active: false,
      });
    }

    // Shared tube geometry for ray beams (unit Y height cylinder scaled to segment length)
    const unitBeamGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
    unitBeamGeo.translate(0, 0.5, 0);

    const clearDisposables = (list: Array<{ dispose: () => void }>) => {
      while (list.length > 0) {
        list.pop()?.dispose();
      }
    };

    const addRayBeamSegment = (
      p0: THREE.Vector3,
      p1: THREE.Vector3,
      colorHex: number,
      isVirtual: boolean
    ) => {
      const dist = p0.distanceTo(p1);
      if (dist < 0.001) return;

      if (isVirtual) {
        const lineGeo = new THREE.BufferGeometry().setFromPoints([p0.clone(), p1.clone()]);
        const lineMat = new THREE.LineDashedMaterial({
          color: colorHex,
          dashSize: 0.18,
          gapSize: 0.14,
          transparent: true,
          opacity: 0.78,
        });
        const line = new THREE.Line(lineGeo, lineMat);
        line.computeLineDistances();
        raysGroup.add(line);
        rayDisposables.push(lineGeo, lineMat);
      } else {
        const beamMat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.92,
        });
        const beam = new THREE.Mesh(unitBeamGeo, beamMat);
        beam.position.copy(p0);
        _dir.subVectors(p1, p0).normalize();
        _quat.setFromUnitVectors(_up, _dir);
        beam.quaternion.copy(_quat);
        beam.scale.set(1, dist, 1);
        raysGroup.add(beam);
        rayDisposables.push(beamMat);
      }
    };

    const addFocalMarker = (
      xCm: number,
      labelText: string,
      colorHex: string,
      yOffset = 0
    ) => {
      const xWorld = xCm * CM_TO_SCENE;
      const pinGeo = new THREE.SphereGeometry(0.085, 16, 16);
      const pinMat = new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(xWorld, AXIS_Y, 0);
      markersGroup.add(pin);

      // Vertical drop tick down to bench ruler
      const tickGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(xWorld, BENCH_TOP_Y + 0.04, 0),
        new THREE.Vector3(xWorld, AXIS_Y, 0),
      ]);
      const tickMat = new THREE.LineDashedMaterial({
        color: colorHex,
        dashSize: 0.1,
        gapSize: 0.1,
        transparent: true,
        opacity: 0.45,
      });
      const tickLine = new THREE.Line(tickGeo, tickMat);
      tickLine.computeLineDistances();
      markersGroup.add(tickLine);
      markerDisposables.push(pinGeo, pinMat, tickGeo, tickMat);

      if (latestRef.current.showLabels) {
        const tex = createBadgeTexture(labelText, colorHex);
        const spriteMat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          depthTest: false,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.position.set(xWorld, BENCH_TOP_Y + 0.45 + yOffset, 0.55);
        sprite.scale.set(1.1, 0.33, 1);
        sprite.renderOrder = 10;
        markersGroup.add(sprite);
        markerDisposables.push(tex, spriteMat);
      }
    };

    const addSpecimenBadge = (
      xWorld: number,
      yWorld: number,
      text: string,
      accent: string
    ) => {
      if (!latestRef.current.showLabels) return;
      const tex = createBadgeTexture(text, accent);
      const spriteMat = new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(xWorld, yWorld, 0);
      sprite.scale.set(1.22, 0.36, 1);
      sprite.renderOrder = 11;
      markersGroup.add(sprite);
      markerDisposables.push(tex, spriteMat);
    };

    // Synchronize 3D optical element, rays, specimens, and markers
    const syncOptics = () => {
      const { params: p, result: r, language: lang, showRays: raysVisible, showLabels: labelsVisible, showScreen: screenVisible } =
        latestRef.current;
      const t = TRANSLATIONS[lang];

      // 1. Rebuild Optical Element only when type or focal length changes
      const elKey = `${p.elementType}:${p.focalLength}`;
      if (elKey !== builtElementKey) {
        builtElementKey = elKey;
        elementMountGroup.clear();
        clearDisposables(elementDisposables);
        const built = buildOpticalElementAssembly(
          p.elementType,
          p.focalLength,
          isSoftwareGl,
          brushedMap
        );
        elementMountGroup.add(built.group);
        elementDisposables = built.disposables;
      }

      // 2. Position & size Object Specimen
      const objXWorld = r.signedU * CM_TO_SCENE;
      objectRig.root.position.set(objXWorld, 0, 0);
      objectRig.updateHeight(p.objectHeight);
      const objTopY = AXIS_Y + p.objectHeight * CM_TO_SCENE + 0.45;

      // 3. Position & size Image Specimen + Viewing Screen
      const hasFiniteImage =
        !r.isAtInfinity && r.signedV !== null && r.imageHeight !== null;

      if (hasFiniteImage && r.signedV !== null && r.imageHeight !== null) {
        const clampedXCm = THREE.MathUtils.clamp(r.signedV, -88, 88);
        const imgXWorld = clampedXCm * CM_TO_SCENE;
        imageRig.root.visible = true;
        imageRig.root.position.set(imgXWorld, 0, 0);
        imageRig.setVirtualStyle(r.nature === 'virtual');
        imageRig.updateHeight(r.imageHeight);

        const showRealScreen = screenVisible && r.nature === 'real' && Math.abs(r.signedV) <= 85;
        screenBuild.group.visible = showRealScreen;
        if (showRealScreen) {
          screenBuild.group.position.set(imgXWorld, 0, 0);
        }
      } else {
        imageRig.root.visible = false;
        screenBuild.group.visible = false;
      }

      // 4. Rebuild Focal & Center Markers
      markersGroup.clear();
      clearDisposables(markerDisposables);

      if (r.isMirror) {
        addFocalMarker(0, t.canvasLabels.pole, '#94a3b8', 0);
        addFocalMarker(r.primaryFocusX, 'F', '#38bdf8', 0.35);
        addFocalMarker(r.centerOfCurvatureX, 'C', '#a855f7', 0.35);
      } else {
        addFocalMarker(0, t.canvasLabels.opticalCenter, '#94a3b8', 0);
        addFocalMarker(-p.focalLength, 'F₁', '#38bdf8', 0.35);
        addFocalMarker(-2 * p.focalLength, '2F₁', '#a855f7', 0.35);
        addFocalMarker(p.focalLength, 'F₂', '#38bdf8', 0.35);
        addFocalMarker(2 * p.focalLength, '2F₂', '#a855f7', 0.35);
      }

      if (labelsVisible) {
        addSpecimenBadge(objXWorld, objTopY + 0.14, t.canvasLabels.object, '#f59e0b');
        if (hasFiniteImage && r.signedV !== null && r.imageHeight !== null) {
          const clampedXCm = THREE.MathUtils.clamp(r.signedV, -88, 88);
          const clampedH = THREE.MathUtils.clamp(r.imageHeight, -22, 22);
          const badgeY =
            clampedH >= 0
              ? AXIS_Y + clampedH * CM_TO_SCENE + 0.56
              : Math.max(BENCH_TOP_Y + 0.52, AXIS_Y + clampedH * CM_TO_SCENE - 0.48);
          addSpecimenBadge(
            clampedXCm * CM_TO_SCENE,
            badgeY,
            r.nature === 'real' ? t.canvasLabels.imageReal : t.canvasLabels.imageVirtual,
            r.nature === 'real' ? '#38bdf8' : '#a855f7'
          );
        }
      }

      // 5. Rebuild Principal Rays & Photon Bead Endpoints
      raysGroup.clear();
      clearDisposables(rayDisposables);
      beadPool.forEach((b) => {
        b.active = false;
        b.mesh.visible = false;
      });

      if (raysVisible) {
        r.rays.forEach((ray, idx) => {
          const col = RAY_COLORS[ray.id];

          const incStart = cmToWorld(ray.incident[0], new THREE.Vector3());
          const incEnd = cmToWorld(ray.incident[1], new THREE.Vector3());
          addRayBeamSegment(incStart, incEnd, col, false);

          const outStart = cmToWorld(ray.outgoing[0], new THREE.Vector3());
          const outEnd = cmToWorld(ray.outgoing[1], new THREE.Vector3());
          addRayBeamSegment(outStart, outEnd, col, false);

          if (ray.virtualExtension) {
            const vStart = cmToWorld(ray.virtualExtension[0], new THREE.Vector3());
            const vEnd = cmToWorld(ray.virtualExtension[1], new THREE.Vector3());
            addRayBeamSegment(vStart, vEnd, col, true);
          }

          // Assign photon beads (2 incident, 2 outgoing per ray)
          const bInc0 = beadPool[idx * 4 + 0];
          const bInc1 = beadPool[idx * 4 + 1];
          const bOut0 = beadPool[idx * 4 + 2];
          const bOut1 = beadPool[idx * 4 + 3];

          bInc0.start.copy(incStart);
          bInc0.end.copy(incEnd);
          bInc0.mat.color.setHex(col);
          bInc0.active = true;

          bInc1.start.copy(incStart);
          bInc1.end.copy(incEnd);
          bInc1.mat.color.setHex(col);
          bInc1.active = true;

          bOut0.start.copy(outStart);
          bOut0.end.copy(outEnd);
          bOut0.mat.color.setHex(col);
          bOut0.active = true;

          bOut1.start.copy(outStart);
          bOut1.end.copy(outEnd);
          bOut1.mat.color.setHex(col);
          bOut1.active = true;
        });
      }

      requestRender();
    };

    // Camera transition target state
    const camTransition = {
      active: false,
      pos: new THREE.Vector3(...CAMERA_PRESET_TARGETS.perspective.pos),
      target: new THREE.Vector3(...CAMERA_PRESET_TARGETS.perspective.target),
    };

    const syncCameraPreset = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESET_TARGETS[preset];
      camTransition.pos.set(...cfg.pos);
      camTransition.target.set(...cfg.target);
      camTransition.active = true;
      requestRender();
    };

    // Cancel scripted camera move immediately if user interacts
    const onControlsStart = () => {
      camTransition.active = false;
    };
    const onControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlsStart);
    controls.addEventListener('change', onControlsChange);

    // Direct 3D dragging of the object rider along the optical bench
    const raycaster = new THREE.Raycaster();
    let isDraggingObject = false;
    let pointerDownActive = false;

    const updateMouseNDC = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      updateMouseNDC(e);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObject(objectRig.hitProxy, false);
      if (hits.length > 0) {
        isDraggingObject = true;
        pointerDownActive = true;
        controls.enabled = false;
        camTransition.active = false;
        renderer.domElement.style.cursor = 'grabbing';
        renderer.domElement.setPointerCapture(e.pointerId);
      }
    };

    let lastHoverCheck = 0;
    const onPointerMove = (e: PointerEvent) => {
      if (isDraggingObject && pointerDownActive) {
        updateMouseNDC(e);
        raycaster.setFromCamera(_mouse, camera);
        if (raycaster.ray.intersectPlane(_dragPlane, _intersectPt)) {
          const rawCm = -_intersectPt.x / CM_TO_SCENE;
          const clampedCm = Math.round(THREE.MathUtils.clamp(rawCm, 5, 80));
          if (clampedCm !== latestRef.current.params.objectDistance) {
            latestRef.current.onChangeObjectDistance(clampedCm);
          }
        }
        return;
      }

      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      updateMouseNDC(e);
      raycaster.setFromCamera(_mouse, camera);
      const hits = raycaster.intersectObject(objectRig.hitProxy, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'grab' : 'default';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (isDraggingObject) {
        isDraggingObject = false;
        pointerDownActive = false;
        controls.enabled = true;
        renderer.domElement.style.cursor = 'default';
        if (renderer.domElement.hasPointerCapture(e.pointerId)) {
          renderer.domElement.releasePointerCapture(e.pointerId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // WebGL Context Loss Safeguard
    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Frame pacing & afterDraw helper for software WebGL
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let loopRunning = false;
    let lastTickTime = performance.now();
    let photonPhase = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function stepAnimationAndCamera(dt: number) {
      // Smoothly damp camera preset transitions
      if (camTransition.active) {
        const alpha = 1 - Math.exp(-7.5 * dt);
        camera.position.lerp(camTransition.pos, alpha);
        controls.target.lerp(camTransition.target, alpha);
        if (
          camera.position.distanceTo(camTransition.pos) < 0.03 &&
          controls.target.distanceTo(camTransition.target) < 0.03
        ) {
          camera.position.copy(camTransition.pos);
          controls.target.copy(camTransition.target);
          camTransition.active = false;
        }
      }

      // Advance photon beads along ray paths if enabled
      const animate = latestRef.current.animateRays && latestRef.current.showRays;
      if (animate) {
        photonPhase = (photonPhase + dt * 0.45) % 1;
        for (let i = 0; i < beadPool.length; i++) {
          const b = beadPool[i];
          if (!b.active) {
            b.mesh.visible = false;
            continue;
          }
          const t = (photonPhase + b.phaseOffset) % 1;
          b.mesh.position.lerpVectors(b.start, b.end, t);
          b.mesh.visible = true;
        }
      } else {
        for (let i = 0; i < beadPool.length; i++) {
          beadPool[i].mesh.visible = false;
        }
      }
    }

    function requestRender() {
      if (disposed || loopRunning) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTickTime) / 1000, 0.1);
        lastTickTime = now;

        stepAnimationAndCamera(dt);
        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (camTransition.active || renderDirty) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function continuousTick() {
      if (disposed || !loopRunning) return;
      const now = performance.now();
      const dt = Math.min((now - lastTickTime) / 1000, 0.1);
      lastTickTime = now;

      stepAnimationAndCamera(dt);
      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(continuousTick);
      } else {
        frameId = requestAnimationFrame(continuousTick);
      }
    }

    const syncLoopMode = () => {
      const shouldLoop = latestRef.current.animateRays && latestRef.current.showRays;
      if (shouldLoop && !loopRunning) {
        loopRunning = true;
        lastTickTime = performance.now();
        if (isSoftwareGl) {
          afterDraw(continuousTick);
        } else {
          frameId = requestAnimationFrame(continuousTick);
        }
      } else if (!shouldLoop && loopRunning) {
        loopRunning = false;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        requestRender();
      }
    };

    sceneHooksRef.current = {
      syncOptics,
      syncCameraPreset,
      syncLoopMode,
    };

    // Resize listener
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Initial scene population & render
    syncOptics();
    syncLoopMode();
    requestRender();

    return () => {
      disposed = true;
      loopRunning = false;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();

      bench.disposables.forEach((d) => d.dispose());
      clearDisposables(elementDisposables);
      clearDisposables(rayDisposables);
      clearDisposables(markerDisposables);
      screenBuild.disposables.forEach((d) => d.dispose());
      objectRig.dispose();
      imageRig.dispose();
      unitBeamGeo.dispose();
      beadGeo.dispose();
      beadPool.forEach((b) => b.mat.dispose());
      floorGeo.dispose();
      floorMat.dispose();
      rulerTex.dispose();
      brushedMap.dispose();
      contactShadowTex.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      data-testid="optics-canvas-container"
      className="w-full h-full relative outline-none"
    />
  );
};
