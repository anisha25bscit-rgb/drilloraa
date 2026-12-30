/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        ocean: {
          50: '#eef6ff',
          100: '#d9eaff',
          200: '#bcdcff',
          300: '#8fc6ff',
          400: '#5ba6ff',
          500: '#3285f7',
          600: '#1c66e3',
          700: '#1852c0',
          800: '#1a4599',
          900: '#1a3c7c',
          950: '#12264d',
        },
        aqua: {
          50: '#ecfdfb',
          100: '#d0faf5',
          200: '#a5f3eb',
          300: '#6fe6dd',
          400: '#35d0c8',
          500: '#14b4ae',
          600: '#0d908f',
          700: '#107374',
          800: '#125b5d',
          900: '#134b4d',
          950: '#042c2f',
        },
        navy: {
          700: '#153567',
          800: '#102a53',
          900: '#0b1f3f',
          950: '#07162e',
        },
        cloud: '#f3f8fe',
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 35, 75, 0.04), 0 10px 30px -12px rgba(15, 35, 75, 0.12)',
        lift: '0 2px 4px rgba(15, 35, 75, 0.05), 0 20px 45px -18px rgba(15, 35, 75, 0.22)',
        glow: '0 10px 30px -8px rgba(20, 180, 174, 0.45)',
        'glow-blue': '0 10px 30px -8px rgba(28, 102, 227, 0.45)',
      },
      backgroundImage: {
        'hero-radial': 'radial-gradient(circle at 20% 20%, rgba(53,208,200,0.25), transparent 45%), radial-gradient(circle at 80% 10%, rgba(91,166,255,0.25), transparent 40%)',
        'grid-soft':
          'linear-gradient(to right, rgba(28,102,227,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(28,102,227,0.055) 1px, transparent 1px)',
      },
      keyframes: {
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(16px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'scale-in': {
          '0%': { opacity: '0', transform: 'scale(0.96) translateY(8px)' },
          '100%': { opacity: '1', transform: 'scale(1) translateY(0)' },
        },
        'slide-in-right': {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        'slide-in-left': {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-12px)' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0) rotate(0deg)' },
          '50%': { transform: 'translateY(-8px) rotate(2deg)' },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.6)', opacity: '0.7' },
          '80%, 100%': { transform: 'scale(2.2)', opacity: '0' },
        },
        blob: {
          '0%, 100%': { transform: 'translate(0, 0) scale(1)' },
          '33%': { transform: 'translate(24px, -18px) scale(1.08)' },
          '66%': { transform: 'translate(-18px, 14px) scale(0.95)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        wave: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        'spin-slow': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'radar-sweep': {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        'bar-grow': {
          '0%': { transform: 'scaleX(0)' },
          '100%': { transform: 'scaleX(1)' },
        },
        'bell-ring': {
          '0%, 100%': { transform: 'rotate(0)' },
          '20%': { transform: 'rotate(12deg)' },
          '40%': { transform: 'rotate(-10deg)' },
          '60%': { transform: 'rotate(6deg)' },
          '80%': { transform: 'rotate(-4deg)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both',
        'fade-in': 'fade-in 0.35s ease-out both',
        'scale-in': 'scale-in 0.28s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-right': 'slide-in-right 0.32s cubic-bezier(0.22, 1, 0.36, 1) both',
        'slide-in-left': 'slide-in-left 0.3s cubic-bezier(0.22, 1, 0.36, 1) both',
        float: 'float 5s ease-in-out infinite',
        'float-slow': 'float-slow 7s ease-in-out infinite',
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.22, 1, 0.36, 1) infinite',
        blob: 'blob 14s ease-in-out infinite',
        wave: 'wave 12s linear infinite',
        'spin-slow': 'spin-slow 22s linear infinite',
        'radar-sweep': 'radar-sweep 5s linear infinite',
        shimmer: 'shimmer 1.6s infinite',
        'bell-ring': 'bell-ring 1.2s ease-in-out',
      },
    },
  },
  plugins: [],
};
