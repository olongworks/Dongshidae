import {mkdir, copyFile, writeFile} from 'node:fs/promises';
const output = new URL('./dist/', import.meta.url);
await mkdir(output, {recursive: true});
for (const file of ['index.html','app.js','events.js','learning.js','journal.js','game.js','style.css','land.json']) {
  await copyFile(new URL(file, import.meta.url), new URL(file, output));
}
await writeFile(new URL('.nojekyll', output), '');
console.log('Static site built in dist/');
