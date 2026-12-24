import { motion, useScroll, useSpring } from 'framer-motion';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const reducedMotion = usePrefersReducedMotion();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-0 z-50 h-[2px] bg-warm/[0.06]"
    >
      <motion.div
        className="h-full origin-left bg-gradient-to-r from-gold/80 via-rose/80 to-lavender/80"
        style={{ scaleX: reducedMotion ? scrollYProgress : scaleX }}
      />
    </div>
  );
}
