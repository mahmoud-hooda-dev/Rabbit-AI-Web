import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Compass,
  Copy,
  Flame,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import type { Wrapped2026Report } from '../utils/wrapped2026';

interface Wrapped2026OverlayProps {
  isOpen: boolean;
  report: Wrapped2026Report;
  onClose: () => void;
  onOpen2027?: () => void;
}

const TOTAL_SLIDES = 7;
const ZYNX_LOGO_TRANSPARENT = '/assets/aistudio/zynx-z-transparent.png';

const SLIDE_BACKGROUNDS: Array<{ a: string; b: string; c: string; particle: string }> = [
  { a: 'rgba(96,165,250,0.34)', b: 'rgba(251,113,133,0.28)', c: 'rgba(253,230,138,0.24)', particle: '#fde68a' },
  { a: 'rgba(56,189,248,0.32)', b: 'rgba(129,140,248,0.30)', c: 'rgba(52,211,153,0.20)', particle: '#60a5fa' },
  { a: 'rgba(251,146,60,0.30)', b: 'rgba(244,114,182,0.28)', c: 'rgba(168,85,247,0.24)', particle: '#fda4af' },
  { a: 'rgba(52,211,153,0.30)', b: 'rgba(45,212,191,0.28)', c: 'rgba(96,165,250,0.24)', particle: '#6ee7b7' },
  { a: 'rgba(192,132,252,0.32)', b: 'rgba(96,165,250,0.28)', c: 'rgba(253,230,138,0.20)', particle: '#d8b4fe' },
  { a: 'rgba(251,113,133,0.36)', b: 'rgba(253,230,138,0.30)', c: 'rgba(96,165,250,0.30)', particle: '#fde68a' },
  { a: 'rgba(96,165,250,0.30)', b: 'rgba(251,113,133,0.28)', c: 'rgba(52,211,153,0.26)', particle: '#ffffff' },
];

class WrappedAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value) this.ensureContext();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playSlideWhoosh(forward = true) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.24;
    const bufSize = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = Math.sin((i / bufSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.6;
    if (forward) {
      filter.frequency.setValueAtTime(340, now);
      filter.frequency.exponentialRampToValueAtTime(1950, now + dur);
    } else {
      filter.frequency.setValueAtTime(1650, now);
      filter.frequency.exponentialRampToValueAtTime(360, now + dur);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  }

  playStatTick(step = 0) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const freqs = [440, 523.25, 587.33, 659.25, 783.99];
    osc.frequency.setValueAtTime(freqs[step % freqs.length], now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playIntroChime() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33, 783.99];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.09;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.048, t + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.15);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.2);
    });
  }

  playSoftChord(variant: 'blue' | 'warm' | 'mint' | 'violet') {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chordMap: Record<typeof variant, number[]> = {
      blue: [261.63, 329.63, 392.0, 493.88],
      warm: [293.66, 369.99, 440.0, 587.33],
      mint: [329.63, 415.3, 493.88, 659.25],
      violet: [277.18, 349.23, 415.3, 523.25],
    };
    chordMap[variant].forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.028, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.95);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.0);
    });
  }

  playArchetypeFanfare() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Lush warm synth pad swell
    const padNotes = [261.63, 329.63, 392.0, 493.88, 587.33];
    padNotes.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(420, now);
      filter.frequency.exponentialRampToValueAtTime(2100, now + 0.65);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.85);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.9);
    });
    // Sparkle top arpeggio
    const sparkle = [523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    sparkle.forEach((f, idx) => {
      const t = now + 0.12 + idx * 0.068;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.044, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.3);
    });
  }

  playFinaleFlourish() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.1;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.045, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.4);
    });
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

function useAnimatedNumber(target: number, active: boolean, durationMs = 900): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!active) {
      setValue(0);
      return;
    }
    if (target <= 0) {
      setValue(0);
      return;
    }
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      // Ease out expo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setValue(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, active, durationMs]);
  return value;
}

export const Wrapped2026Overlay: React.FC<Wrapped2026OverlayProps> = ({
  isOpen,
  report,
  onClose,
  onOpen2027,
}) => {
  const [slide, setSlide] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [closing, setClosing] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const audioRef = useRef<WrappedAudio | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const confettiBurstRef = useRef<() => void>(() => {});
  const closeTimerRef = useRef<number | null>(null);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Audio lifecycle
  useEffect(() => {
    const audio = new WrappedAudio();
    audioRef.current = audio;
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  // Reset slide on open
  useEffect(() => {
    if (!isOpen) return;
    setSlide(0);
    setDirection('forward');
    setClosing(false);
    setCopiedSummary(false);
    const t = window.setTimeout(() => {
      audioRef.current?.playIntroChime();
    }, 180);
    return () => window.clearTimeout(t);
  }, [isOpen]);

  // Slide-specific sound choreography & celebration confetti on Reveal/Poster slides
  const playSlideCue = useCallback((idx: number, dir: 'forward' | 'back') => {
    const audio = audioRef.current;
    audio?.playSlideWhoosh(dir === 'forward');
    if (idx === 0) audio?.playIntroChime();
    else if (idx === 1) {
      [0, 1, 2, 3].forEach((s) =>
        window.setTimeout(() => audio?.playStatTick(s), 140 + s * 130),
      );
    } else if (idx === 2) audio?.playSoftChord('warm');
    else if (idx === 3) audio?.playSoftChord('mint');
    else if (idx === 4) audio?.playSoftChord('violet');
    else if (idx === 5) {
      audio?.playArchetypeFanfare();
      confettiBurstRef.current();
    } else if (idx === 6) {
      audio?.playFinaleFlourish();
      confettiBurstRef.current();
    }
  }, []);

  const goToSlide = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(TOTAL_SLIDES - 1, next));
      if (clamped === slide) return;
      const dir = clamped > slide ? 'forward' : 'back';
      setDirection(dir);
      setSlide(clamped);
      playSlideCue(clamped, dir);
    },
    [slide, playSlideCue],
  );

  const handleNext = useCallback(() => {
    if (slide < TOTAL_SLIDES - 1) {
      goToSlide(slide + 1);
    }
  }, [slide, goToSlide]);

  const handlePrev = useCallback(() => {
    if (slide > 0) {
      goToSlide(slide - 1);
    }
  }, [slide, goToSlide]);

  const handleClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setClosing(false);
      onClose();
    }, reducedMotion ? 0 : 280);
  }, [closing, onClose, reducedMotion]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      } else if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter') {
        if ((e.target as HTMLElement)?.closest('button')) return;
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose, handleNext, handlePrev]);

  // Ambient sparkles & celebration confetti canvas
  const slideRef = useRef(slide);
  slideRef.current = slide;

  useEffect(() => {
    if (!isOpen || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const motes = Array.from({ length: 34 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.35,
      r: 0.9 + Math.random() * 2.2,
      a: 0.14 + Math.random() * 0.34,
      phase: Math.random() * Math.PI * 2,
    }));

    interface Confetti {
      x: number;
      y: number;
      vx: number;
      vy: number;
      w: number;
      h: number;
      rot: number;
      vrot: number;
      life: number;
      color: string;
    }

    const confetti: Confetti[] = [];
    const confettiColors = ['#60a5fa', '#fb7185', '#fde68a', '#34d399', '#c084fc', '#ffffff'];

    confettiBurstRef.current = () => {
      const originX = width * 0.5;
      const originY = height * 0.42;
      for (let i = 0; i < 68; i++) {
        const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
        const speed = 3.2 + Math.random() * 7.2;
        confetti.push({
          x: originX + (Math.random() - 0.5) * 40,
          y: originY + (Math.random() - 0.5) * 24,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.5,
          w: 5 + Math.random() * 6,
          h: 3 + Math.random() * 4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.22,
          life: 1,
          color: confettiColors[Math.floor(Math.random() * confettiColors.length)],
        });
      }
    };

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      const palette = SLIDE_BACKGROUNDS[slideRef.current] || SLIDE_BACKGROUNDS[0];

      // Ambient drifting dust motes
      for (const m of motes) {
        m.x += m.vx + Math.sin(elapsed * 0.8 + m.phase) * 0.14;
        m.y += m.vy;
        if (m.y < -12) {
          m.y = height + 12;
          m.x = Math.random() * width;
        }
        if (m.x < -12) m.x = width + 12;
        if (m.x > width + 12) m.x = -12;
        const tw = 0.55 + 0.45 * Math.sin(elapsed * 1.8 + m.phase);
        ctx.globalAlpha = m.a * tw;
        ctx.fillStyle = palette.particle;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Celebratory confetti
      for (let i = confetti.length - 1; i >= 0; i--) {
        const c = confetti[i];
        c.vx *= Math.pow(0.985, dt * 60);
        c.vy += 0.16 * dt * 60;
        c.x += c.vx * dt * 60;
        c.y += c.vy * dt * 60;
        c.rot += c.vrot * dt * 60;
        c.life -= dt * 0.36;
        if (c.life <= 0 || c.y > height + 30) {
          confetti.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.globalAlpha = Math.max(0, c.life);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(frame);
    };
    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      confettiBurstRef.current = () => {};
    };
  }, [isOpen, reducedMotion]);

  const animatedMessages = useAnimatedNumber(report.totalMessages, isOpen && slide === 1, 820);
  const animatedWords = useAnimatedNumber(report.totalWordsAsked, isOpen && slide === 1, 960);
  const animatedDays = useAnimatedNumber(report.activeDays, isOpen && slide === 1, 700);
  const animatedChats = useAnimatedNumber(report.totalChats, isOpen && slide === 1, 640);

  const summaryText = useMemo(() => {
    const topTopic = report.topTopics[0]?.label || 'Exploration';
    return [
      `My 2026 Wrapped · Rabbit AI × ZynxOS`,
      `Archetype: ${report.archetype.title} (${report.archetype.badge})`,
      `"${report.archetype.tagline}"`,
      `Top Vibe: ${topTopic} · Peak Hour: ${report.peakHourLabel} (${report.timeVibeTitle})`,
      `Stats: ${report.totalMessages} messages · ${report.totalWordsAsked} words · ${report.activeDays} active days`,
      `2027 Prediction: ${report.archetype.prediction2027}`,
    ].join('\n');
  }, [report]);

  const handleCopySummary = useCallback(() => {
    if (!navigator.clipboard?.writeText) return;
    void navigator.clipboard.writeText(summaryText).then(() => {
      setCopiedSummary(true);
      audioRef.current?.playStatTick(4);
      window.setTimeout(() => setCopiedSummary(false), 2200);
    }).catch(() => {});
  }, [summaryText]);

  const handleReplay = () => {
    setDirection('back');
    setSlide(0);
    playSlideCue(0, 'back');
  };

  if (!isOpen) return null;

  const bg = SLIDE_BACKGROUNDS[slide] || SLIDE_BACKGROUNDS[0];
  const slideAnimClass = direction === 'forward' ? 'wrapped-slide-forward' : 'wrapped-slide-back';
  const hourAngleDeg = ((report.peakHour % 24) / 24) * 360 - 90;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="2026 Wrapped Story"
      className={`fixed inset-0 z-[95] bg-[#000000] text-white overflow-hidden select-none ${
        closing ? 'ny2027-backdrop-out' : 'ny2027-backdrop-in'
      }`}
    >
      {/* Dynamic Mood Aurora Orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="wrapped-orb-drift absolute -top-24 -left-24 w-[62vmax] h-[62vmax] rounded-full blur-[95px] transition-colors duration-700"
          style={{ background: bg.a }}
        />
        <div
          className="wrapped-orb-drift absolute -bottom-28 -right-24 w-[58vmax] h-[58vmax] rounded-full blur-[100px] transition-colors duration-700"
          style={{ background: bg.b, animationDelay: '-4s' }}
        />
        <div
          className="wrapped-orb-drift absolute top-1/3 left-1/3 w-[40vmax] h-[40vmax] rounded-full blur-[110px] transition-colors duration-700"
          style={{ background: bg.c, animationDelay: '-7s' }}
        />
        <div className="absolute inset-0 bg-black/48" />
      </div>

      {/* Sparkles & Confetti Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 w-full h-full z-[1]"
      />

      {/* Top Story Progress Bar + Sound / Close Controls */}
      <div className="fixed top-0 left-0 right-0 z-30 pt-safe px-4 sm:px-6 pt-3 pb-2 flex flex-col gap-3">
        {/* Progress Segments */}
        <div className="max-w-xl mx-auto w-full flex items-center gap-1.5">
          {Array.from({ length: TOTAL_SLIDES }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => goToSlide(i)}
              aria-label={`Go to slide ${i + 1}`}
              className="flex-1 h-1.5 rounded-full bg-white/20 overflow-hidden cursor-pointer hover:bg-white/30 transition-colors"
            >
              <span
                className="block h-full rounded-full bg-gradient-to-r from-sky-300 via-amber-200 to-rose-300 transition-all duration-500 ease-out"
                style={{ width: i <= slide ? '100%' : '0%' }}
              />
            </button>
          ))}
        </div>

        {/* Brand Tag & Quick Controls */}
        <div className="max-w-3xl mx-auto w-full flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img
              src={ZYNX_LOGO_TRANSPARENT}
              alt="ZynxOS"
              draggable={false}
              className="w-6 h-6 object-contain"
            />
            <span className="text-[11px] font-semibold tracking-[0.2em] uppercase text-white/80">
              2026 Wrapped
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSoundEnabled((prev) => !prev)}
              aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="spring-tap min-h-[36px] px-3 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-medium text-white/90 backdrop-blur-xl flex items-center gap-1.5 cursor-pointer"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              ) : (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-white/50" />
                  <span className="hidden sm:inline">Sound Off</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleClose}
              aria-label="Close 2026 Wrapped"
              className="spring-tap min-h-[36px] min-w-[36px] rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white/90 backdrop-blur-xl flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Animated Story Stage */}
      <div
        className="relative z-10 h-full w-full overflow-y-auto flex items-center justify-center px-5 sm:px-8 pt-24 pb-24"
        onClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('button')) return;
          const rect = (e.currentTarget as HTMLDivElement).getBoundingClientRect();
          const x = e.clientX - rect.left;
          if (x < rect.width * 0.3) handlePrev();
          else handleNext();
        }}
      >
        <div
          key={`${slide}-${direction}`}
          className={`${slideAnimClass} w-full max-w-xl mx-auto flex flex-col items-center text-center`}
        >
          {/* SLIDE 0: INTRO */}
          {slide === 0 && (
            <div className="flex flex-col items-center gap-4 sm:gap-5">
              <div className="ny2027-z-float relative w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
                <img
                  src={ZYNX_LOGO_TRANSPARENT}
                  alt="ZynxOS"
                  draggable={false}
                  className="w-full h-full object-contain drop-shadow-[0_0_24px_rgba(253,230,138,0.28)]"
                />
              </div>

              <span
                className="wrapped-badge-bounce inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/10 border border-white/20 text-[11px] font-semibold tracking-[0.2em] uppercase text-amber-200 backdrop-blur-xl"
                style={{ animationDelay: '120ms' }}
              >
                <Sparkles className="w-3 h-3" />
                <span>Rabbit AI · ZynxOS</span>
              </span>

              <h1
                className="font-display font-bold tracking-[-0.04em] ny2027-numeral-sheen leading-none px-2"
                style={{ fontSize: 'clamp(4rem, 16vw, 7.2rem)' }}
              >
                2026
              </h1>

              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white -mt-2">
                Your Year, Unwrapped.
              </h2>

              <p className="text-sm sm:text-base text-white/75 max-w-md leading-relaxed">
                {report.displayName
                  ? `Hey ${report.displayName} — we looked at your rhythm, your favorite ideas, and the kind of mind you brought into 2026.`
                  : 'We looked at your rhythm, your favorite ideas, and the kind of mind you brought into 2026.'}
              </p>

              <button
                type="button"
                onClick={handleNext}
                className="spring-tap mt-2 min-h-[46px] px-7 rounded-full bg-white text-black hover:bg-neutral-100 text-sm font-semibold flex items-center gap-2 shadow-[0_10px_36px_rgba(255,255,255,0.22)] cursor-pointer"
              >
                <span>Open My Wrapped</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* SLIDE 1: THE NUMBERS */}
          {slide === 1 && (
            <div className="w-full flex flex-col items-center gap-5">
              <span className="text-[11px] font-semibold tracking-[0.26em] uppercase text-sky-300">
                Your Year in Numbers
              </span>
              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                {report.hasRealHistory
                  ? 'Every question left a spark.'
                  : 'Your stage is wide open.'}
              </h2>

              <div className="w-full grid grid-cols-2 gap-3 sm:gap-4 mt-1">
                <StatCard
                  value={report.hasRealHistory ? animatedMessages.toLocaleString() : '∞'}
                  label="Messages Exchanged"
                  delay="80ms"
                  accent="text-sky-300"
                />
                <StatCard
                  value={report.hasRealHistory ? animatedWords.toLocaleString() : 'Ready'}
                  label="Words You Asked"
                  delay="160ms"
                  accent="text-amber-200"
                />
                <StatCard
                  value={report.hasRealHistory ? String(animatedDays) : 'Day 1'}
                  label="Active Days"
                  delay="240ms"
                  accent="text-emerald-300"
                />
                <StatCard
                  value={report.hasRealHistory ? String(animatedChats) : 'New'}
                  label="Conversations"
                  delay="320ms"
                  accent="text-rose-300"
                />
              </div>

              {(report.imagesCreated > 0 || report.tripsPlanned > 0 || report.sourcesExplored > 0) && (
                <div
                  className="wrapped-card-pop flex flex-wrap items-center justify-center gap-2 mt-1"
                  style={{ animationDelay: '420ms' }}
                >
                  {report.imagesCreated > 0 && (
                    <span className="px-3 py-1 rounded-full bg-rose-400/15 border border-rose-300/30 text-xs text-rose-100">
                      {report.imagesCreated} image{report.imagesCreated === 1 ? '' : 's'} created
                    </span>
                  )}
                  {report.tripsPlanned > 0 && (
                    <span className="px-3 py-1 rounded-full bg-emerald-400/15 border border-emerald-300/30 text-xs text-emerald-100">
                      {report.tripsPlanned} trip{report.tripsPlanned === 1 ? '' : 's'} mapped
                    </span>
                  )}
                  {report.sourcesExplored > 0 && (
                    <span className="px-3 py-1 rounded-full bg-amber-300/15 border border-amber-200/30 text-xs text-amber-100">
                      {report.sourcesExplored} source{report.sourcesExplored === 1 ? '' : 's'} explored
                    </span>
                  )}
                </div>
              )}

              <p className="text-xs sm:text-sm text-white/65 max-w-sm">
                {report.hasRealHistory
                  ? `Your longest single prompt hit ${report.longestPromptWords} words — averaging ${report.avgWordsPerPrompt} words per spark.`
                  : 'Once you start chatting with Rabbit AI, this page tracks your real stats automatically.'}
              </p>
            </div>
          )}

          {/* SLIDE 2: YOUR RHYTHM / PEAK HOUR */}
          {slide === 2 && (
            <div className="w-full flex flex-col items-center gap-5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.26em] uppercase text-amber-200">
                <Clock className="w-3.5 h-3.5" />
                <span>Your Peak Energy</span>
              </span>

              {/* Animated 24-Hour Glow Dial */}
              <div
                className="wrapped-card-pop relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center"
                style={{ animationDelay: '90ms' }}
              >
                <div className="absolute inset-0 rounded-full border border-white/15 bg-white/[0.04] backdrop-blur-xl shadow-[0_0_50px_rgba(251,113,133,0.18)]" />
                <div className="absolute inset-4 rounded-full border border-dashed border-white/15" />
                {/* Orbiting Peak Hour Dot */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 transition-transform duration-1000 ease-out"
                  style={{ transform: `rotate(${hourAngleDeg}deg)` }}
                >
                  <span className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 w-5 h-5 rounded-full bg-gradient-to-br from-amber-200 to-rose-400 shadow-[0_0_20px_rgba(253,230,138,0.85)] ring-4 ring-white/20" />
                </div>
                <div className="relative flex flex-col items-center">
                  <span className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                    {report.peakHourLabel}
                  </span>
                  <span className="text-[11px] uppercase tracking-[0.18em] text-white/55 mt-0.5">
                    {report.favoriteDay}s
                  </span>
                </div>
              </div>

              <h2
                className="wrapped-card-pop font-display text-3xl sm:text-4xl font-bold tracking-tight ny2027-numeral-sheen"
                style={{ animationDelay: '220ms' }}
              >
                {report.timeVibeTitle}
              </h2>

              <p
                className="wrapped-card-pop text-sm sm:text-base text-white/80 max-w-md leading-relaxed"
                style={{ animationDelay: '340ms' }}
              >
                {report.timeVibeDesc}
              </p>
            </div>
          )}

          {/* SLIDE 3: TOP TOPICS */}
          {slide === 3 && (
            <div className="w-full flex flex-col items-center gap-5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.26em] uppercase text-emerald-300">
                <Compass className="w-3.5 h-3.5" />
                <span>Inside Your Head</span>
              </span>

              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                What lit up your 2026
              </h2>

              <div className="w-full flex flex-col gap-3.5 mt-1 text-left">
                {report.topTopics.map((topic, i) => (
                  <div
                    key={topic.id}
                    className="wrapped-card-pop p-3.5 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-xl"
                    style={{ animationDelay: `${100 + i * 110}ms` }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ background: topic.color, boxShadow: `0 0 12px ${topic.color}` }}
                        />
                        <span className="text-sm font-semibold text-white">
                          {topic.label}
                        </span>
                      </div>
                      <span className="font-mono-code text-xs font-semibold text-white/85">
                        {topic.pct}%
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="wrapped-bar-fill h-full rounded-full"
                        style={{
                          width: `${Math.max(8, topic.pct)}%`,
                          background: `linear-gradient(90deg, ${topic.color}, #ffffff)`,
                          animationDelay: `${180 + i * 110}ms`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {report.topKeywords.length > 0 && (
                <div
                  className="wrapped-card-pop flex flex-wrap items-center justify-center gap-1.5 mt-1"
                  style={{ animationDelay: '520ms' }}
                >
                  <span className="text-[11px] uppercase tracking-[0.16em] text-white/45 mr-1">
                    Top Words:
                  </span>
                  {report.topKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/12 text-xs text-white/85"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SLIDE 4: MIND SIGNATURE */}
          {slide === 4 && (
            <div className="w-full flex flex-col items-center gap-5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.26em] uppercase text-purple-300">
                <Zap className="w-3.5 h-3.5" />
                <span>Your Mind Signature</span>
              </span>

              <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
                The 4 forces behind your style
              </h2>

              <div className="w-full grid grid-cols-2 gap-3 sm:gap-4 mt-1">
                {report.mindSignature.map((axis, i) => (
                  <div
                    key={axis.label}
                    className="wrapped-card-pop p-4 rounded-2xl bg-white/[0.06] border border-white/12 backdrop-blur-xl flex flex-col items-center gap-2.5"
                    style={{ animationDelay: `${100 + i * 100}ms` }}
                  >
                    <span className="text-xs uppercase tracking-[0.2em] text-white/65">
                      {axis.label}
                    </span>
                    <div className="relative w-20 h-20 flex items-center justify-center">
                      <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          fill="none"
                          stroke="rgba(255,255,255,0.12)"
                          strokeWidth="7"
                        />
                        <circle
                          cx="40"
                          cy="40"
                          r="32"
                          fill="none"
                          stroke={axis.color}
                          strokeWidth="7"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 32}
                          strokeDashoffset={2 * Math.PI * 32 * (1 - axis.pct / 100)}
                          style={{
                            transition: 'stroke-dashoffset 1s cubic-bezier(0.16, 1, 0.3, 1)',
                            filter: `drop-shadow(0 0 8px ${axis.color})`,
                          }}
                        />
                      </svg>
                      <span className="absolute font-mono-code text-base font-bold text-white">
                        {axis.pct}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {report.topChatTitle && (
                <p
                  className="wrapped-card-pop text-xs sm:text-sm text-white/70 max-w-md"
                  style={{ animationDelay: '520ms' }}
                >
                  Most unforgettable thread:{' '}
                  <span className="text-white font-medium">“{report.topChatTitle}”</span>
                </p>
              )}
            </div>
          )}

          {/* SLIDE 5: THE BIG ARCHETYPE REVEAL */}
          {slide === 5 && (
            <div className="w-full flex flex-col items-center gap-4">
              <span
                className="wrapped-badge-bounce inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-white/12 border border-white/25 text-[11px] font-semibold tracking-[0.2em] uppercase text-amber-200 backdrop-blur-xl shadow-[0_0_24px_rgba(253,230,138,0.2)]"
                style={{ animationDelay: '80ms' }}
              >
                <Flame className="w-3.5 h-3.5 text-rose-300" />
                <span>{report.archetype.badge}</span>
              </span>

              <p
                className="wrapped-card-pop text-xs uppercase tracking-[0.26em] text-white/60 mt-1"
                style={{ animationDelay: '160ms' }}
              >
                In 2026, You Are…
              </p>

              <h1
                className="wrapped-card-pop font-display font-bold tracking-[-0.03em] leading-[1.05] px-2"
                style={{
                  fontSize: 'clamp(2.25rem, 8.5vw, 3.8rem)',
                  animationDelay: '220ms',
                  background: `linear-gradient(120deg, #ffffff 0%, ${report.archetype.gradientFrom} 35%, ${report.archetype.gradientMid} 68%, ${report.archetype.gradientTo} 100%)`,
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  color: 'transparent',
                }}
              >
                {report.archetype.title}
              </h1>

              <p
                className="wrapped-card-pop font-display text-base sm:text-lg font-medium text-white/95 italic max-w-md"
                style={{ animationDelay: '320ms' }}
              >
                “{report.archetype.tagline}”
              </p>

              <div
                className="wrapped-card-pop p-5 rounded-3xl bg-white/[0.07] border border-white/16 backdrop-blur-xl text-sm sm:text-[15px] text-white/85 leading-relaxed max-w-md shadow-[0_18px_50px_rgba(0,0,0,0.45)]"
                style={{ animationDelay: '420ms' }}
              >
                {report.archetype.description}
              </div>

              <div
                className="wrapped-card-pop flex flex-wrap items-center justify-center gap-2 mt-1"
                style={{ animationDelay: '520ms' }}
              >
                {report.archetype.traits.map((trait) => (
                  <span
                    key={trait}
                    className="px-3 py-1 rounded-full bg-white/10 border border-white/18 text-xs font-medium text-white/90"
                  >
                    {trait}
                  </span>
                ))}
              </div>

              <p
                className="wrapped-card-pop text-xs text-white/65 max-w-sm mt-1"
                style={{ animationDelay: '600ms' }}
              >
                <span className="text-amber-200 font-semibold">Power Move:</span>{' '}
                {report.archetype.powerMove}
              </p>
            </div>
          )}

          {/* SLIDE 6: COLLECTIBLE POSTER & 2027 LAUNCH */}
          {slide === 6 && (
            <div className="w-full flex flex-col items-center gap-5">
              <div
                className="wrapped-poster-glow relative w-full max-w-sm p-6 sm:p-7 rounded-[28px] border border-white/22 backdrop-blur-2xl text-left overflow-hidden"
                style={{
                  background: `linear-gradient(155deg, rgba(255,255,255,0.12) 0%, rgba(15,15,20,0.78) 52%, rgba(0,0,0,0.92) 100%)`,
                }}
              >
                {/* Corner soft aura matching archetype */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full blur-3xl opacity-55"
                  style={{ background: report.archetype.gradientFrom }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-14 -left-14 w-40 h-40 rounded-full blur-3xl opacity-45"
                  style={{ background: report.archetype.gradientTo }}
                />

                <div className="relative flex items-center justify-between mb-5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={ZYNX_LOGO_TRANSPARENT}
                      alt="ZynxOS"
                      draggable={false}
                      className="w-9 h-9 object-contain"
                    />
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.22em] text-white/60">
                        Rabbit AI · ZynxOS
                      </div>
                      <div className="font-display text-sm font-bold text-white">
                        2026 Wrapped
                      </div>
                    </div>
                  </div>
                  <span className="font-mono-code text-[10px] px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-amber-200">
                    EDITION ’26
                  </span>
                </div>

                <div className="relative space-y-1 mb-5">
                  <div className="text-[10px] uppercase tracking-[0.22em] text-white/55">
                    {report.archetype.badge}
                  </div>
                  <h2
                    className="font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight"
                    style={{
                      background: `linear-gradient(110deg, #fff 0%, ${report.archetype.gradientFrom} 45%, ${report.archetype.gradientTo} 100%)`,
                      WebkitBackgroundClip: 'text',
                      backgroundClip: 'text',
                      color: 'transparent',
                    }}
                  >
                    {report.archetype.title}
                  </h2>
                </div>

                <div className="relative grid grid-cols-3 gap-2 py-3 border-y border-white/12 mb-4">
                  <div>
                    <div className="font-mono-code text-base font-bold text-white">
                      {report.hasRealHistory ? report.totalMessages : '∞'}
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.14em] text-white/55">
                      Messages
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-code text-base font-bold text-white">
                      {report.peakHourLabel}
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.14em] text-white/55">
                      Peak Hour
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-code text-base font-bold text-white truncate">
                      {report.topTopics[0]?.pct || 100}%
                    </div>
                    <div className="text-[9px] uppercase tracking-[0.14em] text-white/55 truncate">
                      {report.topTopics[0]?.label.split('&')[0]?.trim() || 'Vibe'}
                    </div>
                  </div>
                </div>

                <div className="relative space-y-1">
                  <div className="text-[10px] uppercase tracking-[0.2em] text-emerald-300 font-semibold">
                    2027 Forecast
                  </div>
                  <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
                    {report.archetype.prediction2027}
                  </p>
                </div>
              </div>

              {/* Poster Actions */}
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="spring-tap min-h-[42px] px-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 text-xs font-medium text-white backdrop-blur-xl flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedSummary ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Copied Card</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-white/80" />
                      <span>Copy Summary</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleReplay}
                  className="spring-tap min-h-[42px] px-4 rounded-full bg-white/10 hover:bg-white/20 border border-white/18 text-xs font-medium text-white backdrop-blur-xl flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
                  <span>Replay</span>
                </button>

                {onOpen2027 ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleClose();
                      window.setTimeout(() => onOpen2027(), reducedMotion ? 10 : 300);
                    }}
                    className="spring-tap min-h-[42px] px-5 rounded-full bg-white text-black hover:bg-neutral-100 text-xs font-semibold flex items-center gap-1.5 shadow-[0_8px_28px_rgba(255,255,255,0.22)] cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>Enter 2027</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleClose}
                    className="spring-tap min-h-[42px] px-5 rounded-full bg-white text-black hover:bg-neutral-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Done</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Prev / Counter / Next Controls */}
      <div className="fixed bottom-4 sm:bottom-7 left-0 right-0 z-30 px-4 pb-safe flex items-center justify-center">
        <div className="flex items-center gap-3 px-2 py-1.5 rounded-full bg-black/45 border border-white/15 backdrop-blur-xl">
          <button
            type="button"
            onClick={handlePrev}
            disabled={slide === 0}
            aria-label="Previous slide"
            className="spring-tap min-h-[38px] min-w-[38px] rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <span className="font-mono-code text-xs text-white/75 min-w-[46px] text-center">
            {slide + 1} / {TOTAL_SLIDES}
          </span>

          <button
            type="button"
            onClick={slide === TOTAL_SLIDES - 1 ? handleClose : handleNext}
            aria-label={slide === TOTAL_SLIDES - 1 ? 'Finish Wrapped' : 'Next slide'}
            className="spring-tap min-h-[38px] px-4 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <span>{slide === TOTAL_SLIDES - 1 ? 'Done' : 'Next'}</span>
            {slide < TOTAL_SLIDES - 1 && <ArrowRight className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{
  value: string;
  label: string;
  delay: string;
  accent: string;
}> = ({ value, label, delay, accent }) => (
  <div
    className="wrapped-card-pop p-4 sm:p-5 rounded-3xl bg-white/[0.06] border border-white/14 backdrop-blur-xl flex flex-col items-center justify-center gap-1"
    style={{ animationDelay: delay }}
  >
    <span className={`font-display text-3xl sm:text-4xl font-bold tracking-tight ${accent}`}>
      {value}
    </span>
    <span className="text-[11px] uppercase tracking-[0.14em] text-white/60">
      {label}
    </span>
  </div>
);
