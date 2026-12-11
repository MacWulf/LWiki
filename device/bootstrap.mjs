import { spawnSync } from 'node:child_process';
import { mkdir,readFile,writeFile,cp,access } from 'node:fs/promises';
import { resolve } from 'node:path';

const revision = '0a36fefeb913055c8c7a1a29b63d82b96b2e841a';
const dir = resolve(process.env.LWIKI_DEVICE_DIR || '.device');
const sdk = resolve(dir,'upstream');
const local = resolve(dir,'devkit');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
function run(command,args,cwd) {
  const result = spawnSync(command,args,{cwd,stdio:'inherit',shell:command===npm && process.platform==='win32'});
  if (result.error || result.status!==0) throw result.error || Error(command+' exited with '+result.status);
}
await mkdir(dir,{recursive:true});
try { await access(resolve(sdk,'.git')); }
catch {
  run('git',['init','-q',sdk],dir);
}
run('git',['fetch','--depth','1','https://github.com/openai/sign-in-with-chatgpt-devkit.git',revision],sdk);
run('git',['checkout','--detach',revision],sdk);
await mkdir(local,{recursive:true});
await cp(resolve(sdk,'packages/local/src'),resolve(local,'src'),{recursive:true});
await cp(resolve(sdk,'packages/local/LICENSE'),resolve(local,'LICENSE'));
const lock=JSON.parse(await readFile(resolve(sdk,'package-lock.json'),'utf8'));
const names=['jose','openai','proper-lockfile','typescript','@types/node','@types/proper-lockfile'];
const dependencies=Object.fromEntries(names.map(name=>[name,lock.packages['node_modules/'+name].version]));
await writeFile(resolve(local,'package.json'),JSON.stringify({name:'lwiki-local-devkit',private:true,type:'module',dependencies},null,2));
run(npm,['install','--ignore-scripts','--no-audit','--no-fund'],local);
run(npm,['exec','--','tsc','--outDir','dist','--target','ES2023','--module','NodeNext','--strict',
  '--skipLibCheck','--types','node','src/index.ts'],local);
