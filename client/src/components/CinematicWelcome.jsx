import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import MagneticButton from './MagneticButton';

export default function CinematicWelcome({ displayName, welcome, onContinue }) {
  const sectionRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const haloY = useTransform(scrollYProgress, [0, 1], [0, 72]);
  const contentY = useTransform(scrollYProgress, [0, 1], [0, 26]);

  const greetingPrefix = welcome?.greetingPrefix || 'Hey,';
  const subheadline = welcome?.subheadline || '';
  const paragraphs = welcome?.paragraphs || [];
  const continueLabel = welcome?.continueLabel || 'Continue';

  return (
    <section
      ref={sectionRef}
      id="welcome"
      className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-6 py-24 text-center sm:px-10"
    >
      <motion.div
        aria-hidden="true"
        style={reducedMotion ? undefined : { y: haloY }}
        className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold/[0.08] blur-[95px] sm:h-96 sm:w-96"
      />

      <motion.div
        style={reducedMotion ? undefined : { y: contentY }}
        className="relative mx-auto max-w-2xl"
      >
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-gold/85">
            Just for you
          </p>
          <h1 className="text-glow-warm mt-5 font-serif text-5xl font-light tracking-tight text-warm sm:text-7xl">
            {greetingPrefix}{' '}
            <span className="italic text-gold">{displayName}</span>...
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 font-serif text-2xl font-normal text-warm/90 sm:text-4xl"
        >
          {subheadline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, scaleX: 0.65 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.9, delay: 1.15 }}
          className="luminous-divider mx-auto my-9 w-36"
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.95, delay: 1.35, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4 text-base leading-relaxed text-muted sm:text-lg"
        >
          {paragraphs.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 1.85, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12"
        >
          <MagneticButton
            onClick={onContinue}
            className="group relative inline-flex min-h-[48px] items-center gap-3 rounded-full border border-gold/30 bg-surface/60 px-8 py-4 text-sm font-medium uppercase tracking-[0.14em] text-warm shadow-[0_0_35px_rgba(217,183,126,0.12)] backdrop-blur-md transition duration-300 hover:border-gold/65 hover:bg-gold/10 hover:shadow-[0_0_45px_rgba(217,183,126,0.24)] focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/70"
          >
            <span>{continueLabel}</span>
            <ArrowDown className="h-4 w-4 text-gold transition-transform duration-300 group-hover:translate-y-1" />
          </MagneticButton>
        </motion.div>
      </motion.div>
    </section>
  );
}
