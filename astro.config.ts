import react from '@astrojs/react';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import { defineConfig } from 'astro/config';
import CONFIG from './gitprofile.config';

const basePath = CONFIG.basePath || '/';
const site = new URL(
  CONFIG.social.website || 'https://rmishra96.github.io',
).origin;

export default defineConfig({
  site,
  base: basePath,
  trailingSlash: 'always',
  integrations: [
    react(),
    AstroPWAIntegration({
      disable: !CONFIG.enablePWA,
      registerType: 'autoUpdate',
      generateSW: {
        navigateFallback: undefined,
      },
      manifest: {
        name: CONFIG.seo?.title || 'Portfolio',
        short_name: 'Portfolio',
        description: CONFIG.seo?.description || 'Personal Portfolio',
        scope: basePath,
        start_url: basePath,
        display: 'standalone',
        theme_color: '#ffffff',
        background_color: '#ffffff',
      },
    }),
  ],
});
