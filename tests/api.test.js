import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
process.env.PGLITE_DIR='memory://';delete process.env.DATABASE_URL;
const {initDb}=await import('../server/db/init.js');
const {closeDb}=await import('../server/db/index.js');
const {createApp}=await import('../server/index.js');
let server,base,owner,visitor,gid,aid,image;
const sample={title:'Digital exhibition',description:'A study of visual forms.',category:'Abstract',theme:'Ivory',published:false};
async function req(path,method='GET',body,token){
  const headers={};if(token)headers.Authorization='Bearer '+token;if(body!==undefined)headers['Content-Type']='application/json';
  const r=await fetch(base+'/api'+path,{method,headers,body:body!==undefined?JSON.stringify(body):undefined});
  return {status:r.status,data:r.status===204?null:await r.json()};
}
before(async()=>{
  await initDb({seed:false});server=createApp().listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));base='http://127.0.0.1:'+server.address().port;
  image='data:image/jpeg;base64,'+(await readFile(new URL('../client/assets/dune-echo.jpg',import.meta.url))).toString('base64');
});
after(async()=>{if(server)await new Promise(r=>server.close(r));await closeDb()});
test('registration, login and JWT protection',async()=>{
  const body={name:'Owner Student',email:'owner@test.local',password:'Test123456!'};
  let r=await req('/auth/register','POST',body);assert.equal(r.status,201);owner=r.data.token;assert.equal(r.data.user.password_hash,undefined);
  assert.equal((await req('/auth/register','POST',body)).status,409);
  assert.equal((await req('/auth/login','POST',{email:body.email,password:'bad'})).status,401);
  assert.equal((await req('/auth/login','POST',{email:body.email,password:body.password})).status,200);
  assert.equal((await req('/auth/me','GET',undefined,owner)).data.email,body.email);
  assert.equal((await req('/auth/me','GET',undefined,'invalid')).status,401);
  visitor=(await req('/auth/register','POST',{...body,name:'Visitor',email:'visitor@test.local'})).data.token;
});
test('gallery creation, validation and private visibility',async()=>{
  assert.equal((await req('/galleries','POST',sample)).status,401);
  assert.equal((await req('/galleries','POST',{...sample,category:'invalid'},owner)).status,400);
  const r=await req('/galleries','POST',sample,owner);assert.equal(r.status,201);gid=r.data.id;
  assert.equal((await req('/galleries')).data.length,0);
  assert.equal((await req('/galleries/'+gid,'GET',undefined,visitor)).status,404);
  assert.equal((await req('/galleries/'+gid,'GET',undefined,owner)).data.owned,true);
  assert.equal((await req('/galleries/99999')).status,404);
});
test('owner authorization, publish and full gallery CRUD',async()=>{
  const p='/galleries/'+gid;
  assert.equal((await req(p,'PUT',sample,visitor)).status,403);
  assert.equal((await req(p,'DELETE',undefined,visitor)).status,403);
  assert.equal((await req(p,'PUT',{...sample,published:true,title:'Published exhibition'},owner)).status,200);
  assert.equal((await req(p)).data.title,'Published exhibition');
  assert.equal((await req('/galleries')).data.length,1);
});
test('art upload, invalid file, access control, edit, delete and six-work capacity',async()=>{
  const p='/galleries/'+gid+'/artworks';const body={title:'Digital print',artist:'Student',description:'An original artwork.',image_url:image};
  assert.equal((await req(p,'POST',body,visitor)).status,403);
  assert.equal((await req(p,'POST',{...body,image_url:'https://example.com/test.svg'},owner)).status,400);
  assert.equal((await req(p,'POST',{...body,image_url:'data:image/png;base64,AAAAAAAAAAAAAAAA'},owner)).status,400);
  const r=await req(p,'POST',body,owner);assert.equal(r.status,201);aid=r.data.id;
  assert.equal((await req(p+'/'+aid,'PUT',{...body,title:'Edited print'},owner)).data.title,'Edited print');
  assert.equal((await req(p+'/'+aid,'DELETE',undefined,visitor)).status,403);
  for(let i=1;i<6;i++)assert.equal((await req(p,'POST',{...body,title:'Work '+i},owner)).status,201);
  assert.equal((await req(p,'POST',body,owner)).status,409);
  assert.equal((await req(p+'/'+aid,'DELETE',undefined,owner)).status,204);
  assert.equal((await req('/galleries/'+gid)).data.artwork_count,5);
});
test('favorites uniqueness, removal and cascade deletion',async()=>{
  const p='/galleries/'+gid+'/favorite';
  assert.equal((await req(p,'POST',undefined,visitor)).status,201);
  assert.equal((await req(p,'POST',undefined,visitor)).status,409);
  assert.equal((await req('/galleries/'+gid,'GET',undefined,visitor)).data.saved,true);
  assert.equal((await req(p,'DELETE',undefined,visitor)).status,204);
  assert.equal((await req(p,'DELETE',undefined,visitor)).status,404);
  await req(p,'POST',undefined,visitor);
  assert.equal((await req('/galleries/'+gid,'DELETE',undefined,owner)).status,204);
  assert.equal((await req('/galleries/'+gid)).status,404);
  assert.equal((await req('/galleries')).data.length,0);
  assert.equal((await req('/unknown')).status,404);
});
