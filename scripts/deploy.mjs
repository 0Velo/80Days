// dist(빌드 산출물) → 저장소 루트 복사.
// GitHub Pages 소스가 `main / (root)`로 고정돼 있어(토큰 권한상 변경 불가),
// 루트에 있는 index.html·assets·sw.js·manifest.json 이 곧 배포본이다.
import { cp, readdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(repo, 'dist');

if (!existsSync(path.join(dist, 'index.html'))) {
  console.error('[deploy] dist/index.html 이 없습니다. `npm run build` 를 먼저 실행하세요.');
  process.exit(1);
}

const entries = await readdir(dist, { withFileTypes: true });
for (const e of entries) {
  const from = path.join(dist, e.name);
  const to = path.join(repo, e.name);
  if (e.name === 'assets') await rm(to, { recursive: true, force: true });
  await cp(from, to, { recursive: true });
}
console.log('[deploy] dist → repo root 복사 완료 (' + entries.length + '개 항목)');
