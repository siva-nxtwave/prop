import { motion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { useState } from 'react';
import MagneticButton from './MagneticButton';

export default function StorySection({ story, onNextSection }) {
  const [activeIndex, setActiveIndex] = useState(0);

  const eyebrow = story?.eyebrow || '';
  const title = story?.title || '';
  const paragraphs = story?.paragraphs || [];

  return (
    <section
      id="story"
      className="relative z-10 mx-auto max-w-3xl px-5 py-24 sm:px-8 sm:py-32"
    >
      <motion.header
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.45 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="mb-16 text-center sm:mb-24"
      >
        <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold/85">
          {eyebrow}
        </p>
        <h2 className="text-glow-warm mt-4 font-serif text-4xl font-light text-warm sm:text-6xl">
          {title}
        </h2>
        <div className="luminous-divider mx-auto mt-6 w-28" />
      </motion.header>

      <div className="relative pl-6 sm:pl-12">
        <div
          className="absolute bottom-6 left-2 top-3 w-px bg-gradient-to-b from-gold/45 via-rose/25 to-transparent sm:left-4"
          aria-hidden="true"
        />

        <div className="space-y-9 sm:space-y-12">
          {paragraphs.map((text, index) => {
            const isActive = activeIndex === index;
            const isOpening = index === 0;
            const isClosing = index === paragraphs.length - 1;

            return (
              <motion.article
                key={index}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{
                  duration: 0.85,
                  delay: 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                onViewportEnter={() => setActiveIndex(index)}
                onClick={() => setActiveIndex(index)}
                className={`group relative cursor-default rounded-2xl px-5 py-6 transition duration-500 sm:px-8 sm:py-8 ${
                  isOpening || isClosing ? 'border-l-2 border-l-gold/50' : ''
                } ${
                  isActive
                    ? 'editorial-card-active'
                    : 'editorial-card hover:border-gold/30'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`absolute -left-[22px] top-8 h-2.5 w-2.5 rounded-full transition duration-500 sm:-left-[38px] sm:top-10 ${
                    isActive
                      ? 'scale-125 bg-gold shadow-[0_0_16px_rgba(217,183,126,0.9)]'
                      : 'bg-warm/30 group-hover:bg-gold/75'
                  }`}
                />

                <span className="mb-2 block text-[11px] font-medium uppercase tracking-[0.22em] text-gold/70">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <p
                  className={`font-serif text-2xl font-light leading-relaxed text-warm/95 sm:text-[28px] sm:leading-[1.55] ${
                    isClosing ? 'italic' : ''
                  }`}
                >
                  {text}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, delay: 0.2 }}
        className="mt-16 flex justify-center sm:mt-20"
      >
        <MagneticButton
          onClick={onNextSection}
          className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-full border border-warm/20 bg-surface/60 px-6 py-3 text-xs font-medium uppercase tracking-[0.2em] text-warm/80 transition hover:border-gold/50 hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
        >
          <span>Things left unspoken</span>
          <ArrowDown className="h-3.5 w-3.5 text-gold transition-transform duration-300 group-hover:translate-y-0.5" />
        </MagneticButton>
      </motion.div>
    </section>
  );
}
