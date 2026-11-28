import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Columns2,
  Info,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { useAppState } from '../context/AppStateContext';
import { SEED_VARIETIES } from '../data/seedSphereData';
import { SeedVariety, SimulationSettings } from '../types/seedsphere';

// Pre-allocated scratch math objects (zero GC in render loop)
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();

function evaluateSeedStress(seed: SeedVariety, sim: SimulationSettings) {
  const [minR, maxR] = seed.rainfallRangeMm;
  const [minT, maxT] = seed.tempRangeC;

  let moistureFit = 100;
  if (sim.rainfallMm < minR) {
    const deficit = (minR - sim.rainfallMm) / minR;
    const droughtBuffer =
      seed.tolerance.drought === 'Verified High'
        ? 0.45
        : seed.tolerance.drought === 'Verified Moderate'
          ? 0.72
          : 1.0;
    moistureFit = Math.max(18, Math.round(100 - deficit * 100 * droughtBuffer));
  } else if (sim.rainfallMm > maxR) {
    const excess = (sim.rainfallMm - maxR) / maxR;
    const floodBuffer =
      seed.tolerance.flood === 'Verified High'
        ? 0.3
        : seed.tolerance.flood === 'Verified Moderate'
          ? 0.65
          : 1.15;
    moistureFit = Math.max(15, Math.round(100 - excess * 95 * floodBuffer));
  }

  let thermalFit = 100;
  if (sim.temperatureC > maxT) {
    const over = sim.temperatureC - maxT;
    const heatBuffer = seed.tolerance.heat === 'Verified High' ? 0.5 : 1.0;
    thermalFit = Math.max(20, Math.round(100 - over * 10 * heatBuffer));
  } else if (sim.temperatureC < minT) {
    thermalFit = Math.max(25, Math.round(100 - (minT - sim.temperatureC) * 10));
  }

  const irrigationBoost = sim.irrigationAvailable && sim.rainfallMm < minR ? 14 : 0;
  const vitality = Math.min(98, Math.max(15, Math.round((moistureFit * 0.6 + thermalFit * 0.4) + irrigationBoost)));
  return { vitality, moistureFit, thermalFit };
}

export const Simulation3DScreen: React.FC = () => {
  const { simulation, setSimulation, selectedRegion } = useAppState();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const containerWrapRef = useRef<HTMLDivElement | null>(null);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showTransparency, setShowTransparency] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<'overview' | 'soil' | 'canopy'>('overview');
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

  // Mutable ref holding latest simulation & vitality state for Three.js without re-creating renderer
  const liveParamsRef = useRef({
    simulation,
    vitalityA: responseA.vitality,
    vitalityB: responseB.vitality,
    cameraPreset,
  });
  liveParamsRef.current = {
    simulation,
    vitalityA: responseA.vitality,
    vitalityB: responseB.vitality,
    cameraPreset,
  };

  const cameraMoveRef = useRef<{
    active: boolean;
    targetPos: THREE.Vector3;
    targetLook: THREE.Vector3;
  }>({
    active: false,
    targetPos: new THREE.Vector3(14, 10, 15),
    targetLook: new THREE.Vector3(0, 0.8, 0),
  });

  const applyCameraPreset = (preset: 'overview' | 'soil' | 'canopy') => {
    setCameraPreset(preset);
    if (preset === 'overview') {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(14, 10, 15),
        targetLook: new THREE.Vector3(0, 0.8, 0),
      };
    } else if (preset === 'soil') {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(0, 2.2, 16.5),
        targetLook: new THREE.Vector3(0, -0.6, 0),
      };
    } else {
      cameraMoveRef.current = {
        active: true,
        targetPos: new THREE.Vector3(6.5, 4.2, 7.5),
        targetLook: new THREE.Vector3(-1.5, 1.0, 0),
      };
    }
  };

  // Initialize Three.js WebGL scene once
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
    renderer.toneMappingExposure = 1.08;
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

    const scene = new THREE.Scene();
    const skyColor = new THREE.Color('#DCE9D7');
    scene.background = skyColor;
    scene.fog = new THREE.FogExp2(0xdce9d7, 0.016);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      45,
      (container.clientWidth || 800) / (container.clientHeight || 500),
      0.1,
      200
    );
    camera.position.set(14, 10, 15);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 6;
    controls.maxDistance = 32;
    controls.target.set(0, 0.8, 0);
    controls.addEventListener('start', () => {
      cameraMoveRef.current.active = false;
    });

    // Studio & Outdoor Daylight Lighting Rig
    const hemi = new THREE.HemisphereLight(0xf3f9ff, 0x5c4433, 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff5dc, 1.85);
    sun.position.set(14, 22, 12);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xcbe8ff, 0.45);
    rim.position.set(-12, 8, -14);
    scene.add(rim);

    // Distant Horizon Ground Skirt (natural outdoor perimeter, never floating box)
    const distantGround = new THREE.Mesh(
      new THREE.CircleGeometry(90, 48),
      new THREE.MeshStandardMaterial({ color: 0xb7ccb0, roughness: 0.96, metalness: 0.0 })
    );
    distantGround.rotation.x = -Math.PI / 2;
    distantGround.position.y = -2.25;
    distantGround.receiveShadow = true;
    scene.add(distantGround);

    // 1. Stratified Soil Pedestal (Bedrock, Subsoil, Topsoil)
    const pedestalGroup = new THREE.Group();
    const bedrock = new THREE.Mesh(
      new THREE.BoxGeometry(15.6, 0.9, 11.6),
      new THREE.MeshStandardMaterial({ color: 0x4a433d, roughness: 0.92 })
    );
    bedrock.position.y = -1.75;
    bedrock.receiveShadow = true;
    pedestalGroup.add(bedrock);

    const subsoil = new THREE.Mesh(
      new THREE.BoxGeometry(15.6, 0.85, 11.6),
      new THREE.MeshStandardMaterial({ color: 0x7a4e32, roughness: 0.88 })
    );
    subsoil.position.y = -0.88;
    subsoil.receiveShadow = true;
    pedestalGroup.add(subsoil);

    // Topsoil terrain with gentle elevation ridges
    const terrainGeo = new THREE.PlaneGeometry(15.6, 11.6, 36, 28);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const hill =
        Math.sin(x * 0.4) * 0.14 +
        Math.cos(z * 0.45) * 0.12 +
        (x < -5.2 ? 0.35 : 0);
      posAttr.setY(i, hill);
    }
    terrainGeo.computeVertexNormals();
    const topsoilMat = new THREE.MeshStandardMaterial({
      color: 0x5c422c,
      roughness: 0.85,
      metalness: 0.02,
    });
    const topsoil = new THREE.Mesh(terrainGeo, topsoilMat);
    topsoil.position.y = -0.35;
    topsoil.receiveShadow = true;
    pedestalGroup.add(topsoil);

    // Topsoil side skirt so elevation seamlessly joins pedestal
    const topsoilBand = new THREE.Mesh(
      new THREE.BoxGeometry(15.6, 0.42, 11.6),
      topsoilMat
    );
    topsoilBand.position.y = -0.45;
    pedestalGroup.add(topsoilBand);
    scene.add(pedestalGroup);

    // 2. Irrigation Canal & Dynamic Flood Water Surface
    const canalBed = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.18, 11.2),
      new THREE.MeshStandardMaterial({ color: 0x3b4846, roughness: 0.8 })
    );
    canalBed.position.set(0, -0.32, 0);
    scene.add(canalBed);

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: 0x2f85a6,
      roughness: 0.15,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
      clearcoat: 0.8,
    });
    const waterMesh = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.12, 11.4), waterMat);
    waterMesh.position.set(0, -0.55, 0);
    scene.add(waterMesh);

    const canalWater = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.2, 11.1), waterMat);
    canalWater.position.set(0, -0.22, 0);
    scene.add(canalWater);

    // 3. Composite Multi-Part Agro-Weather Station Prop (5 parts: base, mast, solar panel, sensor housing, anemometer)
    const stationGroup = new THREE.Group();
    const stBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.38, 0.2, 16),
      new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.65, metalness: 0.4 })
    );
    stBase.position.y = 0.1;
    const stMast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 2.1, 12),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.3, metalness: 0.85 })
    );
    stMast.position.y = 1.15;
    const stBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.38, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xf8faf4, roughness: 0.4, metalness: 0.1 })
    );
    stBox.position.set(0, 1.35, 0.14);
    const stPanel = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.04, 0.45),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.2, metalness: 0.7 })
    );
    stPanel.position.set(0, 1.9, -0.15);
    stPanel.rotation.x = 0.45;
    const stAnemo = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.06, 8),
      new THREE.MeshStandardMaterial({ color: 0x173b2b, roughness: 0.5, metalness: 0.3 })
    );
    stAnemo.position.set(0, 2.25, 0);
    stationGroup.add(stBase, stMast, stBox, stPanel, stAnemo);
    stationGroup.position.set(0, -0.32, -4.6);
    stationGroup.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = !isSoftwareGl;
    });
    scene.add(stationGroup);

    // 4. Composite Field Trees along Western Perimeter (trunk + 2 foliage crowns each)
    const treePositions: Array<[number, number, number]> = [
      [-6.3, -0.1, -3.8],
      [-6.5, -0.1, 0.2],
      [-6.2, -0.1, 3.9],
    ];
    treePositions.forEach(([tx, ty, tz]) => {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.18, 1.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.92 })
      );
      trunk.position.y = 0.7;
      const crown1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.72, 1),
        new THREE.MeshStandardMaterial({ color: 0x3b7a36, roughness: 0.78 })
      );
      crown1.position.set(0, 1.65, 0);
      const crown2 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.5, 1),
        new THREE.MeshStandardMaterial({ color: 0x539441, roughness: 0.72 })
      );
      crown2.position.set(0.32, 1.45, 0.22);
      tree.add(trunk, crown1, crown2);
      tree.position.set(tx, ty, tz);
      tree.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) o.castShadow = !isSoftwareGl;
      });
      scene.add(tree);
    });

    // 5. Instanced Crop Plots (Left Plot = Variety A, Right Plot = Variety B)
    const STALK_COUNT = 160;
    const stalkGeo = new THREE.ConeGeometry(0.08, 1.0, 5);
    stalkGeo.translate(0, 0.5, 0);
    const stalkMatA = new THREE.MeshStandardMaterial({ color: 0x62a83b, roughness: 0.65 });
    const stalkMatB = new THREE.MeshStandardMaterial({ color: 0x76b943, roughness: 0.65 });

    const plotA = new THREE.InstancedMesh(stalkGeo, stalkMatA, STALK_COUNT);
    const plotB = new THREE.InstancedMesh(stalkGeo, stalkMatB, STALK_COUNT);
    plotA.castShadow = !isSoftwareGl;
    plotB.castShadow = !isSoftwareGl;

    const coordsA: Array<{ x: number; z: number; seedRand: number }> = [];
    const coordsB: Array<{ x: number; z: number; seedRand: number }> = [];

    for (let i = 0; i < STALK_COUNT; i++) {
      const row = Math.floor(i / 16);
      const col = i % 16;
      const jitterX = Math.sin(i * 12.9898) * 0.11;
      const jitterZ = Math.cos(i * 78.233) * 0.11;
      coordsA.push({ x: -4.8 + col * 0.27 + jitterX, z: -3.6 + row * 0.76 + jitterZ, seedRand: (i % 7) * 0.04 });
      coordsB.push({ x: 1.2 + col * 0.36 + jitterX, z: -3.6 + row * 0.76 + jitterZ, seedRand: (i % 5) * 0.05 });
    }

    scene.add(plotA, plotB);

    // 6. Rain Particle System
    const RAIN_COUNT = 550;
    const rainPositions = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      rainPositions[i * 3] = (Math.random() - 0.5) * 16;
      rainPositions[i * 3 + 1] = Math.random() * 10;
      rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.PointsMaterial({
      color: 0x9bd1eb,
      size: 0.09,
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
      const { simulation: sim, vitalityA, vitalityB } = liveParamsRef.current;

      // Smoothly move camera if preset clicked
      if (cameraMoveRef.current.active) {
        camera.position.lerp(cameraMoveRef.current.targetPos, 1 - Math.exp(-5 * dt));
        controls.target.lerp(cameraMoveRef.current.targetLook, 1 - Math.exp(-5 * dt));
        if (camera.position.distanceTo(cameraMoveRef.current.targetPos) < 0.08) {
          cameraMoveRef.current.active = false;
        }
      }

      // Soil moisture visual color interpolation (dry ochre vs moist dark loam)
      const moistureNorm = THREE.MathUtils.clamp(sim.soilMoisturePct / 100, 0, 1);
      _color.setHex(0x9a754c).lerp(new THREE.Color(0x3a2b1d), moistureNorm);
      topsoilMat.color.lerp(_color, 1 - Math.exp(-6 * dt));

      // Flood water height based on rainfall & flood preset
      const floodLevel =
        sim.preset === 'flood' || sim.rainfallMm > 1700
          ? -0.14 + Math.min(0.28, ((sim.rainfallMm - 1600) / 900) * 0.25)
          : -0.62;
      waterMesh.position.y = THREE.MathUtils.damp(waterMesh.position.y, floodLevel, 4, dt);
      canalWater.visible = sim.irrigationAvailable || sim.rainfallMm > 550;

      // Update Plot A & Plot B stalk heights & foliage chlorophyll colors
      const hA = 0.35 + (vitalityA / 100) * 1.15;
      const hB = 0.35 + (vitalityB / 100) * 1.15;
      const swayAmp = sim.rainfallMm > 1300 ? 0.09 : 0.04;

      for (let i = 0; i < STALK_COUNT; i++) {
        const cA = coordsA[i];
        _dummy.position.set(cA.x, -0.33, cA.z);
        _dummy.rotation.set(Math.sin(elapsed * 1.8 + cA.x) * swayAmp, cA.seedRand * 10, 0);
        _dummy.scale.set(1, hA * (0.9 + cA.seedRand), 1);
        _dummy.updateMatrix();
        plotA.setMatrixAt(i, _dummy.matrix);

        const cB = coordsB[i];
        _dummy.position.set(cB.x, -0.33, cB.z);
        _dummy.rotation.set(Math.sin(elapsed * 1.8 + cB.x) * swayAmp, cB.seedRand * 10, 0);
        _dummy.scale.set(1, hB * (0.9 + cB.seedRand), 1);
        _dummy.updateMatrix();
        plotB.setMatrixAt(i, _dummy.matrix);
      }
      plotA.instanceMatrix.needsUpdate = true;
      plotB.instanceMatrix.needsUpdate = true;

      _color.setHex(0xb89640).lerp(new THREE.Color(0x3f8f29), vitalityA / 100);
      stalkMatA.color.lerp(_color, 1 - Math.exp(-5 * dt));

      _color.setHex(0xb89640).lerp(new THREE.Color(0x52a832), vitalityB / 100);
      stalkMatB.color.lerp(_color, 1 - Math.exp(-5 * dt));

      // Rain particles
      const raining = sim.rainfallMm > 1150 || sim.preset === 'heavy_rain' || sim.preset === 'flood';
      rainMat.opacity = THREE.MathUtils.damp(rainMat.opacity, raining ? 0.72 : 0, 5, dt);
      if (rainMat.opacity > 0.02) {
        const arr = rainGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < RAIN_COUNT; i++) {
          arr[i * 3 + 1] -= dt * 9.5;
          if (arr[i * 3 + 1] < -0.3) arr[i * 3 + 1] = 9.5;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Spin anemometer cup
      stAnemo.rotation.y += dt * (1.2 + (sim.rainfallMm / 1200) * 2.5);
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
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      controls.dispose();
      terrainGeo.dispose();
      stalkGeo.dispose();
      rainGeo.dispose();
      topsoilMat.dispose();
      waterMat.dispose();
      stalkMatA.dispose();
      stalkMatB.dispose();
      rainMat.dispose();
      renderer.dispose();
    };
  }, []);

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
            Interactive terrain, stratified soil profile, and dual-variety stress response simulation ({selectedRegion.name} baseline).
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
            <strong className="block text-[#173B2B]">Model & Assumptions</strong>
            <span className="text-[#66746B]">
              SeedSphere Visual ResponseTwin v1 (Conceptual). Scales canopy vigor and water inundation using documented rainfall/temperature envelopes and stress traits.
            </span>
          </div>
          <div>
            <strong className="block text-[#173B2B]">Baseline Data Source</strong>
            <span className="text-[#66746B]">
              {selectedRegion.rainfallPeriod}; variety tolerances from ICAR-NBPGR / IRRI / ICRISAT records.
            </span>
          </div>
          <div>
            <strong className="block text-[#173B2B]">Known Limitations</strong>
            <span className="text-[#66746B]">
              Does not replace mechanistic DSSAT/APSIM crop growth models or local multi-season field trials.
            </span>
          </div>
        </div>
      )}

      {/* 3D Viewport Container */}
      <div
        ref={containerWrapRef}
        className="relative w-full h-[540px] sm:h-[620px] rounded-3xl overflow-hidden border border-[#DCE6D8] bg-[#DCE9D7]"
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

        {/* Top-Left Minimal Spec Readout (no backdrop-blur over WebGL) */}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="rounded-xl bg-[#152A21]/85 text-white px-3 py-2 text-xs space-y-0.5">
            <div className="font-semibold">
              Plot A (Left): {seedA.name} ·{' '}
              <span className="font-mono-tabular text-[#A4E063]">{responseA.vitality}% vigor</span>
            </div>
            <div className="font-semibold">
              Plot B (Right): {seedB.name} ·{' '}
              <span className="font-mono-tabular text-[#A4E063]">{responseB.vitality}% vigor</span>
            </div>
          </div>
        </div>

        {/* Top-Right Compact Camera & Split Controls */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() =>
              setSimulation((p) => ({ ...p, splitView: !p.splitView }))
            }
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

        {/* Split Before/After Comparison Overlay when enabled */}
        {simulation.splitView && (
          <div className="absolute top-20 left-3 right-3 sm:right-auto sm:w-80 z-10 rounded-2xl bg-white/95 border border-[#DCE6D8] p-3.5 text-xs space-y-2 shadow-lg">
            <div className="font-semibold text-[#152A21]">
              Baseline vs Simulated Comparison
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

        {/* Collapsible Bottom Control Dock (per 3D Ergonomic UI spec) */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[95%] max-w-4xl z-20 flex flex-col items-center">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="px-4 py-1 rounded-t-xl bg-[#152A21] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
          </button>

          {!dockCollapsed && (
            <div className="w-full rounded-2xl bg-[#F8FAF4]/95 border border-[#DCE6D8] shadow-xl p-3.5 space-y-3">
              {/* Scenario Presets + Camera Views */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['normal', 'Normal'],
                      ['drought', 'Drought'],
                      ['heavy_rain', 'Heavy Rain'],
                      ['flood', 'Flood'],
                      ['heatwave', 'Heatwave'],
                      ['water_scarcity', 'Water Scarcity'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => applySimPreset(id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        simulation.preset === id
                          ? 'bg-[#173B2B] text-white border-[#173B2B]'
                          : 'bg-white text-[#152A21] border-[#DCE6D8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 text-[11px]">
                  <Camera className="w-3.5 h-3.5 text-[#66746B]" />
                  {(['overview', 'soil', 'canopy'] as const).map((cam) => (
                    <button
                      key={cam}
                      type="button"
                      onClick={() => applyCameraPreset(cam)}
                      className={`px-2 py-1 rounded-lg capitalize border cursor-pointer ${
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

              {/* Environment Sliders */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-[11px]">
                <div>
                  <div className="flex justify-between">
                    <span className="text-[#66746B]">Rainfall</span>
                    <strong className="font-mono-tabular">{simulation.rainfallMm} mm</strong>
                  </div>
                  <input
                    type="range"
                    min={200}
                    max={2500}
                    step={50}
                    value={simulation.rainfallMm}
                    onChange={(e) =>
                      setSimulation((p) => ({ ...p, rainfallMm: Number(e.target.value) }))
                    }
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
                    onChange={(e) =>
                      setSimulation((p) => ({ ...p, temperatureC: Number(e.target.value) }))
                    }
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
                    onChange={(e) =>
                      setSimulation((p) => ({ ...p, soilMoisturePct: Number(e.target.value) }))
                    }
                    className="w-full accent-[#263C91]"
                  />
                </div>
                <div>
                  <div className="flex justify-between">
                    <span className="text-[#66746B]">Humidity</span>
                    <strong className="font-mono-tabular">{simulation.humidityPct}%</strong>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={95}
                    step={2}
                    value={simulation.humidityPct}
                    onChange={(e) =>
                      setSimulation((p) => ({ ...p, humidityPct: Number(e.target.value) }))
                    }
                    className="w-full accent-[#488D2B]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 col-span-2 sm:col-span-1">
                  <span className="text-[#66746B]">Irrigation</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSimulation((p) => ({
                        ...p,
                        irrigationAvailable: !p.irrigationAvailable,
                      }))
                    }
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

              {/* Dual Seed Comparison Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[#66746B] shrink-0">Plot A:</span>
                  <select
                    value={seedA.id}
                    onChange={(e) =>
                      setSimulation((p) => ({
                        ...p,
                        compareSeedIds: [e.target.value, p.compareSeedIds[1]],
                      }))
                    }
                    className="w-full h-8 px-2 rounded-lg bg-white border border-[#DCE6D8] text-xs"
                  >
                    {SEED_VARIETIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[#66746B] shrink-0">Plot B:</span>
                  <select
                    value={seedB.id}
                    onChange={(e) =>
                      setSimulation((p) => ({
                        ...p,
                        compareSeedIds: [p.compareSeedIds[0], e.target.value],
                      }))
                    }
                    className="w-full h-8 px-2 rounded-lg bg-white border border-[#DCE6D8] text-xs"
                  >
                    {SEED_VARIETIES.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
