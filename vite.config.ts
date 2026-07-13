import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { UI_TEXT } from './src/config/uiText';

export default defineConfig({
  base: '/psycho-clax/',
  plugins: [
    {
      name: 'localized-html-metadata',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) =>
          html
            .replaceAll('{{APP_TITLE}}', UI_TEXT.meta.title)
            .replaceAll('{{APP_DESCRIPTION}}', UI_TEXT.meta.description),
      },
    },
    react(),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
