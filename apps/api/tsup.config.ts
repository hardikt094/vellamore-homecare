import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/server.ts'],
  format: ['esm'],
  platform: 'node',
  target: 'node22',
  outDir: 'dist',
  clean: true,
  // Bundle the workspace package (shipped as TypeScript source) into the API build.
  noExternal: ['@vellamore/shared'],
});
