const assert=require('node:assert/strict');
const {before,after,test}=require('node:test');
let server,base,cookie,other,calls;
before(async()=>{
 ({calls}=await import('../../../admin/backend/tests/fixture.mjs'));
 const {app}=await import('../../../admin/backend/src/server.js');
 server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
 const login=async email=>(await fetch(base+'/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password:'FixturePassword123!'})})).headers.get('set-cookie').split(';')[0];
 cookie=await login('student@example.test');other=await login('supervisor@example.test');
});
after(()=>new Promise(r=>server.close(r)));
const request=(path,c,method='GET')=>fetch(base+'/api/notifications'+path,{method,headers:c?{Cookie:c}:{}});
test('notification reads use only the authenticated student id',async()=>{
 const r=await request('',cookie);assert.equal(r.status,200);assert.equal((await r.json())[0].id,8);
 assert.deepEqual(calls.findLast(x=>x.sql.includes('SELECT notification_id AS id')).params,[2]);
});
test('anonymous access denied, other roles only have own notifications',async()=>{
 assert.equal((await request('',null)).status,401);assert.equal((await request('',other)).status,200);
 assert.deepEqual(calls.findLast(x=>x.sql.includes('SELECT notification_id AS id')).params,[3]);
});
test('a student can only mark their own notification as read',async()=>{
 assert.equal((await request('/8/read',cookie,'PATCH')).status,200);
 assert.equal((await request('/8/read',other,'PATCH')).status,404);
 assert.match(calls.findLast(x=>x.sql.includes('RETURNING notification_id')).sql,/notification_id=\$1 AND user_id=\$2/);
});
