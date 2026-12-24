import { motion } from 'framer-motion';
import { ArrowDown, Sparkles } from 'lucide-react';
import { useState } from 'react';
import MagneticButton from './MagneticButton';

export default function EmotionsSection({ emotions, onNextSection }) {
  const [focusedIndex, setFocusedIndex] = useState(0);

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
        <p className="mt-4 text-xs tracking-wide text-muted sm:text-sm">
          Tap any thought to hold it closer in the light
        </p>
      </motion.header>

      <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
        {statements.map((statement, index) => {
          const isFocused = focusedIndex === index;
          const isWide = index === statements.length - 1;

          return (
            <motion.button
              key={index}
              type="button"
              onClick={() => setFocusedIndex(isFocused ? null : index)}
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{
                duration: 0.8,
                delay: index * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className={`group relative flex min-h-[144px] flex-col justify-between overflow-hidden rounded-3xl p-6 text-left transition duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/60 sm:p-8 ${
                isWide ? 'sm:col-span-2' : ''
              } ${
                isFocused
                  ? 'editorial-card-active border-rose/45 shadow-[0_0_45px_rgba(212,148,160,0.16)]'
                  : 'editorial-card hover:border-gold/35'
              }`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full blur-3xl transition duration-700 ${
                  isFocused
                    ? 'bg-rose/25 opacity-100'
                    : 'bg-gold/15 opacity-0 group-hover:opacity-75'
                }`}
              />

              <div className="relative flex items-center justify-between gap-4">
                <span className="font-serif text-sm italic tracking-wider text-gold/80">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition duration-500 ${
                    isFocused
                      ? 'border-rose/50 bg-rose/20 text-rose'
                      : 'border-warm/20 bg-surface/60 text-gold/80 group-hover:border-gold/45 group-hover:text-gold'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              </div>

              <p
                className={`relative mt-5 font-serif text-2xl font-light leading-snug transition duration-500 sm:text-[26px] ${
                  isFocused
                    ? 'text-glow-rose text-warm'
                    : 'text-warm/90 group-hover:text-warm'
                }`}
              >
                &ldquo;{statement}&rdquo;
              </p>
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
        <MagneticButton
          onClick={onNextSection}
          className="group inline-flex min-h-[46px] items-center gap-2.5 rounded-full border border-rose/35 bg-rose/[0.08] px-7 py-3.5 text-xs font-medium uppercase tracking-[0.2em] text-warm shadow-[0_0_30px_rgba(212,148,160,0.14)] transition hover:border-rose/60 hover:bg-rose/15 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/60"
        >
          <span>One honest question</span>
          <ArrowDown className="h-3.5 w-3.5 text-rose transition-transform duration-300 group-hover:translate-y-0.5" />
        </MagneticButton>
      </motion.div>
    </section>
  );
}
