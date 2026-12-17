import React, { useLayoutEffect, useState } from 'react';

export type IntroPhase = 'draw' | 'glide' | 'materialize' | 'idle';

interface StartupIntroOverlayProps {
  phase: IntroPhase;
  runKey: number;
  heroLogoRef: React.RefObject<HTMLDivElement | null>;
}

interface LogoMetrics {
  left: number;
  top: number;
  size: number;
  dx: number;
  dy: number;
}

export const StartupIntroOverlay: React.FC<StartupIntroOverlayProps> = ({
  phase,
  runKey,
  heroLogoRef,
}) => {
  const [metrics, setMetrics] = useState<LogoMetrics>({
    left: 0,
    top: 0,
    size: 48,
    dx: 0,
    dy: 0,
  });

  useLayoutEffect(() => {
    if (phase === 'idle') return;

    const measure = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const el = heroLogoRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const heroCenterX = rect.left + rect.width / 2;
          const heroCenterY = rect.top + rect.height / 2;
          setMetrics({
            left: rect.left,
            top: rect.top,
            size: rect.width,
            dx: vw / 2 - heroCenterX,
            dy: vh / 2 - heroCenterY,
          });
          return;
        }
      }

      const fallbackSize = 48;
      setMetrics({
        left: vw / 2 - fallbackSize / 2,
        top: vh / 2 - fallbackSize / 2,
        size: fallbackSize,
        dx: 0,
        dy: 0,
      });
    };

    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [phase, runKey, heroLogoRef]);

  if (phase === 'idle') return null;

  const isCentered = phase === 'draw';
  const isGliding = phase === 'glide';
  const isMaterializing = phase === 'materialize';
  const maskId = `rabbit-intro-stroke-mask-${runKey}`;

  return (
    <>
      {/* 1. Pure Pitch-Black Start Backdrop (#000000) fading out cleanly as homepage materializes */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-40 bg-[#000000] transition-opacity duration-500 ease-out ${
          isMaterializing ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        }`}
      />

      {/* 2 & 3. Exact Rabbit AI Logo: Centered Calligraphic Stroke Draw -> Spring Glide to Hero Slot */}
      {(isCentered || isGliding) && (
        <div
          aria-hidden="true"
          className="fixed z-50 pointer-events-none select-none will-change-transform"
          style={{
            left: `${metrics.left}px`,
            top: `${metrics.top}px`,
            width: `${metrics.size}px`,
            height: `${metrics.size}px`,
            transformOrigin: 'center center',
            transform: isCentered
              ? `translate3d(${metrics.dx}px, ${metrics.dy}px, 0) scale(2.4)`
              : 'translate3d(0px, 0px, 0) scale(1)',
            transition: isGliding
              ? 'transform 850ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
          }}
        >
          <div className="relative w-full h-full overflow-hidden">
            {/* Exact untouched /rabbit-logo.png revealed via calligraphic stroke-dashoffset mask (zero fog/glow) */}
            <svg
              key={runKey}
              viewBox="0 0 100 100"
              className="w-full h-full block dark:brightness-110"
            >
              <defs>
                <mask
                  id={maskId}
                  maskUnits="userSpaceOnUse"
                  x="0"
                  y="0"
                  width="100"
                  height="100"
                >
                  <rect x="0" y="0" width="100" height="100" fill="black" />
                  {/* Stroke 1: Inner spiral -> circle -> nose ridge */}
                  <path
                    pathLength={100}
                    d="M 22.5 67.0 C 26.5 61.5, 36.5 59.8, 43.8 64.8 C 50.2 69.5, 50.5 81.8, 43.5 88.8 C 35.0 95.2, 20.5 91.5, 13.0 81.5 C 7.2 73.0, 8.2 60.8, 14.5 53.0 C 19.5 47.0, 27.2 45.2, 36.5 45.4 L 66.5 45.6"
                    fill="none"
                    stroke="white"
                    strokeWidth="8.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isCentered ? 'intro-stroke-1' : undefined}
                    style={
                      !isCentered
                        ? { strokeDasharray: 100, strokeDashoffset: 0 }
                        : undefined
                    }
                  />
                  {/* Stroke 2: Ear rise -> long outer ridge -> chin curl */}
                  <path
                    pathLength={100}
                    d="M 49.5 43.2 C 39.5 34.5, 30.8 24.5, 28.8 14.2 C 28.0 8.8, 30.5 6.8, 36.2 10.2 C 48.0 17.5, 71.5 33.8, 86.5 45.8 C 91.5 50.5, 91.8 59.8, 85.2 64.2 C 79.2 66.8, 67.5 65.2, 60.5 69.5 C 54.8 73.8, 55.2 83.8, 61.6 89.2"
                    fill="none"
                    stroke="white"
                    strokeWidth="8.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={isCentered ? 'intro-stroke-2' : undefined}
                    style={
                      !isCentered
                        ? { strokeDasharray: 100, strokeDashoffset: 0 }
                        : undefined
                    }
                  />
                </mask>
              </defs>

              <image
                href="/rabbit-logo.png"
                x="0"
                y="0"
                width="100"
                height="100"
                preserveAspectRatio="xMidYMid meet"
                mask={`url(#${maskId})`}
              />
            </svg>

            {/* Subtle cyan-to-purple shimmer clipped strictly inside the logo strokes (zero external fog/glow) */}
            {isCentered && (
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none overflow-hidden"
                style={{
                  maskImage: "url('/rabbit-logo.png')",
                  WebkitMaskImage: "url('/rabbit-logo.png')",
                  maskSize: 'contain',
                  WebkitMaskSize: 'contain',
                  maskRepeat: 'no-repeat',
                  WebkitMaskRepeat: 'no-repeat',
                  maskPosition: 'center',
                  WebkitMaskPosition: 'center',
                }}
              >
                <div
                  key={`shimmer-${runKey}`}
                  className="w-[70%] h-[160%] -top-[30%] relative intro-stroke-shimmer"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent 0%, rgba(45, 212, 191, 0.38) 38%, rgba(255, 255, 255, 0.55) 50%, rgba(168, 85, 247, 0.38) 64%, transparent 100%)',
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
