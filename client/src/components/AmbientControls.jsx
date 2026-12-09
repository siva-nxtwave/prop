import { motion } from 'framer-motion';
import { Lock, Volume2, VolumeX } from 'lucide-react';

export default function AmbientControls({
  soundEnabled,
  onToggleSound,
  isUnlocked,
  onResetGate,
}) {
  return (
    <div className="fixed right-4 top-4 z-50 flex items-center gap-2 sm:right-6 sm:top-6">
      {isUnlocked && (
        <button
          type="button"
          onClick={onResetGate}
          className="glass-panel flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium tracking-wide text-warm/65 transition hover:border-warm/25 hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60"
          aria-label="Return to name verification entrance"
          title="Return to entrance"
        >
          <Lock className="h-3.5 w-3.5 text-gold/80" />
          <span className="hidden sm:inline">Lock</span>
        </button>
      )}

      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundEnabled}
        aria-label={
          soundEnabled ? 'Mute ambient music' : 'Play gentle ambient music'
        }
        className="glass-panel group flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium tracking-wide text-warm/80 transition hover:border-lavender/40 hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-lavender/60"
      >
        {soundEnabled ? (
          <Volume2 className="h-3.5 w-3.5 text-lavender transition group-hover:scale-105" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-warm/55 transition group-hover:text-lavender" />
        )}
        <span>{soundEnabled ? 'Music On' : 'Music Off'}</span>
        {soundEnabled && (
          <span className="flex items-end gap-0.5" aria-hidden="true">
            {[0, 1, 2].map((bar) => (
              <motion.span
                key={bar}
                className="w-0.5 rounded-full bg-lavender/80"
                animate={{ height: ['4px', '11px', '5px'] }}
                transition={{
                  duration: 1.1,
                  repeat: Infinity,
                  delay: bar * 0.2,
                  ease: 'easeInOut',
                }}
              />
            ))}
          </span>
        )}
      </button>
    </div>
  );
}
