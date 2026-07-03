export interface Point {
  x: number;
  y: number;
}

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function parseViewBox(svg: string): ViewBox {
  const match = svg.match(/viewBox=["']([^"']+)["']/);
  if (!match) {
    const w = Number(svg.match(/width=["']([^"']+)["']/)?.[1] ?? 100);
    const h = Number(svg.match(/height=["']([^"']+)["']/)?.[1] ?? 100);
    return { x: 0, y: 0, w, h };
  }
  const [x, y, w, h] = match[1].split(/\s+/).map(Number);
  return { x: x ?? 0, y: y ?? 0, w: w ?? 100, h: h ?? 100 };
}

/** Recolor SVG fill for light/dark theme. */
export function tintSvg(svg: string, fill: string): string {
  return svg
    .replace(/fill:\s*#fff/gi, `fill: ${fill}`)
    .replace(/fill:\s*#ffffff/gi, `fill: ${fill}`)
    .replace(/fill="#fff"/gi, `fill="${fill}"`);
}

export function svgToImage(svg: string, width: number, height: number): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.width = width;
    img.height = height;
    img.src = url;
  });
}

/**
 * Sample points along the primary <path> in an SVG, transformed to viewBox space.
 */
export function sampleSvgPath(svg: string, samples = 140): Point[] {
  if (typeof document === "undefined") return [];

  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-9999px;top:-9999px;visibility:hidden;";
  host.innerHTML = svg;
  document.body.appendChild(host);

  const svgEl = host.querySelector("svg");
  const path = host.querySelector("path");
  const points: Point[] = [];

  if (svgEl && path) {
    const len = path.getTotalLength();
    const ctm = path.getCTM();
    for (let i = 0; i <= samples; i++) {
      const p = path.getPointAtLength((len * i) / samples);
      if (ctm) {
        const pt = svgEl.createSVGPoint();
        pt.x = p.x;
        pt.y = p.y;
        const t = pt.matrixTransform(ctm);
        points.push({ x: t.x, y: t.y });
      } else {
        points.push({ x: p.x, y: p.y });
      }
    }
  }

  document.body.removeChild(host);
  return points;
}

export interface PreparedLetter {
  char: string;
  image: HTMLImageElement;
  viewBox: ViewBox;
  width: number;
  height: number;
  /** Path points in letter-local pixel space (0..width, 0..height). */
  pathPoints: Point[];
}

export async function prepareLetter(
  char: string,
  svg: string,
  targetHeight: number,
  paintColor: string,
): Promise<PreparedLetter> {
  const tinted = tintSvg(svg, paintColor);
  const viewBox = parseViewBox(tinted);
  const scale = targetHeight / viewBox.h;
  const width = Math.ceil(viewBox.w * scale);
  const height = Math.ceil(viewBox.h * scale);
  const image = await svgToImage(tinted, width, height);

  const rawPoints = sampleSvgPath(tinted, 160);
  const pathPoints = rawPoints.map((p) => ({
    x: (p.x - viewBox.x) * scale,
    y: (p.y - viewBox.y) * scale,
  }));

  return { char, image, viewBox, width, height, pathPoints };
}

export interface LetterLayout extends PreparedLetter {
  x: number;
  y: number;
}

export function layoutLetters(letters: PreparedLetter[], gap: number): LetterLayout[] {
  const maxH = Math.max(...letters.map((l) => l.height), 1);
  let x = 0;
  return letters.map((letter) => {
    const layout: LetterLayout = {
      ...letter,
      x,
      y: (maxH - letter.height) / 2,
    };
    x += letter.width + gap;
    return layout;
  });
}

export interface LayoutResult {
  layouts: LetterLayout[];
  contentW: number;
  contentH: number;
}

/** Single horizontal row — best for wide screens. */
export function layoutLettersRow(letters: PreparedLetter[], gap: number): LayoutResult {
  const layouts = layoutLetters(letters, gap);
  const contentW =
    layouts.length > 0 ? layouts[layouts.length - 1].x + layouts[layouts.length - 1].width : 1;
  const contentH = Math.max(...layouts.map((l) => l.height), 1);
  return { layouts, contentW, contentH };
}

/**
 * Two centered rows — "underground" / "radio" for narrow viewports.
 * `breakAfter` = number of letters on the first line.
 */
export function layoutLettersWrapped(
  letters: PreparedLetter[],
  gap: number,
  breakAfter: number,
): LayoutResult {
  const line1 = letters.slice(0, breakAfter);
  const line2 = letters.slice(breakAfter);
  const row1 = layoutLetters(line1, gap);
  const row2 = layoutLetters(line2, gap);

  const w1 = row1.length ? row1[row1.length - 1].x + row1[row1.length - 1].width : 0;
  const w2 = row2.length ? row2[row2.length - 1].x + row2[row2.length - 1].width : 0;
  const contentW = Math.max(w1, w2, 1);

  const h1 = row1.length ? Math.max(...row1.map((l) => l.height)) : 0;
  const h2 = row2.length ? Math.max(...row2.map((l) => l.height)) : 0;
  const lineGap = Math.max(gap * 2.5, 8);
  const contentH = h1 + (row2.length ? lineGap + h2 : 0);

  const layouts: LetterLayout[] = [
    ...row1.map((letter) => ({
      ...letter,
      x: letter.x + (contentW - w1) / 2,
      y: (h1 - letter.height) / 2,
    })),
    ...row2.map((letter) => ({
      ...letter,
      x: letter.x + (contentW - w2) / 2,
      y: h1 + lineGap + (h2 - letter.height) / 2,
    })),
  ];

  return { layouts, contentW, contentH };
}

/** Pick layout mode from viewport width (CSS pixels). */
export function pickLayout(
  letters: PreparedLetter[],
  viewportWidth: number,
  gap: number,
  breakAfter = 11,
): LayoutResult {
  if (viewportWidth < 960) {
    return layoutLettersWrapped(letters, gap, breakAfter);
  }
  return layoutLettersRow(letters, gap);
}

/** Responsive padding in CSS pixels. */
export function getResponsivePadding(viewportWidth: number, viewportHeight: number) {
  const edge = Math.min(viewportWidth, viewportHeight);
  return Math.max(12, Math.min(48, edge * 0.04));
}

export function computeFitTransform(
  contentW: number,
  contentH: number,
  containerW: number,
  containerH: number,
  padding: number,
) {
  const availW = Math.max(1, containerW - padding * 2);
  const availH = Math.max(1, containerH - padding * 2);
  const scale = Math.min(availW / contentW, availH / contentH);
  const drawW = contentW * scale;
  const drawH = contentH * scale;
  const offsetX = (containerW - drawW) / 2;
  const offsetY = (containerH - drawH) / 2;
  return { scale, offsetX, offsetY, drawW, drawH };
}

/** Map letter-local point to canvas coordinates. */
export function toCanvasPoint(
  letter: LetterLayout,
  point: Point,
  fit: ReturnType<typeof computeFitTransform>,
): Point {
  return {
    x: fit.offsetX + (letter.x + point.x) * fit.scale,
    y: fit.offsetY + (letter.y + point.y) * fit.scale,
  };
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  size: number;
  alpha: number;
}

/** Single aerosol speckle. */
export function drawSprayDot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  color: string,
) {
  const rgb = hexToRgb(color);
  ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${alpha})`;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Realistic spray stamp: many fine dots in a soft cloud + a tight core.
 * `angle` points in the direction the can is moving (radians).
 */
export function sprayStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  angle = 0,
  intensity = 1,
) {
  const rgb = hexToRgb(color);
  const speckles = Math.floor(10 + intensity * 14);

  for (let i = 0; i < speckles; i++) {
    const t = Math.random();
    const spread = radius * (0.25 + t * 0.95);
    const a = angle + (Math.random() - 0.5) * 1.35;
    const dist = Math.random() * spread;
    const px = x + Math.cos(a) * dist * 0.55 + (Math.random() - 0.5) * radius * 0.35;
    const py = y + Math.sin(a) * dist * 0.55 + (Math.random() - 0.5) * radius * 0.35;
    const r = (Math.random() * 1.1 + 0.25) * Math.max(0.6, radius * 0.08);
    const alpha = (Math.random() * 0.35 + 0.12) * intensity;
    drawSprayDot(ctx, px, py, r, alpha, color);
  }

  const core = ctx.createRadialGradient(x, y, 0, x, y, radius * 0.45);
  core.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},${0.55 * intensity})`);
  core.addColorStop(0.45, `rgba(${rgb.r},${rgb.g},${rgb.b},${0.22 * intensity})`);
  core.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

/** @deprecated use sprayStamp */
export function drawSpraySplat(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha = 1,
  color = "#ffffff",
) {
  sprayStamp(ctx, x, y, radius, color, 0, alpha);
}

/** Smooth ease-out for spray progress — fast start, soft landing. */
export function easeSprayProgress(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return 1 - (1 - c) ** 2.4;
}

/**
 * Paint a reveal mask for the current letter: thick path stroke + bloom at the
 * spray head so the letter visibly grows along the graffiti path each frame.
 */
export function drawLetterProgressMask(
  maskCtx: CanvasRenderingContext2D,
  letter: LetterLayout,
  fit: ReturnType<typeof computeFitTransform>,
  progress: number,
  paintColor: string,
) {
  const pts = letter.pathPoints;
  const clamped = easeSprayProgress(progress);

  if (pts.length < 2) {
    const lx = fit.offsetX + letter.x * fit.scale;
    const ly = fit.offsetY + letter.y * fit.scale;
    const lw = letter.width * fit.scale;
    const lh = letter.height * fit.scale;
    maskCtx.save();
    maskCtx.globalAlpha = clamped;
    maskCtx.fillStyle = "#ffffff";
    maskCtx.fillRect(lx, ly, lw, lh);
    maskCtx.restore();
    return;
  }

  const endIdx = Math.max(1, Math.floor(clamped * (pts.length - 1)));
  const strokeW = Math.max(36, 54 * fit.scale);

  maskCtx.save();
  maskCtx.lineCap = "round";
  maskCtx.lineJoin = "round";

  maskCtx.strokeStyle = "#ffffff";
  maskCtx.lineWidth = strokeW * 1.65;
  maskCtx.globalAlpha = 0.28;
  maskCtx.beginPath();
  const first = toCanvasPoint(letter, pts[0], fit);
  maskCtx.moveTo(first.x, first.y);
  for (let i = 1; i <= endIdx; i++) {
    const p = toCanvasPoint(letter, pts[i], fit);
    maskCtx.lineTo(p.x, p.y);
  }
  maskCtx.stroke();

  maskCtx.lineWidth = strokeW;
  maskCtx.globalAlpha = 0.98;
  maskCtx.beginPath();
  maskCtx.moveTo(first.x, first.y);
  for (let i = 1; i <= endIdx; i++) {
    const p = toCanvasPoint(letter, pts[i], fit);
    maskCtx.lineTo(p.x, p.y);
  }
  maskCtx.stroke();

  const head = toCanvasPoint(letter, pts[endIdx], fit);
  const bloom = maskCtx.createRadialGradient(head.x, head.y, 0, head.x, head.y, strokeW * 1.2);
  bloom.addColorStop(0, "rgba(255,255,255,1)");
  bloom.addColorStop(0.4, "rgba(255,255,255,0.65)");
  bloom.addColorStop(0.75, "rgba(255,255,255,0.2)");
  bloom.addColorStop(1, "rgba(255,255,255,0)");
  maskCtx.fillStyle = bloom;
  maskCtx.beginPath();
  maskCtx.arc(head.x, head.y, strokeW * 1.2, 0, Math.PI * 2);
  maskCtx.fill();

  if (clamped > 0.55) {
    const lx = fit.offsetX + letter.x * fit.scale;
    const ly = fit.offsetY + letter.y * fit.scale;
    const lw = letter.width * fit.scale;
    const lh = letter.height * fit.scale;
    maskCtx.globalAlpha = Math.min(1, (clamped - 0.55) / 0.45);
    maskCtx.fillStyle = "#ffffff";
    maskCtx.fillRect(lx, ly, lw, lh);
  }
  maskCtx.restore();

  const splatR = Math.max(10, 18 * fit.scale);
  const startIdx = Math.max(0, endIdx - 14);
  for (let i = startIdx; i <= endIdx; i++) {
    const canvasPt = toCanvasPoint(letter, pts[i], fit);
    const prev = pts[Math.max(0, i - 1)];
    const angle = Math.atan2(pts[i].y - prev.y, pts[i].x - prev.x);
    sprayStamp(maskCtx, canvasPt.x, canvasPt.y, splatR, paintColor, angle, 0.72);
  }
}

export function spawnSprayParticles(
  pool: Particle[],
  x: number,
  y: number,
  angle: number,
  scale: number,
  color: string,
  count: number,
) {
  for (let i = 0; i < count; i++) {
    const spread = (Math.random() - 0.5) * 1.35;
    const speed = (Math.random() * 3.2 + 1.1) * scale;
    const dir = angle + spread;
    pool.push({
      x: x + (Math.random() - 0.5) * 10 * scale,
      y: y + (Math.random() - 0.5) * 10 * scale,
      vx: Math.cos(dir) * speed,
      vy: Math.sin(dir) * speed + Math.random() * 0.8 * scale,
      life: Math.random() * 0.5 + 0.2,
      size: (Math.random() * 2.2 + 0.5) * scale,
      alpha: Math.random() * 0.55 + 0.3,
    });
  }
}

export function updateAndDrawParticles(
  particles: Particle[],
  ctx: CanvasRenderingContext2D,
  dt: number,
  color: string,
  theme: "dark" | "light" = "dark",
) {
  const rgb = hexToRgb(color);
  const cap = 520;
  if (particles.length > cap) particles.splice(0, particles.length - cap);

  ctx.save();
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx * dt * 58;
    p.y += p.vy * dt * 58;
    p.vy += dt * 14 * p.size;
    p.vx *= 1 - dt * 0.8;
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    const a = Math.min(1, p.life * 2.8) * p.alpha;
    const glowR = p.size * (theme === "dark" ? 4.2 : 3.2);
    const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, glowR);
    glow.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},${a * 0.45})`);
    glow.addColorStop(0.45, `rgba(${rgb.r},${rgb.g},${rgb.b},${a * 0.12})`);
    glow.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, glowR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = `rgba(${rgb.r},${rgb.g},${rgb.b},${Math.min(1, a * 1.15)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

function hexToRgb(color: string) {
  const normalized = color.replace("#", "");
  const value =
    normalized.length === 3
      ? normalized
          .split("")
          .map((char) => char + char)
          .join("")
      : normalized;
  const n = Number.parseInt(value, 16);
  if (Number.isNaN(n)) return { r: 255, g: 255, b: 255 };
  return {
    r: (n >> 16) & 255,
    g: (n >> 8) & 255,
    b: n & 255,
  };
}
