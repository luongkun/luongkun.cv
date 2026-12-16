import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `
  attribute vec2 a_pos;
  varying vec2 v_uv;
  void main() {
    v_uv = a_pos * 0.5 + 0.5;
    gl_Position = vec4(a_pos, 0.0, 1.0);
  }
`;

/**
 * Obsidian Caustic Light GLSL Shader:
 * Sculpted dark obsidian ground (#0B0B0A) with organic caustic studio light bands
 * and warm directional Signal Vermilion (#EB5E28) + alabaster specular response.
 */
const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 v_uv;
  uniform float u_time;
  uniform vec2 u_resolution;
  uniform vec2 u_pointer;

  void main() {
    vec2 aspect = vec2(u_resolution.x / max(u_resolution.y, 1.0), 1.0);
    vec2 p = (v_uv - 0.5) * aspect;
    vec2 ptr = (u_pointer - 0.5) * aspect;

    // Gentle layered caustic wave interference
    float t = u_time * 0.28;
    float w1 = sin(p.x * 2.6 + t + sin(p.y * 2.1 - t * 0.7) * 0.9);
    float w2 = cos(p.y * 3.1 - t * 0.8 + cos(p.x * 2.2 + t * 0.5) * 0.85);
    float caustic = pow(clamp((w1 * w2) * 0.5 + 0.5, 0.0, 1.0), 3.4);

    // Directional studio vermilion key light tracking pointer smoothly
    float dKey = length(p - ptr * 0.85);
    float keyGlow = exp(-dKey * 2.15);

    // Secondary warm alabaster rim reflection on opposite corner
    float dRim = length(p - vec2(-0.55 * aspect.x * 0.45, -0.18));
    float rimGlow = exp(-dRim * 2.4);

    // Subtle film-studio diagonal light sweep
    float beam = exp(-pow((p.x * 0.55 + p.y * 0.85 - 0.25 - sin(t * 0.6) * 0.08) * 3.2, 2.0));

    vec3 base = vec3(0.0431, 0.0431, 0.0392);      // #0B0B0A obsidian ground
    vec3 vermilion = vec3(0.9216, 0.3686, 0.1569); // #EB5E28 studio vermilion
    vec3 alabaster = vec3(0.9569, 0.9451, 0.9176); // #F4F1EA warm alabaster

    vec3 color = base;
    color += vermilion * (keyGlow * 0.14 + caustic * keyGlow * 0.095 + beam * 0.025);
    color += alabaster * (rimGlow * 0.038 + caustic * beam * 0.032);

    // Soft vignette to keep outer edges grounded in obsidian
    float vig = smoothstep(1.35, 0.25, length(p));
    color = mix(base, color, vig);

    gl_FragColor = vec4(color, 1.0);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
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
 * WebGL GLSL Obsidian Caustic Light stage with automatic Canvas 2D fallback.
 * Pauses automatically when offscreen, tab-hidden, or under prefers-reduced-motion.
 */
export function AmbientStudioCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pointerFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    let rafId = 0;
    let isVisible = true;
    let time = 0.6;
    const target = { x: 0.72, y: 0.72 }; // WebGL y=1 is top
    const current = { x: 0.72, y: 0.72 };

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.02 }
    );
    observer.observe(canvas);

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerFine || reducedMotion) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.height <= 0 || e.clientY > rect.bottom + 80) return;
      target.x = Math.min(0.94, Math.max(0.06, (e.clientX - rect.left) / rect.width));
      target.y = Math.min(0.94, Math.max(0.08, 1 - (e.clientY - rect.top) / rect.height));
    };

    if (pointerFine && !reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
    }

    // Attempt WebGL first
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
      const program = vs && fs ? gl.createProgram() : null;

      if (vs && fs && program) {
        gl.attachShader(program, vs);
        gl.attachShader(program, fs);
        gl.linkProgram(program);

        if (gl.getProgramParameter(program, gl.LINK_STATUS)) {
          gl.useProgram(program);

          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
            gl.STATIC_DRAW
          );

          const posLoc = gl.getAttribLocation(program, 'a_pos');
          gl.enableVertexAttribArray(posLoc);
          gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

          const uTime = gl.getUniformLocation(program, 'u_time');
          const uRes = gl.getUniformLocation(program, 'u_resolution');
          const uPtr = gl.getUniformLocation(program, 'u_pointer');

          const renderWebGL = () => {
            gl.uniform1f(uTime, time);
            gl.uniform2f(uRes, canvas.width, canvas.height);
            gl.uniform2f(uPtr, current.x, current.y);
            gl.drawArrays(gl.TRIANGLES, 0, 6);
          };

          const resizeGL = () => {
            const rect = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
            canvas.width = Math.max(1, Math.floor(rect.width * dpr));
            canvas.height = Math.max(1, Math.floor(rect.height * dpr));
            gl.viewport(0, 0, canvas.width, canvas.height);
            renderWebGL();
          };

          resizeGL();
          window.addEventListener('resize', resizeGL, { passive: true });

          if (!reducedMotion) {
            const tick = () => {
              if (isVisible && !document.hidden) {
                time += 0.016;
                current.x += (target.x - current.x) * 0.045;
                current.y += (target.y - current.y) * 0.045;
                renderWebGL();
              }
              rafId = window.requestAnimationFrame(tick);
            };
            rafId = window.requestAnimationFrame(tick);
          }

          return () => {
            window.cancelAnimationFrame(rafId);
            observer.disconnect();
            window.removeEventListener('resize', resizeGL);
            window.removeEventListener('pointermove', onPointerMove);
            gl.deleteBuffer(buf);
            gl.deleteProgram(program);
            gl.deleteShader(vs);
            gl.deleteShader(fs);
          };
        }
      }
    }

    // Graceful Canvas 2D fallback if WebGL unavailable
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return () => {
        observer.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
      };
    }

    let width = 0;
    let height = 0;

    const draw2D = () => {
      ctx.clearRect(0, 0, width, height);
      const cx = width * current.x;
      const cy = height * (1 - current.y);
      const radius = Math.max(width, height) * 0.56;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, 'rgba(235, 94, 40, 0.14)');
      grad.addColorStop(0.45, 'rgba(235, 94, 40, 0.04)');
      grad.addColorStop(1, 'rgba(11, 11, 10, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    };

    const resize2D = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw2D();
    };

    resize2D();
    window.addEventListener('resize', resize2D, { passive: true });

    if (!reducedMotion) {
      const tick2D = () => {
        if (isVisible && !document.hidden) {
          current.x += (target.x - current.x) * 0.04;
          current.y += (target.y - current.y) * 0.04;
          draw2D();
        }
        rafId = window.requestAnimationFrame(tick2D);
      };
      rafId = window.requestAnimationFrame(tick2D);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener('resize', resize2D);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
