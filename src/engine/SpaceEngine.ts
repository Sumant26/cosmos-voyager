import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  ALL_PLANETS,
  ALL_SPACE_OBJECTS,
  BLACK_HOLE_CATALOG,
  REAL_STAR_CATALOG,
  WORMHOLE_CATALOG,
  findCatalogRecordById,
  resolveObjectUniversePos,
} from '../core/catalog';
import { C_LIGHT, EARTH_RADIUS_M, clamp, kelvinToRgb } from '../core/constants';
import { daysSinceJ2000 } from '../core/coordinates';
import { evaluateDiscoveries } from '../core/discoveryLog';
import {
  IDENTITY_QUAT,
  evaluateBlackHolePhase,
  evaluatePlanetarySurfaceContact,
  evaluateWormholeTransit,
  stepOrbitLock,
  stepSpacecraft,
  stepSurfaceRover,
} from '../core/flight';
import type { FlightInput, SpacecraftState, SurfaceMode } from '../core/flight';
import {
  addMetersToUniversePos,
  distanceUniverseMeters,
  relativeMeters,
  scaleVec3,
  universePosFromMeters,
} from '../core/math64';
import type { UniversePos } from '../core/math64';
import { selectQuadtreeNodes } from '../core/quadtreeTerrain';
import { stepRealismMetrics } from '../core/realism';
import {
  combinedProperTimeRate,
  lorentzFactor,
  schwarzschildRadius,
  tidalForceInG,
} from '../core/relativity';
import { packStarCatalogBinary, unpackStarChunkToAttributes } from '../core/starCatalogPipeline';
import { findNearestLandmark, normalToLatLonDeg, samplePlanetElevationM } from '../core/terrain';
import { useVoyagerStore } from '../state/useVoyagerStore';
import type { ShaderQuality } from '../state/useVoyagerStore';
import { SpaceAudioSynthesizer } from './audio';
import type { AudioBiome } from './audio';
import { createPlanetMeshHandle, createTerrainPatchMesh } from './planetBuilder';
import type { PlanetMeshHandle } from './planetBuilder';
import { ndcToScreenPct, projectRelativeToRenderSpace } from './projection';
import { BLACK_HOLE_FRAGMENT_SHADER, BLACK_HOLE_VERTEX_SHADER } from './shaders/blackHoleShader';
import { WORMHOLE_FRAGMENT_SHADER, WORMHOLE_VERTEX_SHADER } from './shaders/wormholeShader';
import {
  applyWorkerStarBuffersToPoints,
  createAsteroidGroup,
  createClusterGroup,
  createCmbSphereGroup,
  createCockpitInteriorGroup,
  createCometGroup,
  createCosmicWebGroup,
  createCygnusMassTransferGroup,
  createGalaxyGroup,
  createMagnetarQuasarGroup,
  createNebulaGroup,
  createOrbitLine,
  createPlayerShipGroup,
  createPulsarGroup,
  createRealStarfieldPoints,
  createSolarCoronaGroup,
  createSpacecraftTargetGroup,
} from './spaceObjectsBuilder';
import { CosmosWorkerClient } from './workerClient';

interface BlackHoleMeshEntry {
  readonly id: string;
  readonly rsMeters: number;
  readonly outerFactor: number;
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
  readonly binaryStream?: THREE.Group;
}

interface WormholeMeshEntry {
  readonly id: string;
  readonly throatRadiusM: number;
  readonly mesh: THREE.Mesh;
  readonly material: THREE.ShaderMaterial;
}

interface SpaceObjectMeshEntry {
  readonly id: string;
  readonly group: THREE.Group;
  readonly spinPivot?: THREE.Group;
  readonly spinHz?: number;
}

const QUALITY_STEPS: Record<ShaderQuality, number> = {
  low: 28,
  medium: 48,
  high: 76,
};

function setVec3Uniform(mat: THREE.ShaderMaterial, name: string, vec: THREE.Vector3): void {
  const uniform = mat.uniforms[name] as { value: THREE.Vector3 } | undefined;
  uniform?.value.copy(vec);
}

function setNumberUniform(mat: THREE.ShaderMaterial, name: string, value: number): void {
  const uniform = mat.uniforms[name] as { value: number } | undefined;
  if (uniform) {
    uniform.value = value;
  }
}

export class SpaceEngine {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly audio = new SpaceAudioSynthesizer();

  private readonly planetHandles: PlanetMeshHandle[] = [];
  private readonly blackHoleEntries: BlackHoleMeshEntry[] = [];
  private readonly wormholeEntries: WormholeMeshEntry[] = [];
  private readonly spaceObjectEntries: SpaceObjectMeshEntry[] = [];
  private readonly starfield: THREE.Points;
  private readonly catalogStarsMesh: THREE.Points;
  private readonly catalogStarAnchors: readonly { readonly pos: UniversePos }[];
  private readonly sunCorona: {
    readonly group: THREE.Group;
    readonly material: THREE.ShaderMaterial;
  };
  private readonly sunLight: THREE.DirectionalLight;
  private readonly orbitLinesGroup = new THREE.Group();
  private readonly playerShip: { readonly group: THREE.Group; readonly thrusterGlow: THREE.Mesh };
  private readonly cockpitInterior: THREE.Group;
  private readonly workerClient: CosmosWorkerClient;
  private readonly starCubeTarget: THREE.WebGLCubeRenderTarget | null = null;
  private readonly composer: EffectComposer | null = null;
  private readonly bloomPass: UnrealBloomPass | null = null;

  // Dynamic Quadtree LOD terrain patch state
  private lodActivePlanetId: string | null = null;
  private lodLastSignature = '';
  private lodInFlight = false;
  private readonly lodPatchGroup = new THREE.Group();
  private readonly mountedStreamedPlanetIds = new Set<string>();
  private mountedStreamedStarCount = 0;

  // Orbit-lock & realism state
  private orbitLockPhaseRad = 0;
  private hullTempK = 278;
  private radiationMsvHr = 0.05;
  private deltaVRemainingMs = 120_000;

  private shipState: SpacecraftState;
  private simEpochMs: number = Date.now();
  private rafId: number | null = null;
  private lastFrameTimeMs = 0;
  private telemetryAccumSec = 0;
  private fpsAccumFrames = 0;
  private fpsAccumSec = 0;
  private currentFps = 60;
  private elapsedSec = 0;

  // Input state (mutated in-place, zero allocations)
  private readonly keysDown = new Set<string>();
  private pointerDown = false;
  private pointerPitchDelta = 0;
  private pointerYawDelta = 0;
  private smoothPitch = 0;
  private smoothYaw = 0;
  private smoothRoll = 0;

  // Pre-allocated scratch math objects (zero per-frame GC)
  private readonly scratchQuat = new THREE.Quaternion();
  private readonly chaseCamQuat = new THREE.Quaternion();
  private readonly scratchInvQuat = new THREE.Quaternion();
  private readonly scratchVecA = new THREE.Vector3();
  private readonly scratchVecB = new THREE.Vector3();
  private readonly scratchSunPos = new THREE.Vector3();

  private readonly boundKeyDown: (e: KeyboardEvent) => void;
  private readonly boundKeyUp: (e: KeyboardEvent) => void;
  private readonly boundPointerDown: (e: PointerEvent) => void;
  private readonly boundPointerMove: (e: PointerEvent) => void;
  private readonly boundPointerUp: () => void;
  private readonly boundWheel: (e: WheelEvent) => void;
  private readonly boundResize: () => void;

  public constructor(container: HTMLElement) {
    this.container = container;

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      logarithmicDepthBuffer: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05060c);

    const aspect = (container.clientWidth || 1280) / (container.clientHeight || 720);
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.2, 2e12);

    // Warm observatory atmospheric fill + golden sunlight rim lighting
    this.scene.add(new THREE.AmbientLight(0x3b352f, 0.44));
    this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x261f1a, 0.56));
    this.sunLight = new THREE.DirectionalLight(0xfff1dc, 2.08);
    this.scene.add(this.sunLight);

    // Real Gaia/Hipparcos starfield (instant initial subset, then upgraded off-thread)
    this.starfield = createRealStarfieldPoints();
    this.scene.add(this.starfield);
    this.catalogStarsMesh = createRealStarfieldPoints(4.2e11, 0);
    this.catalogStarsMesh.visible = false;
    this.scene.add(this.catalogStarsMesh);
    this.catalogStarAnchors = REAL_STAR_CATALOG.filter((s) => s.distanceLy > 0).map((s) => ({
      pos: resolveObjectUniversePos(s.id, 0) ?? universePosFromMeters({ x: 0, y: 0, z: 0 }),
    }));
    this.workerClient = new CosmosWorkerClient();

    // Bake real Gaia starfield into a CubeTexture for black hole & wormhole lensing
    try {
      this.starCubeTarget = new THREE.WebGLCubeRenderTarget(256, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      });
      const cubeScene = new THREE.Scene();
      cubeScene.background = new THREE.Color(0x010206);
      cubeScene.add(createRealStarfieldPoints(100, 6500));
      const cubeCam = new THREE.CubeCamera(0.1, 500, this.starCubeTarget);
      cubeCam.update(this.renderer, cubeScene);
    } catch {
      this.starCubeTarget = null;
    }

    // Optional post-processing bloom pipeline (safe fallback in mocked/headless tests)
    try {
      const w = container.clientWidth || 1280;
      const h = container.clientHeight || 720;
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(w, h), 0.28, 0.72, 0.82);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    } catch {
      this.composer = null;
      this.bloomPass = null;
    }

    // Off-main-thread 50,000-star Milky Way catalog upgrade
    void this.workerClient.requestStarChunk(50_000, daysSinceJ2000(this.simEpochMs)).then((buf) => {
      applyWorkerStarBuffersToPoints(this.starfield, buf);
    });

    // Animated Solar photosphere & glowing corona halo
    this.sunCorona = createSolarCoronaGroup();
    this.scene.add(this.sunCorona.group);

    // Keplerian orbit trail ellipses around Sol
    this.orbitLinesGroup.name = 'kepler-orbit-trails';
    for (const planet of ALL_PLANETS) {
      if (planet.parentId === 'sol' && planet.orbit) {
        const colorHex = planet.category === 'dwarf_planet' ? 0xc4b5fd : 0x94b8d7;
        this.orbitLinesGroup.add(createOrbitLine(planet.orbit, colorHex));
      }
    }
    this.scene.add(this.orbitLinesGroup);

    // Build Planets & Exoplanets + Quadtree LOD overlay group
    for (const planet of ALL_PLANETS) {
      const handle = createPlanetMeshHandle(planet);
      this.planetHandles.push(handle);
      this.scene.add(handle.group);
    }
    this.lodPatchGroup.name = 'quadtree-lod-patches';
    this.scene.add(this.lodPatchGroup);

    // Build Relativistic Black Holes
    for (const bh of BLACK_HOLE_CATALOG) {
      const rs = schwarzschildRadius(bh.massKg);
      const outerFactor = bh.accretionDiskOuterRg * 1.45;
      const hotRgb = kelvinToRgb(bh.accretionTempK);
      const coolRgb = kelvinToRgb(Math.max(1600, bh.accretionTempK * 0.28));

      const material = new THREE.ShaderMaterial({
        vertexShader: BLACK_HOLE_VERTEX_SHADER,
        fragmentShader: BLACK_HOLE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        uniforms: {
          uCameraPos: { value: new THREE.Vector3() },
          uBlackHolePos: { value: new THREE.Vector3() },
          uSchwarzschildR: { value: 1 },
          uSpin: { value: bh.spinDimensionless },
          uTime: { value: 0 },
          uDiskInnerR: { value: bh.accretionDiskInnerRg * 0.55 },
          uDiskOuterR: { value: bh.accretionDiskOuterRg },
          uDiskColorHot: { value: new THREE.Vector3(hotRgb.r, hotRgb.g, hotRgb.b) },
          uDiskColorCool: { value: new THREE.Vector3(coolRgb.r, coolRgb.g, coolRgb.b) },
          uHasJet: { value: bh.hasRelativisticJet ? 1.0 : 0.0 },
          uInsideHorizon: { value: 0.0 },
          uMaxSteps: { value: 48 },
          uStarCubeMap: { value: this.starCubeTarget?.texture ?? null },
          uHasStarMap: { value: this.starCubeTarget ? 1.0 : 0.0 },
        },
      });

      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), material);
      mesh.frustumCulled = false;
      this.scene.add(mesh);

      let binaryStream: THREE.Group | undefined;
      if (bh.id === 'cygnus-x1') {
        binaryStream = createCygnusMassTransferGroup();
        this.scene.add(binaryStream);
      }

      this.blackHoleEntries.push({
        id: bh.id,
        rsMeters: rs,
        outerFactor,
        mesh,
        material,
        ...(binaryStream ? { binaryStream } : {}),
      });
    }

    // Build Traversable Wormholes
    for (const wh of WORMHOLE_CATALOG) {
      const isAndromeda = wh.id.includes('andromeda');
      const material = new THREE.ShaderMaterial({
        vertexShader: WORMHOLE_VERTEX_SHADER,
        fragmentShader: WORMHOLE_FRAGMENT_SHADER,
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        uniforms: {
          uCameraPos: { value: new THREE.Vector3() },
          uWormholePos: { value: new THREE.Vector3() },
          uThroatRadius: { value: wh.throatRadiusM },
          uTime: { value: 0 },
          uTransitProgress: { value: 0 },
          uDestSkyPrimary: {
            value: isAndromeda
              ? new THREE.Vector3(0.35, 0.58, 1.0)
              : new THREE.Vector3(0.95, 0.62, 0.3),
          },
          uDestSkySecondary: {
            value: isAndromeda
              ? new THREE.Vector3(1.0, 0.88, 0.65)
              : new THREE.Vector3(0.45, 0.78, 1.0),
          },
          uStarCubeMap: { value: this.starCubeTarget?.texture ?? null },
          uHasStarMap: { value: this.starCubeTarget ? 1.0 : 0.0 },
        },
      });

      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), material);
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.wormholeEntries.push({
        id: wh.id,
        throatRadiusM: wh.throatRadiusM,
        mesh,
        material,
      });
    }

    // Build Pulsars, Magnetars, Quasars, Nebulae, Asteroids, Comets, Spacecraft, Galaxies, Cosmic Web & CMB
    for (const obj of ALL_SPACE_OBJECTS) {
      if (obj.category === 'pulsar') {
        const pulsar = createPulsarGroup(obj);
        this.scene.add(pulsar.group);
        this.spaceObjectEntries.push({
          id: obj.id,
          group: pulsar.group,
          spinPivot: pulsar.spinPivot,
          spinHz: obj.spinFrequencyHz ?? 10,
        });
      } else if (obj.category === 'magnetar' || obj.category === 'quasar') {
        const exotic = createMagnetarQuasarGroup(obj);
        this.scene.add(exotic.group);
        this.spaceObjectEntries.push({
          id: obj.id,
          group: exotic.group,
          spinPivot: exotic.spinPivot,
          spinHz: obj.spinFrequencyHz ?? 0.5,
        });
      } else if (obj.category === 'cluster') {
        const cl = createClusterGroup(obj);
        this.scene.add(cl);
        this.spaceObjectEntries.push({ id: obj.id, group: cl });
      } else if (obj.category === 'nebula') {
        const neb = createNebulaGroup(obj);
        this.scene.add(neb);
        this.spaceObjectEntries.push({ id: obj.id, group: neb });
      } else if (obj.category === 'galaxy') {
        const gal = createGalaxyGroup(obj);
        this.scene.add(gal);
        this.spaceObjectEntries.push({ id: obj.id, group: gal });
      } else if (obj.category === 'cosmic_web') {
        const web = createCosmicWebGroup(obj);
        this.scene.add(web);
        this.spaceObjectEntries.push({ id: obj.id, group: web });
      } else if (obj.category === 'cmb') {
        const cmb = createCmbSphereGroup(obj);
        this.scene.add(cmb);
        this.spaceObjectEntries.push({ id: obj.id, group: cmb });
      } else if (obj.category === 'comet') {
        const comet = createCometGroup(obj);
        this.scene.add(comet);
        this.spaceObjectEntries.push({ id: obj.id, group: comet });
      } else if (obj.category === 'asteroid') {
        const ast = createAsteroidGroup(obj);
        this.scene.add(ast);
        this.spaceObjectEntries.push({ id: obj.id, group: ast });
      } else {
        const sc = createSpacecraftTargetGroup(obj);
        this.scene.add(sc);
        this.spaceObjectEntries.push({ id: obj.id, group: sc });
      }
    }

    // Player Spacecraft & 3D Cockpit Interior
    this.playerShip = createPlayerShipGroup();
    this.scene.add(this.playerShip.group);
    this.cockpitInterior = createCockpitInteriorGroup();
    this.scene.add(this.cockpitInterior);

    // Spawn gracefully in orbit looking at Earth
    this.shipState = this.createInitialEarthOrbitState();

    // Bind event listeners
    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    this.boundPointerDown = this.onPointerDown.bind(this);
    this.boundPointerMove = this.onPointerMove.bind(this);
    this.boundPointerUp = this.onPointerUp.bind(this);
    this.boundWheel = this.onWheel.bind(this);
    this.boundResize = this.onResize.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    this.renderer.domElement.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    this.renderer.domElement.addEventListener('wheel', this.boundWheel, { passive: true });
    window.addEventListener('resize', this.boundResize);
  }

  private createInitialEarthOrbitState(): SpacecraftState {
    const days = daysSinceJ2000(this.simEpochMs);
    const earthPos =
      resolveObjectUniversePos('earth', days) ?? universePosFromMeters({ x: 1.496e11, y: 0, z: 0 });
    return {
      position: addMetersToUniversePos(earthPos, {
        x: 0,
        y: EARTH_RADIUS_M * 0.4,
        z: EARTH_RADIUS_M * 2.8,
      }),
      orientation: IDENTITY_QUAT,
      velocityMs: { x: 0, y: 0, z: 0 },
      throttleExponent: 3,
      autopilot: { active: false, targetId: null, targetPos: null, stopDistanceM: 0 },
      blackHolePhase: 'outside',
      activeWormholeId: null,
      wormholeTransitProgress: 0,
      surfaceMode: 'flight',
      landedBodyId: null,
    };
  }

  public start(): void {
    if (this.rafId !== null) return;
    this.lastFrameTimeMs = performance.now();
    const loop = (nowMs: number) => {
      const dt = Math.min((nowMs - this.lastFrameTimeMs) / 1000, 0.1);
      this.lastFrameTimeMs = nowMs;
      this.tick(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public dispose(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.boundWheel);
    window.removeEventListener('resize', this.boundResize);
    this.workerClient.dispose();
    this.starCubeTarget?.dispose();
    this.composer?.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  private onKeyDown(e: KeyboardEvent): void {
    this.audio.init();
    const code = e.code;
    this.keysDown.add(code);

    if (code === 'Equal' || code === 'NumpadAdd') {
      this.shipState = {
        ...this.shipState,
        throttleExponent: clamp(this.shipState.throttleExponent + 1, -1, 13),
      };
    } else if (code === 'Minus' || code === 'NumpadSubtract') {
      this.shipState = {
        ...this.shipState,
        throttleExponent: clamp(this.shipState.throttleExponent - 1, -1, 13),
      };
    } else if (code === 'KeyH') {
      useVoyagerStore.getState().toggleHud();
    } else if (code === 'Digit1') {
      useVoyagerStore.getState().setCameraMode('cockpit');
    } else if (code === 'Digit2') {
      useVoyagerStore.getState().setCameraMode('chase');
    } else if (code === 'Digit3') {
      useVoyagerStore.getState().setCameraMode('cinema');
    } else if (code === 'KeyM') {
      useVoyagerStore.getState().toggleAudioMuted();
    } else if (code === 'KeyG') {
      useVoyagerStore.getState().toggleRoverMode();
    } else if (code === 'KeyX') {
      useVoyagerStore.getState().toggleCruiseControl();
    } else if (code === 'KeyO') {
      useVoyagerStore.getState().toggleOrbitTrails();
    } else if (code === 'KeyV') {
      useVoyagerStore.getState().toggleOrbitLock();
    } else if (code === 'KeyP') {
      useVoyagerStore.getState().togglePhotoMode();
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    this.keysDown.delete(e.code);
  }

  private onPointerDown(): void {
    this.audio.init();
    this.pointerDown = true;
  }

  private onPointerMove(e: PointerEvent): void {
    if (!this.pointerDown) return;
    this.pointerYawDelta -= e.movementX * 0.0025;
    this.pointerPitchDelta -= e.movementY * 0.0025;
  }

  private onPointerUp(): void {
    this.pointerDown = false;
  }

  private onWheel(e: WheelEvent): void {
    const dir = e.deltaY < 0 ? 1 : -1;
    this.shipState = {
      ...this.shipState,
      throttleExponent: clamp(this.shipState.throttleExponent + dir, -1, 13),
    };
  }

  private onResize(): void {
    const w = this.container.clientWidth || 1280;
    const h = this.container.clientHeight || 720;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.bloomPass?.setSize(w, h);
  }

  private readGamepadAxes(): {
    readonly forward: number;
    readonly yaw: number;
    readonly pitch: number;
    readonly roll: number;
    readonly boost: boolean;
  } {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return { forward: 0, yaw: 0, pitch: 0, roll: 0, boost: false };
    }
    const pads = navigator.getGamepads();
    const pad = pads[0];
    if (!pad || !pad.connected) {
      return { forward: 0, yaw: 0, pitch: 0, roll: 0, boost: false };
    }
    const deadzone = (v: number): number => (Math.abs(v) < 0.14 ? 0 : v);
    const lx = deadzone(pad.axes[0] ?? 0);
    const ly = deadzone(pad.axes[1] ?? 0);
    const rx = deadzone(pad.axes[2] ?? 0);
    const ry = deadzone(pad.axes[3] ?? 0);
    const boostBtn = pad.buttons[0]?.pressed ?? pad.buttons[7]?.pressed ?? false;
    return {
      forward: -ly,
      yaw: -lx - rx * 0.65,
      pitch: -ry,
      roll: 0,
      boost: boostBtn,
    };
  }

  private gatherFlightInput(dt: number): FlightInput {
    const store = useVoyagerStore.getState();
    const gp = this.readGamepadAxes();
    const vIn = store.virtualInput;
    const manualForward = clamp(
      (this.keysDown.has('KeyW') ? 1 : 0) -
        (this.keysDown.has('KeyS') ? 1 : 0) +
        gp.forward +
        vIn.forward,
      -1,
      1,
    );
    const forward =
      Math.abs(manualForward) > 0.01
        ? manualForward
        : store.cruiseControl && !this.shipState.autopilot.active
          ? 0.65
          : 0;

    const adAxis = (this.keysDown.has('KeyD') ? 1 : 0) - (this.keysDown.has('KeyA') ? 1 : 0);
    const strafe = store.easyFlightAssist ? 0 : adAxis;

    const vertical =
      (this.keysDown.has('KeyR') || this.keysDown.has('Space') ? 1 : 0) -
      (this.keysDown.has('KeyF') || this.keysDown.has('KeyC') ? 1 : 0);
    const keyRoll = (this.keysDown.has('KeyQ') ? 1 : 0) - (this.keysDown.has('KeyE') ? 1 : 0);
    const keyPitch =
      (this.keysDown.has('ArrowUp') ? 1 : 0) - (this.keysDown.has('ArrowDown') ? 1 : 0);
    const arrowYaw =
      (this.keysDown.has('ArrowLeft') ? 1 : 0) - (this.keysDown.has('ArrowRight') ? 1 : 0);

    const easyYaw = store.easyFlightAssist ? -adAxis * 0.85 : 0;
    const rawPitch = clamp(
      keyPitch + gp.pitch + vIn.pitch + (dt > 0 ? this.pointerPitchDelta / (dt * 1.45) : 0),
      -2.4,
      2.4,
    );
    const rawYaw = clamp(
      arrowYaw + easyYaw + gp.yaw + vIn.yaw + (dt > 0 ? this.pointerYawDelta / (dt * 1.45) : 0),
      -2.4,
      2.4,
    );
    const rawRoll = clamp(keyRoll + (store.easyFlightAssist ? -rawYaw * 0.35 : 0), -1.8, 1.8);

    const smoothBlend = 1 - Math.exp(-dt * 11);
    this.smoothPitch += (rawPitch - this.smoothPitch) * smoothBlend;
    this.smoothYaw += (rawYaw - this.smoothYaw) * smoothBlend;
    this.smoothRoll += (rawRoll - this.smoothRoll) * smoothBlend;

    this.pointerPitchDelta = 0;
    this.pointerYawDelta = 0;

    return {
      forward,
      strafe,
      vertical,
      pitch: Math.abs(this.smoothPitch) < 0.002 ? 0 : this.smoothPitch,
      yaw: Math.abs(this.smoothYaw) < 0.002 ? 0 : this.smoothYaw,
      roll: Math.abs(this.smoothRoll) < 0.002 ? 0 : this.smoothRoll,
      boost:
        this.keysDown.has('ShiftLeft') || this.keysDown.has('ShiftRight') || gp.boost || vIn.boost,
    };
  }

  private handleStoreCommands(days: number): void {
    const store = useVoyagerStore.getState();

    if (store.pendingResetToEarth) {
      this.shipState = this.createInitialEarthOrbitState();
      store.clearResetToEarth();
    }

    if (store.pendingEmergencyExtract) {
      // Safely pull out to 12 * r_s of Sagittarius A* or back to Earth if needed
      const sgr = BLACK_HOLE_CATALOG[0];
      if (sgr) {
        const rs = schwarzschildRadius(sgr.massKg);
        this.shipState = {
          ...this.shipState,
          position: addMetersToUniversePos(sgr.universePos, { x: 0, y: rs * 2.5, z: rs * 12 }),
          velocityMs: { x: 0, y: 0, z: 0 },
          blackHolePhase: 'outside',
          autopilot: { active: false, targetId: null, targetPos: null, stopDistanceM: 0 },
        };
      }
      store.clearEmergencyExtract();
    }

    if (store.pendingToggleRover) {
      const currentMode: SurfaceMode = this.shipState.surfaceMode ?? 'flight';
      if (currentMode === 'landed') {
        this.shipState = { ...this.shipState, surfaceMode: 'rover' };
      } else if (currentMode === 'rover') {
        this.shipState = { ...this.shipState, surfaceMode: 'landed' };
      }
      store.clearToggleRover();
    }

    if (store.pendingLiftoff) {
      this.shipState = {
        ...this.shipState,
        surfaceMode: 'flight',
        landedBodyId: null,
        velocityMs: { x: 0, y: 40, z: 0 },
      };
      store.clearLiftoff();
    }

    if (store.pendingWarpTargetId) {
      const targetId = store.pendingWarpTargetId;
      const warpMode = store.pendingWarpMode;
      const targetPos = resolveObjectUniversePos(targetId, days);
      const destEntry = store.destinations.find((d) => d.id === targetId);
      const catalogEntry = findCatalogRecordById(targetId);

      if (targetPos && destEntry) {
        let stopDistanceM = destEntry.recommendedApproachDistanceM;
        const bh = BLACK_HOLE_CATALOG.find((b) => b.id === targetId);
        if (bh) {
          stopDistanceM = Math.max(schwarzschildRadius(bh.massKg) * 9.5, 4e5);
        } else if (warpMode === 'interior' && catalogEntry?.kind === 'spaceobject') {
          stopDistanceM = Math.max(catalogEntry.record.radiusM * 0.22, 300);
        } else if (warpMode === 'surface' && catalogEntry?.kind === 'planet') {
          stopDistanceM = catalogEntry.record.isGasGiant
            ? catalogEntry.record.radiusM * 1.5
            : catalogEntry.record.radiusM * 1.008;
        }
        this.shipState = {
          ...this.shipState,
          surfaceMode: 'flight',
          landedBodyId: null,
          autopilot: {
            active: true,
            targetId,
            targetPos,
            stopDistanceM,
          },
        };
      }
      store.clearPendingWarp();
    }

    this.syncStreamedCatalogs(days);
    this.audio.setMuted(store.audioMuted);
  }

  private syncStreamedCatalogs(days: number): void {
    const store = useVoyagerStore.getState();

    for (const planet of store.streamedPlanets) {
      if (!this.mountedStreamedPlanetIds.has(planet.id)) {
        const handle = createPlanetMeshHandle(planet);
        this.planetHandles.push(handle);
        this.scene.add(handle.group);
        this.mountedStreamedPlanetIds.add(planet.id);
      }
    }

    if (store.streamedStars.length > this.mountedStreamedStarCount) {
      this.mountedStreamedStarCount = store.streamedStars.length;
      const chunk = packStarCatalogBinary(
        [...REAL_STAR_CATALOG, ...store.streamedStars],
        50_000,
        days,
      );
      applyWorkerStarBuffersToPoints(this.starfield, unpackStarChunkToAttributes(chunk));
    }
  }

  private tick(dt: number): void {
    this.elapsedSec += dt;
    const store = useVoyagerStore.getState();

    // Advance simulation epoch
    if (store.timeScaleDaysPerSec !== 0) {
      this.simEpochMs += store.timeScaleDaysPerSec * 86_400_000 * dt;
    }
    const days = daysSinceJ2000(this.simEpochMs);

    this.handleStoreCommands(days);

    // Find nearest object & surface altitude for smart speed scaling + telemetry
    let nearestId: string | null = null;
    let nearestName = 'Deep Space';
    let nearestDistM = Number.POSITIVE_INFINITY;
    let adaptiveFlightDistM = Number.POSITIVE_INFINITY;
    let surfaceAltitudeM: number | null = null;
    let planetLatDeg: number | null = null;
    let planetLonDeg: number | null = null;
    let nearestLandmarkName: string | null = null;

    let nearestPlanetPos: UniversePos | null = null;
    let nearestPlanetHandle: PlanetMeshHandle | null = null;
    let nearestPlanetSurfaceR = 0;
    let nearestPlanetNormal = { x: 0, y: 1, z: 0 };

    for (const handle of this.planetHandles) {
      const planet = handle.planet;
      const pPos = resolveObjectUniversePos(planet.id, days);
      if (!pPos) continue;
      const d = distanceUniverseMeters(this.shipState.position, pPos);
      if (d < nearestDistM) {
        nearestDistM = d;
        nearestId = planet.id;
        nearestName = planet.name;
        const alt = d - planet.radiusM;
        surfaceAltitudeM = alt;
        nearestPlanetPos = pPos;
        nearestPlanetHandle = handle;
        nearestPlanetSurfaceR = planet.radiusM;
        if (d < planet.radiusM * 5) {
          const rel = relativeMeters(this.shipState.position, pPos);
          const normLen = Math.hypot(rel.x, rel.y, rel.z) || 1;
          const nx = rel.x / normLen;
          const ny = rel.y / normLen;
          const nz = rel.z / normLen;
          nearestPlanetNormal = { x: nx, y: ny, z: nz };
          const latLon = normalToLatLonDeg(nx, ny, nz);
          planetLatDeg = latLon.latDeg;
          planetLonDeg = latLon.lonDeg;
          const groundElev = samplePlanetElevationM(planet, nx, ny, nz);
          nearestPlanetSurfaceR = planet.radiusM + groundElev * 2.0;
          surfaceAltitudeM = d - nearestPlanetSurfaceR;
          const lm = findNearestLandmark(planet, nx, ny, nz);
          nearestLandmarkName = lm && lm.distanceDeg < 35 ? lm.landmark.name : null;
        }
      }
      if (d < adaptiveFlightDistM) {
        adaptiveFlightDistM = d;
      }
    }

    // Black Hole proximity, time dilation, & horizon crossing
    let timeDilationFactor = 1;
    let tidalForceG = 0;
    let blackHolePhase = this.shipState.blackHolePhase;

    for (const bh of BLACK_HOLE_CATALOG) {
      const d = distanceUniverseMeters(this.shipState.position, bh.universePos);
      const rs = schwarzschildRadius(bh.massKg);
      if (d < nearestDistM) {
        nearestDistM = d;
        nearestId = bh.id;
        nearestName = bh.name;
        surfaceAltitudeM = d - rs;
      }
      if (d < rs * 80) {
        blackHolePhase = evaluateBlackHolePhase(d, rs);
        const speed = Math.hypot(
          this.shipState.velocityMs.x,
          this.shipState.velocityMs.y,
          this.shipState.velocityMs.z,
        );
        timeDilationFactor = combinedProperTimeRate(d, bh.massKg, speed);
        tidalForceG = tidalForceInG(d, bh.massKg);
      }
    }

    // Check Wormhole proximity & throat transit
    let activeWormholeId = this.shipState.activeWormholeId;
    let wormholeProgress = this.shipState.wormholeTransitProgress;

    for (const wh of WORMHOLE_CATALOG) {
      const d = distanceUniverseMeters(this.shipState.position, wh.entrancePos);
      if (d < nearestDistM) {
        nearestDistM = d;
        nearestId = wh.id;
        nearestName = wh.name;
      }
      if (activeWormholeId === null || activeWormholeId === wh.id) {
        const transit = evaluateWormholeTransit(
          this.shipState.position,
          wh.id,
          wh.entrancePos,
          wh.exitPos,
          wh.throatRadiusM,
          activeWormholeId === wh.id ? wormholeProgress : 0,
          dt,
        );
        if (transit.activeWormholeId !== null || transit.completedTransit) {
          this.shipState = {
            ...this.shipState,
            position: transit.position,
            autopilot: transit.completedTransit
              ? { active: false, targetId: null, targetPos: null, stopDistanceM: 0 }
              : this.shipState.autopilot,
          };
          activeWormholeId = transit.activeWormholeId;
          wormholeProgress = transit.wormholeTransitProgress;
          if (transit.completedTransit) {
            store.setSelectedTargetId('sagittarius-a-star');
          }
          break;
        }
      }
    }

    // Check other space objects (pulsars, magnetars, quasars, nebulae, asteroids, comets, craft, galaxies, cosmic web, CMB)
    for (const obj of ALL_SPACE_OBJECTS) {
      const objPos = resolveObjectUniversePos(obj.id, days) ?? obj.universePos;
      const d = distanceUniverseMeters(this.shipState.position, objPos);
      if (d < nearestDistM) {
        nearestDistM = d;
        nearestId = obj.id;
        nearestName = obj.name;
      }
      if (
        d < adaptiveFlightDistM &&
        obj.category !== 'galaxy' &&
        obj.category !== 'nebula' &&
        obj.category !== 'cluster' &&
        obj.category !== 'cosmic_web' &&
        obj.category !== 'cmb'
      ) {
        adaptiveFlightDistM = d;
      }
    }

    // Step spacecraft physics (or surface Rover mode if landed on a rocky body)
    const input = this.gatherFlightInput(dt);
    // Cancel autopilot if user manually thrusts
    if (
      this.shipState.autopilot.active &&
      (input.forward !== 0 || input.strafe !== 0 || input.vertical !== 0)
    ) {
      this.shipState = {
        ...this.shipState,
        autopilot: { active: false, targetId: null, targetPos: null, stopDistanceM: 0 },
      };
    }

    const currentSurfaceMode: SurfaceMode = this.shipState.surfaceMode ?? 'flight';
    if (
      store.orbitLockActive &&
      !this.shipState.autopilot.active &&
      input.forward === 0 &&
      input.strafe === 0
    ) {
      const targetPos = resolveObjectUniversePos(store.selectedTargetId, days);
      const destEntry = store.destinations.find((d) => d.id === store.selectedTargetId);
      if (targetPos && destEntry) {
        const orbitR = Math.max(destEntry.recommendedApproachDistanceM, 2_000);
        const locked = stepOrbitLock(targetPos, orbitR, this.orbitLockPhaseRad, dt);
        this.orbitLockPhaseRad = locked.nextPhaseRad;
        this.shipState = {
          ...this.shipState,
          position: locked.position,
          orientation: locked.orientation,
          velocityMs: locked.velocityMs,
          blackHolePhase,
          activeWormholeId,
          wormholeTransitProgress: wormholeProgress,
        };
      }
    } else if (
      currentSurfaceMode === 'rover' &&
      nearestPlanetHandle &&
      nearestPlanetPos &&
      !nearestPlanetHandle.planet.isGasGiant &&
      input.vertical <= 0.15
    ) {
      this.shipState = {
        ...stepSurfaceRover(this.shipState, input, nearestPlanetPos, nearestPlanetSurfaceR, dt),
        blackHolePhase,
        activeWormholeId,
        wormholeTransitProgress: wormholeProgress,
      };
    } else {
      const altitudeForSpeed =
        surfaceAltitudeM !== null && surfaceAltitudeM > 0 ? surfaceAltitudeM : undefined;
      const adaptiveDist = store.easyFlightAssist ? adaptiveFlightDistM : undefined;
      this.shipState = {
        ...stepSpacecraft(this.shipState, input, dt, altitudeForSpeed, adaptiveDist),
        blackHolePhase,
        activeWormholeId,
        wormholeTransitProgress: wormholeProgress,
      };
    }

    // Enforce planetary surface contact / soft landing & liftoff
    if (nearestPlanetHandle && nearestPlanetPos && !nearestPlanetHandle.planet.isGasGiant) {
      const contact = evaluatePlanetarySurfaceContact(
        this.shipState.position,
        this.shipState.velocityMs,
        nearestPlanetHandle.planet.id,
        nearestPlanetPos,
        nearestPlanetSurfaceR,
        this.shipState.surfaceMode ?? 'flight',
        input.vertical,
      );
      this.shipState = {
        ...this.shipState,
        position: contact.position,
        velocityMs: contact.velocityMs,
        surfaceMode: contact.surfaceMode,
        landedBodyId: contact.landedBodyId,
      };
    } else if ((this.shipState.surfaceMode ?? 'flight') !== 'flight') {
      this.shipState = { ...this.shipState, surfaceMode: 'flight', landedBodyId: null };
    }

    // Update Floating-Origin Three.js Camera, Ship & 3D Cockpit Interior
    const shipPos = this.shipState.position;
    this.scratchQuat.set(
      this.shipState.orientation.x,
      this.shipState.orientation.y,
      this.shipState.orientation.z,
      this.shipState.orientation.w,
    );

    const camMode = store.cameraMode;
    this.playerShip.group.visible = camMode === 'chase';
    this.playerShip.group.position.set(0, 0, 0);
    this.playerShip.group.quaternion.copy(this.scratchQuat);

    const speedMs = Math.hypot(
      this.shipState.velocityMs.x,
      this.shipState.velocityMs.y,
      this.shipState.velocityMs.z,
    );
    const isThrustActive =
      speedMs > 1.5 ||
      Math.abs(input.forward) > 0.02 ||
      input.boost ||
      this.shipState.autopilot.active;
    this.playerShip.thrusterGlow.visible = isThrustActive;
    const plumeScale = clamp(
      0.16 + Math.log10(speedMs + 1) * 0.14 + (input.boost ? 0.75 : 0),
      0.15,
      2.3,
    );
    this.playerShip.thrusterGlow.scale.set(1, plumeScale, 1);

    if (camMode === 'chase') {
      const lagBlend = 1 - Math.exp(-Math.max(dt, 0.001) * 7.5);
      this.chaseCamQuat.slerp(this.scratchQuat, lagBlend);
      this.scratchVecA.set(0, 2.05, 9.6).applyQuaternion(this.chaseCamQuat);
      this.camera.position.copy(this.scratchVecA);
      this.camera.quaternion.copy(this.chaseCamQuat);
    } else {
      this.chaseCamQuat.copy(this.scratchQuat);
      this.camera.position.set(0, 0, 0);
      this.camera.quaternion.copy(this.scratchQuat);
    }

    // Subtle Slow Roads-style speed FOV glide (or Photo Mode override)
    const targetFov = store.photoModeOpen
      ? store.photoFov
      : 60 + clamp(Math.log10(speedMs + 1) * 0.55 + (input.boost ? 4.5 : 0), 0, 9);
    if (Math.abs(targetFov - this.camera.fov) > 0.08) {
      this.camera.fov += (targetFov - this.camera.fov) * (1 - Math.exp(-dt * 4.5));
      this.camera.updateProjectionMatrix();
    }

    this.renderer.toneMappingExposure = store.photoModeOpen ? store.photoExposure : 1.05;
    if (this.bloomPass) {
      this.bloomPass.strength = store.photoModeOpen ? store.photoBloomStrength : 0.28;
    }

    this.cockpitInterior.visible = camMode === 'cockpit';
    if (this.cockpitInterior.visible) {
      this.cockpitInterior.position.copy(this.camera.position);
      this.cockpitInterior.quaternion.copy(this.camera.quaternion);
    }

    // Keep far starfield centered on camera & apply relativistic aberration/Doppler beta
    this.starfield.position.copy(this.camera.position);
    if (store.relativisticViewEnabled && speedMs > C_LIGHT * 0.04) {
      // Smoothly map sub-luminal and warp velocities onto visual beta in [0, 0.92]
      const rawRatio = speedMs / C_LIGHT;
      const visualBeta = rawRatio < 0.92 ? rawRatio : 0.92 * (1 - Math.exp(-rawRatio * 0.35));
      this.scratchVecA
        .set(this.shipState.velocityMs.x, this.shipState.velocityMs.y, this.shipState.velocityMs.z)
        .normalize()
        .multiplyScalar(visualBeta);
    } else {
      this.scratchVecA.set(0, 0, 0);
    }
    setVec3Uniform(
      this.starfield.material as THREE.ShaderMaterial,
      'uRelativisticBeta',
      this.scratchVecA,
    );
    setVec3Uniform(
      this.catalogStarsMesh.material as THREE.ShaderMaterial,
      'uRelativisticBeta',
      this.scratchVecA,
    );

    // Position Sun & Sunlight + Keplerian Orbit Trails relative to floating origin
    const sunOrigin: UniversePos = universePosFromMeters({ x: 0, y: 0, z: 0 });
    const sunRel = relativeMeters(sunOrigin, shipPos);
    const sunProj = projectRelativeToRenderSpace(sunRel);
    this.sunCorona.group.position.set(sunProj.position.x, sunProj.position.y, sunProj.position.z);
    this.sunCorona.group.scale.setScalar(Math.max(6.957e8 * sunProj.scaleFactor, 200));
    setNumberUniform(this.sunCorona.material, 'uTime', this.elapsedSec);
    this.scratchSunPos.copy(this.sunCorona.group.position);
    this.sunLight.position.copy(this.scratchSunPos).normalize().multiplyScalar(1e5);

    // True 3D parallax update for bright nearby catalog stars when cruising outside the Solar System
    this.catalogStarsMesh.visible = sunProj.realDistanceM > 5e14;
    if (this.catalogStarsMesh.visible) {
      const posAttr = this.catalogStarsMesh.geometry.getAttribute(
        'position',
      ) as THREE.BufferAttribute;
      for (let i = 0; i < this.catalogStarAnchors.length; i++) {
        const anchor = this.catalogStarAnchors[i];
        if (!anchor) continue;
        const starProj = projectRelativeToRenderSpace(relativeMeters(anchor.pos, shipPos));
        posAttr.setXYZ(i, starProj.position.x, starProj.position.y, starProj.position.z);
      }
      posAttr.needsUpdate = true;
    }

    this.orbitLinesGroup.visible = store.showOrbitTrails && sunProj.realDistanceM < 5e14;
    if (this.orbitLinesGroup.visible) {
      this.orbitLinesGroup.position.copy(this.sunCorona.group.position);
      this.orbitLinesGroup.scale.setScalar(sunProj.scaleFactor);
    }

    // Position Planets & Exoplanets
    for (const handle of this.planetHandles) {
      const pPos = resolveObjectUniversePos(handle.planet.id, days);
      if (!pPos) continue;
      const rel = relativeMeters(pPos, shipPos);
      const proj = projectRelativeToRenderSpace(rel);
      const visualR = handle.planet.radiusM * proj.scaleFactor;

      handle.group.position.set(proj.position.x, proj.position.y, proj.position.z);
      handle.group.scale.setScalar(visualR);

      // Update shaders
      this.scratchVecB.copy(this.scratchSunPos).sub(handle.group.position).normalize();
      setVec3Uniform(handle.surfaceMaterial, 'uSunDir', this.scratchVecB);
      setVec3Uniform(handle.surfaceMaterial, 'uCameraPos', this.camera.position);
      setNumberUniform(handle.surfaceMaterial, 'uTime', this.elapsedSec);

      if (handle.atmosphereMaterial) {
        setVec3Uniform(handle.atmosphereMaterial, 'uSunDir', this.scratchVecB);
        setVec3Uniform(handle.atmosphereMaterial, 'uCameraPos', this.camera.position);
      }
    }

    // Stream Cube-Sphere Quadtree LOD patches when approaching a rocky planet/moon
    this.updateQuadtreeTerrainLod(nearestPlanetHandle, surfaceAltitudeM, nearestPlanetNormal);

    // Position Black Holes & update relativistic shader uniforms
    const maxSteps = QUALITY_STEPS[store.shaderQuality];
    for (const entry of this.blackHoleEntries) {
      const bh = BLACK_HOLE_CATALOG.find((b) => b.id === entry.id);
      if (!bh) continue;
      const rel = relativeMeters(bh.universePos, shipPos);
      const proj = projectRelativeToRenderSpace(rel);

      const rsVisual = Math.max(entry.rsMeters, 15_000) * proj.scaleFactor;
      const sphereRadius = rsVisual * entry.outerFactor;

      entry.mesh.position.set(proj.position.x, proj.position.y, proj.position.z);
      entry.mesh.scale.setScalar(sphereRadius);

      if (entry.binaryStream) {
        entry.binaryStream.position.copy(entry.mesh.position);
        entry.binaryStream.scale.setScalar(rsVisual);
        entry.binaryStream.rotation.y = this.elapsedSec * 0.25;
      }

      setVec3Uniform(entry.material, 'uCameraPos', this.camera.position);
      setVec3Uniform(entry.material, 'uBlackHolePos', entry.mesh.position);
      setNumberUniform(entry.material, 'uSchwarzschildR', rsVisual);
      setNumberUniform(entry.material, 'uTime', this.elapsedSec);
      setNumberUniform(entry.material, 'uMaxSteps', maxSteps);
      setNumberUniform(
        entry.material,
        'uInsideHorizon',
        blackHolePhase === 'inside_horizon'
          ? 0.92
          : blackHolePhase === 'crossing_horizon'
            ? 0.45
            : 0,
      );
    }

    // Position Wormholes
    for (const entry of this.wormholeEntries) {
      const wh = WORMHOLE_CATALOG.find((w) => w.id === entry.id);
      if (!wh) continue;
      const rel = relativeMeters(wh.entrancePos, shipPos);
      const proj = projectRelativeToRenderSpace(rel);
      const throatVisual = entry.throatRadiusM * proj.scaleFactor;

      entry.mesh.position.set(proj.position.x, proj.position.y, proj.position.z);
      entry.mesh.scale.setScalar(throatVisual * 1.65);

      setVec3Uniform(entry.material, 'uCameraPos', this.camera.position);
      setVec3Uniform(entry.material, 'uWormholePos', entry.mesh.position);
      setNumberUniform(entry.material, 'uThroatRadius', throatVisual);
      setNumberUniform(entry.material, 'uTime', this.elapsedSec);
      setNumberUniform(
        entry.material,
        'uTransitProgress',
        activeWormholeId === entry.id ? wormholeProgress : 0,
      );
    }

    // Position Pulsars, Magnetars, Quasars, Nebulae, Asteroids, Comets, Spacecraft, Galaxies, Cosmic Web & CMB
    for (const entry of this.spaceObjectEntries) {
      const obj = ALL_SPACE_OBJECTS.find((o) => o.id === entry.id);
      if (!obj) continue;
      if (obj.category === 'cmb') {
        // Render the CMB horizon dome centered on cosmic-scale space rather than intersecting Earth orbit
        const showCmb = sunProj.realDistanceM > 1e22 || store.selectedTargetId === obj.id;
        entry.group.visible = showCmb;
        if (showCmb) {
          entry.group.position.copy(this.camera.position);
          entry.group.scale.setScalar(4.5e11);
        }
        continue;
      }
      const objPos = resolveObjectUniversePos(obj.id, days) ?? obj.universePos;
      const rel = relativeMeters(objPos, shipPos);
      const proj = projectRelativeToRenderSpace(rel);
      const rawScale = Math.max(obj.radiusM * proj.scaleFactor, 0.5);
      // Keep galaxies, nebulae & cosmic web inside camera far plane when diving into their interiors
      const maxVisualScale = 4.5e11;
      if (rawScale > maxVisualScale) {
        const ratio = maxVisualScale / rawScale;
        entry.group.position.set(
          proj.position.x * ratio,
          proj.position.y * ratio,
          proj.position.z * ratio,
        );
        entry.group.scale.setScalar(maxVisualScale);
      } else {
        entry.group.position.set(proj.position.x, proj.position.y, proj.position.z);
        entry.group.scale.setScalar(rawScale);
      }

      for (const child of entry.group.children) {
        if (child instanceof THREE.Points && child.material instanceof THREE.ShaderMaterial) {
          setVec3Uniform(child.material, 'uRelativisticBeta', this.scratchVecA);
        }
      }

      if (entry.spinPivot && entry.spinHz) {
        entry.spinPivot.rotation.y =
          this.elapsedSec * Math.min(entry.spinHz, 8) * Math.PI * 2 * 0.25;
      }
    }

    // Render frame (with optional UnrealBloomPass post-processing)
    if (store.bloomEnabled && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }

    if (store.pendingCapturePhoto) {
      store.setLatestPhotoDataUrl(this.captureScreenshotDataUrl());
    }

    // Update biome-reactive procedural audio
    let audioBiome: AudioBiome = 'deep_space';
    let pulsarHz = 0;
    const nearestSpaceObj = nearestId
      ? ALL_SPACE_OBJECTS.find((o) => o.id === nearestId)
      : undefined;
    if (blackHolePhase !== 'outside' || timeDilationFactor < 0.96) {
      audioBiome = 'black_hole';
    } else if (nearestSpaceObj?.category === 'pulsar' || nearestSpaceObj?.category === 'magnetar') {
      audioBiome = 'pulsar';
      pulsarHz = nearestSpaceObj.spinFrequencyHz ?? 10;
    } else if (
      nearestPlanetHandle?.planet.atmosphere.present &&
      surfaceAltitudeM !== null &&
      surfaceAltitudeM < nearestPlanetHandle.planet.radiusM * 2.5
    ) {
      audioBiome = 'atmosphere';
    }

    this.audio.update({
      speedMs,
      boost: input.boost,
      timeDilationFactor,
      wormholeProgress,
      biome: audioBiome,
      pulsarHz,
    });

    // Update Realism Mode metrics (hull temperature, radiation, delta-v)
    if (store.realismMode) {
      const realism = stepRealismMetrics({
        prevHullTempK: this.hullTempK,
        speedMs,
        solarDistanceM: sunProj.realDistanceM,
        nearestPlanetAltM: surfaceAltitudeM,
        nearestPlanetAtmoAtm: nearestPlanetHandle?.planet.atmosphere.surfacePressureAtm ?? 0,
        nearestPlanetScaleHeightM: nearestPlanetHandle?.planet.atmosphere.scaleHeightM ?? 0,
        nearestObjectId: nearestId,
        blackHolePhase,
        dtSeconds: dt,
      });
      this.hullTempK = realism.hullTempK;
      this.radiationMsvHr = realism.radiationMsvHr;
      this.deltaVRemainingMs = Math.max(0, this.deltaVRemainingMs - realism.deltaVStepMs);
    }

    // Track FPS & push throttled telemetry to React HUD (12 Hz)
    this.fpsAccumFrames++;
    this.fpsAccumSec += dt;
    if (this.fpsAccumSec >= 0.5) {
      this.currentFps = Math.round(this.fpsAccumFrames / this.fpsAccumSec);
      this.fpsAccumFrames = 0;
      this.fpsAccumSec = 0;
    }

    this.telemetryAccumSec += dt;
    if (this.telemetryAccumSec >= 0.08) {
      this.telemetryAccumSec = 0;
      const safeGamma = speedMs < C_LIGHT ? lorentzFactor(speedMs) : Number.POSITIVE_INFINITY;

      // Project selected target to viewport screen coordinates & live distance
      this.camera.updateMatrixWorld();
      let targetScreenPos = { xPct: 50, yPct: 50, visible: false };
      let selectedDistanceM: number | null = null;
      const targetPos = resolveObjectUniversePos(store.selectedTargetId, days);
      if (targetPos) {
        const tRel = relativeMeters(targetPos, shipPos);
        selectedDistanceM = Math.hypot(tRel.x, tRel.y, tRel.z);
        const tProj = projectRelativeToRenderSpace(tRel);
        this.scratchVecB.set(tProj.position.x, tProj.position.y, tProj.position.z);
        this.scratchVecB.project(this.camera);
        targetScreenPos = ndcToScreenPct(
          this.scratchVecB.x,
          this.scratchVecB.y,
          this.scratchVecB.z,
        );
      }

      store.updateTelemetry({
        speedMs,
        throttleExponent: this.shipState.throttleExponent,
        sectorLy: this.shipState.position.sectorLy,
        offsetM: this.shipState.position.offsetM,
        nearestObjectId: nearestId,
        nearestObjectName: nearestName,
        nearestDistanceM: nearestDistM,
        selectedDistanceM,
        surfaceAltitudeM,
        planetLatDeg,
        planetLonDeg,
        nearestLandmarkName,
        timeDilationFactor,
        lorentzGamma: safeGamma,
        tidalForceG,
        blackHolePhase,
        activeWormholeId,
        wormholeProgress,
        autopilotActive: this.shipState.autopilot.active,
        autopilotTargetId: this.shipState.autopilot.targetId,
        surfaceMode: this.shipState.surfaceMode ?? 'flight',
        landedBodyId: this.shipState.landedBodyId ?? null,
        targetScreenPos,
        hullTempK: this.hullTempK,
        radiationMsvHr: this.radiationMsvHr,
        deltaVRemainingMs: this.deltaVRemainingMs,
        fps: this.currentFps,
        simulationDateIso: new Date(this.simEpochMs).toISOString().slice(0, 19) + 'Z',
      });

      const newDiscoveries = evaluateDiscoveries({
        existingIds: store.discoveries.map((d) => d.id),
        nearestObjectId: nearestId,
        nearestObjectName: nearestName,
        nearestDistanceM: nearestDistM,
        surfaceAltitudeM,
        nearestLandmarkName,
        blackHolePhase,
        activeWormholeId,
      });
      if (newDiscoveries.length > 0) {
        store.addDiscoveries(newDiscoveries);
      }
    }

    // Keep unused scratchInvQuat clean (or expose camera orientation helper if needed)
    this.scratchInvQuat.copy(this.scratchQuat).invert();
  }

  private clearLodPatches(): void {
    while (this.lodPatchGroup.children.length > 0) {
      const child = this.lodPatchGroup.children[0];
      if (child) {
        this.lodPatchGroup.remove(child);
        if (child instanceof THREE.Mesh) {
          const geom = child.geometry as THREE.BufferGeometry;
          geom.dispose();
        }
      }
    }
  }

  private updateQuadtreeTerrainLod(
    handle: PlanetMeshHandle | null,
    surfaceAltitudeM: number | null,
    viewerNormal: { readonly x: number; readonly y: number; readonly z: number },
  ): void {
    if (!handle || handle.planet.isGasGiant || surfaceAltitudeM === null) {
      if (this.lodActivePlanetId !== null) {
        this.clearLodPatches();
        this.lodActivePlanetId = null;
        this.lodLastSignature = '';
      }
      return;
    }

    const altRatio = surfaceAltitudeM / handle.planet.radiusM;
    if (altRatio > 0.42 || altRatio < -0.2) {
      if (this.lodActivePlanetId !== null) {
        this.clearLodPatches();
        this.lodActivePlanetId = null;
        this.lodLastSignature = '';
      }
      return;
    }

    // Keep LOD overlay aligned with parent planet group transform
    this.lodPatchGroup.position.copy(handle.group.position);
    this.lodPatchGroup.scale.copy(handle.group.scale);

    const nodes = selectQuadtreeNodes(viewerNormal, Math.max(altRatio, 0.005), 3);
    const sig = `${handle.planet.id}:${nodes.map((n) => n.key).join('|')}`;
    if (sig === this.lodLastSignature || this.lodInFlight) return;

    this.lodLastSignature = sig;
    this.lodActivePlanetId = handle.planet.id;

    if (nodes.length === 0) {
      this.clearLodPatches();
      return;
    }

    this.lodInFlight = true;
    void this.workerClient
      .requestTerrainPatches(handle.planet.id, nodes, 14)
      .then((patches) => {
        this.clearLodPatches();
        for (const p of patches) {
          this.lodPatchGroup.add(createTerrainPatchMesh(p, handle.surfaceMaterial));
        }
      })
      .finally(() => {
        this.lodInFlight = false;
      });
  }

  public getShipPosition(): UniversePos {
    return this.shipState.position;
  }

  public scaleSpacecraftForTest(scale: number): number {
    return scaleVec3({ x: 1, y: 0, z: 0 }, scale).x;
  }

  public captureScreenshotDataUrl(): string {
    try {
      const url = this.renderer.domElement.toDataURL('image/png') as string | null;
      return typeof url === 'string' ? url : '';
    } catch {
      return '';
    }
  }
}
