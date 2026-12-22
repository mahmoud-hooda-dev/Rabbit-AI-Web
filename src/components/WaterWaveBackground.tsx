import React, { useEffect, useRef } from 'react';

interface WaterWaveBackgroundProps {
  isDark: boolean;
  isRevealed: boolean;
  isChatActive?: boolean;
  paused?: boolean;
}

interface FloatingSpeck {
  nx: number;
  ny: number;
  r: number;
  speed: number;
  phase: number;
  tint: 'cyan' | 'violet' | 'neutral';
}

const SPECKS: FloatingSpeck[] = [
  { nx: 0.14, ny: 0.72, r: 2.3, speed: 0.42, phase: 0.4, tint: 'cyan' },
  { nx: 0.85, ny: 0.68, r: 2.7, speed: 0.36, phase: 1.9, tint: 'violet' },
  { nx: 0.24, ny: 0.86, r: 2.1, speed: 0.38, phase: 3.1, tint: 'cyan' },
  { nx: 0.76, ny: 0.84, r: 2.5, speed: 0.44, phase: 4.4, tint: 'violet' },
  { nx: 0.48, ny: 0.90, r: 1.9, speed: 0.31, phase: 2.5, tint: 'neutral' },
  { nx: 0.92, ny: 0.56, r: 2.0, speed: 0.33, phase: 5.2, tint: 'violet' },
  { nx: 0.08, ny: 0.58, r: 2.0, speed: 0.40, phase: 0.9, tint: 'cyan' },
  { nx: 0.63, ny: 0.78, r: 2.2, speed: 0.35, phase: 2.1, tint: 'cyan' },
];

/**
 * S24 Ultra-inspired 60fps layered fluid silk wave ribbons with fine luminous
 * mesh lines in deep charcoal, teal-cyan, and violet-plum.
 *
 * Uses a transparent canvas over the pure #000000 / #ECEEF2 root backdrop so
 * the surge transition (translateY + scale) never shows a hard seam line.
 */
export const WaterWaveBackground: React.FC<WaterWaveBackgroundProps> = ({
  isDark,
  isRevealed,
  isChatActive = false,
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

    const drawGlowWash = (
      cx: number,
      cy: number,
      radius: number,
      innerColor: string,
      midColor: string
    ) => {
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.5, midColor);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();
    };

    const sampleRibbonY = (
      u: number,
      baseY: number,
      amp: number,
      t: number,
      phase: number,
      freq: number,
      tilt: number
    ) => {
      const envelope = 0.55 + 0.45 * Math.sin(u * Math.PI);
      const w1 = Math.sin(u * Math.PI * freq + t * 0.85 + phase) * amp;
      const w2 = Math.cos(u * Math.PI * (freq * 1.45) - t * 0.58 + phase * 1.3) * (amp * 0.48);
      const w3 = Math.sin(u * Math.PI * 2.2 + t * 0.35 - phase * 0.7) * (amp * 0.28);
      return baseY + (u - 0.5) * tilt + (w1 + w2 + w3) * envelope;
    };

    /**
     * Draws a soft horizontal silk ribbon sheet + fine luminous mesh contour lines
     * spanning cleanly edge-to-edge across the lower half of the viewport.
     */
    const drawSilkRibbon = (
      baseY: number,
      amp: number,
      t: number,
      phase: number,
      freq: number,
      tilt: number,
      fillGrad: CanvasGradient,
      meshStroke: string,
      rimStroke: string,
      meshCount: number
    ) => {
      const steps = 64;

      // Filled silk body
      ctx.beginPath();
      ctx.moveTo(-24, height + 48);
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = -24 + u * (width + 48);
        const y = sampleRibbonY(u, baseY, amp, t, phase, freq, tilt);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width + 24, height + 48);
      ctx.closePath();
      ctx.fillStyle = fillGrad;
      ctx.fill();

      // Fine luminous silk mesh lines nested beneath the crest
      ctx.strokeStyle = meshStroke;
      ctx.lineWidth = 0.9;
      for (let m = 1; m <= meshCount; m++) {
        const offset = m * (amp * 0.24);
        ctx.beginPath();
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = -24 + u * (width + 48);
          const pinch = Math.sin(u * Math.PI * 1.5 + t * 0.4 + phase + m * 0.35) * 4;
          const y =
            sampleRibbonY(u, baseY + offset + pinch, amp * (1 - m * 0.06), t, phase + m * 0.14, freq, tilt);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Razor-sharp specular crest line
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = -24 + u * (width + 48);
        const y = sampleRibbonY(u, baseY, amp, t, phase, freq, tilt);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = rimStroke;
      ctx.lineWidth = 1.35;
      ctx.stroke();
    };

    const renderFrame = (timeMs: number) => {
      const t = timeMs * 0.001;
      const dark = isDarkRef.current;

      ctx.clearRect(0, 0, width, height);

      const minDim = Math.min(width, height);
      const isPortrait = height > width;
      const amp = Math.max(20, Math.min(54, minDim * (isPortrait ? 0.075 : 0.065)));

      // Localized teal-cyan & violet-plum ambient glow pockets behind the silk waves
      if (dark) {
        drawGlowWash(
          width * (0.22 + Math.sin(t * 0.28) * 0.05),
          height * (0.78 + Math.cos(t * 0.24) * 0.03),
          Math.max(width, height) * 0.38,
          'rgba(20, 184, 166, 0.26)',
          'rgba(13, 148, 136, 0.09)'
        );
        drawGlowWash(
          width * (0.78 + Math.cos(t * 0.26) * 0.05),
          height * (0.76 + Math.sin(t * 0.22) * 0.03),
          Math.max(width, height) * 0.40,
          'rgba(139, 92, 246, 0.26)',
          'rgba(109, 40, 217, 0.09)'
        );
        drawGlowWash(
          width * (0.52 + Math.sin(t * 0.19) * 0.06),
          height * (0.90 + Math.cos(t * 0.21) * 0.02),
          Math.max(width, height) * 0.34,
          'rgba(56, 189, 248, 0.16)',
          'rgba(88, 28, 135, 0.07)'
        );
      } else {
        drawGlowWash(
          width * (0.22 + Math.sin(t * 0.28) * 0.05),
          height * (0.78 + Math.cos(t * 0.24) * 0.03),
          Math.max(width, height) * 0.38,
          'rgba(20, 184, 166, 0.18)',
          'rgba(20, 184, 166, 0.06)'
        );
        drawGlowWash(
          width * (0.78 + Math.cos(t * 0.26) * 0.05),
          height * (0.76 + Math.sin(t * 0.22) * 0.03),
          Math.max(width, height) * 0.40,
          'rgba(147, 51, 234, 0.16)',
          'rgba(147, 51, 234, 0.05)'
        );
      }

      // Layer 1: Deep Charcoal & Plum back silk wave
      const g1 = ctx.createLinearGradient(0, height * 0.45, width, height);
      if (dark) {
        g1.addColorStop(0, 'rgba(24, 24, 28, 0.56)');
        g1.addColorStop(0.5, 'rgba(32, 22, 44, 0.42)');
        g1.addColorStop(1, 'rgba(14, 14, 16, 0.72)');
      } else {
        g1.addColorStop(0, 'rgba(200, 208, 218, 0.45)');
        g1.addColorStop(0.5, 'rgba(216, 206, 230, 0.38)');
        g1.addColorStop(1, 'rgba(228, 231, 236, 0.58)');
      }
      drawSilkRibbon(
        height * 0.64,
        amp * 1.15,
        t,
        0.0,
        2.1,
        -height * 0.06,
        g1,
        dark ? 'rgba(167, 139, 250, 0.11)' : 'rgba(109, 40, 217, 0.08)',
        dark ? 'rgba(196, 181, 253, 0.28)' : 'rgba(124, 58, 237, 0.18)',
        5
      );

      // Layer 2: Teal-Cyan mid silk wave
      const g2 = ctx.createLinearGradient(0, height * 0.55, width, height);
      if (dark) {
        g2.addColorStop(0, 'rgba(15, 118, 110, 0.26)');
        g2.addColorStop(0.45, 'rgba(20, 22, 26, 0.48)');
        g2.addColorStop(1, 'rgba(88, 28, 135, 0.26)');
      } else {
        g2.addColorStop(0, 'rgba(20, 184, 166, 0.18)');
        g2.addColorStop(0.5, 'rgba(240, 243, 247, 0.46)');
        g2.addColorStop(1, 'rgba(168, 85, 247, 0.16)');
      }
      drawSilkRibbon(
        height * 0.72,
        amp * 0.96,
        t * 1.08,
        1.8,
        2.6,
        height * 0.05,
        g2,
        dark ? 'rgba(45, 212, 191, 0.15)' : 'rgba(13, 148, 136, 0.11)',
        dark ? 'rgba(94, 234, 212, 0.36)' : 'rgba(20, 184, 166, 0.26)',
        6
      );

      // Layer 3: Foreground Deep Charcoal & Violet-Plum luminous wave crest
      const g3 = ctx.createLinearGradient(width, height * 0.62, 0, height);
      if (dark) {
        g3.addColorStop(0, 'rgba(139, 92, 246, 0.24)');
        g3.addColorStop(0.5, 'rgba(18, 18, 22, 0.62)');
        g3.addColorStop(1, 'rgba(45, 212, 191, 0.22)');
      } else {
        g3.addColorStop(0, 'rgba(147, 51, 234, 0.15)');
        g3.addColorStop(0.5, 'rgba(255, 255, 255, 0.45)');
        g3.addColorStop(1, 'rgba(20, 184, 166, 0.15)');
      }
      drawSilkRibbon(
        height * 0.80,
        amp * 0.82,
        t * 0.92,
        3.4,
        3.0,
        -height * 0.04,
        g3,
        dark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(20, 21, 23, 0.06)',
        dark ? 'rgba(233, 213, 255, 0.30)' : 'rgba(255, 255, 255, 0.78)',
        4
      );

      // Ambient floating bokeh specks rising within the silk aura
      for (const s of SPECKS) {
        const px = s.nx * width + Math.sin(t * s.speed + s.phase) * 14;
        const py = s.ny * height + Math.cos(t * (s.speed * 0.85) + s.phase) * 12;
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.1 + s.phase);
        const alpha = (dark ? 0.32 : 0.18) * pulse;
        if (s.tint === 'cyan') {
          ctx.fillStyle = `rgba(45, 212, 191, ${alpha.toFixed(3)})`;
        } else if (s.tint === 'violet') {
          ctx.fillStyle = `rgba(167, 139, 250, ${alpha.toFixed(3)})`;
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

  // Clear cleanly when paused (e.g., while viewing opaque live map)
  useEffect(() => {
    if (!paused) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  }, [isDark, paused]);

  const targetTransform = isChatActive
    ? 'translateY(0%) scale(1.25)'
    : 'translateY(38%) scale(0.95)';
  const targetOpacity = !isRevealed ? 0 : isChatActive ? 0.9 : 0.35;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none will-change-transform origin-bottom"
      style={{
        zIndex: 0,
        pointerEvents: 'none',
        transform: targetTransform,
        opacity: targetOpacity,
        transition:
          'transform 850ms cubic-bezier(0.22, 1, 0.36, 1), opacity 850ms ease',
      }}
    />
  );
};
