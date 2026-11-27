import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages: https://0velo.github.io/80Days/
// Pages 소스가 `main / (root)`(legacy)로 고정되어 있어, 빌드 결과물(dist)을 저장소 루트로 배포한다.
// 그래서 Vite 프로젝트의 루트는 `src/`(index.html 템플릿 포함)이고, 루트의 index.html 은
// 항상 빌드 산출물이다. (npm run deploy = build + dist → repo root 복사)
export default defineConfig({
  base: '/80Days/',
  root: 'src',
  publicDir: '../public',
  plugins: [react()],
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    target: 'es2019',
  },
});
