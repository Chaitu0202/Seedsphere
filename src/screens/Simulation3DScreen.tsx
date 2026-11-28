import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Columns2,
  Droplets,
  Info,
  Layers,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sprout,
  Sun,
  Thermometer,
  X,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SEED_VARIETIES } from '../data/seedSphereData';
import { SeedVariety, SimulationSettings } from '../types/seedsphere';
import {
  buildDeepTaprootGeometry,
  buildMilletPlantGeometry,
  buildOilseedPlantGeometry,
  buildPulsePlantGeometry,
  buildRicePlantGeometry,
  buildShallowFibrousRootGeometry,
  createCropBladeTexture,
  createGroundSkirtTexture,
  createSoilStrataTextures,
  createSolarCellTexture,
  createTopsoilTextures,
  CropMorphology,
  getCropMorphology,
  getRootMorphology,
  RootMorphology,
} from '../three/proceduralAssets';

type VisualizationMode = 'pbr' | 'moisture' | 'thermal' | 'xray';
type CameraPreset = 'overview' | 'soil' | 'canopy' | 'station';
type InspectTargetId = 'plotA' | 'plotB' | 'canal' | 'soil' | 'station';

interface InspectInfo {
  id: InspectTargetId;
  title: string;
  subtitle: string;
  metrics: Array<{ label: string; value: string }>;
}

// Pre-allocated scratch math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _colorTarget = new THREE.Color();
const _pointer = new THREE.Vector2();

function evaluateSeedStress(seed: SeedVariety, sim: SimulationSettings) {
  const [minR, maxR] = seed.rainfallRangeMm;
  const [minT, maxT] = seed.tempRangeC;

  let moistureFit = 100;
  if (sim.rainfallMm < minR) {
    const deficit = (minR - sim.rainfallMm) / minR;
    const droughtBuffer =
      seed.tolerance.drought === 'Verified High'
        ? 0.42
        : seed.tolerance.drought === 'Verified Moderate'
          ? 0.7
          : 1.0;
    moistureFit = Math.max(16, Math.round(100 - deficit * 100 * droughtBuffer));
  } else if (sim.rainfallMm > maxR) {
    const excess = (sim.rainfallMm - maxR) / maxR;
    const floodBuffer =
      seed.tolerance.flood === 'Verified High'
        ? 0.28
        : seed.tolerance.flood === 'Verified Moderate'
          ? 0.65
          : 1.15;
    moistureFit = Math.max(14, Math.round(100 - excess * 95 * floodBuffer));
  }

  let thermalFit = 100;
  if (sim.temperatureC > maxT) {
    const over = sim.temperatureC - maxT;
    const heatBuffer = seed.tolerance.heat === 'Verified High' ? 0.48 : 1.0;
    thermalFit = Math.max(18, Math.round(100 - over * 10 * heatBuffer));
  } else if (sim.temperatureC < minT) {
    thermalFit = Math.max(24, Math.round(100 - (minT - sim.temperatureC) * 10));
  }

  const irrigationBoost = sim.irrigationAvailable && sim.rainfallMm < minR ? 15 : 0;
  const vitality = Math.min(
    99,
    Math.max(14, Math.round(moistureFit * 0.58 + thermalFit * 0.42 + irrigationBoost))
  );
  const canopyTempC = Number(
    (
      sim.temperatureC -
      (sim.irrigationAvailable ? 2.6 : 0.4) -
      (vitality / 100) * 1.9 +
      (sim.temperatureC > maxT ? 1.8 : 0)
    ).toFixed(1)
  );
  const rootDepthCm = getRootMorphology(seed) === 'deep_taproot' ? 142 : 46;

  return { vitality, moistureFit, thermalFit, canopyTempC, rootDepthCm };
}

export const Simulation3DScreen: React.FC = () => {
  const { simulation, setSimulation, selectedRegion } = useAppState();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerWrapRef = useRef<HTMLDivElement | null>(null);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [dockTab, setDockTab] = useState<'climate' | 'crops' | 'overlays'>('climate');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTransparency, setShowTransparency] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [vizMode, setVizMode] = useState<VisualizationMode>('pbr');
  const [solarHour, setSolarHour] = useState<number>(11.5); // 6 to 18
  const [windSpeedKmh, setWindSpeedKmh] = useState<number>(14);
  const [inspectedTarget, setInspectedTarget] = useState<InspectTargetId | null>(null);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const seedA = useMemo(
    () => SEED_VARIETIES.find((s) => s.id === simulation.compareSeedIds[0]) ?? SEED_VARIETIES[0],
    [simulation.compareSeedIds]
  );
  const seedB = useMemo(
    () => SEED_VARIETIES.find((s) => s.id === simulation.compareSeedIds[1]) ?? SEED_VARIETIES[1],
    [simulation.compareSeedIds]
  );

  const responseA = useMemo(() => evaluateSeedStress(seedA, simulation), [seedA, simulation]);
  const responseB = useMemo(() => evaluateSeedStress(seedB, simulation), [seedB, simulation]);

  const baselineSim: SimulationSettings = useMemo(
    () => ({
      ...simulation,
      rainfallMm: selectedRegion.avgRainfallMm,
      temperatureC: selectedRegion.avgTempC,
      soilMoisturePct: 60,
      humidityPct: 65,
      irrigationAvailable: true,
      preset: 'normal',
    }),
    [selectedRegion, simulation]
  );

  const baseResponseA = useMemo(() => evaluateSeedStress(seedA, baselineSim), [seedA, baselineSim]);
  const baseResponseB = useMemo(() => evaluateSeedStress(seedB, baselineSim), [seedB, baselineSim]);

  const morphA = useMemo(() => getCropMorphology(seedA.cropCategory), [seedA.cropCategory]);
  const morphB = useMemo(() => getCropMorphology(seedB.cropCategory), [seedB.cropCategory]);
  const rootMorphA = useMemo(() => getRootMorphology(seedA), [seedA]);
  const rootMorphB = useMemo(() => getRootMorphology(seedB), [seedB]);

  // Mutable ref holding live params for Three.js loop without re-creating WebGLRenderer
  const liveParamsRef = useRef({
    simulation,
    vitalityA: responseA.vitality,
    vitalityB: responseB.vitality,
    moistureFitA: responseA.moistureFit,
    moistureFitB: responseB.moistureFit,
    thermalFitA: responseA.thermalFit,
    thermalFitB: responseB.thermalFit,
    morphA,
    morphB,
    rootMorphA,
    rootMorphB,
    vizMode,
    solarHour,
    windSpeedKmh,
    inspectedTarget,
  });
  liveParamsRef.current = {
    simulation,
    vitalityA: responseA.vitality,
    vitalityB: responseB.vitality,
    moistureFitA: responseA.moistureFit,
    moistureFitB: responseB.moistureFit,
    thermalFitA: responseA.thermalFit,
    thermalFitB: responseB.thermalFit,
    morphA,
    morphB,
    rootMorphA,
    rootMorphB,
    vizMode,
    solarHour,
    windSpeedKmh,
    inspectedTarget,
  };

  const cameraMoveRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(14.5, 9.8, 15.5),
    targetLook: new THREE.Vector3(0, 0.4, 0),
  });

  const applyCameraPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    if (preset === 'overview') {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(14.5, 9.8, 15.5),
        targetLook: new THREE.Vector3(0, 0.4, 0),
      };
    } else if (preset === 'soil') {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(0.2, 1.4, 15.2),
        targetLook: new THREE.Vector3(0, -1.0, 0),
      };
    } else if (preset === 'canopy') {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(-4.2, 3.3, 6.2),
        targetLook: new THREE.Vector3(0, 0.85, 0),
      };
    } else {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(3.4, 3.1, -1.0),
        targetLook: new THREE.Vector3(0, 1.15, -4.6),
      };
    }
  };

  // Initialize WebGL Digital Twin once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglUnavailable(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#DCE9D7');
    scene.background = skyColor;
    const fog = new THREE.FogExp2(0xdce9d7, 0.014);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      44,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      220
    );
    camera.position.set(14.5, 9.8, 15.5);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 5;
    controls.maxDistance = 34;
    controls.target.set(0, 0.4, 0);
    controls.addEventListener('start', () => {
      cameraMoveRef.current.active = false;
    });

    // Dynamic Daylight Rig
    const hemi = new THREE.HemisphereLight(0xf3f9ff, 0x5c4433, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5dc, 1.9);
    sun.position.set(14, 22, 12);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xcbe8ff, 0.42);
    rim.position.set(-12, 8, -14);
    scene.add(rim);

    // Procedural Textures
    const topsoilTex = createTopsoilTextures(maxAnisotropy);
    const strataTex = createSoilStrataTextures(maxAnisotropy);
    const solarTex = createSolarCellTexture(maxAnisotropy);
    const bladeTex = createCropBladeTexture(maxAnisotropy);
    const skirtTex = createGroundSkirtTexture(maxAnisotropy);

    // Distant Terraced Farmland Horizon
    const distantGround = new THREE.Mesh(
      new THREE.CircleGeometry(95, 48),
      new THREE.MeshStandardMaterial({
        map: skirtTex,
        color: 0xc2d8ba,
        roughness: 0.95,
        metalness: 0.0,
      })
    );
    distantGround.rotation.x = -Math.PI / 2;
    distantGround.position.y = -2.22;
    distantGround.receiveShadow = true;
    scene.add(distantGround);

    // 1. Stratified Soil Pedestal (O/A Topsoil, B Subsoil, C Bedrock + Groundwater Table)
    const pedestalGroup = new THREE.Group();

    const bedrockGeo = new THREE.BoxGeometry(15.6, 0.72, 11.6);
    const bedrockMat = new THREE.MeshStandardMaterial({
      color: 0x4b443e,
      roughness: 0.92,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    const bedrock = new THREE.Mesh(bedrockGeo, bedrockMat);
    bedrock.position.y = -1.86;
    bedrock.receiveShadow = true;
    pedestalGroup.add(bedrock);

    const subsoilGeo = new THREE.BoxGeometry(15.6, 1.02, 11.6);
    const subsoilMat = new THREE.MeshStandardMaterial({
      map: strataTex.map,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.02,
      transparent: true,
      opacity: 1,
    });
    const subsoil = new THREE.Mesh(subsoilGeo, subsoilMat);
    subsoil.position.y = -0.99;
    subsoil.receiveShadow = true;
    pedestalGroup.add(subsoil);

    // Topsoil terrain with furrow relief
    const terrainGeo = new THREE.PlaneGeometry(15.6, 11.6, 40, 30);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const hill =
        Math.sin(x * 0.42) * 0.11 +
        Math.cos(z * 0.45) * 0.09 +
        (x < -5.3 ? 0.32 : 0);
      posAttr.setY(i, hill);
    }
    terrainGeo.computeVertexNormals();
    const topsoilMat = new THREE.MeshStandardMaterial({
      map: topsoilTex.map,
      bumpMap: topsoilTex.bumpMap,
      bumpScale: 0.04,
      color: 0xffffff,
      roughness: 0.85,
      metalness: 0.02,
      transparent: true,
      opacity: 1,
    });
    const topsoil = new THREE.Mesh(terrainGeo, topsoilMat);
    topsoil.position.y = -0.34;
    topsoil.receiveShadow = true;
    pedestalGroup.add(topsoil);

    const topsoilBandGeo = new THREE.BoxGeometry(15.6, 0.3, 11.6);
    const topsoilBand = new THREE.Mesh(topsoilBandGeo, topsoilMat);
    topsoilBand.position.y = -0.45;
    pedestalGroup.add(topsoilBand);
    scene.add(pedestalGroup);

    // Subsurface Groundwater Table Plane (rises & glows in Moisture / X-Ray mode)
    const waterTableGeo = new THREE.BoxGeometry(15.35, 0.06, 11.35);
    const waterTableMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      transparent: true,
      opacity: 0.0,
    });
    const waterTableMesh = new THREE.Mesh(waterTableGeo, waterTableMat);
    waterTableMesh.position.y = -1.25;
    scene.add(waterTableMesh);

    // 2. Irrigation Canal + Custom GLSL Wave-Shaded Flood & Canal Water
    const canalBed = new THREE.Mesh(
      new THREE.BoxGeometry(1.42, 0.2, 11.2),
      new THREE.MeshStandardMaterial({ color: 0x3b4846, roughness: 0.82 })
    );
    canalBed.position.set(0, -0.32, 0);
    scene.add(canalBed);

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x2a8fb3,
      roughness: 0.14,
      metalness: 0.06,
      transparent: true,
      opacity: 0.76,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      waterMat.userData.shader = shader;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        float w1 = sin(position.x * 2.1 + uTime * 2.4) * 0.018;
        float w2 = cos(position.z * 2.7 - uTime * 1.9) * 0.016;
        transformed.y += w1 + w2;
        `
      );
    };

    const floodWaterGeo = new THREE.BoxGeometry(15.4, 0.1, 11.4, 24, 1, 20);
    const waterMesh = new THREE.Mesh(floodWaterGeo, waterMat);
    waterMesh.position.set(0, -0.58, 0);
    scene.add(waterMesh);

    const canalWaterGeo = new THREE.BoxGeometry(1.24, 0.18, 11.1, 6, 1, 22);
    const canalWater = new THREE.Mesh(canalWaterGeo, waterMat);
    canalWater.position.set(0, -0.22, 0);
    scene.add(canalWater);

    // 3. Automated Drip Irrigation Header & Emitters across Plot A & Plot B
    const dripGroup = new THREE.Group();
    const pipeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.2 });
    const nozzleMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });

    const lateralZPositions = [-2.8, -0.9, 1.0, 2.9];
    const dripNozzles: THREE.Vector3[] = [];
    lateralZPositions.forEach((lz) => {
      const pipeA = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.3, 6), pipeMat);
      pipeA.rotation.z = Math.PI / 2;
      pipeA.position.set(-2.95, -0.27, lz);
      dripGroup.add(pipeA);

      const pipeB = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 4.7, 6), pipeMat);
      pipeB.rotation.z = Math.PI / 2;
      pipeB.position.set(3.25, -0.27, lz);
      dripGroup.add(pipeB);

      [-4.3, -3.0, -1.7, 1.7, 3.2, 4.7].forEach((nx) => {
        const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.06, 6), nozzleMat);
        emitter.position.set(nx, -0.24, lz);
        dripGroup.add(emitter);
        dripNozzles.push(new THREE.Vector3(nx, -0.21, lz));
      });
    });
    scene.add(dripGroup);

    // Animated Drip/Mist Spray Particles
    const SPRAY_COUNT = dripNozzles.length * 6;
    const sprayPositions = new Float32Array(SPRAY_COUNT * 3);
    const sprayPhases = new Float32Array(SPRAY_COUNT);
    for (let i = 0; i < SPRAY_COUNT; i++) {
      const nz = dripNozzles[i % dripNozzles.length];
      sprayPositions[i * 3] = nz.x;
      sprayPositions[i * 3 + 1] = nz.y;
      sprayPositions[i * 3 + 2] = nz.z;
      sprayPhases[i] = (i * 0.17) % 1;
    }
    const sprayGeo = new THREE.BufferGeometry();
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPositions, 3));
    const sprayMat = new THREE.PointsMaterial({
      color: 0x7dd3fc,
      size: 0.07,
      transparent: true,
      opacity: 0.85,
    });
    const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    scene.add(sprayPoints);

    // 4. Composite Multi-Part Agro-Weather Station + 2 Subsurface Plot Probe Stakes
    const stationGroup = new THREE.Group();
    const stBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65, metalness: 0.4 })
    );
    stBase.position.y = 0.1;
    const stMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.06, 2.25, 12),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.28, metalness: 0.85 })
    );
    stMast.position.y = 1.22;
    const stShield = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.38, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8faf4, roughness: 0.38, metalness: 0.08 })
    );
    stShield.position.set(0, 1.38, 0.16);
    const stPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.74, 0.04, 0.5),
      new THREE.MeshStandardMaterial({ map: solarTex, roughness: 0.22, metalness: 0.65 })
    );
    stPanel.position.set(0, 1.96, -0.18);
    stPanel.rotation.x = 0.45;
    const stAnemo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0x173b2b, roughness: 0.45, metalness: 0.35 })
    );
    stAnemo.position.set(0, 2.38, 0);
    stationGroup.add(stBase, stMast, stShield, stPanel, stAnemo);
    stationGroup.position.set(0, -0.32, -4.6);
    stationGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = !isSoftwareGl;
    });
    scene.add(stationGroup);

    // Subsurface Soil Probe Stakes (one in Plot A, one in Plot B)
    const createProbe = (x: number, z: number) => {
      const grp = new THREE.Group();
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.3 })
      );
      rod.position.y = -0.35;
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.14, 12),
        new THREE.MeshStandardMaterial({ color: 0x173b2b, roughness: 0.4 })
      );
      cap.position.y = 0.35;
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.035, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.9 })
      );
      led.position.y = 0.44;
      grp.add(rod, cap, led);
      grp.position.set(x, -0.32, z);
      scene.add(grp);
      return led;
    };
    const probeLedA = createProbe(-2.9, 3.8);
    const probeLedB = createProbe(3.2, 3.8);

    // 5. Composite Field Shelterbelt Trees along Western Ridge
    const treePositions: Array<[number, number, number]> = [
      [-6.35, -0.05, -3.8],
      [-6.55, -0.05, 0.2],
      [-6.25, -0.05, 3.9],
    ];
    const treeCrowns: THREE.Mesh[] = [];
    treePositions.forEach(([tx, ty, tz]) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.19, 1.45, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.92 })
      );
      trunk.position.y = 0.72;
      const crown1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.75, 1),
        new THREE.MeshStandardMaterial({ color: 0x3b7a36, roughness: 0.78 })
      );
      crown1.position.set(0, 1.7, 0);
      const crown2 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.52, 1),
        new THREE.MeshStandardMaterial({ color: 0x539441, roughness: 0.72 })
      );
      crown2.position.set(0.32, 1.48, 0.22);
      tree.add(trunk, crown1, crown2);
      tree.position.set(tx, ty, tz);
      tree.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = !isSoftwareGl;
      });
      treeCrowns.push(crown1, crown2);
      scene.add(tree);
    });

    // 6. Cached Species Geometries + Root Geometries + Instanced Crop & Root Plots
    const plantGeos: Record<CropMorphology, THREE.BufferGeometry> = {
      rice: buildRicePlantGeometry(),
      millet: buildMilletPlantGeometry(),
      pulses: buildPulsePlantGeometry(),
      oilseed: buildOilseedPlantGeometry(),
    };
    const rootGeos: Record<RootMorphology, THREE.BufferGeometry> = {
      shallow_fibrous: buildShallowFibrousRootGeometry(),
      deep_taproot: buildDeepTaprootGeometry(),
    };

    const STALK_COUNT = 160;
    const stalkMatA = new THREE.MeshStandardMaterial({
      map: bladeTex,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
    });
    const stalkMatB = new THREE.MeshStandardMaterial({
      map: bladeTex,
      color: 0xffffff,
      roughness: 0.62,
      metalness: 0.02,
    });

    let activeMorphA: CropMorphology = liveParamsRef.current.morphA;
    let activeMorphB: CropMorphology = liveParamsRef.current.morphB;
    let activeRootMorphA: RootMorphology = liveParamsRef.current.rootMorphA;
    let activeRootMorphB: RootMorphology = liveParamsRef.current.rootMorphB;

    const plotA = new THREE.InstancedMesh(plantGeos[activeMorphA], stalkMatA, STALK_COUNT);
    const plotB = new THREE.InstancedMesh(plantGeos[activeMorphB], stalkMatB, STALK_COUNT);
    plotA.castShadow = !isSoftwareGl;
    plotB.castShadow = !isSoftwareGl;

    const rootMatA = new THREE.MeshStandardMaterial({
      color: 0xd9b382,
      roughness: 0.85,
      transparent: true,
      opacity: 0.0,
    });
    const rootMatB = new THREE.MeshStandardMaterial({
      color: 0xe6c391,
      roughness: 0.85,
      transparent: true,
      opacity: 0.0,
    });
    const rootsA = new THREE.InstancedMesh(rootGeos[activeRootMorphA], rootMatA, STALK_COUNT);
    const rootsB = new THREE.InstancedMesh(rootGeos[activeRootMorphB], rootMatB, STALK_COUNT);

    const coordsA: Array<{ x: number; z: number; seedRand: number; colorJitter: number }> = [];
    const coordsB: Array<{ x: number; z: number; seedRand: number; colorJitter: number }> = [];

    for (let i = 0; i < STALK_COUNT; i++) {
      const row = Math.floor(i / 16);
      const col = i % 16;
      const jx = Math.sin(i * 12.9898) * 0.1;
      const jz = Math.cos(i * 78.233) * 0.1;
      const jitter = ((i * 17) % 10) * 0.02 - 0.1;

      coordsA.push({ x: -4.8 + col * 0.27 + jx, z: -3.6 + row * 0.76 + jz, seedRand: (i % 7) * 0.045, colorJitter: jitter });
      coordsB.push({ x: 1.2 + col * 0.34 + jx, z: -3.6 + row * 0.76 + jz, seedRand: (i % 5) * 0.05, colorJitter: jitter });

      _dummy.position.set(coordsA[i].x, -0.34, coordsA[i].z);
      _dummy.rotation.set(0, (i % 7) * 0.9, 0);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      rootsA.setMatrixAt(i, _dummy.matrix);

      _dummy.position.set(coordsB[i].x, -0.34, coordsB[i].z);
      _dummy.updateMatrix();
      rootsB.setMatrixAt(i, _dummy.matrix);
    }
    rootsA.instanceMatrix.needsUpdate = true;
    rootsB.instanceMatrix.needsUpdate = true;
    scene.add(plotA, plotB, rootsA, rootsB);

    // 7. Interactive Raycast Proxy Hitboxes + Selection Ring
    const raycaster = new THREE.Raycaster();
    const clickables: THREE.Mesh[] = [];
    const makeHitbox = (id: InspectTargetId, w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      m.position.set(x, y, z);
      m.userData.inspectId = id;
      scene.add(m);
      clickables.push(m);
      return m;
    };
    makeHitbox('plotA', 4.6, 1.8, 7.8, -2.9, 0.45, 0);
    makeHitbox('plotB', 5.2, 1.8, 7.8, 3.5, 0.45, 0);
    makeHitbox('canal', 1.4, 0.8, 11.0, 0, -0.1, 0);
    makeHitbox('soil', 15.6, 1.8, 11.6, 0, -1.2, 0);
    makeHitbox('station', 1.2, 2.6, 1.2, 0, 0.9, -4.6);

    const selectionRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.58, 32),
      new THREE.MeshBasicMaterial({ color: 0xa4e063, side: THREE.DoubleSide })
    );
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const targetPositions: Record<InspectTargetId, [number, number, number, number]> = {
      plotA: [-2.9, -0.25, 0, 4.5],
      plotB: [3.5, -0.25, 0, 4.5],
      canal: [0, -0.18, 0, 1.6],
      soil: [0, -1.8, 5.85, 2.2],
      station: [0, -0.28, -4.6, 1.2],
    };

    let lastHoverCheck = 0;
    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      _pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 55) return;
      lastHoverCheck = now;
      updatePointer(ev);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    let downPos = { x: 0, y: 0 };
    const onPointerDown = (ev: PointerEvent) => {
      downPos = { x: ev.clientX, y: ev.clientY };
    };
    const onPointerUp = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
      if (dist > 6) return; // ignore orbit drag
      updatePointer(ev);
      raycaster.setFromCamera(_pointer, camera);
      const hits = raycaster.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.inspectId as InspectTargetId;
        setInspectedTarget(hitId);
      } else {
        setInspectedTarget(null);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // 8. Angled Rain Particle System
    const RAIN_COUNT = 680;
    const rainPositions = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 18;
      rainPositions[i * 3 + 1] = Math.random() * 11;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0xaad8f0,
      size: 0.085,
      transparent: true,
      opacity: 0.0,
    });
    const rainPoints = new THREE.Points(rainGeo, rainMat);
    scene.add(rainPoints);

    // Animation loop with Software WebGL pacing guard
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateScene(dt: number, elapsed: number) {
      const {
        simulation: sim,
        vitalityA,
        vitalityB,
        moistureFitA,
        moistureFitB,
        thermalFitA,
        thermalFitB,
        morphA: curMorphA,
        morphB: curMorphB,
        rootMorphA: curRootA,
        rootMorphB: curRootB,
        vizMode: mode,
        solarHour: hour,
        windSpeedKmh: wind,
        inspectedTarget: selected,
      } = liveParamsRef.current;

      // Hot-swap species / root geometry when Plot A or Plot B changes
      if (curMorphA !== activeMorphA) {
        activeMorphA = curMorphA;
        plotA.geometry = plantGeos[activeMorphA];
      }
      if (curMorphB !== activeMorphB) {
        activeMorphB = curMorphB;
        plotB.geometry = plantGeos[activeMorphB];
      }
      if (curRootA !== activeRootMorphA) {
        activeRootMorphA = curRootA;
        rootsA.geometry = rootGeos[activeRootMorphA];
      }
      if (curRootB !== activeRootMorphB) {
        activeRootMorphB = curRootB;
        rootsB.geometry = rootGeos[activeRootMorphB];
      }

      // Smooth camera transition
      if (cameraMoveRef.current.active) {
        camera.position.lerp(cameraMoveRef.current.targetPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(cameraMoveRef.current.targetLook, 1 - Math.exp(-5 * dt));
        if (camera.position.distanceTo(cameraMoveRef.current.targetPos) < 0.08) {
          cameraMoveRef.current.active = false;
        }
      }

      // Dynamic Solar Arc & Weather Sky Atmosphere
      const sunNorm = THREE.MathUtils.clamp((hour - 6) / 12, 0, 1); // 0 = 6am, 0.5 = noon, 1 = 6pm
      const elevAngle = Math.sin(sunNorm * Math.PI) * 1.15 + 0.25;
      const azimAngle = (sunNorm - 0.5) * 2.4;
      sun.position.set(Math.sin(azimAngle) * 24, Math.sin(elevAngle) * 24, Math.cos(azimAngle) * 14);

      const isStorm = sim.rainfallMm > 1400 || sim.preset === 'heavy_rain' || sim.preset === 'flood';
      const isGolden = sunNorm < 0.18 || sunNorm > 0.82;
      _colorTarget.setHex(isStorm ? 0xb4c7d6 : isGolden ? 0xf2d9b8 : 0xdce9d7);
      skyColor.lerp(_colorTarget, 1 - Math.exp(-3 * dt));
      fog.color.copy(skyColor);
      sun.intensity = THREE.MathUtils.damp(sun.intensity, isStorm ? 1.15 : isGolden ? 1.45 : 1.95, 4, dt);
      _colorTarget.setHex(isGolden ? 0xffd29d : isStorm ? 0xdbeafe : 0xfff5dc);
      sun.color.lerp(_colorTarget, 1 - Math.exp(-4 * dt));

      // Soil Cutaway / X-Ray & Groundwater Table Visibility
      const showSubsurface = mode === 'moisture' || mode === 'xray';
      topsoilMat.opacity = THREE.MathUtils.damp(topsoilMat.opacity, showSubsurface ? 0.34 : 1.0, 5, dt);
      subsoilMat.opacity = THREE.MathUtils.damp(subsoilMat.opacity, showSubsurface ? 0.42 : 1.0, 5, dt);
      rootMatA.opacity = THREE.MathUtils.damp(rootMatA.opacity, showSubsurface ? 0.92 : 0.0, 6, dt);
      rootMatB.opacity = THREE.MathUtils.damp(rootMatB.opacity, showSubsurface ? 0.92 : 0.0, 6, dt);
      waterTableMat.opacity = THREE.MathUtils.damp(waterTableMat.opacity, showSubsurface ? 0.58 : 0.0, 6, dt);

      // Groundwater table depth scales with soilMoisturePct (10% -> deep -1.65, 95% -> high -0.58)
      const moistureNorm = THREE.MathUtils.clamp(sim.soilMoisturePct / 100, 0, 1);
      const waterTableY = -1.68 + moistureNorm * 1.12;
      waterTableMesh.position.y = THREE.MathUtils.damp(waterTableMesh.position.y, waterTableY, 5, dt);

      // Soil Color Modulation by VizMode & Moisture
      if (mode === 'thermal') {
        const heatT = THREE.MathUtils.clamp((sim.temperatureC - 20) / 25, 0, 1);
        _colorTarget.setHex(0x2d6a8e).lerp(new THREE.Color(0xd9482b), heatT);
      } else if (mode === 'moisture') {
        _colorTarget.setHex(0x9a6d38).lerp(new THREE.Color(0x1f5f7a), moistureNorm);
      } else {
        _colorTarget.setHex(0xc49a6c).lerp(new THREE.Color(0x5d442d), moistureNorm);
      }
      topsoilMat.color.lerp(_colorTarget, 1 - Math.exp(-5 * dt));

      // Water Shader Uniform + Flood Elevation
      if (waterMat.userData.shader) {
        waterMat.userData.shader.uniforms.uTime.value = elapsed;
      }
      const floodLevel =
        sim.preset === 'flood' || sim.rainfallMm > 1700
          ? -0.13 + Math.min(0.28, ((sim.rainfallMm - 1600) / 900) * 0.26)
          : -0.62;
      waterMesh.position.y = THREE.MathUtils.damp(waterMesh.position.y, floodLevel, 4, dt);
      canalWater.visible = sim.irrigationAvailable || sim.rainfallMm > 520;

      // Drip Irrigation Spray Visibility & Droplet Physics
      const dripActive = sim.irrigationAvailable && sim.preset !== 'flood';
      sprayMat.opacity = THREE.MathUtils.damp(sprayMat.opacity, dripActive ? 0.85 : 0.0, 6, dt);
      nozzleMat.emissiveIntensity = dripActive ? 0.75 : 0.0;
      if (sprayMat.opacity > 0.05) {
        const sArr = sprayGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < SPRAY_COUNT; i++) {
          const nz = dripNozzles[i % dripNozzles.length];
          const phase = (elapsed * 1.45 + sprayPhases[i]) % 1;
          const angle = (i % 6) * (Math.PI / 3);
          const rad = phase * 0.45;
          sArr[i * 3] = nz.x + Math.cos(angle) * rad;
          sArr[i * 3 + 1] = nz.y + Math.sin(phase * Math.PI) * 0.28 - phase * 0.14;
          sArr[i * 3 + 2] = nz.z + Math.sin(angle) * rad;
        }
        sprayGeo.attributes.position.needsUpdate = true;
      }

      // Probe LED Telemetry Colors
      probeLedA.material.color.setHex(vitalityA > 65 ? 0x4ade80 : vitalityA > 42 ? 0xfbbf24 : 0xf43f5e);
      probeLedB.material.color.setHex(vitalityB > 65 ? 0x4ade80 : vitalityB > 42 ? 0xfbbf24 : 0xf43f5e);

      // Update Plot A & Plot B Crop Height, Drought Wilting Droop, Wind Gust Wave, & Per-Instance Color
      const hA = 0.42 + (vitalityA / 100) * 1.2;
      const hB = 0.42 + (vitalityB / 100) * 1.2;
      const wiltA = Math.max(0, (55 - moistureFitA) / 55) * 0.24;
      const wiltB = Math.max(0, (55 - moistureFitB) / 55) * 0.24;
      const windAmp = (wind / 35) * 0.11 + (isStorm ? 0.06 : 0.015);
      const windFreq = 1.6 + (wind / 40) * 2.2;

      for (let i = 0; i < STALK_COUNT; i++) {
        const cA = coordsA[i];
        const gustA = Math.sin(elapsed * windFreq + cA.x * 0.65 + cA.z * 0.45) * windAmp;
        _dummy.position.set(cA.x, -0.34, cA.z);
        _dummy.rotation.set(wiltA + gustA, cA.seedRand * 12, gustA * 0.4);
        _dummy.scale.set(1, hA * (0.88 + cA.seedRand * 1.1), 1);
        _dummy.updateMatrix();
        plotA.setMatrixAt(i, _dummy.matrix);

        const cB = coordsB[i];
        const gustB = Math.sin(elapsed * windFreq + cB.x * 0.65 + cB.z * 0.45) * windAmp;
        _dummy.position.set(cB.x, -0.34, cB.z);
        _dummy.rotation.set(wiltB + gustB, cB.seedRand * 12, gustB * 0.4);
        _dummy.scale.set(1, hB * (0.88 + cB.seedRand * 1.1), 1);
        _dummy.updateMatrix();
        plotB.setMatrixAt(i, _dummy.matrix);

        // Per-instance species coloring based on Visualization Mode
        if (mode === 'thermal') {
          _color.setHex(0xef4444).lerp(new THREE.Color(0x06b6d4), thermalFitA / 100);
          _color.offsetHSL(0, 0, cA.colorJitter * 0.2);
          plotA.setColorAt(i, _color);

          _color.setHex(0xef4444).lerp(new THREE.Color(0x06b6d4), thermalFitB / 100);
          _color.offsetHSL(0, 0, cB.colorJitter * 0.2);
          plotB.setColorAt(i, _color);
        } else if (mode === 'moisture') {
          _color.setHex(0xf59e0b).lerp(new THREE.Color(0x0284c7), moistureFitA / 100);
          plotA.setColorAt(i, _color);

          _color.setHex(0xf59e0b).lerp(new THREE.Color(0x0284c7), moistureFitB / 100);
          plotB.setColorAt(i, _color);
        } else {
          _color.setHex(0xb89640).lerp(new THREE.Color(0x3f8f29), vitalityA / 100);
          _color.offsetHSL(cA.colorJitter * 0.08, 0, cA.colorJitter * 0.25);
          plotA.setColorAt(i, _color);

          _color.setHex(0xb89640).lerp(new THREE.Color(0x52a832), vitalityB / 100);
          _color.offsetHSL(cB.colorJitter * 0.08, 0, cB.colorJitter * 0.25);
          plotB.setColorAt(i, _color);
        }
      }
      plotA.instanceMatrix.needsUpdate = true;
      plotB.instanceMatrix.needsUpdate = true;
      if (plotA.instanceColor) plotA.instanceColor.needsUpdate = true;
      if (plotB.instanceColor) plotB.instanceColor.needsUpdate = true;

      // Tree gentle wind sway
      treeCrowns.forEach((crown, idx) => {
        crown.rotation.z = Math.sin(elapsed * 1.3 + idx) * (windAmp * 0.45);
      });

      // Angled Wind-Driven Rain Particles
      rainMat.opacity = THREE.MathUtils.damp(rainMat.opacity, isStorm ? 0.78 : 0, 5, dt);
      if (rainMat.opacity > 0.02) {
        const arr = rainGeo.attributes.position.array as Float32Array;
        const driftX = (wind / 25) * dt * 2.2;
        for (let i = 0; i < RAIN_COUNT; i++) {
          arr[i * 3] += driftX;
          arr[i * 3 + 1] -= dt * 11.5;
          if (arr[i * 3 + 1] < -0.3) arr[i * 3 + 1] = 10.2;
          if (arr[i * 3] > 9) arr[i * 3] = -9;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Anemometer spin matches wind speed
      stAnemo.rotation.y += dt * (1.2 + wind * 0.22);

      // Update spatial selection ring
      if (selected) {
        const [rx, ry, rz, scale] = targetPositions[selected];
        selectionRing.visible = true;
        selectionRing.position.set(rx, ry + 0.04, rz);
        selectionRing.scale.setScalar(scale * (1 + Math.sin(elapsed * 3) * 0.03));
      } else {
        selectionRing.visible = false;
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      updateScene(dt, elapsed);
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 500;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      Object.values(plantGeos).forEach((g) => g.dispose());
      Object.values(rootGeos).forEach((g) => g.dispose());
      terrainGeo.dispose();
      bedrockGeo.dispose();
      subsoilGeo.dispose();
      topsoilBandGeo.dispose();
      waterTableGeo.dispose();
      floodWaterGeo.dispose();
      canalWaterGeo.dispose();
      sprayGeo.dispose();
      rainGeo.dispose();
      topsoilTex.map.dispose();
      topsoilTex.bumpMap.dispose();
      strataTex.map.dispose();
      solarTex.dispose();
      bladeTex.dispose();
      skirtTex.dispose();
      topsoilMat.dispose();
      subsoilMat.dispose();
      bedrockMat.dispose();
      waterTableMat.dispose();
      waterMat.dispose();
      stalkMatA.dispose();
      stalkMatB.dispose();
      rootMatA.dispose();
      rootMatB.dispose();
      rainMat.dispose();
      sprayMat.dispose();
      renderer.dispose();
    };
  }, []);

  const inspectedDetails: InspectInfo | null = useMemo(() => {
    if (!inspectedTarget) return null;
    if (inspectedTarget === 'plotA') {
      return {
        id: 'plotA',
        title: `Plot A · ${seedA.name}`,
        subtitle: `${seedA.cropCategory} (${seedA.botanicalName})`,
        metrics: [
          { label: 'Canopy Vigor', value: `${responseA.vitality}%` },
          { label: 'Canopy Temp', value: `${responseA.canopyTempC}°C` },
          { label: 'Root Depth', value: `${responseA.rootDepthCm} cm` },
          { label: 'Drought Buffer', value: seedA.tolerance.drought },
        ],
      };
    }
    if (inspectedTarget === 'plotB') {
      return {
        id: 'plotB',
        title: `Plot B · ${seedB.name}`,
        subtitle: `${seedB.cropCategory} (${seedB.botanicalName})`,
        metrics: [
          { label: 'Canopy Vigor', value: `${responseB.vitality}%` },
          { label: 'Canopy Temp', value: `${responseB.canopyTempC}°C` },
          { label: 'Root Depth', value: `${responseB.rootDepthCm} cm` },
          { label: 'Drought Buffer', value: seedB.tolerance.drought },
        ],
      };
    }
    if (inspectedTarget === 'canal') {
      return {
        id: 'canal',
        title: 'Canal & Drip Manifold',
        subtitle: simulation.irrigationAvailable ? 'Automated micro-irrigation active' : 'Canal standby (dry mode)',
        metrics: [
          { label: 'Irrigation Flow', value: simulation.irrigationAvailable ? '4.2 L/hr·m²' : '0.0 L/hr' },
          { label: 'Flood Depth', value: simulation.rainfallMm > 1700 ? '+22 cm' : 'Nominal' },
          { label: 'Humidity', value: `${simulation.humidityPct}%` },
          { label: 'Cooling Delta', value: simulation.irrigationAvailable ? '-2.6°C' : '0.0°C' },
        ],
      };
    }
    if (inspectedTarget === 'soil') {
      return {
        id: 'soil',
        title: `Soil Profile · ${selectedRegion.majorSoilType}`,
        subtitle: `${selectedRegion.name} stratified horizon cutaway`,
        metrics: [
          { label: 'Soil Moisture', value: `${simulation.soilMoisturePct}% VWC` },
          { label: 'Water Table', value: `${Math.max(20, Math.round(180 - simulation.soilMoisturePct * 1.45))} cm` },
          { label: 'pH Range', value: selectedRegion.soilOverview.phRange },
          { label: 'Organic Carbon', value: selectedRegion.soilOverview.organicCarbon },
        ],
      };
    }
    return {
      id: 'station',
      title: 'Agro-Weather Telemetry Node',
      subtitle: 'Solar-powered microclimate & anemometer tower',
      metrics: [
        { label: 'Wind Speed', value: `${windSpeedKmh} km/h` },
        { label: 'Solar Time', value: `${Math.floor(solarHour)}:${solarHour % 1 === 0 ? '00' : '30'}` },
        { label: 'Air Temp', value: `${simulation.temperatureC}°C` },
        { label: 'Rainfall Input', value: `${simulation.rainfallMm} mm` },
      ],
    };
  }, [inspectedTarget, seedA, seedB, responseA, responseB, simulation, selectedRegion, windSpeedKmh, solarHour]);

  const applySimPreset = (preset: SimulationSettings['preset']) => {
    const presetConfigs: Record<
      SimulationSettings['preset'],
      Partial<SimulationSettings>
    > = {
      normal: {
        rainfallMm: selectedRegion.avgRainfallMm,
        temperatureC: selectedRegion.avgTempC,
        soilMoisturePct: 58,
        humidityPct: 64,
        irrigationAvailable: true,
      },
      drought: {
        rainfallMm: 340,
        temperatureC: 37,
        soilMoisturePct: 18,
        humidityPct: 31,
        irrigationAvailable: false,
      },
      heavy_rain: {
        rainfallMm: 1850,
        temperatureC: 26,
        soilMoisturePct: 86,
        humidityPct: 89,
        irrigationAvailable: true,
      },
      flood: {
        rainfallMm: 2350,
        temperatureC: 25,
        soilMoisturePct: 95,
        humidityPct: 94,
        irrigationAvailable: true,
      },
      heatwave: {
        rainfallMm: 520,
        temperatureC: 42,
        soilMoisturePct: 24,
        humidityPct: 28,
        irrigationAvailable: false,
      },
      water_scarcity: {
        rainfallMm: 450,
        temperatureC: 34,
        soilMoisturePct: 28,
        humidityPct: 40,
        irrigationAvailable: false,
      },
    };
    setSimulation((prev) => ({ ...prev, preset, ...presetConfigs[preset] }));
    if (preset === 'drought' || preset === 'water_scarcity') {
      setWindSpeedKmh(22);
    } else if (preset === 'heavy_rain' || preset === 'flood') {
      setWindSpeedKmh(30);
    } else {
      setWindSpeedKmh(14);
    }
  };

  const toggleFullscreen = () => {
    if (!containerWrapRef.current) return;
    if (!document.fullscreenElement) {
      containerWrapRef.current.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-28 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152A21]">
            3D Agricultural Digital Twin
          </h1>
          <p className="text-xs sm:text-sm text-[#66746B]">
            Species-accurate crops, subsurface root X-ray, thermal stress fields, and interactive telemetry ({selectedRegion.name}).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTransparency((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#DCE6D8] text-xs font-semibold text-[#173B2B] hover:bg-[#EAF2E5] cursor-pointer"
        >
          <Info className="w-4 h-4" />
          <span>Scientific Transparency</span>
        </button>
      </div>

      {showTransparency && (
        <div className="rounded-2xl bg-white border border-[#DCE6D8] p-4 text-xs text-[#152A21] grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <strong className="block text-[#173B2B]">Digital Twin Engine</strong>
            <span className="text-[#66746B]">
              PBR WebGL twin comparing species canopy vigor, root architecture depth (fibrous vs deep taproot), transpiration cooling, and water table height.
            </span>
          </div>
          <div>
            <strong className="block text-[#173B2B]">Baseline & Climate Source</strong>
            <span className="text-[#66746B]">
              {selectedRegion.rainfallPeriod}; varietal stress bounds compiled from ICAR-NBPGR, IRRI & ICRISAT records.
            </span>
          </div>
          <div>
            <strong className="block text-[#173B2B]">Interactive Controls</strong>
            <span className="text-[#66746B]">
              Click any 3D plot, irrigation canal, soil horizon, or weather tower directly in the scene to inspect subsurface & canopy telemetry.
            </span>
          </div>
        </div>
      )}

      {/* 3D Viewport Container */}
      <div
        ref={containerWrapRef}
        className="relative w-full h-[580px] sm:h-[660px] rounded-3xl overflow-hidden border border-[#DCE6D8] bg-[#DCE9D7]"
      >
        {webglUnavailable ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-2 bg-[#EAF2E5]">
            <p className="font-display text-base font-semibold text-[#152A21]">
              WebGL 3D Context Unavailable
            </p>
            <p className="text-xs text-[#66746B] max-w-md">
              Your browser environment suspended WebGL rendering. Variety stress comparison metrics remain active below.
            </p>
          </div>
        ) : (
          <div ref={mountRef} className="w-full h-full" />
        )}

        {/* Top-Left Compact HUD Readout (no backdrop-blur over WebGL) */}
        <div className="absolute top-3 left-3 z-10 space-y-2 pointer-events-auto max-w-[300px]">
          <div className="rounded-xl bg-[#152A21]/90 text-white px-3 py-2 text-xs space-y-0.5 shadow-md">
            <div className="font-semibold flex items-center justify-between gap-3">
              <span>Plot A: {seedA.name}</span>
              <span className="font-mono-tabular text-[#A4E063]">{responseA.vitality}% vigor</span>
            </div>
            <div className="font-semibold flex items-center justify-between gap-3">
              <span>Plot B: {seedB.name}</span>
              <span className="font-mono-tabular text-[#A4E063]">{responseB.vitality}% vigor</span>
            </div>
            <div className="text-[10px] text-white/70 pt-0.5">
              Click any plot, canal, soil cutaway, or tower to inspect
            </div>
          </div>

          {inspectedDetails && (
            <div className="rounded-xl bg-white/95 border border-[#DCE6D8] p-3 text-xs shadow-lg space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold text-[#152A21]">{inspectedDetails.title}</div>
                  <div className="text-[10px] text-[#66746B]">{inspectedDetails.subtitle}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedTarget(null)}
                  aria-label="Close inspection card"
                  className="text-[#66746B] hover:text-[#152A21] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {inspectedDetails.metrics.map((m) => (
                  <div key={m.label} className="rounded-lg bg-[#F8FAF4] px-2 py-1 border border-[#DCE6D8]/70">
                    <span className="block text-[9px] text-[#66746B]">{m.label}</span>
                    <strong className="font-mono-tabular text-[11px] text-[#173B2B]">{m.value}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Utility & Visualization Mode Switcher */}
        <div className="absolute top-3 right-3 z-10 flex flex-wrap items-center justify-end gap-1.5 pointer-events-auto">
          <div className="hidden md:flex items-center p-0.5 rounded-xl bg-white/95 border border-[#DCE6D8]">
            {(
              [
                { id: 'pbr', label: 'PBR', icon: Sprout },
                { id: 'moisture', label: 'Moisture', icon: Droplets },
                { id: 'thermal', label: 'Thermal IR', icon: Thermometer },
                { id: 'xray', label: 'Soil X-Ray', icon: Layers },
              ] as const
            ).map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setVizMode(m.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                    vizMode === m.id
                      ? 'bg-[#173B2B] text-white'
                      : 'text-[#152A21] hover:bg-[#EAF2E5]'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{m.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setSimulation((p) => ({ ...p, splitView: !p.splitView }))}
            className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
              simulation.splitView
                ? 'bg-[#263C91] text-white border-[#263C91]'
                : 'bg-white/95 text-[#152A21] border-[#DCE6D8]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Before / After</span>
          </button>
          <button
            type="button"
            onClick={() => applyCameraPreset('overview')}
            title="Reset Camera"
            className="w-9 h-9 rounded-xl bg-white/95 border border-[#DCE6D8] flex items-center justify-center text-[#152A21] cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="w-9 h-9 rounded-xl bg-white/95 border border-[#DCE6D8] flex items-center justify-center text-[#152A21] cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Before/After Comparison Card */}
        {simulation.splitView && (
          <div className="absolute top-20 right-3 w-72 z-10 rounded-2xl bg-white/95 border border-[#DCE6D8] p-3.5 text-xs space-y-2 shadow-lg">
            <div className="font-semibold text-[#152A21]">
              Baseline vs Simulated Stress Delta
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#F8FAF4] p-2">
                <span className="text-[10px] text-[#66746B] block">Baseline ({baselineSim.rainfallMm}mm)</span>
                <strong className="font-mono-tabular text-[#173B2B] block">
                  A: {baseResponseA.vitality}% · B: {baseResponseB.vitality}%
                </strong>
              </div>
              <div className="rounded-xl bg-[#EAF2E5] p-2">
                <span className="text-[10px] text-[#66746B] block">Simulated ({simulation.rainfallMm}mm)</span>
                <strong className="font-mono-tabular text-[#263C91] block">
                  A: {responseA.vitality}% · B: {responseB.vitality}%
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Tabbed Bottom Control Dock */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[96%] max-w-4xl z-20 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="px-4 py-1 rounded-t-xl bg-[#152A21] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
          </button>

          {!dockCollapsed && (
            <div className="w-full rounded-2xl bg-[#F8FAF4]/95 border border-[#DCE6D8] shadow-xl p-3 space-y-2.5">
              {/* Dock Tabs + Preset Scenarios */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-[#DCE6D8] text-[11px]">
                  {(
                    [
                      ['climate', 'Climate & Sun'],
                      ['crops', 'Plots & Roots'],
                      ['overlays', 'Views & Overlay'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDockTab(id)}
                      className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                        dockTab === id ? 'bg-[#173B2B] text-white' : 'text-[#66746B] hover:text-[#152A21]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      ['normal', 'Normal'],
                      ['drought', 'Drought'],
                      ['heavy_rain', 'Heavy Rain'],
                      ['flood', 'Flood'],
                      ['heatwave', 'Heatwave'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applySimPreset(id)}
                      className={`px-2 py-1 rounded-lg text-[10px] font-semibold border cursor-pointer ${
                        simulation.preset === id
                          ? 'bg-[#263C91] text-white border-[#263C91]'
                          : 'bg-white text-[#152A21] border-[#DCE6D8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {dockTab === 'climate' && (
                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 text-[11px]">
                  <div>
                    <div className="flex justify-between">
                      <span className="text-[#66746B]">Rainfall</span>
                      <strong className="font-mono-tabular">{simulation.rainfallMm}mm</strong>
                    </div>
                    <input
                      type="range"
                      min={200}
                      max={2500}
                      step={50}
                      value={simulation.rainfallMm}
                      onChange={(e) => setSimulation((p) => ({ ...p, rainfallMm: Number(e.target.value) }))}
                      className="w-full accent-[#173B2B]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span className="text-[#66746B]">Temp</span>
                      <strong className="font-mono-tabular">{simulation.temperatureC}°C</strong>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={45}
                      step={1}
                      value={simulation.temperatureC}
                      onChange={(e) => setSimulation((p) => ({ ...p, temperatureC: Number(e.target.value) }))}
                      className="w-full accent-[#EB7D34]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span className="text-[#66746B]">Moisture</span>
                      <strong className="font-mono-tabular">{simulation.soilMoisturePct}%</strong>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={95}
                      step={2}
                      value={simulation.soilMoisturePct}
                      onChange={(e) => setSimulation((p) => ({ ...p, soilMoisturePct: Number(e.target.value) }))}
                      className="w-full accent-[#263C91]"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span className="text-[#66746B] inline-flex items-center gap-0.5">
                        <Sun className="w-3 h-3" /> Sun
                      </span>
                      <strong className="font-mono-tabular">
                        {Math.floor(solarHour)}:{solarHour % 1 === 0 ? '00' : '30'}
                      </strong>
                    </div>
                    <input
                      type="range"
                      min={6.5}
                      max={18}
                      step={0.5}
                      value={solarHour}
                      onChange={(e) => setSolarHour(Number(e.target.value))}
                      className="w-full accent-amber-500"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between">
                      <span className="text-[#66746B]">Wind</span>
                      <strong className="font-mono-tabular">{windSpeedKmh} km/h</strong>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={40}
                      step={2}
                      value={windSpeedKmh}
                      onChange={(e) => setWindSpeedKmh(Number(e.target.value))}
                      className="w-full accent-[#488D2B]"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#66746B]">Drip</span>
                    <button
                      type="button"
                      onClick={() => setSimulation((p) => ({ ...p, irrigationAvailable: !p.irrigationAvailable }))}
                      className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                        simulation.irrigationAvailable
                          ? 'bg-[#76B943] text-[#152A21]'
                          : 'bg-white border border-[#DCE6D8] text-[#66746B]'
                      }`}
                    >
                      {simulation.irrigationAvailable ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>
              )}

              {dockTab === 'crops' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl bg-white border border-[#DCE6D8] p-2 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#173B2B] shrink-0">Plot A:</span>
                      <select
                        value={seedA.id}
                        onChange={(e) =>
                          setSimulation((p) => ({ ...p, compareSeedIds: [e.target.value, p.compareSeedIds[1]] }))
                        }
                        className="w-full h-7 px-2 rounded-lg bg-[#F8FAF4] border border-[#DCE6D8] text-xs"
                      >
                        {SEED_VARIETIES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.cropCategory})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#66746B]">
                      <span>Roots: {rootMorphA === 'deep_taproot' ? 'Deep Taproot (~142cm)' : 'Shallow Fibrous (~46cm)'}</span>
                      <span className="font-mono-tabular font-semibold text-[#152A21]">
                        Canopy {responseA.canopyTempC}°C
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl bg-white border border-[#DCE6D8] p-2 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#263C91] shrink-0">Plot B:</span>
                      <select
                        value={seedB.id}
                        onChange={(e) =>
                          setSimulation((p) => ({ ...p, compareSeedIds: [p.compareSeedIds[0], e.target.value] }))
                        }
                        className="w-full h-7 px-2 rounded-lg bg-[#F8FAF4] border border-[#DCE6D8] text-xs"
                      >
                        {SEED_VARIETIES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name} ({s.cropCategory})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[#66746B]">
                      <span>Roots: {rootMorphB === 'deep_taproot' ? 'Deep Taproot (~142cm)' : 'Shallow Fibrous (~46cm)'}</span>
                      <span className="font-mono-tabular font-semibold text-[#152A21]">
                        Canopy {responseB.canopyTempC}°C
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {dockTab === 'overlays' && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#66746B] font-medium">Shader Layer:</span>
                    {(
                      [
                        ['pbr', 'Realistic PBR'],
                        ['moisture', 'Root Moisture'],
                        ['thermal', 'Thermal IR'],
                        ['xray', 'Soil Cutaway'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setVizMode(id)}
                        className={`px-2.5 py-1 rounded-lg font-semibold border cursor-pointer ${
                          vizMode === id
                            ? 'bg-[#173B2B] text-white border-[#173B2B]'
                            : 'bg-white text-[#152A21] border-[#DCE6D8]'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1">
                    <Camera className="w-3.5 h-3.5 text-[#66746B]" />
                    {(['overview', 'soil', 'canopy', 'station'] as const).map((cam) => (
                      <button
                        key={cam}
                        type="button"
                        onClick={() => applyCameraPreset(cam)}
                        className={`px-2.5 py-1 rounded-lg capitalize border cursor-pointer ${
                          cameraPreset === cam
                            ? 'bg-[#263C91] text-white border-[#263C91]'
                            : 'bg-white text-[#152A21] border-[#DCE6D8]'
                        }`}
                      >
                        {cam}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
