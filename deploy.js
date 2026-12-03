// dist/를 빌드해서 gh-pages 브랜치로 올립니다. GitHub Pages가 이 브랜치를 사이트로 보여줍니다.
import {execFileSync} from 'node:child_process';
import {rmSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const run = (cmd, args, cwd) => execFileSync(cmd, args, {cwd, stdio: 'inherit'});
const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {encoding: 'utf8'}).trim();
const dist = fileURLToPath(new URL('./dist/', import.meta.url));

run('npm', ['test']);
run('npm', ['run', 'build']);
rmSync(new URL('./dist/.git', import.meta.url), {recursive: true, force: true});
run('git', ['init', '-q', '-b', 'gh-pages'], dist);
run('git', ['add', '-A'], dist);
run('git', ['commit', '-q', '-m', `Deploy ${new Date().toISOString()}`], dist);
run('git', ['push', '-f', remote, 'gh-pages'], dist);
console.log('배포 완료: https://olongworks.github.io/Dongshidae/');
