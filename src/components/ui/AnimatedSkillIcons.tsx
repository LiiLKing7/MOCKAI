import { useEffect, useRef } from "react";

export function AnimatedSvgFilterCut() {
  return (
    <svg width="0" height="0" className="absolute pointer-events-none -z-50" aria-hidden="true">
      <defs>
        <filter id="cut" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves={2} seed={4} />
          <feDisplacementMap in="SourceGraphic" scale={2.4} />
        </filter>
      </defs>
    </svg>
  );
}

interface AnimatedIconProps {
  size?: number;
  className?: string;
}

export function AnimatedReadingIcon({ size = 34, className = "" }: AnimatedIconProps) {
  return (
    <svg
      className={`ic i-read play ${className}`}
      viewBox="0 0 48 48"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <g>
        <g transform="translate(41 6)">
          <path
            className="k tw"
            style={{ strokeWidth: 1.5 }}
            fill="#ffd84d"
            d="M0-4L1.1-1.1 4 0 1.1 1.1 0 4-1.1 1.1-4 0-1.1-1.1z"
          />
        </g>
        <g transform="translate(7 7) scale(.8)">
          <path
            className="k tw t2"
            style={{ strokeWidth: 1.5 }}
            fill="#ffd84d"
            d="M0-4L1.1-1.1 4 0 1.1 1.1 0 4-1.1 1.1-4 0-1.1-1.1z"
          />
        </g>
        <g className="book">
          <path
            className="k"
            fill="#a8d9ff"
            d="M4 12c7-2 14-1 20 3 6-4 13-5 20-3v26c-7-2-14-1-20 3-6-4-13-5-20-3z"
          />
          <path className="k" fill="#fffef8" d="M8 15c6-1 12 0 16 3v20c-4-3-10-4-16-3z" />
          <path className="k" fill="#fffef8" d="M24 18c4-3 10-4 16-3v20c-6-1-12 0-16 3z" />
          <path
            className="s"
            style={{ strokeWidth: 1.8 }}
            d="M11 23c3-.5 6 0 10 1.5M11 28c3-.5 6 0 10 1.5M11 33c3-.5 6 0 10 1.5"
          />
          <path
            className="s"
            style={{ strokeWidth: 1.8 }}
            d="M37 23C34 22.5 31 23 27 24.5M37 28C34 27.5 31 28 27 29.5M37 33C34 32.5 31 33 27 34.5"
          />
          <g className="fp f1">
            <path className="k" fill="#fffef8" d="M24 18c4-3 10-4 16-3v20c-6-1-12 0-16 3z" />
            <path
              className="s"
              style={{ strokeWidth: 1.8 }}
              d="M37 23C34 22.5 31 23 27 24.5M37 28C34 27.5 31 28 27 29.5M37 33C34 32.5 31 33 27 34.5"
            />
          </g>
          <g className="fp f2">
            <path className="k" fill="#fffef8" d="M24 18c4-3 10-4 16-3v20c-6-1-12 0-16 3z" />
            <path
              className="s"
              style={{ strokeWidth: 1.8 }}
              d="M37 23C34 22.5 31 23 27 24.5M37 28C34 27.5 31 28 27 29.5M37 33C34 32.5 31 33 27 34.5"
            />
          </g>
          <g className="fp f3">
            <path className="k" fill="#fffef8" d="M24 18c4-3 10-4 16-3v20c-6-1-12 0-16 3z" />
            <path
              className="s"
              style={{ strokeWidth: 1.8 }}
              d="M37 23C34 22.5 31 23 27 24.5M37 28C34 27.5 31 28 27 29.5M37 33C34 32.5 31 33 27 34.5"
            />
          </g>
          <path className="s" d="M24 18v20" />
        </g>
      </g>
    </svg>
  );
}

export function AnimatedListeningIcon({ size = 34, className = "" }: AnimatedIconProps) {
  return (
    <svg
      className={`ic i-listen play ${className}`}
      viewBox="0 0 48 48"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <g>
        <g>
          <path className="s wv a" d="M-1 28c3 2.5 3 9.5 0 12" />
          <path className="s wv b" d="M-1 28c3 2.5 3 9.5 0 12" />
          <path className="s wv c" d="M-1 28c3 2.5 3 9.5 0 12" />
        </g>
        <g transform="translate(48 0) scale(-1 1)">
          <path className="s wv a" d="M-1 28c3 2.5 3 9.5 0 12" />
          <path className="s wv b" d="M-1 28c3 2.5 3 9.5 0 12" />
          <path className="s wv c" d="M-1 28c3 2.5 3 9.5 0 12" />
        </g>
        <g className="hp">
          <path className="s" style={{ strokeWidth: 5 }} d="M10.5 30v-6a13.5 13.5 0 0 1 27 0v6" />
          <rect className="k cup" fill="#a8d9ff" x="4.5" y="26" width="11" height="16" rx="5" />
          <rect className="k cup" fill="#a8d9ff" x="32.5" y="26" width="11" height="16" rx="5" />
        </g>
        <g className="nt n1">
          <g transform="translate(20 39)">
            <ellipse
              className="k"
              style={{ strokeWidth: 1.6 }}
              fill="#ff5722"
              cx="0"
              cy="0"
              rx="2.8"
              ry="2.1"
              transform="rotate(-20)"
            />
            <path className="s" style={{ strokeWidth: 1.8 }} d="M2.4-.8V-9c2 .2 3.4 1.2 3.6 3.6" />
          </g>
        </g>
        <g className="nt n2">
          <g transform="translate(28 39)">
            <ellipse
              className="k"
              style={{ strokeWidth: 1.6 }}
              fill="#ffd84d"
              cx="0"
              cy="0"
              rx="2.8"
              ry="2.1"
              transform="rotate(-20)"
            />
            <path className="s" style={{ strokeWidth: 1.8 }} d="M2.4-.8V-9c2 .2 3.4 1.2 3.6 3.6" />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function AnimatedSpeakingIcon({ size = 34, className = "" }: AnimatedIconProps) {
  return (
    <svg
      className={`ic i-speak play ${className}`}
      viewBox="0 0 48 48"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <g>
        <g>
          <path className="s sw a" d="M37 6c3.5 3 3.5 10 0 13" />
          <path className="s sw b" d="M37 6c3.5 3 3.5 10 0 13" />
          <path className="s sw c" d="M37 6c3.5 3 3.5 10 0 13" />
        </g>
        <g transform="translate(48 0) scale(-1 1)">
          <path className="s sw a" d="M37 6c3.5 3 3.5 10 0 13" />
          <path className="s sw b" d="M37 6c3.5 3 3.5 10 0 13" />
          <path className="s sw c" d="M37 6c3.5 3 3.5 10 0 13" />
        </g>
        <g className="mic">
          <path
            className="s"
            style={{ strokeWidth: 2.6 }}
            d="M9 22c0 8 6 14 15 14s15-6 15-14M24 36v7M17 43h14"
          />
          <rect className="k mb" fill="#ff8f85" x="16" y="4" width="16" height="28" rx="8" />
          <path className="s vl v1" d="M21 12h6" />
          <path className="s vl v2" d="M20 18h8" />
          <path className="s vl v3" d="M21 24h6" />
        </g>
      </g>
    </svg>
  );
}

export function AnimatedWritingIcon({ size = 34, className = "" }: AnimatedIconProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const lines = Array.from(svg.querySelectorAll<SVGPathElement>(".sq"));
    const pen = svg.querySelector<SVGGElement>(".pen");
    if (!pen || lines.length < 3) return;

    let animId: number;
    let isCancelled = false;

    try {
      const lens = lines.map((l) => {
        try {
          return l.getTotalLength ? l.getTotalLength() : 25;
        } catch {
          return 25;
        }
      });

      const W = [1.4, 0.35, 1.5, 0.35, 1.3, 0.9, 0.5, 0.3];
      const TOT = W.reduce((a, b) => a + b, 0);
      const REST = W.slice(0, 5).reduce((a, b) => a + b, 0) + 0.3;
      const ez = (x: number) => (x < 0.5 ? 2 * x * x : 1 - 2 * (1 - x) * (1 - x));

      const pt = (i: number, u: number): { x: number; y: number } => {
        try {
          if (lines[i].getPointAtLength) {
            const p = lines[i].getPointAtLength(lens[i] * u);
            return { x: p.x, y: p.y };
          }
        } catch {}
        return { x: 11 + u * 20, y: 21 + i * 8 };
      };

      const mv = (
        a: { x: number; y: number },
        b: { x: number; y: number },
        u: number
      ): { x: number; y: number } => ({
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u - 3 * Math.sin(Math.PI * u),
      });

      const frame = (t: number, now: number) => {
        const [d1, m1, d2, m2, d3, h, e] = W;
        let p = [0, 0, 0];
        let fade = 1;
        let tip: { x: number; y: number };
        let jit = 0;
        let s = t;
        let u: number;

        if (s < d1) {
          u = ez(s / d1);
          p[0] = u;
          tip = pt(0, u);
          jit = 1;
        } else if ((s -= d1) < m1) {
          p[0] = 1;
          tip = mv(pt(0, 1), pt(1, 0), ez(s / m1));
        } else if ((s -= m1) < d2) {
          u = ez(s / d2);
          p[0] = 1;
          p[1] = u;
          tip = pt(1, u);
          jit = 1;
        } else if ((s -= d2) < m2) {
          p[0] = p[1] = 1;
          tip = mv(pt(1, 1), pt(2, 0), ez(s / m2));
        } else if ((s -= m2) < d3) {
          u = ez(s / d3);
          p[0] = p[1] = 1;
          p[2] = u;
          tip = pt(2, u);
          jit = 1;
        } else if ((s -= d3) < h) {
          p = [1, 1, 1];
          tip = pt(2, 1);
        } else if ((s -= h) < e) {
          u = s / e;
          p = [1, 1, 1];
          fade = 1 - u;
          tip = mv(pt(2, 1), pt(0, 0), ez(u));
        } else {
          p = [0, 0, 0];
          fade = 0;
          tip = pt(0, 0);
        }

        lines.forEach((l, i) => {
          l.style.strokeDasharray = `${lens[i]}`;
          l.style.strokeDashoffset = `${lens[i] * (1 - p[i])}`;
          l.style.opacity = `${p[i] <= 0.001 ? 0 : fade}`;
        });

        const w = jit ? Math.sin(now / 45) * 2.2 : 0;
        pen.setAttribute(
          "transform",
          `translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)}) rotate(${(45 + w).toFixed(2)})`
        );
      };

      let wt = 0;
      let last = performance.now();

      frame(REST, last);

      const loop = (now: number) => {
        if (isCancelled) return;
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        wt = (wt + dt) % TOT;
        frame(wt, now);
        animId = requestAnimationFrame(loop);
      };

      animId = requestAnimationFrame(loop);
    } catch {
      // Fallback
    }

    return () => {
      isCancelled = true;
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <svg
      ref={svgRef}
      className={`ic i-write play ${className}`}
      viewBox="0 0 48 48"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <g>
        <path className="k" fill="#fffef8" d="M10 4h19l11 11v26a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" />
        <path className="k" fill="#ffd84d" d="M29 4v8a3 3 0 0 0 3 3h8z" />
        <path className="s sq" style={{ strokeWidth: 2.2 }} d="M11 21c2-4 4-4 6 0s4 4 6 0 4-4 6 0 3 3 4 1" />
        <path className="s sq" style={{ strokeWidth: 2.2 }} d="M11 29c3-5 4-5 7 0s4 5 7 0 3-5 6 0 2 2 3 1" />
        <path className="s sq" style={{ strokeWidth: 2.2 }} d="M11 37c3-3 5-3 8 0s5 3 8 0 3-2 5-1" />
        <g className="pen" transform="translate(32 36) rotate(45)">
          <rect className="k" style={{ strokeWidth: 2 }} fill="#ffd84d" x="-3.2" y="-19" width="6.4" height="12" />
          <path className="k" style={{ strokeWidth: 2 }} fill="#fffef8" d="M-3.2-7H3.2L0 0z" />
          <path d="M-1.1-2.6H1.1L0 0z" fill="#1a1a1a" />
          <rect className="k" style={{ strokeWidth: 2 }} fill="#ff8f85" x="-3.2" y="-24" width="6.4" height="5.5" rx="2" />
        </g>
      </g>
    </svg>
  );
}

export function AnimatedSkillIcon({
  skill,
  size = 34,
  className = "",
}: {
  skill: "reading" | "listening" | "speaking" | "writing";
  size?: number;
  className?: string;
}) {
  switch (skill) {
    case "reading":
      return <AnimatedReadingIcon size={size} className={className} />;
    case "listening":
      return <AnimatedListeningIcon size={size} className={className} />;
    case "speaking":
      return <AnimatedSpeakingIcon size={size} className={className} />;
    case "writing":
      return <AnimatedWritingIcon size={size} className={className} />;
  }
}

