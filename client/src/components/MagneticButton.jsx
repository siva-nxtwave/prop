import { motion } from 'framer-motion';
import { useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

export default function MagneticButton({
  children,
  className = '',
  strength = 0.22,
  type = 'button',
  ...props
}) {
  const buttonRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const canMagnetize =
    !reducedMotion &&
    typeof window !== 'undefined' &&
    window.matchMedia?.('(pointer: fine)').matches;

  const handleMouseMove = (event) => {
    if (!canMagnetize || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const relX = event.clientX - (rect.left + rect.width / 2);
    const relY = event.clientY - (rect.top + rect.height / 2);
    setOffset({
      x: Math.max(-10, Math.min(10, relX * strength)),
      y: Math.max(-8, Math.min(8, relY * strength)),
    });
  };

  const handleMouseLeave = () => {
    if (offset.x !== 0 || offset.y !== 0) {
      setOffset({ x: 0, y: 0 });
    }
  };

  return (
    <motion.button
      ref={buttonRef}
      type={type}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: offset.x, y: offset.y }}
      transition={{ type: 'spring', stiffness: 260, damping: 20, mass: 0.4 }}
      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}
