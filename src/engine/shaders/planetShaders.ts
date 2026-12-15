/**
 * Planetary surface, gas giant band, and Rayleigh/Mie atmospheric limb shaders.
 */

export const PLANET_SURFACE_VERTEX_SHADER = /* glsl */ `
  attribute vec3 color;
  varying vec3 vColor;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;

  void main() {
    vColor = color;
    vLocalDir = normalize(position);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const PLANET_SURFACE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vColor;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalDir;

  uniform vec3 uSunDir;
  uniform vec3 uCameraPos;
  uniform vec3 uAtmosphereColor;
  uniform float uHasAtmosphere;
  uniform float uIsGasGiant;
  uniform float uTime;
  uniform vec3 uBandColorA;
  uniform vec3 uBandColorB;
  uniform float uHasOcean;
  uniform vec3 uOceanColor;
  uniform float uHasClouds;
  uniform float uHasCityLights;
  uniform float uHasRings;
  uniform float uRingInner;
  uniform float uRingOuter;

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
      mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
          mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
          mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);

    vec3 albedo = vColor;

    if (uIsGasGiant > 0.5) {
      float lat = vLocalDir.y;
      float turb = noise(vLocalDir * 8.0 + vec3(uTime * 0.02, 0.0, 0.0)) * 0.12;
      float bands = 0.5 + 0.5 * sin((lat + turb) * 26.0);
      float fine = 0.5 + 0.5 * cos((lat * 2.0 + turb * 2.2) * 44.0);
      albedo = mix(uBandColorA, uBandColorB, bands * 0.75 + fine * 0.25);
    } else {
      // High-frequency surface micro-grain detail
      float micro = noise(vLocalDir * 42.0) * 0.12 + noise(vLocalDir * 120.0) * 0.06;
      albedo *= (0.91 + micro);
    }

    float NdotL = dot(N, L);
    float diffuse = max(NdotL, 0.0);

    // Analytic ring shadow band across Saturn, Uranus & Haumea
    float ringShadow = 1.0;
    if (uHasRings > 0.5 && abs(L.y) > 0.02 && diffuse > 0.0) {
      float tRing = -vLocalDir.y / L.y;
      if (tRing > 0.0) {
        vec3 hit = vLocalDir + L * tRing;
        float rHit = length(hit.xz);
        if (rHit >= uRingInner && rHit <= uRingOuter) {
          float bandsR = 0.55 + 0.35 * sin(rHit * 42.0);
          ringShadow = 1.0 - 0.55 * bandsR;
        }
      }
    }

    // Drifting multi-octave cloud layer (Earth, Venus, Titan, K2-18 b)
    if (uHasClouds > 0.5) {
      vec3 cloudPos = vLocalDir * 5.2 + vec3(uTime * 0.015, 0.0, -uTime * 0.008);
      float c = noise(cloudPos) * 0.6 + noise(cloudPos * 2.3) * 0.4;
      float cloudMask = smoothstep(0.52, 0.78, c);
      vec3 cloudCol = mix(vec3(0.95, 0.97, 1.0), uAtmosphereColor, 0.35);
      albedo = mix(albedo, cloudCol, cloudMask * 0.68);
    }

    // Subtle twilight scatter wrap when atmosphere is present
    float twilight = uHasAtmosphere > 0.5 ? smoothstep(-0.22, 0.15, NdotL) * 0.16 : 0.0;
    float ambient = 0.04;

    // Specular highlight over ocean or icy surfaces
    float spec = 0.0;
    if (uHasOcean > 0.5) {
      float oceanMask = smoothstep(0.12, 0.02, length(vColor - uOceanColor));
      vec3 H = normalize(L + V);
      spec = pow(max(dot(N, H), 0.0), 48.0) * oceanMask * diffuse * 0.55;
    }

    // Night-side city lights on Earth land continents
    vec3 nightLights = vec3(0.0);
    if (uHasCityLights > 0.5 && NdotL < 0.08) {
      float oceanMask = smoothstep(0.12, 0.02, length(vColor - uOceanColor));
      float landMask = (1.0 - oceanMask) * smoothstep(0.75, 0.5, abs(vLocalDir.y));
      float urbanCluster = smoothstep(0.62, 0.85, noise(vLocalDir * 14.0));
      float cityDots = smoothstep(0.76, 0.94, noise(vLocalDir * 85.0));
      float nightFade = smoothstep(0.08, -0.2, NdotL);
      nightLights = vec3(1.0, 0.76, 0.38) * landMask * urbanCluster * cityDots * nightFade * 0.95;
    }

    // Atmospheric Fresnel aerial haze on lit hemisphere
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    vec3 atmoRim = uAtmosphereColor * fresnel * (0.2 + 0.8 * smoothstep(-0.2, 0.5, NdotL)) * uHasAtmosphere;

    vec3 lit = albedo * (diffuse * ringShadow + twilight + ambient) + vec3(spec) * ringShadow + nightLights + atmoRim * 0.75;
    gl_FragColor = vec4(lit, 1.0);
  }
`;

export const ATMOSPHERE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const ATMOSPHERE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  uniform vec3 uCameraPos;
  uniform vec3 uSunDir;
  uniform vec3 uScatterColor;
  uniform vec3 uHazeColor;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uCameraPos - vWorldPos);
    vec3 L = normalize(uSunDir);

    // Back-face limb scattering halo
    float viewDot = clamp(dot(N, -V), 0.0, 1.0);
    float limb = pow(1.0 - viewDot, 2.8) * smoothstep(0.0, 0.35, viewDot);
    float sunWrap = smoothstep(-0.35, 0.45, dot(N, L));

    vec3 col = mix(uHazeColor, uScatterColor, 0.65) * (0.12 + 0.95 * sunWrap);
    float alpha = clamp(limb * (0.25 + 0.85 * sunWrap), 0.0, 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;
