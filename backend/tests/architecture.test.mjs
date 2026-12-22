import {test} from 'node:test';
import assert from 'node:assert/strict';
import './fixture.mjs';
import {app} from '../src/server.js';
test('/api/v1, alias /api, documentation et protection',async()=>{
 const s=app.listen(0,'127.0.0.1');await new Promise(r=>s.once('listening',r));
 const u='http://127.0.0.1:'+s.address().port;
 try{
  for(const p of ['/api/v1/auth/me','/api/auth/me','/api/v1/encadreur/dashboard','/api/v1/responsable/dashboard']) assert.equal((await fetch(u+p)).status,401,p);
  assert.equal((await fetch(u+'/api-docs/')).status,200);
  const spec=await (await fetch(u+'/api-docs.json')).json();
  assert.ok(spec.paths['/api/v1/auth/login']?.post);
 }finally{s.close();}
});
