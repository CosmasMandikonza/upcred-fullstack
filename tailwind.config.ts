import type { Config } from "tailwindcss";

export default {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Avalanche brand colors
        avalanche: {
          red: '#E84142',
          dark: '#1A1A2E',
          darker: '#0F0F1A',
        },
        // Upcred brand colors - modern developer tool aesthetic
        upcred: {
          bg: '#0B0B0F',
          surface: '#13131A',
          border: '#1E1E2A',
          accent: '#22C55E',
          warning: '#F59E0B',
          error: '#EF4444',
          info: '#3B82F6',
        },
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        display: ['Cal Sans', 'Inter', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(34, 197, 94, 0.3)' },
          '100%': { boxShadow: '0 0 20px rgba(34, 197, 94, 0.6)' },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
