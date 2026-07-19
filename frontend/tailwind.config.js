/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: ['class', '[data-theme*="dark"]'],
  theme: {
    extend: {
      colors: {
        clinical: {
          bg: 'var(--color-bg)',
          sidebar: 'var(--color-sidebar)',
          card: 'var(--color-card)',
          border: 'var(--color-border)',
          accent: 'var(--color-accent)',
          accentHover: 'var(--color-accent-hover)',
          accentSoft: 'var(--color-accent-soft)',
          warning: 'var(--color-warning)',
          success: 'var(--color-success)',
          info: 'var(--color-info)',
          text: 'var(--color-text-main)',
          textMuted: 'var(--color-text-muted)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
    },
  },
  plugins: [],
}
