import { useEffect, useRef } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface Polyhedron {
  x: number;
  y: number;
  z: number;
  size: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
  kind: 'cube' | 'octa';
  warm: boolean;
}

interface DepthParticle {
  x: number;
  y: number;
  z: number;
  r: number;
  vx: number;
  vy: number;
  warm: boolean;
}

// Unit cube geometry (vertices, quad faces, edges)
const CUBE_VERTS: Vec3[] = [
  { x: -1, y: -1, z: -1 },
  { x: 1, y: -1, z: -1 },
  { x: 1, y: 1, z: -1 },
  { x: -1, y: 1, z: -1 },
  { x: -1, y: -1, z: 1 },
  { x: 1, y: -1, z: 1 },
  { x: 1, y: 1, z: 1 },
  { x: -1, y: 1, z: 1 },
];

const CUBE_FACES: number[][] = [
  [0, 3, 2, 1], // front (-z)
  [4, 5, 6, 7], // back (+z)
  [0, 1, 5, 4], // top (-y)
  [3, 7, 6, 2], // bottom (+y)
  [0, 4, 7, 3], // left (-x)
  [1, 2, 6, 5], // right (+x)
];

const CUBE_EDGES: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 0],
  [4, 5], [5, 6], [6, 7], [7, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

// Unit octahedron geometry (vertices, triangular faces, edges)
const OCTA_VERTS: Vec3[] = [
  { x: 0, y: -1.32, z: 0 }, // 0: top
  { x: 0, y: 1.32, z: 0 },  // 1: bottom
  { x: 1, y: 0, z: 0 },     // 2: right
  { x: -1, y: 0, z: 0 },    // 3: left
  { x: 0, y: 0, z: -1 },    // 4: front
  { x: 0, y: 0, z: 1 },     // 5: back
];

const OCTA_FACES: number[][] = [
  [0, 4, 2],
  [0, 2, 5],
  [0, 5, 3],
  [0, 3, 4],
  [1, 2, 4],
  [1, 5, 2],
  [1, 3, 5],
  [1, 4, 3],
];

const OCTA_EDGES: Array<[number, number]> = [
  [0, 2], [0, 3], [0, 4], [0, 5],
  [1, 2], [1, 3], [1, 4], [1, 5],
  [2, 4], [4, 3], [3, 5], [5, 2],
];

// Normalized directional studio key light (warm upper-right front)
const LIGHT_DIR: Vec3 = (() => {
  const lx = 0.58;
  const ly = -0.62;
  const lz = -0.53;
  const len = Math.hypot(lx, ly, lz);
  return { x: lx / len, y: ly / len, z: lz / len };
})();

function rotatePoint(v: Vec3, rx: number, ry: number, rz: number): Vec3 {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const y1 = v.y * cx - v.z * sx;
  const z1 = v.y * sx + v.z * cx;
  const x1 = v.x;

  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const x2 = x1 * cy + z1 * sy;
  const z2 = -x1 * sy + z1 * cy;
  const y2 = y1;

  const cz = Math.cos(rz);
  const sz = Math.sin(rz);
  return {
    x: x2 * cz - y2 * sz,
    y: x2 * sz + y2 * cz,
    z: z2,
  };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

/**
 * Full-viewport fixed 3D Architectural Depth Stage behind the entire portfolio:
 * - Lit basalt/obsidian architectural atmosphere with warm vermilion horizon light
 * - True perspective 3D floor & ceiling architectural grids with receding depth portals
 * - Solid faceted + wireframe 3D obsidian monoliths with real directional lighting
 * - Multi-depth bokeh dust/ember particles scaled by camera Z-distance
 * - Smooth camera parallax driven by pointer movement and scroll depth
 * Pauses automatically when tab is hidden; renders a single crisp static 3D frame under reduced motion.
 */
export function SpatialDepthBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let W = window.innerWidth;
    let H = window.innerHeight;
    let rafId = 0;
    let time = 0;

    // Smooth damped 3D camera driven by pointer tilt + scroll depth
    const camTarget = { x: 0, y: 0, scrollZ: 0 };
    const cam = { x: 0, y: 0, scrollZ: 0 };

    // Architectural 3D monoliths balanced across left/right corridors & deep mid-space
    const shapes: Polyhedron[] = [
      { x: -5.4, y: -1.35, z: 6.2, size: 1.15, rx: 0.45, ry: 0.35, rz: 0.12, vrx: 0.0024, vry: 0.0034, vrz: 0.001, kind: 'cube', warm: true },
      { x: 5.5, y: 1.05, z: 7.8, size: 1.32, rx: 0.25, ry: 0.78, rz: 0.28, vrx: -0.002, vry: 0.0028, vrz: 0.0014, kind: 'octa', warm: false },
      { x: -4.2, y: 2.15, z: 11.2, size: 1.42, rx: 1.1, ry: 0.42, rz: 0.05, vrx: 0.0016, vry: -0.0025, vrz: 0.0011, kind: 'octa', warm: true },
      { x: 4.9, y: -2.0, z: 13.8, size: 1.55, rx: 0.65, ry: 1.25, rz: 0.36, vrx: -0.0021, vry: -0.002, vrz: 0.0009, kind: 'cube', warm: false },
      { x: -6.3, y: -0.25, z: 17.4, size: 1.8, rx: 0.32, ry: 0.55, rz: 0.85, vrx: 0.0014, vry: 0.0022, vrz: -0.001, kind: 'cube', warm: true },
      { x: 6.1, y: 0.45, z: 20.6, size: 1.72, rx: 0.92, ry: 0.18, rz: 0.22, vrx: -0.0016, vry: 0.0018, vrz: 0.0011, kind: 'octa', warm: true },
      { x: 0.9, y: -2.4, z: 15.6, size: 1.15, rx: 0.52, ry: 0.64, rz: 0.4, vrx: 0.0019, vry: 0.0026, vrz: -0.0008, kind: 'octa', warm: false },
    ];

    let particles: DepthParticle[] = [];

    const buildParticles = () => {
      const count = W < 640 ? 52 : 108;
      particles = Array.from({ length: count }, () => ({
        x: (Math.random() - 0.5) * 24,
        y: (Math.random() - 0.5) * 15,
        z: 1.9 + Math.random() * 19.5,
        r: 0.85 + Math.random() * 1.5,
        vx: (Math.random() - 0.5) * 0.0038,
        vy: (Math.random() - 0.5) * 0.0026,
        warm: Math.random() < 0.42,
      }));
    };

    const project = (
      x: number,
      y: number,
      z: number,
      fov: number
    ): { sx: number; sy: number; scale: number } | null => {
      if (z <= 0.35) return null;
      const scale = fov / z;
      return {
        sx: W * 0.5 + (x - cam.x) * scale,
        sy: H * 0.5 + (y - cam.y) * scale,
        scale,
      };
    };

    const drawScene = () => {
      const horizonY = H * 0.48 - cam.y * 32;
      const scrollWave = Math.sin(cam.scrollZ * 0.32 + time * 0.28);

      // 1. Sculptural Atmospheric Room Gradient (replaces flat black with lit basalt depth)
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, '#070706');
      bgGrad.addColorStop(0.46, '#13110F');
      bgGrad.addColorStop(0.54, '#161310');
      bgGrad.addColorStop(1, '#080807');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Primary volumetric warm vermilion studio horizon light
      const g1x = W * (0.74 - cam.x * 0.05);
      const g1y = H * (0.28 + scrollWave * 0.09 - cam.y * 0.045);
      const r1 = Math.max(W, H) * 0.66;
      const grad1 = ctx.createRadialGradient(g1x, g1y, 0, g1x, g1y, r1);
      grad1.addColorStop(0, 'rgba(235, 94, 40, 0.22)');
      grad1.addColorStop(0.32, 'rgba(186, 68, 26, 0.095)');
      grad1.addColorStop(0.66, 'rgba(34, 21, 15, 0.045)');
      grad1.addColorStop(1, 'rgba(8, 8, 7, 0)');
      ctx.fillStyle = grad1;
      ctx.fillRect(0, 0, W, H);

      // Secondary architectural counter-rim (warm stone glow bottom-left)
      const g2x = W * (0.2 + cam.x * 0.045);
      const g2y = H * (0.76 - scrollWave * 0.07);
      const r2 = Math.max(W, H) * 0.58;
      const grad2 = ctx.createRadialGradient(g2x, g2y, 0, g2x, g2y, r2);
      grad2.addColorStop(0, 'rgba(244, 241, 234, 0.095)');
      grad2.addColorStop(0.42, 'rgba(165, 161, 150, 0.038)');
      grad2.addColorStop(1, 'rgba(8, 8, 7, 0)');
      ctx.fillStyle = grad2;
      ctx.fillRect(0, 0, W, H);

      // Luminous vanishing-point core halo at horizon
      const coreX = W * 0.5 - cam.x * 26;
      const coreR = Math.max(W, H) * 0.36;
      const coreGrad = ctx.createRadialGradient(coreX, horizonY, 0, coreX, horizonY, coreR);
      coreGrad.addColorStop(0, 'rgba(235, 94, 40, 0.14)');
      coreGrad.addColorStop(0.45, 'rgba(244, 241, 234, 0.045)');
      coreGrad.addColorStop(1, 'rgba(9, 9, 8, 0)');
      ctx.fillStyle = coreGrad;
      ctx.fillRect(0, 0, W, H);

      const fov = Math.min(W, H) * 0.75;

      // 2. True 3D Perspective Architectural Floor & Vaulted Ceiling Grids
      const gridHalfX = 16;
      const zMin = 1.3;
      const zMax = 25;
      const zStep = 1.55;
      const zOffset = ((cam.scrollZ * 0.95 + time * 0.38) % zStep + zStep) % zStep;

      const drawPlaneGrid = (planeY: number, baseAlpha: number) => {
        ctx.lineWidth = 1;

        // Horizontal depth crossbars receding toward vanishing point
        for (let z = zMin + (zStep - zOffset); z <= zMax; z += zStep) {
          const depthFade = Math.max(0, 1 - (z - zMin) / (zMax - zMin));
          const nearFade = Math.min(1, (z - zMin) / 2.0);
          const alpha = baseAlpha * Math.pow(depthFade, 1.45) * nearFade;
          if (alpha < 0.005) continue;

          const pL = project(-gridHalfX, planeY, z, fov);
          const pR = project(gridHalfX, planeY, z, fov);
          if (!pL || !pR) continue;

          const warmMix = 1 - depthFade;
          ctx.strokeStyle =
            warmMix > 0.45
              ? `rgba(235, 94, 40, ${(alpha * 1.5).toFixed(4)})`
              : `rgba(244, 241, 234, ${alpha.toFixed(4)})`;
          ctx.beginPath();
          ctx.moveTo(pL.sx, pL.sy);
          ctx.lineTo(pR.sx, pR.sy);
          ctx.stroke();
        }

        // Longitudinal perspective rails converging cleanly to the vanishing point
        for (let gx = -gridHalfX; gx <= gridHalfX; gx += 2.0) {
          const pNear = project(gx, planeY, zMin, fov);
          const pFar = project(gx, planeY, zMax, fov);
          if (!pNear || !pFar) continue;

          const centerFactor = 1 - Math.min(1, Math.abs(gx) / gridHalfX);
          const lineAlpha = baseAlpha * (0.45 + centerFactor * 0.85);

          const lg = ctx.createLinearGradient(pNear.sx, pNear.sy, pFar.sx, pFar.sy);
          lg.addColorStop(0, `rgba(244, 241, 234, ${(lineAlpha * 0.95).toFixed(4)})`);
          lg.addColorStop(0.5, `rgba(235, 94, 40, ${(lineAlpha * 0.85).toFixed(4)})`);
          lg.addColorStop(1, 'rgba(235, 94, 40, 0)');

          ctx.strokeStyle = lg;
          ctx.beginPath();
          ctx.moveTo(pNear.sx, pNear.sy);
          ctx.lineTo(pFar.sx, pFar.sy);
          ctx.stroke();
        }
      };

      // Floor plane + upper vault ceiling plane
      drawPlaneGrid(3.45, 0.25);
      drawPlaneGrid(-3.65, 0.145);

      // Subtle receding architectural depth portal frames (creates genuine 3D corridor perspective)
      const portalStep = 6.2;
      const portalOffset = ((cam.scrollZ * 0.95 + time * 0.38) % portalStep + portalStep) % portalStep;
      for (let z = 3.2 + (portalStep - portalOffset); z <= 23; z += portalStep) {
        const depthFade = Math.max(0, 1 - (z - 3.2) / 20);
        const nearFade = Math.min(1, (z - 3.2) / 3.0);
        const pAlpha = 0.14 * depthFade * nearFade;
        if (pAlpha < 0.008) continue;

        const tl = project(-7.6, -3.65, z, fov);
        const tr = project(7.6, -3.65, z, fov);
        const br = project(7.6, 3.45, z, fov);
        const bl = project(-7.6, 3.45, z, fov);
        if (!tl || !tr || !br || !bl) continue;

        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(235, 94, 40, ${pAlpha.toFixed(4)})`;
        ctx.beginPath();
        ctx.moveTo(tl.sx, tl.sy);
        ctx.lineTo(tr.sx, tr.sy);
        ctx.lineTo(br.sx, br.sy);
        ctx.lineTo(bl.sx, bl.sy);
        ctx.closePath();
        ctx.stroke();
      }

      // 3. Solid Faceted + Specular-Wireframe 3D Obsidian Monoliths (Painter-sorted by Z)
      const sortedShapes = shapes
        .map((s) => {
          const z = (((s.z - cam.scrollZ * 0.62) % 19.5) + 19.5) % 19.5 + 3.4;
          return { s, z };
        })
        .sort((a, b) => b.z - a.z);

      for (const { s, z } of sortedShapes) {
        const depthAlpha =
          Math.max(0, Math.min(1, 1 - (z - 3.4) / 18.5)) * Math.min(1, (z - 3.4) / 2.2);
        if (depthAlpha <= 0.03) continue;

        const verts = s.kind === 'cube' ? CUBE_VERTS : OCTA_VERTS;
        const faces = s.kind === 'cube' ? CUBE_FACES : OCTA_FACES;
        const edges = s.kind === 'cube' ? CUBE_EDGES : OCTA_EDGES;

        const bobY = Math.sin(time * 0.55 + s.x) * 0.24;
        const worldVerts: Vec3[] = verts.map((v) => {
          const rot = rotatePoint(v, s.rx, s.ry, s.rz);
          return {
            x: s.x + rot.x * s.size,
            y: s.y + bobY + rot.y * s.size,
            z: z + rot.z * s.size,
          };
        });

        const projected = worldVerts.map((w) => project(w.x, w.y, w.z, fov));

        // Depth-sort visible faces inside this polyhedron for clean 3D Lambertian shading
        const renderFaces: Array<{ idx: number[]; avgZ: number; shade: number }> = [];
        for (const f of faces) {
          const v0 = worldVerts[f[0]];
          const v1 = worldVerts[f[1]];
          const v2 = worldVerts[f[2]];
          const e1 = { x: v1.x - v0.x, y: v1.y - v0.y, z: v1.z - v0.z };
          const e2 = { x: v2.x - v0.x, y: v2.y - v0.y, z: v2.z - v0.z };
          const normal = normalize(cross(e1, e2));

          // Camera vector from face center to camera
          let cx = 0;
          let cy = 0;
          let cz = 0;
          for (const vi of f) {
            cx += worldVerts[vi].x;
            cy += worldVerts[vi].y;
            cz += worldVerts[vi].z;
          }
          cx /= f.length;
          cy /= f.length;
          cz /= f.length;

          const viewDot = normal.x * (cam.x - cx) + normal.y * (cam.y - cy) + normal.z * (0 - cz);
          if (viewDot <= 0) continue; // Back-face cull

          const lightDot = Math.max(
            0,
            normal.x * LIGHT_DIR.x + normal.y * LIGHT_DIR.y + normal.z * LIGHT_DIR.z
          );
          renderFaces.push({ idx: f, avgZ: cz, shade: lightDot });
        }

        renderFaces.sort((a, b) => b.avgZ - a.avgZ);

        // Fill lit translucent dark obsidian facets (gives unmistakable solid 3D volume)
        for (const rf of renderFaces) {
          ctx.beginPath();
          let valid = true;
          for (let i = 0; i < rf.idx.length; i++) {
            const p = projected[rf.idx[i]];
            if (!p) {
              valid = false;
              break;
            }
            if (i === 0) ctx.moveTo(p.sx, p.sy);
            else ctx.lineTo(p.sx, p.sy);
          }
          if (!valid) continue;
          ctx.closePath();

          if (s.warm) {
            const r = Math.round(24 + rf.shade * 128);
            const g = Math.round(18 + rf.shade * 46);
            const b = Math.round(15 + rf.shade * 18);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${(depthAlpha * (0.24 + rf.shade * 0.24)).toFixed(3)})`;
          } else {
            const v = Math.round(22 + rf.shade * 64);
            ctx.fillStyle = `rgba(${v + 4}, ${v + 2}, ${v}, ${(depthAlpha * (0.26 + rf.shade * 0.22)).toFixed(3)})`;
          }
          ctx.fill();
        }

        // Crisp architectural wireframe rim edges
        ctx.lineWidth = 1.15;
        ctx.strokeStyle = s.warm
          ? `rgba(244, 116, 66, ${(depthAlpha * 0.42).toFixed(4)})`
          : `rgba(244, 241, 234, ${(depthAlpha * 0.25).toFixed(4)})`;

        ctx.beginPath();
        for (const [a, b] of edges) {
          const pa = projected[a];
          const pb = projected[b];
          if (!pa || !pb) continue;
          ctx.moveTo(pa.sx, pa.sy);
          ctx.lineTo(pb.sx, pb.sy);
        }
        ctx.stroke();

        // Crisp specular vertex nodes
        ctx.fillStyle = s.warm
          ? `rgba(244, 116, 66, ${(depthAlpha * 0.72).toFixed(4)})`
          : `rgba(244, 241, 234, ${(depthAlpha * 0.48).toFixed(4)})`;
        for (const pt of projected) {
          if (!pt) continue;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, Math.max(1.2, Math.min(2.6, pt.scale * 0.017)), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. Multi-depth Volumetric Dust & Near-Camera Bokeh Embers
      for (const p of particles) {
        const z = (((p.z - cam.scrollZ * 0.48) % 19.5) + 19.5) % 19.5 + 1.8;
        const pt = project(p.x, p.y, z, fov);
        if (!pt || pt.sx < -24 || pt.sx > W + 24 || pt.sy < -24 || pt.sy > H + 24) continue;

        const fade = Math.max(0, Math.min(1, 1 - (z - 1.8) / 19));
        const radius = Math.max(0.7, Math.min(3.4, (p.r * 5.8) / z));

        // Soft camera depth-of-field glow on closest foreground particles
        if (z < 4.8) {
          const bokehR = radius * 3.6;
          const bGrad = ctx.createRadialGradient(pt.sx, pt.sy, 0, pt.sx, pt.sy, bokehR);
          bGrad.addColorStop(
            0,
            p.warm
              ? `rgba(244, 116, 66, ${(fade * 0.28).toFixed(3)})`
              : `rgba(244, 241, 234, ${(fade * 0.16).toFixed(3)})`
          );
          bGrad.addColorStop(1, 'rgba(9, 9, 8, 0)');
          ctx.fillStyle = bGrad;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, bokehR, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = p.warm
          ? `rgba(244, 116, 66, ${(fade * 0.72).toFixed(3)})`
          : `rgba(244, 241, 234, ${(fade * 0.52).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 5. Gentle outer studio vignette framing edges without hiding peripheral 3D structures
      const vig = ctx.createRadialGradient(
        W * 0.5,
        H * 0.5,
        Math.min(W, H) * 0.34,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.85
      );
      vig.addColorStop(0, 'rgba(8, 8, 7, 0)');
      vig.addColorStop(1, 'rgba(6, 6, 5, 0.42)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.floor(W * dpr);
      canvas.height = Math.floor(H * dpr);
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
      drawScene();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!finePointer || reducedMotion || e.pointerType !== 'mouse') return;
      camTarget.x = (e.clientX / Math.max(W, 1) - 0.5) * 1.85;
      camTarget.y = (e.clientY / Math.max(H, 1) - 0.5) * 1.15;
    };

    const onScroll = () => {
      camTarget.scrollZ = window.scrollY * 0.009;
    };

    resize();
    onScroll();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    if (finePointer && !reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    if (!reducedMotion) {
      const tick = () => {
        if (!document.hidden) {
          time += 0.012;
          cam.x += (camTarget.x - cam.x) * 0.055;
          cam.y += (camTarget.y - cam.y) * 0.055;
          cam.scrollZ += (camTarget.scrollZ - cam.scrollZ) * 0.085;

          for (const s of shapes) {
            s.rx += s.vrx;
            s.ry += s.vry;
            s.rz += s.vrz;
          }

          for (const p of particles) {
            p.x += p.vx;
            p.y += p.vy;
            if (p.x > 12) p.x = -12;
            if (p.x < -12) p.x = 12;
            if (p.y > 7.5) p.y = -7.5;
            if (p.y < -7.5) p.y = 7.5;
          }

          drawScene();
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pointermove', onPointerMove);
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
