/**
 * Typed GLSL shaders for General Relativistic Kerr/Schwarzschild Black Hole raymarching:
 * - Gravitational light deflection & Einstein ring / photon sphere capture
 * - Volumetric differentially rotating accretion disk with Doppler beaming
 * - Event horizon interior infall distortion mode
 */

export const BLACK_HOLE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const BLACK_HOLE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vWorldPos;

  uniform vec3 uCameraPos;
  uniform vec3 uBlackHolePos;
  uniform float uSchwarzschildR;
  uniform float uSpin;
  uniform float uTime;
  uniform float uDiskInnerR;
  uniform float uDiskOuterR;
  uniform vec3 uDiskColorHot;
  uniform vec3 uDiskColorCool;
  uniform float uHasJet;
  uniform float uInsideHorizon;
  uniform int uMaxSteps;
  uniform samplerCube uStarCubeMap;
  uniform float uHasStarMap;

  // Deterministic starfield hash for gravitationally lensed background sky
  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float noise3(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float n000 = hash31(i);
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));
    return mix(
      mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y),
      mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y),
      f.z
    );
  }

  vec3 sampleLensedBackground(vec3 dir) {
    vec3 d = normalize(dir);
    // Subtle Milky Way dust band + crisp lensed background stars
    float band = exp(-pow(d.y * 3.8 + d.x * 0.6, 2.0));
    vec3 sky = vec3(0.025, 0.032, 0.055) * band;

    if (uHasStarMap > 0.5) {
      sky += textureCube(uStarCubeMap, d).rgb * 1.15;
    }

    vec3 grid = floor(d * 240.0);
    float h = hash31(grid);
    if (h > 0.991) {
      float temp = fract(h * 137.0);
      vec3 starCol = mix(vec3(1.0, 0.72, 0.48), vec3(0.7, 0.86, 1.0), temp);
      sky += starCol * pow((h - 0.991) / 0.009, 2.0) * 1.65;
    }
    return sky;
  }

  void main() {
    vec3 rayDir = normalize(vWorldPos - uCameraPos);
    vec3 relCam = uCameraPos - uBlackHolePos;

    // Normalize coordinates into units of r_s (Schwarzschild radius = 1.0)
    float rs = max(uSchwarzschildR, 1e-4);
    vec3 pos = relCam / rs;
    vec3 vel = rayDir;

    // If camera is inside the rendering sphere, start raymarch from camera; otherwise from entry surface
    float camDist = length(pos);
    float outerBound = uDiskOuterR * 1.35;
    if (camDist > outerBound) {
      float b = dot(pos, vel);
      float c = dot(pos, pos) - outerBound * outerBound;
      float disc = b * b - c;
      if (disc < 0.0) discard;
      float tEntry = -b - sqrt(disc);
      if (tEntry > 0.0) {
        pos += vel * tEntry;
      }
    }

    vec3 accumColor = vec3(0.0);
    float accumAlpha = 0.0;
    bool captured = false;

    float h2 = dot(cross(pos, vel), cross(pos, vel));

    for (int i = 0; i < 96; i++) {
      if (i >= uMaxSteps) break;
      float r = length(pos);

      if (r <= 1.0) {
        captured = true;
        break;
      }
      if (r > outerBound * 1.15 && dot(pos, vel) > 0.0) {
        break;
      }

      // Adaptive geodesic step size (smaller near photon sphere r = 1.5)
      float stepSize = clamp((r - 0.92) * 0.22, 0.035, 0.65);

      // General relativistic light bending acceleration: a = -1.5 * h^2 / r^5 * pos
      float r2 = r * r;
      float r5 = r2 * r2 * r;
      vec3 accel = -1.5 * h2 / max(r5, 0.05) * pos;

      // Frame-dragging swirl for Kerr spin
      vec3 spinAxis = vec3(0.0, 1.0, 0.0);
      vec3 drag = cross(spinAxis, pos) * (uSpin * 0.14 / max(r2 * r, 0.25));

      vec3 nextPos = pos + vel * stepSize + 0.5 * accel * stepSize * stepSize;
      vel = normalize(vel + (accel + drag) * stepSize);

      // Check accretion disk equatorial crossing (y = 0)
      if ((pos.y * nextPos.y <= 0.0) || abs(nextPos.y) < 0.08) {
        float diskR = length(vec2(nextPos.x, nextPos.z));
        if (diskR >= uDiskInnerR && diskR <= uDiskOuterR) {
          float angle = atan(nextPos.z, nextPos.x);
          float keplerOmega = 2.4 / pow(max(diskR, 1.0), 1.35);
          float swirlAngle = angle + uTime * keplerOmega + diskR * 1.7;

          float spiral = noise3(vec3(cos(swirlAngle) * 3.0, sin(swirlAngle) * 3.0, diskR * 1.6));
          float rings = 0.6 + 0.4 * sin(diskR * 7.5 - uTime * 1.8 + spiral * 3.2);
          float radialFade = smoothstep(uDiskInnerR, uDiskInnerR + 0.6, diskR) *
                             (1.0 - smoothstep(uDiskOuterR * 0.55, uDiskOuterR, diskR));

          // Relativistic Doppler beaming: approaching side (tangent dot ray) glows hotter & brighter
          vec3 tangentDir = normalize(vec3(-nextPos.z, 0.0, nextPos.x));
          float beta = clamp(sqrt(0.45 / max(diskR, 1.05)), 0.05, 0.68);
          float doppler = 1.0 / (1.0 - beta * dot(tangentDir, -vel));
          float beaming = pow(clamp(doppler, 0.45, 2.3), 2.1);

          float tempMix = clamp((uDiskOuterR - diskR) / (uDiskOuterR - uDiskInnerR), 0.0, 1.0);
          vec3 diskCol = mix(uDiskColorCool, uDiskColorHot, pow(tempMix, 1.6));
          diskCol *= mix(vec3(1.15, 0.65, 0.45), vec3(0.85, 0.95, 1.25), clamp((doppler - 0.7) * 0.8, 0.0, 1.0));

          float sliceWeight = abs(nextPos.y) < 0.08 ? 0.28 : 0.78;
          float density = clamp(radialFade * rings * (0.65 + 0.55 * spiral) * sliceWeight, 0.0, 0.92);

          accumColor += (1.0 - accumAlpha) * diskCol * density * beaming * 1.65;
          accumAlpha += (1.0 - accumAlpha) * density * 0.85;
        }
      }

      // Optional bipolar relativistic jet (e.g. M87*, Cygnus X-1)
      if (uHasJet > 0.5) {
        float cylR = length(vec2(nextPos.x, nextPos.z));
        float axial = abs(nextPos.y);
        if (axial > 1.3 && cylR < 0.35 + axial * 0.1) {
          float jetCore = exp(-cylR * cylR * (8.0 / max(axial, 1.0))) * exp(-axial * 0.08);
          vec3 jetCol = vec3(0.45, 0.72, 1.0) * jetCore * 0.08 * stepSize;
          accumColor += (1.0 - accumAlpha) * jetCol;
        }
      }

      pos = nextPos;
      if (accumAlpha > 0.98) break;
    }

    vec3 finalColor = accumColor;

    if (!captured) {
      // Photon-ring subtle Einstein glow
      float minClosest = sqrt(h2);
      float photonRing = exp(-pow((minClosest - 2.6) * 2.4, 2.0)) * 0.45;
      vec3 bg = sampleLensedBackground(vel) + vec3(1.0, 0.85, 0.65) * photonRing;
      finalColor += (1.0 - accumAlpha) * bg;
    }

    // Event horizon interior visual mode (blueshifted collapsing sky + gravitational infall streaks)
    if (uInsideHorizon > 0.01) {
      float radialGlow = pow(clamp(1.0 - abs(rayDir.y), 0.0, 1.0), 3.0);
      vec3 interiorTint = mix(vec3(0.05, 0.14, 0.38), vec3(0.55, 0.78, 1.0), radialGlow);
      finalColor = mix(finalColor, finalColor * 0.4 + interiorTint * 0.9, uInsideHorizon);
    }

    // Smooth edge fade into surrounding starfield when looking away from the lensing core
    float edgeFade = smoothstep(outerBound * 1.05, outerBound * 0.65, length(cross(relCam / rs, rayDir)));
    float alpha = clamp(max(accumAlpha, captured ? 1.0 : edgeFade * 0.92), 0.0, 1.0);
    if (uInsideHorizon > 0.5) alpha = 1.0;

    gl_FragColor = vec4(finalColor, alpha);
  }
`;
