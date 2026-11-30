import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

// 源码模块化（src/*.ts），构建产物仍为单文件 dist/index.html，便于静态托管与直接打开。
export default defineConfig({
  root: 'app',
  base: './',
  plugins: [viteSingleFile()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2020',
    cssCodeSplit: false,
    assetsInlineLimit: 100000000,
    reportCompressedSize: false,
  },
});