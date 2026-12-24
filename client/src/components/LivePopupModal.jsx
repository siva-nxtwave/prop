import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, X } from 'lucide-react';
import { useEffect } from 'react';

export default function LivePopupModal({ messageItem, onDismiss }) {
  useEffect(() => {
    if (!messageItem) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') onDismiss(messageItem.id);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [messageItem, onDismiss]);

  return (
    <AnimatePresence>
      {messageItem && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="live-message-heading"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 py-6 backdrop-blur-sm"
          onClick={() => onDismiss(messageItem.id)}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            onClick={(event) => event.stopPropagation()}
            className="glass-panel w-full max-w-md rounded-3xl bg-elevated/95 p-6 text-left text-warm shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full border border-gold/35 bg-gold/15 text-gold">
                  <MessageSquare className="h-4 w-4" />
                </span>
                <div>
                  <h2
                    id="live-message-heading"
                    className="font-serif text-xl font-normal text-warm"
                  >
                    A Live Message
                  </h2>
                  {messageItem.createdAtUtc && (
                    <p className="text-[11px] text-muted">
                      {new Date(messageItem.createdAtUtc).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDismiss(messageItem.id)}
                aria-label="Close message"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-warm/15 text-warm/70 transition hover:border-warm/35 hover:text-warm"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-5 whitespace-pre-wrap font-serif text-2xl font-light leading-relaxed text-warm/95">
              {messageItem.message}
            </p>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => onDismiss(messageItem.id)}
                className="min-h-[40px] rounded-full border border-gold/40 bg-gold/15 px-5 py-2 text-xs font-medium uppercase tracking-[0.16em] text-warm transition hover:bg-gold/25"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
