import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, Heart, MessageCircle, RotateCcw } from 'lucide-react';
import { useMemo, useState } from 'react';

export default function ChoiceSection({ choice, onRevisitTop }) {
  const [selectedOption, setSelectedOption] = useState(null);

  const eyebrow = choice?.eyebrow || '';
  const prompt = choice?.prompt || '';
  const acceptLabel = choice?.acceptLabel || '';
  const timeLabel = choice?.timeLabel || '';
  const timeResponse = choice?.timeResponse || '';

  const whatsappUrl = useMemo(() => {
    const cleanPhone = String(choice?.whatsappNumber || '').replace(
      /[^\d]/g,
      ''
    );
    if (!cleanPhone) return '#';
    const text = encodeURIComponent(choice?.whatsappMessage || '');
    return `https://wa.me/${cleanPhone}?text=${text}`;
  }, [choice]);

  const handleTalkClick = () => {
    setSelectedOption('talk');
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <section
      id="choice"
      className="relative z-10 flex min-h-[85dvh] flex-col items-center justify-center px-5 py-24 text-center sm:px-8 sm:py-32"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.35 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="glass-panel mx-auto w-full max-w-2xl rounded-3xl px-6 py-10 sm:px-12 sm:py-14"
      >
        <p className="text-xs font-medium uppercase tracking-[0.26em] text-gold/85">
          {eyebrow}
        </p>

        <h2 className="text-glow-warm mt-5 font-serif text-3xl font-light leading-snug text-warm sm:text-5xl">
          {prompt}
        </h2>

        <div className="luminous-divider mx-auto my-8 w-28" />

        <div className="flex flex-col items-stretch justify-center gap-4 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={handleTalkClick}
            className="group inline-flex items-center justify-center gap-2.5 rounded-2xl border border-rose/45 bg-gradient-to-r from-rose/25 via-lavender/20 to-gold/20 px-7 py-4 text-sm font-medium tracking-wide text-warm shadow-[0_0_35px_rgba(255,143,163,0.2)] transition duration-300 hover:border-rose/75 hover:shadow-[0_0_45px_rgba(255,143,163,0.34)] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/70 sm:text-base"
          >
            <MessageCircle className="h-4 w-4 text-rose transition-transform duration-300 group-hover:scale-110" />
            <span>{acceptLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => setSelectedOption('time')}
            className="inline-flex items-center justify-center rounded-2xl border border-warm/15 bg-white/[0.03] px-7 py-4 text-sm font-medium tracking-wide text-warm/80 transition duration-300 hover:border-lavender/40 hover:bg-white/[0.07] hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60 sm:text-base"
          >
            {timeLabel}
          </button>
        </div>

        <AnimatePresence mode="wait">
          {selectedOption === 'talk' && (
            <motion.div
              key="talk-response"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.55 }}
              className="mt-8 rounded-2xl border border-rose/25 bg-rose/[0.07] px-5 py-5"
            >
              <p className="font-serif text-xl text-warm/95 sm:text-2xl">
                Opening WhatsApp for you...
              </p>
              <p className="mt-2 text-xs text-warm/65 sm:text-sm">
                If it didn&apos;t open automatically, you can continue directly below:
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-full border border-rose/40 bg-rose/15 px-5 py-2.5 text-xs font-medium tracking-wide text-warm transition hover:bg-rose/25"
              >
                <span>Open WhatsApp Chat</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </motion.div>
          )}

          {selectedOption === 'time' && (
            <motion.div
              key="time-response"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.6 }}
              className="mt-8 rounded-2xl border border-lavender/25 bg-lavender/[0.07] px-6 py-6"
            >
              <Heart className="mx-auto mb-3 h-5 w-5 text-rose/80" />
              <p className="font-serif text-2xl font-light leading-relaxed text-warm/95 sm:text-3xl">
                {timeResponse}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={onRevisitTop}
            className="inline-flex items-center gap-2 text-xs tracking-[0.16em] text-warm/45 uppercase transition hover:text-lavender/85 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Read from the beginning</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
