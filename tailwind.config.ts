import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: '#0B2B3C', 700: '#173F54', 600: '#24546B', 500: '#3B6C84' },
        teal: { DEFAULT: '#0E8C8A', 600: '#0B7573', 700: '#095F5E', 50: '#E7F3F2', 100: '#CFE7E5' },
        paper: '#F2F6F7',
        line: '#DBE4E8',
        muted: '#5B6B75',
        blood: { DEFAULT: '#C7392F', 50: '#FBEAE8' },
        amber: { DEFAULT: '#C98A0B', 50: '#FBF2DC' },
        sky: { DEFAULT: '#2A7DB5', 50: '#E4F0F8' },
        leaf: { DEFAULT: '#2E8B57', 50: '#E5F3EB' },
      },
      fontFamily: {
        sans: ['"Figtree Variable"', 'system-ui', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: { panel: '0 1px 2px rgba(11,43,60,.05), 0 4px 16px -8px rgba(11,43,60,.12)' },
    },
  },
  plugins: [],
};
export default config;
