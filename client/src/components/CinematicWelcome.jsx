import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';

export default function CinematicWelcome({ displayName, welcome, onContinue }) {
  const greetingPrefix = welcome?.greetingPrefix || 'Hey,';
  const subheadline = welcome?.subheadline || '';
  const paragraphs = welcome?.paragraphs || [];
  const continueLabel = welcome?.continueLabel || 'Continue';

  return (
    <section
      id="welcome"
      className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-6 py-20 text-center sm:px-10"
    >
      <div className="mx-auto max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="text-xs font-medium uppercase tracking-[0.28em] text-gold/85">
            Just for you
          </p>
          <h1 className="text-glow-warm mt-5 font-serif text-5xl font-light tracking-tight text-warm sm:text-7xl">
            {greetingPrefix}{' '}
            <span className="italic text-lavender">{displayName}</span>...
          </h1>
        </motion.div>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: 0.75, ease: [0.22, 1, 0.36, 1] }}
          className="mt-7 font-serif text-2xl font-normal text-warm/90 sm:text-4xl"
        >
          {subheadline}
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.0, delay: 1.45 }}
          className="luminous-divider mx-auto my-9 w-36"
        />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1.0, delay: 1.7, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4 text-base leading-relaxed text-warm/72 sm:text-lg"
        >
          {paragraphs.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 2.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-12"
        >
          <button
            type="button"
            onClick={onContinue}
            className="group relative inline-flex items-center gap-3 rounded-full border border-warm/20 bg-white/[0.04] px-8 py-4 text-sm font-medium tracking-[0.14em] text-warm uppercase shadow-[0_0_35px_rgba(200,182,255,0.12)] backdrop-blur-md transition duration-300 hover:border-lavender/55 hover:bg-lavender/10 hover:shadow-[0_0_45px_rgba(200,182,255,0.28)] focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender/70"
          >
            <span>{continueLabel}</span>
            <ArrowDown className="h-4 w-4 text-lavender transition-transform duration-300 group-hover:translate-y-1" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
