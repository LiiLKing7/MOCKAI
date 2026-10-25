import React, { useEffect, useRef, useState } from "react";
import { BilimIcon } from "./ui/bilim-icon";

interface EdgeFrostCanvasProps {
  isActive: boolean;
  isSuccessMelt?: boolean;
  onTimeout?: () => void;
  targetGapNum?: number;
}

const TOTAL_DURATION_MS = 15000;
const MELT_DURATION_MS = 950;
const FRAME_MS = 33; // ~30fps — muz uchun yetarli, CPU/GPU yuklamasi past
const RENDER_SCALE = 0.7; // ichki bufer CSS o'lchamining 70% i (shader CSS px fazosida ishlaydi)
const WATCHDOG_FRAMES = 12;
const WATCHDOG_MAX_AVG_MS = 55; // o'rtacha kadr bundan sekin bo'lsa — CSS fallbackga o'tadi

const VS_SOURCE = `
  attribute vec2 a_position;
  varying vec2 v_uv;
  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

/* 3D Voronoi muz kristallari + dendritik fraktal shoxchalar + normal yorug'lik
   (edgefrozen.html reference shaderidan port qilingan) */
const FS_SOURCE = `
  #ifdef GL_OES_standard_derivatives
  #extension GL_OES_standard_derivatives : enable
  #endif
  precision highp float;

  varying vec2 v_uv;
  uniform vec2 u_resolution;
  uniform float u_progress;
  uniform float u_time;
  uniform float u_seed;

  vec2 hash2(vec2 p) {
    p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
    return fract(sin(p + u_seed) * 43758.5453123);
  }

  float hash1(vec2 p) {
    return fract(sin(dot(p + u_seed, vec2(12.9898, 78.233))) * 43758.5453);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash1(i + vec2(0.0, 0.0)), hash1(i + vec2(1.0, 0.0)), u.x),
      mix(hash1(i + vec2(0.0, 1.0)), hash1(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float ridgedFBM(vec2 p) {
    float v = 0.0;
    float amp = 0.5;
    float freq = 1.0;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      float n = abs(noise(p * freq) * 2.0 - 1.0);
      n = 1.0 - n;
      v += n * n * amp;
      p = rot * p * 2.02;
      amp *= 0.5;
    }
    return v;
  }

  vec3 voronoi(vec2 x) {
    vec2 n = floor(x);
    vec2 f = fract(x);
    vec2 mg, mr;
    float md = 8.0;
    for (int j = -1; j <= 1; j++) {
      for (int i = -1; i <= 1; i++) {
        vec2 g = vec2(float(i), float(j));
        vec2 o = hash2(n + g);
        vec2 r = g + o - f;
        float d = dot(r, r);
        if (d < md) {
          md = d;
          mr = r;
          mg = g;
        }
      }
    }
    return vec3(sqrt(md), mr);
  }

  void main() {
    if (u_progress <= 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }

    vec2 fragCoord = v_uv * u_resolution;

    float dLeft   = fragCoord.x;
    float dRight  = u_resolution.x - fragCoord.x;
    float dBottom = fragCoord.y;
    float dTop    = u_resolution.y - fragCoord.y;

    float minEdge = min(min(dLeft, dRight), min(dBottom, dTop));

    float cornerX = min(dLeft, dRight);
    float cornerY = min(dBottom, dTop);
    float cornerBoost = exp(- (cornerX * cornerY) / 45000.0) * 65.0;

    float maxReachPx = 190.0 + cornerBoost;

    vec2 p = fragCoord * 0.012;

    float dendrites = ridgedFBM(p * 1.35);
    float fineFrost = ridgedFBM(p * 4.2 + vec2(dendrites * 0.6));
    vec3 vor = voronoi(p * 2.2 + fineFrost * 0.25);

    float currentReach = u_progress * maxReachPx;

    float jaggedOffset = (dendrites * 0.65 + fineFrost * 0.35 - 0.32) * 115.0 * u_progress;
    float effectiveDist = minEdge - jaggedOffset;

    float frostMask = 1.0 - smoothstep(currentReach - 45.0, currentReach + 15.0, effectiveDist);

    if (frostMask <= 0.001) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float crystalHeight = vor.x * 0.45 + dendrites * 0.35 + fineFrost * 0.20;

    vec2 eps = vec2(0.08, 0.0);
    float hR = ridgedFBM((p + eps.xy) * 3.0) + vor.y * 0.5;
    float hU = ridgedFBM((p + eps.yx) * 3.0) + vor.z * 0.5;
    vec3 normal = normalize(vec3((crystalHeight - hR) * 4.5, (crystalHeight - hU) * 4.5, 1.0));

    vec3 lightDir = normalize(vec3(cos(u_time * 0.7) * 0.6, sin(u_time * 0.5) * 0.6, 0.85));
    vec3 viewDir  = vec3(0.0, 0.0, 1.0);
    vec3 halfVec  = normalize(lightDir + viewDir);

    float diff = max(dot(normal, lightDir), 0.0);
    float spec = pow(max(dot(normal, halfVec), 0.0), 28.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

    vec3 deepIceColor = vec3(0.52, 0.82, 0.98);
    vec3 brightCrystal = vec3(0.88, 0.97, 1.0);
    vec3 iceColor = mix(deepIceColor, brightCrystal, clamp(dendrites * 0.7 + diff * 0.4, 0.0, 1.0));

    iceColor += vec3(0.95, 0.99, 1.0) * (spec * 0.75 + fresnel * 0.35);

    float edgeProximity = 1.0 - clamp(minEdge / (maxReachPx + 40.0), 0.0, 1.0);

    float crystalAlpha = frostMask * (0.18 + 0.34 * edgeProximity + 0.22 * fineFrost * frostMask + spec * 0.25);
    crystalAlpha = clamp(crystalAlpha, 0.0, 0.58);

    gl_FragColor = vec4(iceColor, crystalAlpha);
  }
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("EdgeFrost shader xatosi:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const EdgeFrostCanvas: React.FC<EdgeFrostCanvasProps> = ({
  isActive,
  isSuccessMelt = false,
  onTimeout,
  targetGapNum,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [remainingSec, setRemainingSec] = useState(15);
  const [webglOk, setWebglOk] = useState(true);

  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  // Animatsiya holati — rAF loop ref'lardan o'qiydi
  const phaseRef = useRef<"idle" | "freeze" | "melt">("idle");
  const progressRef = useRef(0);
  const startRef = useRef(0);
  const meltFromRef = useRef(0);
  const meltStartRef = useRef(0);
  const seedRef = useRef(0);
  const firedTimeoutRef = useRef(false);
  const lastSecRef = useRef(15);
  const kickRef = useRef<(() => void) | null>(null);

  const startLoop = () => kickRef.current?.();

  // Isbotlash sinovi boshlandi: muzlashni noldan boshla
  useEffect(() => {
    if (isActive) {
      phaseRef.current = "freeze";
      progressRef.current = 0;
      startRef.current = performance.now();
      seedRef.current = Math.random() * 100;
      firedTimeoutRef.current = false;
      lastSecRef.current = 15;
      setRemainingSec(15);
      startLoop();
    } else if (phaseRef.current === "freeze") {
      phaseRef.current = "idle";
      progressRef.current = 0;
      setRemainingSec(15);
    }
  }, [isActive, targetGapNum]);

  // To'g'ri dalil topildi: muzni tez eritish
  useEffect(() => {
    if (isSuccessMelt && phaseRef.current === "freeze") {
      meltFromRef.current = progressRef.current;
      meltStartRef.current = performance.now();
      phaseRef.current = "melt";
      startLoop();
    }
  }, [isSuccessMelt]);

  // WebGL sozlash + render loop (bir marta mount bo'ladi)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: false,
      antialias: true,
    });

    let program: WebGLProgram | null = null;
    let loc: {
      resolution: WebGLUniformLocation | null;
      progress: WebGLUniformLocation | null;
      time: WebGLUniformLocation | null;
      seed: WebGLUniformLocation | null;
    } | null = null;

    if (gl) {
      const vs = compileShader(gl, gl.VERTEX_SHADER, VS_SOURCE);
      const fs = compileShader(gl, gl.FRAGMENT_SHADER, FS_SOURCE);
      if (vs && fs) {
        program = gl.createProgram();
        gl.attachShader(program!, vs);
        gl.attachShader(program!, fs);
        gl.linkProgram(program!);
        if (!gl.getProgramParameter(program!, gl.LINK_STATUS)) {
          console.warn("EdgeFrost program link xatosi:", gl.getProgramInfoLog(program!));
          program = null;
        }
      }
      if (program) {
        gl.useProgram(program);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
          gl.STATIC_DRAW
        );
        const posAttr = gl.getAttribLocation(program, "a_position");
        gl.enableVertexAttribArray(posAttr);
        gl.vertexAttribPointer(posAttr, 2, gl.FLOAT, false, 0, 0);
        loc = {
          resolution: gl.getUniformLocation(program, "u_resolution"),
          progress: gl.getUniformLocation(program, "u_progress"),
          time: gl.getUniformLocation(program, "u_time"),
          seed: gl.getUniformLocation(program, "u_seed"),
        };
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }
    }

    if (!gl || !program || !loc) {
      setWebglOk(false);
      return; // CSS fallback ishlaydi
    }

    const resize = () => {
      canvas.width = Math.max(2, Math.floor(window.innerWidth * RENDER_SCALE));
      canvas.height = Math.max(2, Math.floor(window.innerHeight * RENDER_SCALE));
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    window.addEventListener("resize", resize);
    resize();

    let raf = 0;
    let running = false;
    let stopped = false;
    let lastDraw = 0;
    let slowFrames = 0;
    let sampled = 0;

    const loop = (now: number) => {
      const frameStart = performance.now();
      const phase = phaseRef.current;

      if (phase === "freeze") {
        const elapsed = now - startRef.current;
        const linear = Math.min(elapsed / TOTAL_DURATION_MS, 1);
        // Dastlab tez muzlaydi, 15 ga yetguncha sekin kristallashadi
        progressRef.current = 1 - Math.pow(1 - linear, 1.85);
        const left = Math.max(0, Math.ceil((TOTAL_DURATION_MS - elapsed) / 1000));
        if (left !== lastSecRef.current) {
          lastSecRef.current = left;
          setRemainingSec(left);
        }
        if (linear >= 1 && !firedTimeoutRef.current) {
          firedTimeoutRef.current = true;
          onTimeoutRef.current?.();
        }
      } else if (phase === "melt") {
        const t = Math.min((now - meltStartRef.current) / MELT_DURATION_MS, 1);
        const ease = 1 - Math.pow(1 - t, 2.2);
        progressRef.current = Math.max(0, meltFromRef.current * (1 - ease));
        if (t >= 1) {
          phaseRef.current = "idle";
          progressRef.current = 0;
        }
      }

      if (now - lastDraw >= FRAME_MS) {
        lastDraw = now;
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        if (progressRef.current > 0.001) {
          // Shader CSS px fazosida: bufer kichik, koordinatalar to'liq o'lchamda
          gl.uniform2f(loc.resolution, window.innerWidth, window.innerHeight);
          gl.uniform1f(loc.progress, progressRef.current);
          gl.uniform1f(loc.time, now * 0.001);
          gl.uniform1f(loc.seed, seedRef.current);
          gl.drawArrays(gl.TRIANGLES, 0, 6);

          // Watchdog: software GL sekin bo'lsa CSS fallbackga o'tish
          const frameCost = performance.now() - frameStart;
          if (sampled < WATCHDOG_FRAMES) {
            sampled++;
            if (frameCost > WATCHDOG_MAX_AVG_MS) slowFrames++;
            if (sampled === WATCHDOG_FRAMES && slowFrames > WATCHDOG_FRAMES / 2) {
              console.warn("EdgeFrost: sekin GPU aniqlandi — CSS fallbackga o'tildi");
              setWebglOk(false);
              stopped = true;
            }
          }
        }
      }

      const busy = phaseRef.current !== "idle" || progressRef.current > 0.001;
      if (!stopped && busy) {
        raf = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };

    kickRef.current = () => {
      if (!running && !stopped) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };
    kickRef.current();

    return () => {
      stopped = true;
      kickRef.current = null;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const urgent = remainingSec <= 5 && !isSuccessMelt;

  return (
    <>
      {/* WebGL 3D kristall muz qatlami (shaffof, kliklarni to'smaydi) */}
      {webglOk && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{
            position: "fixed",
            inset: 0,
            width: "100vw",
            height: "100vh",
            pointerEvents: "none",
            zIndex: 35,
            display: "block",
          }}
        />
      )}

      {/* WebGL yo'q / sekin bo'lsa — sodda CSS muz fallbacki */}
      {!webglOk && (
        <div
          aria-hidden="true"
          style={{
            position: "fixed",
            inset: 0,
            pointerEvents: "none",
            zIndex: 35,
            opacity: isActive && !isSuccessMelt ? 1 : 0,
            transition: `opacity ${isActive && !isSuccessMelt ? TOTAL_DURATION_MS : MELT_DURATION_MS}ms linear`,
            background:
              "radial-gradient(ellipse at center, rgba(190,225,255,0) 55%, rgba(160,210,245,.45) 80%, rgba(235,248,255,.7) 100%)",
          }}
        />
      )}

      {/* 15 soniyalik qog'oz-uslubi sanoqchisi */}
      {isActive && !isSuccessMelt && (
        <div
          className={`fixed bottom-6 left-6 z-40 flex items-center gap-3 px-4 py-2.5 border-[3px] border-[#1a1a1a] text-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] pointer-events-none select-none [border-radius:16px_10px_14px_9px/10px_15px_9px_14px] font-sans transition-colors ${
            urgent ? "bg-[#FF9A90]" : "bg-[#FFE600]"
          }`}
          role="timer"
          aria-label={`Isbotlash vaqti: ${remainingSec} soniya qoldi`}
        >
          <BilimIcon name="clock" size={28} />
          <div className="flex flex-col text-left leading-tight">
            <span className="text-[10px] font-black uppercase tracking-wider">X-Ray Isbotlash Vaqti</span>
            <span className="font-mono text-xl font-black">
              {remainingSec}s <span className="text-xs font-bold text-black/60">/ 15s</span>
            </span>
          </div>
        </div>
      )}
    </>
  );
};
