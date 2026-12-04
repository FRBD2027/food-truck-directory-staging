import {PGlite} from '@electric-sql/pglite';
import fs from 'node:fs';
import {parse} from 'csv-parse/sync';
import {stringify} from 'csv-stringify/sync';

export const fields=Object.keys(JSON.parse(fs.readFileSync('data/seed.json'))[0]);
export function validate(row){
 for(const key of fields) if(typeof row[key]!=='string'||row[key].length>4000)throw Error('Invalid field '+key);
 for(const key of ['website','source','locationSource'])if(new URL(row[key]).protocol!=='https:')throw Error('HTTPS URL required');
 if(!/^\d+$/.test(row.id)||!/^[-a-z0-9]+$/.test(row.slug)||!row.name.trim()||!row.description.trim()||!['Unknown','Yes','No'].includes(row.shipping))throw Error('Invalid listing');
 return Object.fromEntries(fields.map(k=>[k,row[k]]));
}
export async function openDB(path){
 const db=new PGlite(path);
 await db.exec(`create table if not exists listings(id text primary key, slug text unique, revision int default 1, body jsonb not null);
 create table if not exists history(id serial primary key,lid text,previous jsonb, revision int);
 create table if not exists queue(id serial primary key,lid text,base int,patch jsonb,source text,status text default 'pending');
 create table if not exists events(slot text, action text, day date default current_date);
 create table if not exists sponsor(id int primary key check(id=1),name text,url text,ending date);
 create table if not exists media(id serial primary key,lid text references listings(id),mime text,bytes bytea,caption text,permission text);
 create table if not exists setup(id int primary key);`);
 await db.transaction(async tx=>{
 for(const row of JSON.parse(fs.readFileSync('data/seed.json')))await tx.query('insert into listings(id,slug,body) values($1,$2,$3) on conflict do nothing',[row.id,row.slug,row]);
 await tx.exec('insert into setup values(1) on conflict do nothing')});return db;
}
export async function all(db){return (await db.query('select body from listings order by lower(body->>\'name\')')).rows.map(r=>r.body)}
export function exportCSV(rows){return stringify(rows.map(r=>Object.fromEntries(fields.map(k=>[k,/^[=+@\-\t\r]/.test(r[k])?"'"+r[k]:r[k]]))),{columns:fields,header:true})}
export async function stage(tx,row,source){
 row=validate(row);const live=(await tx.query('select body,revision from listings where id=$1',[row.id])).rows[0];
 if(live&&fields.every(k=>row[k]===live.body[k]))return 'unchanged';
 const duplicate=await tx.query("select id from queue where lid=$1 and patch=$2 and base=$3 and status='pending'",[row.id,row,live?.revision||0]);if(duplicate.rows.length)return 'already queued';
 await tx.query('insert into queue(lid,base,patch,source) values($1,$2,$3,$4)',[row.id,live?.revision||0,row,source]);return 'queued';
}
export async function importCSV(db,csv,dry){const rows=parse(csv,{columns:true,skip_empty_lines:true});return db.transaction(async tx=>{
 const result=[];for(const row of rows){validate(row);result.push(dry?'valid':await stage(tx,row,'CSV import'))}return result;
})}
export async function approve(tx,id){
 const q=(await tx.query("select * from queue where id=$1 and status='pending' for update",[id])).rows[0];if(!q)throw Error('Unavailable revision');
 const old=(await tx.query('select * from listings where id=$1 for update',[q.lid])).rows[0];if((old?.revision||0)!==q.base)throw Error('Listing changed. Review current revision.');
 const row=validate(q.patch);if(old)await tx.query('insert into history(lid,previous,revision) values($1,$2,$3)',[row.id,old.body,old.revision]);
 await tx.query('insert into listings(id,slug,body,revision) values($1,$2,$3,$4) on conflict(id) do update set body=excluded.body,slug=excluded.slug,revision=excluded.revision',[row.id,row.slug,row,q.base+1]);await tx.query("update queue set status='approved' where id=$1",[id]);
}
