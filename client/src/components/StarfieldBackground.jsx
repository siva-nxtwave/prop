import { useEffect, useRef } from 'react';
import { getThemeById } from '../config/themes';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function StarfieldBackground({
  intensity = 'calm',
  themeId = 'moonlight',
}) {
  const canvasRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const activeTheme = getThemeById(themeId);
  const isStarlit = themeId === 'starlit-dreams';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    let animationFrameId = null;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const palette = activeTheme.particleColors;

    const starCount = isStarlit
      ? Math.min(165, Math.floor((width * height) / 9000))
      : intensity === 'radiant'
        ? Math.min(145, Math.floor((width * height) / 10000))
        : Math.min(105, Math.floor((width * height) / 13500));

    const particleCount = intensity === 'radiant' ? 24 : 16;

    const stars = Array.from({ length: starCount }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      radius: Math.random() * 1.3 + 0.35,
      baseAlpha: Math.random() * 0.55 + 0.18,
      twinkleSpeed: Math.random() * 0.014 + 0.005,
      phase: Math.random() * Math.PI * 2,
      constellationNode: isStarlit && idx < 22,
      color: palette[Math.floor(Math.random() * palette.length)],
    }));

    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random(),
      y: Math.random(),
      radius: Math.random() * 2.1 + 1.0,
      vx: (Math.random() - 0.5) * 0.00016,
      vy: -(Math.random() * 0.00018 + 0.00006),
      alpha: Math.random() * 0.22 + 0.07,
      color: palette[Math.floor(Math.random() * palette.length)],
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

      if (isStarlit) {
        const nodes = stars.filter((s) => s.constellationNode);
        const maxDist = Math.min(width, height) * 0.22;
        ctx.lineWidth = 0.6;
        for (let i = 0; i < nodes.length; i += 1) {
          for (let j = i + 1; j < nodes.length; j += 1) {
            const dx = (nodes[i].x - nodes[j].x) * width;
            const dy = (nodes[i].y - nodes[j].y) * height;
            const dist = Math.hypot(dx, dy);
            if (dist < maxDist) {
              const lineAlpha = (1 - dist / maxDist) * 0.14;
              ctx.beginPath();
              ctx.moveTo(nodes[i].x * width, nodes[i].y * height);
              ctx.lineTo(nodes[j].x * width, nodes[j].y * height);
              ctx.strokeStyle = `rgba(167, 139, 250, ${lineAlpha})`;
              ctx.stroke();
            }
          }
        }
      }

      for (const star of stars) {
        const twinkle = reducedMotion
          ? 0
          : Math.sin(tick * star.twinkleSpeed + star.phase) * 0.24;
        const alpha = Math.max(0.05, Math.min(0.92, star.baseAlpha + twinkle));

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
  }, [intensity, reducedMotion, activeTheme, isStarlit]);

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden night-gradient"
      aria-hidden="true"
    >
      <div className="animate-aurora-slow absolute -top-32 left-1/2 h-[34rem] w-[42rem] -translate-x-1/2 rounded-full bg-gold/[0.07] blur-[125px]" />
      <div className="animate-aurora-slow absolute bottom-[-10rem] left-[-6rem] h-[26rem] w-[26rem] rounded-full bg-rose/[0.055] blur-[110px]" />
      <div className="animate-aurora-slow absolute right-[-6rem] top-1/3 h-[24rem] w-[24rem] rounded-full bg-lavender/[0.05] blur-[110px]" />

      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <div className="film-grain absolute inset-0" />

      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at center, transparent 54%, ${activeTheme.vignetteColor} 100%)`,
        }}
      />
    </div>
  );
}
