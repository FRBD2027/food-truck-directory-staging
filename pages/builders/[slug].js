import {stagingListings} from '../../lib/staging-listings.mjs';
import BuilderSocialLinks from '../../lib/builder-social-links';
import {useState} from 'react';
import {BuilderLogo} from '../../lib/ui';
export async function getServerSideProps({req,params}){if(!req.pilot){const [row]=await stagingListings(params.slug);return row?{props:{row,photos:[],hosted:true}}:{notFound:true}}const db=req.pilot,row=(await db.query('select body from listings where slug=$1',[params.slug])).rows[0]?.body;if(!row)return {notFound:true};let photos=(await db.query('select id,caption from media where lid=$1 order by id',[row.id])).rows;return {props:{row,photos}}}
export default function Profile({row:r,photos,hosted=false}){
 const [message,M]=useState('');const [failed,F]=useState([]);
 async function submit(e){e.preventDefault();let f=new FormData(e.target);let response=await fetch('/api/correct',{method:'POST',body:JSON.stringify({id:r.id,...Object.fromEntries(f)})});M(response.ok?'Correction queued for review.':await response.text())}
 return <><a href="/">All manufacturers</a><BuilderLogo id={r.id}/><h1>{r.name}</h1><p className="intro">{r.city}, {r.state}</p><p className="profile-copy">{r.description}</p>{r.address && <p>{r.address}</p>}{r.phone && <p><a href={"tel:"+r.phone}>{r.phone}</a></p>}{r.email && <p><a href={"mailto:"+r.email}>{r.email}</a></p>}<a className="cta" href={r.website} target="_blank" rel="noopener noreferrer">Visit builder website</a><BuilderSocialLinks socials={r.socials} /><dl>{Object.entries({'Build types':r.types.split('|').join(', '),'Documented service':r.service==='US'?'United States':r.service.replaceAll('|',', ')||'Ask builder','Nationwide shipping':r.shipping==='Unknown'?'Confirm with builder':r.shipping,'Research date':r.checked}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><h2>Project gallery</h2>{photos.filter(p=>!failed.includes(p.id)).length?photos.filter(p=>!failed.includes(p.id)).map(p=><figure key={p.id}><img src={'/api/photo?id='+p.id} alt={p.caption} onError={()=>F(a=>[...a,p.id])}/><figcaption>{p.caption}</figcaption></figure>):(r.profilePhoto?.src ? (
     <figure style={{ margin: '1rem 0' }}>
       <img
         src={r.profilePhoto.src}
         alt={r.profilePhoto.alt}
         width={r.profilePhoto.width}
         height={r.profilePhoto.height}
         loading="lazy"
         style={{ maxWidth: '100%', height: 'auto', display: 'block' }}
       />
       <figcaption>{r.profilePhoto.alt}</figcaption>
     </figure>
   ) : (
     <div className="fallback">Project photos awaiting permission</div>
   ))
}<p><a href={r.source}>Research source</a> · <a href={r.locationSource}>Location source</a></p>{!hosted && <details><summary>Suggest a correction</summary><form onSubmit={submit}><label>Proposed description<textarea name="description" required maxLength="4000"/></label><label>Supporting page<input name="source" type="url" required placeholder="https://"/></label><button>Send for review</button><output>{message}</output></form></details>}</>
}
