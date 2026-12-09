const SECTIONS = [
  { id: 'welcome', label: 'Welcome' },
  { id: 'story', label: 'My Story' },
  { id: 'emotions', label: 'Unspoken' },
  { id: 'proposal', label: 'The Question' },
  { id: 'choice', label: 'Your Choice' },
];

export default function ProgressRail({ activeSection, onNavigate }) {
  return (
    <>
      {/* Desktop vertical constellation navigation */}
      <nav
        aria-label="Story chapters"
        className="fixed left-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col gap-4 lg:flex"
      >
        {SECTIONS.map((section) => {
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onNavigate(section.id)}
              className="group flex items-center gap-3 text-left focus:outline-none"
              aria-current={isActive ? 'step' : undefined}
            >
              <span
                className={`h-2 w-2 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'scale-125 bg-rose shadow-[0_0_12px_rgba(255,143,163,0.9)]'
                    : 'bg-warm/25 group-hover:bg-lavender/75'
                }`}
              />
              <span
                className={`text-[11px] font-medium uppercase tracking-[0.2em] transition duration-300 ${
                  isActive
                    ? 'text-warm/90 opacity-100'
                    : 'text-warm/45 opacity-0 group-hover:opacity-100'
                }`}
              >
                {section.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Mobile & tablet compact bottom chapter pill */}
      <nav
        aria-label="Story chapters"
        className="fixed bottom-4 left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-full border border-warm/10 bg-midnight/85 px-2.5 py-1.5 shadow-2xl backdrop-blur-lg lg:hidden"
      >
        {SECTIONS.map((section) => {
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              type="button"
              onClick={() => onNavigate(section.id)}
              className={`rounded-full px-2.5 py-1 text-[10px] font-medium tracking-wider transition ${
                isActive
                  ? 'bg-lavender/20 text-warm'
                  : 'text-warm/50 hover:text-warm/80'
              }`}
              aria-current={isActive ? 'step' : undefined}
            >
              {section.label}
            </button>
          );
        })}
      </nav>
    </>
  );
}
