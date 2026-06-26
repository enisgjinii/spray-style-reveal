import { useEffect, useRef, useState, useCallback, type ReactNode } from "react";

/**
 * SprayPaintLogo
 * ----------------------------------------------------------------------------
 * Animates an SVG logo as if it is being spray-painted from left to right.
 *
 * HOW TO USE YOUR OWN LOGO:
 *   Option A — pass `svgPaths`: an array of SVG path `d` strings.
 *   Option B — pass `children`: any <path>/<g> SVG nodes (wrapped automatically
 *             in an <svg> with viewBox = `viewBox` prop).
 *
 *   👉 SEARCH FOR  "PASTE YOUR SVG PATHS HERE"  below to swap the demo logo.
 * ----------------------------------------------------------------------------
 */

export interface SprayPaintLogoProps {
  /** Array of SVG path `d` strings. Easiest way to drop in your logo. */
  svgPaths?: string[];
  /** Or pass raw SVG children (paths/groups). Overrides svgPaths. */
  children?: ReactNode;
  /** viewBox of your SVG. Defaults to demo viewBox. */
  viewBox?: string;
  /** Main paint color (the visible logo fill). */
  color?: string;
  /** Particle / overspray color. Defaults to `color`. */
  sprayColor?: string;
  /** Total reveal duration in ms. */
  duration?: number;
  /** Delay before animation starts (ms). */
  delay?: number;
  /** 0..1 — how many particles spawn per frame. */
  particleDensity?: number;
  /** Enable random paint drips. */
  dripEnabled?: boolean;
  /** Restart automatically after completion. */
  loop?: boolean;
  className?: string;
  /** Imperative trigger key — change to restart. */
  playKey?: number;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  decay: number;
  vy: number;
  vx: number;
  blur: number;
}

interface Drip {
  x: number;
  y: number;
  length: number;
  maxLength: number;
  width: number;
  alpha: number;
  speed: number;
}

const DEMO_VIEWBOX = "0 0 600 160";

// ---------- PASTE YOUR SVG PATHS HERE ----------
// Replace these `d` strings with your real logo paths.
// Make sure the viewBox prop matches your artwork.
const DEMO_PATHS: string[] = [
  // Stylised "GRAFFITI" wordmark built from chunky strokes
  "M40 30 C 20 30 20 130 40 130 L 90 130 L 90 90 L 65 90",
  "M120 130 L 120 30 L 170 30 C 200 30 200 75 170 75 L 130 75 L 175 130",
  "M210 130 L 240 30 L 270 130 M 222 100 L 258 100",
  "M300 130 L 300 30 L 360 30 M 300 80 L 345 80",
  "M385 30 L 385 130 M 370 30 L 400 30 M 370 130 L 400 130",
  "M425 30 L 485 30 M 455 30 L 455 130",
  "M510 30 L 510 130 M 495 30 L 525 30 M 495 130 L 525 130",
  "M550 30 C 530 30 530 80 555 80 C 580 80 580 130 555 130 L 540 130",
];
// -----------------------------------------------

export function SprayPaintLogo({
  svgPaths,
  children,
  viewBox = DEMO_VIEWBOX,
  color = "#f5f5f5",
  sprayColor,
  duration = 4500,
  delay = 200,
  particleDensity = 0.6,
  dripEnabled = true,
  loop = false,
  className = "",
  playKey = 0,
}: SprayPaintLogoProps) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const dripsRef = useRef<Drip[]>([]);
  const visibleRef = useRef(true);
  const reducedMotionRef = useRef(false);
  const [progress, setProgress] = useState(0);

  const paths = children ? null : svgPaths ?? DEMO_PATHS;
  const spray = sprayColor ?? color;
  const maskId = `spray-mask-${Math.random().toString(36).slice(2, 9)}`;
  const filterId = `spray-filter-${Math.random().toString(36).slice(2, 9)}`;

  // Resize canvas to match the SVG bounding box (in DOM px).
  const sizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const svg = svgRef.current;
    if (!canvas || !svg) return;
    const rect = svg.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(rect.width * dpr));
    canvas.height = Math.max(1, Math.floor(rect.height * dpr));
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }, []);

  // Visibility + reduced motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mq.matches;
    const handler = () => (reducedMotionRef.current = mq.matches);
    mq.addEventListener?.("change", handler);

    const el = wrapRef.current;
    if (!el) return () => mq.removeEventListener?.("change", handler);
    const io = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 },
    );
    io.observe(el);

    const ro = new ResizeObserver(() => sizeCanvas());
    ro.observe(el);
    sizeCanvas();

    return () => {
      mq.removeEventListener?.("change", handler);
      io.disconnect();
      ro.disconnect();
    };
  }, [sizeCanvas]);

  // Main animation loop
  useEffect(() => {
    sizeCanvas();
    startTimeRef.current = null;
    particlesRef.current = [];
    dripsRef.current = [];
    setProgress(0);

    if (reducedMotionRef.current) {
      setProgress(1);
      return;
    }

    const tick = (t: number) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      const svg = svgRef.current;
      if (!canvas || !ctx || !svg) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (!visibleRef.current) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      if (startTimeRef.current == null) startTimeRef.current = t + delay;
      const elapsed = Math.max(0, t - startTimeRef.current);
      const p = Math.min(1, elapsed / duration);
      setProgress(p);

      const rect = svg.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      // fade trail
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "rgba(0,0,0,0.08)";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "source-over";

      // Spawn particles around the spray "nozzle" (current reveal x)
      if (p < 1 && elapsed >= 0) {
        const nozzleX = p * w;
        const spawn = Math.floor(8 + 40 * particleDensity);
        for (let i = 0; i < spawn; i++) {
          const yJitter = (Math.random() - 0.5) * h * 0.95;
          const xJitter = (Math.random() - 0.5) * 60;
          particlesRef.current.push({
            x: nozzleX + xJitter,
            y: h / 2 + yJitter,
            r: Math.random() * 2.4 + 0.3,
            alpha: Math.random() * 0.5 + 0.25,
            decay: Math.random() * 0.02 + 0.01,
            vx: (Math.random() - 0.5) * 0.6,
            vy: (Math.random() - 0.2) * 0.4,
            blur: Math.random() < 0.3 ? Math.random() * 2 : 0,
          });
        }
        // Occasional drip
        if (dripEnabled && Math.random() < 0.04) {
          dripsRef.current.push({
            x: nozzleX + (Math.random() - 0.5) * 30,
            y: h / 2 + (Math.random() - 0.5) * h * 0.4,
            length: 0,
            maxLength: Math.random() * 40 + 10,
            width: Math.random() * 1.5 + 0.8,
            alpha: Math.random() * 0.5 + 0.4,
            speed: Math.random() * 0.6 + 0.2,
          });
        }
      }

      // Draw particles
      const particles = particlesRef.current;
      const next: Particle[] = [];
      for (const part of particles) {
        part.x += part.vx;
        part.y += part.vy;
        part.alpha -= part.decay;
        if (part.alpha <= 0) continue;
        ctx.save();
        if (part.blur) ctx.filter = `blur(${part.blur}px)`;
        ctx.globalAlpha = part.alpha;
        ctx.fillStyle = spray;
        ctx.beginPath();
        ctx.arc(part.x, part.y, part.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        next.push(part);
      }
      particlesRef.current = next;

      // Draw drips
      const drips = dripsRef.current;
      const nextDrips: Drip[] = [];
      for (const d of drips) {
        if (d.length < d.maxLength) d.length += d.speed;
        ctx.save();
        ctx.globalAlpha = d.alpha;
        ctx.strokeStyle = spray;
        ctx.lineWidth = d.width;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(d.x, d.y + d.length);
        ctx.stroke();
        // bead at the tip
        ctx.beginPath();
        ctx.arc(d.x, d.y + d.length, d.width * 1.3, 0, Math.PI * 2);
        ctx.fillStyle = spray;
        ctx.fill();
        ctx.restore();
        if (d.alpha > 0.05) {
          d.alpha -= 0.0015;
          nextDrips.push(d);
        }
      }
      dripsRef.current = nextDrips;

      if (p >= 1) {
        if (loop) {
          // brief pause then restart
          startTimeRef.current = t + 600;
          particlesRef.current = [];
          dripsRef.current = [];
          setProgress(0);
        } else if (particlesRef.current.length === 0 && dripsRef.current.length === 0) {
          // animation done, idle
          rafRef.current = requestAnimationFrame(tick);
          return;
        }
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [duration, delay, particleDensity, dripEnabled, loop, spray, playKey, sizeCanvas]);

  // Mask rect width grows with progress to reveal the logo left → right.
  // We use viewBox coords; assume viewBox starts at 0 0.
  const vb = viewBox.split(/\s+/).map(Number);
  const vbW = vb[2] || 600;
  const vbH = vb[3] || 160;
  const revealW = vbW * progress;

  return (
    <div ref={wrapRef} className={`relative inline-block ${className}`}>
      <svg
        ref={svgRef}
        viewBox={viewBox}
        className="block w-full h-auto select-none"
        aria-hidden="true"
      >
        <defs>
          {/* Rough, noisy spray edge */}
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" />
            <feDisplacementMap in="SourceGraphic" scale="3" />
            <feGaussianBlur stdDeviation="0.4" />
          </filter>

          {/* Left-to-right reveal mask with a soft feathered leading edge */}
          <mask id={maskId} maskUnits="userSpaceOnUse">
            <rect x="0" y="0" width={revealW} height={vbH} fill="white" />
            {/* feathered overspray edge */}
            <rect
              x={Math.max(0, revealW - 40)}
              y="0"
              width="50"
              height={vbH}
              fill="url(#fadeGrad)"
              opacity="0.9"
            />
          </mask>

          <linearGradient id="fadeGrad" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="white" stopOpacity="1" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
        </defs>

        <g mask={`url(#${maskId})`} filter={`url(#${filterId})`}>
          {children ? (
            children
          ) : (
            <g fill="none" stroke={color} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
              {paths!.map((d, i) => (
                <path key={i} d={d} />
              ))}
            </g>
          )}
        </g>
      </svg>

      {/* Particle canvas overlay */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full"
      />
    </div>
  );
}

export default SprayPaintLogo;
