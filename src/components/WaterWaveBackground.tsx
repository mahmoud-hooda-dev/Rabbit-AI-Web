import React, { useEffect, useRef } from 'react';

interface WaterWaveBackgroundProps {
  isDark: boolean;
  isRevealed: boolean;
  paused?: boolean;
}

interface FloatingSpeck {
  nx: number;
  ny: number;
  r: number;
  speed: number;
  phase: number;
  tint: 'cyan' | 'purple' | 'neutral';
}

const SPECKS: FloatingSpeck[] = [
  { nx: 0.14, ny: 0.24, r: 2.6, speed: 0.42, phase: 0.4, tint: 'cyan' },
  { nx: 0.84, ny: 0.22, r: 3.1, speed: 0.36, phase: 1.9, tint: 'purple' },
  { nx: 0.19, ny: 0.78, r: 2.4, speed: 0.38, phase: 3.1, tint: 'cyan' },
  { nx: 0.81, ny: 0.76, r: 2.8, speed: 0.44, phase: 4.4, tint: 'purple' },
  { nx: 0.08, ny: 0.52, r: 1.9, speed: 0.31, phase: 2.5, tint: 'neutral' },
  { nx: 0.92, ny: 0.48, r: 2.1, speed: 0.33, phase: 5.2, tint: 'neutral' },
  { nx: 0.29, ny: 0.14, r: 2.0, speed: 0.40, phase: 0.9, tint: 'neutral' },
  { nx: 0.72, ny: 0.87, r: 2.2, speed: 0.35, phase: 2.1, tint: 'cyan' },
];

/**
 * Minimalist 60fps flowing water-wave light ribbons inspired by organic
 * translucent charcoal contours with delicate cyan-to-purple edge washes.
 * Leaves the center pure OLED #000000 (dark) or #ECEEF2 (light) with zero blue tint.
 */
export const WaterWaveBackground: React.FC<WaterWaveBackgroundProps> = ({
  isDark,
  isRevealed,
  paused = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDarkRef = useRef(isDark);

  useEffect(() => {
    isDarkRef.current = isDark;
  }, [isDark]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId: number | null = null;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let isPageHidden = document.hidden;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    /**
     * Draws a soft closed organic ribbon wave anchored to a viewport corner/edge
     * with smooth undulating sinusoidal contours and a hairline specular rim.
     */
    const drawCornerRibbon = (
      corner: 'tl' | 'tr' | 'bl' | 'br',
      reachX: number,
      reachY: number,
      t: number,
      phase: number,
      amp: number,
      fillStyle: CanvasGradient | string,
      strokeStyle: string,
      strokeWidth: number
    ) => {
      const steps = 36;
      const sx = corner === 'tl' || corner === 'bl' ? 0 : width;
      const sy = corner === 'tl' || corner === 'tr' ? 0 : height;
      const dirX = corner === 'tl' || corner === 'bl' ? 1 : -1;
      const dirY = corner === 'tl' || corner === 'tr' ? 1 : -1;

      ctx.beginPath();
      ctx.moveTo(sx, sy);

      // Anchor point along the horizontal edge
      const startX = sx + dirX * reachX;
      ctx.lineTo(startX, sy);

      // Undulating arc sweeping smoothly toward the vertical edge
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const theta = u * (Math.PI / 2);

        const wave1 = Math.sin(u * Math.PI * 3 + t * 0.58 + phase) * amp;
        const wave2 = Math.cos(u * Math.PI * 2 - t * 0.42 + phase * 1.4) * (amp * 0.55);
        const ripple = (wave1 + wave2) * Math.sin(u * Math.PI);

        const px = sx + dirX * (Math.cos(theta) * reachX + ripple * 0.9);
        const py = sy + dirY * (Math.sin(theta) * reachY + ripple * 0.9);
        ctx.lineTo(px, py);
      }

      ctx.lineTo(sx, sy + dirY * reachY);
      ctx.closePath();

      ctx.fillStyle = fillStyle;
      ctx.fill();

      // Re-stroke strictly the curved inner water contour for razor-sharp edge sheen
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const theta = u * (Math.PI / 2);
        const wave1 = Math.sin(u * Math.PI * 3 + t * 0.58 + phase) * amp;
        const wave2 = Math.cos(u * Math.PI * 2 - t * 0.42 + phase * 1.4) * (amp * 0.55);
        const ripple = (wave1 + wave2) * Math.sin(u * Math.PI);

        const px = sx + dirX * (Math.cos(theta) * reachX + ripple * 0.9);
        const py = sy + dirY * (Math.sin(theta) * reachY + ripple * 0.9);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    };

    const drawGlowWash = (
      cx: number,
      cy: number,
      radius: number,
      colorInner: string
    ) => {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, colorInner);
      grad.addColorStop(0.55, colorInner.replace(/[\d.]+\)$/, '0.04)'));
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const renderFrame = (timeMs: number) => {
      const t = timeMs * 0.001;
      const dark = isDarkRef.current;

      // Pure OLED #000000 (Dark) or soft light mist #ECEEF2 (Light)
      ctx.fillStyle = dark ? '#000000' : '#ECEEF2';
      ctx.fillRect(0, 0, width, height);

      // Responsive scaling across Phone (portrait), Tablet (landscape/split), and Desktop
      const minDim = Math.min(width, height);
      const isPortrait = height > width;
      const amp = Math.max(12, Math.min(28, minDim * 0.036));
      const scaleX = isPortrait ? 0.58 : 0.34;
      const scaleY = isPortrait ? 0.34 : 0.52;

      const rx = width * scaleX;
      const ry = height * scaleY;

      // Subtle localized cyan-to-purple translucent light washes along the outer folds
      // (strictly framing the outer edges so the center stays pure #000000 / #ECEEF2)
      if (dark) {
        drawGlowWash(
          width * (0.20 + Math.sin(t * 0.28) * 0.03),
          height * (0.16 + Math.cos(t * 0.24) * 0.02),
          minDim * 0.42,
          'rgba(45, 212, 191, 0.14)'
        );
        drawGlowWash(
          width * (0.82 + Math.cos(t * 0.26) * 0.03),
          height * (0.18 + Math.sin(t * 0.22) * 0.02),
          minDim * 0.40,
          'rgba(139, 92, 246, 0.13)'
        );
        drawGlowWash(
          width * (0.18 + Math.cos(t * 0.22) * 0.03),
          height * (0.86 + Math.sin(t * 0.27) * 0.02),
          minDim * 0.44,
          'rgba(45, 212, 191, 0.12)'
        );
        drawGlowWash(
          width * (0.82 + Math.sin(t * 0.25) * 0.03),
          height * (0.84 + Math.cos(t * 0.23) * 0.02),
          minDim * 0.46,
          'rgba(168, 85, 247, 0.14)'
        );
      } else {
        drawGlowWash(
          width * (0.20 + Math.sin(t * 0.28) * 0.03),
          height * (0.16 + Math.cos(t * 0.24) * 0.02),
          minDim * 0.42,
          'rgba(20, 184, 166, 0.09)'
        );
        drawGlowWash(
          width * (0.82 + Math.cos(t * 0.26) * 0.03),
          height * (0.18 + Math.sin(t * 0.22) * 0.02),
          minDim * 0.40,
          'rgba(147, 51, 234, 0.08)'
        );
        drawGlowWash(
          width * (0.18 + Math.cos(t * 0.22) * 0.03),
          height * (0.86 + Math.sin(t * 0.27) * 0.02),
          minDim * 0.44,
          'rgba(20, 184, 166, 0.08)'
        );
        drawGlowWash(
          width * (0.82 + Math.sin(t * 0.25) * 0.03),
          height * (0.84 + Math.cos(t * 0.23) * 0.02),
          minDim * 0.46,
          'rgba(147, 51, 234, 0.08)'
        );
      }

      // Layer 1: Outer translucent neutral charcoal / stone ribbons
      const outerFillDark = 'rgba(19, 19, 20, 0.62)';
      const outerFillLight = 'rgba(228, 231, 236, 0.58)';
      const innerFillDark = 'rgba(34, 34, 37, 0.26)';
      const innerFillLight = 'rgba(255, 255, 255, 0.42)';

      const strokeOuter = dark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(20, 21, 23, 0.08)';
      const strokeInner = dark ? 'rgba(255, 255, 255, 0.20)' : 'rgba(255, 255, 255, 0.72)';

      // Top-Left dual contour ribbons
      drawCornerRibbon(
        'tl',
        rx * 1.12,
        ry * 0.92,
        t,
        0.0,
        amp,
        dark ? outerFillDark : outerFillLight,
        strokeOuter,
        1
      );
      drawCornerRibbon(
        'tl',
        rx * 0.84,
        ry * 1.18,
        t,
        1.5,
        amp * 0.85,
        dark ? innerFillDark : innerFillLight,
        strokeInner,
        1
      );

      // Top-Right dual contour ribbons
      drawCornerRibbon(
        'tr',
        rx * 1.05,
        ry * 1.04,
        t,
        2.4,
        amp,
        dark ? outerFillDark : outerFillLight,
        strokeOuter,
        1
      );
      drawCornerRibbon(
        'tr',
        rx * 0.78,
        ry * 0.86,
        t,
        3.8,
        amp * 0.8,
        dark ? innerFillDark : innerFillLight,
        strokeInner,
        1
      );

      // Bottom-Left dual contour ribbons
      drawCornerRibbon(
        'bl',
        rx * 0.95,
        ry * 1.12,
        t,
        4.6,
        amp * 0.95,
        dark ? outerFillDark : outerFillLight,
        strokeOuter,
        1
      );
      drawCornerRibbon(
        'bl',
        rx * 1.18,
        ry * 0.78,
        t,
        0.8,
        amp * 0.78,
        dark ? innerFillDark : innerFillLight,
        strokeInner,
        1
      );

      // Bottom-Right dual contour ribbons
      drawCornerRibbon(
        'br',
        rx * 1.14,
        ry * 1.02,
        t,
        3.2,
        amp,
        dark ? outerFillDark : outerFillLight,
        strokeOuter,
        1
      );
      drawCornerRibbon(
        'br',
        rx * 0.86,
        ry * 1.24,
        t,
        5.1,
        amp * 0.82,
        dark ? innerFillDark : innerFillLight,
        strokeInner,
        1
      );

      // Soft ambient floating bokeh specks near outer folds
      for (const s of SPECKS) {
        const px = s.nx * width + Math.sin(t * s.speed + s.phase) * 10;
        const py = s.ny * height + Math.cos(t * (s.speed * 0.85) + s.phase) * 10;
        const pulse = 0.6 + 0.4 * Math.sin(t * 0.9 + s.phase);
        const alpha = (dark ? 0.22 : 0.14) * pulse;
        if (s.tint === 'cyan') {
          ctx.fillStyle = `rgba(45, 212, 191, ${alpha.toFixed(3)})`;
        } else if (s.tint === 'purple') {
          ctx.fillStyle = `rgba(168, 85, 247, ${alpha.toFixed(3)})`;
        } else {
          ctx.fillStyle = dark
            ? `rgba(255, 255, 255, ${(alpha * 0.65).toFixed(3)})`
            : `rgba(20, 21, 23, ${(alpha * 0.4).toFixed(3)})`;
        }
        ctx.beginPath();
        ctx.arc(px, py, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (now: number) => {
      if (paused || isPageHidden) {
        rafId = null;
        return;
      }
      renderFrame(now);
      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibility = () => {
      isPageHidden = document.hidden;
      if (!isPageHidden && !paused && !prefersReducedMotion && rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    resize();
    renderFrame(performance.now());

    if (!paused && !prefersReducedMotion) {
      rafId = window.requestAnimationFrame(tick);
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [paused]);

  // Re-paint immediately when theme changes while paused/reduced-motion
  useEffect(() => {
    if (!paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = isDark ? '#000000' : '#ECEEF2';
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  }, [isDark, paused]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none select-none transition-opacity duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isRevealed ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
};
