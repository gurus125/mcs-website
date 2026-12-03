import type { Config } from 'tailwindcss';

// Colours, radii and shadows mirror the Marine Consultancy Services design system tokens.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { 900: '#071D35', 800: '#0E2B4A', 700: '#1D3F63' },
        ocean: { 50: '#E6F3F8', 100: '#CFE8F2', 500: '#087EAA', 600: '#066A90' },
        accent: { 100: '#FDE9CC', 500: '#F4A340', 600: '#E08A1E' },
        surface: { 100: '#F5F8FC' },
        ink: { DEFAULT: '#0B2239', muted: '#51647A' },
        line: { DEFAULT: '#D9E3EE', strong: '#7C93AB' },
        success: { DEFAULT: '#0A7A4B', bg: '#E3F5EC' },
        danger: { DEFAULT: '#B42318', bg: '#FDECEA' },
        'on-navy-muted': '#A8BCD0',
        // DockLock (seafarer document wallet): its own identity inside the site
        dl: {
          ink: '#0B1B33', navy: '#0F2747', 700: '#1B3A63', muted: '#526377', line: '#D8E2EB', bg: '#F3F6FA',
          primary: '#0E7490', hover: '#155E75', soft: '#E6F4F7',
          ok: '#15803D', 'ok-bg': '#DCFCE7', warn: '#B45309', 'warn-bg': '#FEF3C7', bad: '#B91C1C', 'bad-bg': '#FEE2E2', none: '#475569', 'none-bg': '#EEF2F6',
        },
      },
      borderRadius: { md: '12px', lg: '20px', xl: '28px' },
      boxShadow: {
        sm: '0 1px 2px rgba(7,29,53,0.06), 0 1px 1px rgba(7,29,53,0.04)',
        md: '0 8px 24px rgba(7,29,53,0.08), 0 2px 6px rgba(7,29,53,0.05)',
        lg: '0 24px 56px rgba(7,29,53,0.18), 0 6px 16px rgba(7,29,53,0.08)',
      },
      fontFamily: { sans: ['"Plus Jakarta Sans"', '"Segoe UI"', 'system-ui', 'sans-serif'] },
      maxWidth: { page: '1200px' },
    },
  },
  plugins: [],
};
export default config;
