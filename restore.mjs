import fs from 'node:fs';
import {PGlite} from '@electric-sql/pglite';
const [backup,destination]=process.argv.slice(2);
if(!backup||!destination||fs.existsSync(destination))throw Error('Usage: node scripts/restore.mjs BACKUP NEW_DIRECTORY');
const db=new PGlite(destination,{loadDataDir:new Blob([fs.readFileSync(backup)])});
console.log('Restored listings:',(await db.query('select count(*) from listings')).rows);await db.close();
