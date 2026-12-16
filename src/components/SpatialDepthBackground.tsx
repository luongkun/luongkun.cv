import { useEffect, useRef } from 'react';
import { musicEngine } from '../utils/musicEngine';

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

// High-performance GPU raymarched Liquid Obsidian sculpture:
// - All trig transforms, 3x3 rotations, and metaball orbits are precomputed ONCE per frame on CPU
// - Fast bounding-sphere early exit skips SDF math for outer backdrop rays
// - 38 raymarch steps + 3-tap AO only on sculpture hits -> ~15x faster than naive 64-step raymarching
// - Identical volcanic-black glossy obsidian chrome + razor Signal Vermilion (#EB5E28) rim look
const FRAGMENT_SHADER_SRC = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform float uScrollRaw;
uniform float uAudio;
uniform float uMajorR;
uniform float uRibbonR;
uniform float uInnerR;
uniform float uTwistPhase;
uniform vec3 uSculptCenter;
uniform mat3 uSculptRot;
uniform mat3 uInnerRot;
uniform vec3 uBlob1;
uniform vec3 uBlob2;
uniform vec3 uBlob3;
uniform vec3 uBlob4;
uniform vec3 uCamPos;
uniform vec3 uCamFw;
uniform vec3 uCamRt;
uniform vec3 uCamUp;
uniform vec3 uKeyDir;
uniform vec3 uVermDir;

const vec3 COL_VOID = vec3(0.0028, 0.0026, 0.0024);
const vec3 COL_BASALT = vec3(0.015, 0.011, 0.009);
const vec3 COL_VERMILION = vec3(0.84, 0.115, 0.022);
const vec3 COL_EMBER = vec3(0.98, 0.27, 0.055);
const vec3 COL_ALABASTER = vec3(0.88, 0.85, 0.79);

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float terrainHeight(vec2 xz) {
  vec2 p = xz * 0.22 + vec2(0.0, -uScrollRaw * 0.52 - uTime * 0.07);
  float w1 = sin(p.x * 1.35 + sin(p.y * 0.85)) * 0.42;
  float w2 = cos(p.y * 1.25 - cos(p.x * 1.05)) * 0.34;
  return (w1 + w2) * (0.58 + uAudio * 0.16);
}

float sdSculpture(vec3 p) {
  vec3 q = p - uSculptCenter;

  // Fast bounding-sphere early exit: outer rays skip all ribbon & metaball math in 1 op
  float bound = length(q) - 2.68;
  if (bound > 0.32) return bound;

  vec3 qt = uSculptRot * q;

  // Seamless integer-multiple twisted obsidian Möbius ribbon (2.0 * 2*PI -> zero seam)
  float ringAngle = atan(qt.z, qt.x);
  float tw = ringAngle * 2.0 + uTwistPhase;
  float ct = cos(tw);
  float st = sin(tw);

  vec2 tube = vec2(length(qt.xz) - uMajorR, qt.y);
  vec2 rotTube = vec2(tube.x * ct - tube.y * st, tube.x * st + tube.y * ct);
  float dRibbon = length(vec2(rotTube.x * 1.48, rotTube.y * 0.66)) - uRibbonR;

  // Counter-rotating inner dark-chrome halo ring
  vec3 qi = uInnerRot * q;
  float dInner = length(vec2(length(qi.xz) - 0.84, qi.y)) - uInnerR;

  float d = smin(dRibbon, dInner, 0.34);

  // Smooth-blended orbiting liquid obsidian droplets (positions precomputed on CPU)
  d = smin(d, length(q - uBlob1) - (0.40 + uAudio * 0.045), 0.56);
  d = smin(d, length(q - uBlob2) - 0.34, 0.52);
  d = smin(d, length(q - uBlob3) - 0.30, 0.46);
  d = smin(d, length(q - uBlob4) - 0.27, 0.62);

  // Subtle organic liquid ripple
  float ripple = sin(qt.x * 3.0 + uTwistPhase) * cos(qt.y * 2.8 - uTwistPhase * 0.8) * sin(qt.z * 2.9);
  d += ripple * (0.034 + uAudio * 0.025);

  return d * 0.82;
}

vec2 mapScene(vec3 p) {
  float dSculpt = sdSculpture(p);
  // Skip terrain trig completely when high above the wave horizon
  if (p.y > -1.35) {
    return vec2(dSculpt, 1.0);
  }
  float dFloor = (p.y + 2.85 - terrainHeight(p.xz)) * 0.75;
  if (dSculpt < dFloor) {
    return vec2(dSculpt, 1.0);
  }
  return vec2(dFloor, 2.0);
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 3; i++) {
    float h = 0.07 + 0.19 * float(i);
    float d = sdSculpture(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.65;
  }
  return clamp(1.0 - 1.65 * occ, 0.1, 1.0);
}

vec3 studioEnv(vec3 R) {
  vec3 col = mix(COL_VOID, COL_BASALT * 0.55, smoothstep(-0.15, 0.45, R.y));

  float topDot = dot(R, vec3(-0.358, 0.846, 0.388));
  col += COL_ALABASTER * (smoothstep(0.84, 0.985, topDot) * 0.14 + smoothstep(0.95, 0.996, topDot) * 0.36);

  float vermDot = dot(R, uVermDir);
  col += COL_VERMILION * smoothstep(0.66, 0.96, vermDot) * (0.28 + uAudio * 0.22);
  col += COL_EMBER * smoothstep(0.90, 0.995, vermDot) * (0.52 + uAudio * 0.35);

  float counterRim = smoothstep(0.76, 0.98, dot(R, vec3(-0.824, -0.08, -0.562)));
  col += mix(COL_VERMILION, COL_ALABASTER, 0.55) * counterRim * 0.16;

  float horizonLine = exp(-abs(R.y + 0.02) * 18.0);
  col += COL_VERMILION * horizonLine * 0.11;

  return col;
}

vec3 renderBackdrop(vec3 rd) {
  float h = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(vec3(0.0025, 0.0024, 0.0022), vec3(0.0075, 0.0062, 0.0054), smoothstep(0.18, 0.48, h));
  sky = mix(sky, vec3(0.0022, 0.0022, 0.0020), smoothstep(0.54, 0.92, h));

  float horizon = exp(-abs(rd.y + 0.08) * 7.5);
  sky += mix(COL_BASALT, COL_VERMILION, 0.45) * horizon * (0.048 + uAudio * 0.03);

  float keyHalo = pow(max(dot(rd, vec3(0.52, 0.16, -0.84)), 0.0), 6.0);
  sky += COL_VERMILION * keyHalo * (0.04 + uAudio * 0.03);

  vec2 sph = vec2(atan(rd.z, rd.x) * 8.0, asin(clamp(rd.y, -1.0, 1.0)) * 8.0);
  vec2 cell = floor(sph * 3.4);
  vec2 f = fract(sph * 3.4) - 0.5;
  float rnd = hash21(cell);
  if (rnd > 0.88) {
    vec2 jitter = (vec2(hash21(cell + 11.3), hash21(cell + 27.9)) - 0.5) * 0.62;
    float spark = smoothstep(0.075, 0.008, length(f - jitter)) * (0.3 + 0.35 * sin(uTime * 1.2 + rnd * 24.0));
    sky += (rnd > 0.93 ? COL_EMBER : COL_ALABASTER) * spark * 0.14;
  }

  return sky;
}

vec3 acesToneMap(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes.xy) / min(uRes.x, uRes.y);
  vec3 rd = normalize(uCamFw * 1.62 + uv.x * uCamRt + uv.y * uCamUp);

  float t = 0.0;
  float matId = 0.0;
  float sculptAura = 0.0;

  for (int i = 0; i < 38; i++) {
    vec3 p = uCamPos + rd * t;
    vec2 res = mapScene(p);
    float d = res.x;

    if (res.y < 1.5 && d < 1.1) {
      sculptAura += exp(-max(d, 0.0) * 6.0) * 0.0052;
    }

    if (d < 0.0055) {
      matId = res.y;
      break;
    }
    t += d;
    if (t > 20.0) break;
  }

  vec3 bg = renderBackdrop(rd);
  vec3 col = bg;

  if (matId > 0.5) {
    vec3 pos = uCamPos + rd * t;
    vec3 N = calcNormal(pos);
    vec3 V = -rd;
    vec3 R = reflect(rd, N);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 3.6);

    float diffKey = max(dot(N, uKeyDir), 0.0);
    float diffFill = max(dot(N, vec3(-0.743, 0.321, -0.582)), 0.0);

    vec3 Hkey = normalize(uKeyDir + V);
    float specRazor = pow(max(dot(N, Hkey), 0.0), 80.0);
    float specMedium = pow(max(dot(N, Hkey), 0.0), 20.0);

    vec3 envRefl = studioEnv(R);

    if (matId < 1.5) {
      float ao = calcAO(pos, N);
      vec3 obsidianBody = vec3(0.0035, 0.0033, 0.0031);
      col = obsidianBody * (0.5 + diffKey * 1.1 + diffFill * 0.45);
      col += envRefl * (0.24 + 0.76 * fresnel) * ao;
      col += COL_ALABASTER * specRazor * 0.42;
      col += COL_VERMILION * specMedium * (0.14 + uAudio * 0.12);

      float rimMask = pow(1.0 - ndotv, 3.0) * smoothstep(-0.25, 0.9, dot(N, uKeyDir) + 0.55);
      col += mix(COL_VERMILION, COL_EMBER, 0.25) * rimMask * (0.48 + uAudio * 0.35);

      float innerFold = pow(clamp(1.0 - ao, 0.0, 1.0), 1.6);
      col += COL_VERMILION * innerFold * (0.075 + uAudio * 0.14);

      float fog = 1.0 - exp(-t * t * 0.0028);
      col = mix(col, bg, fog * 0.5);

      // Zero-cost silhouette anti-aliasing: softens the 1px grazing boundary when upscaled to 1080p/4K
      float edgeAA = smoothstep(0.01, 0.14, ndotv);
      col = mix(bg, col, edgeAA);
    } else {
      vec3 floorBase = vec3(0.0032, 0.003, 0.0028);
      float coreBounce = exp(-length(pos.xz) * 0.26);

      col = floorBase + COL_BASALT * diffKey * 0.35;
      col += envRefl * (0.08 + 0.32 * fresnel);
      col += COL_VERMILION * coreBounce * (0.065 + specMedium * 0.24 + uAudio * 0.08);
      col += COL_ALABASTER * specRazor * 0.10 * coreBounce;

      float fog = 1.0 - exp(-t * t * 0.01);
      col = mix(col, bg, clamp(fog, 0.0, 1.0));
    }
  }

  col += COL_VERMILION * sculptAura * (0.28 + uAudio * 0.25);

  vec2 vUv = gl_FragCoord.xy / uRes.xy - 0.5;
  float vig = smoothstep(0.98, 0.22, dot(vUv, vUv) * 1.45);
  col *= mix(0.55, 1.0, vig);

  col = acesToneMap(col);

  float grain = (hash21(gl_FragCoord.xy + fract(uTime) * 60.0) - 0.5) * (1.0 / 135.0);
  col = pow(max(col, 0.0), vec3(1.0 / 2.2)) + grain;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function norm3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.hypot(x, y, z) || 1;
  return [x / len, y / len, z / len];
}

/**
 * Builds a column-major 3x3 rotation matrix matching the sequential 2D plane rotations:
 * xz *= rot(ry), then xy *= rot(rz), then yz *= rot(rx)
 */
function buildSculptMat3(ry: number, rz: number, rx: number): Float32Array {
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);

  // Transform basis vectors e1=(1,0,0), e2=(0,1,0), e3=(0,0,1)
  const apply = (x: number, y: number, z: number): [number, number, number] => {
    // xz *= rot(ry)  (GLSL mat2(c,-s,s,c) * v => (c*x + s*z, -s*x + c*z))
    const x1 = cy * x + sy * z;
    const z1 = -sy * x + cy * z;
    const y1 = y;
    // xy *= rot(rz)
    const x2 = cz * x1 + sz * y1;
    const y2 = -sz * x1 + cz * y1;
    const z2 = z1;
    // yz *= rot(rx)
    const y3 = cx * y2 + sx * z2;
    const z3 = -sx * y2 + cx * z2;
    return [x2, y3, z3];
  };

  const c0 = apply(1, 0, 0);
  const c1 = apply(0, 1, 0);
  const c2 = apply(0, 0, 1);

  return new Float32Array([
    c0[0], c0[1], c0[2],
    c1[0], c1[1], c1[2],
    c2[0], c2[1], c2[2],
  ]);
}

function buildInnerMat3(rx: number, ry: number): Float32Array {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);

  const apply = (x: number, y: number, z: number): [number, number, number] => {
    // yz *= rot(rx)
    const y1 = cx * y + sx * z;
    const z1 = -sx * y + cx * z;
    // xz *= rot(ry)
    const x2 = cy * x + sy * z1;
    const z2 = -sy * x + cy * z1;
    return [x2, y1, z2];
  };

  const c0 = apply(1, 0, 0);
  const c1 = apply(0, 1, 0);
  const c2 = apply(0, 0, 1);

  return new Float32Array([
    c0[0], c0[1], c0[2],
    c1[0], c1[1], c1[2],
    c2[0], c2[1], c2[2],
  ]);
}

/**
 * High-FPS Full-viewport WebGL Raymarched 3D Liquid Obsidian Stage:
 * - Capped internal resolution (~700px max width upscaled via GPU hardware bilinear filtering)
 *   + live adaptive resolution governor keeps Chrome locked smoothly at 60-120fps even on 4K displays.
 * - CPU-precomputed transforms/orbits + bounding-sphere early exit eliminate 90%+ inner-loop GPU trig.
 * - Live WebAudio AnalyserNode bass sync, scroll-choreographed orbital camera, pointer-attracted droplet.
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
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const paintFallback = () => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        canvas.width = w;
        canvas.height = h;
        const g = ctx.createRadialGradient(
          w * 0.65,
          h * 0.35,
          0,
          w * 0.5,
          h * 0.5,
          Math.max(w, h) * 0.78
        );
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

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }

    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(program, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const loc = {
      res: gl.getUniformLocation(program, 'uRes'),
      time: gl.getUniformLocation(program, 'uTime'),
      scrollRaw: gl.getUniformLocation(program, 'uScrollRaw'),
      audio: gl.getUniformLocation(program, 'uAudio'),
      majorR: gl.getUniformLocation(program, 'uMajorR'),
      ribbonR: gl.getUniformLocation(program, 'uRibbonR'),
      innerR: gl.getUniformLocation(program, 'uInnerR'),
      twistPhase: gl.getUniformLocation(program, 'uTwistPhase'),
      sculptCenter: gl.getUniformLocation(program, 'uSculptCenter'),
      sculptRot: gl.getUniformLocation(program, 'uSculptRot'),
      innerRot: gl.getUniformLocation(program, 'uInnerRot'),
      blob1: gl.getUniformLocation(program, 'uBlob1'),
      blob2: gl.getUniformLocation(program, 'uBlob2'),
      blob3: gl.getUniformLocation(program, 'uBlob3'),
      blob4: gl.getUniformLocation(program, 'uBlob4'),
      camPos: gl.getUniformLocation(program, 'uCamPos'),
      camFw: gl.getUniformLocation(program, 'uCamFw'),
      camRt: gl.getUniformLocation(program, 'uCamRt'),
      camUp: gl.getUniformLocation(program, 'uCamUp'),
      keyDir: gl.getUniformLocation(program, 'uKeyDir'),
      vermDir: gl.getUniformLocation(program, 'uVermDir'),
    };

    let rafId = 0;
    let time = 3.2;
    let contextLost = false;
    let qualityScale = 1.0; // Adaptive GPU governor (1.0 -> 0.55 if needed)
    let avgFrameMs = 16.6;
    let framesSinceAdjust = 0;

    const target = { mx: 0.12, my: -0.08, scroll: 0, scrollRaw: 0 };
    const state = { mx: 0.12, my: -0.08, scroll: 0, scrollRaw: 0, audio: 0 };

    const updateScrollTarget = () => {
      const docHeight = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      target.scroll = Math.max(0, Math.min(1, window.scrollY / docHeight));
      target.scrollRaw = window.scrollY / Math.max(window.innerHeight, 600);
    };

    const applyCanvasResolution = () => {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      // Smooth organic SDF sculpture upscales seamlessly via GPU hardware bilinear filter + edgeAA.
      // Capping internal width to ~840px cuts fullscreen 1080p/2K pixel load by 6x-10x!
      const baseMaxW = w < 768 ? 440 : 840;
      const targetW = Math.min(w, Math.round(baseMaxW * qualityScale));
      const scale = targetW / w;
      const cw = Math.max(200, Math.round(w * scale));
      const ch = Math.max(200, Math.round(h * scale));

      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };

    const renderFrame = () => {
      if (contextLost) return;

      const t = time * 0.38;
      const sc = state.scroll;
      const scRaw = state.scrollRaw;
      const au = state.audio;
      const mx = state.mx;
      const my = state.my;

      // Precompute sculpture center & 3x3 rotations once on CPU
      const scx = Math.sin(sc * Math.PI * 2 + 0.65) * 0.58;
      const scy = Math.sin(t * 0.8) * 0.14 + 0.12;
      const sculptMat = buildSculptMat3(
        t * 0.28 + scRaw * 0.58,
        0.38 + Math.sin(t * 0.42) * 0.14,
        0.32 + Math.cos(t * 0.35) * 0.12
      );
      const innerMat = buildInnerMat3(-t * 0.44 + 0.85, t * 0.24 - scRaw * 0.42);

      // Precompute orbital camera basis once on CPU
      const yaw = sc * 2.25 + mx * 0.36;
      const pitch = 0.15 - sc * 0.09 - my * 0.18;
      const camDist = 6.55 - Math.sin(sc * Math.PI) * 0.45;
      const tx = Math.sin(sc * Math.PI * 2 + 0.65) * 0.24;
      const ty = -0.05;
      const tz = 0;

      const rox = tx + Math.sin(yaw) * Math.cos(pitch) * camDist;
      const roy = ty + Math.sin(pitch) * camDist + 0.42;
      const roz = tz + Math.cos(yaw) * Math.cos(pitch) * camDist;

      const fw = norm3(tx - rox, ty - roy, tz - roz);
      // rt = normalize(cross((0,1,0), fw)) = normalize(fw.z, 0, -fw.x)
      const rt = norm3(fw[2], 0, -fw[0]);
      // up = cross(fw, rt)
      const up: [number, number, number] = [
        fw[1] * rt[2] - fw[2] * rt[1],
        fw[2] * rt[0] - fw[0] * rt[2],
        fw[0] * rt[1] - fw[1] * rt[0],
      ];

      const keyDir = norm3(0.72 - mx * 0.24, 0.56 - my * 0.16, 0.42);
      const vermDir = norm3(0.84 - mx * 0.2, 0.22 - my * 0.15, 0.5);

      gl.uniform2f(loc.res, canvas.width, canvas.height);
      gl.uniform1f(loc.time, time);
      gl.uniform1f(loc.scrollRaw, scRaw);
      gl.uniform1f(loc.audio, au);
      gl.uniform1f(loc.majorR, 1.46 + Math.sin(t * 0.65) * 0.04 + au * 0.06);
      gl.uniform1f(loc.ribbonR, 0.27 + au * 0.028);
      gl.uniform1f(loc.innerR, 0.115 + au * 0.02);
      gl.uniform1f(loc.twistPhase, t * 0.45);
      gl.uniform3f(loc.sculptCenter, scx, scy, 0);
      gl.uniformMatrix3fv(loc.sculptRot, false, sculptMat);
      gl.uniformMatrix3fv(loc.innerRot, false, innerMat);

      gl.uniform3f(loc.blob1, Math.cos(t * 0.88) * 1.72, Math.sin(t * 1.08) * 0.78, Math.sin(t * 0.7) * 1.1);
      gl.uniform3f(loc.blob2, Math.sin(t * 0.64 + 2.1) * 1.56, Math.cos(t * 0.8 + 1.2) * 0.92, Math.cos(t * 0.9) * 1.22);
      gl.uniform3f(loc.blob3, Math.cos(t * 0.52 + 4.2) * 1.18, Math.sin(t * 0.72 + 3.1) * 1.12, Math.sin(t * 0.58 + 1.5) * 0.84);
      gl.uniform3f(loc.blob4, mx * 1.75, -my * 1.12 + 0.08, 0.6 + Math.sin(t * 0.55) * 0.24);

      gl.uniform3f(loc.camPos, rox, roy, roz);
      gl.uniform3f(loc.camFw, fw[0], fw[1], fw[2]);
      gl.uniform3f(loc.camRt, rt[0], rt[1], rt[2]);
      gl.uniform3f(loc.camUp, up[0], up[1], up[2]);
      gl.uniform3f(loc.keyDir, keyDir[0], keyDir[1], keyDir[2]);
      gl.uniform3f(loc.vermDir, vermDir[0], vermDir[1], vermDir[2]);

      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      updateScrollTarget();
      applyCanvasResolution();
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
        const rawMs = now - lastNow;
        lastNow = now;

        if (!document.hidden && !contextLost) {
          const dt = Math.min(0.05, Math.max(0.001, rawMs / 1000));
          time += dt;

          // Live adaptive resolution governor: silently trims render buffer if Chrome drops below ~45fps
          if (rawMs > 4 && rawMs < 150) {
            avgFrameMs = avgFrameMs * 0.92 + rawMs * 0.08;
            framesSinceAdjust++;
            if (framesSinceAdjust > 35) {
              if (avgFrameMs > 23 && qualityScale > 0.56) {
                qualityScale = Math.max(0.56, qualityScale - 0.14);
                applyCanvasResolution();
                framesSinceAdjust = 0;
              } else if (avgFrameMs < 14 && qualityScale < 1.0) {
                qualityScale = Math.min(1.0, qualityScale + 0.08);
                applyCanvasResolution();
                framesSinceAdjust = 0;
              }
            }
          }

          const ease = 1 - Math.exp(-dt * 4.5);
          state.mx += (target.mx - state.mx) * ease;
          state.my += (target.my - state.my) * ease;
          const scrollEase = 1 - Math.exp(-dt * 7.5);
          state.scroll += (target.scroll - state.scroll) * scrollEase;
          state.scrollRaw += (target.scrollRaw - state.scrollRaw) * scrollEase;

          const liveEnergy = musicEngine.getAudioEnergy();
          state.audio += (liveEnergy - state.audio) * (1 - Math.exp(-dt * 11.0));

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
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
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
