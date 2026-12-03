import next from 'next';
import http from 'node:http';
import crypto from 'node:crypto';
import {openDB,all,exportCSV,importCSV,stage,approve} from './lib/store.mjs';
const db=await openDB(process.env.PILOT_DB||'./pilot-db');
const secret=process.env.PILOT_TOKEN||crypto.randomBytes(24).toString('hex');
const port=Number(process.env.PORT||3040), host='127.0.0.1';
const app=next({dev:false,hostname:host,port});await app.prepare();const handler=app.getRequestHandler();
const adminPaths=['queue','approve','reject','rollback','history','csv','import','draft','sponsor','report','media','backup'];
http.createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost'),route=url.pathname.slice(5);
 if(![host+':'+port,'localhost:'+port].includes(req.headers.host))throw Error('Invalid host');
 res.setHeader('X-Robots-Tag','noindex, nofollow');res.setHeader('Cache-Control','no-store');
 if(!url.pathname.startsWith('/api/')){req.pilot=db;return await handler(req,res)}
 const write=req.method==='POST';
 if(write&&req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)throw Error('Invalid origin');
 const researchDraft=route==='draft'&&process.env.PILOT_RESEARCH_TOKEN&&req.headers.authorization==='Bearer '+process.env.PILOT_RESEARCH_TOKEN;
 if(adminPaths.includes(route)&&!researchDraft&&req.headers.authorization!=='Bearer '+secret){res.writeHead(401);return res.end('Admin key required')}
 let p={};if(write){let chunks=[],size=0;for await(const chunk of req){size+=chunk.length;if(size>7e6)throw Error('Request too large');chunks.push(chunk)}p=JSON.parse(Buffer.concat(chunks).toString()||'{}')}
 let result;
 if(route==='csv'&&!write){res.setHeader('Content-Type','text/csv');return res.end(exportCSV(await all(db)))}
 else if(route==='backup'&&!write){res.setHeader('Content-Type','application/octet-stream');return res.end(Buffer.from(await (await db.dumpDataDir()).arrayBuffer()))}
 else if(route==='queue'&&!write)result=(await db.query("select q.*,l.body as current from queue q left join listings l on l.id=q.lid where q.status='pending' order by q.id")).rows;
 else if(route==='history'&&!write)result=(await db.query('select id,lid,revision from history order by id desc')).rows;
 else if(route==='import'&&write)result=await importCSV(db,p.csv,p.dry!==false);
 else if(route==='approve'&&write)await db.transaction(tx=>approve(tx,p.id));
 else if(route==='reject'&&write)await db.query("update queue set status='rejected' where id=$1 and status='pending'",[p.id]);
 else if(route==='rollback'&&write){const h=(await db.query('select * from history where id=$1',[p.id])).rows[0];if(!h)throw Error('Unknown revision');result=await db.transaction(tx=>stage(tx,h.previous,'Restore revision '+h.revision))}
 else if(route==='draft'&&write)result=await db.transaction(tx=>stage(tx,p.row,p.source||'Editorial proposal'));
 else if(route==='correct'&&write){const row=(await db.query('select body from listings where id=$1',[p.id])).rows[0]?.body;if(!row||!p.description?.trim()||new URL(p.source).protocol!=='https:')throw Error('Description and HTTPS evidence required');result=await db.transaction(tx=>stage(tx,{...row,description:p.description,source:p.source},p.source))}
 else if(route==='sponsor'&&write){if(new URL(p.url).protocol!=='https:'||!p.name.trim())throw Error('Dealer and HTTPS link required');await db.query('insert into sponsor values(1,$1,$2,$3) on conflict(id) do update set name=excluded.name,url=excluded.url,ending=excluded.ending',[p.name,p.url,p.ending])}
 else if(route==='event'&&write){if(!['stepvan','trailer'].includes(p.slot)||!['view','click'].includes(p.action))throw Error('Invalid event');await db.query('insert into events(slot,action) values($1,$2)',[p.slot,p.action])}
 else if(route==='report'&&!write)result=(await db.query("select date_trunc('quarter',day)::date quarter,slot,action,count(*) from events group by 1,2,3 order by 1,2")).rows;
 else if(route==='media'&&write){const bytes=Buffer.from(p.data,'base64');const mime=bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))?'image/png':bytes[0]===255&&bytes[1]===216?'image/jpeg':null;if(!mime||!p.permission?.trim()||!p.caption?.trim())throw Error('PNG/JPEG, caption and rights evidence required');await db.query('insert into media(lid,mime,bytes,caption,permission) values($1,$2,$3,$4,$5)',[p.id,mime,bytes,p.caption,p.permission])}
 else if(route==='photo'&&!write){const m=(await db.query('select mime,bytes from media where id=$1',[url.searchParams.get('id')])).rows[0];if(!m){res.writeHead(404);return res.end()}res.setHeader('Content-Type',m.mime);return res.end(Buffer.from(m.bytes))}
 else{res.writeHead(404);return res.end()}
 res.setHeader('Content-Type','application/json');res.end(JSON.stringify(result??'Saved'));
 }catch(e){if(!res.headersSent)res.writeHead(400);res.end(e.message)}
}).listen(port,host,()=>console.log('Private pilot: http://'+host+':'+port+'\nAdmin key (local terminal only): '+secret));
