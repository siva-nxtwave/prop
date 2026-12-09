import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

const STAR_COLORS = [
  '255, 248, 245', // warm white
  '200, 182, 255', // soft lavender
  '217, 183, 126', // subtle gold
  '255, 143, 163', // rose pink
];

export default function StarfieldBackground({ intensity = 'calm' }) {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animationFrameId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const starCount =
      intensity === 'radiant'
        ? Math.min(160, Math.floor((width * height) / 9500))
        : Math.min(115, Math.floor((width * height) / 13000));

    const particleCount = intensity === 'radiant' ? 28 : 18;

    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: Math.random() * 1.35 + 0.35,
      baseAlpha: Math.random() * 0.6 + 0.2,
      twinkleSpeed: Math.random() * 0.015 + 0.005,
      phase: Math.random() * Math.PI * 2,
      color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
    }));

    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: Math.random() * 2.2 + 1.1,
      vx: (Math.random() - 0.5) * 0.00018,
      vy: -(Math.random() * 0.00022 + 0.00008),
      alpha: Math.random() * 0.25 + 0.08,
      color:
        Math.random() > 0.45
          ? '200, 182, 255'
          : Math.random() > 0.5
            ? '255, 143, 163'
            : '217, 183, 126',
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let tick = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);
      tick += 1;

      for (const star of stars) {
        const twinkle = reducedMotion
          ? 0
          : Math.sin(tick * star.twinkleSpeed + star.phase) * 0.28;
        const alpha = Math.max(0.08, Math.min(0.95, star.baseAlpha + twinkle));

        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${star.color}, ${alpha})`;
        ctx.fill();
      }

      for (const mote of particles) {
        if (!reducedMotion) {
          mote.x += mote.vx;
          mote.y += mote.vy;

          if (mote.y < -0.05) mote.y = 1.05;
          if (mote.x < -0.05) mote.x = 1.05;
          if (mote.x > 1.05) mote.x = -0.05;
        }

        const px = mote.x * width;
        const py = mote.y * height;
        const gradient = ctx.createRadialGradient(
          px,
          py,
          0,
          px,
          py,
          mote.radius * 4.5
        );
        gradient.addColorStop(0, `rgba(${mote.color}, ${mote.alpha})`);
        gradient.addColorStop(1, `rgba(${mote.color}, 0)`);

        ctx.beginPath();
        ctx.arc(px, py, mote.radius * 4.5, 0, Math.PI * 2);
        ctx.fillStyle = gradient;
        ctx.fill();
      }

      if (!reducedMotion) {
        animationFrameId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationFrameId) {
        window.cancelAnimationFrame(animationFrameId);
      }
    };
  }, [intensity, reducedMotion]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden night-gradient"
      aria-hidden="true"
    >
      {/* Subtle atmospheric nebula glows */}
      <div className="animate-aurora-slow absolute -top-32 left-1/2 h-[34rem] w-[42rem] -translate-x-1/2 rounded-full bg-lavender/[0.06] blur-[120px]" />
      <div className="animate-aurora-slow absolute bottom-[-10rem] left-[-6rem] h-[26rem] w-[26rem] rounded-full bg-rose/[0.045] blur-[110px]" />
      <div className="animate-aurora-slow absolute right-[-6rem] top-1/3 h-[24rem] w-[24rem] rounded-full bg-gold/[0.04] blur-[110px]" />

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Subtle vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, transparent 52%, rgba(5, 5, 5, 0.72) 100%)',
        }}
      />
    </div>
  );
}
