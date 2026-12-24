import gsap from 'gsap';
import { ArrowDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import MagneticButton from './MagneticButton';

const PETALS = [
  { left: '8%', delay: '0s', duration: '14s', size: 16, rotate: 18 },
  { left: '22%', delay: '3.2s', duration: '17s', size: 13, rotate: -25 },
  { left: '37%', delay: '1.4s', duration: '15s', size: 18, rotate: 34 },
  { left: '54%', delay: '5.1s', duration: '16s', size: 14, rotate: -14 },
  { left: '68%', delay: '2.3s', duration: '13s', size: 17, rotate: 28 },
  { left: '81%', delay: '4.4s', duration: '18s', size: 15, rotate: -32 },
  { left: '91%', delay: '0.8s', duration: '15.5s', size: 13, rotate: 15 },
];

export default function ProposalReveal({ proposal, onNextSection }) {
  const sectionRef = useRef(null);
  const heartPathRef = useRef(null);
  const heartGlowRef = useRef(null);
  const preludeRef = useRef(null);
  const questionRef = useRef(null);
  const reassuranceRef = useRef(null);
  const ctaRef = useRef(null);

  const [hasEntered, setHasEntered] = useState(false);
  const reducedMotion = usePrefersReducedMotion();

  const eyebrow = proposal?.eyebrow || '';
  const prelude = proposal?.prelude || '';
  const question = proposal?.question || '';
  const reassurance = proposal?.reassurance || [];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;

    if (reducedMotion) {
      setHasEntered(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setHasEntered(true);
          observer.disconnect();
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  useEffect(() => {
    if (!hasEntered) return undefined;

    const path = heartPathRef.current;
    if (!path) return undefined;

    const length = path.getTotalLength();

    if (reducedMotion) {
      path.style.strokeDasharray = `${length}`;
      path.style.strokeDashoffset = '0';
      return undefined;
    }

    const ctx = gsap.context(() => {
      gsap.set(path, {
        strokeDasharray: length,
        strokeDashoffset: length,
        opacity: 0.9,
      });
      gsap.set(heartGlowRef.current, { opacity: 0, scale: 0.85 });
      gsap.set(preludeRef.current, { opacity: 0, y: 18 });
      gsap.set(questionRef.current, { opacity: 0, y: 24, scale: 0.97 });
      gsap.set(reassuranceRef.current, { opacity: 0, y: 18 });
      gsap.set(ctaRef.current, { opacity: 0, y: 12 });

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      tl.to(preludeRef.current, { opacity: 1, y: 0, duration: 1.0 })
        .to(
          path,
          { strokeDashoffset: 0, duration: 2.6, ease: 'power2.inOut' },
          '-=0.35'
        )
        .to(
          heartGlowRef.current,
          { opacity: 0.85, scale: 1, duration: 1.8, ease: 'sine.out' },
          '-=1.6'
        )
        .to(
          questionRef.current,
          { opacity: 1, y: 0, scale: 1, duration: 1.25 },
          '-=1.1'
        )
        .to(reassuranceRef.current, { opacity: 1, y: 0, duration: 1.05 }, '-=0.45')
        .to(ctaRef.current, { opacity: 1, y: 0, duration: 0.8 }, '-=0.35');
    }, sectionRef);

    return () => ctx.revert();
  }, [hasEntered, reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id="proposal"
      className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-5 py-28 text-center sm:px-8"
    >
      {/* Glowing Moon */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[8%] top-[10%] sm:right-[14%] sm:top-[12%]"
      >
        <div className="relative h-24 w-24 sm:h-32 sm:w-32">
          <div className="animate-pulse-soft absolute -inset-10 rounded-full bg-warm/10 blur-2xl" />
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-warm via-warm/80 to-gold/40 opacity-85 shadow-[0_0_65px_rgba(255,248,245,0.35)]" />
          <div className="absolute right-2 top-1.5 h-20 w-20 rounded-full bg-base/45 blur-[2px] sm:h-28 sm:w-28" />
        </div>
      </div>

      {/* Drifting Rose Petals */}
      {!reducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          {PETALS.map((petal, idx) => (
            <svg
              key={idx}
              viewBox="0 0 24 24"
              style={{
                left: petal.left,
                width: `${petal.size}px`,
                height: `${petal.size}px`,
                animation: `petalFall ${petal.duration} linear ${petal.delay} infinite`,
                transform: `rotate(${petal.rotate}deg)`,
              }}
              className="absolute -top-8 opacity-0"
            >
              <path
                d="M12 2C7.5 6.2 4 10.6 5.2 15.6C6.2 19.7 9.6 21.8 12 22C14.4 21.8 17.8 19.7 18.8 15.6C20 10.6 16.5 6.2 12 2Z"
                fill="rgb(var(--accent-secondary) / 0.28)"
              />
            </svg>
          ))}
        </div>
      )}

      <style>{`
        @keyframes petalFall {
          0% {
            transform: translate3d(0, -10vh, 0) rotate(0deg);
            opacity: 0;
          }
          12% {
            opacity: 0.65;
          }
          85% {
            opacity: 0.45;
          }
          100% {
            transform: translate3d(42px, 105vh, 0) rotate(190deg);
            opacity: 0;
          }
        }
      `}</style>

      {/* Luminous Heart Constellation + Proposal Text */}
      <div className="relative mx-auto flex max-w-3xl flex-col items-center">
        {/* Heart-shaped light animation behind the centerpiece */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative mb-2 flex h-36 w-44 items-center justify-center sm:h-44 sm:w-52"
        >
          <div
            ref={heartGlowRef}
            className="absolute inset-4 rounded-full bg-gradient-to-tr from-rose/25 via-lavender/20 to-gold/25 blur-3xl"
          />
          <svg
            viewBox="0 0 200 180"
            className="relative h-full w-full overflow-visible drop-shadow-[0_0_18px_rgba(255,143,163,0.45)]"
          >
            <defs>
              <linearGradient
                id="heartLightGrad"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="rgb(var(--accent-tertiary))" />
                <stop offset="50%" stopColor="rgb(var(--accent-secondary))" />
                <stop offset="100%" stopColor="rgb(var(--accent-primary))" />
              </linearGradient>
            </defs>
            <path
              ref={heartPathRef}
              d="M100 158 C100 158 26 112 26 62 C26 36 46 20 70 20 C86 20 96 30 100 40 C104 30 114 20 130 20 C154 20 174 36 174 62 C174 112 100 158 100 158 Z"
              fill="none"
              stroke="url(#heartLightGrad)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        <p className="mb-3 text-xs font-medium uppercase tracking-[0.26em] text-gold/85">
          {eyebrow}
        </p>

        <p
          ref={preludeRef}
          className="font-serif text-2xl italic text-lavender/95 sm:text-3xl"
        >
          {prelude}
        </p>

        <h2
          ref={questionRef}
          className="text-glow-rose mt-6 font-serif text-4xl font-normal leading-tight tracking-tight text-warm sm:text-6xl md:text-[64px]"
        >
          {question}
        </h2>

        <div className="luminous-divider mx-auto my-9 w-36" />

        <div
          ref={reassuranceRef}
          className="max-w-xl space-y-3.5 text-base leading-relaxed text-warm/80 sm:text-lg"
        >
          {reassurance.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>

        <div ref={ctaRef} className="mt-12">
          <MagneticButton
            onClick={onNextSection}
            className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-full border border-gold/35 bg-gold/[0.08] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-warm shadow-[0_0_32px_rgba(217,183,126,0.16)] transition hover:border-gold/60 hover:bg-gold/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
          >
            <span>Your choice</span>
            <ArrowDown className="h-3.5 w-3.5 text-gold transition-transform duration-300 group-hover:translate-y-0.5" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}
