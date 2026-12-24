import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ExternalLink,
  Flower2,
  Heart,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import MagneticButton from './MagneticButton';

export default function ChoiceSection({
  choice,
  onRevisitTop,
  onOptionsDisplayed,
  onSelectResponse,
  onButtonClick,
  onContactClick,
}) {
  const sectionRef = useRef(null);
  const optionsReportedRef = useRef(false);

  const [selectedOption, setSelectedOption] = useState(null);

  const eyebrow = choice?.eyebrow || '';
  const prompt = choice?.prompt || '';
  const acceptLabel = choice?.acceptLabel || "I'd like to talk to you ❤️";
  const timeLabel = choice?.timeLabel || 'I need some time.';
  const declineLabel = choice?.declineLabel || 'Not interested';

  const timeResponse =
    choice?.timeResponse ||
    "That's okay. Take all the time you need. There's no pressure, no expectations. Whenever you're comfortable, I'd be happy to talk. Until then, take care.";
  const declineResponse =
    choice?.declineResponse ||
    'Thank you for being honest. I completely respect your feelings and wish you all the best.';

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || optionsReportedRef.current) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !optionsReportedRef.current) {
          optionsReportedRef.current = true;
          if (typeof onOptionsDisplayed === 'function') {
            onOptionsDisplayed();
          }
          observer.disconnect();
        }
      },
      { threshold: 0.35 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [onOptionsDisplayed]);

  const whatsappUrl = useMemo(() => {
    const cleanPhone = String(choice?.whatsappNumber || '').replace(
      /[^\d]/g,
      ''
    );
    if (!cleanPhone) return '#';
    const text = encodeURIComponent(choice?.whatsappMessage || '');
    return `https://wa.me/${cleanPhone}?text=${text}`;
  }, [choice]);

  const handleChoose = (option, buttonLabel) => {
    setSelectedOption(option);
    if (typeof onButtonClick === 'function') {
      onButtonClick(buttonLabel, { section: 'choice' });
    }
    if (typeof onSelectResponse === 'function') {
      onSelectResponse(option);
    }
  };

  const handleContactOpen = () => {
    if (typeof onButtonClick === 'function') {
      onButtonClick('Open WhatsApp Chat', { section: 'choice' });
    }
    if (typeof onContactClick === 'function') {
      onContactClick('whatsapp');
    }
  };

  return (
    <section
      ref={sectionRef}
      id="choice"
      className="relative z-10 flex min-h-[85dvh] flex-col items-center justify-center px-5 py-24 text-center sm:px-8 sm:py-32"
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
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

        <div className="grid gap-3 sm:grid-cols-3">
          <MagneticButton
            onClick={() => handleChoose('talk', acceptLabel)}
            aria-pressed={selectedOption === 'talk'}
            className={`group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border px-4 py-3.5 text-sm font-medium tracking-wide transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/70 ${
              selectedOption === 'talk'
                ? 'border-rose/70 bg-rose/20 text-warm shadow-[0_0_32px_rgba(217,140,155,0.24)]'
                : 'border-rose/40 bg-rose/[0.09] text-warm hover:border-rose/65 hover:bg-rose/[0.15]'
            }`}
          >
            <MessageCircle className="h-4 w-4 shrink-0 text-rose transition-transform duration-300 group-hover:scale-110" />
            <span>{acceptLabel}</span>
          </MagneticButton>

          <MagneticButton
            onClick={() => handleChoose('time', timeLabel)}
            aria-pressed={selectedOption === 'time'}
            className={`inline-flex min-h-[52px] items-center justify-center rounded-2xl border px-4 py-3.5 text-sm font-medium tracking-wide transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
              selectedOption === 'time'
                ? 'border-gold/60 bg-gold/15 text-warm shadow-[0_0_26px_rgba(217,183,126,0.18)]'
                : 'border-warm/20 bg-surface/50 text-warm/85 hover:border-gold/45 hover:text-warm'
            }`}
          >
            <span>{timeLabel}</span>
          </MagneticButton>

          <MagneticButton
            onClick={() => handleChoose('decline', declineLabel)}
            aria-pressed={selectedOption === 'decline'}
            className={`inline-flex min-h-[52px] items-center justify-center rounded-2xl border px-4 py-3.5 text-sm font-medium tracking-wide transition duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60 ${
              selectedOption === 'decline'
                ? 'border-lavender/55 bg-surface/80 text-warm'
                : 'border-warm/15 bg-surface/35 text-warm/75 hover:border-lavender/35 hover:text-warm'
            }`}
          >
            <span>{declineLabel}</span>
          </MagneticButton>
        </div>

        <AnimatePresence mode="wait">
          {selectedOption === 'talk' && (
            <motion.div
              key="talk-response"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.55 }}
              className="mt-8 rounded-2xl border border-rose/30 bg-rose/[0.08] px-6 py-7"
            >
              <Heart className="mx-auto mb-3 h-5 w-5 text-rose" />
              <p className="font-serif text-xl text-warm/95 sm:text-2xl">
                I&apos;d really like to talk with you too.
              </p>
              {whatsappUrl !== '#' && (
                <div className="mt-5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleContactOpen}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-rose/45 bg-rose/20 px-6 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-warm transition hover:border-rose/75 hover:bg-rose/30 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose/70"
                  >
                    <span>Open WhatsApp Chat</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </motion.div>
          )}

          {selectedOption === 'time' && (
            <motion.div
              key="time-response"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.55 }}
              className="mt-8 rounded-2xl border border-gold/30 bg-gold/[0.07] px-6 py-7"
            >
              <Flower2 className="mx-auto mb-3 h-5 w-5 text-gold" />
              <p className="font-serif text-2xl font-light leading-relaxed text-warm sm:text-3xl">
                {timeResponse}
              </p>
            </motion.div>
          )}

          {selectedOption === 'decline' && (
            <motion.div
              key="decline-response"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.55 }}
              className="mt-8 rounded-2xl border border-warm/15 bg-surface/60 px-6 py-7"
            >
              <Check className="mx-auto mb-3 h-5 w-5 text-lavender" />
              <p className="font-serif text-2xl font-light leading-relaxed text-warm sm:text-3xl">
                {declineResponse}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={onRevisitTop}
            className="inline-flex min-h-[44px] items-center gap-2 px-3 text-xs uppercase tracking-[0.16em] text-muted transition hover:text-gold focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Read from the beginning</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
