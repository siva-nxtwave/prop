import { AnimatePresence, motion } from 'framer-motion';
import { Lock, Palette, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { THEMES, getThemeById } from '../config/themes';

export default function AmbientControls({
  soundEnabled,
  onToggleSound,
  isUnlocked,
  onResetGate,
  themeId,
  onSelectTheme,
}) {
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const currentTheme = getThemeById(themeId);

  useEffect(() => {
    if (!themeMenuOpen) return undefined;

    const handleClickOutside = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setThemeMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setThemeMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [themeMenuOpen]);

  return (
    <div className="fixed right-[max(0.75rem,env(safe-area-inset-right))] top-[max(0.75rem,env(safe-area-inset-top))] z-50 flex items-center gap-2 sm:right-6 sm:top-5">
      {/* Four-Theme Selector */}
      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setThemeMenuOpen((prev) => !prev)}
          aria-expanded={themeMenuOpen}
          aria-haspopup="listbox"
          aria-label="Choose visual theme"
          className="glass-panel flex min-h-[42px] items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium tracking-wide text-warm/85 transition hover:border-gold/45 hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
        >
          <Palette className="h-3.5 w-3.5 text-gold" />
          <span className="hidden sm:inline">{currentTheme.shortLabel}</span>
        </button>

        <AnimatePresence>
          {themeMenuOpen && (
            <motion.div
              role="listbox"
              aria-label="Visual themes"
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              className="glass-panel absolute right-0 mt-2 w-72 rounded-2xl bg-elevated/95 p-2 shadow-2xl"
            >
              <p className="px-2.5 pb-1.5 pt-1 text-[10px] font-medium uppercase tracking-[0.2em] text-muted/75">
                Visual Theme
              </p>
              <div className="space-y-1">
                {THEMES.map((theme) => {
                  const selected = theme.id === themeId;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      onClick={() => {
                        onSelectTheme(theme.id);
                        setThemeMenuOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60 ${
                        selected
                          ? 'bg-gold/15 text-warm'
                          : 'text-warm/80 hover:bg-gold/[0.08] hover:text-warm'
                      }`}
                    >
                      <span
                        className="flex h-6 w-6 shrink-0 rounded-full border border-warm/20 shadow-inner"
                        style={{
                          background: `linear-gradient(135deg, ${theme.swatch[0]} 0%, ${theme.swatch[1]} 65%, ${theme.swatch[2]} 100%)`,
                        }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium tracking-wide">
                          {theme.name}
                        </span>
                        <span className="block truncate text-[11px] text-muted/80">
                          {theme.description}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Music Control */}
      <button
        type="button"
        onClick={onToggleSound}
        aria-pressed={soundEnabled}
        aria-label={
          soundEnabled ? 'Mute ambient music' : 'Play gentle ambient music'
        }
        className="glass-panel group flex min-h-[42px] items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium tracking-wide text-warm/85 transition hover:border-gold/45 hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
      >
        {soundEnabled ? (
          <Volume2 className="h-3.5 w-3.5 text-gold transition group-hover:scale-105" />
        ) : (
          <VolumeX className="h-3.5 w-3.5 text-muted/75 transition group-hover:text-gold" />
        )}
        <span className="hidden sm:inline">
          {soundEnabled ? 'Music On' : 'Music Off'}
        </span>
        {soundEnabled && (
          <span className="flex items-end gap-0.5" aria-hidden="true">
            {[0, 1, 2].map((bar) => (
              <motion.span
                key={bar}
                className="w-0.5 rounded-full bg-gold/85"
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

      {/* Lock Entrance */}
      {isUnlocked && (
        <button
          type="button"
          onClick={onResetGate}
          className="glass-panel flex min-h-[42px] items-center gap-1.5 rounded-full px-3 py-2 text-xs font-medium tracking-wide text-warm/75 transition hover:border-warm/30 hover:text-warm focus:outline-none focus-visible:ring-2 focus-visible:ring-gold/60"
          aria-label="Return to name verification entrance"
          title="Lock website"
        >
          <Lock className="h-3.5 w-3.5 text-gold/85" />
          <span className="hidden sm:inline">Lock</span>
        </button>
      )}
    </div>
  );
}
