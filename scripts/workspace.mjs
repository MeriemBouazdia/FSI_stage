import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
const frontends=['admin/frontend','Etudiant/frontend','Encadreur-New/frontend'];
const backends=['admin/backend','Etudiant/backend','Encadreur-New/backend'];
const action=process.argv[2];
const dirs=action==='install'?[...backends,...frontends]:action==='build'?frontends:action==='test'?backends:[];
if(!dirs.length)throw new Error('Use install, build or test.');
for(const dir of dirs){
 console.log(`\n=== ${dir} / ${action} ===`);
 const cmd=process.platform==='win32'?'npm.cmd':'npm';
 const flags=action==='install'?['ci','--no-audit','--no-fund']:['run',action];
 const r=spawnSync(cmd,flags,{cwd:path.join(root,dir),stdio:'inherit',shell:process.platform==='win32'});
 if(r.status!==0)process.exit(r.status||1);
}
