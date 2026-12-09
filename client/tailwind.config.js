/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: '#080D1B',
        obsidian: '#050505',
        lavender: '#C8B6FF',
        rose: '#FF8FA3',
        warm: '#FFF8F5',
        gold: '#D9B77E',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'Cambria', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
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
