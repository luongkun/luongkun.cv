import { useEffect, useRef } from 'react';
import { musicEngine } from '../utils/musicEngine';

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uScroll;
uniform float uScrollRaw;
uniform float uAudio;

// True linear-space colors (calibrated for gamma 2.2 output -> rich Obsidian #090908 + Vermilion #EB5E28)
const vec3 COL_VOID = vec3(0.0028, 0.0026, 0.0024);
const vec3 COL_BASALT = vec3(0.015, 0.011, 0.009);
const vec3 COL_VERMILION = vec3(0.84, 0.115, 0.022);
const vec3 COL_EMBER = vec3(0.98, 0.27, 0.055);
const vec3 COL_ALABASTER = vec3(0.88, 0.85, 0.79);

mat2 rot(float a) {
  float c = cos(a);
  float s = sin(a);
  return mat2(c, -s, s, c);
}

// Smooth polynomial union for liquid chrome / molten obsidian metaball fusion
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

// Sculpted undulating dark basalt wave sea beneath the floating sculpture
float terrainHeight(vec2 xz) {
  vec2 p = xz * 0.22 + vec2(0.0, -uScrollRaw * 0.52 - uTime * 0.07);
  float w1 = sin(p.x * 1.35 + sin(p.y * 0.85) * 1.1) * 0.42;
  float w2 = cos(p.y * 1.25 - cos(p.x * 1.05) * 0.9) * 0.34;
  float w3 = sin((p.x + p.y) * 2.1 + uTime * 0.2) * 0.12;
  return (w1 + w2 + w3) * (0.58 + uAudio * 0.16);
}

// Central organic-architectural sculpture:
// Seamless integer-twist obsidian Möbius ribbon fused with orbiting liquid metal droplets
float sdSculpture(vec3 p) {
  float t = uTime * 0.38;

  // Balanced editorial framing: drifts gently left/right across scroll rhythm without crowding text
  vec3 q = p - vec3(
    sin(uScroll * 6.28318 + 0.65) * 0.58,
    sin(t * 0.8) * 0.14 + 0.12,
    0.0
  );

  vec3 qt = q;
  qt.xz *= rot(t * 0.28 + uScrollRaw * 0.58);
  qt.xy *= rot(0.38 + sin(t * 0.42) * 0.14);
  qt.yz *= rot(0.32 + cos(t * 0.35) * 0.12);

  // Seamless integer-multiple twist (2.0 * 2*PI = exact full revolutions -> 0 branch-cut seam)
  float majorR = 1.46 + sin(t * 0.65) * 0.04 + uAudio * 0.06;
  float ringAngle = atan(qt.z, qt.x);
  vec2 tube = vec2(length(qt.xz) - majorR, qt.y);
  tube *= rot(ringAngle * 2.0 + t * 0.45);

  // Sculpted beveled-elliptical liquid-obsidian ribbon cross-section
  vec2 scaledTube = vec2(tube.x * 1.48, tube.y * 0.66);
  float dRibbon = length(scaledTube) - (0.27 + uAudio * 0.028);

  // Secondary inner counter-rotating molten dark-chrome ring
  vec3 qi = q;
  qi.yz *= rot(-t * 0.44 + 0.85);
  qi.xz *= rot(t * 0.24 - uScrollRaw * 0.42);
  vec2 innerTube = vec2(length(qi.xz) - 0.84, qi.y);
  float dInner = length(innerTube) - (0.115 + uAudio * 0.02);

  float d = smin(dRibbon, dInner, 0.34);

  // 4 orbiting liquid obsidian droplets that stretch, fuse, and detach cleanly
  vec3 b1 = vec3(cos(t * 0.88) * 1.72, sin(t * 1.08) * 0.78, sin(t * 0.7) * 1.1);
  vec3 b2 = vec3(sin(t * 0.64 + 2.1) * 1.56, cos(t * 0.8 + 1.2) * 0.92, cos(t * 0.9) * 1.22);
  vec3 b3 = vec3(cos(t * 0.52 + 4.2) * 1.18, sin(t * 0.72 + 3.1) * 1.12, sin(t * 0.58 + 1.5) * 0.84);
  vec3 b4 = vec3(uMouse.x * 1.75, -uMouse.y * 1.12 + 0.08, 0.6 + sin(t * 0.55) * 0.24);

  d = smin(d, length(q - b1) - (0.40 + uAudio * 0.045), 0.56);
  d = smin(d, length(q - b2) - 0.34, 0.52);
  d = smin(d, length(q - b3) - 0.30, 0.46);
  d = smin(d, length(q - b4) - 0.27, 0.62);

  // Subtle flowing liquid-metal micro-sculpture ripples
  float ripple =
    sin(qt.x * 3.0 + t * 1.1) *
    cos(qt.y * 2.8 - t * 0.85) *
    sin(qt.z * 2.9 + t * 0.65);
  d += ripple * (0.036 + uAudio * 0.028);

  return d * 0.78;
}

// Returns vec2(signedDistance, materialId: 1.0 = liquid obsidian sculpture, 2.0 = basalt wave sea)
vec2 mapScene(vec3 p) {
  float dSculpt = sdSculpture(p);
  float dFloor = (p.y + 2.85 - terrainHeight(p.xz)) * 0.72;
  if (dSculpt < dFloor) {
    return vec2(dSculpt, 1.0);
  }
  return vec2(dFloor, 2.0);
}

// Fast 4-tap tetrahedral SDF normal
vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0022, -0.0022);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

// 4-sample SDF Ambient Occlusion for crisp dark shadows inside fused crevices
float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.06 + 0.16 * float(i);
    float d = mapScene(pos + h * nor).x;
    occ += (h - d) * sca;
    sca *= 0.68;
  }
  return clamp(1.0 - 1.75 * occ, 0.08, 1.0);
}

// Procedural Dark Photography Studio Reflection Map:
// Pitch-dark studio walls with razor-sharp Warm Alabaster & Molten Vermilion softbox strips
// so the sculpture reads unmistakably as BLACK glossy volcanic obsidian chrome.
vec3 studioEnv(vec3 R) {
  vec3 col = mix(COL_VOID, COL_BASALT * 0.55, smoothstep(-0.15, 0.45, R.y));

  // Crisp narrow overhead Warm Alabaster softbox highlight band
  vec3 topDir = normalize(vec3(-0.36, 0.85, 0.39));
  float topEdge = smoothstep(0.84, 0.985, dot(R, topDir));
  float topCore = smoothstep(0.95, 0.996, dot(R, topDir));
  col += COL_ALABASTER * (topEdge * 0.14 + topCore * 0.36);

  // Side-right Signal Vermilion molten light tube (tight, vibrant, never muddy brown)
  vec3 vermDir = normalize(vec3(0.84 - uMouse.x * 0.2, 0.22 - uMouse.y * 0.15, 0.5));
  float vermBand = smoothstep(0.66, 0.96, dot(R, vermDir));
  float vermCore = smoothstep(0.90, 0.995, dot(R, vermDir));
  col += COL_VERMILION * vermBand * (0.28 + uAudio * 0.22);
  col += COL_EMBER * vermCore * (0.52 + uAudio * 0.35);

  // Low left cool-alabaster studio rim accent
  vec3 rimDir = normalize(vec3(-0.82, -0.08, -0.56));
  float counterRim = smoothstep(0.76, 0.98, dot(R, rimDir));
  col += mix(COL_VERMILION, COL_ALABASTER, 0.55) * counterRim * 0.16;

  // Fine dark-studio horizon line reflection
  float horizonLine = exp(-abs(R.y + 0.02) * 18.0);
  col += COL_VERMILION * horizonLine * 0.11;

  return col;
}

// Deep obsidian studio backdrop + subtle warm vermilion horizon depth + 3D spherical star dust
vec3 renderBackdrop(vec3 rd) {
  float h = clamp(rd.y * 0.5 + 0.5, 0.0, 1.0);
  vec3 sky = mix(vec3(0.0025, 0.0024, 0.0022), vec3(0.0075, 0.0062, 0.0054), smoothstep(0.18, 0.48, h));
  sky = mix(sky, vec3(0.0022, 0.0022, 0.0020), smoothstep(0.54, 0.92, h));

  // Subtle architectural studio horizon glow (deep ember, never bright cream)
  float horizon = exp(-abs(rd.y + 0.08) * 7.5);
  sky += mix(COL_BASALT, COL_VERMILION, 0.45) * horizon * (0.048 + uAudio * 0.03);

  // Subtle off-axis studio key haze behind sculpture
  vec3 keyDir = normalize(vec3(0.52 - uMouse.x * 0.18, 0.16 - uMouse.y * 0.12, -0.84));
  float keyHalo = pow(max(dot(rd, keyDir), 0.0), 6.0);
  sky += COL_VERMILION * keyHalo * (0.042 + uAudio * 0.035);

  // Distant 3D spherical micro-dust specks rotating cleanly with orbital camera
  vec2 sph = vec2(atan(rd.z, rd.x) * 8.0, asin(clamp(rd.y, -1.0, 1.0)) * 8.0);
  vec2 cell = floor(sph * 3.4);
  vec2 f = fract(sph * 3.4) - 0.5;
  float rnd = hash21(cell);
  if (rnd > 0.87) {
    vec2 jitter = (vec2(hash21(cell + 11.3), hash21(cell + 27.9)) - 0.5) * 0.62;
    float dDot = length(f - jitter);
    float spark = smoothstep(0.075, 0.008, dDot) * (0.28 + 0.38 * sin(uTime * 1.3 + rnd * 24.0));
    vec3 moteCol = rnd > 0.93 ? COL_EMBER : COL_ALABASTER;
    sky += moteCol * spark * 0.14;
  }

  return sky;
}

vec3 acesToneMap(vec3 x) {
  float a = 2.51;
  float b = 0.03;
  float c = 2.43;
  float d = 0.59;
  float e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes.xy) / min(uRes.x, uRes.y);

  // Pulled-back cinematic orbital 3D camera so full sculpted silhouette breathes cleanly in frame
  float yaw = uScroll * 2.25 + uMouse.x * 0.36;
  float pitch = 0.15 - uScroll * 0.09 - uMouse.y * 0.18;
  float camDist = 6.55 - sin(uScroll * 3.14159) * 0.45;

  vec3 target = vec3(sin(uScroll * 6.28318 + 0.65) * 0.24, -0.05, 0.0);
  vec3 ro = target + vec3(
    sin(yaw) * cos(pitch) * camDist,
    sin(pitch) * camDist + 0.42,
    cos(yaw) * cos(pitch) * camDist
  );

  vec3 fw = normalize(target - ro);
  vec3 rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw));
  vec3 up = cross(fw, rt);
  vec3 rd = normalize(fw * 1.62 + uv.x * rt + uv.y * up);

  // Raymarching loop with tight moody rim aura accumulation
  float t = 0.0;
  float matId = 0.0;
  float sculptAura = 0.0;

  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * t;
    vec2 res = mapScene(p);
    float d = res.x;

    if (res.y < 1.5) {
      sculptAura += exp(-max(d, 0.0) * 6.2) * 0.0042;
    }

    if (d < 0.0025) {
      matId = res.y;
      break;
    }
    t += d;
    if (t > 24.0) break;
  }

  vec3 bg = renderBackdrop(rd);
  vec3 col = bg;

  if (matId > 0.5) {
    vec3 pos = ro + rd * t;
    vec3 N = calcNormal(pos);
    vec3 V = -rd;
    vec3 R = reflect(rd, N);
    float ao = calcAO(pos, N);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 3.6);

    vec3 keyLight = normalize(vec3(0.72 - uMouse.x * 0.24, 0.56 - uMouse.y * 0.16, 0.42));
    vec3 fillLight = normalize(vec3(-0.74, 0.32, -0.58));

    float diffKey = max(dot(N, keyLight), 0.0);
    float diffFill = max(dot(N, fillLight), 0.0);

    vec3 Hkey = normalize(keyLight + V);
    float specRazor = pow(max(dot(N, Hkey), 0.0), 84.0);
    float specMedium = pow(max(dot(N, Hkey), 0.0), 22.0);

    vec3 envRefl = studioEnv(R);

    if (matId < 1.5) {
      // Material 1: Deep Volcanic Black Liquid Obsidian with Razor Studio Reflections
      vec3 obsidianBody = vec3(0.0035, 0.0033, 0.0031);
      col = obsidianBody * (0.5 + diffKey * 1.1 + diffFill * 0.45);

      // Glossy dark chrome studio reflections + crisp grazing Fresnel edge
      col += envRefl * (0.24 + 0.76 * fresnel) * ao;
      col += COL_ALABASTER * specRazor * 0.42;
      col += COL_VERMILION * specMedium * (0.14 + uAudio * 0.12);

      // Razor-crisp Molten Vermilion silhouette rim lighting (separates black obsidian cleanly from void)
      float rimMask = pow(1.0 - ndotv, 3.0) * smoothstep(-0.25, 0.9, dot(N, keyLight) + 0.55);
      col += mix(COL_VERMILION, COL_EMBER, 0.25) * rimMask * (0.48 + uAudio * 0.35);

      // Subtle dark-ember glow tucked deep inside fused crevices
      float innerFold = pow(clamp(1.0 - ao, 0.0, 1.0), 1.6);
      col += COL_VERMILION * innerFold * (0.075 + uAudio * 0.14);

      float fog = 1.0 - exp(-t * t * 0.0028);
      col = mix(col, bg, fog * 0.5);
    } else {
      // Material 2: Deep Undulating Black Basalt Wave Sea below
      vec3 floorBase = vec3(0.0032, 0.003, 0.0028);
      float distFromSculpt = length(pos.xz);
      float coreBounce = exp(-distFromSculpt * 0.26);

      col = floorBase + COL_BASALT * diffKey * 0.35;
      col += envRefl * (0.08 + 0.32 * fresnel) * ao;
      col += COL_VERMILION * coreBounce * (0.065 + specMedium * 0.24 + uAudio * 0.08);
      col += COL_ALABASTER * specRazor * 0.10 * coreBounce;

      float fog = 1.0 - exp(-t * t * 0.0095);
      col = mix(col, bg, clamp(fog, 0.0, 1.0));
    }
  }

  // Tight warm obsidian ember mist right around the floating sculpture
  col += COL_VERMILION * sculptAura * (0.28 + uAudio * 0.25);

  // Subtle dark editorial vignette framing edges cleanly
  vec2 vUv = gl_FragCoord.xy / uRes.xy - 0.5;
  float vig = smoothstep(0.98, 0.22, dot(vUv, vUv) * 1.45);
  col *= mix(0.55, 1.0, vig);

  col = acesToneMap(col);

  // True sRGB gamma + subtle dither eliminating 8-bit dark banding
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

/**
 * Full-viewport fixed WebGL Raymarched 3D Sculpted Liquid Obsidian Stage:
 * - Infinite-resolution GPU Signed Distance Field (SDF) volcanic black liquid-obsidian sculpture:
 *   seamless twisted Möbius ribbon + smooth-fusing (`smin`) liquid metal droplets
 *   floating above an undulating dark basalt wave sea.
 * - Calibrated linear-space dark photography studio reflections (Warm Alabaster softbox + Signal Vermilion rim)
 *   keeping editorial typography WCAG AAA sharp while giving unmistakable sculptural 3D depth.
 * - Scroll-choreographed 3D orbital camera, pointer-attracted liquid droplet & live audio-reactive pulse.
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
      }) ||
      (canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    // Graceful atmospheric fallback if WebGL is unavailable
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

    const uRes = gl.getUniformLocation(program, 'uRes');
    const uTime = gl.getUniformLocation(program, 'uTime');
    const uMouse = gl.getUniformLocation(program, 'uMouse');
    const uScroll = gl.getUniformLocation(program, 'uScroll');
    const uScrollRaw = gl.getUniformLocation(program, 'uScrollRaw');
    const uAudio = gl.getUniformLocation(program, 'uAudio');

    let rafId = 0;
    let time = 3.2;
    let contextLost = false;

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

    const renderFrame = () => {
      if (contextLost) return;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, time);
      gl.uniform2f(uMouse, state.mx, state.my);
      gl.uniform1f(uScroll, state.scroll);
      gl.uniform1f(uScrollRaw, state.scrollRaw);
      gl.uniform1f(uAudio, state.audio);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const resize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const maxDpr = w < 768 ? 1.0 : 1.25;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      gl.viewport(0, 0, canvas.width, canvas.height);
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
          state.scroll += (target.scroll - state.scroll) * (1 - Math.exp(-dt * 6.0));
          state.scrollRaw += (target.scrollRaw - state.scrollRaw) * (1 - Math.exp(-dt * 6.0));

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
      className="no-print pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
