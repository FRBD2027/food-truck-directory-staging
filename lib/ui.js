import {excerpt} from './excerpt.mjs';
import {useEffect,useRef,useState} from 'react';
export function Sponsors({dealer,trailer=false}){
 const box=useRef(null);
 function track(slot,action){fetch('/api/event',{method:'POST',body:JSON.stringify({slot,action}),keepalive:true}).catch(()=>{})}
 useEffect(()=>{let obs=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){track(e.target.dataset.slot,'view');obs.unobserve(e.target)}}),{threshold:.5});box.current.querySelectorAll('aside').forEach(el=>obs.observe(el));return()=>obs.disconnect()},[dealer]);
 const trailerTitle=dealer?.name||'Premier Food Trucks';
 const trailerBody=dealer?'Explore this advertiser’s offerings.':'Custom food trucks built in Florida.';
 const trailerLabel=dealer?'Visit advertiser':'Explore Premier’s builds';
 const trailerUrl=dealer?.url||'https://www.premierfoodtrucks.com/';
 return <section ref={box} className="sponsors">
  <aside className="sponsor-stepvan" data-slot="stepvan">
   <small>Advertisement</small>
   <picture>
    <source srcSet="/stepvan-cutout.webp" type="image/webp"/>
    <img className="stepvan-photo" src="/stepvan-cutout.png" width="620" height="402" alt="Freightliner step van"/>
   </picture>
   <h3>Freightliner step vans</h3>
   <p className="sponsor-hook">Building a food truck? New and used Freightliner step vans, delivered nationwide to your builder.</p>
   <p>Talk step vans with Dan Fletcher at Fyda Freightliner.</p>
   <p className="sponsor-phone">513-707-2427</p>
   <div className="sponsor-actions">
    <a className="sponsor-btn" href="tel:+15137072427" onClick={()=>track('stepvan','click')}>Call Daniel</a>
    <a className="sponsor-btn sponsor-btn-email" href="mailto:dfletcher@fydafreightliner.com?subject=Step%20van%20inquiry%20from%20Food%20Truck%20Builder%20Directory" onClick={()=>track('stepvan','click')}>Email Daniel</a>
   </div>
  </aside>
  <aside className="sponsor-premier" data-slot="trailer">
   <small>Advertisement</small>
   {!dealer&&<div className="sponsor-logo-wrap"><img className="sponsor-premier-logo" src="/brand/premier.png" width="233" height="198" alt="Premier Food Trucks logo"/></div>}
   <h3>{trailerTitle}</h3>
   <p>{trailerBody}</p>
   <a href={trailerUrl} target="_blank" rel="noopener noreferrer" onClick={()=>track('trailer','click')}>{trailerLabel}</a>
  </aside>
 </section>
}
export function BuilderLogo({id, src, alt, name}){
 if (src) return <img className="builder-logo" src={src} alt={alt || (name ? name + ' logo' : 'Company logo')}/>;
 const premier=id==='173';
 return <img className="builder-logo" src={premier?'/brand/premier.png':'/brand/truck.jpg'} alt={premier?'Premier Food Trucks logo':''}/>;
}
export function Cards({rows}){return <div className="cards">{rows.map(r=><article key={r.id}><BuilderLogo id={r.id} src={r.logoUrl} alt={r.logoAlt} name={r.name}/><small>{r.city}, {r.state}</small><h2><a href={'/builders/'+r.slug}>{r.name}</a></h2><p>{r.excerpt || excerpt(r.description)}</p><div>{r.types.split('|').map(t=><span className="tag" key={t}>{t}</span>)}</div></article>)}</div>}
export function Search({rows,dealer}){
 const [q,setQ]=useState(''),[state,S]=useState(''),[type,T]=useState(''),[area,A]=useState(''),[ship,B]=useState(false);
 let states=[...new Set(rows.map(r=>r.state))].sort(), types=[...new Set(rows.flatMap(r=>r.types.split('|')))].sort();
 const us='Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Georgia|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming'.split('|');
 let found=rows.filter(r=>r.name.toLowerCase().includes(q.trim().toLowerCase())&&(!state||r.state===state)&&(!type||r.types.split('|').includes(type))&&(!area||r.service==='US'||r.service.split('|').includes(area))&&(!ship||r.shipping==='Yes'));
 function select(label,val,set,options){return <label>{label}<select value={val} onChange={e=>set(e.target.value)}><option value="">All</option>{options.map(x=><option key={x}>{x}</option>)}</select></label>}
 return <><section className="workshop"><div className="workshop-copy"><h1>Find your mobile kitchen builder.</h1><p>Compare the shops that build food trucks, trailers and carts. Start with the kind of kitchen you want to put on the road.</p><div className="build-links"><button type="button" aria-pressed={type==='Food truck'} onClick={()=>{T('Food truck');document.getElementById("builder-results").scrollIntoView()}}>Trucks</button><button type="button" aria-pressed={type==='Food trailer'} onClick={()=>{T('Food trailer');document.getElementById("builder-results").scrollIntoView()}}>Trailers</button><button type="button" aria-pressed={type==='Food cart'} onClick={()=>{T('Food cart');document.getElementById("builder-results").scrollIntoView()}}>Carts</button></div><a href="/how-to-choose-a-builder/">Read the free buyer’s guide</a>
<a href="/builders/states" style={{ display: 'block', width: 'fit-content', marginTop: '0.75rem' }}>
  Browse by State
</a>
</div>
<img className="workshop-photo" src="/brand/workshop.webp" alt="Illustration of a teal food truck with its service window open inside a fabrication shop"/></section><div className="search-intro"><h2>Browse builders</h2><button type="button" onClick={()=>document.getElementById("builder-name").focus()}>Own a shop? Find your listing</button></div><section className="filters"><label>Builder name<input id="builder-name" type="search" value={q} placeholder="Search by name" onChange={e=>setQ(e.target.value)}/></label>{select('Shop located in',state,S,states)}{select('Build type',type,T,types)}{select('Serves my state',area,A,us)}<label><input type="checkbox" checked={ship} onChange={e=>B(e.target.checked)}/> Confirmed nationwide shipping</label><button onClick={()=>{setQ('');S('');T('');A('');B(false)}}>Clear filters</button></section><Sponsors dealer={dealer} trailer={type==='Food trailer'}/><h2 id="builder-results" aria-live="polite">{found.length} {found.length===1?'builder':'builders'}</h2>{found.length?<Cards rows={found}/>:<p>Try a broader filter. Coverage appears only where evidence is recorded.</p>}</>
}
export async function dealerFor(db){return (await db.query('select name,url from sponsor where ending>=current_date')).rows[0]||null}
