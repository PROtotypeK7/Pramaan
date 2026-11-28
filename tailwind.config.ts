import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#16395B',
          50: '#EEF2F6',
          100: '#DCE6EE',
          700: '#122E49',
          900: '#0E2436',
        },
        action: {
          DEFAULT: '#2469A8',
          50: '#EAF2F8',
          600: '#1D568A',
        },
        success: {
          DEFAULT: '#18794E',
          50: '#E7F5EE',
        },
        warning: {
          DEFAULT: '#A85D00',
          50: '#FBF0E4',
        },
        danger: {
          DEFAULT: '#B42318',
          50: '#FCEAE8',
          600: '#8F1B12',
        },
        bg: '#F5F7FA',
        border: '#D9E2EC',
      },
      fontFamily: {
        sans: [
          'Inter',
          'Noto Sans',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'Roboto',
          'Helvetica Neue',
          'Arial',
          'sans-serif',
        ],
        // Decorative "custom Devanagari" style wordmark font, for the
        // Pramaan brand name only — never for body copy.
        brand: ['Samarkan', 'Georgia', 'serif'],
      },
      transitionDuration: {
        160: '160ms',
        220: '220ms',
      },
    },
  },
  plugins: [],
} satisfies Config;
