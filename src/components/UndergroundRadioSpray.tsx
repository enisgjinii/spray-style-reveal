import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { UNDERGROUND_RADIO_LETTERS } from "@/data/underground-radio-letters";
import { SprayCanMotion3D } from "@/components/SprayCanMotion3D";
import {
  computeFitTransform,
  getResponsivePadding,
  pickLayout,
  prepareLetter,
  spawnSprayParticles,
  sprayStamp,
  toCanvasPoint,
  updateAndDrawParticles,
  type LetterLayout,
  type Particle,
  type PreparedLetter,
} from "@/lib/svg-spray-utils";

export type SprayTheme = "dark" | "light";
export type SprayPhase = "idle" | "shake" | "spray" | "done";

export interface UndergroundRadioSprayProps {
  theme?: SprayTheme;
  shakeDuration?: number;
  letterDuration?: number;
  autoPlay?: boolean;
  loop?: boolean;
  className?: string;
  style?: CSSProperties;
  onComplete?: () => void;
  onProgress?: (progress: number, phase: SprayPhase) => void;
}

const SHAKE_MS_DEFAULT = 900;
const LETTER_MS_DEFAULT = 1400;
/** High-res letter raster — viewport fit handles final scale. */
const BASE_LETTER_HEIGHT = 360;
const UNDERGROUND_BREAK = 11;

type Phase = SprayPhase;

function computeOverallProgress(
  phase: Phase,
  elapsed: number,
  shakeDuration: number,
  letterIndex: number,
  letterProgress: number,
  totalLetters: number,
) {
  if (phase === "idle") return 0;
  if (phase === "done") return 100;
  if (phase === "shake") return Math.min(10, (elapsed / shakeDuration) * 10);
  const base = 10;
  const span = 90;
  return base + ((letterIndex + letterProgress) / Math.max(1, totalLetters)) * span;
}

function AmbientSurface({ theme }: { theme: SprayTheme }) {
  const isDark = theme === "dark";
  return (
    <div
      className="pointer-events-none absolute inset-0"
      aria-hidden
      style={{
        background: isDark
          ? [
              "linear-gradient(120deg, rgba(255,255,255,0.055), transparent 34%)",
              "linear-gradient(245deg, rgba(255,255,255,0.045), transparent 40%)",
              "linear-gradient(180deg, transparent 55%, rgba(255,255,255,0.025))",
            ].join(",")
          : [
              "linear-gradient(120deg, rgba(0,0,0,0.035), transparent 34%)",
              "linear-gradient(245deg, rgba(0,0,0,0.028), transparent 40%)",
              "linear-gradient(180deg, transparent 58%, rgba(0,0,0,0.035))",
            ].join(","),
      }}
    >
      <motion.div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background: isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.1)",
        }}
        animate={{ opacity: [0.35, 0.75, 0.35] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
        }}
        animate={{ opacity: [0.25, 0.55, 0.25] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
    </div>
  );
}

function getLetterGap(viewportWidth: number) {
  if (viewportWidth < 400) return 2;
  if (viewportWidth < 768) return 4;
  return 6;
}

/**
 * Mobile-first spray-paint reveal of the undergroundradio logo.
 * Responsive: wraps to two lines on narrow screens, rescales on resize/rotate.
 */
export function UndergroundRadioSpray({
  theme = "dark",
  shakeDuration = SHAKE_MS_DEFAULT,
  letterDuration = LETTER_MS_DEFAULT,
  autoPlay = true,
  loop = false,
  className = "",
  style,
  onComplete,
  onProgress,
}: UndergroundRadioSprayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const accumulatedRef = useRef<HTMLCanvasElement | null>(null);
  const loopTimeoutRef = useRef<number | null>(null);

  const preparedRef = useRef<PreparedLetter[]>([]);
  const layoutsRef = useRef<LetterLayout[]>([]);
  const contentSizeRef = useRef({ w: 0, h: 0 });
  const particlesRef = useRef<Particle[]>([]);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("idle");
  const letterIndexRef = useRef(0);
  const letterProgressRef = useRef(0);
  const lastStampIdxRef = useRef(-1);
  const fitRef = useRef(computeFitTransform(1, 1, 1, 1, 48));
  const dprRef = useRef(1);
  const viewportRef = useRef({ w: 0, h: 0 });
  const canScaleRef = useRef(1);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  onProgressRef.current = onProgress;
  onCompleteRef.current = onComplete;

  const [ready, setReady] = useState(false);
  const canX = useMotionValue(0);
  const canY = useMotionValue(0);
  const [canSize, setCanSize] = useState(48);
  const [shaking, setShaking] = useState(false);
  const [showCan, setShowCan] = useState(true);
  const [sprayActive, setSprayActive] = useState(false);
  const [playKey, setPlayKey] = useState(0);

  const readyRef = useRef(false);
  readyRef.current = ready;

  const tiltX = useMotionValue(0);
  const tiltY = useMotionValue(0);
  const stageRotateX = useSpring(useTransform(tiltY, [-0.5, 0.5], [10, -10]), {
    stiffness: 100,
    damping: 20,
  });
  const stageRotateY = useSpring(useTransform(tiltX, [-0.5, 0.5], [-10, 10]), {
    stiffness: 100,
    damping: 20,
  });
  const shouldReduceMotion = useReducedMotion();

  const bgColor = theme === "dark" ? "#000000" : "#ffffff";
  const paintColor = theme === "dark" ? "#ffffff" : "#000000";
  const particleColor = paintColor;
  const shadowColor = theme === "dark" ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.2)";

  const resetAnimation = useCallback(() => {
    if (loopTimeoutRef.current !== null) {
      window.clearTimeout(loopTimeoutRef.current);
      loopTimeoutRef.current = null;
    }
    startTimeRef.current = null;
    phaseRef.current = "idle";
    letterIndexRef.current = 0;
    letterProgressRef.current = 0;
    lastStampIdxRef.current = -1;
    particlesRef.current = [];
    setShowCan(true);
    setSprayActive(false);
    setShaking(false);

    const acc = accumulatedRef.current;
    if (acc) {
      const ctx = acc.getContext("2d");
      ctx?.clearRect(0, 0, acc.width, acc.height);
    }
    const mask = maskCanvasRef.current;
    if (mask) {
      const ctx = mask.getContext("2d");
      ctx?.clearRect(0, 0, mask.width, mask.height);
    }
  }, []);

  const restart = useCallback(() => {
    resetAnimation();
    setPlayKey((k) => k + 1);
  }, [resetAnimation]);

  const drawLetterPaint = useCallback(
    (
      targetCtx: CanvasRenderingContext2D,
      canvas: HTMLCanvasElement,
      letter: LetterLayout,
      fit: ReturnType<typeof computeFitTransform>,
      mask?: HTMLCanvasElement,
    ) => {
      const lx = fit.offsetX + letter.x * fit.scale;
      const ly = fit.offsetY + letter.y * fit.scale;
      const lw = letter.width * fit.scale;
      const lh = letter.height * fit.scale;

      const layer = document.createElement("canvas");
      layer.width = canvas.width;
      layer.height = canvas.height;
      const lctx = layer.getContext("2d")!;

      lctx.shadowColor = shadowColor;
      lctx.shadowBlur = 10 * fit.scale;
      lctx.shadowOffsetY = 4 * fit.scale;
      lctx.drawImage(letter.image, lx, ly, lw, lh);

      lctx.shadowBlur = 0;
      lctx.globalCompositeOperation = "source-atop";
      lctx.fillStyle = theme === "dark" ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.05)";
      lctx.fillRect(lx, ly, lw, lh);

      if (mask) {
        lctx.globalCompositeOperation = "destination-in";
        lctx.drawImage(mask, 0, 0);
      }

      targetCtx.drawImage(layer, 0, 0);
    },
    [shadowColor, theme],
  );

  const drawSceneBackground = useCallback(
    (bgCtx: CanvasRenderingContext2D, bgCanvas: HTMLCanvasElement) => {
      bgCtx.fillStyle = bgColor;
      bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

      const glow = bgCtx.createRadialGradient(
        bgCanvas.width * 0.46,
        bgCanvas.height * 0.42,
        0,
        bgCanvas.width * 0.5,
        bgCanvas.height * 0.45,
        Math.max(bgCanvas.width, bgCanvas.height) * 0.72,
      );
      if (theme === "dark") {
        glow.addColorStop(0, "rgba(255,255,255,0.08)");
        glow.addColorStop(0.5, "rgba(255,255,255,0.02)");
        glow.addColorStop(1, "rgba(0,0,0,0.58)");
      } else {
        glow.addColorStop(0, "rgba(0,0,0,0.035)");
        glow.addColorStop(0.6, "rgba(0,0,0,0.01)");
        glow.addColorStop(1, "rgba(0,0,0,0.08)");
      }
      bgCtx.fillStyle = glow;
      bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

      bgCtx.globalAlpha = theme === "dark" ? 0.08 : 0.045;
      bgCtx.fillStyle = theme === "dark" ? "#ffffff" : "#000000";
      const grain = Math.min(260, Math.floor((bgCanvas.width * bgCanvas.height) / 8000));
      for (let i = 0; i < grain; i++) {
        bgCtx.fillRect((i * 137.5) % bgCanvas.width, (i * 79.3) % bgCanvas.height, 1, 1);
      }
      bgCtx.globalAlpha = 1;

      const vignette = bgCtx.createRadialGradient(
        bgCanvas.width * 0.5,
        bgCanvas.height * 0.48,
        Math.min(bgCanvas.width, bgCanvas.height) * 0.2,
        bgCanvas.width * 0.5,
        bgCanvas.height * 0.5,
        Math.max(bgCanvas.width, bgCanvas.height) * 0.85,
      );
      vignette.addColorStop(0, "rgba(0,0,0,0)");
      vignette.addColorStop(1, theme === "dark" ? "rgba(0,0,0,0.55)" : "rgba(0,0,0,0.12)");
      bgCtx.fillStyle = vignette;
      bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

      const floor = bgCtx.createLinearGradient(0, bgCanvas.height * 0.72, 0, bgCanvas.height);
      floor.addColorStop(0, "rgba(0,0,0,0)");
      floor.addColorStop(1, theme === "dark" ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)");
      bgCtx.fillStyle = floor;
      bgCtx.fillRect(0, bgCanvas.height * 0.65, bgCanvas.width, bgCanvas.height * 0.35);
    },
    [bgColor, theme],
  );

  const drawCompositeFrame = useCallback(
    (letterIndex: number, maskCanvas?: HTMLCanvasElement | null) => {
      const bgCanvas = bgCanvasRef.current;
      const canvas = canvasRef.current;
      const accumulated = accumulatedRef.current;
      if (!bgCanvas || !canvas || !accumulated) return;

      const bgCtx = bgCanvas.getContext("2d");
      const ctx = canvas.getContext("2d");
      if (!bgCtx || !ctx) return;

      const layouts = layoutsRef.current;
      const fit = fitRef.current;

      drawSceneBackground(bgCtx, bgCanvas);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(accumulated, 0, 0);

      if (letterIndex < layouts.length) {
        drawLetterPaint(ctx, canvas, layouts[letterIndex], fit, maskCanvas ?? undefined);
      }

      updateAndDrawParticles(particlesRef.current, ctx, 1 / 60, particleColor);
    },
    [drawLetterPaint, drawSceneBackground, particleColor],
  );

  const repaintAccumulated = useCallback(
    (throughIndex: number) => {
      const acc = accumulatedRef.current;
      const canvas = canvasRef.current;
      if (!acc || !canvas) return;
      const accCtx = acc.getContext("2d");
      if (!accCtx) return;

      accCtx.clearRect(0, 0, acc.width, acc.height);
      const layouts = layoutsRef.current;
      const fit = fitRef.current;
      for (let i = 0; i < throughIndex && i < layouts.length; i++) {
        drawLetterPaint(accCtx, canvas, layouts[i], fit);
      }
    },
    [drawLetterPaint],
  );

  const refreshThemeVisuals = useCallback(() => {
    const maskCanvas = maskCanvasRef.current;
    const completed = letterIndexRef.current;
    const layouts = layoutsRef.current;

    repaintAccumulated(completed);

    if (phaseRef.current === "spray" && completed < layouts.length && maskCanvas) {
      const maskCtx = maskCanvas.getContext("2d");
      maskCtx?.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
      lastStampIdxRef.current = -1;

      const letter = layouts[completed];
      const progress = letterProgressRef.current;
      if (progress > 0 && letter.pathPoints.length >= 2) {
        const fit = fitRef.current;
        const pts = letter.pathPoints;
        const endIdx = Math.max(1, Math.floor(progress * (pts.length - 1)));
        const splatR = Math.max(5, 9 * fit.scale);

        for (let i = 0; i <= endIdx; i++) {
          const canvasPt = toCanvasPoint(letter, pts[i], fit);
          const prev = pts[Math.max(0, i - 1)];
          const angle = Math.atan2(pts[i].y - prev.y, pts[i].x - prev.x);
          sprayStamp(maskCtx!, canvasPt.x, canvasPt.y, splatR, paintColor, angle, 0.9);
        }
        lastStampIdxRef.current = endIdx;
      }
    }

    drawCompositeFrame(completed, maskCanvas);
  }, [drawCompositeFrame, paintColor, repaintAccumulated]);

  const paintColorRef = useRef(paintColor);
  const particleColorRef = useRef(particleColor);
  const drawCompositeFrameRef = useRef(drawCompositeFrame);
  const drawLetterPaintRef = useRef(drawLetterPaint);
  const drawSceneBackgroundRef = useRef(drawSceneBackground);
  paintColorRef.current = paintColor;
  particleColorRef.current = particleColor;
  drawCompositeFrameRef.current = drawCompositeFrame;
  drawLetterPaintRef.current = drawLetterPaint;
  drawSceneBackgroundRef.current = drawSceneBackground;

  const applyResponsiveLayout = useCallback(() => {
    const container = containerRef.current;
    const bgCanvas = bgCanvasRef.current;
    const canvas = canvasRef.current;
    if (!container || !bgCanvas || !canvas || preparedRef.current.length === 0) return;

    const rect = container.getBoundingClientRect();
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    viewportRef.current = { w: cssW, h: cssH };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dprRef.current = dpr;

    const nextW = Math.floor(cssW * dpr);
    const nextH = Math.floor(cssH * dpr);

    for (const c of [bgCanvas, canvas]) {
      if (c.width !== nextW || c.height !== nextH) {
        c.width = nextW;
        c.height = nextH;
      }
      c.style.width = `${cssW}px`;
      c.style.height = `${cssH}px`;
    }

    if (!maskCanvasRef.current) maskCanvasRef.current = document.createElement("canvas");
    if (!accumulatedRef.current) accumulatedRef.current = document.createElement("canvas");
    if (maskCanvasRef.current.width !== nextW || maskCanvasRef.current.height !== nextH) {
      maskCanvasRef.current.width = nextW;
      maskCanvasRef.current.height = nextH;
    }
    if (accumulatedRef.current.width !== nextW || accumulatedRef.current.height !== nextH) {
      accumulatedRef.current.width = nextW;
      accumulatedRef.current.height = nextH;
    }

    const gap = getLetterGap(cssW);
    const { layouts, contentW, contentH } = pickLayout(
      preparedRef.current,
      cssW,
      gap,
      UNDERGROUND_BREAK,
    );
    layoutsRef.current = layouts;
    contentSizeRef.current = { w: contentW, h: contentH };

    const padding = getResponsivePadding(cssW, cssH) * dpr;
    fitRef.current = computeFitTransform(contentW, contentH, canvas.width, canvas.height, padding);

    const scale = fitRef.current.scale * dpr;
    const nextCanSize = Math.max(28, Math.min(72, scale * 52));
    canScaleRef.current = nextCanSize;
    if (Math.abs(nextCanSize - canSize) > 1) setCanSize(nextCanSize);

    const fit = fitRef.current;
    const cx = (fit.offsetX + (contentW * fit.scale) / 2) / dpr;
    const cy = (fit.offsetY + (contentH * fit.scale) / 2) / dpr;
    canX.set(cx);
    canY.set(cy - nextCanSize * 0.85);

    const completed = letterIndexRef.current;
    repaintAccumulated(completed);

    const bgCtx = bgCanvas.getContext("2d");
    if (bgCtx) {
      drawSceneBackground(bgCtx, bgCanvas);
    }
  }, [repaintAccumulated, drawSceneBackground, canX, canY]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const prepared = await Promise.all(
        UNDERGROUND_RADIO_LETTERS.map(({ char, svg }) =>
          prepareLetter(char, svg, BASE_LETTER_HEIGHT, paintColor),
        ),
      );
      if (cancelled) return;

      preparedRef.current = prepared;
      if (readyRef.current) {
        applyResponsiveLayout();
        refreshThemeVisuals();
      } else {
        setReady(true);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [paintColor, applyResponsiveLayout, refreshThemeVisuals]);

  useEffect(() => {
    if (!ready) return;
    const bgCanvas = bgCanvasRef.current;
    const bgCtx = bgCanvas?.getContext("2d");
    if (bgCanvas && bgCtx) {
      drawSceneBackground(bgCtx, bgCanvas);
    }
  }, [theme, ready, drawSceneBackground]);

  useEffect(() => {
    if (!ready) return;
    resetAnimation();
    applyResponsiveLayout();
  }, [ready, playKey, resetAnimation, applyResponsiveLayout]);

  useEffect(() => {
    if (!ready || !autoPlay) return;

    const bgCanvas = bgCanvasRef.current;
    const canvas = canvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    const accumulated = accumulatedRef.current;
    if (!bgCanvas || !canvas || !maskCanvas || !accumulated) return;

    const bgCtx = bgCanvas.getContext("2d");
    const ctx = canvas.getContext("2d");
    const maskCtx = maskCanvas.getContext("2d");
    if (!bgCtx || !ctx || !maskCtx) return;

    const layouts = layoutsRef.current;
    const totalLetters = layouts.length;
    const dpr = dprRef.current;

    const paintLetterToAccumulated = (index: number) => {
      const letter = layouts[index];
      const accCtx = accumulated.getContext("2d");
      if (!accCtx) return;
      drawLetterPaintRef.current(accCtx, canvas, letter, fitRef.current);
    };

    const clearMask = () => {
      maskCtx.clearRect(0, 0, maskCanvas.width, maskCanvas.height);
    };

    const stampAlongPath = (letter: LetterLayout, progress: number) => {
      const fit = fitRef.current;
      const pts = letter.pathPoints;
      if (pts.length < 2) return;

      const endIdx = Math.max(1, Math.floor(progress * (pts.length - 1)));
      const startIdx = Math.max(0, lastStampIdxRef.current + 1);
      const splatR = Math.max(5, 9 * fit.scale);

      for (let i = startIdx; i <= endIdx; i++) {
        const canvasPt = toCanvasPoint(letter, pts[i], fit);
        const prev = pts[Math.max(0, i - 1)];
        const angle = Math.atan2(pts[i].y - prev.y, pts[i].x - prev.x);

        sprayStamp(maskCtx, canvasPt.x, canvasPt.y, splatR, paintColorRef.current, angle, 0.9);

        if (i % 2 === 0) {
          const jitter = splatR * 0.55;
          const ox = ((i * 17) % 11) - 5;
          const oy = ((i * 23) % 11) - 5;
          sprayStamp(
            maskCtx,
            canvasPt.x + (ox / 5) * jitter,
            canvasPt.y + (oy / 5) * jitter,
            splatR * 0.65,
            paintColorRef.current,
            angle,
            0.35,
          );
        }
      }
      lastStampIdxRef.current = endIdx;

      const nozzleIdx = Math.min(endIdx, pts.length - 1);
      const nozzle = toCanvasPoint(letter, pts[nozzleIdx], fit);
      const prev = pts[Math.max(0, nozzleIdx - 1)];
      const nozzleAngle = Math.atan2(
        pts[nozzleIdx].y - prev.y,
        pts[nozzleIdx].x - prev.x,
      );
      canX.set(nozzle.x / dpr);
      canY.set(nozzle.y / dpr);

      spawnSprayParticles(
        particlesRef.current,
        nozzle.x,
        nozzle.y,
        nozzleAngle,
        fit.scale,
        paintColorRef.current,
        Math.floor(5 + progress * 6),
      );
    };

    if (shouldReduceMotion) {
      drawSceneBackgroundRef.current(bgCtx, bgCanvas);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const letter of layouts) {
        drawLetterPaintRef.current(ctx, canvas, letter, fitRef.current);
      }
      phaseRef.current = "done";
      setShowCan(false);
      setShaking(false);
      setSprayActive(false);
      onProgressRef.current?.(100, "done");
      onCompleteRef.current?.();
      return undefined;
    }

    let lastUiEmit = 0;
    let lastReportedPhase: Phase = "idle";

    const tick = (now: number) => {
      if (startTimeRef.current === null) startTimeRef.current = now;
      const elapsed = now - startTimeRef.current;

      let letterProgress = 0;

      if (phaseRef.current === "idle") {
        phaseRef.current = "shake";
        setShaking(true);
        const fit = fitRef.current;
        const cx = (fit.offsetX + (contentSizeRef.current.w * fit.scale) / 2) / dpr;
        const cy = (fit.offsetY + (contentSizeRef.current.h * fit.scale) / 2) / dpr;
        canX.set(cx);
        canY.set(cy - canScaleRef.current * 0.85);
      }

      if (phaseRef.current === "shake") {
        drawCompositeFrameRef.current(0);
        if (elapsed >= shakeDuration) {
          phaseRef.current = "spray";
          setShaking(false);
          setSprayActive(true);
          letterIndexRef.current = 0;
          letterProgressRef.current = 0;
          lastStampIdxRef.current = -1;
          clearMask();
        }
      } else if (phaseRef.current === "spray") {
        const idx = letterIndexRef.current;

        if (idx < totalLetters) {
          const letterStart = shakeDuration + idx * letterDuration;
          letterProgress = Math.min(1, Math.max(0, (elapsed - letterStart) / letterDuration));
          letterProgressRef.current = letterProgress;
          stampAlongPath(layouts[idx], letterProgress);
          drawCompositeFrameRef.current(idx, maskCanvas);

          if (letterProgress >= 1) {
            paintLetterToAccumulated(idx);
            clearMask();
            lastStampIdxRef.current = -1;
            letterProgressRef.current = 0;
            letterIndexRef.current = idx + 1;
          }
        } else {
          phaseRef.current = "done";
          setShowCan(false);
          setSprayActive(false);
          drawCompositeFrameRef.current(totalLetters);
          onCompleteRef.current?.();
          if (loop && loopTimeoutRef.current === null) {
            loopTimeoutRef.current = window.setTimeout(() => {
              loopTimeoutRef.current = null;
              restart();
            }, 2000);
          }
        }
      } else {
        drawCompositeFrameRef.current(totalLetters);
      }

      const progressValue = computeOverallProgress(
        phaseRef.current,
        elapsed,
        shakeDuration,
        letterIndexRef.current,
        letterProgress,
        totalLetters,
      );
      if (
        phaseRef.current !== lastReportedPhase ||
        now - lastUiEmit > 120 ||
        progressValue >= 100
      ) {
        onProgressRef.current?.(progressValue, phaseRef.current);
        lastReportedPhase = phaseRef.current;
        lastUiEmit = now;
      }

      const shouldContinue = phaseRef.current !== "done" || particlesRef.current.length > 0;
      if (shouldContinue) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    drawCompositeFrameRef.current(0);
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (loopTimeoutRef.current !== null) {
        window.clearTimeout(loopTimeoutRef.current);
        loopTimeoutRef.current = null;
      }
    };
  }, [
    ready,
    autoPlay,
    shakeDuration,
    letterDuration,
    loop,
    restart,
    playKey,
    shouldReduceMotion,
    canX,
    canY,
  ]);

  useEffect(() => {
    if (!ready) return;

    const container = containerRef.current;
    if (!container) return;

    let resizeTimer: number | undefined;
    const scheduleLayout = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => applyResponsiveLayout(), 80);
    };

    const ro = new ResizeObserver(scheduleLayout);
    ro.observe(container);

    const onViewportChange = scheduleLayout;
    window.addEventListener("orientationchange", onViewportChange);
    window.visualViewport?.addEventListener("resize", onViewportChange);

    return () => {
      window.clearTimeout(resizeTimer);
      ro.disconnect();
      window.removeEventListener("orientationchange", onViewportChange);
      window.visualViewport?.removeEventListener("resize", onViewportChange);
    };
  }, [ready, applyResponsiveLayout]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    tiltX.set((e.clientX - rect.left) / rect.width - 0.5);
    tiltY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handlePointerLeave = () => {
    tiltX.set(0);
    tiltY.set(0);
  };

  return (
    <div
      ref={containerRef}
      className={`relative h-full min-h-[200px] w-full overflow-hidden ${className}`}
      style={{ backgroundColor: bgColor, ...style }}
      data-theme={theme}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <AmbientSurface theme={theme} />

      {/* Static wall / background — does not tilt */}
      <canvas
        ref={bgCanvasRef}
        className="absolute inset-0 block h-full w-full touch-none"
        aria-hidden
      />

      {/* Logo + spray can only — 3D tilt on pointer move */}
      <motion.div
        className="absolute inset-0"
        style={{
          rotateX: stageRotateX,
          rotateY: stageRotateY,
          transformPerspective: 1400,
          transformStyle: "preserve-3d",
        }}
      >
        <canvas
          ref={canvasRef}
          className="block h-full w-full touch-none"
          style={{ background: "transparent" }}
          aria-label="undergroundradio spray paint animation"
          role="img"
        />

        {showCan && (
          <motion.div
            className="pointer-events-none absolute z-20 -translate-x-[30%] -translate-y-[60%]"
            style={{
              left: canX,
              top: canY,
              filter: "drop-shadow(0 28px 32px rgba(0,0,0,0.5))",
            }}
          >
            <SprayCanMotion3D
              paintColor={paintColor}
              theme={theme}
              size={canSize}
              shaking={shaking}
              spraying={sprayActive}
            />
          </motion.div>
        )}
      </motion.div>

      {!ready && (
        <motion.div
          className="absolute inset-0 z-10 flex items-center justify-center text-sm"
          style={{ color: paintColor }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.45 }}
        >
          Loading...
        </motion.div>
      )}
    </div>
  );
}

export default UndergroundRadioSpray;
