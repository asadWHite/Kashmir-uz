import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
test('mobile listing, language, image identity and contact on a disposable database',async t=>{
  const db=await PGlite.create();
  for(const migration of ['0000_production_baseline','0005_blinds_catalog'])await db.exec(await readFile('migrations/'+migration+'.sql','utf8'));
  const socket=new PGLiteSocketServer({db,host:'127.0.0.1',port:55439});await socket.start();
  const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3149'],{env:{...process.env,DATABASE_URL:'postgresql://postgres@127.0.0.1:55439/postgres',DATABASE_POOL_MAX:'1'},stdio:'ignore'});
  t.after(async()=>{if(server.exitCode===null){const done=once(server,'exit');server.kill();await done;}await socket.stop();await db.close();});
  const base='http://127.0.0.1:3149',api=(p,loc='ru')=>fetch(base+'/api/mobile/v1/'+p+'?locale='+loc);
  for(let i=0;i<100;i++){try{if((await api('curtains','wrong')).status===400)break;}catch{} await delay(100);}
  await db.exec("insert into curtains(id,name,slug,is_featured,is_active,image_url) values (1,'a','a',false,true,null),(2,'b','b',true,true,'data:image/jpeg;base64,YWJj'),(3,'c','c',true,false,null)");
  for(const loc of ['uz','ru','en']){
    await db.query("insert into content_translations(entity,entity_id,locale,title,description) values ('curtain',2,$1,$2,$3)",[loc,'Title '+loc,'Description '+loc]);
    const r=await api('curtains',loc);assert.equal(r.status,200);
    const list=await r.json();assert.deepEqual(list.items.map(x=>x.id),[2,1]);assert.equal(list.items[0].description,'Description '+loc);
  }
  const item=(await (await api('curtains/b')).json()).items[0];assert.equal(item.images.length,1);assert.equal(await(await fetch(base+item.images[0])).text(),'abc');
  assert.equal((await api('curtains/c')).status,404);
  const res=await fetch(base+'/api/contact',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name:'Fixture',message:'Isolated check'})});assert.deepEqual(await res.json(),{ok:true});
  assert.equal((await db.query('select count(*)::int as n from contact_messages')).rows[0].n,1);
  const oldImage=item.image;
  await db.exec("update curtains set image_url='data:image/jpeg;base64,ZGVm', updated_at=now() where id=2");
  const updated=(await(await api('curtains/b')).json()).items[0];
  assert.notEqual(updated.image,oldImage);assert.equal(await(await fetch(base+updated.image)).text(),'def');
  await db.exec('alter table content_translations rename to unavailable_translations');assert.equal((await api('curtains')).status,503);
});