import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  plugins: [viteSingleFile()],
  test: {
    environment: 'jsdom',
    coverage: {
      provider: 'v8',
      include: ['src/systems/**', 'src/objects/**'],
    },
  },
  build: {
    assetsInlineLimit: 100_000_000, // inline everything
    chunkSizeWarningLimit: 100_000_000,
    rollupOptions: {
      output: {
        // Single chunk — no code splitting
        inlineDynamicImports: true,
      },
    },
    outDir: 'dist',
  },
});
