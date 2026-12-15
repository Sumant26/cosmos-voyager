import * as THREE from 'three';
import { clamp, kelvinToRgb } from '../core/constants';
import { equatorialToCartesian } from '../core/coordinates';
import { generateCosmicWebGalaxies } from '../core/catalog/cosmicWeb';
import { REAL_STAR_CATALOG, generateGalacticBackgroundStars } from '../core/catalog/stars';
import type { SpaceObjectRecord } from '../core/catalog/types';
import { sampleKeplerOrbitPoints } from '../core/orbits';
import type { KeplerianElements } from '../core/orbits';
import type { UnpackedStarVertexBuffers } from '../core/starCatalogPipeline';

/**
 * Shared soft-glow particle shader for crisp stars, nebulae, and galactic arms
 * with optional special-relativistic aberration & Doppler shift (`uRelativisticBeta`).
 */
const STAR_POINT_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute vec3 aColor;
  varying vec3 vColor;
  uniform float uPixelRatio;
  uniform float uPerspectiveScale;
  uniform vec3 uRelativisticBeta;

  void main() {
    vec3 starPos = position;
    vec3 shiftedColor = aColor;

    float betaLen = length(uRelativisticBeta);
    if (betaLen > 0.002) {
      float safeBeta = clamp(betaLen, 0.0, 0.94);
      vec3 shipDir = uRelativisticBeta / betaLen;
      float r = length(starPos);
      vec3 starDir = starPos / max(r, 1.0);

      float cosTheta = dot(starDir, shipDir);
      float gamma = 1.0 / sqrt(1.0 - safeBeta * safeBeta);
      float denom = 1.0 + safeBeta * cosTheta;

      // Relativistic headlight aberration concentrates stars forward along flight path
      vec3 perp = starDir - cosTheta * shipDir;
      vec3 aberratedDir = normalize(shipDir * ((cosTheta + safeBeta) / denom) + perp / (gamma * denom));
      starPos = aberratedDir * r;

      // Relativistic Doppler color shift (blueshift ahead, redshift astern)
      float doppler = clamp(gamma * (1.0 + safeBeta * cosTheta), 0.35, 2.4);
      vec3 blueTint = vec3(0.72, 0.88, 1.35);
      vec3 redTint = vec3(1.25, 0.62, 0.42);
      vec3 dopplerMix = doppler >= 1.0
        ? mix(vec3(1.0), blueTint, clamp((doppler - 1.0) * 0.85, 0.0, 1.0))
        : mix(redTint, vec3(1.0), clamp((doppler - 0.35) / 0.65, 0.0, 1.0));
      shiftedColor *= dopplerMix * clamp(pow(doppler, 0.55), 0.5, 1.85);
    }

    vColor = shiftedColor;
    vec4 mvPosition = modelViewMatrix * vec4(starPos, 1.0);
    float depthBoost = uPerspectiveScale > 0.0
      ? clamp(uPerspectiveScale / max(-mvPosition.z, 1.0), 0.75, 2.6)
      : 1.0;
    gl_PointSize = clamp(aSize * uPixelRatio * depthBoost, 1.2, 24.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_POINT_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec3 vColor;
  uniform float uOpacity;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    // Strict circular falloff strictly inside 0.46 eliminates square point-sprite edges
    if (d > 0.46) discard;
    float core = exp(-d * d * 28.0);
    float halo = pow(smoothstep(0.46, 0.0, d), 2.2) * 0.45;
    float radial = clamp(core + halo, 0.0, 1.0);
    float alpha = clamp(radial * uOpacity, 0.0, 1.0);
    gl_FragColor = vec4(vColor * (1.0 + core * 0.65) * radial, alpha);
  }
`;

/**
 * Build real Gaia/Hipparcos bright starfield + Galactic-plane Milky Way backdrop
 * projected onto a far celestial sphere (radius = 4e11 m so stars surround everything).
 */
export function createRealStarfieldPoints(
  skyRadiusM = 4.2e11,
  backgroundCount = 6500,
): THREE.Points {
  const bgStars = generateGalacticBackgroundStars(backgroundCount);
  const catalogStars = REAL_STAR_CATALOG.filter((s) => s.distanceLy > 0);
  const total = bgStars.length + catalogStars.length;

  const positions = new Float32Array(total * 3);
  const colors = new Float32Array(total * 3);
  const sizes = new Float32Array(total);

  let ptr = 0;

  for (const s of catalogStars) {
    const dir = equatorialToCartesian(s.raDeg, s.decDeg, 1);
    positions[ptr * 3] = dir.x * skyRadiusM;
    positions[ptr * 3 + 1] = dir.y * skyRadiusM;
    positions[ptr * 3 + 2] = dir.z * skyRadiusM;

    const rgb = kelvinToRgb(s.temperatureK);
    const boost = clamp(1.4 - s.apparentMag * 0.08, 0.55, 1.5);
    colors[ptr * 3] = rgb.r * boost;
    colors[ptr * 3 + 1] = rgb.g * boost;
    colors[ptr * 3 + 2] = rgb.b * boost;

    sizes[ptr] = clamp(6.5 - s.apparentMag * 0.55, 2.2, 8.5);
    ptr++;
  }

  for (const s of bgStars) {
    const dir = equatorialToCartesian(s.raDeg, s.decDeg, 1);
    positions[ptr * 3] = dir.x * skyRadiusM;
    positions[ptr * 3 + 1] = dir.y * skyRadiusM;
    positions[ptr * 3 + 2] = dir.z * skyRadiusM;

    const rgb = kelvinToRgb(s.temperatureK);
    const brightness = clamp(1.1 - s.apparentMag * 0.11, 0.28, 1.0);
    colors[ptr * 3] = rgb.r * brightness;
    colors[ptr * 3 + 1] = rgb.g * brightness;
    colors[ptr * 3 + 2] = rgb.b * brightness;

    sizes[ptr] = clamp(3.4 - s.apparentMag * 0.28, 1.2, 4.2);
    ptr++;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: {
        value: typeof window !== 'undefined' ? Math.min(window.devicePixelRatio, 2) : 1,
      },
      uPerspectiveScale: { value: 0.0 },
      uOpacity: { value: 0.95 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });

  const points = new THREE.Points(geom, mat);
  points.name = 'real-gaia-starfield';
  points.frustumCulled = false;
  return points;
}

/**
 * Replace starfield BufferGeometry attributes in-place using off-thread Web Worker buffers.
 */
export function applyWorkerStarBuffersToPoints(
  points: THREE.Points,
  buffers: UnpackedStarVertexBuffers,
): void {
  const geom = points.geometry;
  geom.setAttribute('position', new THREE.BufferAttribute(buffers.positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(buffers.colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(buffers.sizes, 1));
  geom.computeBoundingSphere();
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Create a 3D Pulsar assembly (neutron star + tilted spinning synchrotron beams + PWN torus).
 */
export function createPulsarGroup(record: SpaceObjectRecord): {
  readonly group: THREE.Group;
  readonly spinPivot: THREE.Group;
  readonly record: SpaceObjectRecord;
} {
  const group = new THREE.Group();
  group.name = `pulsar-${record.id}`;

  const [c1, c2] = record.colors;

  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(c1[0], c1[1], c1[2]),
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), coreMat);
  group.add(core);

  // Pulsar wind nebula torus
  const torusGeom = new THREE.TorusGeometry(6.5, 0.9, 16, 64);
  torusGeom.rotateX(Math.PI / 2);
  const torusMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(c2[0], c2[1], c2[2]),
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  group.add(new THREE.Mesh(torusGeom, torusMat));

  // Rotating magnetic axis pivot with bipolar beams
  const spinPivot = new THREE.Group();
  const beamHolder = new THREE.Group();
  beamHolder.rotation.z = THREE.MathUtils.degToRad(record.magneticTiltDeg ?? 45);

  const beamGeom = new THREE.ConeGeometry(2.8, 22, 24, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(c1[0], c1[1], c1[2]),
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const northBeam = new THREE.Mesh(beamGeom, beamMat);
  northBeam.position.y = 11;
  northBeam.rotation.x = Math.PI;
  beamHolder.add(northBeam);

  const southBeam = new THREE.Mesh(beamGeom, beamMat);
  southBeam.position.y = -11;
  beamHolder.add(southBeam);

  spinPivot.add(beamHolder);
  group.add(spinPivot);

  return { group, spinPivot, record };
}

/**
 * Create a volumetric multi-color Nebula particle cloud (Orion M42, Crab M1).
 */
export function createNebulaGroup(record: SpaceObjectRecord, particleCount = 3200): THREE.Group {
  const group = new THREE.Group();
  group.name = `nebula-${record.id}`;

  const rng = seededRand(record.id.length * 7919 + 42);
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  const [c1, c2] = record.colors;

  for (let i = 0; i < particleCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    let x: number;
    let y: number;
    let z: number;
    let mix: number;

    if (record.visualStyle === 'planetary_nebula') {
      // Glowing ionized torus/shell around central white dwarf
      const ringR = 0.68 + (rng() - 0.5) * 0.28;
      const tube = (rng() - 0.5) * 0.35;
      x = ringR * Math.cos(theta);
      y = tube + Math.sin(theta * 2) * 0.12;
      z = ringR * Math.sin(theta);
      mix = clamp((ringR - 0.48) / 0.42, 0, 1);
    } else {
      const r = Math.pow(rng(), 0.7) * (0.65 + 0.35 * Math.sin(theta * 3 + phi * 2));
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi) * 0.72;
      z = r * Math.sin(phi) * Math.sin(theta);
      mix = clamp(r + (rng() - 0.5) * 0.3, 0, 1);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    colors[i * 3] = c1[0] + (c2[0] - c1[0]) * mix;
    colors[i * 3 + 1] = c1[1] + (c2[1] - c1[1]) * mix;
    colors[i * 3 + 2] = c1[2] + (c2[2] - c1[2]) * mix;

    sizes[i] = 3.2 + rng() * 8.5;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uPerspectiveScale: { value: 1.4 },
      uOpacity: { value: 0.42 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });

  group.add(new THREE.Points(geom, mat));
  return group;
}

/**
 * Create a logarithmic spiral Galaxy particle model (e.g., Andromeda M31).
 */
export function createGalaxyGroup(record: SpaceObjectRecord, starCount = 7000): THREE.Group {
  const group = new THREE.Group();
  group.name = `galaxy-${record.id}`;

  const rng = seededRand(31031);
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const [coreCol, armCol] = record.colors;

  for (let i = 0; i < starCount; i++) {
    const isBulge = i < starCount * 0.25;
    let x: number;
    let y: number;
    let z: number;
    let tColor: number;

    if (record.visualStyle === 'colliding') {
      // Twin merging galactic cores + sweeping tidal antennae arcs
      if (i < starCount * 0.4) {
        const coreIdx = i % 2 === 0 ? -0.22 : 0.22;
        const r = Math.pow(rng(), 1.3) * 0.28;
        const ang = rng() * Math.PI * 2;
        x = coreIdx + Math.cos(ang) * r;
        z = (coreIdx > 0 ? 0.1 : -0.1) + Math.sin(ang) * r;
        y = (rng() - 0.5) * 0.08;
        tColor = 0.2;
      } else {
        const tailSign = i % 2 === 0 ? 1 : -1;
        const t = rng();
        const arc = t * 2.1;
        x = tailSign * (0.18 + Math.sin(arc) * 0.72) + (rng() - 0.5) * 0.09;
        z = tailSign * (-0.1 + t * 0.85) + (rng() - 0.5) * 0.09;
        y = (rng() - 0.5) * 0.07;
        tColor = clamp(t, 0, 1);
      }
    } else if (record.visualStyle === 'tadpole') {
      if (i < starCount * 0.65) {
        const arm = i % 2;
        const radius = 0.05 + Math.pow(rng(), 0.9) * 0.42;
        const ang = radius * 9.0 + arm * Math.PI + (rng() - 0.5) * 0.4;
        x = -0.35 + Math.cos(ang) * radius;
        z = Math.sin(ang) * radius;
        y = (rng() - 0.5) * 0.04;
        tColor = clamp(radius * 2, 0, 1);
      } else {
        const t = rng();
        x = -0.1 + t * 1.25;
        z = Math.sin(t * Math.PI * 1.4) * 0.18 + (rng() - 0.5) * 0.05;
        y = (rng() - 0.5) * 0.04;
        tColor = 0.85;
      }
    } else if (record.visualStyle === 'barred_spiral') {
      if (i < starCount * 0.24) {
        // Tapered ellipsoidal Milky Way galactic bar & core bulge (zero rectangular boxes)
        const ang = rng() * Math.PI * 2;
        const rad = Math.pow(rng(), 1.35);
        x = Math.cos(ang) * rad * 0.28;
        z = Math.sin(ang) * rad * 0.085;
        y = (rng() - 0.5) * 0.085 * (1 - rad * 0.65);
        tColor = rad * 0.28;
      } else {
        const arm = i % 4;
        const radius = 0.16 + Math.pow(rng(), 0.85) * 0.84;
        const spiralAngle = radius * 5.2 + (arm * Math.PI) / 2 + (rng() - 0.5) * 0.38;
        x = Math.cos(spiralAngle) * radius;
        z = Math.sin(spiralAngle) * radius;
        y = (rng() - 0.5) * 0.055 * (1 - radius * 0.5);
        tColor = clamp(radius, 0, 1);
      }
    } else if (record.visualStyle === 'ring' && !isBulge) {
      // Detached outer blue star ring (e.g., Hoag's Object)
      const angle = rng() * Math.PI * 2;
      const ringR = 0.72 + (rng() - 0.5) * 0.16;
      x = Math.cos(angle) * ringR;
      z = Math.sin(angle) * ringR;
      y = (rng() - 0.5) * 0.04;
      tColor = 0.9;
    } else if (record.visualStyle === 'elliptical') {
      const r = Math.pow(rng(), 1.5) * 0.92;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi) * 0.62;
      z = r * Math.sin(phi) * Math.sin(theta);
      tColor = clamp(r, 0, 1);
    } else if (record.visualStyle === 'irregular') {
      const clump = (i % 3) - 1;
      const angle = rng() * Math.PI * 2;
      const r = Math.pow(rng(), 0.7) * 0.65;
      x = Math.cos(angle) * r + clump * 0.25;
      z = Math.sin(angle) * r * 0.65;
      y = (rng() - 0.5) * 0.28;
      tColor = clamp(rng(), 0, 1);
    } else if (isBulge) {
      const r = Math.pow(rng(), 1.8) * 0.28;
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      x = r * Math.sin(phi) * Math.cos(theta);
      y = r * Math.cos(phi) * 0.55;
      z = r * Math.sin(phi) * Math.sin(theta);
      tColor = 0.1;
    } else {
      const arm = i % 2;
      const radius = 0.12 + Math.pow(rng(), 0.85) * 0.88;
      const spiralAngle = radius * 6.2 + arm * Math.PI + (rng() - 0.5) * (0.45 + radius * 0.5);
      x = Math.cos(spiralAngle) * radius;
      z = Math.sin(spiralAngle) * radius;
      y = (rng() - 0.5) * 0.06 * (1 - radius * 0.6);
      tColor = clamp(radius, 0, 1);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    colors[i * 3] = coreCol[0] + (armCol[0] - coreCol[0]) * tColor;
    colors[i * 3 + 1] = coreCol[1] + (armCol[1] - coreCol[1]) * tColor;
    colors[i * 3 + 2] = coreCol[2] + (armCol[2] - coreCol[2]) * tColor;

    sizes[i] = isBulge ? 3.5 + rng() * 5.0 : 2.0 + rng() * 4.5;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uPerspectiveScale: { value: 1.5 },
      uOpacity: { value: 0.72 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });

  const pts = new THREE.Points(geom, mat);
  pts.rotation.x = 0.45;
  pts.rotation.z = 0.25;
  group.add(pts);
  return group;
}

/**
 * Create a spinning-top, metallic, elongated, or contact-binary asteroid mesh.
 */
export function createAsteroidGroup(record: SpaceObjectRecord): THREE.Group {
  const group = new THREE.Group();
  group.name = `asteroid-${record.id}`;

  const [c1] = record.colors;
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(c1[0], c1[1], c1[2]),
    roughness: record.visualStyle === 'metallic' ? 0.32 : 0.92,
    metalness: record.visualStyle === 'metallic' ? 0.88 : 0.08,
  });

  if (record.visualStyle === 'contact_binary') {
    const lobeA = new THREE.Mesh(new THREE.IcosahedronGeometry(0.62, 2), mat);
    lobeA.position.set(-0.36, 0, 0);
    lobeA.scale.set(1.1, 0.86, 0.9);
    const lobeB = new THREE.Mesh(new THREE.IcosahedronGeometry(0.46, 2), mat);
    lobeB.position.set(0.42, 0.06, 0);
    lobeB.scale.set(1.0, 0.82, 0.85);
    group.add(lobeA, lobeB);
    return group;
  }

  const geom = new THREE.IcosahedronGeometry(1, 3);
  const pos = geom.getAttribute('position') as THREE.BufferAttribute;
  const rng = seededRand(101955 + record.id.length * 97);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    const ny = y / len;
    const diamondFactor = record.id === 'ryugu' ? 14 : 10;
    const eqRidge = Math.exp(-ny * ny * diamondFactor) * (record.id === 'ryugu' ? 0.22 : 0.16);
    const roughness = 0.86 + eqRidge + (rng() - 0.5) * 0.12;
    const xScale = record.visualStyle === 'cigar' ? 1.85 : 1.0;
    const zScale = record.visualStyle === 'cigar' ? 0.42 : 1.0;
    pos.setXYZ(
      i,
      (x / len) * roughness * xScale,
      (y / len) * roughness * (record.visualStyle === 'cigar' ? 0.46 : 0.88),
      (z / len) * roughness * zScale,
    );
  }
  geom.computeVertexNormals();

  group.add(new THREE.Mesh(geom, mat));
  return group;
}

function createSweptPrismGeometry(
  points: readonly (readonly [number, number])[],
  depth: number,
  bevelSize = 0.015,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const first = points[0];
  if (first) {
    shape.moveTo(first[0], first[1]);
    for (let i = 1; i < points.length; i++) {
      const pt = points[i];
      if (pt) shape.lineTo(pt[0], pt[1]);
    }
    shape.closePath();
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: 2,
  });
  geom.center();
  return geom;
}

/**
 * Create iconic spacecraft 3D models (JWST, ISS, Hubble, Parker Solar Probe, New Horizons, Voyager).
 */
export function createSpacecraftTargetGroup(record: SpaceObjectRecord): THREE.Group {
  const group = new THREE.Group();
  group.name = `spacecraft-${record.id}`;

  const [primary, secondary] = record.colors;
  const primaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(primary[0], primary[1], primary[2]),
    metalness: 0.85,
    roughness: 0.24,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(secondary[0], secondary[1], secondary[2]),
    metalness: 0.72,
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const darkCarbonMat = new THREE.MeshStandardMaterial({
    color: 0x161a24,
    metalness: 0.65,
    roughness: 0.5,
  });

  if (record.id === 'jwst') {
    // 5-layer diamond/kite Kapton sunshield
    const kiteGeom = createSweptPrismGeometry(
      [
        [0, 1.35],
        [0.88, 0.15],
        [0, -1.05],
        [-0.88, 0.15],
      ],
      0.012,
      0.008,
    );
    kiteGeom.rotateX(Math.PI / 2);
    for (let layer = 0; layer < 5; layer++) {
      const shield = new THREE.Mesh(kiteGeom, secondaryMat);
      shield.position.y = -0.18 - layer * 0.055;
      shield.scale.setScalar(1 - layer * 0.035);
      group.add(shield);
    }

    // 18-segment honeycomb gold beryllium primary mirror + central optical baffle
    const hexGeom = new THREE.CylinderGeometry(0.145, 0.145, 0.05, 6);
    hexGeom.rotateX(Math.PI / 2);
    for (let ring = 0; ring < 18; ring++) {
      const isInner = ring < 6;
      const rRing = isInner ? 0.26 : 0.5;
      const angle = isInner ? (ring * Math.PI) / 3 : ((ring - 6) * Math.PI) / 6;
      const seg = new THREE.Mesh(hexGeom, primaryMat);
      seg.position.set(Math.cos(angle) * rRing, 0.52 + Math.sin(angle) * rRing, 0.12);
      group.add(seg);
    }
    const secMirror = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.12, 0.08, 12),
      darkCarbonMat,
    );
    secMirror.rotation.x = Math.PI / 2;
    secMirror.position.set(0, 0.52, 0.95);
    group.add(secMirror);

    for (const [tx, ty] of [
      [0, 0.55],
      [-0.48, -0.32],
      [0.48, -0.32],
    ]) {
      const strut = new THREE.Mesh(
        new THREE.CylinderGeometry(0.014, 0.014, 0.95, 6),
        darkCarbonMat,
      );
      strut.position.set((tx ?? 0) * 0.5, 0.52 + (ty ?? 0) * 0.5, 0.54);
      strut.rotation.x = Math.PI / 2;
      group.add(strut);
    }
  } else if (record.id === 'iss') {
    // Central integrated truss + pressurized lab cylinders + spherical Cupola node + dual solar arrays
    const truss = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.8, 8), secondaryMat);
    truss.rotation.z = Math.PI / 2;
    group.add(truss);

    const habModule = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.5, 16), secondaryMat);
    habModule.rotation.x = Math.PI / 2;
    group.add(habModule);

    const crossLab = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 14), secondaryMat);
    crossLab.rotation.z = Math.PI / 2;
    crossLab.position.set(0, 0, -0.25);
    group.add(crossLab);

    const cupolaNode = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), secondaryMat);
    cupolaNode.position.set(0, 0, -0.25);
    group.add(cupolaNode);

    const wingGeom = createSweptPrismGeometry(
      [
        [-0.12, -0.68],
        [0.12, -0.68],
        [0.12, 0.68],
        [-0.12, 0.68],
      ],
      0.012,
      0.005,
    );
    wingGeom.rotateX(Math.PI / 2);
    for (const sx of [-1.12, -0.82, 0.82, 1.12]) {
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.48, 6), darkCarbonMat);
      mast.rotation.x = Math.PI / 2;
      mast.position.set(sx, 0, 0);
      group.add(mast);

      const wing = new THREE.Mesh(wingGeom, primaryMat);
      wing.position.set(sx, 0, 0);
      group.add(wing);
    }
  } else if (record.id === 'hubble') {
    // Hubble Space Telescope optical barrel + hinged aperture door + solar paddles
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 1.65, 24), secondaryMat);
    tube.rotation.x = Math.PI / 2;
    group.add(tube);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 10, 24), primaryMat);
    collar.position.set(0, 0, 0.35);
    group.add(collar);

    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.03, 20), secondaryMat);
    door.position.set(0, 0.3, -0.84);
    door.rotation.x = 0.65;
    group.add(door);

    for (const side of [-1, 1]) {
      const panel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6), darkCarbonMat);
      panel.rotation.z = Math.PI / 2;
      panel.position.set(side * 0.65, 0, 0.15);
      group.add(panel);

      const array = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.85, 4), primaryMat);
      array.rotation.z = Math.PI / 2;
      array.scale.set(1, 1, 0.08);
      array.position.set(side * 0.85, 0, 0.15);
      group.add(array);
    }
  } else if (record.id === 'parker-solar-probe') {
    // Hexagonal carbon-composite TPS heat shield + tapered cooling collar + whip booms
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.12, 6), darkCarbonMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.z = -0.35;
    group.add(shield);

    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.24, 0.85, 8), primaryMat);
    bus.rotation.x = Math.PI / 2;
    bus.position.z = 0.2;
    group.add(bus);

    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2 + Math.PI / 4;
      const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.4, 6), secondaryMat);
      whip.position.set(Math.cos(ang) * 0.72, Math.sin(ang) * 0.72, -0.45);
      whip.rotation.z = ang + Math.PI / 2;
      group.add(whip);
    }
  } else if (record.id === 'new-horizons') {
    // Triangular sculpted bus + 2.1m parabolic high-gain dish + RTG cylinder
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.28, 32, 1, true), secondaryMat);
    dish.rotation.x = -Math.PI / 2;
    dish.position.z = -0.25;
    group.add(dish);

    const triBus = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.34, 3), primaryMat);
    triBus.rotation.x = Math.PI / 2;
    triBus.position.z = 0.05;
    group.add(triBus);

    const rtg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.78, 12), darkCarbonMat);
    rtg.rotation.z = Math.PI / 3;
    rtg.position.set(-0.55, 0.18, 0.18);
    group.add(rtg);
  } else {
    // Voyager 1 / 2 High-Gain Parabolic Dish + 10-sided bus + RTG & magnetometer boom
    const dish = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.35, 32, 1, true), secondaryMat);
    dish.rotation.x = -Math.PI / 2;
    group.add(dish);

    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.4, 10), primaryMat);
    bus.rotation.x = Math.PI / 2;
    bus.position.z = -0.35;
    group.add(bus);

    const magBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.8, 8), secondaryMat);
    magBoom.rotation.z = Math.PI / 2;
    magBoom.position.set(1.4, 0, -0.3);
    group.add(magBoom);

    const rtgBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 10), darkCarbonMat);
    rtgBoom.rotation.z = Math.PI / 2;
    rtgBoom.position.set(-0.65, -0.15, -0.35);
    group.add(rtgBoom);
  }

  return group;
}

/**
 * Create the player's detailed exploration spacecraft ("USSV Horizon") visible in Chase camera mode.
 */
export function createPlayerShipGroup(): {
  readonly group: THREE.Group;
  readonly thrusterGlow: THREE.Mesh;
} {
  const group = new THREE.Group();
  group.name = 'player-ussv-horizon';

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xf1ede4,
    metalness: 0.42,
    roughness: 0.34,
  });
  const heatShieldMat = new THREE.MeshStandardMaterial({
    color: 0x181c28,
    metalness: 0.68,
    roughness: 0.52,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x576378,
    metalness: 0.82,
    roughness: 0.28,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xf3c26b,
    metalness: 0.88,
    roughness: 0.24,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.9,
    roughness: 0.08,
    emissive: 0x3b2f1e,
    emissiveIntensity: 0.48,
  });
  const warmCabinMat = new THREE.MeshBasicMaterial({
    color: 0xfde68a,
    transparent: true,
    opacity: 0.88,
  });
  const cyanGlowMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.85,
  });
  const portLightMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
  const starboardLightMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });

  // 1. Sculpted fuselage + tapered nose cone + forward Lidar/spectroscopy chin turret
  const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.78, 4.45, 20), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.set(0, 0, 0.15);
  group.add(fuselage);

  const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.58, 20), hullMat);
  noseCone.rotation.x = -Math.PI / 2;
  noseCone.position.set(0, -0.04, -2.84);
  group.add(noseCone);

  const sensorTip = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.135, 0.48, 12), titaniumMat);
  sensorTip.rotation.x = -Math.PI / 2;
  sensorTip.position.set(0, -0.04, -3.66);
  group.add(sensorTip);

  // Ventral gimballed optical spectrometer turret + lens
  const sensorPod = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), titaniumMat);
  sensorPod.position.set(0, -0.38, -2.05);
  group.add(sensorPod);
  const sensorLens = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.06, 12), cyanGlowMat);
  sensorLens.rotation.x = Math.PI / 2;
  sensorLens.position.set(0, -0.4, -2.19);
  group.add(sensorLens);

  // Forward chine strakes + warm observatory cabin portholes on port & starboard hull
  for (const side of [-1, 1]) {
    const chine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 2.9), titaniumMat);
    chine.position.set(side * 0.56, -0.04, -0.65);
    chine.rotation.y = side * -0.14;
    group.add(chine);

    for (let w = 0; w < 5; w++) {
      const windowPip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.16), warmCabinMat);
      windowPip.position.set(side * 0.61, 0.15, -0.6 + w * 0.34);
      group.add(windowPip);
    }
  }

  // Dark ceramic thermal heat-shield underbelly & articulated landing skids/pads
  const underbelly = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.18, 4.25), heatShieldMat);
  underbelly.position.set(0, -0.44, 0.15);
  group.add(underbelly);

  for (const side of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 1.55), titaniumMat);
    skid.position.set(side * 0.56, -0.58, 0.35);
    group.add(skid);

    const aftPad = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 10), heatShieldMat);
    aftPad.position.set(side * 0.56, -0.62, 0.95);
    group.add(aftPad);
  }
  const noseGearStrut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.18, 8),
    titaniumMat,
  );
  noseGearStrut.position.set(0, -0.52, -1.35);
  group.add(noseGearStrut);
  const nosePad = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.05, 10), heatShieldMat);
  nosePad.position.set(0, -0.62, -1.35);
  group.add(nosePad);

  // Dorsal armored spine, EVA airlock collar, comms dish & reactor cooling louvers
  const dorsalSpine = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 2.75), titaniumMat);
  dorsalSpine.position.set(0, 0.5, 0.75);
  group.add(dorsalSpine);

  const dockingCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 24), goldFoilMat);
  dockingCollar.rotation.x = Math.PI / 2;
  dockingCollar.position.set(0, 0.63, 0.35);
  group.add(dockingCollar);

  const airlockHatch = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), hullMat);
  airlockHatch.position.set(0, 0.62, 0.35);
  group.add(airlockHatch);

  const commsMast = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.22, 8), titaniumMat);
  commsMast.position.set(0, 0.68, 1.35);
  group.add(commsMast);

  const commsDish = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.12, 18, 1, true), goldFoilMat);
  commsDish.position.set(0, 0.78, 1.35);
  commsDish.rotation.x = -0.35;
  group.add(commsDish);

  for (let v = 0; v < 5; v++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.12), cyanGlowMat);
    vent.position.set(0, 0.62, 0.85 + v * 0.24);
    group.add(vent);
  }

  // Quad RCS reaction-control thruster blocks (nose & aft)
  for (const side of [-1, 1]) {
    for (const zRcs of [-2.05, 1.95]) {
      const rcsBlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.22), heatShieldMat);
      rcsBlock.position.set(side * (zRcs < 0 ? 0.38 : 0.76), 0.1, zRcs);
      group.add(rcsBlock);
    }
  }

  // 2. Tapered cylindrical cockpit cradle + warm cozy amber-tinted glass dome
  const canopyCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 0.48, 1.82, 16),
    heatShieldMat,
  );
  canopyCollar.rotation.x = Math.PI / 2;
  canopyCollar.scale.set(0.94, 1, 0.42);
  canopyCollar.position.set(0, 0.31, -1.25);
  group.add(canopyCollar);

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16), canopyMat);
  canopy.scale.set(0.86, 0.62, 1.95);
  canopy.position.set(0, 0.39, -1.22);
  group.add(canopy);

  // 3. Swept extruded airfoil delta wings, radiator blades, winglets, canted tails & navigation beacons
  const wingGeom = createSweptPrismGeometry(
    [
      [0, -0.95],
      [2.15, 0.45],
      [2.1, 0.85],
      [0, 0.72],
    ],
    0.055,
    0.015,
  );
  wingGeom.rotateX(Math.PI / 2);

  const finGeom = createSweptPrismGeometry(
    [
      [0, -0.42],
      [0.65, 0.32],
      [0.95, 0.32],
      [0.52, -0.42],
    ],
    0.045,
    0.01,
  );
  finGeom.rotateY(Math.PI / 2);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeom, hullMat);
    wing.position.set(side * 1.48, -0.06, 0.72);
    wing.scale.x = side;
    wing.rotation.z = side * -0.06;
    group.add(wing);

    // Swept leading-edge thermal carbon strake
    const wingEdge = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.048, 2.38, 10),
      heatShieldMat,
    );
    wingEdge.rotation.z = Math.PI / 2;
    wingEdge.rotation.y = side * -0.52;
    wingEdge.position.set(side * 1.45, -0.05, 0.45);
    group.add(wingEdge);

    // Upturned wingtip winglets + navigation beacons (Port Rose / Starboard Sky)
    const winglet = new THREE.Mesh(finGeom, titaniumMat);
    winglet.scale.set(0.45, 0.42, 0.45);
    winglet.position.set(side * 2.48, 0.08, 1.24);
    winglet.rotation.z = side * -0.22;
    group.add(winglet);

    const strobe = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      side < 0 ? portLightMat : starboardLightMat,
    );
    strobe.position.set(side * 2.58, 0.24, 1.24);
    group.add(strobe);

    // Gold thermal radiator inlays on aft wing surface + cooling louver blades
    const radiator = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.065, 0.42), goldFoilMat);
    radiator.position.set(side * 1.38, -0.03, 1.02);
    radiator.rotation.y = side * -0.22;
    group.add(radiator);

    // Sculpted canted vertical tail stabilizers + vernier nozzle
    const tailFin = new THREE.Mesh(finGeom, titaniumMat);
    tailFin.position.set(side * 0.92, 0.44, 1.75);
    tailFin.rotation.z = side * -0.32;
    group.add(tailFin);

    const vernier = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.18, 10), heatShieldMat);
    vernier.rotation.x = Math.PI / 2;
    vernier.position.set(side * 0.96, 0.82, 2.15);
    group.add(vernier);

    // Twin side-mounted fusion nacelles + helical containment rings + inlet cones
    const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.4, 16), titaniumMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(side * 1.02, -0.02, 1.08);
    group.add(nacelle);

    const inletSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 12), goldFoilMat);
    inletSpike.rotation.x = -Math.PI / 2;
    inletSpike.position.set(side * 1.02, -0.02, -0.2);
    group.add(inletSpike);

    for (const zRing of [-0.08, 0.65, 1.45]) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(zRing < 0 ? 0.22 : 0.27, 0.03, 10, 22),
        zRing < 0 ? cyanGlowMat : goldFoilMat,
      );
      ring.position.set(side * 1.02, -0.02, zRing);
      group.add(ring);
    }

    const sideNozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.26, 0.36, 14),
      heatShieldMat,
    );
    sideNozzle.rotation.x = Math.PI / 2;
    sideNozzle.position.set(side * 1.02, -0.02, 2.36);
    group.add(sideNozzle);
  }

  // 4. Central fusion drive nozzle, cooling petals & multi-plume thruster glow
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.68, 0.58, 22), heatShieldMat);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.set(0, 0, 2.52);
  group.add(nozzle);

  const nozzleCollar = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.04, 10, 24), goldFoilMat);
  nozzleCollar.position.set(0, 0, 2.58);
  group.add(nozzleCollar);

  const nozzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 10, 24), cyanGlowMat);
  nozzleRing.position.set(0, 0, 2.78);
  group.add(nozzleRing);

  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const corePlumeMat = new THREE.MeshBasicMaterial({
    color: 0xfef3c7,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const thrusterGlow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 18), plumeMat);
  thrusterGlow.rotation.x = Math.PI / 2;
  thrusterGlow.position.set(0, 0, 3.88);
  thrusterGlow.visible = false;

  // Inner warm-ivory fusion core + twin nacelle plumes attached to thrusterGlow so all scale together
  const innerCore = new THREE.Mesh(new THREE.ConeGeometry(0.2, 1.5, 14), corePlumeMat);
  innerCore.position.set(0, -0.35, 0);
  thrusterGlow.add(innerCore);

  for (const side of [-1, 1]) {
    const sidePlume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.65, 12), plumeMat);
    sidePlume.position.set(side * 1.02, -0.45, 0.02);
    thrusterGlow.add(sidePlume);
  }

  group.add(thrusterGlow);

  return { group, thrusterGlow };
}

/**
 * Create a cozy, sleek 3D Cockpit Interior frame & diegetic console displays for CameraMode = 'cockpit'.
 */
export function createCockpitInteriorGroup(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cockpit-interior';

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x12141d,
    metalness: 0.72,
    roughness: 0.38,
  });
  const warmWoodTrimMat = new THREE.MeshStandardMaterial({
    color: 0x3b2a22,
    metalness: 0.18,
    roughness: 0.58,
  });
  const bezelMat = new THREE.MeshStandardMaterial({
    color: 0x262b38,
    metalness: 0.78,
    roughness: 0.32,
  });
  const glassMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.015,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glowSoftBlue = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.58,
  });
  const glowWarmAmber = new THREE.MeshBasicMaterial({
    color: 0xf3d58d,
    transparent: true,
    opacity: 0.68,
  });

  // Lower curved dashboard coaming + warm walnut inlay rail
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.2, 0.5), frameMat);
  dash.position.set(0, -0.49, -0.78);
  dash.rotation.x = -0.22;
  group.add(dash);

  const dashTrim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.035, 0.06), warmWoodTrimMat);
  dashTrim.position.set(0, -0.39, -0.56);
  dashTrim.rotation.x = -0.22;
  group.add(dashTrim);

  // Warm ambient mood light strip tucked under dashboard lip
  const moodStrip = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.008, 0.015), glowWarmAmber);
  moodStrip.position.set(0, -0.415, -0.54);
  group.add(moodStrip);

  // Subtle neutral panoramic canopy glass & slender A-pillar struts
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.0), glassMat);
  glass.position.set(0, 0.05, -0.9);
  group.add(glass);

  for (const side of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.034, 1.2, 0.048), frameMat);
    strut.position.set(side * 0.74, 0.06, -0.82);
    strut.rotation.z = side * 0.28;
    strut.rotation.x = 0.16;
    group.add(strut);

    // Side console armrests with walnut trim + ergonomic HOTAS flight sticks
    const sideConsole = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.66), bezelMat);
    sideConsole.position.set(side * 0.62, -0.45, -0.45);
    group.add(sideConsole);

    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.42), warmWoodTrimMat);
    armrest.position.set(side * 0.62, -0.365, -0.38);
    group.add(armrest);

    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.14, 10), frameMat);
    stick.position.set(side * 0.56, -0.32, -0.48);
    stick.rotation.x = -0.2;
    group.add(stick);
  }

  // Overhead canopy brow + switchboard status pips
  const topBrow = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.045, 0.08), frameMat);
  topBrow.position.set(0, 0.58, -0.75);
  group.add(topBrow);

  for (let p = -2; p <= 2; p++) {
    const pip = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.012, 0.015),
      p === 0 ? glowSoftBlue : glowWarmAmber,
    );
    pip.position.set(p * 0.09, 0.565, -0.71);
    group.add(pip);
  }

  // Holographic attitude ring, pitch ladder ticks & framed MFD instrument screens
  const hudRing = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.114, 36), glowWarmAmber);
  hudRing.position.set(0, -0.02, -0.78);
  group.add(hudRing);

  for (const side of [-1, 1]) {
    for (const py of [-0.06, 0, 0.06]) {
      const pitchBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.004, 0.002), glowWarmAmber);
      pitchBar.position.set(side * 0.17, -0.02 + py, -0.78);
      group.add(pitchBar);
    }
  }

  const centerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.145, 0.02), bezelMat);
  centerBezel.position.set(0, -0.36, -0.635);
  centerBezel.rotation.x = -0.38;
  group.add(centerBezel);

  const centerDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.41, 0.11), glowSoftBlue);
  centerDisplay.position.set(0, -0.36, -0.622);
  centerDisplay.rotation.x = -0.38;
  group.add(centerDisplay);

  const leftGauge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.09), glowWarmAmber);
  leftGauge.position.set(-0.36, -0.36, -0.62);
  leftGauge.rotation.set(-0.38, 0.22, 0);
  group.add(leftGauge);

  const rightGauge = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.09), glowSoftBlue);
  rightGauge.position.set(0.36, -0.36, -0.62);
  rightGauge.rotation.set(-0.38, -0.22, 0);
  group.add(rightGauge);

  return group;
}

/**
 * Create bilobed Comet 67P/Churyumov–Gerasimenko with glowing coma & ion/dust tail.
 */
export function createCometGroup(record: SpaceObjectRecord): THREE.Group {
  const group = new THREE.Group();
  group.name = `comet-${record.id}`;

  const [coreCol, tailCol] = record.colors;
  const rockMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(coreCol[0], coreCol[1], coreCol[2]),
    roughness: 0.95,
    metalness: 0.04,
  });

  // Contact-binary bilobed nucleus
  const largeLobe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 2), rockMat);
  largeLobe.position.set(-0.32, 0, 0);
  largeLobe.scale.set(1.15, 0.85, 0.92);
  group.add(largeLobe);

  const smallLobe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 2), rockMat);
  smallLobe.position.set(0.42, 0.12, 0);
  smallLobe.scale.set(1.05, 0.88, 0.85);
  group.add(smallLobe);

  // Outgassing coma & dual tail particles
  const rng = seededRand(67067);
  const count = 900;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const isTail = i > count * 0.35;
    if (isTail) {
      const dist = Math.pow(rng(), 0.9) * 14.0;
      const spread = 0.25 + dist * 0.14;
      positions[i * 3] = (rng() - 0.5) * spread;
      positions[i * 3 + 1] = (rng() - 0.5) * spread;
      positions[i * 3 + 2] = dist;
    } else {
      const theta = rng() * Math.PI * 2;
      const phi = Math.acos(2 * rng() - 1);
      const r = 0.8 + rng() * 1.4;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    colors[i * 3] = tailCol[0];
    colors[i * 3 + 1] = tailCol[1];
    colors[i * 3 + 2] = tailCol[2];
    sizes[i] = isTail ? 3.5 + rng() * 5.0 : 5.0 + rng() * 6.0;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uPerspectiveScale: { value: 1.1 },
      uOpacity: { value: 0.48 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });
  group.add(new THREE.Points(geom, mat));

  return group;
}

/**
 * Create a Magnetar (dipole magnetic flux loops) or Quasar (luminous AGN torus + twin jets).
 */
export function createMagnetarQuasarGroup(record: SpaceObjectRecord): {
  readonly group: THREE.Group;
  readonly spinPivot: THREE.Group;
  readonly record: SpaceObjectRecord;
} {
  const group = new THREE.Group();
  group.name = `${record.category}-${record.id}`;
  const [c1, c2] = record.colors;

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(c1[0], c1[1], c1[2]) }),
  );
  group.add(core);

  const spinPivot = new THREE.Group();
  if (record.category === 'magnetar') {
    const loopMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(c2[0], c2[1], c2[2]),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.08, 8, 48), loopMat);
      loop.rotation.y = (i * Math.PI) / 3;
      loop.position.x = Math.cos(loop.rotation.y) * 2.2;
      loop.position.z = Math.sin(loop.rotation.y) * 2.2;
      spinPivot.add(loop);
    }
  } else {
    // Quasar luminous accretion torus + colossal twin relativistic jets
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 5.5, 48),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(c1[0], c1[1], c1[2]),
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    disk.rotation.x = Math.PI / 2;
    group.add(disk);

    const jetMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(c2[0], c2[1], c2[2]),
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const jetGeom = new THREE.ConeGeometry(1.6, 26, 20, 1, true);
    const north = new THREE.Mesh(jetGeom, jetMat);
    north.position.y = 13;
    north.rotation.x = Math.PI;
    spinPivot.add(north);

    const south = new THREE.Mesh(jetGeom, jetMat);
    south.position.y = -13;
    spinPivot.add(south);
  }

  group.add(spinPivot);
  return { group, spinPivot, record };
}

/**
 * Create a glowing Roche-lobe mass-transfer plasma stream & companion blue supergiant
 * for Cygnus X-1 / HDE 226868 binary visualization.
 */
export function createCygnusMassTransferGroup(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'cygnus-x1-mass-transfer';

  const count = 900;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rng = seededRand(226868);

  // Companion star HDE 226868 visual orb offset at +18 r_s along +X
  const companion = new THREE.Mesh(
    new THREE.SphereGeometry(4.2, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc }),
  );
  companion.position.set(18, 0, 0);
  group.add(companion);

  for (let i = 0; i < count; i++) {
    const t = rng();
    const angle = t * Math.PI * 2.4;
    const x = 14.5 * (1 - t) + Math.cos(angle) * (1.2 + t * 2.2) * (1 - t * 0.4);
    const z = Math.sin(angle) * (1.4 + t * 2.6) * (1 - t * 0.35);
    const y = (rng() - 0.5) * 0.65 * (1 - t * 0.5);

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    colors[i * 3] = 0.48 + t * 0.52;
    colors[i * 3 + 1] = 0.78 + t * 0.14;
    colors[i * 3 + 2] = 1.0 - t * 0.35;
    sizes[i] = 3.2 + rng() * 4.5;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uPerspectiveScale: { value: 1.0 },
      uOpacity: { value: 0.78 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });
  group.add(new THREE.Points(geom, mat));
  return group;
}

/**
 * Create the 3D SDSS / 2MASS / Cosmicflows-3 Cosmic Web & Laniakea galaxy filaments.
 */
export function createCosmicWebGroup(record: SpaceObjectRecord): THREE.Group {
  const group = new THREE.Group();
  group.name = `cosmic-web-${record.id}`;

  const galaxies = generateCosmicWebGalaxies(2800);
  const positions = new Float32Array(galaxies.length * 3);
  const colors = new Float32Array(galaxies.length * 3);
  const sizes = new Float32Array(galaxies.length);

  // Normalize offsets to [-1, 1] unit radius so SpaceEngine scales cleanly by visualRadius
  const normScale = 1 / 420_000_000;
  for (let i = 0; i < galaxies.length; i++) {
    const g = galaxies[i];
    if (!g) continue;
    positions[i * 3] = g.offsetLy.x * normScale;
    positions[i * 3 + 1] = g.offsetLy.y * normScale;
    positions[i * 3 + 2] = g.offsetLy.z * normScale;
    colors[i * 3] = g.colorRgb[0];
    colors[i * 3 + 1] = g.colorRgb[1];
    colors[i * 3 + 2] = g.colorRgb[2];
    sizes[i] = 3.2 + (i % 5) * 0.9;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uPerspectiveScale: { value: 1.0 },
      uOpacity: { value: 0.78 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });

  group.add(new THREE.Points(geom, mat));
  return group;
}

const CMB_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec3 vNormalDir;
  uniform float uOpacity;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash31(i), hash31(i + vec3(1.0, 0.0, 0.0)), f.x),
          mix(hash31(i + vec3(0.0, 1.0, 0.0)), hash31(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
      mix(mix(hash31(i + vec3(0.0, 0.0, 1.0)), hash31(i + vec3(1.0, 0.0, 1.0)), f.x),
          mix(hash31(i + vec3(0.0, 1.0, 1.0)), hash31(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 n = normalize(vNormalDir);
    float deltaT =
      noise3(n * 4.5) * 0.55 +
      noise3(n * 11.0) * 0.30 +
      noise3(n * 24.0) * 0.15;
    vec3 cold = vec3(0.10, 0.34, 0.88);
    vec3 mid = vec3(0.28, 0.72, 0.64);
    vec3 hot = vec3(0.96, 0.42, 0.14);
    vec3 col = deltaT < 0.5
      ? mix(cold, mid, deltaT * 2.0)
      : mix(mid, hot, (deltaT - 0.5) * 2.0);
    gl_FragColor = vec4(col * 0.85, uOpacity);
  }
`;

/**
 * Create the Planck 2018 Cosmic Microwave Background (2.7255 K) spherical anisotropy shell.
 */
export function createCmbSphereGroup(record: SpaceObjectRecord): THREE.Group {
  const group = new THREE.Group();
  group.name = `cmb-${record.id}`;

  const mat = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vNormalDir;
      void main() {
        vNormalDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: CMB_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.28 },
    },
  });

  group.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), mat));
  return group;
}

const SOLAR_PHOTOSPHERE_FRAGMENT = /* glsl */ `
  precision highp float;
  varying vec3 vNormalDir;
  uniform float uTime;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 n = normalize(vNormalDir);
    float gran = noise(n * 14.0 + vec3(uTime * 0.08)) * 0.65 + noise(n * 34.0 - vec3(uTime * 0.12)) * 0.35;
    vec3 cool = vec3(0.95, 0.56, 0.14);
    vec3 hot = vec3(1.0, 0.95, 0.78);
    vec3 col = mix(cool, hot, smoothstep(0.25, 0.85, gran));
    gl_FragColor = vec4(col * 1.25, 1.0);
  }
`;

/**
 * Create animated Solar photosphere granulation shader + soft glowing outer corona halo.
 */
export function createSolarCoronaGroup(): {
  readonly group: THREE.Group;
  readonly material: THREE.ShaderMaterial;
} {
  const group = new THREE.Group();
  group.name = 'sol-corona-group';

  const material = new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 vNormalDir;
      void main() {
        vNormalDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: SOLAR_PHOTOSPHERE_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
    },
  });

  const photosphere = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), material);
  group.add(photosphere);

  const coronaMat = new THREE.MeshBasicMaterial({
    color: 0xffd18a,
    transparent: true,
    opacity: 0.22,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const corona = new THREE.Mesh(new THREE.SphereGeometry(1.18, 36, 24), coronaMat);
  group.add(corona);

  return { group, material };
}

/**
 * Create a dense Open or Globular Star Cluster (Pleiades M45, Omega Centauri).
 */
export function createClusterGroup(record: SpaceObjectRecord, starCount = 2400): THREE.Group {
  const group = new THREE.Group();
  group.name = `cluster-${record.id}`;

  const rng = seededRand(record.id.length * 6133 + 17);
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const sizes = new Float32Array(starCount);
  const [c1, c2] = record.colors;

  for (let i = 0; i < starCount; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const r = Math.pow(rng(), 1.9);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const mix = clamp(r, 0, 1);
    colors[i * 3] = c1[0] + (c2[0] - c1[0]) * mix;
    colors[i * 3 + 1] = c1[1] + (c2[1] - c1[1]) * mix;
    colors[i * 3 + 2] = c1[2] + (c2[2] - c1[2]) * mix;
    sizes[i] = 3.2 + (1 - r) * 5.2;
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: STAR_POINT_VERTEX_SHADER,
    fragmentShader: STAR_POINT_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uPixelRatio: { value: 1 },
      uPerspectiveScale: { value: 1.2 },
      uOpacity: { value: 0.88 },
      uRelativisticBeta: { value: new THREE.Vector3(0, 0, 0) },
    },
  });
  group.add(new THREE.Points(geom, mat));
  return group;
}

/**
 * Create a glowing hairline Keplerian orbit loop in unit-projected space.
 */
export function createOrbitLine(elements: KeplerianElements, colorHex = 0x94b8d7): THREE.Line {
  const pts = sampleKeplerOrbitPoints(elements, 108);
  const positions = new Float32Array(pts.length * 3);
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!p) continue;
    positions[i * 3] = p.x;
    positions[i * 3 + 1] = p.y;
    positions[i * 3 + 2] = p.z;
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
  });
  return new THREE.Line(geom, mat);
}
