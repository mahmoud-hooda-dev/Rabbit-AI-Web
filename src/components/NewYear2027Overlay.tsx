import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';

interface NewYear2027OverlayProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenWrapped?: () => void;
}

type BurstType = 'willow' | 'peony' | 'doubleRing' | 'rosette';

interface FireworkRocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetY: number;
  color: string;
  secondaryColor: string;
  burstType: BurstType;
  trail: Array<{ x: number; y: number }>;
  wobblePhase: number;
  isFinale?: boolean;
}

interface FireworkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  gravity: number;
  drag: number;
  twinkle: boolean;
  twinkleOffset: number;
  willow: boolean;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

interface BackgroundStar {
  x: number;
  y: number;
  radius: number;
  alpha: number;
  speed: number;
  phase: number;
  cross: boolean;
}

interface EmberBokeh {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
  phase: number;
}

interface TapRipple {
  id: number;
  x: number;
  y: number;
}

interface CountdownState {
  arrived: boolean;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
}

// Iridescent palette harmonized directly with the glowing ZynxOS Z emblem
const PALETTES: Array<[string, string]> = [
  ['#fde68a', '#ffffff'], // Champagne Gold & Pearl
  ['#60a5fa', '#fb7185'], // Electric Sky & Coral Rose
  ['#34d399', '#fde68a'], // Emerald Mint & Warm Gold
  ['#f472b6', '#60a5fa'], // Prism Magenta & Azure
  ['#fbbf24', '#38bdf8'], // Amber Gold & Luminous Blue
  ['#6ee7b7', '#c084fc'], // Seafoam Mint & Soft Violet
];

const BURST_TYPES: BurstType[] = ['willow', 'peony', 'doubleRing', 'rosette'];
const YEAR_DIGITS = ['2', '0', '2', '7'] as const;
const ZYNX_LOGO_SRC = '/assets/aistudio/zynx-z-transparent.png';

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, '0');
}

function getCountdownTo2027(): CountdownState {
  const target = new Date(2027, 0, 1, 0, 0, 0, 0).getTime();
  const diff = target - Date.now();
  if (diff <= 0) {
    return { arrived: true, days: '00', hours: '00', minutes: '00', seconds: '00' };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    arrived: false,
    days: pad2(days),
    hours: pad2(hours),
    minutes: pad2(minutes),
    seconds: pad2(seconds),
  };
}

class CelebrationAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;

  setEnabled(value: boolean) {
    this.enabled = value;
    if (value) {
      this.ensureContext();
    }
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

  playLaunch() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.34;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + dur);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  }

  playBurst(intensity = 1) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(118 + Math.random() * 34, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.092 * intensity, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    const dur = 0.65;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 2.2);
      const crack = Math.random() > 0.96 ? 1.8 : 0.7;
      data[i] = (Math.random() * 2 - 1) * env * crack;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.068 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + dur);
  }

  playRevealChime() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.052, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 1.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  }

  dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const NewYear2027Overlay: React.FC<NewYear2027OverlayProps> = ({
  isOpen,
  onClose,
  onOpenWrapped,
}) => {
  const [closing, setClosing] = useState(false);
  const [revealRunKey, setRevealRunKey] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [countdown, setCountdown] = useState<CountdownState>(() =>
    getCountdownTo2027(),
  );
  const [tapRipples, setTapRipples] = useState<TapRipple[]>([]);
  const [reducedMotion, setReducedMotion] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioRef = useRef<CelebrationAudio | null>(null);
  const launchSalvoRef = useRef<(count?: number) => void>(() => {});
  const launchAtRef = useRef<(x: number, y: number, isFinale?: boolean) => void>(
    () => {},
  );
  const arrivedFiredRef = useRef(false);
  const rippleIdRef = useRef(0);
  const closeTimerRef = useRef<number | null>(null);
  const rippleTimersRef = useRef<Set<number>>(new Set());
  const chimeTimerRef = useRef<number | null>(null);

  // Detect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Audio & dangling timer lifecycle cleanup
  useEffect(() => {
    const audio = new CelebrationAudio();
    audioRef.current = audio;
    const activeRippleTimers = rippleTimersRef.current;
    return () => {
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
        closeTimerRef.current = null;
      }
      if (chimeTimerRef.current !== null) {
        window.clearTimeout(chimeTimerRef.current);
        chimeTimerRef.current = null;
      }
      activeRippleTimers.forEach((id) => window.clearTimeout(id));
      activeRippleTimers.clear();
      audio.dispose();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    audioRef.current?.setEnabled(soundEnabled);
  }, [soundEnabled]);

  const handleClose = useCallback(() => {
    if (closing) return;
    setClosing(true);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setClosing(false);
      onClose();
    }, reducedMotion ? 0 : 340);
  }, [closing, onClose, reducedMotion]);

  // Escape key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  // Reset visual state whenever opened or closed
  useEffect(() => {
    if (!isOpen) {
      arrivedFiredRef.current = false;
      setTapRipples([]);
      if (chimeTimerRef.current !== null) {
        window.clearTimeout(chimeTimerRef.current);
        chimeTimerRef.current = null;
      }
      return;
    }
    setClosing(false);
    setRevealRunKey((k) => k + 1);
    if (chimeTimerRef.current !== null) {
      window.clearTimeout(chimeTimerRef.current);
    }
    chimeTimerRef.current = window.setTimeout(() => {
      chimeTimerRef.current = null;
      audioRef.current?.playRevealChime();
    }, 380);
    return () => {
      if (chimeTimerRef.current !== null) {
        window.clearTimeout(chimeTimerRef.current);
        chimeTimerRef.current = null;
      }
    };
  }, [isOpen]);

  // Live countdown ticker
  useEffect(() => {
    if (!isOpen) return;
    const tick = () => {
      const next = getCountdownTo2027();
      setCountdown(next);
      if (next.arrived && !arrivedFiredRef.current) {
        arrivedFiredRef.current = true;
        launchSalvoRef.current(5);
        audioRef.current?.playRevealChime();
      }
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [isOpen]);

  // High-DPI interactive HTML5 Canvas fireworks + starfield engine
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scheduledTimers = new Set<number>();
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        scheduledTimers.delete(id);
        fn();
      }, ms);
      scheduledTimers.add(id);
    };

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

    const starCount = Math.min(130, Math.max(60, Math.floor((width * height) / 9500)));
    const stars: BackgroundStar[] = Array.from({ length: starCount }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.45 + Math.random() * 1.45,
      alpha: 0.25 + Math.random() * 0.65,
      speed: 0.8 + Math.random() * 2.2,
      phase: Math.random() * Math.PI * 2,
      cross: i % 11 === 0,
    }));

    // Static serene fallback if user prefers reduced motion
    if (reducedMotion) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, width, height);
      for (const s of stars) {
        ctx.fillStyle = `rgba(248, 250, 252, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      const spots = [
        { x: width * 0.22, y: height * 0.28, color: 'rgba(96, 165, 250, 0.36)' },
        { x: width * 0.78, y: height * 0.26, color: 'rgba(52, 211, 153, 0.32)' },
        { x: width * 0.5, y: height * 0.18, color: 'rgba(251, 113, 133, 0.30)' },
      ];
      for (const spot of spots) {
        const g = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, 120);
        g.addColorStop(0, spot.color);
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(spot.x, spot.y, 120, 0, Math.PI * 2);
        ctx.fill();
      }
      launchSalvoRef.current = () => {};
      launchAtRef.current = () => {};
      return () => {
        scheduledTimers.forEach((id) => window.clearTimeout(id));
        scheduledTimers.clear();
        window.removeEventListener('resize', resize);
      };
    }

    const bokehColors = [
      'rgba(96, 165, 250, ',
      'rgba(251, 113, 133, ',
      'rgba(253, 230, 138, ',
      'rgba(52, 211, 153, ',
      'rgba(255, 255, 255, ',
    ];
    const embers: EmberBokeh[] = Array.from({ length: 30 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.2,
      vy: -0.18 - Math.random() * 0.38,
      radius: 1.4 + Math.random() * 3.8,
      alpha: 0.08 + Math.random() * 0.22,
      color: bokehColors[Math.floor(Math.random() * bokehColors.length)],
      phase: Math.random() * Math.PI * 2,
    }));

    const rockets: FireworkRocket[] = [];
    const particles: FireworkParticle[] = [];
    const shockwaves: ShockwaveRing[] = [];

    const spawnBurst = (
      x: number,
      y: number,
      color: string,
      secondaryColor: string,
      burstType: BurstType,
      scale = 1,
    ) => {
      shockwaves.push({
        x,
        y,
        radius: 6,
        maxRadius: (burstType === 'doubleRing' ? 118 : 92) * scale,
        life: 1,
        color,
      });

      audioRef.current?.playBurst(Math.min(1.15, 0.72 + scale * 0.3));

      if (burstType === 'willow') {
        const count = Math.floor(84 * scale);
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
          const speed = (1.6 + Math.random() * 3.9) * scale;
          particles.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.5,
            life: 1,
            maxLife: 1.35 + Math.random() * 0.75,
            size: 1.45 + Math.random() * 1.4,
            color: i % 4 === 0 ? '#ffffff' : color,
            gravity: 0.062,
            drag: 0.968,
            twinkle: true,
            twinkleOffset: Math.random() * Math.PI * 2,
            willow: true,
          });
        }
        return;
      }

      if (burstType === 'doubleRing') {
        const outerCount = Math.floor(64 * scale);
        const innerCount = Math.floor(34 * scale);
        for (let i = 0; i < outerCount; i++) {
          const angle = (Math.PI * 2 * i) / outerCount;
          const speed = (4.6 + (Math.random() - 0.5) * 0.35) * scale;
          particles.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            maxLife: 1.05 + Math.random() * 0.35,
            size: 1.75 + Math.random() * 1.1,
            color,
            gravity: 0.044,
            drag: 0.964,
            twinkle: i % 3 === 0,
            twinkleOffset: Math.random() * Math.PI * 2,
            willow: false,
          });
        }
        for (let i = 0; i < innerCount; i++) {
          const angle = (Math.PI * 2 * i) / innerCount;
          const speed = (2.55 + (Math.random() - 0.5) * 0.25) * scale;
          particles.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            maxLife: 0.95 + Math.random() * 0.28,
            size: 1.65 + Math.random() * 0.9,
            color: secondaryColor,
            gravity: 0.038,
            drag: 0.968,
            twinkle: true,
            twinkleOffset: Math.random() * Math.PI * 2,
            willow: false,
          });
        }
        return;
      }

      if (burstType === 'rosette') {
        const petals = 12;
        const count = Math.floor(84 * scale);
        for (let i = 0; i < count; i++) {
          const angle = (Math.PI * 2 * i) / count;
          const lobe = 0.55 + 0.55 * Math.abs(Math.cos((angle * petals) / 2));
          const speed = (2.2 + lobe * 3.4) * scale;
          particles.push({
            x,
            y,
            prevX: x,
            prevY: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            maxLife: 1.0 + Math.random() * 0.45,
            size: 1.5 + Math.random() * 1.25,
            color: i % 2 === 0 ? color : secondaryColor,
            gravity: 0.048,
            drag: 0.966,
            twinkle: true,
            twinkleOffset: Math.random() * Math.PI * 2,
            willow: false,
          });
        }
        return;
      }

      const count = Math.floor(76 * scale);
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (1.1 + Math.random() * 4.4) * scale;
        particles.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          maxLife: 0.95 + Math.random() * 0.55,
          size: 1.3 + Math.random() * 1.6,
          color: Math.random() < 0.72 ? color : secondaryColor,
          gravity: 0.052,
          drag: 0.965,
          twinkle: Math.random() < 0.42,
          twinkleOffset: Math.random() * Math.PI * 2,
          willow: false,
        });
      }
    };

    const launchRocket = (targetX?: number, targetY?: number, isFinale = false) => {
      const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
      const burstType = BURST_TYPES[Math.floor(Math.random() * BURST_TYPES.length)];
      const tx = targetX ?? width * (0.14 + Math.random() * 0.72);
      const ty = targetY ?? height * (0.14 + Math.random() * 0.34);
      const startX = tx + (Math.random() - 0.5) * Math.min(130, width * 0.14);
      const startY = height + 18;
      const distY = Math.max(120, startY - ty);
      const flightFrames = Math.max(26, Math.min(48, Math.sqrt(distY) * 1.55));
      const gravity = 0.095;
      const vy = -(distY / flightFrames + 0.5 * gravity * flightFrames);
      const vx = (tx - startX) / flightFrames;

      rockets.push({
        x: startX,
        y: startY,
        vx,
        vy,
        targetY: ty,
        color: palette[0],
        secondaryColor: palette[1],
        burstType,
        trail: [],
        wobblePhase: Math.random() * Math.PI * 2,
        isFinale,
      });

      audioRef.current?.playLaunch();
    };

    const launchSalvo = (count = 3) => {
      for (let i = 0; i < count; i++) {
        const spread = count === 1 ? 0.5 : 0.16 + (0.68 * i) / (count - 1);
        const jitterX = (Math.random() - 0.5) * width * 0.06;
        const tx = Math.max(60, Math.min(width - 60, width * spread + jitterX));
        const ty = height * (0.15 + Math.random() * 0.22);
        schedule(() => launchRocket(tx, ty, count >= 5), i * 165);
      }
    };

    launchSalvoRef.current = launchSalvo;
    launchAtRef.current = (x: number, y: number, isFinale = false) => {
      launchRocket(x, y, isFinale);
    };

    // Choreographed opening salvo (bigger 5-rocket finale if 2027 has already arrived)
    if (getCountdownTo2027().arrived) {
      arrivedFiredRef.current = true;
      launchSalvo(5);
    } else {
      schedule(() => launchRocket(width * 0.22, height * 0.27, false), 120);
      schedule(() => launchRocket(width * 0.78, height * 0.25, false), 270);
      schedule(() => launchRocket(width * 0.5, height * 0.18, true), 440);
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let nextAutoLaunch = 1.6;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      // Silky OLED black fade leaving smooth luminous trails
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.19)';
      ctx.fillRect(0, 0, width, height);

      // Continuous flicker-free atmospheric prism aurora behind center
      const pulse = 0.026 + 0.01 * Math.sin(elapsed * 1.05);
      const aurora = ctx.createRadialGradient(
        width * 0.5,
        height * 0.44,
        12,
        width * 0.5,
        height * 0.44,
        Math.max(width, height) * 0.5,
      );
      aurora.addColorStop(0, `rgba(253, 230, 138, ${pulse.toFixed(4)})`);
      aurora.addColorStop(0.32, `rgba(251, 113, 133, ${(pulse * 0.62).toFixed(4)})`);
      aurora.addColorStop(0.62, `rgba(96, 165, 250, ${(pulse * 0.58).toFixed(4)})`);
      aurora.addColorStop(0.84, `rgba(52, 211, 153, ${(pulse * 0.42).toFixed(4)})`);
      aurora.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = aurora;
      ctx.fillRect(0, 0, width, height);

      // Twinkling background starfield
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(elapsed * s.speed + s.phase);
        const a = s.alpha * twinkle;
        ctx.fillStyle = `rgba(248, 250, 252, ${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();

        if (s.cross && twinkle > 0.8) {
          ctx.strokeStyle = `rgba(253, 230, 138, ${(a * 0.68).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          const arm = s.radius * 3.6;
          ctx.beginPath();
          ctx.moveTo(s.x - arm, s.y);
          ctx.lineTo(s.x + arm, s.y);
          ctx.moveTo(s.x, s.y - arm);
          ctx.lineTo(s.x, s.y + arm);
          ctx.stroke();
        }
      }

      // Floating warm bokeh embers
      for (const e of embers) {
        e.x += e.vx + Math.sin(elapsed * 0.7 + e.phase) * 0.12;
        e.y += e.vy;
        if (e.y < -16) {
          e.y = height + 16;
          e.x = Math.random() * width;
        }
        if (e.x < -16) e.x = width + 16;
        if (e.x > width + 16) e.x = -16;

        const a = e.alpha * (0.65 + 0.35 * Math.sin(elapsed * 1.4 + e.phase));
        const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.radius * 2.4);
        g.addColorStop(0, `${e.color}${a.toFixed(3)})`);
        g.addColorStop(1, `${e.color}0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Auto firework rhythm
      nextAutoLaunch -= dt;
      if (nextAutoLaunch <= 0 && rockets.length < 6) {
        launchRocket();
        if (Math.random() < 0.3) {
          schedule(() => launchRocket(), 210);
        }
        nextAutoLaunch = 1.2 + Math.random() * 1.1;
      }

      ctx.globalCompositeOperation = 'lighter';

      // Update & render rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 14) r.trail.shift();

        r.x += r.vx + Math.sin(elapsed * 12 + r.wobblePhase) * 0.22;
        r.y += r.vy;
        r.vy += 0.095;

        for (let t = 1; t < r.trail.length; t++) {
          const p0 = r.trail[t - 1];
          const p1 = r.trail[t];
          const ratio = t / r.trail.length;
          ctx.strokeStyle = r.color;
          ctx.globalAlpha = ratio * 0.72;
          ctx.lineWidth = ratio * 2.4;
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        const headGlow = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, 10);
        headGlow.addColorStop(0, '#ffffff');
        headGlow.addColorStop(0.45, r.color);
        headGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = headGlow;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 10, 0, Math.PI * 2);
        ctx.fill();

        if (r.vy >= -0.45 || r.y <= r.targetY) {
          spawnBurst(
            r.x,
            r.y,
            r.color,
            r.secondaryColor,
            r.burstType,
            r.isFinale ? 1.24 : 1,
          );
          rockets.splice(i, 1);
        }
      }

      // Expanding shockwave rings
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life -= dt * 1.45;
        sw.radius += (sw.maxRadius - sw.radius) * 0.14;
        if (sw.life <= 0) {
          shockwaves.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = sw.life * 0.34;
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 1.6 * sw.life;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Update & render burst particles
      const dragStep = Math.pow(0.965, dt * 60);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        const d = p.willow ? Math.pow(p.drag, dt * 60) : dragStep;
        p.vx *= d;
        p.vy *= d;
        p.vy += p.gravity * dt * 60;
        p.x += p.vx * dt * 60;
        p.y += p.vy * dt * 60;
        p.life -= dt / p.maxLife;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle
          ? 0.6 + 0.4 * Math.sin(elapsed * 22 + p.twinkleOffset)
          : 1;
        const alpha = Math.max(0, p.life) * flicker;

        ctx.strokeStyle = p.color;
        ctx.globalAlpha = alpha * (p.willow ? 0.85 : 0.78);
        ctx.lineWidth = Math.max(0.6, p.size * (p.willow ? 0.9 : p.life));
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        ctx.fillStyle = p.life > 0.72 ? '#ffffff' : p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(0.5, p.size * p.life * 0.72), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      scheduledTimers.forEach((id) => window.clearTimeout(id));
      scheduledTimers.clear();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      launchSalvoRef.current = () => {};
      launchAtRef.current = () => {};
    };
  }, [isOpen, reducedMotion]);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    const x = e.clientX;
    const y = e.clientY;
    launchAtRef.current(x, y, Math.random() < 0.35);

    const id = ++rippleIdRef.current;
    setTapRipples((prev) => [...prev.slice(-4), { id, x, y }]);
    const tid = window.setTimeout(() => {
      rippleTimersRef.current.delete(tid);
      setTapRipples((prev) => prev.filter((r) => r.id !== id));
    }, 680);
    rippleTimersRef.current.add(tid);
  };

  const handleReplayReveal = () => {
    setRevealRunKey((k) => k + 1);
    launchSalvoRef.current(3);
    if (chimeTimerRef.current !== null) {
      window.clearTimeout(chimeTimerRef.current);
    }
    chimeTimerRef.current = window.setTimeout(() => {
      chimeTimerRef.current = null;
      audioRef.current?.playRevealChime();
    }, 360);
  };

  const handleLaunchFinale = () => {
    launchSalvoRef.current(5);
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Happy New Year 2027 Celebration"
      onPointerDown={handleCanvasPointerDown}
      className={`fixed inset-0 z-[90] bg-[#000000] text-white overflow-hidden select-none cursor-crosshair ${
        closing ? 'ny2027-backdrop-out' : 'ny2027-backdrop-in'
      }`}
    >
      {/* Full-viewport interactive fireworks & starfield canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full"
        aria-hidden="true"
      />

      {/* Ambient deep vignette keeping typography tack sharp */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(253,230,138,0.08) 0%, rgba(251,113,133,0.05) 26%, rgba(96,165,250,0.04) 48%, rgba(0,0,0,0.28) 68%, rgba(0,0,0,0.82) 100%)',
        }}
      />

      {/* Subtle tap ripples where users launch fireworks */}
      {tapRipples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          style={{ left: r.x, top: r.y }}
          className="ny2027-tap-ripple pointer-events-none fixed w-16 h-16 rounded-full border border-amber-200/70"
        />
      ))}

      {/* Top-right quiet Close button */}
      <div className="fixed top-4 right-4 sm:top-6 sm:right-6 z-20 pt-safe">
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close 2027 celebration"
          className="spring-tap min-h-[40px] min-w-[40px] flex items-center justify-center rounded-full bg-white/10 hover:bg-white/18 border border-white/18 text-white/90 backdrop-blur-xl transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Centered Hero Composition */}
      <div className="pointer-events-none relative z-10 h-full w-full overflow-y-auto flex flex-col items-center justify-center px-6 py-16 sm:py-20 text-center">
        {/* Seamless Glowing Z Emblem (fit style, black blends effortlessly into OLED sky) */}
        <div
          className="ny2027-reveal-up relative mb-2 sm:mb-3 flex items-center justify-center shrink-0"
          style={{ animationDelay: '40ms' }}
        >
          <div
            aria-hidden="true"
            className="ny2027-halo-pulse pointer-events-none absolute -inset-5 sm:-inset-7 rounded-full blur-2xl"
            style={{
              background:
                'conic-gradient(from 210deg, rgba(96,165,250,0.28), rgba(251,113,133,0.26), rgba(253,230,138,0.28), rgba(52,211,153,0.26), rgba(96,165,250,0.28))',
            }}
          />
          <div className="ny2027-z-float relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 flex items-center justify-center">
            <img
              src={ZYNX_LOGO_SRC}
              alt="ZynxOS"
              draggable={false}
              className="w-full h-full object-contain select-none drop-shadow-[0_0_24px_rgba(253,230,138,0.22)]"
            />
          </div>
        </div>

        {/* Eyebrow: Rabbit AI · ZynxOS */}
        <p
          className="ny2027-reveal-up text-[11px] sm:text-xs font-medium tracking-[0.32em] uppercase text-white/75 mb-1.5 sm:mb-2"
          style={{ animationDelay: '110ms' }}
        >
          Rabbit AI · ZynxOS
        </p>

        {/* Monumental Pure 2027 Numerals (no 6) */}
        <div
          key={revealRunKey}
          className="relative flex items-center justify-center leading-none my-1"
          aria-label="2027"
        >
          {/* Soft iridescent horizon flare behind 2027 */}
          <span
            aria-hidden="true"
            className="ny2027-horizon-flare pointer-events-none absolute left-1/2 top-1/2 w-[125%] h-14 sm:h-20 rounded-full"
          />

          {/* Expanding concentric shockwave rings */}
          <span
            aria-hidden="true"
            className="ny2027-shockwave pointer-events-none absolute left-1/2 top-1/2 w-40 h-40 sm:w-56 sm:h-56 rounded-full border border-amber-200/70"
          />
          <span
            aria-hidden="true"
            className="ny2027-shockwave-delayed pointer-events-none absolute left-1/2 top-1/2 w-40 h-40 sm:w-56 sm:h-56 rounded-full border border-sky-300/55"
          />

          <h1
            className="relative font-display font-bold tracking-[-0.03em] flex items-center justify-center px-2 py-1"
            style={{ fontSize: 'clamp(4.6rem, 20vw, 11.75rem)', lineHeight: 1 }}
          >
            {YEAR_DIGITS.map((digit, index) => (
              <span
                key={index}
                className="ny2027-digit-rise inline-block px-[0.01em]"
                style={{ animationDelay: `${140 + index * 95}ms` }}
              >
                <span className="ny2027-numeral-sheen inline-block">
                  {digit}
                </span>
              </span>
            ))}
          </h1>
        </div>

        {/* Subtitle */}
        <p
          className="ny2027-reveal-up mt-2.5 sm:mt-3 text-sm sm:text-base md:text-lg font-medium text-neutral-200/90 max-w-md tracking-tight"
          style={{ animationDelay: '360ms' }}
        >
          Happy New Year · Crafted for what comes next
        </p>

        {/* Live Countdown or Welcome to 2027 */}
        <div
          className="ny2027-reveal-up mt-5 sm:mt-7"
          style={{ animationDelay: '480ms' }}
        >
          {countdown.arrived ? (
            <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/[0.08] border border-white/20 backdrop-blur-xl shadow-[0_0_32px_rgba(253,230,138,0.18)]">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span className="font-display text-sm sm:text-base font-semibold tracking-wide ny2027-numeral-sheen">
                Welcome to 2027
              </span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-2 sm:gap-3 font-mono-code">
                {Number(countdown.days) > 0 && (
                  <>
                    <CountdownUnit value={countdown.days} label="Days" />
                    <span className="text-xl sm:text-2xl text-white/35 pb-4">:</span>
                  </>
                )}
                <CountdownUnit value={countdown.hours} label="Hours" />
                <span className="text-xl sm:text-2xl text-white/35 pb-4">:</span>
                <CountdownUnit value={countdown.minutes} label="Min" />
                <span className="text-xl sm:text-2xl text-white/35 pb-4">:</span>
                <CountdownUnit value={countdown.seconds} label="Sec" />
              </div>
              <span className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-neutral-400">
                Countdown to Midnight
              </span>
            </div>
          )}
        </div>

        {/* Quiet interactive hint */}
        <p
          className="ny2027-reveal-up mt-4 sm:mt-5 mb-12 sm:mb-8 text-[11px] text-neutral-500 tracking-wide"
          style={{ animationDelay: '600ms' }}
        >
          Tap anywhere in the sky to launch fireworks
        </p>
      </div>

      {/* Bottom Floating Controls */}
      <div
        className="ny2027-reveal-up fixed bottom-4 sm:bottom-8 left-0 right-0 z-20 px-4 pb-safe flex items-center justify-center"
        style={{ animationDelay: '520ms' }}
      >
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={handleLaunchFinale}
            className="spring-tap min-h-[40px] px-4 rounded-full bg-white/10 hover:bg-white/18 border border-amber-200/35 text-xs font-medium text-amber-100 backdrop-blur-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>Launch Fireworks</span>
          </button>

          <button
            type="button"
            onClick={handleReplayReveal}
            className="spring-tap min-h-[40px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/16 border border-white/15 text-xs font-medium text-neutral-100 backdrop-blur-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-sky-300" />
            <span>Replay Reveal</span>
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((prev) => !prev)}
            aria-label={soundEnabled ? 'Mute celebration sound' : 'Enable celebration sound'}
            className="spring-tap min-h-[40px] px-3.5 rounded-full bg-white/[0.08] hover:bg-white/16 border border-white/15 text-xs font-medium text-neutral-100 backdrop-blur-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            {soundEnabled ? (
              <>
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
                <span>Sound On</span>
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5 text-neutral-400" />
                <span>Sound Off</span>
              </>
            )}
          </button>

          {onOpenWrapped && (
            <button
              type="button"
              onClick={onOpenWrapped}
              className="spring-tap min-h-[40px] px-4 rounded-full bg-gradient-to-r from-sky-400/20 via-rose-400/20 to-amber-300/20 hover:from-sky-400/30 hover:via-rose-400/30 hover:to-amber-300/30 border border-white/25 text-xs font-semibold text-white backdrop-blur-xl flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-rose-300" />
              <span>2026 Wrapped</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleClose}
            className="spring-tap min-h-[40px] px-5 rounded-full bg-white text-black hover:bg-neutral-200 text-xs font-semibold flex items-center gap-1.5 shadow-[0_6px_28px_rgba(255,255,255,0.22)] transition-colors cursor-pointer"
          >
            <span>Enter Rabbit AI</span>
          </button>
        </div>
      </div>
    </div>
  );
};

const CountdownUnit: React.FC<{ value: string; label: string }> = ({
  value,
  label,
}) => (
  <div className="flex flex-col items-center gap-1">
    <div className="min-w-[52px] sm:min-w-[64px] h-[52px] sm:h-[64px] px-2 rounded-2xl bg-white/[0.06] border border-white/14 backdrop-blur-xl flex items-center justify-center shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
      <span className="text-xl sm:text-2xl font-semibold text-white tracking-tight">
        {value}
      </span>
    </div>
    <span className="text-[9px] sm:text-[10px] uppercase tracking-[0.16em] text-neutral-400">
      {label}
    </span>
  </div>
);
