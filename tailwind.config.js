/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['JetBrains Mono', 'Courier New', 'monospace'],
      },
      colors: {
        brand: '#0284c7',
        'brand-hover': '#0369a1',
        'surface-light': '#f8fafc',
        'surface-dark': '#0c0f1a',
        tranzita: {
          50:  '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          300: '#7dd3fc',
          400: '#38bdf8',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          800: '#075985',
          900: '#0c4a6e',
          950: '#062438',
        },
        corporate: {
          navy:  '#0f172a',
          blue:  '#1e3a8a',
          gold:  '#f59e0b',
          amber: '#d97706',
          teal:  '#0d9488',
          slate: '#334155',
        },
      },
      boxShadow: {
        'glass':       '0 8px 32px 0 rgba(0,0,0,0.08)',
        'glass-dark':  '0 8px 32px 0 rgba(0,0,0,0.37)',
        'glow':        '0 0 24px rgba(2,132,199,0.3)',
        'brand':       '0 4px 14px rgba(2,132,199,0.35)',
        'brand-hover': '0 6px 20px rgba(2,132,199,0.45)',
        'card':        '0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(0,0,0,0.04)',
      },
      backgroundImage: {
        'hero-gradient': 'linear-gradient(135deg, #0f172a 0%, #0c2340 50%, #0f1a2e 100%)',
        'brand-gradient': 'linear-gradient(135deg, #0284c7, #0ea5e9)',
        'success-gradient': 'linear-gradient(135deg, #059669, #10b981)',
        'danger-gradient': 'linear-gradient(135deg, #dc2626, #ef4444)',
      },
      borderRadius: {
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease forwards',
        'slide-up': 'slideUp 0.4s ease forwards',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
