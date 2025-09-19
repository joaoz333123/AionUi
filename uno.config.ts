// uno.config.ts
import { defineConfig, presetMini, transformerVariantGroup, transformerDirectives, presetWind3 } from 'unocss';
import { presetExtra } from 'unocss-preset-extra';

export default defineConfig({
  envMode: 'build',
  presets: [presetMini(), presetExtra(), presetWind3()],
  transformers: [transformerVariantGroup(), transformerDirectives()],
  content: {
    pipeline: {
      include: ['src/**/*.{ts,tsx,vue,css}'],
    },
  },
  shortcuts: {
    'flex-center': 'flex items-center justify-center',
    'appfin-card': 'bg-white shadow-appfin-card border border-#E4E9F2 rd-16px',
    'appfin-section-title': 'uppercase tracking-wide text-11px font-semibold color-#4B587C',
  },
  theme: {
    colors: {
      'appfin-brand': '#2251F5',
      'appfin-brand-dark': '#1A3FA2',
      'appfin-accent': '#1DBF73',
      'appfin-warning': '#FFB547',
      'appfin-surface': '#F4F7FF',
      'appfin-muted': '#4B587C',
      'appfin-border': '#E4E9F2',
      'appfin-neutral': '#101828',
    },
    fontFamily: {
      appfin: ['"Poppins"', '"Inter"', '"Segoe UI"', 'system-ui', 'sans-serif'],
    },
    boxShadow: {
      'appfin-card': '0 22px 45px -24px rgba(26, 63, 162, 0.45)',
      'appfin-soft': '0 18px 32px -20px rgba(16, 24, 40, 0.2)',
    },
  },
});
