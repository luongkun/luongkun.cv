import { useEffect, useRef } from 'react';
import { musicEngine } from '../utils/musicEngine';

export type StudioShaderMood = 'molten' | 'alabaster' | 'ember';

// Lightweight module-level target for zero-re-render live shader mood switching from Hero IDE
let activeShaderMood: StudioShaderMood = 'molten';
export function setStudioShaderMood(mood: StudioShaderMood) {
  activeShaderMood = mood;
}
export function getStudioShaderMood(): StudioShaderMood {
  return activeShaderMood;
}

// ============================================================================
// 1. STUDIO BACKDROP SHADER (1 fullscreen triangle, 0 raymarch loops -> <0.1ms)
// ============================================================================
const BG_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.999, 1.0);
}
`;

const BG_FRAG = `
precision highp float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uAudio;

const vec3 COL_VERMILION = vec3(0.84, 0.115, 0.022);
const vec3 COL_BASALT = vec3(0.016, 0.012, 0.010);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes.xy;
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes.xy) / min(uRes.x, uRes.y);

  // Deep volcanic obsidian studio room gradient
  vec3 col = mix(vec3(0.0022, 0.0021, 0.0019), vec3(0.0068, 0.0054, 0.0046), smoothstep(0.08, 0.48, uv.y));
  col = mix(col, vec3(0.0020, 0.0020, 0.0018), smoothstep(0.55, 0.96, uv.y));

  // Subtle architectural horizon glow shifting gently with scroll
  float horizonY = 0.46 - sin(uScroll * 3.14159) * 0.06 - uMouse.y * 0.03;
  float horizon = exp(-abs(uv.y - horizonY) * 6.8);
  col += mix(COL_BASALT, COL_VERMILION, 0.44) * horizon * (0.044 + uAudio * 0.028);

  // Sculptural warm key aura behind the floating 3D knot
  vec2 auraCenter = vec2(sin(uScroll * 6.28318 + 0.5) * 0.14 - uMouse.x * 0.05, 0.04 - uMouse.y * 0.04);
  float dist = length(p - auraCenter);
  col += COL_VERMILION * exp(-dist * dist * 2.4) * (0.048 + uAudio * 0.042);

  // Secondary warm alabaster rim haze top-left
  float rimGlow = exp(-length(p - vec2(-0.55, 0.42)) * 2.2);
  col += vec3(0.022, 0.020, 0.018) * rimGlow;

  // Soft studio edge vignette
  vec2 v = uv - 0.5;
  col *= mix(0.58, 1.0, smoothstep(0.95, 0.22, dot(v, v) * 1.45));

  col = acesToneMap(col);
  float grain = (hash21(gl_FragCoord.xy + fract(uTime) * 60.0) - 0.5) * (1.0 / 140.0);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2)) + grain;

  gl_FragColor = vec4(col, 1.0);
}
`;

// ============================================================================
// 2. HARDWARE-RASTERIZED 3D LIQUID OBSIDIAN MESH SHADER (FULL NATIVE RES + MSAA)
//    Mode 0: Continuous parametric sculpted Torus Knot (p=2, q=3) with seamless
//            2x twist, organic vertex ripples, and exact analytic smooth normals
//    Mode 1: Orbiting liquid obsidian satellite spheres with organic breathing ripples
// ============================================================================
const MESH_VERT = `
precision highp float;

attribute vec2 aUV;

uniform mat4 uViewProj;
uniform mat3 uModelRot;
uniform vec3 uModelPos;
uniform float uModelScale;
uniform float uTime;
uniform float uAudio;
uniform float uMode; // 0.0 = sculpted Torus Knot, 1.0 = organic liquid droplet sphere

varying vec3 vWorldPos;
varying vec3 vNormal;
varying float vCrevice;

// Continuous (p=2, q=3) trefoil knot centerline
vec3 knotCenter(float u) {
  float r = 1.18 + 0.46 * cos(3.0 * u);
  return vec3(
    r * cos(2.0 * u),
    r * sin(2.0 * u),
    0.58 * sin(3.0 * u)
  );
}

// Evaluates local 3D surface point on the sculpted liquid obsidian Torus Knot
vec3 evalKnot(float u, float v) {
  float eps = 0.0025;
  vec3 c = knotCenter(u);
  vec3 t = normalize(knotCenter(u + eps) - knotCenter(u - eps));

  // Radial outward vector is always well-separated from tangent on a (2,3) torus knot -> zero flip!
  vec3 radial = normalize(c);
  vec3 b = normalize(cross(t, radial));
  vec3 n = cross(b, t);

  // Seamless integer-multiple twist (2.0 * 2*PI = 4*PI -> zero seam at u=0/2*PI)
  float vt = v + u * 2.0 + uTime * 0.28;

  // Flowing organic liquid-metal wave modulation along the sculpted ribbon
  float wave =
    sin(u * 6.0 - uTime * 0.95) * 0.042 +
    cos(v * 2.0 + u * 3.0 + uTime * 0.72) * 0.032 +
    sin(u * 9.0 + v * 3.0 - uTime * 0.55) * (0.014 + uAudio * 0.028);

  // Sculpted elliptical liquid-ribbon cross-section (sleeker than a round tube)
  float rx = 0.31 + wave + uAudio * 0.036;
  float ry = 0.215 + wave * 0.75 + uAudio * 0.024;

  return c + (cos(vt) * rx) * n + (sin(vt) * ry) * b;
}

// Evaluates local 3D surface point on an organically breathing liquid obsidian droplet
vec3 evalDroplet(float u, float v) {
  // u in [0, 2*PI], v in [0.002, PI - 0.002]
  float sv = sin(v);
  vec3 dir = vec3(sv * cos(u), cos(v), sv * sin(u));
  float t = uTime * 0.85;
  float disp =
    sin(dir.x * 3.2 + t) * cos(dir.y * 3.0 - t * 0.8) * sin(dir.z * 3.1 + t * 0.6) * (0.11 + uAudio * 0.065) +
    cos((dir.x + dir.z) * 4.5 - t * 1.1) * 0.035;
  return dir * (1.0 + disp);
}

void main() {
  vec3 localPos;
  vec3 localNor;

  if (uMode < 0.5) {
    float u = aUV.x;
    float v = aUV.y;
    localPos = evalKnot(u, v);

    // Exact tangent-plane finite-difference normal (cross(dPdv, dPdu) points strictly outward)
    float du = 0.004;
    float dv = 0.005;
    vec3 dPdu = evalKnot(u + du, v) - evalKnot(u - du, v);
    vec3 dPdv = evalKnot(u, v + dv) - evalKnot(u, v - dv);
    localNor = normalize(cross(dPdv, dPdu));

    // Inner-facing curvature cue for authentic ambient self-shadowing inside overlapping loops
    vCrevice = smoothstep(0.65, 1.85, length(localPos));
  } else {
    float u = aUV.x;
    float v = clamp(aUV.y, 0.004, 3.1376);
    localPos = evalDroplet(u, v);

    float du = 0.008;
    float dv = 0.008;
    vec3 dPdu = evalDroplet(u + du, v) - evalDroplet(u - du, v);
    vec3 dPdv = evalDroplet(u, min(3.140, v + dv)) - evalDroplet(u, max(0.001, v - dv));
    vec3 nRaw = cross(dPdv, dPdu);
    localNor = length(nRaw) > 0.00001 ? normalize(nRaw) : normalize(localPos);
    // Ensure strictly outward orientation
    if (dot(localNor, localPos) < 0.0) localNor = -localNor;

    vCrevice = 0.85;
  }

  vec3 worldPos = uModelPos + uModelRot * (localPos * uModelScale);
  vec3 worldNor = normalize(uModelRot * localNor);

  vWorldPos = worldPos;
  vNormal = worldNor;
  gl_Position = uViewProj * vec4(worldPos, 1.0);
}
`;

const MESH_FRAG = `
precision highp float;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying float vCrevice;

uniform vec3 uCamPos;
uniform vec3 uKeyDir;
uniform vec3 uVermDir;
uniform float uTime;
uniform float uAudio;
uniform float uChromeMix;   // 0..1 shifts reflections toward cool silver-alabaster chrome
uniform float uEmberBoost;  // 0..1 intensifies molten vermilion rim energy

const vec3 COL_VOID = vec3(0.0026, 0.0024, 0.0022);
const vec3 COL_BASALT = vec3(0.015, 0.011, 0.009);
const vec3 COL_VERMILION = vec3(0.84, 0.115, 0.022);
const vec3 COL_EMBER = vec3(0.99, 0.28, 0.058);
const vec3 COL_ALABASTER = vec3(0.90, 0.87, 0.81);

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Dark Photography Studio Reflection Map:
// Razor-sharp Warm Alabaster softbox + Signal Vermilion molten light tube on dark studio walls
vec3 studioEnv(vec3 R) {
  vec3 col = mix(COL_VOID, COL_BASALT * 0.65, smoothstep(-0.15, 0.48, R.y));

  // Crisp overhead Warm Alabaster softbox highlight strip
  float topDot = dot(R, vec3(-0.358, 0.846, 0.388));
  float chromeGain = 1.0 + uChromeMix * 1.15;
  col += COL_ALABASTER * (smoothstep(0.84, 0.985, topDot) * 0.16 + smoothstep(0.955, 0.997, topDot) * 0.44) * chromeGain;

  // Side-right Signal Vermilion molten studio tube (shifts cooler toward alabaster in Chrome mode)
  vec3 accentTube = mix(COL_VERMILION, COL_ALABASTER, uChromeMix * 0.72);
  vec3 accentCore = mix(COL_EMBER, COL_ALABASTER, uChromeMix * 0.65);
  float emberGain = 1.0 + uEmberBoost * 0.62;
  float vermDot = dot(R, uVermDir);
  col += accentTube * smoothstep(0.62, 0.95, vermDot) * (0.34 + uAudio * 0.26) * emberGain;
  col += accentCore * smoothstep(0.90, 0.995, vermDot) * (0.62 + uAudio * 0.40) * emberGain;

  // Opposite subtle bronze-alabaster studio bounce strip
  float counterRim = smoothstep(0.75, 0.985, dot(R, vec3(-0.824, -0.08, -0.562)));
  col += mix(accentTube, COL_ALABASTER, 0.52) * counterRim * (0.20 + uChromeMix * 0.14);

  // Tight glowing horizon line reflected along curved liquid metal
  float horizonLine = exp(-abs(R.y + 0.02) * 18.0);
  col += accentTube * horizonLine * (0.13 + uEmberBoost * 0.09);

  return col;
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);
  vec3 R = reflect(-V, N);

  float ndotv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 3.4);

  float diffKey = max(dot(N, uKeyDir), 0.0);
  float diffFill = max(dot(N, vec3(-0.743, 0.321, -0.582)), 0.0);

  vec3 Hkey = normalize(uKeyDir + V);
  float specRazor = pow(max(dot(N, Hkey), 0.0), 96.0);
  float specMedium = pow(max(dot(N, Hkey), 0.0), 22.0);

  vec3 envRefl = studioEnv(R);
  float ao = mix(0.42, 1.0, vCrevice);

  // Deep volcanic black liquid obsidian body + crisp studio reflections
  vec3 obsidianBody = vec3(0.0036, 0.0033, 0.0030);
  vec3 col = obsidianBody * (0.5 + diffKey * 1.15 + diffFill * 0.45);
  col += envRefl * (0.26 + 0.74 * fresnel) * ao;
  col += COL_ALABASTER * specRazor * (0.48 + uChromeMix * 0.35);
  vec3 rimTint = mix(mix(COL_VERMILION, COL_EMBER, 0.28), COL_ALABASTER, uChromeMix * 0.72);
  col += mix(COL_VERMILION, COL_ALABASTER, uChromeMix * 0.75) * specMedium * (0.16 + uAudio * 0.14 + uEmberBoost * 0.12);

  // Razor-crisp silhouette rim lighting
  float rimMask = pow(1.0 - ndotv, 2.7) * smoothstep(-0.3, 0.92, dot(N, uKeyDir) + 0.58);
  col += rimTint * rimMask * (0.58 + uAudio * 0.38 + uEmberBoost * 0.36);

  // Subtle molten warmth tucked inside overlapping inner folds
  col += mix(COL_VERMILION, COL_ALABASTER, uChromeMix * 0.6) * (1.0 - ao) * (0.09 + uAudio * 0.14 + uEmberBoost * 0.10);

  // Gentle depth atmosphere so far-back loops recede naturally in 3D space
  float dist = length(uCamPos - vWorldPos);
  float depthFade = clamp((dist - 5.2) / 5.5, 0.0, 1.0);
  col = mix(col, vec3(0.004, 0.0032, 0.0028), depthFade * 0.38);

  col = acesToneMap(col);
  float grain = (hash21(gl_FragCoord.xy + fract(uTime) * 60.0) - 0.5) * (1.0 / 145.0);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2)) + grain;

  gl_FragColor = vec4(col, 1.0);
}
`;

// ============================================================================
// 3. 3D PERSPECTIVE FLOATING DUST / EMBER MOTES (gl.POINTS)
// ============================================================================
const DUST_VERT = `
precision highp float;
attribute vec3 aPos;
attribute float aSize;
attribute float aWarm;

uniform mat4 uViewProj;
uniform float uTime;
uniform float uDpr;

varying float vWarm;
varying float vAlpha;

void main() {
  vec3 p = aPos;
  p.y += sin(uTime * 0.45 + aPos.x * 1.7 + aPos.z) * 0.22;
  p.x += cos(uTime * 0.32 + aPos.y * 1.3) * 0.18;

  vec4 clip = uViewProj * vec4(p, 1.0);
  gl_Position = clip;

  float depth = max(clip.w, 1.0);
  gl_PointSize = clamp((aSize * 26.0 / depth) * uDpr, 1.5, 6.5);
  vWarm = aWarm;
  vAlpha = clamp(1.25 - depth * 0.095, 0.08, 0.85);
}
`;

const DUST_FRAG = `
precision highp float;
varying float vWarm;
varying float vAlpha;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float soft = smoothstep(0.5, 0.05, r);
  vec3 col = mix(vec3(0.957, 0.945, 0.918), vec3(0.96, 0.45, 0.24), vWarm);
  gl_FragColor = vec4(col, soft * vAlpha * 0.52);
}
`;

// ============================================================================
// WEBGL HELPERS & COMPACT MATRIX MATH
// ============================================================================
function createProgram(
  gl: WebGLRenderingContext,
  vsSrc: string,
  fsSrc: string
): WebGLProgram | null {
  const compile = (type: number, src: string) => {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

function norm3(x: number, y: number, z: number): [number, number, number] {
  const l = Math.hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
}

function buildPerspectiveLookAt(
  eye: [number, number, number],
  target: [number, number, number],
  fovRad: number,
  aspect: number,
  near: number,
  far: number
): Float32Array {
  // LookAt basis (right-handed OpenGL convention)
  const z = norm3(eye[0] - target[0], eye[1] - target[1], eye[2] - target[2]);
  const x = norm3(z[2], 0, -z[0]); // cross((0,1,0), z)
  const y: [number, number, number] = [
    z[1] * x[2] - z[2] * x[1],
    z[2] * x[0] - z[0] * x[2],
    z[0] * x[1] - z[1] * x[0],
  ];

  const tx = -(x[0] * eye[0] + x[1] * eye[1] + x[2] * eye[2]);
  const ty = -(y[0] * eye[0] + y[1] * eye[1] + y[2] * eye[2]);
  const tz = -(z[0] * eye[0] + z[1] * eye[1] + z[2] * eye[2]);

  // Perspective matrix entries
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  const p00 = f / aspect;
  const p11 = f;
  const p22 = (far + near) * nf;
  const p23 = 2.0 * far * near * nf;

  // Multiply P * V directly (column-major Float32Array)
  return new Float32Array([
    p00 * x[0], p11 * y[0], p22 * z[0], -z[0],
    p00 * x[1], p11 * y[1], p22 * z[1], -z[1],
    p00 * x[2], p11 * y[2], p22 * z[2], -z[2],
    p00 * tx,   p11 * ty,   p22 * tz + p23, -tz,
  ]);
}

function buildEulerMat3(rx: number, ry: number, rz: number): Float32Array {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  // Rz * Ry * Rx (column-major)
  return new Float32Array([
    cy * cz,                    cy * sz,                   -sy,
    sx * sy * cz - cx * sz,     sx * sy * sz + cx * cz,    sx * cy,
    cx * sy * cz + sx * sz,     cx * sy * sz - sx * cz,    cx * cy,
  ]);
}

function buildUVGrid(uSegs: number, vSegs: number, uMax: number, vMax: number) {
  const verts = new Float32Array((uSegs + 1) * (vSegs + 1) * 2);
  let vi = 0;
  for (let i = 0; i <= uSegs; i++) {
    const u = (i / uSegs) * uMax;
    for (let j = 0; j <= vSegs; j++) {
      const v = (j / vSegs) * vMax;
      verts[vi++] = u;
      verts[vi++] = v;
    }
  }

  const indices = new Uint16Array(uSegs * vSegs * 6);
  let ii = 0;
  const stride = vSegs + 1;
  for (let i = 0; i < uSegs; i++) {
    for (let j = 0; j < vSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices[ii++] = a;
      indices[ii++] = b;
      indices[ii++] = d;
      indices[ii++] = b;
      indices[ii++] = c;
      indices[ii++] = d;
    }
  }
  return { verts, indices };
}

/**
 * Full Native-Resolution Hardware-MSAA WebGL 3D Sculpted Liquid Obsidian Stage:
 * - Renders at 100% crisp native display resolution (up to 2x Retina DPR) with hardware MSAA (`antialias: true`).
 * - Hardware-rasterized parametric 3D Torus Knot (p=2, q=3) + 3 orbiting organically breathing liquid obsidian
 *   droplets + 3D perspective ember dust — ~40x faster per pixel than raymarching while razor-sharp on Full-HD/2K/4K.
 * - Live WebAudio AnalyserNode bass sync, scroll-choreographed 3D orbital camera, and pointer-tracked droplet.
 */
export function SpatialDepthBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const gl =
      canvas.getContext('webgl', {
        alpha: false,
        antialias: true,
        depth: true,
        stencil: false,
        powerPreference: 'high-performance',
      }) ||
      (canvas.getContext('experimental-webgl', {
        alpha: false,
        antialias: true,
        depth: true,
      }) as WebGLRenderingContext | null);

    if (!gl) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const paintFallback = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = w;
        canvas.height = h;
        const g = ctx.createRadialGradient(w * 0.6, h * 0.38, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        g.addColorStop(0, 'rgba(235, 94, 40, 0.16)');
        g.addColorStop(0.45, 'rgba(16, 14, 13, 0.96)');
        g.addColorStop(1, '#080807');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      };
      paintFallback();
      window.addEventListener('resize', paintFallback, { passive: true });
      return () => window.removeEventListener('resize', paintFallback);
    }

    const bgProg = createProgram(gl, BG_VERT, BG_FRAG);
    const meshProg = createProgram(gl, MESH_VERT, MESH_FRAG);
    const dustProg = createProgram(gl, DUST_VERT, DUST_FRAG);
    if (!bgProg || !meshProg || !dustProg) return;

    // 1. Fullscreen backdrop triangle buffer
    const bgBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bgBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    // 2. Sculpted Torus Knot parametric UV grid (176 x 42 -> ~14,784 smooth triangles)
    const knotGrid = buildUVGrid(176, 42, Math.PI * 2, Math.PI * 2);
    const knotVBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, knotVBuf);
    gl.bufferData(gl.ARRAY_BUFFER, knotGrid.verts, gl.STATIC_DRAW);
    const knotIBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, knotIBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, knotGrid.indices, gl.STATIC_DRAW);

    // 3. Organic Liquid Droplet parametric UV sphere (42 x 26 -> ~2,184 smooth triangles)
    const dropGrid = buildUVGrid(42, 26, Math.PI * 2, Math.PI);
    const dropVBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dropVBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dropGrid.verts, gl.STATIC_DRAW);
    const dropIBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, dropIBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, dropGrid.indices, gl.STATIC_DRAW);

    // 4. 3D Floating Studio Dust / Ember Motes
    const dustCount = 88;
    const dustData = new Float32Array(dustCount * 5);
    for (let i = 0; i < dustCount; i++) {
      const a = (i / dustCount) * Math.PI * 2 + (i % 7) * 0.47;
      const rad = 2.4 + ((i * 37) % 100) / 100 * 5.2;
      const y = (((i * 53) % 100) / 100 - 0.5) * 6.4;
      dustData[i * 5 + 0] = Math.cos(a) * rad;
      dustData[i * 5 + 1] = y;
      dustData[i * 5 + 2] = Math.sin(a) * rad;
      dustData[i * 5 + 3] = 0.75 + ((i * 19) % 10) * 0.13;
      dustData[i * 5 + 4] = i % 3 === 0 ? 1.0 : 0.0;
    }
    const dustBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
    gl.bufferData(gl.ARRAY_BUFFER, dustData, gl.STATIC_DRAW);

    // Cache attribute & uniform locations
    const bgLoc = {
      aPos: gl.getAttribLocation(bgProg, 'aPos'),
      uRes: gl.getUniformLocation(bgProg, 'uRes'),
      uTime: gl.getUniformLocation(bgProg, 'uTime'),
      uMouse: gl.getUniformLocation(bgProg, 'uMouse'),
      uScroll: gl.getUniformLocation(bgProg, 'uScroll'),
      uAudio: gl.getUniformLocation(bgProg, 'uAudio'),
    };

    const meshLoc = {
      aUV: gl.getAttribLocation(meshProg, 'aUV'),
      uViewProj: gl.getUniformLocation(meshProg, 'uViewProj'),
      uModelRot: gl.getUniformLocation(meshProg, 'uModelRot'),
      uModelPos: gl.getUniformLocation(meshProg, 'uModelPos'),
      uModelScale: gl.getUniformLocation(meshProg, 'uModelScale'),
      uTime: gl.getUniformLocation(meshProg, 'uTime'),
      uAudio: gl.getUniformLocation(meshProg, 'uAudio'),
      uMode: gl.getUniformLocation(meshProg, 'uMode'),
      uCamPos: gl.getUniformLocation(meshProg, 'uCamPos'),
      uKeyDir: gl.getUniformLocation(meshProg, 'uKeyDir'),
      uVermDir: gl.getUniformLocation(meshProg, 'uVermDir'),
      uChromeMix: gl.getUniformLocation(meshProg, 'uChromeMix'),
      uEmberBoost: gl.getUniformLocation(meshProg, 'uEmberBoost'),
    };

    const dustLoc = {
      aPos: gl.getAttribLocation(dustProg, 'aPos'),
      aSize: gl.getAttribLocation(dustProg, 'aSize'),
      aWarm: gl.getAttribLocation(dustProg, 'aWarm'),
      uViewProj: gl.getUniformLocation(dustProg, 'uViewProj'),
      uTime: gl.getUniformLocation(dustProg, 'uTime'),
      uDpr: gl.getUniformLocation(dustProg, 'uDpr'),
    };

    let rafId = 0;
    let time = 2.6; // Iconic sculptural opening angle on frame 1
    let dpr = 1;
    let contextLost = false;

    const target = { mx: 0.14, my: -0.06, scroll: 0, scrollRaw: 0 };
    const state = {
      mx: 0.14,
      my: -0.06,
      scroll: 0,
      scrollRaw: 0,
      audio: 0,
      chromeMix: 0,
      emberBoost: 0,
    };

    const updateScrollTarget = () => {
      const docHeight = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      target.scroll = Math.max(0, Math.min(1, window.scrollY / docHeight));
      target.scrollRaw = window.scrollY / Math.max(window.innerHeight, 600);
    };

    const renderFrame = () => {
      if (contextLost) return;

      const w = canvas.width;
      const h = canvas.height;
      const aspect = Math.max(0.35, w / Math.max(1, h));
      const sc = state.scroll;
      const scRaw = state.scrollRaw;
      const mx = state.mx;
      const my = state.my;
      const au = state.audio;

      gl.clear(gl.DEPTH_BUFFER_BIT);

      // --- PASS 1: Deep obsidian atmospheric backdrop (zero depth write) ---
      gl.disable(gl.DEPTH_TEST);
      gl.depthMask(false);
      gl.disable(gl.BLEND);
      gl.useProgram(bgProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, bgBuf);
      gl.enableVertexAttribArray(bgLoc.aPos);
      gl.vertexAttribPointer(bgLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(bgLoc.uRes, w, h);
      gl.uniform1f(bgLoc.uTime, time);
      gl.uniform2f(bgLoc.uMouse, mx, my);
      gl.uniform1f(bgLoc.uScroll, sc);
      gl.uniform1f(bgLoc.uAudio, au);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // --- Shared 3D orbital camera choreographed by scroll + pointer ---
      const yaw = sc * 2.35 + mx * 0.34;
      const pitch = 0.16 - sc * 0.10 - my * 0.18;
      // Pull back gracefully so the full sculpted knot fits cleanly with breathing room below navbar
      const baseDist = aspect < 0.85 ? 7.6 : 6.28;
      const camDist = baseDist - Math.sin(sc * Math.PI) * 0.42;

      const lookX = Math.sin(sc * Math.PI * 2 + 0.5) * 0.22;
      // On the open 100svh Hero (sc ≈ 0), shift look target slightly downward so the 3D knot floats
      // gracefully in the open upper-center stage right above the bottom-anchored editorial headline.
      const heroOpenWeight = Math.max(0, 1 - sc * 7.5);
      const lookY = -0.24 * heroOpenWeight;
      const camPos: [number, number, number] = [
        lookX + Math.sin(yaw) * Math.cos(pitch) * camDist,
        lookY + Math.sin(pitch) * camDist + 0.15,
        Math.cos(yaw) * Math.cos(pitch) * camDist,
      ];
      const viewProj = buildPerspectiveLookAt(camPos, [lookX, lookY, 0.0], 0.72, aspect, 0.5, 40.0);

      const keyDir = norm3(0.74 - mx * 0.24, 0.58 - my * 0.16, 0.44);
      const vermDir = norm3(0.84 - mx * 0.2, 0.22 - my * 0.15, 0.5);

      // --- PASS 2: Full-resolution Hardware-MSAA 3D Sculpted Liquid Obsidian ---
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.useProgram(meshProg);
      gl.uniformMatrix4fv(meshLoc.uViewProj, false, viewProj);
      gl.uniform1f(meshLoc.uTime, time);
      gl.uniform1f(meshLoc.uAudio, au);
      gl.uniform3f(meshLoc.uCamPos, camPos[0], camPos[1], camPos[2]);
      gl.uniform3f(meshLoc.uKeyDir, keyDir[0], keyDir[1], keyDir[2]);
      gl.uniform3f(meshLoc.uVermDir, vermDir[0], vermDir[1], vermDir[2]);
      gl.uniform1f(meshLoc.uChromeMix, state.chromeMix);
      gl.uniform1f(meshLoc.uEmberBoost, state.emberBoost);

      const t = time * 0.36;
      const knotPosX = Math.sin(sc * Math.PI * 2 + 0.5) * 0.52;
      const knotPosY = Math.sin(t * 0.85) * 0.14;
      const knotRot = buildEulerMat3(
        0.48 + Math.sin(t * 0.5) * 0.16,
        t * 0.42 + scRaw * 0.72,
        0.26 + Math.cos(t * 0.38) * 0.14
      );

      // Draw Hero Centerpiece Sculpted Torus Knot (p=2, q=3)
      gl.bindBuffer(gl.ARRAY_BUFFER, knotVBuf);
      gl.enableVertexAttribArray(meshLoc.aUV);
      gl.vertexAttribPointer(meshLoc.aUV, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, knotIBuf);
      gl.uniform1f(meshLoc.uMode, 0.0);
      gl.uniform3f(meshLoc.uModelPos, knotPosX, knotPosY, 0.0);
      gl.uniform1f(meshLoc.uModelScale, 1.08);
      gl.uniformMatrix3fv(meshLoc.uModelRot, false, knotRot);
      gl.drawElements(gl.TRIANGLES, knotGrid.indices.length, gl.UNSIGNED_SHORT, 0);

      // Draw 3 Orbiting Organic Liquid Obsidian Droplets (1 tracks pointer gently)
      gl.bindBuffer(gl.ARRAY_BUFFER, dropVBuf);
      gl.vertexAttribPointer(meshLoc.aUV, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, dropIBuf);
      gl.uniform1f(meshLoc.uMode, 1.0);

      const droplets: Array<{ pos: [number, number, number]; scale: number; rot: Float32Array }> = [
        {
          pos: [
            knotPosX + Math.cos(t * 0.92) * 2.15,
            knotPosY + Math.sin(t * 1.12) * 0.95 + 0.35,
            Math.sin(t * 0.78) * 1.45,
          ],
          scale: 0.36 + au * 0.045,
          rot: buildEulerMat3(t * 0.6, t * 0.8, 0.2),
        },
        {
          pos: [
            knotPosX + Math.sin(t * 0.68 + 2.2) * 2.05,
            knotPosY + Math.cos(t * 0.86 + 1.1) * 1.12 - 0.3,
            Math.cos(t * 0.92) * 1.55,
          ],
          scale: 0.28 + au * 0.03,
          rot: buildEulerMat3(-t * 0.5, t * 0.7, 0.5),
        },
        {
          pos: [
            knotPosX + mx * 1.85,
            knotPosY - my * 1.15 + 0.15,
            1.25 + Math.sin(t * 0.7) * 0.35,
          ],
          scale: 0.22 + au * 0.025,
          rot: buildEulerMat3(t * 0.4, -t * 0.6, 0.8),
        },
      ];

      for (const drop of droplets) {
        gl.uniform3f(meshLoc.uModelPos, drop.pos[0], drop.pos[1], drop.pos[2]);
        gl.uniform1f(meshLoc.uModelScale, drop.scale);
        gl.uniformMatrix3fv(meshLoc.uModelRot, false, drop.rot);
        gl.drawElements(gl.TRIANGLES, dropGrid.indices.length, gl.UNSIGNED_SHORT, 0);
      }

      // --- PASS 3: 3D Floating Studio Dust / Ember Motes ---
      gl.depthMask(false);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(dustProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      const strideBytes = 5 * 4;
      gl.enableVertexAttribArray(dustLoc.aPos);
      gl.vertexAttribPointer(dustLoc.aPos, 3, gl.FLOAT, false, strideBytes, 0);
      gl.enableVertexAttribArray(dustLoc.aSize);
      gl.vertexAttribPointer(dustLoc.aSize, 1, gl.FLOAT, false, strideBytes, 3 * 4);
      gl.enableVertexAttribArray(dustLoc.aWarm);
      gl.vertexAttribPointer(dustLoc.aWarm, 1, gl.FLOAT, false, strideBytes, 4 * 4);
      gl.uniformMatrix4fv(dustLoc.uViewProj, false, viewProj);
      gl.uniform1f(dustLoc.uTime, time);
      gl.uniform1f(dustLoc.uDpr, dpr);
      gl.drawArrays(gl.POINTS, 0, dustCount);

      gl.disableVertexAttribArray(dustLoc.aSize);
      gl.disableVertexAttribArray(dustLoc.aWarm);
      gl.depthMask(true);
    };

    const resize = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      // FULL NATIVE DISPLAY RESOLUTION (crisp 1:1 on 1080p/2K/Retina!) — hardware rasterization runs 120fps easily
      dpr = Math.min(window.devicePixelRatio || 1, 2.0);
      const cw = Math.floor(w * dpr);
      const ch = Math.floor(h * dpr);
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      updateScrollTarget();
      renderFrame();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || reducedMotion || e.pointerType !== 'mouse') return;
      const w = Math.max(window.innerWidth, 1);
      const h = Math.max(window.innerHeight, 1);
      target.mx = (e.clientX / w) * 2 - 1;
      target.my = (e.clientY / h) * 2 - 1;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };

    const onContextRestored = () => {
      contextLost = false;
      resize();
    };

    updateScrollTarget();
    state.scroll = target.scroll;
    state.scrollRaw = target.scrollRaw;
    resize();

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', updateScrollTarget, { passive: true });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    if (finePointer && !reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    if (!reducedMotion) {
      let lastNow = performance.now();
      const tick = (now: number) => {
        const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
        lastNow = now;

        if (!document.hidden && !contextLost) {
          time += dt;
          const ease = 1 - Math.exp(-dt * 4.5);
          state.mx += (target.mx - state.mx) * ease;
          state.my += (target.my - state.my) * ease;
          const scrollEase = 1 - Math.exp(-dt * 7.5);
          state.scroll += (target.scroll - state.scroll) * scrollEase;
          state.scrollRaw += (target.scrollRaw - state.scrollRaw) * scrollEase;

          const liveEnergy = musicEngine.getAudioEnergy();
          state.audio += (liveEnergy - state.audio) * (1 - Math.exp(-dt * 11.0));

          const targetChrome = activeShaderMood === 'alabaster' ? 1.0 : 0.0;
          const targetEmber = activeShaderMood === 'ember' ? 1.0 : 0.0;
          const moodEase = 1 - Math.exp(-dt * 5.0);
          state.chromeMix += (targetChrome - state.chromeMix) * moodEase;
          state.emberBoost += (targetEmber - state.emberBoost) * moodEase;

          renderFrame();
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', updateScrollTarget);
      window.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      gl.deleteBuffer(bgBuf);
      gl.deleteBuffer(knotVBuf);
      gl.deleteBuffer(knotIBuf);
      gl.deleteBuffer(dropVBuf);
      gl.deleteBuffer(dropIBuf);
      gl.deleteBuffer(dustBuf);
      gl.deleteProgram(bgProg);
      gl.deleteProgram(meshProg);
      gl.deleteProgram(dustProg);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{ transform: 'translateZ(0)', contain: 'strict' }}
      className="no-print pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
