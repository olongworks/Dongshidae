import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';

// 정적 사이트를 dist/에 만듭니다.
// 배포할 때마다 파일 주소 뒤에 내용 기반 버전(?v=…)을 붙여서,
// 브라우저가 예전 app.js를 캐시해 둔 채 새 index.html만 받는 일이 없게 합니다.
const output = new URL('./dist/', import.meta.url);
await mkdir(output, {recursive: true});
const files = ['index.html', 'app.js', 'events.js', 'learning.js', 'journal.js', 'game.js', 'style.css', 'land.json'];
const sources = Object.fromEntries(await Promise.all(files.map(async file => [file, await readFile(new URL(file, import.meta.url))])));
const version = createHash('sha256').update(Buffer.concat(Object.values(sources))).digest('hex').slice(0, 10);

const stamp = text => text
  .replace(/(from\s+['"]\.\/[\w-]+\.js)(['"])/g, `$1?v=${version}$2`)
  .replace(/((?:src|href)="\.\/[\w-]+\.(?:js|css))(")/g, `$1?v=${version}$2`)
  .replace(/(['"`])((?:\.\/)?land\.json)\1/g, `$1$2?v=${version}$1`);

for (const file of files) {
  const data = /\.(js|html)$/.test(file) ? stamp(sources[file].toString('utf8')) : sources[file];
  await writeFile(new URL(file, output), data);
}
await writeFile(new URL('.nojekyll', output), '');
console.log(`Static site built in dist/ (version ${version})`);
