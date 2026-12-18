import type { Config } from 'tailwindcss';

export default {
  content: ['./src/**/*.{ts,tsx,mdx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#FF5A36', hover: '#FF6E4E', soft: 'rgba(255,90,54,0.14)' },
        accent: { DEFAULT: '#4CC9F0', soft: 'rgba(76,201,240,0.14)' },
        surface: { base: '#0B0D10', card: '#161A20', panel: '#1E242C', input: '#0E1116', elevated: '#1A1F26' },
        line: { DEFAULT: '#2A323C', strong: '#3A4450' },
        ink: { primary: '#F2F5F8', secondary: '#D5DEE8', muted: '#A7B2C0', faint: '#6E7A88' },
        highlight: '#FF8A5C',
        status: { published: '#4CC9F0', reviewing: '#FF7A59', scheduled: '#FFB020', draft: '#A7B2C0', success: '#34D399', danger: '#F87171' },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'var(--font-noto-sans-sc)', 'system-ui', 'sans-serif'],
        display: ['var(--font-inter)', 'var(--font-noto-sans-sc)', 'sans-serif'],
        mono: ['var(--font-jetbrains-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        micro: ['11px', { lineHeight: '16px' }],
        caption: ['12px', { lineHeight: '18px' }],
        'body-sm': ['13px', { lineHeight: '20px' }],
        body: ['14px', { lineHeight: '22px' }],
        'body-lg': ['15px', { lineHeight: '24px' }],
        lead: ['16px', { lineHeight: '26px' }],
        'h-sm': ['18px', { lineHeight: '26px' }],
        'h-md': ['20px', { lineHeight: '28px' }],
        'h-lg': ['22px', { lineHeight: '30px' }],
        'h-xl': ['24px', { lineHeight: '32px' }],
        'h-2xl': ['26px', { lineHeight: '34px' }],
        'h-3xl': ['28px', { lineHeight: '36px' }],
        'h-4xl': ['32px', { lineHeight: '40px' }],
        display: ['40px', { lineHeight: '48px' }],
      },
      borderRadius: { 'btn-sm': '8px', btn: '12px', card: '12px', 'card-lg': '16px', modal: '24px' },
      boxShadow: {
        card: '0 8px 24px rgba(0,0,0,0.28)',
        pop: '0 12px 32px rgba(0,0,0,0.45)',
        glow: '0 6px 20px rgba(255,90,54,0.28)',
      },
      screens: { sm: '768px', md: '1024px', lg: '1280px', xl: '1440px' },
      maxWidth: { container: '1200px' },
    },
  },
  plugins: [],
} satisfies Config;
