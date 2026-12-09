import { motion } from 'framer-motion';
import { ArrowDown, Sparkles } from 'lucide-react';
import { useState } from 'react';

export default function EmotionsSection({ emotions, onNextSection }) {
  const [focusedIndex, setFocusedIndex] = useState(null);

  const eyebrow = emotions?.eyebrow || '';
  const title = emotions?.title || '';
  const statements = emotions?.statements || [];

  return (
    <section
      id="emotions"
      className="relative z-10 mx-auto max-w-4xl px-5 py-24 sm:px-8 sm:py-32"
    >
      <motion.header
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.45 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="mb-14 text-center sm:mb-20"
      >
        <p className="text-xs font-medium uppercase tracking-[0.26em] text-rose/85">
          {eyebrow}
        </p>
        <h2 className="text-glow-warm mx-auto mt-4 max-w-2xl font-serif text-4xl font-light leading-tight text-warm sm:text-6xl">
          {title}
        </h2>
        <p className="mt-4 text-xs tracking-wide text-warm/50 sm:text-sm">
          Tap any thought to hold it closer in the light
        </p>
      </motion.header>

      <div className="space-y-5 sm:space-y-6">
        {statements.map((statement, index) => {
          const isFocused = focusedIndex === index;

          return (
            <motion.button
              key={index}
              type="button"
              onClick={() => setFocusedIndex(isFocused ? null : index)}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{
                duration: 0.8,
                delay: index * 0.08,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`group relative w-full overflow-hidden rounded-3xl border px-6 py-7 text-left transition duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/60 sm:px-10 sm:py-8 ${
                isFocused
                  ? 'border-rose/45 bg-gradient-to-r from-rose/[0.11] via-lavender/[0.08] to-transparent shadow-[0_0_50px_rgba(255,143,163,0.16)]'
                  : 'border-white/[0.08] bg-white/[0.025] hover:border-lavender/30 hover:bg-white/[0.045]'
              }`}
            >
              {/* Soft spotlight halo */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl transition duration-700 ${
                  isFocused
                    ? 'bg-rose/25 opacity-100'
                    : 'bg-lavender/15 opacity-0 group-hover:opacity-75'
                }`}
              />

              <div className="relative flex items-start gap-4 sm:gap-6">
                <span
                  aria-hidden="true"
                  className={`mt-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition duration-500 ${
                    isFocused
                      ? 'border-rose/50 bg-rose/20 text-rose'
                      : 'border-warm/15 bg-white/[0.03] text-gold/75 group-hover:border-lavender/40 group-hover:text-lavender'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>

                <p
                  className={`font-serif text-2xl font-light leading-snug transition duration-500 sm:text-3xl ${
                    isFocused
                      ? 'text-glow-rose text-warm'
                      : 'text-warm/88 group-hover:text-warm'
                  }`}
                >
                  &ldquo;{statement}&rdquo;
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.8, delay: 0.25 }}
        className="mt-16 flex justify-center sm:mt-20"
      >
        <button
          type="button"
          onClick={onNextSection}
          className="group inline-flex items-center gap-2.5 rounded-full border border-rose/30 bg-rose/[0.07] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-warm/90 shadow-[0_0_30px_rgba(255,143,163,0.14)] transition hover:border-rose/55 hover:bg-rose/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/60"
        >
          <span>One honest question</span>
          <ArrowDown className="h-3.5 w-3.5 text-rose transition-transform duration-300 group-hover:translate-y-0.5" />
        </button>
      </motion.div>
    </section>
  );
}
