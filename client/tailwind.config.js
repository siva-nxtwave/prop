/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        base: 'rgb(var(--bg-base) / <alpha-value>)',
        elevated: 'rgb(var(--bg-elevated) / <alpha-value>)',
        surface: 'rgb(var(--bg-surface) / <alpha-value>)',
        warm: 'rgb(var(--text-primary) / <alpha-value>)',
        muted: 'rgb(var(--text-muted) / <alpha-value>)',
        gold: 'rgb(var(--accent-primary) / <alpha-value>)',
        rose: 'rgb(var(--accent-secondary) / <alpha-value>)',
        lavender: 'rgb(var(--accent-tertiary) / <alpha-value>)',
        midnight: '#080D1B',
        obsidian: '#050505',
      },
      fontFamily: {
        serif: [
          '"Cormorant Garamond"',
          '"Playfair Display"',
          'Georgia',
          'Cambria',
          'serif',
        ],
        display: ['"Playfair Display"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      animation: {
        'aurora-slow': 'auroraDrift 18s ease-in-out infinite alternate',
        'pulse-soft': 'pulseSoft 4.5s ease-in-out infinite',
        'float-slow': 'floatSlow 8s ease-in-out infinite',
      },
      keyframes: {
        auroraDrift: {
          '0%': { transform: 'translate3d(-3%, -2%, 0) scale(1)' },
          '100%': { transform: 'translate3d(3%, 2%, 0) scale(1.06)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '0.45' },
          '50%': { opacity: '0.9' },
        },
        floatSlow: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
    },
  },
  plugins: [],
};
