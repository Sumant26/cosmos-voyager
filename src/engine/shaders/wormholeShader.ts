/**
 * Typed GLSL shaders for a Morris–Thorne Traversable Wormhole:
 * - Spherical spacetime lens refracting into a distant real destination sky
 * - Smooth throat traversal tunnel effect when crossing r(l) = sqrt(b0^2 + l^2)
 */

export const WORMHOLE_VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

export const WORMHOLE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec3 vWorldPos;

  uniform vec3 uCameraPos;
  uniform vec3 uWormholePos;
  uniform float uThroatRadius;
  uniform float uTime;
  uniform float uTransitProgress;
  uniform vec3 uDestSkyPrimary;
  uniform vec3 uDestSkySecondary;
  uniform samplerCube uStarCubeMap;
  uniform float uHasStarMap;

  float hash31(vec3 p) {
    p = fract(p * vec3(443.897, 441.423, 437.195));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  vec3 sampleDestinationUniverse(vec3 dir) {
    vec3 d = normalize(dir);
    float band = exp(-pow(d.y * 3.0 - d.x * 0.7, 2.0));
    float bulge = exp(-pow(length(d - normalize(vec3(0.4, 0.1, -0.9))) * 2.2, 2.0));

    vec3 sky = mix(vec3(0.02, 0.03, 0.07), uDestSkyPrimary, band * 0.65);
    sky += uDestSkySecondary * bulge * 0.85;

    if (uHasStarMap > 0.5) {
      // Sample real Gaia cubemap rotated into the destination galactic orientation
      vec3 rotatedDir = normalize(vec3(-d.z, d.y * 0.8 + d.x * 0.6, d.x));
      sky += textureCube(uStarCubeMap, rotatedDir).rgb * 0.95;
    }

    vec3 grid = floor(d * 210.0);
    float h = hash31(grid);
    if (h > 0.985) {
      float temp = fract(h * 97.0);
      vec3 starCol = mix(uDestSkySecondary, vec3(0.85, 0.93, 1.0), temp);
      sky += starCol * pow((h - 0.985) / 0.015, 1.8) * 2.5;
    }
    return sky;
  }

  void main() {
    vec3 rayDir = normalize(vWorldPos - uCameraPos);
    vec3 relCam = uCameraPos - uWormholePos;

    float b0 = max(uThroatRadius, 1.0);
    // Impact parameter b of ray relative to spherical wormhole center
    float b = length(cross(relCam, rayDir));
    float normalizedB = b / b0;

    // Exterior gravitational halo outside throat
    if (normalizedB > 1.25 && uTransitProgress < 0.01) {
      discard;
    }

    // Ray deflection increases sharply near throat r = b0
    vec3 radial = normalize(cross(cross(rayDir, relCam), rayDir) + vec3(1e-6));
    float deflection = 0.65 / max(abs(normalizedB - 1.0) + 0.18, 0.18);
    vec3 refractedDir = normalize(rayDir + radial * deflection * 0.35);

    vec3 destColor = sampleDestinationUniverse(refractedDir);

    // Subtle throat Einstein ring where light grazes r = b0
    float throatRing = exp(-pow((normalizedB - 1.0) * 14.0, 2.0));
    vec3 ringGlow = mix(uDestSkyPrimary, vec3(0.75, 0.92, 1.0), 0.6) * throatRing * 1.4;

    // Blend exterior rim vs interior destination universe portal
    float portalMask = 1.0 - smoothstep(0.95, 1.18, normalizedB);

    vec3 color = destColor * portalMask + ringGlow;
    float alpha = clamp(max(portalMask, throatRing * 0.95), 0.0, 1.0);

    // Full-screen throat traversal effect when ship flies through r(l)
    if (uTransitProgress > 0.01) {
      float angle = atan(rayDir.y, rayDir.x);
      float tunnelRipples = 0.5 + 0.5 * sin(angle * 8.0 + uTime * 6.0 - length(rayDir.xy) * 24.0);
      vec3 tunnelCol = mix(uDestSkyPrimary, uDestSkySecondary, tunnelRipples) * 1.15;
      float bell = sin(uTransitProgress * 3.14159265);
      color = mix(destColor, tunnelCol + destColor * 0.6, bell * 0.85);
      alpha = clamp(max(alpha, bell), 0.0, 1.0);
    }

    gl_FragColor = vec4(color, alpha);
  }
`;
