import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { buildSchoolIdentifiers } from './src/prompt/schools/identifiers'
export default defineConfig(({ mode }) => {
  const offline = mode === 'portable',
    testing = mode === 'checks'
  return {
    base: './',
    publicDir: 'static',
    plugins: [react(), tailwindcss()],
    define: {
      __MINGYU_BROWSER_ASSETS__: 'false',
      __MINGYU_WORKER_ASSETS__: 'false',
      __MINGYU_LOCAL_ZIWEI_CARDS__: '[]',
      __MINGYU_SCHOOL_IDS__: JSON.stringify(buildSchoolIdentifiers()),
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      assetsInlineLimit: 2048,
      chunkSizeWarningLimit: offline ? 25000 : 1500,
      reportCompressedSize: false,
      outDir: offline ? 'portable-build' : testing ? 'verify-build' : 'dist',
      emptyOutDir: true,
      copyPublicDir: !offline,
      cssCodeSplit: !offline,
      modulePreload: !offline,
      rollupOptions: {
        input: testing ? { home: 'index.html', check: 'checks.html' } : 'index.html',
        output: offline
          ? {
              inlineDynamicImports: true,
              format: 'iife',
              entryFileNames: 'star.js',
              assetFileNames: 'star.[ext]',
            }
          : { assetFileNames: 'assets/[name]-[hash][extname]', chunkFileNames: 'assets/[name]-[hash].js' },
      },
    },
  }
})
